// Shared photo handling for everything uploaded to the MEDIA KV namespace
// (products and home page content).

interface ImageMetadata {
	contentType: string;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export interface UploadedImage {
	contentType: string;
	bytes: ArrayBuffer;
}

// The browser-supplied MIME type is just a label the client attaches to the
// field; it is not proof of what the bytes actually are. Sniffing the magic
// number keeps a relabeled non-image file from being accepted and published
// to the public media bucket under a trusted content type.
export function matchesImageSignature(contentType: string, bytes: Uint8Array): boolean {
	switch (contentType) {
		case "image/png":
			return (
				bytes.length >= 8 &&
				bytes[0] === 0x89 &&
				bytes[1] === 0x50 &&
				bytes[2] === 0x4e &&
				bytes[3] === 0x47 &&
				bytes[4] === 0x0d &&
				bytes[5] === 0x0a &&
				bytes[6] === 0x1a &&
				bytes[7] === 0x0a
			);
		case "image/jpeg":
			return (
				bytes.length >= 3 &&
				bytes[0] === 0xff &&
				bytes[1] === 0xd8 &&
				bytes[2] === 0xff
			);
		case "image/webp":
			return (
				bytes.length >= 12 &&
				bytes[0] === 0x52 &&
				bytes[1] === 0x49 &&
				bytes[2] === 0x46 &&
				bytes[3] === 0x46 &&
				bytes[8] === 0x57 &&
				bytes[9] === 0x45 &&
				bytes[10] === 0x42 &&
				bytes[11] === 0x50
			);
		default:
			return false;
	}
}

/**
 * Reads one file field. `null` means no file was chosen; `"invalid"` means a
 * file was chosen but is not a real PNG/JPEG/WEBP of at most 5MB.
 */
export async function readImageField(
	value: FormDataEntryValue | null,
): Promise<UploadedImage | null | "invalid"> {
	if (!(value instanceof File) || value.size === 0) {
		return null;
	}

	if (!ALLOWED_IMAGE_TYPES.has(value.type) || value.size > MAX_IMAGE_BYTES) {
		return "invalid";
	}

	const bytes = await value.arrayBuffer();
	if (!matchesImageSignature(value.type, new Uint8Array(bytes))) {
		return "invalid";
	}

	return { contentType: value.type, bytes };
}

function extensionFor(mimeType: string): string {
	switch (mimeType) {
		case "image/png":
			return "png";
		case "image/webp":
			return "webp";
		default:
			return "jpg";
	}
}

/** Stores the photo under `<folder>/<uuid>.<ext>` and returns its public URL. */
export async function storeImage(
	kv: KVNamespace,
	publicBaseUrl: string,
	folder: "home" | "products",
	image: UploadedImage,
): Promise<string> {
	const objectKey = `${folder}/${crypto.randomUUID()}.${extensionFor(image.contentType)}`;
	await kv.put(objectKey, image.bytes, {
		metadata: { contentType: image.contentType } satisfies ImageMetadata,
	});
	return `${publicBaseUrl}/${objectKey}`;
}

/**
 * Copia una foto ya guardada a una llave nueva y devuelve su URL. Se usa al
 * duplicar una sección: cada copia tiene su propio archivo, así borrar una no
 * deja a la otra sin foto. Las fotos fijas del sitio (public/images/...) se
 * comparten tal cual, porque nunca se borran. Otras URLs o archivos que ya no
 * existen devuelven null.
 */
export async function copyStoredImage(
	kv: KVNamespace,
	publicBaseUrl: string,
	imageUrl: string | null,
): Promise<string | null> {
	if (imageUrl?.startsWith("/images/")) {
		return imageUrl;
	}

	const prefix = `${publicBaseUrl}/`;
	if (!imageUrl || !imageUrl.startsWith(prefix)) {
		return null;
	}

	const source = await kv.getWithMetadata<ImageMetadata>(imageUrl.slice(prefix.length), "arrayBuffer");
	if (!source.value) {
		return null;
	}

	const contentType = source.metadata?.contentType ?? "image/jpeg";
	const objectKey = `home/${crypto.randomUUID()}.${extensionFor(contentType)}`;
	await kv.put(objectKey, source.value, {
		metadata: { contentType } satisfies ImageMetadata,
	});
	return `${publicBaseUrl}/${objectKey}`;
}

/** Deletes stored photos by public URL; URLs outside the bucket are ignored. */
export async function deleteStoredImages(
	kv: KVNamespace,
	publicBaseUrl: string,
	imageUrls: Array<string | null>,
): Promise<void> {
	const prefix = `${publicBaseUrl}/`;
	const keys = imageUrls
		.filter((url): url is string => !!url && url.startsWith(prefix))
		.map((url) => url.slice(prefix.length));

	await Promise.all(keys.map((key) => kv.delete(key)));
}
