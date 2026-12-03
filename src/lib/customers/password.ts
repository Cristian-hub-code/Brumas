const ITERATIONS = 210_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;

export interface HashedPassword {
	hash: string;
	salt: string;
	iterations: number;
}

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

async function derive(
	password: string,
	salt: Uint8Array,
	iterations: number,
): Promise<Uint8Array> {
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		{ name: "PBKDF2" },
		false,
		["deriveBits"],
	);

	const derivedBits = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			salt: salt.buffer as ArrayBuffer,
			iterations,
			hash: "SHA-256",
		},
		keyMaterial,
		DERIVED_KEY_BITS,
	);

	return new Uint8Array(derivedBits);
}

export async function hashPassword(password: string): Promise<HashedPassword> {
	const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
	const derived = await derive(password, salt, ITERATIONS);

	return {
		hash: toBase64(derived),
		salt: toBase64(salt),
		iterations: ITERATIONS,
	};
}

export async function verifyPassword(
	password: string,
	storedHash: string,
	storedSalt: string,
	iterations: number,
): Promise<boolean> {
	const derived = await derive(password, fromBase64(storedSalt), iterations);
	const expected = fromBase64(storedHash);

	if (derived.length !== expected.length) {
		return false;
	}

	let mismatch = 0;
	for (let i = 0; i < derived.length; i += 1) {
		mismatch |= derived[i] ^ expected[i];
	}

	return mismatch === 0;
}
