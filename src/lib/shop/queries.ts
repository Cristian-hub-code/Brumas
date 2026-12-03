// Productos que ve el cliente en la tienda de la página de inicio.

export interface ShopProduct {
	id: string;
	slug: string;
	name_es: string;
	description_es: string;
	image_url: string | null;
	price_cop: number;
	stock_quantity: number;
}

/** A partir de esta cantidad (inclusive) la tarjeta avisa "Últimas N unidades". */
export const LOW_STOCK_THRESHOLD = 5;

/**
 * Solo productos activos. El stock que se muestra es orientativo: el que manda es el
 * de los triggers de reservations al crear el pedido (ver migrations/0003).
 */
export async function loadShopProducts(db: D1Database): Promise<ShopProduct[]> {
	const result = await db
		.prepare(`
			SELECT id, slug, name_es, description_es, image_url, price_cop, stock_quantity
			FROM products
			WHERE is_active = 1
			ORDER BY created_at, name_es
		`)
		.all<ShopProduct>();
	return result.results;
}

/** 30000 → "$30.000", igual que en /admin. El carrito (Cart.astro) usa la misma forma. */
export function formatCop(value: number): string {
	return `$${value.toLocaleString("es-CO")}`;
}

/**
 * Agotado (stock 0): la tarjeta se muestra, pero sin botón de agregar. orders.ts
 * aceptaría el pedido como backorder_request; por ahora la tienda no lo ofrece.
 */
export type StockState = "available" | "low" | "sold_out";

export function stockState(stock: number): StockState {
	if (stock <= 0) {
		return "sold_out";
	}
	return stock <= LOW_STOCK_THRESHOLD ? "low" : "available";
}
