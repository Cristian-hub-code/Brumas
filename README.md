# Bruma

Sitio de Bruma (café) construido con Astro y desplegado en Cloudflare Workers, con D1
(base de datos), R2 (fotos de producto) y un panel de administrador en `/admin` para
gestionar productos sin tocar código.

Para la estructura del proyecto, cómo levantar el entorno local, y las reglas de
desarrollo de este repo, ve [AGENTS.md](./AGENTS.md) — es la referencia que se mantiene
al día con el código.

## Comandos rápidos

| Comando                     | Acción                                              |
| :--------------------------- | :--------------------------------------------------- |
| `npm install`                | Instala dependencias                                 |
| `npm run db:migrate:local`   | Aplica las migraciones a la base D1 local            |
| `astro dev --background`     | Levanta el servidor local en segundo plano           |
| `npm run build`               | Compila el sitio para producción                     |
| `npm run db:migrate:remote`  | Aplica las migraciones a la base D1 remota (deploy)  |

## Aprende más

- [Documentación de Astro](https://docs.astro.build)
- [Documentación de Cloudflare Workers / D1 / R2](https://developers.cloudflare.com/workers/)
