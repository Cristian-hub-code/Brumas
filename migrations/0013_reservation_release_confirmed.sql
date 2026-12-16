-- Permite liberar el stock de una reserva también cuando ya estaba 'confirmed'
-- (pedido despachado), no solo 'active'. Hace falta para el panel de pedidos
-- nuevo: al despachar un pedido sus reservas pasan a 'confirmed' (para que el
-- barrido de expiración de orders.ts ya no las toque), y si luego se descarta
-- ese pedido despachado, soltar sus reservas debe devolver el stock igual.
DROP TRIGGER reservation_releases_stock;

CREATE TRIGGER reservation_releases_stock
AFTER UPDATE OF status ON reservations
WHEN OLD.status IN ('active', 'confirmed')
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
