import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { readLimitedFormData, redirectTo } from "../../../../lib/http";
import { parseContactForm } from "../../../../lib/home/contact";

export const prerender = false;

const MAX_REQUEST_BYTES = 8 * 1024;
const FORM_PATH = "/admin/home/contacto";

export const POST: APIRoute = async ({ request }) => {
	const formData = await readLimitedFormData(request, MAX_REQUEST_BYTES);
	if (formData === "too_large") {
		return redirectTo(`${FORM_PATH}?error=request_too_large`);
	}

	const contact = parseContactForm(formData);
	if (!contact) {
		return redirectTo(`${FORM_PATH}?error=invalid_contact`);
	}

	await env.DB.prepare(`
		UPDATE site_settings
		SET contact_instagram = ?, contact_facebook = ?, contact_tiktok = ?,
			contact_whatsapp = ?, contact_whatsapp_label = ?,
			contact_whatsapp_2 = ?, contact_whatsapp_label_2 = ?,
			contact_email = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = 1
	`)
		.bind(
			contact.contact_instagram,
			contact.contact_facebook,
			contact.contact_tiktok,
			contact.contact_whatsapp,
			contact.contact_whatsapp_label,
			contact.contact_whatsapp_2,
			contact.contact_whatsapp_label_2,
			contact.contact_email,
		)
		.run();

	return redirectTo(`${FORM_PATH}?success=contact_saved`);
};
