import type {
	AddressRequest,
	LoginRequest,
	PasswordChangeRequest,
	ProfileUpdateRequest,
	RegisterRequest,
} from "./types";

const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

function readText(
	formData: FormData,
	key: string,
	maxLength: number,
): string | null {
	const value = formData.get(key);
	if (typeof value !== "string") {
		return null;
	}

	const trimmed = value.trim();
	return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

function readEmail(formData: FormData): string | null {
	const value = readText(formData, "email", MAX_EMAIL_LENGTH);
	if (!value) {
		return null;
	}

	const normalized = value.toLowerCase();
	return EMAIL_PATTERN.test(normalized) ? normalized : null;
}

function readPassword(formData: FormData, key: string): string | null {
	const value = formData.get(key);
	if (typeof value !== "string") {
		return null;
	}

	return value.length >= MIN_PASSWORD_LENGTH &&
		value.length <= MAX_PASSWORD_LENGTH
		? value
		: null;
}

function readPhone(formData: FormData): string | null | undefined {
	const value = formData.get("phone");
	if (value === null || value === "") {
		return null;
	}

	if (typeof value !== "string") {
		return undefined;
	}

	const trimmed = value.trim();
	const digits = trimmed.replace(/\D/g, "");
	if (
		trimmed.length === 0 ||
		trimmed.length > 24 ||
		!PHONE_PATTERN.test(trimmed) ||
		digits.length < 7 ||
		digits.length > 15
	) {
		return undefined;
	}

	return trimmed.replace(/[^\d+]/g, "");
}

export function parseRegisterForm(formData: FormData): RegisterRequest | null {
	const email = readEmail(formData);
	const password = readPassword(formData, "password");
	const fullName = readText(formData, "fullName", 120);
	const phone = readPhone(formData);

	if (!email || !password || !fullName || phone === undefined) {
		return null;
	}

	return { email, password, fullName, phone };
}

export function parseLoginForm(formData: FormData): LoginRequest | null {
	const email = readEmail(formData);
	const password = formData.get("password");

	if (!email || typeof password !== "string" || password.length === 0) {
		return null;
	}

	return { email, password };
}

export function parseProfileForm(
	formData: FormData,
): ProfileUpdateRequest | null {
	const fullName = readText(formData, "fullName", 120);
	const phone = readPhone(formData);

	if (!fullName || phone === undefined) {
		return null;
	}

	return { fullName, phone };
}

export function parsePasswordChangeForm(
	formData: FormData,
): PasswordChangeRequest | null {
	const currentPassword = formData.get("currentPassword");
	const newPassword = readPassword(formData, "newPassword");

	if (
		typeof currentPassword !== "string" ||
		currentPassword.length === 0 ||
		!newPassword
	) {
		return null;
	}

	return { currentPassword, newPassword };
}

export function parseAddressForm(formData: FormData): AddressRequest | null {
	const label = readText(formData, "label", 40) ?? "Casa";
	const department = readText(formData, "department", 100);
	const city = readText(formData, "city", 100);
	const deliveryAddress = readText(formData, "deliveryAddress", 250);
	const isDefault = formData.get("isDefault") === "on";

	if (!department || !city || !deliveryAddress) {
		return null;
	}

	return { label, department, city, deliveryAddress, isDefault };
}
