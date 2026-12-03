import { MAX_GALLERY_UPLOAD, type HomeErrorCode } from "./validate";

const homeErrors: Record<
	HomeErrorCode | "section_not_found" | "invalid_theme" | "invalid_contact",
	string
> = {
	invalid_settings:
		"Revisa los textos: el título principal y el título para buscadores son obligatorios, y algún campo superó el largo máximo.",
	invalid_section:
		"Revisa los datos: el título es obligatorio en este tipo de sección, y algún campo superó el largo máximo.",
	invalid_image: "La foto debe ser un archivo PNG, JPG o WEBP real de máximo 5MB.",
	image_required: "Esta sección necesita una foto.",
	invalid_video:
		"Pega el enlace de un video de YouTube o Vimeo, por ejemplo https://www.youtube.com/watch?v=… o https://vimeo.com/….",
	invalid_gallery_images: "Elige al menos una foto para agregar.",
	too_many_images: `Puedes subir máximo ${MAX_GALLERY_UPLOAD} fotos a la vez. Súbelas en varios envíos.`,
	confirm_required: "Marca la casilla de confirmación para eliminar la sección.",
	request_too_large: "Las fotos son demasiado pesadas. El máximo es 5MB por foto.",
	section_not_found: "Esa sección ya no existe.",
	invalid_theme: "Elige colores válidos (formato #rrggbb) y una fuente de la lista.",
	invalid_contact:
		"Revisa los datos de contacto: cada red debe ser un enlace de esa red (por ejemplo https://instagram.com/tu-marca), WhatsApp solo números con indicativo (573001234567) y un correo válido.",
};

const homeSuccess: Record<string, string> = {
	settings_saved: "Cambios de la portada guardados.",
	section_created: "Sección agregada.",
	section_saved: "Sección guardada.",
	section_deleted: "Sección eliminada.",
	gallery_created: "Galería creada. Ahora agrégale fotos abajo.",
	images_added: "Fotos agregadas.",
	image_saved: "Foto actualizada.",
	image_deleted: "Foto quitada.",
	theme_saved: "Apariencia guardada.",
	contact_saved: "Datos de contacto guardados.",
	section_duplicated: "Sección duplicada. La copia quedó oculta al final para que la ajustes.",
};

export function homeFormError(url: URL): string | null {
	return homeErrors[(url.searchParams.get("error") ?? "") as keyof typeof homeErrors] ?? null;
}

export function homeFormSuccess(url: URL): string | null {
	return homeSuccess[url.searchParams.get("success") ?? ""] ?? null;
}
