export interface RegisterRequest {
	email: string;
	password: string;
	fullName: string;
	phone: string | null;
}

export interface LoginRequest {
	email: string;
	password: string;
}

export interface ProfileUpdateRequest {
	fullName: string;
	phone: string | null;
}

export interface PasswordChangeRequest {
	currentPassword: string;
	newPassword: string;
}

export interface AddressRequest {
	label: string;
	department: string;
	city: string;
	deliveryAddress: string;
	isDefault: boolean;
}

export interface CustomerRow {
	id: string;
	email: string;
	password_hash: string;
	password_salt: string;
	password_iterations: number;
	full_name: string;
	phone: string | null;
	is_active: number;
}

export interface CustomerAddressRow {
	id: string;
	customer_id: string;
	label: string;
	department: string;
	city: string;
	delivery_address: string;
	is_default: number;
	created_at: string;
	updated_at: string;
}
