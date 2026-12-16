// Contacto y redes del pie de página, editados en /admin/home/contacto.
// Cada red solo acepta enlaces https de su propio dominio, para que el pie
// nunca termine enlazando a otro sitio ni a un javascript: o data:.

export interface ContactSettings {
	contact_instagram: string;
	contact_facebook: string;
	contact_tiktok: string;
	contact_whatsapp: string;
	contact_whatsapp_label: string;
	contact_whatsapp_2: string;
	contact_whatsapp_label_2: string;
	contact_email: string;
}

export const CONTACT_KEYS = [
	"contact_instagram",
	"contact_facebook",
	"contact_tiktok",
	"contact_whatsapp",
	"contact_whatsapp_label",
	"contact_whatsapp_2",
	"contact_whatsapp_label_2",
	"contact_email",
] as const satisfies readonly (keyof ContactSettings)[];

const SOCIAL_HOSTS = {
	contact_instagram: ["instagram.com"],
	contact_facebook: ["facebook.com", "fb.com"],
	contact_tiktok: ["tiktok.com"],
} as const;

function readSocialUrl(value: FormDataEntryValue | null, hosts: readonly string[]): string | null {
	if (typeof value !== "string" || value.trim() === "") {
		return "";
	}
	const raw = value.trim();
	if (raw.length > 200) {
		return null;
	}

	let url: URL;
	try {
		// Acepta también "instagram.com/bruma" sin https://.
		url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
	} catch {
		return null;
	}

	const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
	if (!hosts.includes(host) || url.pathname.length < 2) {
		return null;
	}
	url.protocol = "https:";
	return url.toString();
}

function readWhatsapp(value: FormDataEntryValue | null): string | null {
	if (typeof value !== "string") {
		return "";
	}
	const digits = value.replace(/[\s()+-]/g, "");
	if (digits === "") {
		return "";
	}
	return /^\d{8,15}$/.test(digits) ? digits : null;
}

function readEmail(value: FormDataEntryValue | null): string | null {
	if (typeof value !== "string" || value.trim() === "") {
		return "";
	}
	const email = value.trim();
	return email.length <= 120 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) ? email : null;
}

/** Etiqueta libre del botón de WhatsApp (ej. "Ventas", "Pedidos"); vacío = usa el valor por defecto. */
function readWhatsappLabel(value: FormDataEntryValue | null): string | null {
	if (typeof value !== "string") {
		return "";
	}
	const trimmed = value.trim();
	return trimmed.length <= 40 ? trimmed : null;
}

export function parseContactForm(formData: FormData): ContactSettings | null {
	const result = {
		contact_instagram: readSocialUrl(formData.get("contact_instagram"), SOCIAL_HOSTS.contact_instagram),
		contact_facebook: readSocialUrl(formData.get("contact_facebook"), SOCIAL_HOSTS.contact_facebook),
		contact_tiktok: readSocialUrl(formData.get("contact_tiktok"), SOCIAL_HOSTS.contact_tiktok),
		contact_whatsapp: readWhatsapp(formData.get("contact_whatsapp")),
		contact_whatsapp_label: readWhatsappLabel(formData.get("contact_whatsapp_label")),
		contact_whatsapp_2: readWhatsapp(formData.get("contact_whatsapp_2")),
		contact_whatsapp_label_2: readWhatsappLabel(formData.get("contact_whatsapp_label_2")),
		contact_email: readEmail(formData.get("contact_email")),
	};

	return Object.values(result).every((value) => value !== null)
		? (result as ContactSettings)
		: null;
}

export interface ContactLink {
	label: string;
	href: string;
}

/** Enlaces del pie de página, solo los que tienen valor. */
export function contactLinks(settings: Partial<ContactSettings>): ContactLink[] {
	const links: ContactLink[] = [];
	const instagram = settings.contact_instagram;
	if (instagram?.startsWith("https://")) links.push({ label: "Instagram", href: instagram });
	const facebook = settings.contact_facebook;
	if (facebook?.startsWith("https://")) links.push({ label: "Facebook", href: facebook });
	const tiktok = settings.contact_tiktok;
	if (tiktok?.startsWith("https://")) links.push({ label: "TikTok", href: tiktok });
	for (const contact of whatsappContacts(settings)) {
		links.push({ label: contact.label, href: `https://wa.me/${contact.phone}` });
	}
	if (settings.contact_email) {
		links.push({ label: "Correo", href: `mailto:${settings.contact_email}` });
	}
	return links;
}

export interface WhatsAppContact {
	label: string;
	phone: string;
}

/** Números de WhatsApp configurados con su etiqueta, para el botón flotante y el pie. */
export function whatsappContacts(settings: Partial<ContactSettings>): WhatsAppContact[] {
	const contacts: WhatsAppContact[] = [];
	const hasSecond = !!settings.contact_whatsapp_2 && /^\d+$/.test(settings.contact_whatsapp_2);

	if (settings.contact_whatsapp && /^\d+$/.test(settings.contact_whatsapp)) {
		contacts.push({
			label: settings.contact_whatsapp_label || (hasSecond ? "WhatsApp 1" : "WhatsApp"),
			phone: settings.contact_whatsapp,
		});
	}
	if (hasSecond) {
		contacts.push({
			label: settings.contact_whatsapp_label_2 || "WhatsApp 2",
			phone: settings.contact_whatsapp_2 as string,
		});
	}
	return contacts;
}
