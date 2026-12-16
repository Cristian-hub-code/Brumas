const accountErrors: Record<string, string> = {
	wrong_password: "La contraseña actual no es correcta.",
	invalid_email: "Escribe un correo válido.",
	invalid_recovery_email: "El correo de recuperación no es válido.",
	password_too_short: "La nueva contraseña debe tener al menos 8 caracteres.",
	password_mismatch: "La confirmación no coincide con la nueva contraseña.",
};

const accountSuccessMessages: Record<string, string> = {
	account_updated: "Datos de acceso actualizados.",
};

export function accountError(url: URL): string | null {
	return accountErrors[url.searchParams.get("error") ?? ""] ?? null;
}

export function accountSuccess(url: URL): string | null {
	return accountSuccessMessages[url.searchParams.get("success") ?? ""] ?? null;
}

const resetErrors: Record<string, string> = {
	invalid_token: "Este enlace de recuperación no es válido o ya venció. Pide uno nuevo.",
	password_too_short: "La contraseña debe tener al menos 8 caracteres.",
	password_mismatch: "La confirmación no coincide con la nueva contraseña.",
	email_failed:
		"No se pudo enviar el correo de recuperación. Revisa la configuración de Resend o inténtalo más tarde.",
};

const resetSuccess: Record<string, string> = {
	reset_sent: "Si el correo coincide con la cuenta, enviamos un enlace de recuperación.",
	password_reset: "Contraseña actualizada. Ya puedes entrar con la nueva contraseña.",
};

export function resetError(url: URL): string | null {
	return resetErrors[url.searchParams.get("error") ?? ""] ?? null;
}

export function resetSuccessMessage(url: URL): string | null {
	return resetSuccess[url.searchParams.get("success") ?? ""] ?? null;
}
