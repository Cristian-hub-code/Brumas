import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { parseSettingsForm } from "../../../../lib/home/validate";
import { SETTINGS_TEXT_FIELDS } from "../../../../lib/home/types";
import { deleteStoredImages, storeImage } from "../../../../lib/media/images";

export const prerender = false;

// One photo of at most 5MB plus the text fields and multipart boundaries.
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;
const FORM_PATH = "/admin/home/hero";

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${FORM_PATH}?error=request_too_large`);
	}

	const parsed = await parseSettingsForm(formData);
	if (!parsed.ok) {
		return redirectTo(`${FORM_PATH}?error=${parsed.error}`);
	}

	const { texts, image, removeImage } = parsed.value;
	const current = await env.DB.prepare(
		"SELECT hero_image_url FROM site_settings WHERE id = 1",
	).first<{ hero_image_url: string | null }>();

	let heroImageUrl = current?.hero_image_url ?? null;
	const replacedImageUrl = image || removeImage ? heroImageUrl : null;

	if (image) {
		heroImageUrl = await storeImage(env.MEDIA, env.MEDIA_PUBLIC_URL, "home", image);
	} else if (removeImage) {
		heroImageUrl = null;
	}

	// Column names come from the SETTINGS_TEXT_FIELDS whitelist, never from the request.
	const columns = SETTINGS_TEXT_FIELDS.map((field) => `${field.key} = ?`).join(", ");
	await env.DB.prepare(
		`UPDATE site_settings SET ${columns}, hero_image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1`,
	)
		.bind(...SETTINGS_TEXT_FIELDS.map((field) => texts[field.key]), heroImageUrl)
		.run();

	await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [replacedImageUrl]);

	return redirectTo("/admin/home?success=settings_saved");
};
