// Envío de correo vía la API de Resend (resend.com), usado solo para el
// enlace de recuperación de contraseña del panel admin. Sin dominio propio
// verificado en Resend, el remitente de pruebas "onboarding@resend.dev" solo
// entrega al correo con el que se creó la cuenta de Resend.

export async function sendPasswordResetEmail(
	apiKey: string,
	from: string,
	to: string,
	resetUrl: string,
): Promise<boolean> {
	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			from,
			to,
			subject: "Restablecer contraseña — Panel Brumas",
			html: `
				<p>Pediste restablecer la contraseña del panel administrativo de Brumas.</p>
				<p><a href="${resetUrl}">Haz clic aquí para elegir una nueva contraseña</a>.</p>
				<p>El enlace vence en 30 minutos. Si no fuiste tú, ignora este correo.</p>
			`,
		}),
	});

	return response.ok;
}
