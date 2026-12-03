import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { parseThemeForm } from "../../../../lib/home/theme";

export const prerender = false;

const MAX_REQUEST_BYTES = 8 * 1024;
const FORM_PATH = "/admin/home/apariencia";

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${FORM_PATH}?error=request_too_large`);
	}

	// parseThemeForm solo devuelve colores #rrggbb y claves de FONT_OPTIONS.
	const theme = parseThemeForm(formData);
	if (!theme) {
		return redirectTo(`${FORM_PATH}?error=invalid_theme`);
	}

	await env.DB.prepare(`
		UPDATE site_settings
		SET theme_background = ?, theme_accent = ?, theme_text = ?,
			theme_font_display = ?, theme_font_body = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = 1
	`)
		.bind(
			theme.theme_background,
			theme.theme_accent,
			theme.theme_text,
			theme.theme_font_display,
			theme.theme_font_body,
		)
		.run();

	return redirectTo(`${FORM_PATH}?success=theme_saved`);
};
