const productFormErrors: Record<string, string> = {
	invalid_product_data:
		"Revisa los datos: el slug solo admite minúsculas, números y guiones; nombre, precio y stock son obligatorios; la foto debe ser PNG, JPG o WEBP real de máximo 5MB.",
	slug_already_exists: "Ya existe otro producto con ese slug. Usa uno diferente.",
	request_too_large: "La foto es demasiado pesada. El máximo es 5MB.",
	product_not_found: "Ese producto ya no existe.",
	invalid_gallery_images: "Elige al menos una foto para agregar a la galería.",
	too_many_images: "Puedes subir hasta 4 fotos a la vez. Agrega el resto en otra subida.",
	invalid_image: "Cada foto debe ser PNG, JPG o WEBP real de máximo 5MB.",
	confirm_required: "Marca la casilla de confirmación para eliminar el producto.",
	no_selection: "Selecciona al menos un producto.",
};

const productSuccess: Record<string, string> = {
	product_created: "Producto creado.",
	product_saved: "Producto guardado.",
	product_activated: "Producto activado: ya se puede comprar.",
	product_deactivated: "Producto desactivado: ya no se puede comprar.",
	product_deleted: "Producto eliminado.",
	product_archived:
		"Este producto ya tenía pedidos asociados, así que no se borró de verdad: quedó en \"Eliminados\", donde se ve en qué pedido se usó.",
	product_restored: "Producto restaurado: ya no aparece en Eliminados.",
	images_added: "Fotos agregadas a la galería.",
	image_deleted: "Foto eliminada de la galería.",
};

export function productFormError(url: URL): string | null {
	return productFormErrors[url.searchParams.get("error") ?? ""] ?? null;
}

export function productFormSuccess(url: URL): string | null {
	return productSuccess[url.searchParams.get("success") ?? ""] ?? null;
}
