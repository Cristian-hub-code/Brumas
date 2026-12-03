-- Historia "del grano a la taza" en la página de inicio, con las fotos fijas de
-- public/images/proceso-cultivo/. Son secciones normales de home_sections: la
-- encargada puede editarlas, ocultarlas, reordenarlas o cambiarles la foto desde
-- /admin/home. Al cambiar o quitar una foto, el archivo de public/ no se borra
-- (deleteStoredImages solo borra URLs del bucket /media).
--
-- Textos de ejemplo, sin confirmar con la finca: las variedades (Castillo y Cenicafé 1)
-- salen de las bolsas, pero "por generaciones", "lo cultivamos nosotros", el proceso
-- el mismo día, las pasadas de recolección y las notas de taza hay que confirmarlos o
-- corregirlos desde el panel. Tampoco dicen región, altura ni nombre de la familia.

-- Portada: foto del cafeto en el círculo, solo si todavía no tiene una propia.
UPDATE site_settings
SET
	hero_image_url = '/images/proceso-cultivo/cafeto-frutos-maduros.jpg',
	hero_image_alt = 'Rama de cafeto cargada de cerezas rojas maduras',
	updated_at = CURRENT_TIMESTAMP
WHERE id = 1 AND hero_image_url IS NULL;

-- 02 · Origen (story, con foto de portada ancha)
INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, image_url, image_alt, nav_label
) VALUES (
	'a1f0c7e2-3b5d-4c8e-9f21-6d4b2e8a0c13',
	'story',
	2,
	'NUESTRO ORIGEN',
	'Todo empieza en',
	'la montaña.',
	'Bruma nace en una finca cafetera de Colombia, entre neblina, sol de mañana y lluvias de tarde. Ahí, en la casa de siempre y rodeados de cafetales, cuidamos cada planta como se ha hecho por generaciones.

No compramos café de cualquier lado: lo cultivamos, lo cosechamos y lo secamos nosotros. Por eso podemos contarte de dónde viene cada grano que llega a tu taza.',
	'/images/proceso-cultivo/finca-casa.jpg',
	'Casa de la finca cafetera bajo un cielo azul, rodeada de prado y árboles',
	'Origen'
);

-- 03 · El cultivo (foto a la izquierda)
INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, image_url, image_alt, image_side, nav_label
) VALUES (
	'b2e1d8f3-4c6e-4d9f-8a32-7e5c3f9b1d24',
	'image_text',
	3,
	'EL CULTIVO',
	'Cada cereza madura',
	'a su propio ritmo.',
	'Sembramos variedades Castillo y Cenicafé 1, desarrolladas en Colombia para dar tazas limpias, dulces y equilibradas.

En una misma rama conviven cerezas verdes, amarillas y rojas. No las apuramos: esperamos a que cada una llegue a su punto, porque ahí está el azúcar que después vas a sentir en la taza.',
	'/images/proceso-cultivo/cafeto-cereza-roja-y-verde.jpg',
	'Rama de cafeto con cerezas verdes y rojas en distintas etapas de maduración',
	'left',
	'Proceso'
);

-- 04 · La cosecha (foto a la derecha)
INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, image_url, image_alt, image_side
) VALUES (
	'c3f2e9a4-5d7f-4ea0-9b43-8f6d4a0c2e35',
	'image_text',
	4,
	'LA COSECHA',
	'Recogemos a mano,',
	'solo las rojas.',
	'La recolección es selectiva: pasamos varias veces por el mismo cafetal y tomamos únicamente las cerezas maduras. Es más lento, pero es la diferencia entre un café cualquiera y uno de especialidad.

Lo que se recoge en la mañana se procesa ese mismo día, para que el grano conserve toda su frescura.',
	'/images/proceso-cultivo/cosecha-cerezas.jpg',
	'Recolector sosteniendo un canasto lleno de cerezas de café rojas recién cosechadas',
	'right'
);

-- 05 · El secado (foto a la izquierda)
INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, image_url, image_alt, image_side
) VALUES (
	'd4a3f0b5-6e80-4fb1-8c54-9a7e5b1d3f46',
	'image_text',
	5,
	'EL SECADO',
	'Bajo la marquesina,',
	'sin prisa.',
	'El grano se seca al sol en camas elevadas, protegido de la lluvia por una marquesina. Lo movemos varias veces al día para que se seque parejo, durante el tiempo que haga falta.

Un secado lento y cuidado es lo que mantiene los aromas a panela, chocolate y fruta que encuentras en cada bolsa de Bruma.',
	'/images/proceso-cultivo/secado-marquesina.jpg',
	'Café en pergamino extendido sobre camas de secado dentro de una marquesina',
	'left'
);

-- 06 · Galería de la finca
INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, nav_label
) VALUES (
	'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
	'gallery',
	6,
	'LA FINCA EN IMÁGENES',
	'Del cafetal',
	'a tu taza.',
	'Un recorrido por los lugares donde nace tu café.',
	'Galería'
);

INSERT INTO home_gallery_images (id, section_id, image_url, caption, position) VALUES
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b01', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/cafeto-frutos-maduros.jpg',
		'Cafeto cargado de cerezas maduras, listas para la cosecha', 1),
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b02', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/cafetal-surcos.jpg',
		'Surcos del cafetal en la ladera de la finca', 2),
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b03', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/secado-camas.jpg',
		'Camas de secado llenas de café en pergamino', 3),
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b04', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/cafeto-ramas.jpg',
		'Ramas de cafeto con cerezas rojas entre las hojas', 4),
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b05', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/secado-pasillo.jpg',
		'Pasillo entre las camas de secado bajo la marquesina', 5),
	('f6c5b2d7-8a02-41d3-8e76-1c9a7d3f5b06', 'e5b4a1c6-7f91-40c2-9d65-0b8f6c2e4a57',
		'/images/proceso-cultivo/secado-marquesina-vista.jpg',
		'Interior de la marquesina, con camas elevadas llenas de café en pergamino', 6);
