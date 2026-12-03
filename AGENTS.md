# Brumas — guía para agentes

La marca es **BRUMAS**, "Café de especialidad" (Instagram `cafe_brumas.villafer`). En todo
texto visible se escribe "Brumas"/"BRUMAS". Los nombres internos se quedan como están
(`bruma-db`, `bruma-media`, la key del tema `bruma`, `bruma-cart-v1`).

## Idioma

Todo va en español: respuestas al usuario, textos de la interfaz, mensajes de error y esta
documentación. Los nombres en el código (variables, rutas, tablas) se quedan como están.

## Desarrollo

Inicia el servidor de desarrollo en segundo plano:

```sh
astro dev --background
```

Contrólalo con `astro dev stop`, `astro dev status` y `astro dev logs`.

Primera vez en local (clon nuevo o carpeta `.wrangler` vacía):

```sh
npm install
npm run db:migrate:local   # aplica migrations/ a la D1 local
```

Crea también un `.dev.vars` (ignorado por git) con `ADMIN_USERNAME`, `ADMIN_PASSWORD`,
y `ADMIN_SESSION_SECRET`. Sin ese archivo no se puede iniciar
sesión en el panel admin en local. Ver "Secretos y configuración" más abajo.

## Git

Nunca ejecutes `git commit` (ni nada que cree un commit) en este repo. El usuario hace sus
commits a mano.

## Estructura del proyecto

```text
src/
  components/       Componentes Astro reutilizables
    SiteHeader.astro   Encabezado del sitio (textos y menú vienen de la base)
    HomeSection.astro  Dibuja una sección de la página de inicio según su tipo
    admin/SectionFields.astro  Campos del formulario de secciones en /admin/home
    admin/ProductFields.astro  Campos del formulario de productos (crear y editar)
    admin/AdminEnhance.astro   Mejoras con JS del panel (contadores, vista previa de fotos)
    FormRestore.astro  Conserva lo escrito en un formulario cuando vuelve con ?error
    shop/ShopSection.astro  Tienda (#tienda) de la página de inicio: tarjetas de producto
    shop/Cart.astro    Carrito (<dialog>) y formulario de pedido contra /api/orders
  layouts/          Plantillas de página
    BaseLayout.astro     <html>/<head>/<body> de todo el sitio
    AdminLayout.astro    Barra lateral y estilos (admin.css) de todo el panel /admin
  lib/              Lógica reutilizable por páginas y API, agrupada por dominio
    http.ts            Ayudas HTTP (jsonResponse, redirectTo, readLimitedFormData)
    checkout/          Pedidos: types.ts, validate.ts
    admin/             Acceso admin: session.ts (cookie firmada), credentials.ts
    products/          Productos: types.ts, validate.ts, messages.ts (errores del formulario)
    home/              Página de inicio editable: types, validate, queries, video, messages,
                       theme (colores y fuentes), contact (redes del pie)
    media/images.ts    Fotos en R2: validación (tipo y firma), guardar y borrar
    shop/queries.ts    Productos activos para la tienda, formato de precio y estado de stock
  pages/            Rutas (enrutamiento por archivos)
    api/               Endpoints (orders.ts, admin/*)
    admin/             Panel admin (login, productos, home/ = página de inicio)
    media/             Entrega las fotos (products/ y home/) desde el bucket R2 MEDIA
  styles/           CSS global del sitio (global.css) y del panel admin (admin.css)
  middleware.ts     Protege /admin* y /api/admin* (cookie de sesión admin)
  env.d.ts          Tipos de los secretos que `wrangler types` no genera (ADMIN_*)
migrations/         Migraciones SQL de D1 (esquema y triggers), en orden numérico
public/             Archivos estáticos tal cual
  images/
    proceso-cultivo/  Fotos del cultivo (contenido del sitio, se agregan a mano)
    marca/            Logo (brumas-logo.jpg: imagen al compartir, og:image en BaseLayout)
                      y recortes de su ilustración de montañas (portada)
```

Las fotos de productos (subidas desde el panel admin) van al bucket R2 `MEDIA`, nunca a
`public/`. La única excepción es `public/images/proceso-cultivo/`: fotos fijas del proceso de
cultivo para el contenido del sitio, que se copian directo a la carpeta (ver el README que hay
adentro) porque no pertenecen a ningún producto. Las usan las secciones de la historia "del
grano a la taza" que siembra `migrations/0007_home_origin_story.sql` (ver "Página de inicio
editable").

