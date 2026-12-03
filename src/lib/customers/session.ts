const SESSION_COOKIE_NAME = "bruma_customer_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

interface SessionPayload {
	customerId: string;
	expiresAt: number;
}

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

export async function createCustomerSessionCookie(
	customerId: string,
	secret: string,
): Promise<string> {
	const sessionPayload: SessionPayload = {
		customerId,
		expiresAt: Date.now() + SESSION_DURATION_MS,
	};
	const payload = toBase64Url(
		new TextEncoder().encode(JSON.stringify(sessionPayload)),
	);
	const key = await getHmacKey(secret);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(payload),
	);
	const token = `${payload}.${toBase64Url(new Uint8Array(signature))}`;

	return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DURATION_MS / 1000}`;
}

export function clearCustomerSessionCookie(): string {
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

export async function getSessionCustomerId(
	cookieHeader: string | null,
	secret: string,
): Promise<string | null> {
	const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
	if (!token) {
		return null;
	}

	const [payload, signature] = token.split(".");
	if (!payload || !signature) {
		return null;
	}

	const key = await getHmacKey(secret);
	const isValid = await crypto.subtle.verify(
		"HMAC",
		key,
		fromBase64Url(signature).buffer as ArrayBuffer,
		new TextEncoder().encode(payload),
	);
	if (!isValid) {
		return null;
	}

	let sessionPayload: SessionPayload;
	try {
		sessionPayload = JSON.parse(
			new TextDecoder().decode(fromBase64Url(payload)),
		);
	} catch {
		return null;
	}

	if (
		typeof sessionPayload.customerId !== "string" ||
		!sessionPayload.customerId ||
		!Number.isFinite(sessionPayload.expiresAt) ||
		sessionPayload.expiresAt <= Date.now()
	) {
		return null;
	}

	return sessionPayload.customerId;
}
