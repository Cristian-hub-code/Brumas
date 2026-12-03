# Fotos del proceso de cultivo

Carpeta para las fotos del proceso de cultivo del café (finca, recolección, secado,
tueste, etc.) que se usarán en el sitio como contenido informativo — no son fotos de
producto, esas se suben desde el panel de administrador (`/admin`) y se guardan en el
bucket R2, no aquí.

## Cómo agregar fotos

1. Copia los archivos (JPG, PNG o WEBP) directamente en esta carpeta.
2. Usa nombres descriptivos en minúsculas y con guiones, por ejemplo:
   - `finca-vista-general.jpg`
   - `recoleccion-grano.jpg`
   - `secado-al-sol.jpg`
   - `tueste-tradicional.jpg`
3. Para que la foto se vea en el sitio, pon su ruta (`/images/proceso-cultivo/<archivo>`) en
   una sección de la página de inicio. Las secciones que ya las usan las crea
   `migrations/0007_home_origin_story.sql`. Si cambias el nombre de un archivo que ya se usa,
   esa sección se queda sin foto.
4. Cada archivo queda disponible públicamente en `/images/proceso-cultivo/<nombre-del-archivo>`
   (por ejemplo, `/images/proceso-cultivo/finca-vista-general.jpg`).
