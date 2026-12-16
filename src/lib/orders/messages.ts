const orderErrors: Record<string, string> = {
	order_not_found: "Ese pedido ya no existe.",
	invalid_status: "El pedido ya cambió de estado; recarga la página para ver el estado actual.",
};

const orderSuccess: Record<string, string> = {
	order_dispatched: "Pedido marcado como despachado.",
	order_completed: "Pedido marcado como completado.",
	order_discarded: "Pedido descartado. El stock que tenía reservado volvió a estar disponible.",
};

export function orderFormError(url: URL): string | null {
	return orderErrors[url.searchParams.get("error") ?? ""] ?? null;
}

export function orderFormSuccess(url: URL): string | null {
	return orderSuccess[url.searchParams.get("success") ?? ""] ?? null;
}
