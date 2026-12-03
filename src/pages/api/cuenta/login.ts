import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../lib/http";
import { parseLoginForm } from "../../../lib/customers/validate";
import { verifyPassword } from "../../../lib/customers/password";
import { createCustomerSessionCookie } from "../../../lib/customers/session";
import type { CustomerRow } from "../../../lib/customers/types";

export const prerender = false;

const MAX_REQUEST_BYTES = 8_000;

// Fixed, non-existent credentials used when no account matches the email, so
// a PBKDF2 derivation always runs and login takes the same time either way
// (an unknown email must not be distinguishable from a wrong password).
const DUMMY_SALT = "AAAAAAAAAAAAAAAAAAAAAA==";
const DUMMY_HASH = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
const DUMMY_ITERATIONS = 210_000;

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const login = parseLoginForm(formData);
	if (!login) {
		return Response.redirect(
			new URL("/cuenta/login?error=1", request.url),
			303,
		);
	}

	const customer = await env.DB.prepare(
		`SELECT id, email, password_hash, password_salt, password_iterations,
			full_name, phone, is_active
		FROM customers
		WHERE email = ? AND is_active = 1`,
	)
		.bind(login.email)
		.first<CustomerRow>();

	const isValid = await verifyPassword(
		login.password,
		customer?.password_hash ?? DUMMY_HASH,
		customer?.password_salt ?? DUMMY_SALT,
		customer?.password_iterations ?? DUMMY_ITERATIONS,
	);

	if (!customer || !isValid) {
		return Response.redirect(
			new URL("/cuenta/login?error=1", request.url),
			303,
		);
	}

	const cookie = await createCustomerSessionCookie(
		customer.id,
		env.CUSTOMER_SESSION_SECRET,
	);

	return new Response(null, {
		status: 303,
		headers: { Location: "/cuenta", "Set-Cookie": cookie },
	});
};
