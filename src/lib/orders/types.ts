export type OrderStatus = "pending_whatsapp" | "confirmed" | "cancelled" | "expired" | "fulfilled";

export interface OrderRecord {
	id: string;
	customer_name: string;
	customer_phone: string;
	department: string | null;
	city: string | null;
	delivery_address: string | null;
	notes: string | null;
	language: "es" | "en";
	payment_method: string | null;
	status: OrderStatus;
	subtotal_cop: number;
	shipping_cop: number | null;
	total_cop: number | null;
	privacy_consent_at: string;
	created_at: string;
	updated_at: string;
}

export interface OrderItemRecord {
	id: string;
	order_id: string;
	product_id: string;
	product_name_es: string;
	product_name_en: string;
	unit_price_cop: number;
	quantity: number;
	fulfillment_type: "reserved" | "backorder_request";
	created_at: string;
}

export interface OrderWithItems extends OrderRecord {
	items: OrderItemRecord[];
}
