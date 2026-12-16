-- Segundo número de WhatsApp y etiquetas para el botón flotante del sitio
-- (lib/home/contact.ts). Si solo hay un número, la etiqueta es opcional.
ALTER TABLE site_settings ADD COLUMN contact_whatsapp_label TEXT NOT NULL DEFAULT '';
ALTER TABLE site_settings ADD COLUMN contact_whatsapp_2 TEXT NOT NULL DEFAULT '';
ALTER TABLE site_settings ADD COLUMN contact_whatsapp_label_2 TEXT NOT NULL DEFAULT '';
