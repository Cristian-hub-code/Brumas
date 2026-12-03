import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse, readLimitedFormData } from "../../../lib/http";
import { parseProductForm } from "../../../lib/products/validate";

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

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return jsonResponse({ error: "request_too_large" }, 413);
	}

	const product = await parseProductForm(formData);

	if (!product) {
		return jsonResponse({ error: "invalid_product_data" }, 400);
	}

	const existing = await env.DB.prepare(
		"SELECT id FROM products WHERE slug = ?",
	)
		.bind(product.slug)
		.first();

	if (existing) {
		return jsonResponse({ error: "slug_already_exists" }, 409);
	}

	let imageUrl: string | null = null;

	if (product.image) {
		const objectKey = `products/${crypto.randomUUID()}.${extensionFor(product.image.contentType)}`;
		await env.MEDIA.put(objectKey, product.image.bytes, {
			httpMetadata: { contentType: product.image.contentType },
		});
		imageUrl = `${env.MEDIA_PUBLIC_URL}/${objectKey}`;
	}

	const id = crypto.randomUUID();

	await env.DB.prepare(`
		INSERT INTO products (
			id, slug, name_es, name_en, description_es, description_en,
			image_url, price_cop, stock_quantity, is_active
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`)
		.bind(
			id,
			product.slug,
			product.nameEs,
			product.nameEn,
			product.descriptionEs,
			product.descriptionEn,
			imageUrl,
			product.priceCop,
			product.stockQuantity,
			product.isActive ? 1 : 0,
		)
		.run();

	return new Response(null, {
		status: 303,
		headers: { Location: "/admin" },
	});
};
