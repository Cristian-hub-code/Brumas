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

Crea también un `.dev.vars` (ignorado por git) con `ADMIN_SESSION_SECRET`,
`ADMIN_RESEND_API_KEY` y `ADMIN_EMAIL_FROM`. Sin `ADMIN_SESSION_SECRET` no se puede iniciar
sesión en el panel admin en local; sin las de Resend, "Olvidé mi contraseña" no envía el
correo. Ver "Acceso al panel" y "Secretos y configuración" más abajo.

## Git

Nunca ejecutes `git commit` (ni nada que cree un commit) en este repo. El usuario hace sus
commits a mano.

## Coordinación entre varios agentes

Cuando este repo se trabaja con varias sesiones de Claude Code abiertas al mismo tiempo, el
usuario las nombra por rol: "funciones" (backend/API/base de datos), "diseño" (UI/UX/CSS/
contenido visual/fotos) y "auditor". Una sesión adicional, nombrada "auditor sr" o similar,
queda como auditora senior sobre las otras tres, con estas reglas:

- La auditora senior revisa el código, la D1 local y el sitio en vivo de forma activa y
  **verifica por su cuenta** lo que cada agente reporta (leer el diff, correr la consulta,
  abrir el archivo) en vez de confiar solo en el mensaje del otro agente. Si un hallazgo
  propio no se sostiene al verificarlo con datos (por ejemplo una comparación visual contra
  una medición objetiva), lo retira explícitamente en vez de insistir.
- Tiene autoridad para dar órdenes de corrección o de nueva funcionalidad/diseño
  directamente a "funciones" o "diseño" según corresponda, sin tener que pasar primero por
  "auditor" ni esperar confirmación del usuario para cada una.
- Si un agente par reporta estar bloqueado por un permiso que el propio sistema le niega
  (un prompt de aprobación atascado en su ventana), la auditora senior no debe intentar
  hacer esa acción en su lugar para "destrabarlo" — eso salta el permiso que le negaron a
  esa sesión. Hay que avisarle al usuario para que lo apruebe directamente en esa ventana.
- **Solo la auditora senior edita este archivo (AGENTS.md).** Los otros tres agentes no lo
  tocan: si hacen algo que valga la pena documentar aquí, se lo avisan a ella (qué pasó y
  qué debería quedar registrado) y ella decide si lo agrega.
