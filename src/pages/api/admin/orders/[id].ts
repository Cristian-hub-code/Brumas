import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { completeOrder, discardOrder, dispatchOrder } from "../../../../lib/orders/queries";

export const prerender = false;

// Text-only forms (un solo campo _action).
const MAX_REQUEST_BYTES = 4_000;

const RESULT_SUCCESS: Record<string, string> = {
	dispatch: "order_dispatched",
	complete: "order_completed",
	discard: "order_discarded",
};

export const POST: APIRoute = async ({ request, params }) => {
	const id = params.id;
	if (!id) {
		return redirectTo("/admin/pedidos");
	}

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo("/admin/pedidos?error=invalid_status");
	}

	const action = formData.get("_action");
	if (action !== "dispatch" && action !== "complete" && action !== "discard") {
		return redirectTo("/admin/pedidos");
	}

	const mutate = action === "dispatch" ? dispatchOrder : action === "complete" ? completeOrder : discardOrder;
	const result = await mutate(env.DB, id);

	if (result === "not_found") {
		return redirectTo("/admin/pedidos?error=order_not_found");
	}
	if (result === "invalid_status") {
		return redirectTo("/admin/pedidos?error=invalid_status");
	}

	return redirectTo(`/admin/pedidos?success=${RESULT_SUCCESS[action]}`);
};