`fotos-para-panel/productos/` (fuera de `public/` y en `.gitignore`: no se publica ni va al
repo) guarda fotos de bolsas y kits
que llegaron junto con las del cultivo. Son para subirlas desde `/admin` a cada producto; el
sitio no las usa directamente.

Mantén delgados los handlers de `src/pages/api/*.ts`: solo leer la petición, revisar acceso y
armar la respuesta. La validación, los tipos y la lógica de negocio van en `src/lib/`, una
carpeta por dominio (por ejemplo `lib/checkout/`).

## Inventario y pedidos

El stock se descuenta y se valida de forma atómica en SQL con los triggers de
`migrations/0003_reservation_inventory.sql`: `reservation_stock_guard` lanza
`INSUFFICIENT_STOCK` antes de insertar una reserva que supere el stock, y
`reservation_decrements_stock` / `reservation_releases_stock` mantienen al día
`products.stock_quantity`.

`src/pages/api/orders.ts` depende de esto: calcula un `reservedQuantity` tentativo con un
`SELECT` previo y, si otros pedidos agotaron el stock mientras tanto, el `env.DB.batch(...)`
falla y se revierte completo. El handler atrapa `INSUFFICIENT_STOCK` y responde
`409 inventory_changed_retry`. No quites los triggers ni tomes el cálculo en JS como la
verdad: los triggers mandan.

`orders.ts` rechaza peticiones grandes primero por el encabezado `Content-Length` y luego
midiendo el cuerpo ya leído (doble control).

## Panel admin (productos)

Panel con usuario y contraseña en `/admin` para que la persona encargada agregue y edite
productos y suba fotos. Cada acción es un `<form>` HTML normal con POST; funciona sin
JavaScript (los scripts `FormRestore` y `AdminEnhance` solo mejoran la experiencia).

- **Rutas**: `/admin/login`, `/admin` (lista), `/admin/products/new`,
  `/admin/products/[id]/edit`. API: `/api/admin/login`, `/api/admin/logout`,
  `/api/admin/products` (crear), `/api/admin/products/[id]` (editar, o
  `_action=deactivate|activate`).
- **Acceso**: un solo usuario y contraseña, comparados con los secretos `ADMIN_USERNAME` /
  `ADMIN_PASSWORD`. Al entrar se crea una cookie firmada con HMAC-SHA256
  (`ADMIN_SESSION_SECRET`), `HttpOnly; Secure; SameSite=Strict`, válida 12 horas. No hay
  tabla de sesiones: `src/middleware.ts` revisa la cookie en cada petición a `/admin*` y
  `/api/admin*` (menos las de login) y redirige a `/admin/login` (páginas) o responde `401`
  (API) si falta o no es válida.
- **Fotos**: se suben con `multipart/form-data` al mismo endpoint de crear o editar y se
  guardan en el bucket R2 `MEDIA` (`bruma-media`) con la llave `products/<uuid>.<ext>`.
  `products.image_url` es `MEDIA_PUBLIC_URL` (`/media` en `wrangler.jsonc`) más la llave, y
  `src/pages/media/[...key].ts` entrega el archivo desde R2. Así las fotos se ven también en
  local y el bucket nunca tiene que ser público. Esa ruta solo entrega llaves con la forma
  `(products|home)/<uuid>.(png|jpg|webp)`.
- **Validación de fotos**: `lib/products/validate.ts` revisa el tipo MIME declarado *y* los
  primeros bytes del archivo (firma PNG/JPEG/WEBP). Un archivo que no es imagen se rechaza
  aunque diga serlo. No quites la revisión de firma.
- Al reemplazar la foto de un producto se borra la anterior de R2
  (`src/pages/api/admin/products/[id].ts`) para no acumular fotos viejas.
- **Eliminar un producto en realidad lo desactiva** (`is_active = 0`). Nunca se borra,
  porque `order_items.product_id` no tiene `ON DELETE` y los pedidos viejos deben seguir
  apuntando a él. `orders.ts` ya solo consulta `is_active = 1`.
