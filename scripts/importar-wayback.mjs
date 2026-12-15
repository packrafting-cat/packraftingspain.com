#!/usr/bin/env node
// Importa desde el Wayback Machine (web.archive.org) los textos, precios e imágenes
// de la antigua packraftingspain.com y los vuelca en src/_data/*.json y src/img/archivo/.
//
// Uso:   npm run importar            (todo)
//        npm run importar -- productos | entradas | paginas
//        npm run importar -- --sin-imagenes
//
// Es idempotente: puedes ejecutarlo varias veces. No toca lo que hayas editado a mano
// salvo que el campo esté vacío (usa --forzar para sobrescribir).

import fs from "node:fs/promises";
import path from "node:path";
import * as cheerio from "cheerio";

const DOMINIO = "packraftingspain.com";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DATA = path.join(RAIZ, "src/_data");
const IMG_DIR = path.join(RAIZ, "src/img/archivo");
const args = process.argv.slice(2);
const SOLO = args.find((a) => !a.startsWith("--"));
const SIN_IMG = args.includes("--sin-imagenes");
const FORZAR = args.includes("--forzar");

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const leerJSON = async (f) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));
const escribirJSON = (f, d) => fs.writeFile(path.join(DATA, f), JSON.stringify(d, null, 1) + "\n");

// ---------- Wayback ----------
async function pedir(url, tipo = "text", intentos = 4) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "packraftingspain-restore/1.0" }, redirect: "follow" });
      if (r.status === 404) return null;
      if (r.status === 429 || r.status >= 500) throw new Error("HTTP " + r.status);
      if (!r.ok) return null;
      return tipo === "buffer" ? Buffer.from(await r.arrayBuffer()) : await r.text();
    } catch (e) {
      if (i === intentos) { console.warn("  ✗", url, e.message); return null; }
      await dormir(1500 * i * i);
    }
  }
}

// Última captura válida (HTTP 200) de una ruta, probando con y sin www.
async function ultimaCaptura(ruta) {
  for (const host of [DOMINIO, "www." + DOMINIO]) {
    const q = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host + ruta)}&output=json&fl=timestamp,original&filter=statuscode:200&limit=-1`;
    const t = await pedir(q);
    if (!t) continue;
    try {
      const filas = JSON.parse(t);
      if (filas.length > 1) return { ts: filas[filas.length - 1][0], original: filas[filas.length - 1][1] };
    } catch {}
  }
  return null;
}

async function htmlArchivado(ruta) {
  const cap = await ultimaCaptura(ruta);
  if (!cap) return null;
  await dormir(600); // ser amables con archive.org
  return pedir(`https://web.archive.org/web/${cap.ts}id_/${cap.original}`);
}

// ---------- Imágenes ----------
const descargadas = new Map();
async function bajarImagen(src) {
  if (!src || SIN_IMG) return null;
  let u;
  try { u = new URL(src, `https://${DOMINIO}/`); } catch { return null; }
  // Desenvolver URLs ya reescritas por el Wayback
  const m = u.href.match(/web\.archive\.org\/web\/\d+(?:im_|id_)?\/(.+)$/);
  if (m) u = new URL(m[1].replace(/^(https?):\/(?!\/)/, "$1://"));
  if (!u.hostname.endsWith(DOMINIO)) return null;
  if (descargadas.has(u.pathname)) return descargadas.get(u.pathname);

  const rel = u.pathname.replace(/^\/wp-content\/uploads\//, "").replace(/[^a-zA-Z0-9._/-]/g, "_");
  const destino = path.join(IMG_DIR, rel);
  const publico = "/img/archivo/" + rel;
  try { await fs.access(destino); descargadas.set(u.pathname, publico); return publico; } catch {}

  const buf = await pedir(`https://web.archive.org/web/2024id_/${u.href}`, "buffer");
  if (!buf || buf.length < 200) { descargadas.set(u.pathname, null); return null; }
  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.writeFile(destino, buf);
  descargadas.set(u.pathname, publico);
  await dormir(300);
  return publico;
}

// Quita del tamaño de WordPress el sufijo -300x200 para pedir la imagen grande.
const tamañoGrande = (src) => src?.replace(/-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp|gif)$)/i, "");

