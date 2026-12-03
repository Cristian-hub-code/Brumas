import { copyStoredImage } from "../media/images";
import type {
	GalleryImage,
	HomeSection,
	HomeSectionWithImages,
	SiteSettings,
} from "./types";

export async function loadSettings(db: D1Database): Promise<SiteSettings | null> {
	return db.prepare("SELECT * FROM site_settings WHERE id = 1").first<SiteSettings>();
}

/** Sections in display order, each with its gallery photos (empty for other kinds). */
export async function loadSections(
	db: D1Database,
	options: { visibleOnly: boolean },
): Promise<HomeSectionWithImages[]> {
	const visibility = options.visibleOnly ? "WHERE s.is_visible = 1" : "";
	const [sections, images] = await db.batch<HomeSection | GalleryImage>([
		db.prepare(`SELECT * FROM home_sections s ${visibility} ORDER BY position, created_at`),
		db.prepare(`
			SELECT i.* FROM home_gallery_images i
			JOIN home_sections s ON s.id = i.section_id
			${visibility}
			ORDER BY i.position, i.created_at
		`),
	]);

	const imagesBySection = new Map<string, GalleryImage[]>();
	for (const image of images.results as GalleryImage[]) {
		const list = imagesBySection.get(image.section_id) ?? [];
		list.push(image);
		imagesBySection.set(image.section_id, list);
	}

	return (sections.results as HomeSection[]).map((section) => ({
		...section,
		images: imagesBySection.get(section.id) ?? [],
	}));
}

export async function loadSection(
	db: D1Database,
	id: string,
): Promise<HomeSectionWithImages | null> {
	const [sections, images] = await db.batch<HomeSection | GalleryImage>([
		db.prepare("SELECT * FROM home_sections WHERE id = ?").bind(id),
		db
			.prepare(
				"SELECT * FROM home_gallery_images WHERE section_id = ? ORDER BY position, created_at",
			)
			.bind(id),
	]);

	const section = sections.results[0] as HomeSection | undefined;
	return section ? { ...section, images: images.results as GalleryImage[] } : null;
}

export type MoveDirection = "up" | "down";

/** Swaps a section with the one just above or below it. */
export async function moveSection(
	db: D1Database,
	id: string,
	direction: MoveDirection,
): Promise<void> {
	const current = await db
		.prepare("SELECT id, position FROM home_sections WHERE id = ?")
		.bind(id)
		.first<{ id: string; position: number }>();
	if (!current) {
		return;
	}

	const neighbor = await db
		.prepare(
			direction === "up"
				? "SELECT id, position FROM home_sections WHERE position < ? ORDER BY position DESC LIMIT 1"
				: "SELECT id, position FROM home_sections WHERE position > ? ORDER BY position ASC LIMIT 1",
		)
		.bind(current.position)
		.first<{ id: string; position: number }>();
	if (!neighbor) {
		return;
	}

	await db.batch([
		db
			.prepare("UPDATE home_sections SET position = ? WHERE id = ?")
			.bind(neighbor.position, current.id),
		db
			.prepare("UPDATE home_sections SET position = ? WHERE id = ?")
			.bind(current.position, neighbor.id),
	]);
}

/** Swaps a gallery photo with the one just before or after it in the same gallery. */
export async function moveGalleryImage(
	db: D1Database,
	id: string,
	direction: MoveDirection,
): Promise<void> {
	const current = await db
		.prepare("SELECT id, section_id, position FROM home_gallery_images WHERE id = ?")
		.bind(id)
		.first<{ id: string; section_id: string; position: number }>();
	if (!current) {
		return;
	}

	const neighbor = await db
		.prepare(
			direction === "up"
				? "SELECT id, position FROM home_gallery_images WHERE section_id = ? AND position < ? ORDER BY position DESC LIMIT 1"
				: "SELECT id, position FROM home_gallery_images WHERE section_id = ? AND position > ? ORDER BY position ASC LIMIT 1",
		)
		.bind(current.section_id, current.position)
		.first<{ id: string; position: number }>();
	if (!neighbor) {
		return;
	}

	await db.batch([
		db
			.prepare("UPDATE home_gallery_images SET position = ? WHERE id = ?")
			.bind(neighbor.position, current.id),
		db
			.prepare("UPDATE home_gallery_images SET position = ? WHERE id = ?")
			.bind(current.position, neighbor.id),
	]);
}

/**
 * Copia una sección (con sus fotos, cada una a un archivo nuevo en R2) al final
 * de la página, oculta, y devuelve el id de la copia.
 */
export async function duplicateSection(
	db: D1Database,
	bucket: R2Bucket,
	publicBaseUrl: string,
	section: HomeSectionWithImages,
): Promise<string> {
	const newId = crypto.randomUUID();
	const imageUrl = await copyStoredImage(bucket, publicBaseUrl, section.image_url);
	const galleryCopies = await Promise.all(
		section.images.map(async (image) => ({
			image,
			url: await copyStoredImage(bucket, publicBaseUrl, image.image_url),
		})),
	);

	await db.batch([
		db
			.prepare(`
				INSERT INTO home_sections (
					id, kind, position, is_visible, eyebrow, title, title_emphasis, body,
					image_url, image_alt, image_side, video_provider, video_id, nav_label
				)
				SELECT ?, ?, COALESCE(MAX(position), 0) + 1, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ''
				FROM home_sections
			`)
			.bind(
				newId,
				section.kind,
				section.eyebrow,
				section.title ? `${section.title.slice(0, 152)} (copia)` : "",
				section.title_emphasis,
				section.body,
				imageUrl,
				section.image_alt,
				section.image_side,
				section.video_provider,
				section.video_id,
			),
		...galleryCopies
			.filter((copy) => copy.url)
			.map((copy) =>
				db
					.prepare(
						"INSERT INTO home_gallery_images (id, section_id, image_url, caption, position) VALUES (?, ?, ?, ?, ?)",
					)
					.bind(crypto.randomUUID(), newId, copy.url, copy.image.caption, copy.image.position),
			),
	]);

	return newId;
}

/** Stable in-page anchor for a section (used by the header menu and hero button). */
export function sectionAnchor(id: string): string {
	return `seccion-${id.slice(0, 8)}`;
}

/** Splits a text field into paragraphs on blank lines. */
export function paragraphs(body: string): string[] {
	return body
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter(Boolean);
}
