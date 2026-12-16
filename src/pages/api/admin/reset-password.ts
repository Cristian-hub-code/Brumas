import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { redirectTo } from "../../../lib/http";
import { loadCredentials } from "../../../lib/admin/credentials";
import { hashPassword } from "../../../lib/admin/password";
import { hashToken, isTokenExpired } from "../../../lib/admin/reset";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const formData = await request.formData();
	const token = String(formData.get("token") ?? "");
	const newPassword = String(formData.get("new_password") ?? "");
	const confirmPassword = String(formData.get("confirm_password") ?? "");
	const backToForm = `/admin/restablecer-contrasena?token=${encodeURIComponent(token)}`;

	const credentials = await loadCredentials(env.DB);
	if (
		!token ||
		!credentials?.reset_token_hash ||
		isTokenExpired(credentials.reset_token_expires_at)
	) {
		return redirectTo("/admin/restablecer-contrasena?error=invalid_token");
	}

	const presentedHash = await hashToken(token);
	let mismatch = 0;
	const stored = credentials.reset_token_hash;
	if (presentedHash.length !== stored.length) {
		mismatch = 1;
	} else {
		for (let i = 0; i < stored.length; i += 1) {
			mismatch |= presentedHash.charCodeAt(i) ^ stored.charCodeAt(i);
		}
	}
	if (mismatch !== 0) {
		return redirectTo("/admin/restablecer-contrasena?error=invalid_token");
	}

	if (newPassword.length < 8) {
		return redirectTo(`${backToForm}&error=password_too_short`);
	}
	if (newPassword !== confirmPassword) {
		return redirectTo(`${backToForm}&error=password_mismatch`);
	}

	const passwordHash = await hashPassword(newPassword);
	await env.DB.prepare(
		"UPDATE admin_credentials SET password_hash = ?, reset_token_hash = NULL, reset_token_expires_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = 1",
	)
		.bind(passwordHash)
		.run();

	return redirectTo("/admin/login?success=password_reset");
};