- Igual que `orders.ts`, los endpoints de productos rechazan peticiones grandes por
  `Content-Length` antes de leer el cuerpo.
- **Diseño**: las páginas de productos y el login usan el mismo diseño que /admin/home
  (`AdminLayout` + `admin.css`). Los campos están en `components/admin/ProductFields.astro`, con
  los mismos límites que `lib/products/validate.ts`. Si cambias uno, cambia el otro. `/admin`
  filtra con `?ver=activos|pocas|inactivos` (pocas = 5 unidades o menos), y la búsqueda solo
  funciona con JS. Los mensajes de éxito (`?success=product_*`) están en
  `lib/products/messages.ts`.

## Página de inicio editable (/admin/home)

Todo lo que se ve en `/` sale de D1 (`migrations/0005_home_content.sql`), así que
`src/pages/index.astro` se renderiza en cada petición (`prerender = false`). No vuelvas a
escribir textos fijos ahí: agrega una columna y su campo en el panel.

- **`site_settings`** (una sola fila, `id = 1`): textos de la portada, encabezado, pie y SEO,
  y la foto opcional de la portada (si no hay, se dibuja el grano de café). Las columnas que
  edita el formulario están en `SETTINGS_TEXT_FIELDS` (`lib/home/types.ts`), que también es la
  lista blanca para armar el `UPDATE`.
- **`home_sections`**: secciones bajo la portada, ordenadas por `position`. Tipos: `text`,
  `image_text`, `gallery`, `story`, `video`. El tipo no cambia después de crearla. Qué
  campos usa cada tipo y cuáles son obligatorios está en `lib/home/validate.ts` y
  `components/admin/SectionFields.astro`; mantén los dos iguales.
- **`home_gallery_images`**: fotos de las secciones `gallery`, con pie de foto y orden propio.
  Se suben hasta 4 a la vez (`MAX_GALLERY_UPLOAD`), porque el cuerpo se lee completo en memoria.
- **Videos**: solo enlaces de YouTube o Vimeo, nunca archivos. `lib/home/video.ts` extrae el id
  y la página usa `youtube-nocookie.com` o `player.vimeo.com` en un `<iframe>`.
- **Menú y anclas**: una sección con `nav_label` aparece en el menú del encabezado. El ancla es
  `#seccion-<primeros 8 caracteres del id>`. El botón de la portada y el del encabezado llevan
  a la primera sección visible.
- **Fotos**: van a R2 con la llave `home/<uuid>.<ext>`, con la misma revisión de firma que las
  de productos (`lib/media/images.ts`). Al reemplazar o quitar una foto, o al eliminar una
  sección o una foto de galería, se borra también el archivo de R2.
- **Historia del origen** (`migrations/0007_home_origin_story.sql`): siembra las secciones 2 a 6
  (origen `story`, cultivo, cosecha y secado `image_text`, y una `gallery` de 6 fotos) y pone
  una foto en la portada si no tenía. Sus `image_url` apuntan a `/images/proceso-cultivo/...`
  en `public/`, no a R2: al reemplazarlas o quitarlas desde el panel el archivo estático no se
  borra (`deleteStoredImages` ignora las URLs fuera de `/media`), y al duplicar se comparte la
  misma URL. Los textos son de ejemplo y no están confirmados con la finca (salvo las
  variedades Castillo y Cenicafé 1, que salen de las bolsas); se corrigen desde el panel.
- **Marca** (`migrations/0009_brand_brumas.sql`): cambia "Bruma" por "Brumas" en los textos
  de la base. Primero vuelve "Brumas" a "Bruma" y después todo a "Brumas", así no queda
  "Brumass". También pone `brand_descriptor` en "CAFÉ DE ESPECIALIDAD", el Instagram (si
  estaba vacío) y, en el círculo de la portada, la ilustración del logo
  (`/images/marca/brumas-montanas-cuadrado.jpg`) en vez de la foto del cafeto que había
  puesto la 0007.
- **Estilos de la historia** (`global.css`): la galería es un mosaico de 3 columnas en el que
  cada grupo de 6 fotos abre con una grande (2×2); en móvil son 2 columnas. Las fotos aparecen
  al hacer scroll solo con `animation-timeline: view()` y sin `prefers-reduced-motion`. Usa
  solo `var(--color-*)` y `color-mix`, para que funcione con todos los temas.
