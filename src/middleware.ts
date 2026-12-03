import { env } from "cloudflare:workers";
import { defineMiddleware } from "astro/middleware";
import { hasValidSession } from "./lib/admin/session";
import { getSessionCustomerId } from "./lib/customers/session";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/api/admin/login"]);
const PUBLIC_CUSTOMER_PATHS = new Set([
	"/cuenta/login",
	"/cuenta/registro",
	"/api/cuenta/login",
	"/api/cuenta/registro",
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

	const isCustomerPage = pathname.startsWith("/cuenta");
	const isCustomerApi = pathname.startsWith("/api/cuenta");

	if (isCustomerPage || isCustomerApi) {
		if (PUBLIC_CUSTOMER_PATHS.has(pathname)) {
			return next();
		}

		const customerId = await getSessionCustomerId(
			context.request.headers.get("cookie"),
			env.CUSTOMER_SESSION_SECRET,
		);

		if (customerId) {
			context.locals.customerId = customerId;
			return next();
		}

		if (isCustomerApi) {
			return new Response(JSON.stringify({ error: "unauthorized" }), {
				status: 401,
				headers: { "Content-Type": "application/json; charset=utf-8" },
			});
		}

		return context.redirect("/cuenta/login");
	}

	return next();
});
