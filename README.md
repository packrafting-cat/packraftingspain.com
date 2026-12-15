# Packrafting Spain — web estática

Recuperación de **packraftingspain.com** (antes WordPress + WooCommerce, tema Kallyas) como web
100 % estática publicada en **Cloudflare Pages**, sin servidor, base de datos ni usuarios.

- **Rama `main`:** reproduce el aspecto original (logo, Montserrat, cabecera, blog con barra lateral).
- **Rama `diseno-propuesta`:** propuesta de diseño alternativa (no se publica).

Generador: [Eleventy](https://www.11ty.dev/). Cada `git push` a `main` vuelve a publicar la web.

## Qué incluye

- **Dos idiomas** con banderas: español en la raíz (`/blog/`) e inglés bajo `/en/` (`/en/blog/`).
- **Menú:** Packrafts (packrafts Aoraki, contenido pendiente), Comunidad (el blog) y Contacto.
- **Blog** con las 23 entradas originales, en las mismas URLs (`/2021/03/28/carlos-packrafting-spain/`),
  buscador y entradas recientes; todo funciona en el navegador.
- **Contacto** con formulario de [Web3Forms](https://web3forms.com) (gratuito, sin servidor propio).
- **Pie** con el contenido original, rediseñado para que se lea bien (contraste AA).
- **Redirecciones** de las URLs antiguas (tienda, productos, carrito, mi cuenta, `/lang-en/`…) en `src/_redirects`.

## Estructura

```
src/
  _data/
    site.json          ← email, teléfono, redes, clave de Web3Forms, enlaces del pie
    i18n.json          ← todos los textos de la interfaz en ES y EN
    entradas.json      ← entradas del blog (titulo/html/resumen y sus versiones _en)
    paginasInfo.json   ← textos provisionales de Sobre nosotros, Patrocinio, Encuentro y Términos
    paginas.json       ← textos originales importados (los usa en lugar de los provisionales)
  _includes/           ← plantilla base, tarjeta de entrada y barra lateral
  assets/              ← CSS, JS, logo y favicons originales
  img/archivo/         ← imágenes recuperadas del Wayback (las crea el importador)
scripts/importar-wayback.mjs
```

## Configurar el formulario de contacto (una vez)

1. Entra en https://web3forms.com, escribe `info@packraftingspain.com` y pulsa **Create Access Key**.
2. Te llegará la clave por email. Ponla en `src/_data/site.json`, en `"web3forms_key"`.
3. Haz commit y push. Los mensajes del formulario llegarán a ese correo.

Mientras no haya clave, el formulario muestra el email para escribir directamente.

## Recuperar los textos e imágenes originales

```bash
npm install
npm run importar           # trae del Wayback textos e imágenes del blog y las páginas (10-20 min)
npx @11ty/eleventy --serve # http://localhost:8080
```

El importador se puede repetir: solo rellena lo que está vacío (`-- --forzar` sobrescribe todo;
`-- entradas` o `-- paginas` importan solo una parte). Revisa el resultado y haz commit y push.
La versión inglesa de las entradas se rellena después en `html_en` y `resumen_en`; mientras tanto,
la página en inglés enlaza a la versión en español.

## Cloudflare Pages

- Build command: `npx @11ty/eleventy`
- Build output directory: `_site`
- La versión de Node la toma de `.nvmrc`.

## Editar contenido

- **Entrada nueva:** añade un objeto a `entradas.json` con `url` del tipo `/2026/05/10/mi-ruta/`,
  `titulo`, `titulo_en`, `fecha`, `resumen`, `html` (y sus versiones `_en`) e `imagen` (`/img/...`).
- **Textos de menús, botones y pie:** `i18n.json`.
- **Enlaces del pie:** `site.json` → `pie`.
