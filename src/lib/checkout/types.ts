export const paymentMethods = [
	"transfer",
	"nequi",
	"daviplata",
	"cash_on_delivery",
] as const;

export type PaymentMethod = (typeof paymentMethods)[number];
export type Language = "es" | "en";

export interface RequestedItem {
	productId: string;
	quantity: number;
}

export interface CheckoutRequest {
	customerName: string;
	customerPhone: string;
	department: string;
	city: string;
	deliveryAddress: string;
	notes: string | null;
	language: Language;
	paymentMethod: PaymentMethod | null;
	items: RequestedItem[];
	idempotencyKey: string | null;
}

export interface ProductRow {
	id: string;
	name_es: string;
	name_en: string;
	price_cop: number;
	stock_quantity: number;
}

export interface OrderLineResponse {
	productId: string;
	nameEs: string;
	nameEn: string;
	unitPriceCop: number;
	requestedQuantity: number;
	reservedQuantity: number;
	backorderQuantity: number;
}
