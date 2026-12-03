-- Textos de la sección "Tienda" de la página de inicio (#tienda), editables en
-- /admin/home/hero, en el grupo "Tienda". Los productos salen de la tabla products
-- (solo is_active = 1); aquí solo van el encabezado de la sección y su enlace del menú.

ALTER TABLE site_settings ADD COLUMN shop_eyebrow TEXT NOT NULL DEFAULT 'LA TIENDA';
ALTER TABLE site_settings ADD COLUMN shop_title TEXT NOT NULL DEFAULT 'Lleva la finca';
ALTER TABLE site_settings ADD COLUMN shop_title_emphasis TEXT NOT NULL DEFAULT 'a tu mesa.';
ALTER TABLE site_settings ADD COLUMN shop_description TEXT NOT NULL DEFAULT
	'Elige tu café, arma tu pedido y lo confirmamos contigo por WhatsApp: el costo del envío, la forma de pago y la fecha de entrega.';
-- Vacío: la tienda no aparece en el menú del encabezado.
ALTER TABLE site_settings ADD COLUMN shop_nav_label TEXT NOT NULL DEFAULT 'Tienda';
