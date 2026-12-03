import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../../lib/http";
import { parseAddressForm } from "../../../../lib/customers/validate";

export const prerender = false;

const MAX_REQUEST_BYTES = 8_000;

export const POST: APIRoute = async ({ request, params, locals }) => {
	const customerId = locals.customerId;
	if (!customerId) {
		return jsonResponse({ error: "unauthorized" }, 401);
	}

	const id = params.id;
	if (!id) {
		return jsonResponse({ error: "missing_address_id" }, 400);
	}

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const action = formData.get("_action");

	// Every statement below filters by customer_id too, not just id: without
	// that, a customer could guess another customer's address id and edit or
	// delete it (IDOR) — unlike the admin panel, this is multi-tenant data.
	if (action === "delete") {
		await env.DB.prepare(
			"DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?",
		)
			.bind(id, customerId)
			.run();

		return new Response(null, {
			status: 303,
			headers: { Location: "/cuenta/direcciones" },
		});
	}

	if (action === "set_default") {
		await env.DB.prepare(
			"UPDATE customer_addresses SET is_default = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND customer_id = ?",
		)
			.bind(id, customerId)
			.run();

		return new Response(null, {
			status: 303,
			headers: { Location: "/cuenta/direcciones" },
		});
	}

	const address = parseAddressForm(formData);
	if (!address) {
		return Response.redirect(
			new URL("/cuenta/direcciones?error=invalid_data", request.url),
			303,
		);
	}

	await env.DB.prepare(`
		UPDATE customer_addresses
		SET label = ?, department = ?, city = ?, delivery_address = ?,
			is_default = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ? AND customer_id = ?
	`)
		.bind(
			address.label,
			address.department,
			address.city,
			address.deliveryAddress,
			address.isDefault ? 1 : 0,
			id,
			customerId,
		)
		.run();

	return new Response(null, {
		status: 303,
		headers: { Location: "/cuenta/direcciones" },
	});
};
