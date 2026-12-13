import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../../lib/http";
import { moveProductImage } from "../../../../../lib/products/queries";
import { deleteStoredImages } from "../../../../../lib/media/images";

export const prerender = false;

// Text-only forms (move, delete).
const MAX_REQUEST_BYTES = 16_000;

export const POST: APIRoute = async ({ request, params }) => {
	const image = params.id
		? await env.DB.prepare(
				"SELECT id, product_id, image_url FROM product_images WHERE id = ?",
			)
				.bind(params.id)
				.first<{ id: string; product_id: string; image_url: string }>()
		: null;
	if (!image) {
		return redirectTo("/admin?error=product_not_found");
	}

	const editPath = `/admin/products/${image.product_id}/edit`;

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${editPath}?error=request_too_large`);
	}

	const action = formData.get("_action");

	if (action === "move_up" || action === "move_down") {
		await moveProductImage(env.DB, image.id, action === "move_up" ? "up" : "down");
		return redirectTo(editPath);
	}

	if (action === "delete") {
		await env.DB.prepare("DELETE FROM product_images WHERE id = ?").bind(image.id).run();
		await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [image.image_url]);
		return redirectTo(`${editPath}?success=image_deleted`);
	}

	return redirectTo(editPath);
};
