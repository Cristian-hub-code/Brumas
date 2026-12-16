import type { ProductImageRecord, ProductRecord } from "./types";

/** Un pedido que usó un producto ya eliminado, lo mínimo para mostrarlo en /admin. */
export interface ProductOrderReference {
	order_id: string;
	customer_name: string;
	status: string;
}

/** Productos archivados (deleted_at IS NOT NULL): tenían pedidos, así que no se borraron de verdad. */
export async function loadDeletedProducts(
	db: D1Database,
): Promise<Array<ProductRecord & { orders: ProductOrderReference[] }>> {
	const products = await db
		.prepare("SELECT * FROM products WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC")
		.all<ProductRecord>();

	if (products.results.length === 0) {
		return [];
	}

	const placeholders = products.results.map(() => "?").join(", ");
	const orders = await db
		.prepare(
			`SELECT DISTINCT oi.product_id, o.id AS order_id, o.customer_name, o.status
			 FROM order_items oi
			 JOIN orders o ON o.id = oi.order_id
			 WHERE oi.product_id IN (${placeholders})
			 ORDER BY o.created_at DESC`,
		)
		.bind(...products.results.map((product) => product.id))
		.all<ProductOrderReference & { product_id: string }>();

	const ordersByProduct = new Map<string, ProductOrderReference[]>();
	for (const row of orders.results) {
		const list = ordersByProduct.get(row.product_id) ?? [];
		list.push({ order_id: row.order_id, customer_name: row.customer_name, status: row.status });
		ordersByProduct.set(row.product_id, list);
	}

	return products.results.map((product) => ({
		...product,
		orders: ordersByProduct.get(product.id) ?? [],
	}));
}

/** Fotos extra de un producto (la de portada vive en products.image_url), en orden. */
export async function loadProductImages(
	db: D1Database,
	productId: string,
): Promise<ProductImageRecord[]> {
	const result = await db
		.prepare("SELECT * FROM product_images WHERE product_id = ? ORDER BY position")
		.bind(productId)
		.all<ProductImageRecord>();
	return result.results;
}

type MoveDirection = "up" | "down";

/** Intercambia una foto de la galería con la anterior o siguiente del mismo producto. */
export async function moveProductImage(
	db: D1Database,
	id: string,
	direction: MoveDirection,
): Promise<void> {
	const current = await db
		.prepare("SELECT id, product_id, position FROM product_images WHERE id = ?")
		.bind(id)
		.first<{ id: string; product_id: string; position: number }>();
	if (!current) {
		return;
	}

	const neighbor = await db
		.prepare(
			direction === "up"
				? "SELECT id, position FROM product_images WHERE product_id = ? AND position < ? ORDER BY position DESC LIMIT 1"
				: "SELECT id, position FROM product_images WHERE product_id = ? AND position > ? ORDER BY position ASC LIMIT 1",
		)
		.bind(current.product_id, current.position)
		.first<{ id: string; position: number }>();
	if (!neighbor) {
		return;
	}

	await db.batch([
		db.prepare("UPDATE product_images SET position = ? WHERE id = ?").bind(neighbor.position, current.id),
		db.prepare("UPDATE product_images SET position = ? WHERE id = ?").bind(current.position, neighbor.id),
	]);
}
