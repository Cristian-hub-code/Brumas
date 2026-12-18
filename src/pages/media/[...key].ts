import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";

export const prerender = false;

// Only keys the admin upload endpoints generate (products and home page photos);
// anything else in the bucket stays private.
const MEDIA_IMAGE_KEY = /^(products|home)\/[0-9a-f-]{36}\.(png|jpg|webp)$/;

export const GET: APIRoute = async ({ params }) => {
	const key = params.key;
	if (!key || !MEDIA_IMAGE_KEY.test(key)) {
		return new Response("Not found", { status: 404 });
	}

	const object = await env.MEDIA.getWithMetadata<{ contentType: string }>(key, "arrayBuffer");
	if (!object.value) {
		return new Response("Not found", { status: 404 });
	}

	const headers = new Headers();
	headers.set("Content-Type", object.metadata?.contentType ?? "application/octet-stream");
	// Keys are random UUIDs and never overwritten, so the response can be cached forever.
	headers.set("Cache-Control", "public, max-age=31536000, immutable");
	headers.set("X-Content-Type-Options", "nosniff");

	return new Response(object.value, { headers });
};
