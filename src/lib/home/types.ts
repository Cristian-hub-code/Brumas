import type { ContactSettings } from "./contact";
import type { ThemeSettings } from "./theme";

export const SECTION_KINDS =["text", "image_text", "gallery", "story", "video"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const SECTION_KIND_LABELS: Record<SectionKind, string> = {
	text: "Texto",
	image_text: "Foto con texto",
	gallery: "Galería de fotos",
	story: "Historia",
	video: "Video",
};

/** Icono y descripción corta de cada tipo, para elegirlo en /admin/home. */
export const SECTION_KIND_INFO: Record<SectionKind, { icon: string; description: string }> = {
	text: { icon: "¶", description: "Un título y uno o varios párrafos." },
	image_text: { icon: "◧", description: "Una foto al lado del texto, a la izquierda o a la derecha." },
	gallery: { icon: "▦", description: "Varias fotos en cuadrícula, con pie de foto." },
	story: { icon: "❦", description: "Una foto grande y un relato largo." },
	video: { icon: "▶", description: "Un video de YouTube o Vimeo." },
};

export function isSectionKind(value: unknown): value is SectionKind {
	return typeof value === "string" && (SECTION_KINDS as readonly string[]).includes(value);
}

// Text columns of site_settings that the hero form edits, with their limits.
// Also the whitelist of column names used to build the UPDATE statement.
export const SETTINGS_TEXT_FIELDS = [
	{ key: "brand_descriptor", max: 60, required: false },
	{ key: "header_cta_label", max: 40, required: false },
	{ key: "hero_eyebrow", max: 80, required: false },
	{ key: "hero_title_start", max: 80, required: true },
	{ key: "hero_title_emphasis", max: 80, required: false },
	{ key: "hero_title_end", max: 80, required: false },
	{ key: "hero_description", max: 400, required: false },
	{ key: "hero_button_label", max: 40, required: false },
	{ key: "hero_note", max: 80, required: false },
	{ key: "hero_image_alt", max: 160, required: false },
	{ key: "hero_seal_top", max: 20, required: false },
	{ key: "hero_seal_mark", max: 3, required: false },
	{ key: "hero_seal_bottom", max: 20, required: false },
	{ key: "hero_caption", max: 60, required: false },
	{ key: "shop_eyebrow", max: 60, required: false },
	{ key: "shop_title", max: 80, required: false },
	{ key: "shop_title_emphasis", max: 80, required: false },
	{ key: "shop_description", max: 400, required: false },
	{ key: "shop_nav_label", max: 40, required: false },
	{ key: "footer_tagline", max: 120, required: false },
	{ key: "seo_title", max: 90, required: true },
	{ key: "seo_description", max: 200, required: false },
] as const;

export type SettingsTextKey = (typeof SETTINGS_TEXT_FIELDS)[number]["key"];

export type SiteSettings = Record<SettingsTextKey, string> &
	ThemeSettings &
	ContactSettings & {
		hero_image_url: string | null;
		updated_at: string;
	};

export type VideoProvider = "youtube" | "vimeo";

export interface HomeSection {
	id: string;
	kind: SectionKind;
	position: number;
	is_visible: number;
	eyebrow: string;
	title: string;
	title_emphasis: string;
	body: string;
	image_url: string | null;
	image_alt: string;
	image_side: "left" | "right";
	video_provider: VideoProvider | null;
	video_id: string | null;
	nav_label: string;
	created_at: string;
	updated_at: string;
}

export interface GalleryImage {
	id: string;
	section_id: string;
	image_url: string;
	caption: string;
	position: number;
}

export interface HomeSectionWithImages extends HomeSection {
	images: GalleryImage[];
}
