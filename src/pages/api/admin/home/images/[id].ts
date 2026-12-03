import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../../lib/http";
import { moveGalleryImage } from "../../../../../lib/home/queries";
import { readCaption } from "../../../../../lib/home/validate";
import { deleteStoredImages } from "../../../../../lib/media/images";

export const prerender = false;

// Text-only forms (caption, move, delete).
const MAX_REQUEST_BYTES = 16_000;

export const POST: APIRoute = async ({ request, params }) => {
	const image = params.id
		? await env.DB.prepare(
				"SELECT id, section_id, image_url FROM home_gallery_images WHERE id = ?",
			)
				.bind(params.id)
				.first<{ id: string; section_id: string; image_url: string }>()
		: null;
	if (!image) {
		return redirectTo("/admin/home?error=section_not_found");
	}

	const editPath = `/admin/home/sections/${image.section_id}/edit`;

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${editPath}?error=request_too_large`);
	}

	const action = formData.get("_action");

	if (action === "move_up" || action === "move_down") {
		await moveGalleryImage(env.DB, image.id, action === "move_up" ? "up" : "down");
		return redirectTo(editPath);
	}

	if (action === "delete") {
		await env.DB.prepare("DELETE FROM home_gallery_images WHERE id = ?").bind(image.id).run();
		await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [image.image_url]);
		return redirectTo(`${editPath}?success=image_deleted`);
	}

	if (action === "update") {
		const caption = readCaption(formData);
		if (caption === null) {
			return redirectTo(`${editPath}?error=invalid_section`);
		}

		await env.DB.prepare("UPDATE home_gallery_images SET caption = ? WHERE id = ?")
			.bind(caption, image.id)
			.run();
		return redirectTo(`${editPath}?success=image_saved`);
	}

	return redirectTo(editPath);
};
