import { env } from "cloudflare:workers";
import { defineMiddleware } from "astro/middleware";
import { hasValidSession } from "./lib/admin/session";

const PUBLIC_ADMIN_PATHS = new Set([
	"/admin/login",
	"/api/admin/login",
	"/admin/olvide-contrasena",
	"/api/admin/forgot-password",
	"/admin/restablecer-contrasena",
	"/api/admin/reset-password",
]);

export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;
	const isAdminPage = pathname.startsWith("/admin");
	const isAdminApi = pathname.startsWith("/api/admin");

	if (isAdminPage || isAdminApi) {
		if (PUBLIC_ADMIN_PATHS.has(pathname)) {
			return next();
		}

		const authenticated = await hasValidSession(
			context.request.headers.get("cookie"),
			env.ADMIN_SESSION_SECRET,
		);

		if (authenticated) {
			return next();
		}

		if (isAdminApi) {
			return new Response(JSON.stringify({ error: "unauthorized" }), {
				status: 401,
				headers: { "Content-Type": "application/json; charset=utf-8" },
			});
		}

		return context.redirect("/admin/login");
	}

	return next();
});
