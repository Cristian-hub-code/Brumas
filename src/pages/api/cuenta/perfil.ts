import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../lib/http";
import {
	parsePasswordChangeForm,
	parseProfileForm,
} from "../../../lib/customers/validate";
import { hashPassword, verifyPassword } from "../../../lib/customers/password";
import type { CustomerRow } from "../../../lib/customers/types";

export const prerender = false;

const MAX_REQUEST_BYTES = 8_000;

export const POST: APIRoute = async ({ request, locals }) => {
	const customerId = locals.customerId;
	if (!customerId) {
		return jsonResponse({ error: "unauthorized" }, 401);
	}

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	if (formData.get("_action") === "password") {
		const change = parsePasswordChangeForm(formData);
		if (!change) {
			return Response.redirect(
				new URL("/cuenta/perfil?error=invalid_password", request.url),
				303,
			);
		}

		const customer = await env.DB.prepare(
			"SELECT password_hash, password_salt, password_iterations FROM customers WHERE id = ?",
		)
			.bind(customerId)
			.first<
				Pick<CustomerRow, "password_hash" | "password_salt" | "password_iterations">
			>();

		const currentIsValid =
			customer !== null &&
			(await verifyPassword(
				change.currentPassword,
				customer.password_hash,
				customer.password_salt,
				customer.password_iterations,
			));

		if (!currentIsValid) {
			return Response.redirect(
				new URL("/cuenta/perfil?error=wrong_password", request.url),
				303,
			);
		}

		const { hash, salt, iterations } = await hashPassword(change.newPassword);
		await env.DB.prepare(`
			UPDATE customers
			SET password_hash = ?, password_salt = ?, password_iterations = ?,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`)
			.bind(hash, salt, iterations, customerId)
			.run();

		return Response.redirect(
			new URL("/cuenta/perfil?success=password", request.url),
			303,
		);
	}

	const profile = parseProfileForm(formData);
	if (!profile) {
		return Response.redirect(
			new URL("/cuenta/perfil?error=invalid_data", request.url),
			303,
		);
	}

	await env.DB.prepare(`
		UPDATE customers
		SET full_name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`)
		.bind(profile.fullName, profile.phone, customerId)
		.run();

	return Response.redirect(
		new URL("/cuenta/perfil?success=profile", request.url),
		303,
	);
};
