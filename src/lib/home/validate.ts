import { readImageField, type UploadedImage } from "../media/images";
import { SETTINGS_TEXT_FIELDS, type SectionKind, type SettingsTextKey } from "./types";
import { parseVideoUrl, type ParsedVideo } from "./video";

export type HomeErrorCode =
	| "invalid_settings"
	| "invalid_section"
	| "invalid_image"
	| "image_required"
	| "invalid_video"
	| "invalid_gallery_images"
	| "too_many_images"
	| "confirm_required"
	| "request_too_large";

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: HomeErrorCode };

/** Kinds whose section form has a photo field, and whether that photo is required. */
const SECTION_IMAGE: Partial<Record<SectionKind, "required" | "optional">> = {
	image_text: "required",
	story: "optional",
};

const TITLE_REQUIRED: ReadonlySet<SectionKind> = new Set(["text", "image_text", "story"]);

export const MAX_GALLERY_UPLOAD = 4;

export function sectionImageMode(kind: SectionKind): "required" | "optional" | null {
	return SECTION_IMAGE[kind] ?? null;
}

export function isTitleRequired(kind: SectionKind): boolean {
	return TITLE_REQUIRED.has(kind);
}

/** Trimmed text ("" when missing), or null when longer than `max`. */
function readText(formData: FormData, key: string, max: number): string | null {
	const value = formData.get(key);
	if (typeof value !== "string") {
		return "";
	}

	// Normalize Windows line breaks so paragraph splitting works the same everywhere.
	const trimmed = value.replace(/\r\n?/g, "\n").trim();
	return trimmed.length <= max ? trimmed : null;
}

export interface ParsedSettings {
	texts: Record<SettingsTextKey, string>;
	image: UploadedImage | null;
	removeImage: boolean;
}

export async function parseSettingsForm(
	formData: FormData,
): Promise<ParseResult<ParsedSettings>> {
	const texts = {} as Record<SettingsTextKey, string>;

	for (const field of SETTINGS_TEXT_FIELDS) {
		const value = readText(formData, field.key, field.max);
		if (value === null || (field.required && value === "")) {
			return { ok: false, error: "invalid_settings" };
		}
		texts[field.key] = value;
	}

	const image = await readImageField(formData.get("hero_image"));
	if (image === "invalid") {
		return { ok: false, error: "invalid_image" };
	}

	return {
		ok: true,
		value: { texts, image, removeImage: formData.get("remove_hero_image") === "on" },
	};
}

export interface ParsedSection {
	eyebrow: string;
	title: string;
	titleEmphasis: string;
	body: string;
	navLabel: string;
	isVisible: boolean;
	imageAlt: string;
	imageSide: "left" | "right";
	image: UploadedImage | null;
	removeImage: boolean;
	video: ParsedVideo | null;
}

/**
 * Parses the add/edit section form. `hasStoredImage` tells whether the section
 * already has a photo, so a required photo can be kept instead of re-uploaded.
 */
export async function parseSectionForm(
	formData: FormData,
	kind: SectionKind,
	hasStoredImage: boolean,
): Promise<ParseResult<ParsedSection>> {
	const eyebrow = readText(formData, "eyebrow", 60);
	const title = readText(formData, "title", 160);
	const titleEmphasis = readText(formData, "title_emphasis", 120);
	const body = readText(formData, "body", 6000);
	const navLabel = readText(formData, "nav_label", 40);
	const imageAlt = readText(formData, "image_alt", 160);

	if (
		eyebrow === null ||
		title === null ||
		titleEmphasis === null ||
		body === null ||
		navLabel === null ||
		imageAlt === null ||
		(isTitleRequired(kind) && title === "")
	) {
		return { ok: false, error: "invalid_section" };
	}

	const imageMode = sectionImageMode(kind);
	let image: UploadedImage | null = null;
	let removeImage = false;

	if (imageMode) {
		const uploaded = await readImageField(formData.get("image"));
		if (uploaded === "invalid") {
			return { ok: false, error: "invalid_image" };
		}
		image = uploaded;
		removeImage = imageMode === "optional" && !image && formData.get("remove_image") === "on";

		if (imageMode === "required" && !image && !hasStoredImage) {
			return { ok: false, error: "image_required" };
		}
	}

	let video: ParsedVideo | null = null;
	if (kind === "video") {
		const videoUrl = readText(formData, "video_url", 500);
		video = videoUrl ? parseVideoUrl(videoUrl) : null;
		if (!video) {
			return { ok: false, error: "invalid_video" };
		}
	}

	return {
		ok: true,
		value: {
			eyebrow,
			title,
			titleEmphasis,
			body,
			navLabel,
			isVisible: formData.get("is_visible") === "on",
			imageAlt,
			imageSide: formData.get("image_side") === "right" ? "right" : "left",
			image,
			removeImage,
			video,
		},
	};
}

/** Reads the gallery upload field (several files at once). */
export async function parseGalleryUpload(
	formData: FormData,
): Promise<ParseResult<UploadedImage[]>> {
	const files = formData.getAll("images").filter(
		(value) => value instanceof File && value.size > 0,
	);

	if (files.length === 0) {
		return { ok: false, error: "invalid_gallery_images" };
	}
	if (files.length > MAX_GALLERY_UPLOAD) {
		return { ok: false, error: "too_many_images" };
	}

	const images: UploadedImage[] = [];
	for (const file of files) {
		const image = await readImageField(file);
		if (!image || image === "invalid") {
			return { ok: false, error: "invalid_image" };
		}
		images.push(image);
	}

	return { ok: true, value: images };
}

export function readCaption(formData: FormData): string | null {
	return readText(formData, "caption", 200);
}
