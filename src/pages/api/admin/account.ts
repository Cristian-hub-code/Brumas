import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { redirectTo } from "../../../lib/http";
import { loadCredentials } from "../../../lib/admin/credentials";
import { hashPassword, verifyPassword } from "../../../lib/admin/password";

export const prerender = false;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST: APIRoute = async ({ request }) => {
	const formData = await request.formData();
	const currentPassword = String(formData.get("current_password") ?? "");
	const newEmail = String(formData.get("email") ?? "").trim();
	const newRecoveryEmail = String(formData.get("recovery_email") ?? "").trim();
	const newPassword = String(formData.get("new_password") ?? "");
	const confirmPassword = String(formData.get("confirm_password") ?? "");

	const credentials = await loadCredentials(env.DB);
	if (!credentials || !(await verifyPassword(currentPassword, credentials.password_hash))) {
		return redirectTo("/admin/cuenta?error=wrong_password");
	}

	if (!EMAIL_PATTERN.test(newEmail)) {
		return redirectTo("/admin/cuenta?error=invalid_email");
	}

	if (newRecoveryEmail && !EMAIL_PATTERN.test(newRecoveryEmail)) {
		return redirectTo("/admin/cuenta?error=invalid_recovery_email");
	}

	let passwordHash = credentials.password_hash;
	if (newPassword || confirmPassword) {
		if (newPassword.length < 8) {
			return redirectTo("/admin/cuenta?error=password_too_short");
		}
		if (newPassword !== confirmPassword) {
			return redirectTo("/admin/cuenta?error=password_mismatch");
		}
		passwordHash = await hashPassword(newPassword);
	}

	await env.DB.prepare(
		"UPDATE admin_credentials SET email = ?, recovery_email = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1",
	)
		.bind(newEmail, newRecoveryEmail || null, passwordHash)
		.run();

	return redirectTo("/admin/cuenta?success=account_updated");
};
