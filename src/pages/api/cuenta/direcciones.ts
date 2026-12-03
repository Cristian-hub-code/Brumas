import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../lib/http";
import { parseAddressForm } from "../../../lib/customers/validate";

export const prerender = false;

const MAX_REQUEST_BYTES = 8_000;
const MAX_ADDRESSES_PER_CUSTOMER = 10;

export const POST: APIRoute = async ({ request, locals }) => {
	const customerId = locals.customerId;
	if (!customerId) {
		return jsonResponse({ error: "unauthorized" }, 401);
	}

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const address = parseAddressForm(formData);
	if (!address) {
		return Response.redirect(
			new URL("/cuenta/direcciones?error=invalid_data", request.url),
			303,
		);
	}

	const countRow = await env.DB.prepare(
		"SELECT COUNT(*) as count FROM customer_addresses WHERE customer_id = ?",
	)
		.bind(customerId)
		.first<{ count: number }>();

	if ((countRow?.count ?? 0) >= MAX_ADDRESSES_PER_CUSTOMER) {
		return Response.redirect(
			new URL("/cuenta/direcciones?error=too_many", request.url),
			303,
		);
	}

	const id = crypto.randomUUID();
	await env.DB.prepare(`
		INSERT INTO customer_addresses (
			id, customer_id, label, department, city, delivery_address, is_default
		) VALUES (?, ?, ?, ?, ?, ?, ?)
	`)
		.bind(
			id,
			customerId,
			address.label,
			address.department,
			address.city,
			address.deliveryAddress,
			address.isDefault ? 1 : 0,
		)
		.run();

	return new Response(null, {
		status: 303,
		headers: { Location: "/cuenta/direcciones" },
	});
};
