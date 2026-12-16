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
	deleted_at: string | null;
	created_at: string;
	updated_at: string;
}

export interface ParsedProductImage {
	contentType: string;
	bytes: ArrayBuffer;
}

/** Foto extra de la galería de un producto (ver migrations/0012_product_images.sql). */
export interface ProductImageRecord {
	id: string;
	product_id: string;
	image_url: string;
	position: number;
	created_at: string;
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
