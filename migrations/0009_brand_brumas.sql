-- La marca es BRUMAS ("CAFÉ DE ESPECIALIDAD"), según el logo. Cambia "Bruma"/"BRUMA"
-- por "Brumas"/"BRUMAS" en los textos editables, pone el Instagram y usa la ilustración del
-- logo (montañas entre niebla) en el círculo de la portada.
-- Cada REPLACE primero vuelve "Brumas" a "Bruma" y luego todo a "Brumas": así un texto que
-- ya decía "Brumas" no termina en "Brumass". No toca nombres internos (bruma-db, tema "bruma").

UPDATE site_settings SET
	brand_descriptor = REPLACE(REPLACE(REPLACE(REPLACE(brand_descriptor, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	header_cta_label = REPLACE(REPLACE(REPLACE(REPLACE(header_cta_label, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_eyebrow = REPLACE(REPLACE(REPLACE(REPLACE(hero_eyebrow, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_title_start = REPLACE(REPLACE(REPLACE(REPLACE(hero_title_start, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_title_emphasis = REPLACE(REPLACE(REPLACE(REPLACE(hero_title_emphasis, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_title_end = REPLACE(REPLACE(REPLACE(REPLACE(hero_title_end, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_description = REPLACE(REPLACE(REPLACE(REPLACE(hero_description, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_button_label = REPLACE(REPLACE(REPLACE(REPLACE(hero_button_label, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_note = REPLACE(REPLACE(REPLACE(REPLACE(hero_note, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_image_alt = REPLACE(REPLACE(REPLACE(REPLACE(hero_image_alt, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_seal_top = REPLACE(REPLACE(REPLACE(REPLACE(hero_seal_top, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_seal_mark = REPLACE(REPLACE(REPLACE(REPLACE(hero_seal_mark, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_seal_bottom = REPLACE(REPLACE(REPLACE(REPLACE(hero_seal_bottom, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	hero_caption = REPLACE(REPLACE(REPLACE(REPLACE(hero_caption, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	shop_eyebrow = REPLACE(REPLACE(REPLACE(REPLACE(shop_eyebrow, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	shop_title = REPLACE(REPLACE(REPLACE(REPLACE(shop_title, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	shop_title_emphasis = REPLACE(REPLACE(REPLACE(REPLACE(shop_title_emphasis, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	shop_description = REPLACE(REPLACE(REPLACE(REPLACE(shop_description, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	shop_nav_label = REPLACE(REPLACE(REPLACE(REPLACE(shop_nav_label, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	footer_tagline = REPLACE(REPLACE(REPLACE(REPLACE(footer_tagline, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	seo_title = REPLACE(REPLACE(REPLACE(REPLACE(seo_title, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	seo_description = REPLACE(REPLACE(REPLACE(REPLACE(seo_description, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	updated_at = CURRENT_TIMESTAMP
WHERE id = 1;

UPDATE site_settings
SET brand_descriptor = 'CAFÉ DE ESPECIALIDAD'
WHERE id = 1 AND brand_descriptor = 'CAFÉ · COLOMBIA';

-- Mismo formato que acepta lib/home/contact.ts (https, dominio de Instagram y con ruta).
UPDATE site_settings
SET contact_instagram = 'https://www.instagram.com/cafe_brumas.villafer'
WHERE id = 1 AND contact_instagram = '';

-- Portada: la ilustración del logo, solo si sigue la foto que puso la 0007.
UPDATE site_settings
SET
	hero_image_url = '/images/marca/brumas-montanas-cuadrado.jpg',
	hero_image_alt = 'Ilustración de montañas cubiertas de bosque entre la niebla, del logo de Brumas'
WHERE id = 1 AND hero_image_url = '/images/proceso-cultivo/cafeto-frutos-maduros.jpg';

UPDATE home_sections SET
	eyebrow = REPLACE(REPLACE(REPLACE(REPLACE(eyebrow, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	title = REPLACE(REPLACE(REPLACE(REPLACE(title, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	title_emphasis = REPLACE(REPLACE(REPLACE(REPLACE(title_emphasis, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	body = REPLACE(REPLACE(REPLACE(REPLACE(body, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	nav_label = REPLACE(REPLACE(REPLACE(REPLACE(nav_label, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	image_alt = REPLACE(REPLACE(REPLACE(REPLACE(image_alt, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS'),
	updated_at = CURRENT_TIMESTAMP;

UPDATE home_gallery_images SET caption = REPLACE(REPLACE(REPLACE(REPLACE(caption, 'Brumas', 'Bruma'), 'BRUMAS', 'BRUMA'), 'Bruma', 'Brumas'), 'BRUMA', 'BRUMAS');
