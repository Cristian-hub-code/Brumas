import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { jsonResponse } from "../../../../lib/http";
import { parseProductForm } from "../../../../lib/products/validate";

export const prerender = false;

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

export const POST: APIRoute = async ({ request, params }) => {
	const id = params.id;
	if (!id) {
		return jsonResponse({ error: "missing_product_id" }, 400);
	}

	const formData = await request.formData();
	const action = formData.get("_action");

	if (action === "deactivate" || action === "activate") {
		await env.DB.prepare(
			"UPDATE products SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		)
			.bind(action === "activate" ? 1 : 0, id)
			.run();

		return new Response(null, { status: 303, headers: { Location: "/admin" } });
	}

	const product = parseProductForm(formData);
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

	if (product.image) {
		const objectKey = `products/${crypto.randomUUID()}.${extensionFor(product.image.type)}`;
		await env.MEDIA.put(objectKey, await product.image.arrayBuffer(), {
			httpMetadata: { contentType: product.image.type },
		});
		imageUrl = `${env.MEDIA_PUBLIC_URL}/${objectKey}`;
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