- Eliminar una sección sí la borra de verdad (pide marcar una casilla). Para dejar de mostrarla
  sin perderla está "Ocultar".
- **Duplicar** (`_action=duplicate`): la copia queda oculta al final, sin `nav_label`. Sus fotos
  se copian a llaves nuevas de R2 (`copyStoredImage`), así borrar una copia no rompe la otra.
- **Apariencia** (`/admin/home/apariencia`, `migrations/0006_site_theme_contact.sql`): colores
  de fondo, acento y texto, y fuente de títulos y de texto. También hay combinaciones listas
  (`THEME_PRESETS`). `lib/home/theme.ts` solo acepta colores `^#[0-9a-f]{6}$` y fuentes de la
  lista cerrada `FONT_OPTIONS` (solo fuentes del sistema, sin cargar archivos externos).
  `themeStyle()` vuelve a validar y arma las variables CSS que `BaseLayout` pone en
  `<html style>`. Nunca metas en CSS texto que no haya pasado por ahí. Para que un tema claro
  funcione, `global.css` no debe tener colores fijos: usa `var(--color-*)` o `color-mix`.
- **Contacto y redes** (`/admin/home/contacto`): enlaces del pie de página. Instagram,
  Facebook y TikTok solo aceptan `https` con el dominio de esa red. WhatsApp acepta solo
  dígitos (va a `wa.me`). El correo usa una regex estricta, para que no se cuelen parámetros
  en `mailto:`. Ver `lib/home/contact.ts`.
- **Diseño del panel**: `AdminLayout` (barra lateral) más `admin.css`, que tiene su propia
  paleta `--cms-*`, así cambiar la apariencia del sitio no cambia el panel. Al final de
  `admin.css` está la capa visual (relieve, detalles dorados y la ilustración
  `/images/marca/brumas-montanas-cuadrado.jpg` en la barra lateral, el fondo y el login, que
  es una pantalla dividida). En pantallas de 1180px o más, los campos cortos de cada
  `<fieldset>` van de a dos por fila. Los textarea, las fotos, los enlaces y las casillas
  ocupan el ancho completo. `/admin/home`
  muestra el sitio en un `<iframe name="cms-live">`, y los botones "Ver" lo llevan a cada
  sección. `components/admin/AdminEnhance.astro` solo mejora la experiencia: contadores de
  caracteres, vista previa de la foto antes de subirla, aviso de cambios sin guardar y botón
  "Guardando…". Todo debe seguir funcionando sin JS.

## Tienda del cliente (#tienda)

La página de inicio termina con la tienda: `components/shop/ShopSection.astro` muestra los
productos con `is_active = 1` (`lib/shop/queries.ts`), después de las secciones de
`home_sections`. Su encabezado y su enlace del menú salen de `site_settings.shop_*`
(`migrations/0008_shop_texts.sql`), editables en `/admin/home/hero` en el grupo "Tienda". Si
`shop_nav_label` está vacío, la tienda no sale en el menú.

- **Tarjetas**: precio con `$<n>.toLocaleString("es-CO")`, igual que en `/admin`. Con stock de
  5 o menos dice "Últimas N unidades". Con stock 0 sale "Agotado" y no tiene botón para
  agregar. Con un solo producto la tarjeta se muestra destacada, a lo ancho (`:only-child`).
  Sin foto se dibuja el sello "B". Las fotos se ven en vertical 2:3 (como las de las bolsas)
  con `object-fit: cover`. La tienda va en una franja de `--color-carbon-raised` a todo el
  ancho, con la línea "N productos disponibles" encima de las tarjetas, para que se distinga
  de la historia.
- **Sin JS**: las tarjetas se ven igual. El botón "Agregar al pedido" y el del carrito del
  encabezado llevan `hidden` y el script los muestra. Sin JS, si hay `contact_whatsapp`, cada
  tarjeta ofrece "Pedir por WhatsApp", y el script quita ese enlace cuando arranca.
