-- Revierte 0004_customers.sql: el panel de cuentas de cliente nunca se usó (ver
-- AGENTS.md, "Clientes sin cuenta") y se eliminó del código. Los clientes compran
-- como invitados; orders.customer_name/customer_phone ya guardan sus datos por
-- pedido.

-- El índice sobre orders(customer_id, ...) debe quitarse antes de la columna: D1
-- reconstruye los índices de la tabla al correr DROP COLUMN y falla si alguno
-- todavía nombra la columna eliminada.
DROP INDEX IF EXISTS idx_orders_customer_created;
ALTER TABLE orders DROP COLUMN customer_id;

-- DROP TABLE quita también los índices y triggers propios de cada tabla
-- (idx_customers_email, idx_customer_addresses_customer,
-- customer_addresses_single_default_insert/update), así que no hace falta
-- borrarlos aparte. Primero la tabla hija, luego la tabla padre.
DROP TABLE IF EXISTS customer_addresses;
DROP TABLE IF EXISTS customers;
