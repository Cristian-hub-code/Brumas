import type { APIRoute } from "astro";

export const prerender = false;

// El dominio sale de la propia petición (url.origin), no se escribe a mano:
// así funciona igual en local, en *.workers.dev y en el dominio final.
export const GET: APIRoute = ({ url }) => {
	// El panel y la API no deben aparecer en buscadores.
	const body = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n\nSitemap: ${url.origin}/sitemap.xml\n`;

	return new Response(body, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
};
