import type { OrderItemRecord, OrderRecord, OrderStatus, OrderWithItems } from "./types";

const ORDER_NUMBER_PATTERN = /^[0-9a-f]{8}$/i;

/**
 * Pedido para la consulta pública (/pedido): hace falta el número de pedido (los primeros 8
 * caracteres del id, como lo ve el cliente) *y* el teléfono con el que lo hizo, para que no
 * baste con adivinar o compartir el número para ver los datos de entrega de otra persona.
 */
export async function findOrderForCustomer(
	db: D1Database,
	orderNumber: string,
	phone: string,
): Promise<OrderWithItems | null> {
	const normalizedNumber = orderNumber.trim().replace(/^#/, "").toLowerCase();
	const normalizedPhone = phone.replace(/[^\d+]/g, "");
	if (!ORDER_NUMBER_PATTERN.test(normalizedNumber) || normalizedPhone === "") {
		return null;
	}

	const order = await db
		.prepare("SELECT * FROM orders WHERE substr(id, 1, 8) = ? AND customer_phone = ?")
		.bind(normalizedNumber, normalizedPhone)
		.first<OrderRecord>();
	if (!order) {
		return null;
	}

	const items = await db
		.prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at")
		.bind(order.id)
		.all<OrderItemRecord>();

	return { ...order, items: items.results };
}

/** Pedidos más recientes primero, opcionalmente filtrados por estado. */
export async function loadOrders(
	db: D1Database,
	status: OrderStatus | null,
): Promise<OrderWithItems[]> {
	const ordersResult = status
		? await db
				.prepare("SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC")
				.bind(status)
				.all<OrderRecord>()
		: await db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all<OrderRecord>();

	const orders = ordersResult.results;
	if (orders.length === 0) {
		return [];
	}

	const placeholders = orders.map(() => "?").join(", ");
	const itemsResult = await db
		.prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY created_at`)
		.bind(...orders.map((order) => order.id))
		.all<OrderItemRecord>();

	const itemsByOrder = new Map<string, OrderItemRecord[]>();
	for (const item of itemsResult.results) {
		const list = itemsByOrder.get(item.order_id) ?? [];
		list.push(item);
		itemsByOrder.set(item.order_id, list);
	}

	return orders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) ?? [] }));
}

export async function loadOrderCounts(db: D1Database): Promise<Record<OrderStatus, number>> {
	const result = await db
		.prepare("SELECT status, COUNT(*) AS count FROM orders GROUP BY status")
		.all<{ status: OrderStatus; count: number }>();

	const counts: Record<OrderStatus, number> = {
		pending_whatsapp: 0,
		confirmed: 0,
		cancelled: 0,
		expired: 0,
		fulfilled: 0,
	};
	for (const row of result.results) {
		counts[row.status] = row.count;
	}
	return counts;
}

type MutationResult = "ok" | "not_found" | "invalid_status";

/** Marca el pedido como despachado: sus reservas pasan a 'confirmed' (ya no las toca
 * el barrido de reservas vencidas de orders.ts). */
export async function dispatchOrder(db: D1Database, id: string): Promise<MutationResult> {
	const order = await db.prepare("SELECT status FROM orders WHERE id = ?").bind(id).first<{ status: string }>();
	if (!order) {
		return "not_found";
	}
	if (order.status !== "pending_whatsapp") {
		return "invalid_status";
	}

	await db.batch([
		db
			.prepare("UPDATE orders SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
			.bind(id),
		db
			.prepare(`
				UPDATE reservations
				SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP
				WHERE status = 'active'
					AND order_item_id IN (SELECT id FROM order_items WHERE order_id = ?)
			`)
			.bind(id),
	]);
	return "ok";
}

/** Completa el despacho (pedido entregado) de un pedido ya despachado. */
export async function completeOrder(db: D1Database, id: string): Promise<MutationResult> {
	const order = await db.prepare("SELECT status FROM orders WHERE id = ?").bind(id).first<{ status: string }>();
	if (!order) {
		return "not_found";
	}
	if (order.status !== "confirmed") {
		return "invalid_status";
	}

	await db
		.prepare("UPDATE orders SET status = 'fulfilled', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
		.bind(id)
		.run();
	return "ok";
}

/** Descarta un pedido (pendiente o ya despachado) y suelta el stock que tenía reservado. */
export async function discardOrder(db: D1Database, id: string): Promise<MutationResult> {
	const order = await db.prepare("SELECT status FROM orders WHERE id = ?").bind(id).first<{ status: string }>();
	if (!order) {
		return "not_found";
	}
	if (order.status !== "pending_whatsapp" && order.status !== "confirmed") {
		return "invalid_status";
	}

	await db.batch([
		db
			.prepare(`
				UPDATE reservations
				SET status = 'released', updated_at = CURRENT_TIMESTAMP
				WHERE status IN ('active', 'confirmed')
					AND order_item_id IN (SELECT id FROM order_items WHERE order_id = ?)
			`)
			.bind(id),
		db
			.prepare("UPDATE orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
			.bind(id),
	]);
	return "ok";
}
