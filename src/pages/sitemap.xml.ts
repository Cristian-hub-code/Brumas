import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { loadSettings } from "../lib/home/queries";

export const prerender = false;

// El sitio público es una sola página (/, con anclas por sección): el sitemap
// solo necesita esa URL. site_settings.updated_at sirve de <lastmod>.
export const GET: APIRoute = async ({ url }) => {
	const settings = await loadSettings(env.DB);
	const lastmod = settings
		? new Date(`${settings.updated_at.replace(" ", "T")}Z`).toISOString()
		: null;

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
	<url>
		<loc>${url.origin}/</loc>
		${lastmod ? `<lastmod>${lastmod}</lastmod>\n\t\t` : ""}</url>
</urlset>
`;

	return new Response(body, {
		headers: { "Content-Type": "application/xml; charset=utf-8" },
	});
};
