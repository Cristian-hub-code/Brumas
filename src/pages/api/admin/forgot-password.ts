import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { redirectTo } from "../../../lib/http";
import { loadCredentials } from "../../../lib/admin/credentials";
import { generateToken, hashToken, tokenExpiresAt } from "../../../lib/admin/reset";
import { sendPasswordResetEmail } from "../../../lib/admin/email";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const formData = await request.formData();
	const email = String(formData.get("email") ?? "").trim().toLowerCase();

	const credentials = await loadCredentials(env.DB);

	// Siempre responde igual, coincida o no el correo, para no dejar adivinar
	// si existe la cuenta (aunque aquí solo hay una).
	if (!credentials || credentials.email.toLowerCase() !== email) {
		return redirectTo("/admin/olvide-contrasena?success=reset_sent");
	}

	const token = generateToken();
	await env.DB.prepare(
		"UPDATE admin_credentials SET reset_token_hash = ?, reset_token_expires_at = ? WHERE id = 1",
	)
		.bind(await hashToken(token), tokenExpiresAt())
		.run();

	const resetUrl = new URL(`/admin/restablecer-contrasena?token=${token}`, request.url).toString();
	const recipient = credentials.recovery_email || credentials.email;

	const sent = await sendPasswordResetEmail(
		env.ADMIN_RESEND_API_KEY,
		env.ADMIN_EMAIL_FROM,
		recipient,
		resetUrl,
	);

	if (!sent) {
		return redirectTo("/admin/olvide-contrasena?error=email_failed");
	}

	return redirectTo("/admin/olvide-contrasena?success=reset_sent");
};
