import type { ParsedProductForm, ParsedProductImage } from "./types";
import {
	ALLOWED_IMAGE_TYPES,
	MAX_IMAGE_BYTES,
	matchesImageSignature,
} from "../media/images";

const MAX_TEXT_LENGTH = 500;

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
