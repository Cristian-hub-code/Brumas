CREATE TABLE products (
	id TEXT PRIMARY KEY,
	slug TEXT NOT NULL UNIQUE,
	name_es TEXT NOT NULL,
	name_en TEXT NOT NULL,
	description_es TEXT NOT NULL DEFAULT '',
	description_en TEXT NOT NULL DEFAULT '',
	image_url TEXT,
	price_cop INTEGER NOT NULL CHECK (price_cop >= 0),
	stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
	is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
	id TEXT PRIMARY KEY,
	customer_name TEXT NOT NULL,
	customer_phone TEXT NOT NULL,
	department TEXT,
	city TEXT,
	delivery_address TEXT,
	notes TEXT,
	language TEXT NOT NULL CHECK (language IN ('es', 'en')),
	payment_method TEXT CHECK (
		payment_method IN ('transfer', 'nequi', 'daviplata', 'cash_on_delivery')
	),
	status TEXT NOT NULL DEFAULT 'pending_whatsapp' CHECK (
		status IN ('pending_whatsapp', 'confirmed', 'cancelled', 'expired', 'fulfilled')
	),
	subtotal_cop INTEGER NOT NULL CHECK (subtotal_cop >= 0),
	shipping_cop INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cop >= 0),
	total_cop INTEGER NOT NULL CHECK (total_cop >= 0),
	privacy_consent_at TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
	id TEXT PRIMARY KEY,
	order_id TEXT NOT NULL REFERENCES orders(id),
	product_id TEXT NOT NULL REFERENCES products(id),
	product_name_es TEXT NOT NULL,
	product_name_en TEXT NOT NULL,
	unit_price_cop INTEGER NOT NULL CHECK (unit_price_cop >= 0),
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	fulfillment_type TEXT NOT NULL CHECK (
		fulfillment_type IN ('reserved', 'backorder_request')
	),
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reservations (
	id TEXT PRIMARY KEY,
	order_item_id TEXT NOT NULL UNIQUE REFERENCES order_items(id),
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	status TEXT NOT NULL DEFAULT 'active' CHECK (
		status IN ('active', 'confirmed', 'released', 'expired')
	),
	expires_at TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_orders_status_created ON orders(status, created_at);
CREATE INDEX idx_reservations_status_expiry ON reservations(status, expires_at);
