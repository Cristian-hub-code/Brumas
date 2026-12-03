import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { isSectionKind } from "../../../../lib/home/types";
import { parseSectionForm } from "../../../../lib/home/validate";
import { storeImage } from "../../../../lib/media/images";

export const prerender = false;

// One photo of at most 5MB plus the text fields and multipart boundaries.
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo("/admin/home?error=request_too_large");
	}

	const kind = formData.get("kind");
	if (!isSectionKind(kind)) {
		return redirectTo("/admin/home?error=invalid_section");
	}

	const parsed = await parseSectionForm(formData, kind, false);
	if (!parsed.ok) {
		return redirectTo(`/admin/home/sections/new?kind=${kind}&error=${parsed.error}`);
	}

	const section = parsed.value;
	const imageUrl = section.image
		? await storeImage(env.MEDIA, env.MEDIA_PUBLIC_URL, "home", section.image)
		: null;
	const id = crypto.randomUUID();

	// New sections go to the end of the page.
	await env.DB.prepare(`
		INSERT INTO home_sections (
			id, kind, position, is_visible, eyebrow, title, title_emphasis, body,
			image_url, image_alt, image_side, video_provider, video_id, nav_label
		)
		SELECT ?, ?, COALESCE(MAX(position), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
		FROM home_sections
	`)
		.bind(
			id,
			kind,
			section.isVisible ? 1 : 0,
			section.eyebrow,
			section.title,
			section.titleEmphasis,
			section.body,
			imageUrl,
			section.imageAlt,
			section.imageSide,
			section.video?.provider ?? null,
			section.video?.id ?? null,
			section.navLabel,
		)
		.run();

	return kind === "gallery"
		? redirectTo(`/admin/home/sections/${id}/edit?success=gallery_created`)
		: redirectTo("/admin/home?success=section_created");
};
