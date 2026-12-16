import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { redirectTo } from "../../../../lib/http";
import { deleteStoredImages } from "../../../../lib/media/images";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const formData = await request.formData();
	const ids = formData.getAll("ids").map(String).filter(Boolean);
	const action = formData.get("_action");

	if (ids.length === 0) {
		return redirectTo("/admin?error=no_selection");
	}

	if (action === "activate" || action === "deactivate") {
		const placeholders = ids.map(() => "?").join(", ");
		await env.DB.prepare(
			`UPDATE products SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
		)
			.bind(action === "activate" ? 1 : 0, ...ids)
			.run();

		return redirectTo(`/admin?success=bulk_${action}&count=${ids.length}`);
	}

	if (action === "delete") {
		if (formData.get("confirm") !== "on") {
			return redirectTo("/admin?error=confirm_required");
		}

		const placeholders = ids.map(() => "?").join(", ");
		const withOrders = await env.DB.prepare(
			`SELECT DISTINCT product_id FROM order_items WHERE product_id IN (${placeholders})`,
		)
			.bind(...ids)
			.all<{ product_id: string }>();

		const archived = new Set(withOrders.results.map((row) => row.product_id));
		const deletable = ids.filter((id) => !archived.has(id));

		if (archived.size > 0) {
			const archivedPlaceholders = Array.from(archived).map(() => "?").join(", ");
			await env.DB.prepare(
				`UPDATE products SET is_active = 0, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id IN (${archivedPlaceholders})`,
			)
				.bind(...archived)
				.run();
		}

		if (deletable.length > 0) {
			const deletablePlaceholders = deletable.map(() => "?").join(", ");
			const images = await env.DB.prepare(
				`SELECT image_url FROM products WHERE id IN (${deletablePlaceholders}) AND image_url IS NOT NULL`,
			)
				.bind(...deletable)
				.all<{ image_url: string }>();
			const gallery = await env.DB.prepare(
				`SELECT image_url FROM product_images WHERE product_id IN (${deletablePlaceholders})`,
			)
				.bind(...deletable)
				.all<{ image_url: string }>();

			await env.DB.batch([
				env.DB.prepare(
					`DELETE FROM product_images WHERE product_id IN (${deletablePlaceholders})`,
				).bind(...deletable),
				env.DB.prepare(`DELETE FROM products WHERE id IN (${deletablePlaceholders})`).bind(
					...deletable,
				),
			]);

			await deleteStoredImages(env.MEDIA, env.MEDIA_PUBLIC_URL, [
				...images.results.map((row) => row.image_url),
				...gallery.results.map((row) => row.image_url),
			]);
		}

		return redirectTo(
			`/admin?success=bulk_delete&count=${deletable.length}&archived=${archived.size}`,
		);
	}

	return redirectTo("/admin");
};
