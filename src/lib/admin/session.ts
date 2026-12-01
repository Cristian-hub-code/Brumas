const SESSION_COOKIE_NAME = "bruma_admin_session";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

function toBase64Url(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
	const padded = value.replace(/-/g, "+").replace(/_/g, "/");
	const binary = atob(padded);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
	return crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign", "verify"],
	);
}

export async function createSessionCookie(secret: string): Promise<string> {
	const expiresAt = Date.now() + SESSION_DURATION_MS;
	const payload = toBase64Url(new TextEncoder().encode(String(expiresAt)));
	const key = await getHmacKey(secret);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(payload),
	);
	const token = `${payload}.${toBase64Url(new Uint8Array(signature))}`;

	return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DURATION_MS / 1000}`;
}

export function clearSessionCookie(): string {
	return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

function readCookie(cookieHeader: string | null, name: string): string | null {
	if (!cookieHeader) {
		return null;
	}

	for (const part of cookieHeader.split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) {
			return rest.join("=");
		}
	}

	return null;
}

export async function hasValidSession(
	cookieHeader: string | null,
	secret: string,
): Promise<boolean> {
	const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
	if (!token) {
		return false;
	}

	const [payload, signature] = token.split(".");
	if (!payload || !signature) {
		return false;
	}

	const key = await getHmacKey(secret);
	const isValid = await crypto.subtle.verify(
		"HMAC",
		key,
		fromBase64Url(signature).buffer as ArrayBuffer,
		new TextEncoder().encode(payload),
	);
	if (!isValid) {
		return false;
	}

	const expiresAt = Number(new TextDecoder().decode(fromBase64Url(payload)));
	return Number.isFinite(expiresAt) && expiresAt > Date.now();
}
