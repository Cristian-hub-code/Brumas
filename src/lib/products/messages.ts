const productFormErrors: Record<string, string> = {
	invalid_product_data:
		"Revisa los datos: el slug solo admite minúsculas, números y guiones; nombre, precio y stock son obligatorios; la foto debe ser PNG, JPG o WEBP real de máximo 5MB.",
	slug_already_exists: "Ya existe otro producto con ese slug. Usa uno diferente.",
	request_too_large: "La foto es demasiado pesada. El máximo es 5MB.",
};

const productSuccess: Record<string, string> = {
	product_created: "Producto creado.",
	product_saved: "Producto guardado.",
	product_activated: "Producto activado: ya se puede comprar.",
	product_deactivated: "Producto desactivado: ya no se puede comprar.",
};

export function productFormError(url: URL): string | null {
	return productFormErrors[url.searchParams.get("error") ?? ""] ?? null;
}

export function productFormSuccess(url: URL): string | null {
	return productSuccess[url.searchParams.get("success") ?? ""] ?? null;
}
