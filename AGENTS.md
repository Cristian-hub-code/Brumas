## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Git

Never run `git commit` (or any command that creates a commit) in this repo. The user commits their own work manually.

## Project structure

```
src/
  components/      Reusable Astro UI components (e.g. SiteHeader.astro)
  layouts/          Shared page shells (e.g. BaseLayout.astro: <html>/<head>/<body>)
  lib/              Framework-agnostic logic, reused by pages/API routes
    http.ts          Shared HTTP response helpers
    checkout/        Checkout domain: types.ts (shapes), validate.ts (input parsing/validation)
    admin/           Admin auth: session.ts (signed-cookie sessions), credentials.ts (login check)
    products/        Product domain: types.ts, validate.ts (admin product form parsing)
  pages/            Routes (file-based routing)
    api/              API endpoints (e.g. orders.ts, admin/*)
    admin/            Admin panel pages (login, product list/create/edit)
  styles/           Global/shared CSS
  middleware.ts     Protects /admin and /api/admin routes (session cookie check)
  env.d.ts          Ambient Env types for secrets not covered by `wrangler types` (ADMIN_*)
migrations/        D1 SQL migrations (schema + triggers), applied in numeric order
public/            Static assets served as-is
```

Keep `src/pages/api/*.ts` handlers thin: request parsing/auth/response shaping only. Put reusable
validation, types, and business logic in `src/lib/`, grouped by domain (one folder per domain, e.g.
`lib/checkout/`).

## Notes on inventory/order logic

Stock is decremented and validated atomically in SQL via triggers in
`migrations/0003_reservation_inventory.sql` (`reservation_stock_guard` raises `INSUFFICIENT_STOCK`
before an over-committing reservation is inserted; `reservation_decrements_stock` /
`reservation_releases_stock` keep `products.stock_quantity` in sync). `src/pages/api/orders.ts`
relies on this: it computes a tentative `reservedQuantity` from a prior `SELECT`, and if concurrent
orders have since exhausted stock, the `env.DB.batch(...)` call fails and the whole batch rolls back;
the handler catches `INSUFFICIENT_STOCK` and returns `409 inventory_changed_retry`. Don't remove the
DB triggers or treat the JS-side stock check as authoritative — the triggers are the source of truth.

The request-size guard in `orders.ts` now also rejects based on the `Content-Length` header before
reading the full body, in addition to the existing post-read byte check (defense in depth against
large payloads being buffered needlessly).

## Admin panel (product management)

A password-protected admin panel lives at `/admin` for the site owner to add/edit products
and upload photos, with no JS on the client — every action is a plain HTML `<form>` POST.

- **Routes**: `/admin/login`, `/admin` (product list), `/admin/products/new`,
  `/admin/products/[id]/edit`. API: `/api/admin/login`, `/api/admin/logout`,
  `/api/admin/products` (create), `/api/admin/products/[id]` (update, or
  `_action=deactivate|activate`).
- **Auth**: single shared username/password checked against the `ADMIN_USERNAME` /
  `ADMIN_PASSWORD` secrets. On success, an HMAC-SHA256-signed, `HttpOnly; Secure;
  SameSite=Strict` cookie is set (`ADMIN_SESSION_SECRET`), valid 12h. No KV/DB session
  table — `src/middleware.ts` verifies the cookie on every `/admin*` and `/api/admin*`
  request (except the login routes) and redirects to `/admin/login` (pages) or returns
  `401` (API) when missing/invalid.
- **Photos**: uploaded via `multipart/form-data` straight to the create/update endpoint,
  stored in the R2 bucket bound as `MEDIA` (`bruma-media`), object key
  `products/<uuid>.<ext>`. The public URL is built from the `MEDIA_PUBLIC_URL` var in
  `wrangler.jsonc` — replace its placeholder value with the bucket's real public URL
  (custom domain or `*.r2.dev`) before deploying.
- **Deleting a product actually deactivates it** (`is_active = 0`) — never hard-deleted,
  because `order_items.product_id` has no `ON DELETE` and historical orders must keep
  referencing it. `src/pages/api/orders.ts` already only queries `is_active = 1`.

### Required secrets/config before this works

Not needed for local dev (see `.dev.vars`, gitignored), but required once deployed:

```
wrangler r2 bucket create bruma-media
wrangler secret put ADMIN_USERNAME
wrangler secret put ADMIN_PASSWORD
wrangler secret put ADMIN_SESSION_SECRET
```

Then set the real `MEDIA_PUBLIC_URL` in `wrangler.jsonc` and run `npm run generate-types`
again if any binding changes.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
