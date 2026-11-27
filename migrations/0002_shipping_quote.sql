ALTER TABLE orders DROP COLUMN shipping_cop;
ALTER TABLE orders DROP COLUMN total_cop;

ALTER TABLE orders ADD COLUMN shipping_cop INTEGER CHECK (
	shipping_cop IS NULL OR shipping_cop >= 0
);
ALTER TABLE orders ADD COLUMN total_cop INTEGER CHECK (
	total_cop IS NULL OR total_cop >= 0
);
