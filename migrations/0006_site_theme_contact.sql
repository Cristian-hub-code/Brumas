-- Apariencia (colores y tipografía) y datos de contacto/redes del sitio, editables
-- desde /admin/home/apariencia y /admin/home/contacto. Los valores por defecto son
-- los colores y fuentes que ya usaba global.css, así que el sitio se ve igual.

ALTER TABLE site_settings ADD COLUMN theme_background TEXT NOT NULL DEFAULT '#11100f';
ALTER TABLE site_settings ADD COLUMN theme_accent TEXT NOT NULL DEFAULT '#c6a15b';
ALTER TABLE site_settings ADD COLUMN theme_text TEXT NOT NULL DEFAULT '#f5f1e8';
-- Claves de la lista cerrada de lib/home/theme.ts (FONT_OPTIONS).
ALTER TABLE site_settings ADD COLUMN theme_font_display TEXT NOT NULL DEFAULT 'bodoni';
ALTER TABLE site_settings ADD COLUMN theme_font_body TEXT NOT NULL DEFAULT 'inter';

ALTER TABLE site_settings ADD COLUMN contact_instagram TEXT NOT NULL DEFAULT '';
ALTER TABLE site_settings ADD COLUMN contact_facebook TEXT NOT NULL DEFAULT '';
ALTER TABLE site_settings ADD COLUMN contact_tiktok TEXT NOT NULL DEFAULT '';
-- Solo dígitos, con indicativo de país (ej. 573001234567).
ALTER TABLE site_settings ADD COLUMN contact_whatsapp TEXT NOT NULL DEFAULT '';
ALTER TABLE site_settings ADD COLUMN contact_email TEXT NOT NULL DEFAULT '';
