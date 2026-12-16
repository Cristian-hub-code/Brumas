-- "Eliminar" un producto que ya tiene pedidos no puede borrar la fila de verdad
-- (order_items.product_id la necesita para mostrar nombre/foto en el historial
-- de pedidos), pero tampoco debe quedarse mezclado con los productos activos
-- o inactivos normales. deleted_at marca ese archivo: NULL = normal (activo o
-- inactivo), con fecha = "eliminado", solo visible en la pestaña Eliminados de
-- /admin. Un producto sin pedidos se sigue borrando de verdad (DELETE), sin
-- pasar por esta columna.
ALTER TABLE products ADD COLUMN deleted_at TEXT;
