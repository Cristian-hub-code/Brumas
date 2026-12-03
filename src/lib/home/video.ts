import type { VideoProvider } from "./types";

export interface ParsedVideo {
	provider: VideoProvider;
	// YouTube: the 11-char id. Vimeo: the numeric id, plus ":<hash>" for
	// unlisted videos (vimeo.com/<id>/<hash>).
	id: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{1,12}$/;
const VIMEO_HASH = /^[0-9a-f]{6,20}$/i;

/** Accepts a YouTube or Vimeo link as pasted from the browser or the share button. */
export function parseVideoUrl(input: string): ParsedVideo | null {
	let url: URL;
	try {
		url = new URL(input.trim());
	} catch {
		return null;
	}

	if (url.protocol !== "https:" && url.protocol !== "http:") {
		return null;
	}

	const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
	const segments = url.pathname.split("/").filter(Boolean);

	if (host === "youtu.be") {
		const id = segments[0] ?? "";
		return YOUTUBE_ID.test(id) ? { provider: "youtube", id } : null;
	}

	if (host === "youtube.com" || host === "youtube-nocookie.com") {
		const id =
			segments[0] === "watch"
				? (url.searchParams.get("v") ?? "")
				: ["embed", "shorts", "live", "v"].includes(segments[0] ?? "")
					? (segments[1] ?? "")
					: "";
		return YOUTUBE_ID.test(id) ? { provider: "youtube", id } : null;
	}

	if (host === "vimeo.com" || host === "player.vimeo.com") {
		const idIndex = segments.findIndex((segment) => VIMEO_ID.test(segment));
		if (idIndex === -1) {
			return null;
		}

		const id = segments[idIndex];
		const hash = url.searchParams.get("h") ?? segments[idIndex + 1] ?? "";
		return {
			provider: "vimeo",
			id: VIMEO_HASH.test(hash) ? `${id}:${hash}` : id,
		};
	}

	return null;
}

/** URL for the <iframe> on the public page. */
export function videoEmbedUrl(provider: VideoProvider, id: string): string {
	if (provider === "youtube") {
		return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`;
	}

	const [videoId, hash] = id.split(":");
	const query = hash ? `?h=${encodeURIComponent(hash)}` : "";
	return `https://player.vimeo.com/video/${encodeURIComponent(videoId)}${query}`;
}

/** Normal watch URL, shown back in the admin form. */
export function videoPageUrl(provider: VideoProvider, id: string): string {
	if (provider === "youtube") {
		return `https://www.youtube.com/watch?v=${id}`;
	}

	const [videoId, hash] = id.split(":");
	return hash ? `https://vimeo.com/${videoId}/${hash}` : `https://vimeo.com/${videoId}`;
}
