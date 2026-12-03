import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../../lib/http";
import { parseProductForm } from "../../../../lib/products/validate";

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
		return jsonResponse({ error: "missing_product_id" }, 400);
	}

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const action = formData.get("_action");

	if (action === "deactivate" || action === "activate") {
		await env.DB.prepare(
			"UPDATE products SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		)
			.bind(action === "activate" ? 1 : 0, id)
			.run();

		return new Response(null, { status: 303, headers: { Location: "/admin" } });
	}

	const product = await parseProductForm(formData);
	if (!product) {
		return jsonResponse({ error: "invalid_product_data" }, 400);
	}

	const existingWithSlug = await env.DB.prepare(
		"SELECT id FROM products WHERE slug = ? AND id != ?",
	)
		.bind(product.slug, id)
		.first();

	if (existingWithSlug) {
		return jsonResponse({ error: "slug_already_exists" }, 409);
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

	return new Response(null, { status: 303, headers: { Location: "/admin" } });
};
