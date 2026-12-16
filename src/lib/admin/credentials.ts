import { verifyPassword } from "./password";

export interface AdminCredentials {
	id: 1;
	email: string;
	password_hash: string;
	recovery_email: string | null;
	reset_token_hash: string | null;
	reset_token_expires_at: string | null;
}

export async function loadCredentials(db: D1Database): Promise<AdminCredentials | null> {
	return db
		.prepare("SELECT * FROM admin_credentials WHERE id = 1")
		.first<AdminCredentials>();
}

function normalizeEmail(value: string): string {
	return value.trim().toLowerCase();
}

export async function verifyLogin(
	db: D1Database,
	email: string,
	password: string,
): Promise<boolean> {
	const credentials = await loadCredentials(db);
	if (!credentials) {
		return false;
	}

	if (normalizeEmail(email) !== normalizeEmail(credentials.email)) {
		// Still runs a hash comparison so a non-matching email doesn't respond
		// faster than a wrong password would, which would leak which part failed.
		await verifyPassword(password, credentials.password_hash);
		return false;
	}

	return verifyPassword(password, credentials.password_hash);
}
