// Productos que ve el cliente en la tienda de la página de inicio.

export interface ShopProduct {
	id: string;
	slug: string;
	name_es: string;
	description_es: string;
	image_url: string | null;
	price_cop: number;
	stock_quantity: number;
	// Fotos extra de product_images, en orden, sin incluir la de portada (image_url).
	gallery_urls: string[];
}

/** A partir de esta cantidad (inclusive) la tarjeta avisa "Últimas N unidades". */
export const LOW_STOCK_THRESHOLD = 5;

/**
 * Solo productos activos. El stock que se muestra es orientativo: el que manda es el
 * de los triggers de reservations al crear el pedido (ver migrations/0003).
 */
export async function loadShopProducts(db: D1Database): Promise<ShopProduct[]> {
	const [productsResult, imagesResult] = await Promise.all([
		db
			.prepare(`
				SELECT id, slug, name_es, description_es, image_url, price_cop, stock_quantity
				FROM products
				WHERE is_active = 1
				ORDER BY created_at, name_es
			`)
			.all<Omit<ShopProduct, "gallery_urls">>(),
		db
			.prepare(`
				SELECT product_images.product_id AS product_id, product_images.image_url AS image_url
				FROM product_images
				JOIN products ON products.id = product_images.product_id
				WHERE products.is_active = 1
				ORDER BY product_images.product_id, product_images.position
			`)
			.all<{ product_id: string; image_url: string }>(),
	]);

	const galleryByProduct = new Map<string, string[]>();
	for (const row of imagesResult.results) {
		const list = galleryByProduct.get(row.product_id) ?? [];
		list.push(row.image_url);
		galleryByProduct.set(row.product_id, list);
	}

	return productsResult.results.map((product) => ({
		...product,
		gallery_urls: galleryByProduct.get(product.id) ?? [],
	}));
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