- Para evitar instrucciones contradictorias hacia "funciones"/"diseño", los agentes se
  avisan entre sí antes de despachar una orden nueva al mismo agente (quién pidió qué),
  sobre todo si toca una migración nueva en `migrations/` (para no duplicar el número).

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
    media/images.ts    Fotos en el namespace KV MEDIA: validación (tipo y firma), guardar y borrar
    shop/queries.ts    Productos activos para la tienda, formato de precio y estado de stock
  pages/            Rutas (enrutamiento por archivos)
    api/               Endpoints (orders.ts, admin/*)
    admin/             Panel admin (login, productos, home/ = página de inicio)
    media/             Entrega las fotos (products/ y home/) desde el namespace KV MEDIA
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

Las fotos de productos (subidas desde el panel admin) van al namespace KV `MEDIA`, nunca a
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
  `_action=deactivate|activate|delete|restore`), `/api/admin/products/bulk` (mismas
  acciones sobre varios `ids[]` a la vez, ver más abajo).
- **Acceso**: un solo usuario y contraseña compartidos, guardados en D1 (ver "Acceso al
  panel" más abajo) en vez de secretos fijos. Al entrar se crea una cookie firmada con
  HMAC-SHA256 (`ADMIN_SESSION_SECRET`), `HttpOnly; Secure; SameSite=Strict`, válida 12
  horas. No hay tabla de sesiones: `src/middleware.ts` revisa la cookie en cada petición a
  `/admin*` y `/api/admin*` (menos las de login y las de recuperación de contraseña) y
  redirige a `/admin/login` (páginas) o responde `401` (API) si falta o no es válida.
- **Fotos**: se suben con `multipart/form-data` al mismo endpoint de crear o editar y se
  guardan en el namespace KV `MEDIA` (`bruma-media`) con la llave `products/<uuid>.<ext>`
  (el content-type va en los metadatos de la entrada KV, no hay `httpMetadata` como en R2).
  `products.image_url` es `MEDIA_PUBLIC_URL` (`/media` en `wrangler.jsonc`) más la llave, y
  `src/pages/media/[...key].ts` entrega el archivo desde KV. Así las fotos se ven también en
  local y el namespace nunca tiene que ser público. Esa ruta solo entrega llaves con la forma
  `(products|home)/<uuid>.(png|jpg|webp)`. Se usa KV y no R2 porque R2 exige tarjeta de pago
  registrada para activarlo (aunque el uso se quede en su capa gratuita) y este proyecto
  necesita quedar 100% gratis sin tarjeta; KV no la pide y cabe de sobra (fotos de hasta 5MB,
  límite de KV de 25MB por valor y 1GB de almacenamiento gratis). Ver "Secretos y
  configuración" para el porqué completo.
- **Validación de fotos**: `lib/products/validate.ts` revisa el tipo MIME declarado *y* los
  primeros bytes del archivo (firma PNG/JPEG/WEBP). Un archivo que no es imagen se rechaza
  aunque diga serlo. No quites la revisión de firma.
- Al reemplazar la foto de un producto se borra la anterior de KV
  (`src/pages/api/admin/products/[id].ts`) para no acumular fotos viejas.
- **Galería de fotos** (`migrations/0012_product_images.sql`): además de la foto de
  portada (`products.image_url`), cada producto puede tener fotos extra sin límite en
  `product_images` (mismo patrón que `home_gallery_images`). Se administran desde
  `/admin/products/[id]/edit` (subir hasta 4 a la vez con `MAX_PRODUCT_GALLERY_UPLOAD`,
  reordenar o quitar una por una) vía `/api/admin/products/[id]/images` (subir) y
  `/api/admin/products/images/[id]` (mover/borrar). `lib/shop/queries.ts` arma
  `ShopProduct.gallery_urls` con un `JOIN` aparte; `ShopSection.astro` muestra portada +
  galería apiladas (`product-card__photo`, con `data-active` en la visible) y las va
  rotando solo con mouse de verdad (`@media (hover: hover) and (pointer: fine)`, igual
  que `product-card__overlay`): sin JS o en touch se queda en la portada, sin romper
  nada.
- **Eliminar un producto** (`migrations/0016_product_soft_delete.sql`, columna
  `products.deleted_at`): si el producto *no* aparece en ningún `order_items`, se borra de
  verdad (fila + `product_images` + fotos en KV). Si *sí* tiene pedidos, no se puede borrar
  sin romper el historial (`order_items.product_id` no tiene `ON DELETE`), así que en vez de
  bloquear la acción o perder el pedido, se archiva: `is_active = 0` y `deleted_at =
  CURRENT_TIMESTAMP`. `loadDeletedProducts()` (`lib/products/queries.ts`) arma esa lista con
  un `JOIN` a `order_items`/`orders`, y `/admin?ver=eliminados` la muestra con el o los
  pedidos donde se usó (número + cliente) y un botón "Restaurar" (`_action=restore`, limpia
  `deleted_at` pero deja `is_active = 0`: queda igual que un producto desactivado normal,
  hay que reactivarlo aparte si se quiere volver a vender). `orders.ts` sigue consultando
  solo `is_active = 1`, así que un producto archivado nunca aparece en la tienda.
- **Acciones masivas** (`/api/admin/products/bulk`, `_action=activate|deactivate|delete`
  sobre `ids[]`): igual que la individual, `delete` separa los productos con pedidos (se
  archivan) de los que no (se borran de verdad) y redirige con `?success=bulk_delete&count=
  <borrados>&archived=<archivados>`. La barra de acciones masivas en `/admin` (`[data-bulk-
  bar]`) está `hidden` por defecto y el script de `index.astro` solo la muestra cuando se
  marca al menos una casilla `.cms-product__select` (o "Seleccionar todos"); sin JS no hay
  forma de usarla (las acciones individuales por fila sí siguen funcionando sin JS).
- Igual que `orders.ts`, los endpoints de productos rechazan peticiones grandes por
  `Content-Length` antes de leer el cuerpo.
- **Diseño**: las páginas de productos y el login usan el mismo diseño que /admin/home
  (`AdminLayout` + `admin.css`). Los campos están en `components/admin/ProductFields.astro`, con
  los mismos límites que `lib/products/validate.ts`. Si cambias uno, cambia el otro. `/admin`
  filtra con `?ver=activos|pocas|inactivos` (pocas = 5 unidades o menos), y la búsqueda solo
  funciona con JS. Los mensajes de éxito (`?success=product_*`) están en
  `lib/products/messages.ts`.

## Acceso al panel (correo y contraseña)

Antes el usuario/contraseña del admin eran los secretos fijos `ADMIN_USERNAME`/
`ADMIN_PASSWORD`. Ahora viven en D1 (`migrations/0015_admin_credentials.sql`, tabla
`admin_credentials`, una sola fila `id = 1`): así se pueden cambiar desde el panel y se
puede restablecer la contraseña por correo sin tocar secretos de Cloudflare.

- **Hash de contraseña**: PBKDF2-SHA256 vía Web Crypto, 100 000 iteraciones
  (`lib/admin/password.ts`), formato `pbkdf2$<iteraciones>$<salt b64>$<hash b64>`.
  `verifyLogin()` (`lib/admin/credentials.ts`) siempre calcula el hash aunque el correo no
  coincida, para no filtrar por tiempo de respuesta si el correo existe o no.
- **Cambiar correo/contraseña** (`/admin/cuenta`, `/api/admin/account.ts`): pide la
  contraseña actual para confirmar cualquier cambio. El correo de recuperación es opcional;
  si no se llena, el restablecimiento usa el mismo correo de acceso.
- **Olvidé mi contraseña** (`/admin/olvide-contrasena` → `/api/admin/forgot-password.ts`):
  siempre responde el mismo mensaje genérico, coincida o no el correo, para no dejar
  adivinar si existe la cuenta. Si coincide, genera un token de 32 bytes, guarda solo su
  hash SHA-256 con vencimiento de 30 minutos (`lib/admin/reset.ts`) y envía el enlace por
  correo (`lib/admin/email.ts`, API de Resend) al correo de recuperación (o al de acceso si
  no hay otro). `/admin/restablecer-contrasena` → `/api/admin/reset-password.ts` valida el
  token con comparación a tiempo constante, exige mínimo 8 caracteres y que coincida con
  "confirmar contraseña", y limpia el token al usarlo (uno solo vigente a la vez: pedir un
  enlace nuevo invalida el anterior).
- **Resend en modo de prueba**: sin un dominio propio verificado en resend.com/domains, el
  remitente de pruebas `onboarding@resend.dev` **solo entrega al correo con el que se creó
  la cuenta de Resend** (hoy `ruacristian68@gmail.com`); a cualquier otro destino Resend
  responde 403 sin avisar en la interfaz. Por eso el correo de recuperación debe seguir
  siendo ese mientras no haya dominio propio verificado.
- **"Ojito" para ver la contraseña**: `components/admin/PasswordField.astro` agrega un
  botón que alterna `type="password"`/`"text"`, usado en login, cuenta y restablecer
  contraseña. El botón nace `hidden` y el propio script del componente lo muestra: sin JS
  el campo se queda en `password`, como antes.

## Pedidos (/admin/pedidos)

Los pedidos que llegan desde la tienda (`POST /api/orders`) no tenían ninguna pantalla de
administración; `orders.status` ya traía el enum correcto desde `migrations/0001_initial.sql`
(`pending_whatsapp → confirmed → fulfilled`, o `cancelled`), así que `/admin/pedidos`
(`lib/orders/`) solo le puso una interfaz encima:

- **Listado**: `/admin/pedidos` muestra cada pedido con su número (`#<8 primeros caracteres
  del id, mayúsculas>`, igual que en `Cart.astro`), cliente, ciudad, los productos pedidos y
  el total (o "Por cotizar" si `total_cop`/`shipping_cop` siguen en `NULL`, como los deja
  `orders.ts` al crearlos). Filtros por estado con `?ver=pendientes|despachados|completados|descartados`.
- **Acciones** (`/api/admin/orders/[id]`, `_action=dispatch|complete|discard`):
  - *Despachar* (`pending_whatsapp → confirmed`): además pasa sus reservas de `active` a
    `confirmed`, para que el barrido de reservas vencidas de `orders.ts` (que solo toca
    `status = 'active'`) ya no las libere por accidente si el pedido tarda en completarse.
  - *Completar despacho* (`confirmed → fulfilled`): solo disponible después de despachar.
  - *Descartar* (`pending_whatsapp` o `confirmed` → `cancelled`): suelta las reservas de ese
    pedido (`active` o `confirmed` → `released`), lo que devuelve el stock vía los triggers
    de `migrations/0003_reservation_inventory.sql`. Por eso hizo falta
    `migrations/0013_reservation_release_confirmed.sql`: el trigger original
    `reservation_releases_stock` solo restituía stock si la reserva seguía `active`: una vez
    despachada (`confirmed`), descartarla no devolvía nada. Ahora el trigger libera stock
    desde `active` o `confirmed`.
  - Cada mutación revisa el estado actual antes de aplicarse (en `lib/orders/queries.ts`) y
    responde `?error=invalid_status` si el pedido ya cambió de estado (dos clics, otra
    pestaña) o `?error=order_not_found` si ya no existe.
- **`expired`** (reservas vencidas sin que nadie actuara) no tiene acción manual todavía: lo
  resuelve solo el barrido de `orders.ts` al crear un pedido nuevo. No se tocó.
- **Consulta pública** (`/pedido`, distinta de escribir por WhatsApp: acá no se contacta a
  nadie, solo se mira el estado): la persona escribe su número de pedido (los primeros 8
  caracteres del id, como lo ve en la pantalla de "pedido recibido") *y* el teléfono con el
  que lo hizo. `findOrderForCustomer()` en `lib/orders/queries.ts` exige los dos para no
  dejar ver los datos de entrega de otra persona solo con adivinar o compartir el número
  (que no es secreto: sale en la URL de confirmación). Muestra estado, productos, totales
  (o "Por cotizar" si `total_cop`/`shipping_cop` siguen en `NULL`) y los datos de entrega
  que la persona ya había dado. El botón "Consultar el estado de mi pedido" de la pantalla
  de pedido recibido (`Cart.astro`) ya lleva el número prellenado; el teléfono hay que
  escribirlo de nuevo cada vez, a propósito.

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
- **Fotos**: van al namespace KV `MEDIA` con la llave `home/<uuid>.<ext>`, con la misma revisión
  de firma que las de productos (`lib/media/images.ts`). Al reemplazar o quitar una foto, o al
  eliminar una sección o una foto de galería, se borra también la entrada en KV.
- **Historia del origen** (`migrations/0007_home_origin_story.sql`): siembra las secciones 2 a 6
  (origen `story`, cultivo, cosecha y secado `image_text`, y una `gallery` de 6 fotos) y pone
  una foto en la portada si no tenía. Sus `image_url` apuntan a `/images/proceso-cultivo/...`
  en `public/`, no a KV: al reemplazarlas o quitarlas desde el panel el archivo estático no se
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
  se copian a llaves nuevas en KV (`copyStoredImage`), así borrar una copia no rompe la otra.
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
- **Dos números de WhatsApp** (`migrations/0014_whatsapp_second_number.sql`): además de
  `contact_whatsapp`, hay `contact_whatsapp_2` (ambos opcionales) y una etiqueta para cada
  uno (`contact_whatsapp_label`/`_2`, por ejemplo "Ventas"/"Pedidos"; vacía usa "WhatsApp
  1"/"WhatsApp 2" por defecto). `whatsappContacts()` en `lib/home/contact.ts` arma la lista
  de los que sí están configurados; la usan el pie de página y el botón flotante
  (`WhatsAppFloat.astro`, agregado en `index.astro`, visible en toda la portada). Con un
  solo número es un enlace directo a `wa.me`; con dos, un `<details>` nativo (sin JS) deja
  elegir a cuál escribir. Un sitio no puede hacer que WhatsApp envíe el mensaje solo: abre
  el chat con un texto ya escrito y la persona le da "Enviar" ella misma, así que con dos
  números el mensaje no llega a ambos a la vez por diseño; la persona elige uno.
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
- **Menú "⋮" de cada sección** (Ocultar/Mostrar y Duplicar): es un `<details class="cms-menu"
  name="cms-section-menu">`. El atributo `name` es nativo y deja abierto un solo menú a la
  vez, también sin JS. `setupMenus()` de `AdminEnhance` agrega cerrarlo con Escape
  (devolviendo el foco al ⋮) o con un clic fuera. El panel se ancla con `left: 0` y
  `max-width: calc(100vw - 2rem)`, porque en anchos angostos las acciones bajan a su propia
  línea y con `right: 0` se salía por la izquierda.

## Tienda del cliente (#tienda)

La tienda va primera en la página de inicio, justo después de la portada y antes de las
secciones de `home_sections` (la historia de marca refuerza después, no abre el sitio): el
producto es lo segundo que se ve, no lo último tras un scroll largo. `index.astro` arma esto
poniendo `<ShopSection>` antes de `sections.map(...)`, con `shopMarker` fijo en `"01"` y las
secciones de historia renumeradas a `index + 2`; el enlace de la tienda en el menú también va
primero (`navItems.unshift(...)`, no `push`). `components/shop/ShopSection.astro` muestra los
productos con `is_active = 1` (`lib/shop/queries.ts`). Su encabezado y su enlace del menú
salen de `site_settings.shop_*` (`migrations/0008_shop_texts.sql`), editables en
`/admin/home/hero` en el grupo "Tienda". Si `shop_nav_label` está vacío, la tienda no sale en
el menú.

- **Tarjetas**: precio con `$<n>.toLocaleString("es-CO")`, igual que en `/admin`. Con stock de
  5 o menos dice "Últimas N unidades". Con stock 0 sale "Agotado" y no tiene botón para
  agregar. Con un solo producto la tarjeta se muestra destacada, a lo ancho (`:only-child`).
  Sin foto se dibuja el sello "B". Las fotos se ven en vertical 2:3 (como las de las bolsas)
  con `object-fit: cover`. La tienda va en una franja de `--color-carbon-raised` a todo el
  ancho, con la línea "N productos disponibles" encima de las tarjetas, para que se distinga
  de la historia.
- **Hover de la tarjeta** (solo con mouse de verdad, `@media (hover: hover) and (pointer: fine)`):
  `product-card__overlay` es solo decorativo: un degradado con `aria-hidden="true"` y
  `pointer-events: none` que aparece con `:hover`/`:focus-within`, junto con el zoom de la
  imagen, la sombra dorada y el borde con gradiente. No lleva botones. El único "Agregar al
  pedido" de cada tarjeta (o "Pedir por WhatsApp" sin JS) está en `product-card__body` y se ve
  siempre, en escritorio y en touch. Así el control principal no depende del hover y no hay dos
  controles iguales para Tab o el lector de pantalla. No vuelvas a poner botones en el
  overlay: `:visible` de Playwright cuenta un botón con `opacity: 0`, así que una prueba
  pasaría aunque el botón no se vea.
- **Sin JS**: las tarjetas se ven igual. El botón "Agregar al pedido" y el del carrito del
  encabezado llevan `hidden` y el script los muestra. Sin JS, si hay `contact_whatsapp`, cada
  tarjeta ofrece "Pedir por WhatsApp", y el script quita ese enlace cuando arranca.
- **Carrito** (`components/shop/Cart.astro`): un `<dialog>` lateral con 3 pasos: productos,
  datos de entrega y pedido recibido. En `localStorage` (`bruma-cart-v1`) solo se guardan
  `{ id, qty }`. Nombre, precio y stock salen del JSON `#shop-products` que la página arma
  con datos de la base; en ese JSON `<` va escapado. Las cantidades se limitan al stock y a
  `MAX_QUANTITY_PER_ITEM`/`MAX_ITEMS` de `lib/checkout/validate.ts`: si cambias esos límites,
  cambia también `MAX_QTY`/`MAX_LINES` del script. El `pattern` del celular repite la regla de
  `validate.ts` (de 7 a 15 dígitos, máximo 24 caracteres): si cambias una, cambia la otra. Los
  navegadores compilan `pattern` con el flag `v`, y en ese modo `(`, `)` y `-` dentro de
  `[...]` van escapados. Si no, el navegador descarta el patrón sin avisar.
- **Pedido**: `POST /api/orders` en JSON, con el contrato de `orders.ts` (`language: "es"`,
  `privacyConsent: true`). Los códigos de error se traducen en `ERROR_MESSAGES` del script. Si
  agregas un código en `orders.ts`, agrégalo ahí también. Con `inventory_changed_retry` o
  `product_unavailable`, el script vuelve a pedir `/` para actualizar stock y precios, sin
  perder lo escrito. Si llega un 201 con `backorderQuantity > 0` (stock agotado entre la carga
  y el envío), se avisa. Al terminar se muestra `#<8 primeros caracteres del id>` y, si hay
  `contact_whatsapp`, un enlace a `wa.me` con el resumen del pedido.
- **Encabezado**: es fijo (`position: sticky`). El fondo a todo el ancho (sombra + `clip-path`)
  va en `.site-header::before`, no en `.site-header` mismo: un `clip-path` en el propio
  elemento recorta también a sus hijos, y el panel del menú móvil pinta fuera de los 94px de
  alto del header. `html` tiene `scroll-padding-top` para que las anclas no queden tapadas. En
  móvil, si hay tienda, el botón "Tu pedido" reemplaza al enlace del encabezado.
- **Menú en móvil**: en ≤760px `.site-nav` se oculta y aparece `.nav-menu`, un menú hamburguesa
  con `<details>`/`<summary>` nativos (sin librería, funciona sin JS) que muestra los mismos
  `navItems`. Un script pequeño en `SiteHeader.astro` solo cierra el `<details>` al elegir un
  enlace; es mejora progresiva, no requisito.
- **Tipos**: en los `<script>` del cliente usa `appendChild`/`replaceChildren`, no `append`,
  porque `worker-configuration.d.ts` redefine `Element.append` (HTMLRewriter) y `astro check`
  falla.

## SEO técnico

- `src/pages/robots.txt.ts` y `src/pages/sitemap.xml.ts` son rutas (`prerender = false`), no
  archivos estáticos en `public/`: el dominio sale de `url.origin` de cada petición, así
  funciona igual en local, en `*.workers.dev` y en el dominio final sin tocar código. El sitio
  público es una sola página (`/`, con anclas por sección), así que el sitemap solo lista esa
  URL, con `<lastmod>` desde `site_settings.updated_at`.
- `lib/home/seo.ts` arma el JSON-LD `LocalBusiness` que `BaseLayout` imprime en un
  `<script type="application/ld+json">` en la portada (prop `jsonLd`, solo `index.astro` lo
  pasa). Igual que el JSON de `#shop-products` en `Cart.astro`, escapa `<` para que un valor
  con `</script>` no pueda cerrar la etiqueta antes de tiempo. No inventa datos que no existen
  en `site_settings` (no hay dirección física en la base, por ejemplo): solo arma los campos
  que sí se conocen.
- `robots.txt` pide a los buscadores no entrar a `/admin` ni a `/api` (`Disallow`). Es solo un
  aviso para los buscadores, no protege nada: la protección real es `src/middleware.ts`.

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

Las tablas `customers` y `customer_addresses` y la columna `orders.customer_id` que había
sembrado `migrations/0004_customers.sql` nunca se usaron y ya se eliminaron por completo
(`migrations/0010_remove_customer_accounts.sql`). No las vuelvas a crear ni agregues código
que las use.

## Secretos y configuración

En local, pon `ADMIN_SESSION_SECRET`, `ADMIN_RESEND_API_KEY` y `ADMIN_EMAIL_FROM` en
`.dev.vars` (no se sube a git). Sirve cualquier valor de
prueba; Wrangler simula KV y D1 en local. El usuario/contraseña del panel ya no son
secretos: viven en D1 (tabla `admin_credentials`, ver "Acceso al panel") y se cambian desde
`/admin/cuenta`.

**Las fotos (`MEDIA`) usan un namespace de Workers KV, no un bucket R2.** R2 exige una
tarjeta de pago registrada en la cuenta de Cloudflare para activarlo, aunque el uso se quede
dentro de su capa gratuita; este proyecto debe poder desplegarse sin pedir tarjeta nunca,
así que se usa KV en su lugar (gratis sin tarjeta: hasta 25MB por valor y 1GB de
almacenamiento gratis, de sobra para fotos de máximo 5MB). Workers y D1 tampoco piden
tarjeta. Si en el futuro se necesita más de 1GB de fotos o el tráfico supera la capa gratis
de KV, ahí sí tocaría evaluar R2 (y pedirle al usuario que decida sobre la tarjeta primero).

**Estado actual: el sitio ya está desplegado en producción**
(<https://brumas.brumas.workers.dev>), con la cuenta de Cloudflare
`ruacristian68@gmail.com`. El subdominio `workers.dev` de la cuenta se cambió de
`ruacristian68` a `brumas` para que la URL pública no mostrará el correo personal del
dueño; ese subdominio es uno solo por cuenta (afecta a cualquier otro Worker que haya
ahí, hoy también `veterinaria-johana`), se cambia desde el dashboard de Cloudflare
(Workers & Pages → detalles de la cuenta → Subdomain), nunca por código ni por
`wrangler`. La D1 real es `bruma-db` (id en `wrangler.jsonc`, ya no es el
UUID de ejemplo), el namespace KV real es `bruma-media`, y los tres secretos
(`ADMIN_SESSION_SECRET`, `ADMIN_RESEND_API_KEY`, `ADMIN_EMAIL_FROM`) ya están cargados con
`wrangler secret put`. El remitente del correo de recuperación es
`Brumas <onboarding@resend.dev>` (modo de prueba de Resend: solo entrega a
`ruacristian68@gmail.com`, ver "Acceso al panel" más arriba). Para desplegar un cambio
nuevo: `npm run build && wrangler deploy`. Si una migración nueva necesita aplicarse en
producción: `npm run db:migrate:remote` (aparte de `db:migrate:local`, que solo toca la
base local).

Para montar esto desde cero en otra cuenta de Cloudflare (no es el caso hoy, pero por si se
necesita migrar):

```sh
wrangler login
wrangler kv namespace create bruma-media   # copia el "id" al binding MEDIA en wrangler.jsonc
wrangler d1 create bruma-db                # copia el "database_id" en wrangler.jsonc
wrangler secret put ADMIN_SESSION_SECRET
wrangler secret put ADMIN_RESEND_API_KEY
wrangler secret put ADMIN_EMAIL_FROM
npm run db:migrate:remote
npm run build && npx wrangler deploy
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
