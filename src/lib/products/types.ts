export interface ProductRecord {
	id: string;
	slug: string;
	name_es: string;
	name_en: string;
	description_es: string;
	description_en: string;
	image_url: string | null;
	price_cop: number;
	stock_quantity: number;
	is_active: number;
	created_at: string;
	updated_at: string;
}

export interface ParsedProductImage {
	contentType: string;
	bytes: ArrayBuffer;
}

export interface ParsedProductForm {
	slug: string;
	nameEs: string;
	nameEn: string;
	descriptionEs: string;
	descriptionEn: string;
	priceCop: number;
	stockQuantity: number;
	isActive: boolean;
	image: ParsedProductImage | null;
}
