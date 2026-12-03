import type { ParsedProductForm, ParsedProductImage } from "./types";

const MAX_TEXT_LENGTH = 500;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

// The browser-supplied MIME type is just a label the client attaches to the
// field; it is not proof of what the bytes actually are. Sniffing the magic
// number keeps a relabeled non-image file from being accepted and published
// to the public media bucket under a trusted content type.
function matchesImageSignature(contentType: string, bytes: Uint8Array): boolean {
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

function readText(formData: FormData, key: string, maxLength: number): string | null {
	const value = formData.get(key);
	if (typeof value !== "string") {
		return null;
	}

	const trimmed = value.trim();
	return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

function readPositiveInteger(formData: FormData, key: string): number | null {
	const value = formData.get(key);
	if (typeof value !== "string") {
		return null;
	}

	const parsed = Number(value);
	return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

export async function parseProductForm(
	formData: FormData,
): Promise<ParsedProductForm | null> {
	const slug = readText(formData, "slug", 80);
	const nameEs = readText(formData, "nameEs", 120);
	const nameEn = readText(formData, "nameEn", 120);
	const descriptionEs = readText(formData, "descriptionEs", MAX_TEXT_LENGTH) ?? "";
	const descriptionEn = readText(formData, "descriptionEn", MAX_TEXT_LENGTH) ?? "";
	const priceCop = readPositiveInteger(formData, "priceCop");
	const stockQuantity = readPositiveInteger(formData, "stockQuantity");
	const isActive = formData.get("isActive") === "on";

	if (
		!slug ||
		!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
		!nameEs ||
		!nameEn ||
		priceCop === null ||
		stockQuantity === null
	) {
		return null;
	}

	const imageValue = formData.get("image");
	let image: ParsedProductImage | null = null;

	if (imageValue instanceof File && imageValue.size > 0) {
		if (
			!ALLOWED_IMAGE_TYPES.has(imageValue.type) ||
			imageValue.size > MAX_IMAGE_BYTES
		) {
			return null;
		}

		const bytes = await imageValue.arrayBuffer();
		if (!matchesImageSignature(imageValue.type, new Uint8Array(bytes))) {
			return null;
		}

		image = { contentType: imageValue.type, bytes };
	}

	return {
		slug,
		nameEs,
		nameEn,
		descriptionEs,
		descriptionEn,
		priceCop,
		stockQuantity,
		isActive,
		image,
	};
}
