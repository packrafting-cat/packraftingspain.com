# Packrafting Spain — web estática

Reconstrucción de la antigua **packraftingspain.com** (WordPress + WooCommerce) como web 100 % estática,
para alojarla gratis en **Cloudflare Pages** sin servidor ni base de datos.

- Generador: [Eleventy](https://www.11ty.dev/) (HTML + JSON, sin frameworks).
- Mantiene **las mismas URLs** que la web antigua (`/producto/…`, `/categoria-producto/…`, `/2018/02/16/…`),
  y redirige las que desaparecen (carrito, mi cuenta, archivos mensuales…) con `src/_redirects`.
- Tienda sin pago online: lista de pedido que se guarda en el navegador y se envía por email.
- Contacto con `mailto:`: no hay que mantener ningún servidor ni formulario externo.

## Estructura

```
src/
  _data/
    site.json        ← nombre, email de pedidos, Instagram, blogs amigos
    productos.json   ← catálogo (precio null = "Consultar")
    entradas.json    ← entrevistas y artículos del blog
    paginas.json     ← textos importados de páginas (sobre nosotros, encuentro…)
    categorias.json, marcas.json
  _includes/         ← plantillas (base, tarjetas)
  assets/            ← CSS, JS, fuentes, iconos
  img/archivo/       ← imágenes recuperadas del Wayback (las crea el importador)
  *.njk / *.md       ← páginas
scripts/importar-wayback.mjs
```

## Primeros pasos (en tu ordenador)

Necesitas Node 18 o superior.

```bash
npm install
npm run importar      # trae textos, precios e imágenes del Wayback Machine (10-20 min)
npm run dev           # http://localhost:8080
```

El importador es repetible: solo rellena los campos vacíos. Con `npm run importar -- --forzar`
sobrescribe todo; con `npm run importar -- productos` (o `entradas`, `paginas`) importa solo una parte.
Revisa el resultado antes de publicar: el Wayback no guardó todas las imágenes y algunas
páginas pueden traer restos del maquetador antiguo que conviene limpiar a mano en el JSON.

**Antes de publicar, cambia el email** en `src/_data/site.json` (es donde llegan pedidos y consultas).

## Subir a GitHub

```bash
git init -b main
git add .
git commit -m "Web estática de Packrafting Spain"
gh repo create packraftingspain --public --source=. --push   # o créalo en github.com y haz git push
```

## Publicar en Cloudflare Pages

1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** y elige el repositorio.
2. Configuración de build:
   - Framework preset: **Eleventy**
   - Build command: `npm run build`
   - Output directory: `_site`
   - Variable de entorno: `NODE_VERSION = 20`
3. Guarda y despliega. Tendrás la web en `https://<proyecto>.pages.dev`.
4. Dominio: en el proyecto → **Custom domains → packraftingspain.com**. Si el dominio
   aún está registrado por vuestros amigos, lo más sencillo es pasar sus DNS a Cloudflare
   (o añadir un CNAME `www` → `<proyecto>.pages.dev`).

Cada `git push` a `main` vuelve a publicar la web automáticamente.

## Editar contenido

- **Producto nuevo**: añade un objeto a `productos.json` (`slug`, `nombre`, `categoria`, `marca`,
  `precio`, `descripcion` en HTML, `imagenes` con rutas `/img/...`). La página se crea sola.
- **Entrada nueva**: añade un objeto a `entradas.json` con `url` tipo `/2025/05/10/mi-ruta/`.
- **Destacados de portada**: `"destacado": true` en el producto.
