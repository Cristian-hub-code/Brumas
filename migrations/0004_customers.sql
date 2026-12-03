CREATE TABLE customers (
	id TEXT PRIMARY KEY,
	email TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	password_salt TEXT NOT NULL,
	password_iterations INTEGER NOT NULL DEFAULT 210000,
	full_name TEXT NOT NULL,
	phone TEXT,
	is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customer_addresses (
	id TEXT PRIMARY KEY,
	customer_id TEXT NOT NULL REFERENCES customers(id),
	label TEXT NOT NULL DEFAULT 'Casa',
	department TEXT NOT NULL,
	city TEXT NOT NULL,
	delivery_address TEXT NOT NULL,
	is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Nullable: preserves guest checkout. Orders only gain a customer_id when
-- placed by a logged-in customer.
ALTER TABLE orders ADD COLUMN customer_id TEXT REFERENCES customers(id);

CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customer_addresses_customer ON customer_addresses(customer_id);
CREATE INDEX idx_orders_customer_created ON orders(customer_id, created_at);

-- Enforce at most one default address per customer, the same way stock
-- integrity is enforced in 0003_reservation_inventory.sql: in SQL, not JS.
CREATE TRIGGER customer_addresses_single_default_insert
AFTER INSERT ON customer_addresses
WHEN NEW.is_default = 1
BEGIN
	UPDATE customer_addresses
	SET is_default = 0, updated_at = CURRENT_TIMESTAMP
	WHERE customer_id = NEW.customer_id
		AND id != NEW.id
		AND is_default = 1;
END;

CREATE TRIGGER customer_addresses_single_default_update
AFTER UPDATE OF is_default ON customer_addresses
WHEN NEW.is_default = 1
BEGIN
	UPDATE customer_addresses
	SET is_default = 0, updated_at = CURRENT_TIMESTAMP
	WHERE customer_id = NEW.customer_id
		AND id != NEW.id
		AND is_default = 1;
END;
