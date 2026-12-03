import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../../lib/http";
import { duplicateSection, loadSection, moveSection } from "../../../../../lib/home/queries";
import { parseSectionForm } from "../../../../../lib/home/validate";
import { deleteStoredImages, storeImage } from "../../../../../lib/media/images";

export const prerender = false;

// One photo of at most 5MB plus the text fields and multipart boundaries.
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export const POST: APIRoute = async ({ request, params }) => {
	const id = params.id;
	const section = id ? await loadSection(env.DB, id) : null;
	if (!section) {
		return redirectTo("/admin/home?error=section_not_found");
	}

	const editPath = `/admin/home/sections/${section.id}/edit`;

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${editPath}?error=request_too_large`);
	}

	const action = formData.get("_action");

	if (action === "move_up" || action === "move_down") {
		await moveSection(env.DB, section.id, action === "move_up" ? "up" : "down");
		return redirectTo("/admin/home");
	}

	if (action === "show" || action === "hide") {
		await env.DB.prepare(
			"UPDATE home_sections SET is_visible = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		)
			.bind(action === "show" ? 1 : 0, section.id)
			.run();
		return redirectTo("/admin/home");
	}

	if (action === "duplicate") {
		const newId = await duplicateSection(env.DB, env.MEDIA, env.MEDIA_PUBLIC_URL, section);
		return redirectTo(`/admin/home/sections/${newId}/edit?success=section_duplicated`);
	}

	if (action === "delete") {
		if (formData.get("confirm") !== "on") {
			return redirectTo(`${editPath}?error=confirm_required`);
		}

		await env.DB.batch([
			env.DB.prepare("DELETE FROM home_gallery_images WHERE section_id = ?").bind(section.id),
			env.DB.prepare("DELETE FROM home_sections WHERE id = ?").bind(section.id),
		]);
		await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [
			section.image_url,
			...section.images.map((image) => image.image_url),
		]);
		return redirectTo("/admin/home?success=section_deleted");
	}

	if (action !== "update") {
		return redirectTo(editPath);
	}

	// The kind never changes after creation; it comes from the stored row, not the form.
	const parsed = await parseSectionForm(formData, section.kind, !!section.image_url);
	if (!parsed.ok) {
		return redirectTo(`${editPath}?error=${parsed.error}`);
	}

	const values = parsed.value;
	let imageUrl = section.image_url;
	let replacedImageUrl: string | null = null;

	if (values.image) {
		imageUrl = await storeImage(env.MEDIA, env.MEDIA_PUBLIC_URL, "home", values.image);
		replacedImageUrl = section.image_url;
	} else if (values.removeImage) {
		imageUrl = null;
		replacedImageUrl = section.image_url;
	}

	await env.DB.prepare(`
		UPDATE home_sections
		SET is_visible = ?, eyebrow = ?, title = ?, title_emphasis = ?, body = ?,
			image_url = ?, image_alt = ?, image_side = ?, video_provider = ?, video_id = ?,
			nav_label = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`)
		.bind(
			values.isVisible ? 1 : 0,
			values.eyebrow,
			values.title,
			values.titleEmphasis,
			values.body,
			imageUrl,
			values.imageAlt,
			values.imageSide,
			values.video?.provider ?? null,
			values.video?.id ?? null,
			values.navLabel,
			section.id,
		)
		.run();

	await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [replacedImageUrl]);

	return redirectTo("/admin/home?success=section_saved");
};
