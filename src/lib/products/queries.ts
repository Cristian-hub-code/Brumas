import type { ProductImageRecord } from "./types";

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
