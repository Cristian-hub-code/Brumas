import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../../../lib/http";
import { MAX_IMAGE_BYTES, storeImage } from "../../../../../../lib/media/images";
import { MAX_GALLERY_UPLOAD, parseGalleryUpload } from "../../../../../../lib/home/validate";

export const prerender = false;

// Up to MAX_GALLERY_UPLOAD photos of at most 5MB each, plus multipart overhead.
// Kept small because the whole body is buffered in the Worker's memory.
const MAX_REQUEST_BYTES = MAX_GALLERY_UPLOAD * MAX_IMAGE_BYTES + 1024 * 1024;

export const POST: APIRoute = async ({ request, params }) => {
	const section = params.id
		? await env.DB.prepare("SELECT id, kind FROM home_sections WHERE id = ?")
				.bind(params.id)
				.first<{ id: string; kind: string }>()
		: null;
	if (!section || section.kind !== "gallery") {
		return redirectTo("/admin/home?error=section_not_found");
	}

	const editPath = `/admin/home/sections/${section.id}/edit`;

	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${editPath}?error=request_too_large`);
	}

	const parsed = await parseGalleryUpload(formData);
	if (!parsed.ok) {
		return redirectTo(`${editPath}?error=${parsed.error}`);
	}

	const last = await env.DB.prepare(
		"SELECT COALESCE(MAX(position), 0) AS position FROM home_gallery_images WHERE section_id = ?",
	)
		.bind(section.id)
		.first<{ position: number }>();
	let position = last?.position ?? 0;

	const statements: D1PreparedStatement[] = [];
	for (const image of parsed.value) {
		const imageUrl = await storeImage(env.MEDIA, env.MEDIA_PUBLIC_URL, "home", image);
		position += 1;
		statements.push(
			env.DB.prepare(
				"INSERT INTO home_gallery_images (id, section_id, image_url, position) VALUES (?, ?, ?, ?)",
			).bind(crypto.randomUUID(), section.id, imageUrl, position),
		);
	}
	await env.DB.batch(statements);

	return redirectTo(`${editPath}?success=images_added`);
};
