// Apariencia del sitio: colores y tipografía elegidos en /admin/home/apariencia.
// Todo lo que termina dentro de un atributo style pasa por aquí: los colores solo
// se aceptan con la forma #rrggbb y las fuentes solo como claves de FONT_OPTIONS,
// así que nunca llega texto libre al CSS.

export interface ThemeSettings {
	theme_background: string;
	theme_accent: string;
	theme_text: string;
	theme_font_display: FontKey;
	theme_font_body: FontKey;
}

// Solo fuentes del sistema: no se cargan archivos de terceros.
export const FONT_OPTIONS = {
	bodoni: { label: "Clásica de revista (Bodoni / Didot)", stack: '"Bodoni 72", Didot, "Times New Roman", serif' },
	georgia: { label: "Serif cálida (Georgia)", stack: 'Georgia, Cambria, "Times New Roman", serif' },
	garamond: { label: "Serif de libro (Garamond)", stack: 'Garamond, "EB Garamond", "Palatino Linotype", Palatino, serif' },
	inter: { label: "Moderna limpia (Inter / Segoe)", stack: '"Inter", "Segoe UI", Arial, sans-serif' },
	helvetica: { label: "Suiza (Helvetica / Arial)", stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
	rounded: { label: "Redondeada amable", stack: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", sans-serif' },
	mono: { label: "Máquina de escribir", stack: '"Courier New", ui-monospace, Consolas, monospace' },
} as const;

export type FontKey = keyof typeof FONT_OPTIONS;

export function isFontKey(value: unknown): value is FontKey {
	return typeof value === "string" && Object.hasOwn(FONT_OPTIONS, value);
}

export const DEFAULT_THEME: ThemeSettings = {
	theme_background: "#11100f",
	theme_accent: "#c6a15b",
	theme_text: "#f5f1e8",
	theme_font_display: "bodoni",
	theme_font_body: "inter",
};

export interface ThemePreset {
	key: string;
	label: string;
	theme: ThemeSettings;
}

export const THEME_PRESETS: ThemePreset[] = [
	{ key: "bruma", label: "Brumas (original)", theme: DEFAULT_THEME },
	{
		key: "espresso",
		label: "Espresso",
		theme: { theme_background: "#1c120c", theme_accent: "#d08a4e", theme_text: "#f3e6d8", theme_font_display: "georgia", theme_font_body: "inter" },
	},
	{
		key: "montana",
		label: "Montaña",
		theme: { theme_background: "#0f1a15", theme_accent: "#9cc29a", theme_text: "#eef2ea", theme_font_display: "garamond", theme_font_body: "helvetica" },
	},
	{
		key: "crema",
		label: "Crema (fondo claro)",
		theme: { theme_background: "#f6f0e6", theme_accent: "#8a5a2b", theme_text: "#2a1f17", theme_font_display: "bodoni", theme_font_body: "inter" },
	},
	{
		key: "papel",
		label: "Papel y tinta",
		theme: { theme_background: "#fbfaf7", theme_accent: "#1f1f1f", theme_text: "#1f1f1f", theme_font_display: "garamond", theme_font_body: "georgia" },
	},
	{
		key: "noche",
		label: "Noche azul",
		theme: { theme_background: "#0d1220", theme_accent: "#d9b46a", theme_text: "#ecebe6", theme_font_display: "bodoni", theme_font_body: "helvetica" },
	},
];

const HEX_COLOR = /^#[0-9a-f]{6}$/;

/** Color #rrggbb en minúsculas, o null si no tiene exactamente esa forma. */
export function readHexColor(value: FormDataEntryValue | null): string | null {
	if (typeof value !== "string") {
		return null;
	}
	const normalized = value.trim().toLowerCase();
	return HEX_COLOR.test(normalized) ? normalized : null;
}

export function parseThemeForm(formData: FormData): ThemeSettings | null {
	const presetKey = formData.get("preset");
	if (typeof presetKey === "string" && presetKey !== "") {
		return THEME_PRESETS.find((preset) => preset.key === presetKey)?.theme ?? null;
	}

	const background = readHexColor(formData.get("theme_background"));
	const accent = readHexColor(formData.get("theme_accent"));
	const text = readHexColor(formData.get("theme_text"));
	const fontDisplay = formData.get("theme_font_display");
	const fontBody = formData.get("theme_font_body");

	if (!background || !accent || !text || !isFontKey(fontDisplay) || !isFontKey(fontBody)) {
		return null;
	}

	return {
		theme_background: background,
		theme_accent: accent,
		theme_text: text,
		theme_font_display: fontDisplay,
		theme_font_body: fontBody,
	};
}

function luminance(hex: string): number {
	const channel = (offset: number) => {
		const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Contraste WCAG entre dos colores #rrggbb (1 a 21). */
export function contrastRatio(a: string, b: string): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + 0.05) / (dark + 0.05);
}

/**
 * Variables CSS para <html style>. Devuelve undefined si el tema es el original,
 * así global.css sigue mandando. Revalida todo por si la base trae algo raro.
 */
export function themeStyle(settings: Partial<ThemeSettings> | null): string | undefined {
	if (!settings) {
		return undefined;
	}

	const background = readHexColor(settings.theme_background ?? null) ?? DEFAULT_THEME.theme_background;
	const accent = readHexColor(settings.theme_accent ?? null) ?? DEFAULT_THEME.theme_accent;
	const text = readHexColor(settings.theme_text ?? null) ?? DEFAULT_THEME.theme_text;
	const fontDisplay = isFontKey(settings.theme_font_display) ? settings.theme_font_display : DEFAULT_THEME.theme_font_display;
	const fontBody = isFontKey(settings.theme_font_body) ? settings.theme_font_body : DEFAULT_THEME.theme_font_body;

	const isDefault =
		background === DEFAULT_THEME.theme_background &&
		accent === DEFAULT_THEME.theme_accent &&
		text === DEFAULT_THEME.theme_text &&
		fontDisplay === DEFAULT_THEME.theme_font_display &&
		fontBody === DEFAULT_THEME.theme_font_body;
	if (isDefault) {
		return undefined;
	}

	const isLight = luminance(background) > 0.4;
	return [
		`color-scheme: ${isLight ? "light" : "dark"}`,
		`--color-carbon: ${background}`,
		`--color-carbon-raised: color-mix(in srgb, ${background} ${isLight ? 94 : 92}%, ${text})`,
		`--color-gold: ${accent}`,
		`--color-gold-light: color-mix(in srgb, ${accent} 72%, ${text})`,
		`--color-cream: ${text}`,
		`--color-muted: color-mix(in srgb, ${text} 68%, ${background})`,
		`--color-line: color-mix(in srgb, ${accent} 28%, transparent)`,
		`--font-display: ${FONT_OPTIONS[fontDisplay].stack}`,
		`--font-body: ${FONT_OPTIONS[fontBody].stack}`,
	].join("; ");
}
