-- Editable home page content, managed from /admin/home.
-- Seeded with the texts that were hard-coded in src/pages/index.astro, so the
-- page looks the same right after this migration.

-- Single row (id = 1): header, hero and footer texts.
CREATE TABLE site_settings (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	brand_descriptor TEXT NOT NULL DEFAULT '',
	header_cta_label TEXT NOT NULL DEFAULT '',
	hero_eyebrow TEXT NOT NULL DEFAULT '',
	hero_title_start TEXT NOT NULL,
	hero_title_emphasis TEXT NOT NULL DEFAULT '',
	hero_title_end TEXT NOT NULL DEFAULT '',
	hero_description TEXT NOT NULL DEFAULT '',
	hero_button_label TEXT NOT NULL DEFAULT '',
	hero_note TEXT NOT NULL DEFAULT '',
	-- When set, the photo replaces the drawn coffee bean in the hero.
	hero_image_url TEXT,
	hero_image_alt TEXT NOT NULL DEFAULT '',
	hero_seal_top TEXT NOT NULL DEFAULT '',
	hero_seal_mark TEXT NOT NULL DEFAULT '',
	hero_seal_bottom TEXT NOT NULL DEFAULT '',
	hero_caption TEXT NOT NULL DEFAULT '',
	footer_tagline TEXT NOT NULL DEFAULT '',
	seo_title TEXT NOT NULL,
	seo_description TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO site_settings (
	id, brand_descriptor, header_cta_label, hero_eyebrow, hero_title_start,
	hero_title_emphasis, hero_title_end, hero_description, hero_button_label,
	hero_note, hero_seal_top, hero_seal_mark, hero_seal_bottom, hero_caption,
	footer_tagline, seo_title, seo_description
) VALUES (
	1,
	'CAFÉ · COLOMBIA',
	'Descubre Bruma',
	'UN MOMENTO SOLO PARA TI',
	'El café sabe',
	'mejor cuando',
	'bajas el ritmo.',
	'Una invitación a disfrutar el café con calma y hacer de cada taza un ritual propio.',
	'Descubre la esencia',
	'CAFÉ · PAUSA · RITUAL',
	'EL RITUAL',
	'B',
	'BRUMA',
	'UNA PAUSA EN MEDIO DE TODO',
	'Café para disfrutar sin prisa.',
	'Bruma — Café para disfrutar sin prisa',
	'Bruma: café y momentos para disfrutar sin prisa. Descubre una nueva forma de vivir tu ritual.'
);

-- Sections shown below the hero, in `position` order. Which columns are used
-- depends on `kind` (see lib/home/validate.ts).
CREATE TABLE home_sections (
	id TEXT PRIMARY KEY,
	kind TEXT NOT NULL CHECK (kind IN ('text', 'image_text', 'gallery', 'story', 'video')),
	position INTEGER NOT NULL,
	is_visible INTEGER NOT NULL DEFAULT 1 CHECK (is_visible IN (0, 1)),
	eyebrow TEXT NOT NULL DEFAULT '',
	title TEXT NOT NULL DEFAULT '',
	title_emphasis TEXT NOT NULL DEFAULT '',
	body TEXT NOT NULL DEFAULT '',
	image_url TEXT,
	image_alt TEXT NOT NULL DEFAULT '',
	image_side TEXT NOT NULL DEFAULT 'left' CHECK (image_side IN ('left', 'right')),
	video_provider TEXT CHECK (video_provider IN ('youtube', 'vimeo')),
	video_id TEXT,
	-- Non-empty: the section gets a link in the header menu with this label.
	nav_label TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_home_sections_position ON home_sections(position);

CREATE TABLE home_gallery_images (
	id TEXT PRIMARY KEY,
	section_id TEXT NOT NULL REFERENCES home_sections(id) ON DELETE CASCADE,
	image_url TEXT NOT NULL,
	caption TEXT NOT NULL DEFAULT '',
	position INTEGER NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_home_gallery_images_section ON home_gallery_images(section_id, position);

INSERT INTO home_sections (
	id, kind, position, eyebrow, title, title_emphasis, body, nav_label
) VALUES (
	'5e3d1c4a-8f2b-4e6a-9c1d-0b7a2f4e8d61',
	'text',
	1,
	'LA ESENCIA BRUMA',
	'Un respiro para volver a',
	'lo esencial.',
	'Entre una tarea y la siguiente, siempre hay un instante que merece ser tuyo. Bruma celebra ese momento, taza a taza.',
	'Nuestra esencia'
);