- **Carrito** (`components/shop/Cart.astro`): un `<dialog>` lateral con 3 pasos: productos,
  datos de entrega y pedido recibido. En `localStorage` (`bruma-cart-v1`) solo se guardan
  `{ id, qty }`. Nombre, precio y stock salen del JSON `#shop-products` que la página arma
  con datos de la base; en ese JSON `<` va escapado. Las cantidades se limitan al stock y a
  `MAX_QUANTITY_PER_ITEM`/`MAX_ITEMS` de `lib/checkout/validate.ts`: si cambias esos límites,
  cambia también `MAX_QTY`/`MAX_LINES` del script.
- **Pedido**: `POST /api/orders` en JSON, con el contrato de `orders.ts` (`language: "es"`,
  `privacyConsent: true`). Los códigos de error se traducen en `ERROR_MESSAGES` del script. Si
  agregas un código en `orders.ts`, agrégalo ahí también. Con `inventory_changed_retry` o
  `product_unavailable`, el script vuelve a pedir `/` para actualizar stock y precios, sin
  perder lo escrito. Si llega un 201 con `backorderQuantity > 0` (stock agotado entre la carga
  y el envío), se avisa. Al terminar se muestra `#<8 primeros caracteres del id>` y, si hay
  `contact_whatsapp`, un enlace a `wa.me` con el resumen del pedido.
- **Encabezado**: es fijo (`position: sticky`, fondo a todo el ancho con
  `box-shadow` + `clip-path`). `html` tiene `scroll-padding-top` para que las anclas no
  queden tapadas. En móvil, si hay tienda, el botón "Tu pedido" reemplaza al enlace del
  encabezado.
- **Tipos**: en los `<script>` del cliente usa `appendChild`/`replaceChildren`, no `append`,
  porque `worker-configuration.d.ts` redefine `Element.append` (HTMLRewriter) y `astro check`
  falla.

## Errores en formularios

Los endpoints de admin nunca responden JSON a un formulario del navegador.
Redirigen (303) a la página del formulario con `?error=<código>` (o `?success=<código>`) y
la página convierte el código en un mensaje en español (`lib/products/messages.ts` para productos, `lib/home/messages.ts` para la
página de inicio). Si agregas un
código, agrégalo en los dos lados.

Para que la persona no pierda lo que escribió, `components/FormRestore.astro` (incluido en
`BaseLayout`) guarda en `sessionStorage` los campos de todo `<form data-restore>` al
enviarlo y los devuelve solo si la página vuelve con `?error`. Nunca guarda contraseñas,
archivos ni campos ocultos. Una foto elegida sí hay que volver a elegirla (el navegador no
permite rellenar un campo de archivo). Pon `data-restore` en los formularios nuevos.

## Clientes sin cuenta

Los clientes no tienen login ni cuenta: compran como invitados y `orders.ts` guarda sus
datos en el pedido. El único acceso con usuario y contraseña es el panel admin.

Las tablas `customers` y `customer_addresses` y la columna `orders.customer_id` (de
`migrations/0004_customers.sql`) siguen en la base pero ya no se usan.

## Secretos y configuración

En local, pon `ADMIN_USERNAME`, `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` en
`.dev.vars` (no se sube a git). Sirve cualquier valor de
prueba; Wrangler simula R2 y D1 en local.

Para producción, crea el bucket, define los secretos reales y aplica las migraciones en la
D1 remota (antes hay que reemplazar el `database_id` de ejemplo en `wrangler.jsonc` por el
de la base real):

```sh
wrangler r2 bucket create bruma-media
wrangler secret put ADMIN_USERNAME
wrangler secret put ADMIN_PASSWORD
wrangler secret put ADMIN_SESSION_SECRET
npm run db:migrate:remote
```

Vuelve a correr `npm run generate-types` si cambia algún binding o variable de
`wrangler.jsonc`.

## Documentación

Documentación completa de Astro: <https://docs.astro.build>

Consulta estas guías antes de trabajar en temas relacionados:

- [Páginas, rutas dinámicas y middleware](https://docs.astro.build/en/guides/routing/)
- [Componentes Astro](https://docs.astro.build/en/basics/astro-components/)
- [Componentes de React, Vue, Svelte u otros frameworks](https://docs.astro.build/en/guides/framework-components/)
- [Contenido y colecciones](https://docs.astro.build/en/guides/content-collections/)
- [Estilos y Tailwind](https://docs.astro.build/en/guides/styling/)
- [Varios idiomas](https://docs.astro.build/en/guides/internationalization/)
