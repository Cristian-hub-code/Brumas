import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse } from "../../lib/http";
import { parseCheckoutRequest } from "../../lib/checkout/validate";
import type { OrderLineResponse, ProductRow } from "../../lib/checkout/types";

const MAX_REQUEST_BYTES = 16_000;
const RESERVATION_HOURS = 24;

export const prerender = false;

/** Reconstruye la respuesta de un pedido ya creado a partir de su idempotency_key. */
async function loadExistingOrderResponse(idempotencyKey: string) {
	const existingOrder = await env.DB.prepare(`
		SELECT id, status, subtotal_cop, shipping_cop, total_cop
		FROM orders WHERE idempotency_key = ?
	`)
		.bind(idempotencyKey)
		.first<{
			id: string;
			status: string;
			subtotal_cop: number;
			shipping_cop: number | null;
			total_cop: number | null;
		}>();

	if (!existingOrder) {
		return null;
	}

	const existingItems = await env.DB.prepare(`
		SELECT product_id, product_name_es, product_name_en, unit_price_cop,
			quantity, fulfillment_type
		FROM order_items WHERE order_id = ?
	`)
		.bind(existingOrder.id)
		.all<{
			product_id: string;
			product_name_es: string;
			product_name_en: string;
			unit_price_cop: number;
			quantity: number;
			fulfillment_type: "reserved" | "backorder_request";
		}>();
	const reservationExpiry = await env.DB.prepare(`
		SELECT MAX(r.expires_at) as expiresAt
		FROM reservations r
		JOIN order_items oi ON oi.id = r.order_item_id
		WHERE oi.order_id = ? AND r.status = 'active'
	`)
		.bind(existingOrder.id)
		.first<{ expiresAt: string | null }>();

	const byProduct = new Map<string, OrderLineResponse>();
	for (const row of existingItems.results) {
		const line = byProduct.get(row.product_id) ?? {
			productId: row.product_id,
			nameEs: row.product_name_es,
			nameEn: row.product_name_en,
			unitPriceCop: row.unit_price_cop,
			requestedQuantity: 0,
			reservedQuantity: 0,
			backorderQuantity: 0,
		};
		line.requestedQuantity += row.quantity;
		if (row.fulfillment_type === "reserved") {
			line.reservedQuantity += row.quantity;
		} else {
			line.backorderQuantity += row.quantity;
		}
		byProduct.set(row.product_id, line);
	}

	return {
		orderId: existingOrder.id,
		status: existingOrder.status,
		subtotalCop: existingOrder.subtotal_cop,
		shippingCop: existingOrder.shipping_cop,
		totalCop: existingOrder.total_cop,
		reservationExpiresAt: reservationExpiry?.expiresAt ?? null,
		items: Array.from(byProduct.values()),
	};
}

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
		// Si el navegador reintenta el mismo envío (por ejemplo, se recargó la
		// página justo después de que este pedido ya se hubiera creado, antes de
		// que el script recibiera la respuesta), esta misma llave ya existe:
		// devolvemos el pedido que ya se creó en vez de crear uno duplicado.
		if (checkout.idempotencyKey) {
			const existing = await loadExistingOrderResponse(checkout.idempotencyKey);
			if (existing) {
				return jsonResponse(existing, 200);
			}
		}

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
					id, customer_name, customer_phone, department, city,
					delivery_address, notes, language, payment_method,
					subtotal_cop, privacy_consent_at, idempotency_key
				) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			`).bind(
				orderId,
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
				checkout.idempotencyKey,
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

		// Dos envíos con la misma idempotency_key llegaron a la vez (carrera real,
		// no el caso normal de recarga): el índice único rechazó el segundo
		// INSERT. El primero sí quedó creado, así que lo devolvemos en vez de
		// fallar.
		if (
			checkout.idempotencyKey &&
			errorMessage.includes("UNIQUE constraint failed") &&
			errorMessage.includes("idempotency_key")
		) {
			const existing = await loadExistingOrderResponse(checkout.idempotencyKey);
			if (existing) {
				return jsonResponse(existing, 200);
			}
		}

		console.error("Failed to create a Bruma order in D1.", error);
		return jsonResponse({ error: "order_creation_failed" }, 500);
	}
};
