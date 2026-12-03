import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/http";
import { parseCheckoutRequest } from "../../lib/checkout/validate";
import type { OrderLineResponse, ProductRow } from "../../lib/checkout/types";
import { getSessionCustomerId } from "../../lib/customers/session";

const MAX_REQUEST_BYTES = 16_000;
const RESERVATION_HOURS = 24;

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const origin = request.headers.get("origin");
	if (origin && new URL(origin).origin !== new URL(request.url).origin) {
		return jsonResponse({ error: "cross_origin_request" }, 403);
	}

	if (
		request.headers.get("content-type")?.split(";")[0].trim() !==
		"application/json"
	) {
		return jsonResponse({ error: "json_required" }, 415);
	}

	const contentLength = request.headers.get("content-length");
	if (contentLength && Number(contentLength) > MAX_REQUEST_BYTES) {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const rawBody = await request.text();
	if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	let body: unknown;
	try {
		body = JSON.parse(rawBody);
	} catch {
		return jsonResponse({ error: "invalid_json" }, 400);
	}

	const checkout = parseCheckoutRequest(body);
	if (!checkout) {
		return jsonResponse({ error: "invalid_checkout_data" }, 400);
	}

	const productIds = checkout.items.map((item) => item.productId);
	const placeholders = productIds.map(() => "?").join(", ");

	try {
		await env.DB.prepare(`
			UPDATE reservations
			SET status = 'expired', updated_at = CURRENT_TIMESTAMP
			WHERE status = 'active'
				AND datetime(expires_at) <= CURRENT_TIMESTAMP
		`).run();

		const productResult = await env.DB.prepare(`
			SELECT id, name_es, name_en, price_cop, stock_quantity
			FROM products
			WHERE is_active = 1 AND id IN (${placeholders})
		`)
			.bind(...productIds)
			.all<ProductRow>();

		const products = new Map(
			productResult.results.map((product) => [product.id, product]),
		);
		if (products.size !== checkout.items.length) {
			return jsonResponse({ error: "product_unavailable" }, 409);
		}

		const orderId = crypto.randomUUID();
		// Optional: a logged-in customer's order gets linked to their account
		// for order history. Guest checkout (no/invalid cookie) is unaffected.
		const customerId = await getSessionCustomerId(
			request.headers.get("cookie"),
			env.CUSTOMER_SESSION_SECRET,
		);
		const privacyConsentAt = new Date().toISOString();
		const reservationExpiresAt = new Date(
			Date.now() + RESERVATION_HOURS * 60 * 60 * 1000,
		).toISOString();
		const orderLines: OrderLineResponse[] = [];
		const statements: D1PreparedStatement[] = [];
		let subtotalCop = 0;
		let hasReservations = false;

		for (const requestedItem of checkout.items) {
			const product = products.get(requestedItem.productId);
			if (!product) {
				return jsonResponse({ error: "product_unavailable" }, 409);
			}

			const reservedQuantity = Math.min(
				requestedItem.quantity,
				product.stock_quantity,
			);
			const backorderQuantity =
				requestedItem.quantity - reservedQuantity;
			const lineSubtotal =
				product.price_cop * requestedItem.quantity;

			if (!Number.isSafeInteger(lineSubtotal + subtotalCop)) {
				return jsonResponse({ error: "order_value_too_large" }, 400);
			}

			subtotalCop += lineSubtotal;
			orderLines.push({
				productId: product.id,
				nameEs: product.name_es,
				nameEn: product.name_en,
				unitPriceCop: product.price_cop,
				requestedQuantity: requestedItem.quantity,
				reservedQuantity,
				backorderQuantity,
			});

			if (reservedQuantity > 0) {
				hasReservations = true;
				const orderItemId = crypto.randomUUID();
				statements.push(
					env.DB.prepare(`
						INSERT INTO order_items (
							id, order_id, product_id, product_name_es,
							product_name_en, unit_price_cop, quantity,
							fulfillment_type
						) VALUES (?, ?, ?, ?, ?, ?, ?, 'reserved')
					`).bind(
						orderItemId,
						orderId,
						product.id,
						product.name_es,
						product.name_en,
						product.price_cop,
						reservedQuantity,
					),
				);
				statements.push(
					env.DB.prepare(`
						INSERT INTO reservations (
							id, order_item_id, quantity, expires_at
						) VALUES (?, ?, ?, ?)
					`).bind(
						crypto.randomUUID(),
						orderItemId,
						reservedQuantity,
						reservationExpiresAt,
					),
				);
			}

			if (backorderQuantity > 0) {
				statements.push(
					env.DB.prepare(`
						INSERT INTO order_items (
							id, order_id, product_id, product_name_es,
							product_name_en, unit_price_cop, quantity,
							fulfillment_type
						) VALUES (?, ?, ?, ?, ?, ?, ?, 'backorder_request')
					`).bind(
						crypto.randomUUID(),
						orderId,
						product.id,
						product.name_es,
						product.name_en,
						product.price_cop,
						backorderQuantity,
					),
				);
			}
		}

		statements.unshift(
			env.DB.prepare(`
				INSERT INTO orders (
					id, customer_id, customer_name, customer_phone, department, city,
					delivery_address, notes, language, payment_method,
					subtotal_cop, privacy_consent_at
				) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			`).bind(
				orderId,
				customerId,
				checkout.customerName,
				checkout.customerPhone,
				checkout.department,
				checkout.city,
				checkout.deliveryAddress,
				checkout.notes,
				checkout.language,
				checkout.paymentMethod,
				subtotalCop,
				privacyConsentAt,
			),
		);

		await env.DB.batch(statements);

		return jsonResponse(
			{
				orderId,
				status: "pending_whatsapp",
				subtotalCop,
				shippingCop: null,
				totalCop: null,
				reservationExpiresAt: hasReservations
					? reservationExpiresAt
					: null,
				items: orderLines,
			},
			201,
		);
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : "Unknown D1 error";
		if (errorMessage.includes("INSUFFICIENT_STOCK")) {
			return jsonResponse({ error: "inventory_changed_retry" }, 409);
		}

		console.error("Failed to create a Bruma order in D1.", error);
		return jsonResponse({ error: "order_creation_failed" }, 500);
	}
};
