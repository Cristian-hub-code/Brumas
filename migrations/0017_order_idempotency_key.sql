-- Si el navegador se recarga, pierde conexión o se cierra justo después de que
-- /api/orders ya insertó el pedido en D1 pero antes de que el script reciba la
-- respuesta, Cart.astro no se entera de que el pedido sí se creó: no limpia el
-- carrito ni muestra la pantalla de confirmación. Si la persona reintenta con el
-- mismo carrito, sin esto se crearía un segundo pedido duplicado (con su propia
-- reserva de stock) por el mismo error.
--
-- idempotency_key es un identificador que el propio navegador genera una sola
-- vez por intento de envío (antes de la primera llamada a /api/orders) y manda
-- en cada reintento mientras el carrito no cambie. orders.ts lo usa para
-- devolver el pedido ya creado en vez de crear uno nuevo si ve la misma llave
-- dos veces. NULL en pedidos antiguos (de antes de esta migración) o si por lo
-- que sea el navegador no lo manda; el índice único ignora esos NULL.
ALTER TABLE orders ADD COLUMN idempotency_key TEXT;
CREATE UNIQUE INDEX idx_orders_idempotency_key ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;
