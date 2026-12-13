-- Fotos adicionales por producto (más allá de la foto de portada en
-- products.image_url), sin límite de cantidad. Mismo patrón que
-- home_gallery_images (migrations/0005_home_content.sql).
CREATE TABLE product_images (
	id TEXT PRIMARY KEY,
	product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
	image_url TEXT NOT NULL,
	position INTEGER NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_product_images_product ON product_images(product_id, position);
