import type { SiteSettings } from "./types";

/**
 * Datos estructurados LocalBusiness (schema.org) para la portada. No inventa
 * datos que no existen en site_settings (no hay dirección física en la base,
 * por ejemplo): solo arma lo que sí se conoce.
 */
export function localBusinessJsonLd(
	settings: SiteSettings,
	requestUrl: URL,
): Record<string, unknown> {
	const logoUrl = new URL("/images/marca/brumas-logo.jpg", requestUrl).href;
	const sameAs = [
		settings.contact_instagram,
		settings.contact_facebook,
		settings.contact_tiktok,
	].filter((url): url is string => Boolean(url));

	const jsonLd: Record<string, unknown> = {
		"@context": "https://schema.org",
		"@type": "LocalBusiness",
		name: "Brumas",
		url: requestUrl.origin,
		image: logoUrl,
	};

	if (settings.seo_description) jsonLd.description = settings.seo_description;
	if (settings.contact_whatsapp) jsonLd.telephone = `+${settings.contact_whatsapp}`;
	if (settings.contact_email) jsonLd.email = settings.contact_email;
	if (sameAs.length > 0) jsonLd.sameAs = sameAs;

	return jsonLd;
}
