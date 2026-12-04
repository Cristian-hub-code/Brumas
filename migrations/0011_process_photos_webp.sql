-- Las fotos del proceso de cultivo (public/images/proceso-cultivo/) ya se generaron
-- también en .webp (mismo nombre, solo cambia la extensión). Esto actualiza las
-- filas que todavía apuntan al .jpg original para que usen el .webp más liviano.

-- Probablemente no afecte ninguna fila: migrations/0009_brand_brumas.sql ya cambió
-- site_settings.hero_image_url a la ilustración de marca. Se deja como red de
-- seguridad por si alguna instalación todavía tiene la foto de origen ahí.
UPDATE site_settings
SET hero_image_url = REPLACE(hero_image_url, '.jpg', '.webp')
WHERE hero_image_url LIKE '/images/proceso-cultivo/%';

UPDATE home_sections
SET image_url = REPLACE(image_url, '.jpg', '.webp')
WHERE image_url LIKE '/images/proceso-cultivo/%';

UPDATE home_gallery_images
SET image_url = REPLACE(image_url, '.jpg', '.webp')
WHERE image_url LIKE '/images/proceso-cultivo/%';
