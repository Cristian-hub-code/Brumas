import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../lib/http";
import { parseRegisterForm } from "../../../lib/customers/validate";
import { hashPassword } from "../../../lib/customers/password";
import { createCustomerSessionCookie } from "../../../lib/customers/session";

export const prerender = false;

const MAX_REQUEST_BYTES = 8_000;

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const registration = parseRegisterForm(formData);
	if (!registration) {
		return Response.redirect(
			new URL("/cuenta/registro?error=invalid_data", request.url),
			303,
		);
	}

	const existing = await env.DB.prepare(
		"SELECT id FROM customers WHERE email = ?",
	)
		.bind(registration.email)
		.first();

	if (existing) {
		return Response.redirect(
			new URL("/cuenta/registro?error=email_exists", request.url),
			303,
		);
	}

	const { hash, salt, iterations } = await hashPassword(registration.password);
	const id = crypto.randomUUID();

	try {
		await env.DB.prepare(`
			INSERT INTO customers (
				id, email, password_hash, password_salt, password_iterations,
				full_name, phone
			) VALUES (?, ?, ?, ?, ?, ?, ?)
		`)
			.bind(
				id,
				registration.email,
				hash,
				salt,
				iterations,
				registration.fullName,
				registration.phone,
			)
			.run();
	} catch (error) {
		// A concurrent registration with the same email can slip past the
		// SELECT check above; the UNIQUE constraint on customers.email is the
		// actual source of truth here.
		const message = error instanceof Error ? error.message : "";
		if (message.includes("UNIQUE constraint failed")) {
			return Response.redirect(
				new URL("/cuenta/registro?error=email_exists", request.url),
				303,
			);
		}

		console.error("Failed to create a Bruma customer in D1.", error);
		return jsonResponse({ error: "registration_failed" }, 500);
	}

	const cookie = await createCustomerSessionCookie(
		id,
		env.CUSTOMER_SESSION_SECRET,
	);

	return new Response(null, {
		status: 303,
		headers: { Location: "/cuenta", "Set-Cookie": cookie },
	});
};
