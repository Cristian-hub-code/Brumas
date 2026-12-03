import type { APIRoute } from "astro";
import { clearCustomerSessionCookie } from "../../../lib/customers/session";

export const prerender = false;

export const POST: APIRoute = async () => {
	return new Response(null, {
		status: 303,
		headers: {
			Location: "/cuenta/login",
			"Set-Cookie": clearCustomerSessionCookie(),
		},
	});
};
