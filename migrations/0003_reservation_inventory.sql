CREATE TRIGGER reservation_stock_guard
BEFORE INSERT ON reservations
WHEN NEW.status = 'active'
AND COALESCE(
	(
		SELECT products.stock_quantity
		FROM order_items
		JOIN products ON products.id = order_items.product_id
		WHERE order_items.id = NEW.order_item_id
			AND order_items.fulfillment_type = 'reserved'
	),
	0
) < NEW.quantity
BEGIN
	SELECT RAISE(ABORT, 'INSUFFICIENT_STOCK');
END;

CREATE TRIGGER reservation_decrements_stock
AFTER INSERT ON reservations
WHEN NEW.status = 'active'
BEGIN
	UPDATE products
	SET stock_quantity = stock_quantity - NEW.quantity,
		updated_at = CURRENT_TIMESTAMP
	WHERE id = (
		SELECT product_id
		FROM order_items
		WHERE id = NEW.order_item_id
	);
END;

CREATE TRIGGER reservation_releases_stock
AFTER UPDATE OF status ON reservations
WHEN OLD.status = 'active'
	AND NEW.status IN ('released', 'expired')
BEGIN
	UPDATE products
	SET stock_quantity = stock_quantity + OLD.quantity,
		updated_at = CURRENT_TIMESTAMP
	WHERE id = (
		SELECT product_id
		FROM order_items
		WHERE id = NEW.order_item_id
	);
END;