// ---------- Limpieza de HTML ----------
const PERMITIDAS = new Set(["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "a", "img", "br", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "figure", "figcaption", "iframe"]);

async function limpiar($, $raiz) {
  $raiz.find("script, style, noscript, form, nav, .sharedaddy, .share, .kl-blog-post-meta, .kl-blog-post-tags, .related-articles, #comments, .comments, .widget, .sidebar, .avatar, .screen-reader-text, .zn-socialIcons").remove();
  // h1 dentro del cuerpo → h2
  $raiz.find("h1").each((_, el) => { el.tagName = "h2"; });
  $raiz.find("h5, h6").each((_, el) => { el.tagName = "h4"; });

  // Imágenes: descargar y reescribir
  for (const el of $raiz.find("img").toArray()) {
    const $i = $(el);
    const src = tamañoGrande($i.attr("data-src") || $i.attr("data-lazy-src") || $i.attr("src"));
    const local = await bajarImagen(src);
    if (local) $i.replaceWith(`<img src="${local}" alt="${($i.attr("alt") || "").replace(/"/g, "&quot;")}" loading="lazy">`);
    else $i.remove();
  }
  // Solo YouTube/Vimeo en iframes
  $raiz.find("iframe").each((_, el) => {
    const s = $(el).attr("src") || "";
    if (!/youtube\.com|youtube-nocookie\.com|player\.vimeo\.com/.test(s)) $(el).remove();
  });

  // Desenvolver etiquetas no permitidas y limpiar atributos
  let cambios = true;
  while (cambios) {
    cambios = false;
    $raiz.find("*").each((_, el) => {
      if (!PERMITIDAS.has(el.tagName)) { $(el).replaceWith($(el).contents()); cambios = true; }
    });
  }
  $raiz.find("*").each((_, el) => {
    const keep = { a: ["href"], img: ["src", "alt", "loading"], iframe: ["src", "width", "height", "allowfullscreen"] }[el.tagName] || [];
    for (const a of Object.keys(el.attribs || {})) if (!keep.includes(a)) $(el).removeAttr(a);
  });
  // Enlaces: quitar prefijo del Wayback y del dominio antiguo
  $raiz.find("a[href]").each((_, el) => {
    let h = $(el).attr("href").replace(/^https?:\/\/web\.archive\.org\/web\/\d+[a-z_]*\//, "");
    h = h.replace(new RegExp(`^https?://(www\\.)?${DOMINIO.replace(".", "\\.")}`), "") || "/";
    $(el).attr("href", h);
  });
  // Párrafos vacíos
  $raiz.find("p").each((_, el) => { if (!$(el).text().trim() && !$(el).find("img,iframe").length) $(el).remove(); });

  return ($raiz.html() || "").replace(/\n{3,}/g, "\n\n").replace(/&nbsp;/g, " ").trim();
}

const precioNum = (t) => {
  const m = (t || "").replace(/\./g, "").replace(",", ".").match(/(\d+(?:\.\d+)?)/);
  return m ? Math.round(parseFloat(m[1])) : null;
};

// ---------- Productos ----------
async function importarProductos() {
  const productos = await leerJSON("productos.json");
  let ok = 0;
  for (const p of productos) {
    process.stdout.write(`Producto ${p.slug} … `);
    const html = await htmlArchivado(`/producto/${p.slug}/`);
    if (!html) { console.log("sin captura"); continue; }
    const $ = cheerio.load(html);

    const nombre = $(".product_title").first().text().trim();
    if (nombre && (FORZAR || !p.nombre_original)) p.nombre_original = nombre;

    // Precio: el de oferta (<ins>) si existe; si no, el primero
    const $precio = $(".summary .price").first();
    const txt = $precio.find("ins .amount").first().text() || $precio.find(".amount").first().text();
    const precio = precioNum(txt);
    if (precio && (FORZAR || p.precio == null)) p.precio = precio;

    // Categoría y marca reales
    const cats = $(".posted_in a").map((_, a) => ($(a).attr("href") || "").replace(/.*\/categoria-producto\//, "")).get();
    for (const c of cats) {
      const [cat, sub] = c.replace(/\/$/, "").split("/");
      if (cat && cat !== "sin-categorizar" && FORZAR) p.categoria = cat;
      if (cat === "packrafts" && sub && (FORZAR || !p.marca)) p.marca = sub;
    }

    if (FORZAR || !p.descripcion) {
      const corta = $(".woocommerce-product-details__short-description").first();
      const larga = $("#tab-description, .woocommerce-Tabs-panel--description").first();
      larga.find("h2").first().filter((_, h) => /descripci/i.test($(h).text())).remove();
      const partes = [];
      if (corta.length) partes.push(await limpiar($, corta));
      if (larga.length) partes.push(await limpiar($, larga));
      p.descripcion = partes.filter(Boolean).join("\n");
    }

    if (FORZAR || !p.imagenes?.length) {
      const srcs = $(".woocommerce-product-gallery__image").map((_, el) => {
        const $e = $(el);
        return $e.find("a").attr("href") || $e.find("img").attr("data-large_image") || $e.find("img").attr("src");
      }).get();
      const imgs = [];
      for (const s of [...new Set(srcs)].slice(0, 8)) { const l = await bajarImagen(s); if (l) imgs.push(l); }
      if (!imgs.length) { const og = await bajarImagen($('meta[property="og:image"]').attr("content")); if (og) imgs.push(og); }
      p.imagenes = imgs;
    }
    ok++;
    console.log(`✓ ${p.precio ?? "s/p"} € · ${p.imagenes.length} img`);
    await escribirJSON("productos.json", productos);
  }
  console.log(`Productos importados: ${ok}/${productos.length}`);
}

// ---------- Entradas del blog ----------
async function importarEntradas() {
  const entradas = await leerJSON("entradas.json");
  let ok = 0;
  for (const e of entradas) {
    process.stdout.write(`Entrada ${e.url} … `);
    const html = await htmlArchivado(e.url);
    if (!html) { console.log("sin captura"); continue; }
    const $ = cheerio.load(html);
    const titulo = $("h1.entry-title, .kl-blog-post-title").first().text().trim();
    if (titulo && (FORZAR || !e.titulo_original)) e.titulo_original = titulo;

    if (FORZAR || !e.html) {
      // Tema Kallyas: cuerpo del post + bloques del maquetador (zn_*) dentro de #content
      const $c = $("#content").first().length ? $("#content").first() : $("body");
      $c.find(".kl-blog-post-img, .kl-blog-item-head, .kl-blog-post-header, .page-title, .kl-blog-post-title").remove();
      e.html = await limpiar($, $c);
    }
    if (FORZAR || !e.imagen) e.imagen = await bajarImagen(tamañoGrande($('meta[property="og:image"]').attr("content")));
    if (FORZAR || !e.resumen) {
      const primer = cheerio.load(e.html || "")("p").first().text().trim();
      e.resumen = primer.length > 160 ? primer.slice(0, 157).replace(/\s+\S*$/, "") + "…" : primer;
    }
    ok++;
    console.log(`✓ ${(e.html || "").length} car.`);
    await escribirJSON("entradas.json", entradas);
  }
  console.log(`Entradas importadas: ${ok}/${entradas.length}`);
}

// ---------- Páginas informativas ----------
const PAGINAS = ["/tienda-online-y-comunidad-sobre-nosotros/", "/encuentro-nacional-packrafting/", "/bases-patrocinio/", "/terminos-y-condiciones/"];
async function importarPaginas() {
  const paginas = await leerJSON("paginas.json");
  for (const ruta of PAGINAS) {
    process.stdout.write(`Página ${ruta} … `);
    if (paginas[ruta]?.html && !FORZAR) { console.log("ya importada"); continue; }
    const html = await htmlArchivado(ruta);
    if (!html) { console.log("sin captura"); continue; }
    const $ = cheerio.load(html);
    const $c = $("#content").first().length ? $("#content").first() : $("body");
    $c.find(".page-title, h1").first().remove();
    paginas[ruta] = { html: await limpiar($, $c) };
    console.log(`✓ ${paginas[ruta].html.length} car.`);
    await escribirJSON("paginas.json", paginas);
  }
}

// ---------- Main ----------
console.log("Importando desde web.archive.org (puede tardar 10-20 min; archive.org limita las peticiones)…\n");
if (!SOLO || SOLO === "productos") await importarProductos();
if (!SOLO || SOLO === "entradas") await importarEntradas();
if (!SOLO || SOLO === "paginas") await importarPaginas();
console.log("\nListo. Revisa los cambios con `npm run dev` y `git diff` antes de publicar.");
