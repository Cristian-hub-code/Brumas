import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { verifyCredentials } from "../../../lib/admin/credentials";
import { createSessionCookie } from "../../../lib/admin/session";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const formData = await request.formData();
	const username = String(formData.get("username") ?? "");
	const password = String(formData.get("password") ?? "");

	const isValid = await verifyCredentials(
		username,
		password,
		env.ADMIN_USERNAME,
		env.ADMIN_PASSWORD,
	);

	if (!isValid) {
		return Response.redirect(
			new URL("/admin/login?error=1", request.url),
			303,
		);
	}

	const cookie = await createSessionCookie(env.ADMIN_SESSION_SECRET);

	return new Response(null, {
		status: 303,
		headers: {
			Location: "/admin",
			"Set-Cookie": cookie,
		},
	});
};
