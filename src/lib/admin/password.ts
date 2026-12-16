// Contraseña del panel admin, con hash y sal por PBKDF2-SHA256 (Web Crypto,
// disponible en el runtime de Cloudflare Workers). Formato guardado:
// "pbkdf2$<iteraciones>$<sal en base64>$<hash en base64>".

const ITERATIONS = 100_000;
const KEY_LENGTH_BYTES = 32;

function toBase64(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

async function derive(password: string, salt: Uint8Array, iterations: number, keyLengthBytes: number): Promise<Uint8Array> {
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{ name: "PBKDF2", salt: salt as unknown as BufferSource, iterations, hash: "SHA-256" },
		keyMaterial,
		keyLengthBytes * 8,
	);
	return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const hash = await derive(password, salt, ITERATIONS, KEY_LENGTH_BYTES);
	return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const parts = stored.split("$");
	if (parts.length !== 4 || parts[0] !== "pbkdf2") {
		return false;
	}

	const iterations = Number(parts[1]);
	if (!Number.isInteger(iterations) || iterations <= 0) {
		return false;
	}

	const salt = fromBase64(parts[2]);
	const expected = fromBase64(parts[3]);
	const actual = await derive(password, salt, iterations, expected.length);

	if (actual.length !== expected.length) {
		return false;
	}

	let mismatch = 0;
	for (let i = 0; i < actual.length; i += 1) {
		mismatch |= actual[i] ^ expected[i];
	}
	return mismatch === 0;
}
