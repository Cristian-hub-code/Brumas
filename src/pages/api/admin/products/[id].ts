import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { parseProductForm } from "../../../../lib/products/validate";
import { deleteStoredImages } from "../../../../lib/media/images";

export const prerender = false;

// Image payload is capped at 5MB (see MAX_IMAGE_BYTES in lib/products/validate.ts);
// this allows headroom for the surrounding multipart fields/boundaries.
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

function extensionFor(mimeType: string): string {
	switch (mimeType) {
		case "image/png":
			return "png";
		case "image/webp":
			return "webp";
		default:
			return "jpg";
	}
}

function objectKeyFromPublicUrl(imageUrl: string): string | null {
	const prefix = `${env.MEDIA_PUBLIC_URL}/`;
	return imageUrl.startsWith(prefix) ? imageUrl.slice(prefix.length) : null;
}

export const POST: APIRoute = async ({ request, params }) => {
	const id = params.id;
	if (!id) {
		return redirectTo("/admin");
	}

	const editPath = `/admin/products/${encodeURIComponent(id)}/edit`;

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${editPath}?error=request_too_large`);
	}

	const action = formData.get("_action");

	if (action === "deactivate" || action === "activate") {
		await env.DB.prepare(
			"UPDATE products SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		)
			.bind(action === "activate" ? 1 : 0, id)
			.run();

		return redirectTo(`/admin?success=${action === "activate" ? "product_activated" : "product_deactivated"}`);
	}

	if (action === "restore") {
		await env.DB.prepare(
			"UPDATE products SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		)
			.bind(id)
			.run();

		return redirectTo("/admin?success=product_restored");
	}

	if (action === "delete") {
		if (formData.get("confirm") !== "on") {
			return redirectTo(`${editPath}?error=confirm_required`);
		}

		const hasOrders = await env.DB.prepare(
			"SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1",
		)
			.bind(id)
			.first();

		if (hasOrders) {
			// No se puede borrar de verdad: order_items todavía apunta a este producto
			// y perdería su nombre y foto en el historial de pedidos. Se archiva en
			// vez de eso (ver migrations/0016_product_soft_delete.sql).
			await env.DB.prepare(
				"UPDATE products SET is_active = 0, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
			)
				.bind(id)
				.run();

			return redirectTo("/admin?success=product_archived");
		}

		const current = await env.DB.prepare(
			"SELECT image_url FROM products WHERE id = ?",
		)
			.bind(id)
			.first<{ image_url: string | null }>();

		const gallery = await env.DB.prepare(
			"SELECT image_url FROM product_images WHERE product_id = ?",
		)
			.bind(id)
			.all<{ image_url: string }>();

		await env.DB.batch([
			env.DB.prepare("DELETE FROM product_images WHERE product_id = ?").bind(id),
			env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id),
		]);

		await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [
			current?.image_url ?? null,
			...gallery.results.map((image) => image.image_url),
		]);

		return redirectTo("/admin?success=product_deleted");
	}

	const product = await parseProductForm(formData);
	if (!product) {
		return redirectTo(`${editPath}?error=invalid_product_data`);
	}

	const existingWithSlug = await env.DB.prepare(
		"SELECT id FROM products WHERE slug = ? AND id != ?",
	)
		.bind(product.slug, id)
		.first();

	if (existingWithSlug) {
		return redirectTo(`${editPath}?error=slug_already_exists`);
	}

	let imageUrl: string | null | undefined;
	let oldObjectKey: string | null = null;

	if (product.image) {
		const current = await env.DB.prepare(
			"SELECT image_url FROM products WHERE id = ?",
		)
			.bind(id)
			.first<{ image_url: string | null }>();

		const objectKey = `products/${crypto.randomUUID()}.${extensionFor(product.image.contentType)}`;
		await env.MEDIA.put(objectKey, product.image.bytes, {
			httpMetadata: { contentType: product.image.contentType },
		});
		imageUrl = `${env.MEDIA_PUBLIC_URL}/${objectKey}`;

		oldObjectKey = current?.image_url
			? objectKeyFromPublicUrl(current.image_url)
			: null;
	}

	if (imageUrl !== undefined) {
		await env.DB.prepare(`
			UPDATE products
			SET slug = ?, name_es = ?, name_en = ?, description_es = ?,
				description_en = ?, price_cop = ?, stock_quantity = ?,
				is_active = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`)
			.bind(
				product.slug,
				product.nameEs,
				product.nameEn,
				product.descriptionEs,
				product.descriptionEn,
				product.priceCop,
				product.stockQuantity,
				product.isActive ? 1 : 0,
				imageUrl,
				id,
			)
			.run();

		if (oldObjectKey) {
			await env.MEDIA.delete(oldObjectKey);
		}
	} else {
		await env.DB.prepare(`
			UPDATE products
			SET slug = ?, name_es = ?, name_en = ?, description_es = ?,
				description_en = ?, price_cop = ?, stock_quantity = ?,
				is_active = ?, updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`)
			.bind(
				product.slug,
				product.nameEs,
				product.nameEn,
				product.descriptionEs,
				product.descriptionEn,
				product.priceCop,
				product.stockQuantity,
				product.isActive ? 1 : 0,
				id,
			)
			.run();
	}

	return redirectTo("/admin?success=product_saved");
};
