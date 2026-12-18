import {
	type CheckoutRequest,
	type RequestedItem,
	paymentMethods,
	type PaymentMethod,
	type Language,
} from "./types";

export const MAX_ITEMS = 20;
export const MAX_QUANTITY_PER_ITEM = 99;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number): string | null {
	if (typeof value !== "string") {
		return null;
	}

	const result = value.trim();
	return result.length > 0 && result.length <= maxLength ? result : null;
}

function isLanguage(value: unknown): value is Language {
	return value === "es" || value === "en";
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
	return (
		typeof value === "string" &&
		paymentMethods.includes(value as PaymentMethod)
	);
}

export function parseCheckoutRequest(value: unknown): CheckoutRequest | null {
	if (!isRecord(value) || value.privacyConsent !== true) {
		return null;
	}

	const customerName = readText(value.customerName, 120);
	const rawPhone = readText(value.customerPhone, 24);
	const department = readText(value.department, 100);
	const city = readText(value.city, 100);
	const deliveryAddress = readText(value.deliveryAddress, 250);
	const notes =
		value.notes === undefined || value.notes === null || value.notes === ""
			? null
			: readText(value.notes, 500);

	if (
		!customerName ||
		!rawPhone ||
		!department ||
		!city ||
		!deliveryAddress ||
		(value.notes !== undefined &&
			value.notes !== null &&
			value.notes !== "" &&
			notes === null) ||
		!isLanguage(value.language)
	) {
		return null;
	}

	const phoneDigits = rawPhone.replace(/\D/g, "");
	if (
		!/^\+?[\d\s()-]+$/.test(rawPhone) ||
		phoneDigits.length < 7 ||
		phoneDigits.length > 15
	) {
		return null;
	}

	const paymentMethod =
		value.paymentMethod === undefined || value.paymentMethod === null
			? null
			: isPaymentMethod(value.paymentMethod)
				? value.paymentMethod
				: undefined;

	if (paymentMethod === undefined) {
		return null;
	}

	if (
		!Array.isArray(value.items) ||
		value.items.length === 0 ||
		value.items.length > MAX_ITEMS
	) {
		return null;
	}

	const items: RequestedItem[] = [];
	const productIds = new Set<string>();

	for (const item of value.items) {
		if (!isRecord(item)) {
			return null;
		}

		const productId = readText(item.productId, 80);
		if (
			!productId ||
			productIds.has(productId) ||
			typeof item.quantity !== "number" ||
			!Number.isInteger(item.quantity) ||
			item.quantity < 1 ||
			item.quantity > MAX_QUANTITY_PER_ITEM
		) {
			return null;
		}

		productIds.add(productId);
		items.push({ productId, quantity: item.quantity });
	}

	const idempotencyKey =
		value.idempotencyKey === undefined || value.idempotencyKey === null
			? null
			: readText(value.idempotencyKey, 100);
	if (
		value.idempotencyKey !== undefined &&
		value.idempotencyKey !== null &&
		idempotencyKey === null
	) {
		return null;
	}

	return {
		customerName,
		customerPhone: rawPhone.replace(/[^\d+]/g, ""),
		department,
		city,
		deliveryAddress,
		notes,
		language: value.language,
		paymentMethod,
		items,
		idempotencyKey,
	};
}
