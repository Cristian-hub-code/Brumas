// Token de un solo uso para restablecer la contraseña del admin. Se guarda
// solo su hash (SHA-256) en la base, nunca el token en claro: así, si alguien
// llega a leer la tabla admin_credentials, no puede fabricar un enlace válido.

const TOKEN_TTL_MS = 30 * 60 * 1000;

function toHex(bytes: Uint8Array): string {
	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashToken(token: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
	return toHex(new Uint8Array(digest));
}

export function generateToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	return toHex(bytes);
}

export function tokenExpiresAt(): string {
	return new Date(Date.now() + TOKEN_TTL_MS).toISOString();
}

export function isTokenExpired(expiresAt: string | null): boolean {
	if (!expiresAt) {
		return true;
	}
	return new Date(expiresAt).getTime() < Date.now();
}
