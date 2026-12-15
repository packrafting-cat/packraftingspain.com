export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  // Montserrat (la fuente de la web original), alojada en la propia web desde npm
  for (const w of [400, 500, 600, 700])
    eleventyConfig.addPassthroughCopy({ [`node_modules/@fontsource/montserrat/files/montserrat-latin-${w}-normal.woff2`]: `assets/fonts/montserrat-latin-${w}-normal.woff2` });

  // URL en el idioma indicado: ES en la raíz, EN bajo /en/
  const enIdioma = (ruta, lang) => (lang === "en" ? "/en" + ruta : ruta);
  eleventyConfig.addFilter("url_idioma", enIdioma);
  // URL equivalente de la página actual en el otro idioma
  eleventyConfig.addFilter("url_alterna", (url, lang, destino) => {
    const base = lang === "en" ? url.replace(/^\/en(?=\/)/, "") : url;
    return enIdioma(base, destino);
  });
  // "Martes, 06 abril 2021" / "Tuesday, 06 April 2021"
  eleventyConfig.addFilter("fecha_larga", (s, lang = "es") => {
    const d = new Date(s + "T12:00:00");
    const loc = lang === "en" ? "en-GB" : "es-ES";
    const dia = d.toLocaleDateString(loc, { weekday: "long" });
    const mes = d.toLocaleDateString(loc, { month: "long" });
    return `${dia}, ${String(d.getDate()).padStart(2, "0")} ${mes} ${d.getFullYear()}`;
  });
  eleventyConfig.addFilter("titulo_de", (e, lang) => (lang === "en" ? e.titulo_en || e.titulo : e.titulo));
  eleventyConfig.addFilter("resumen_de", (e, lang) => (lang === "en" ? e.resumen_en : e.resumen) || "");
  eleventyConfig.addFilter("html_de", (e, lang) => (lang === "en" ? e.html_en : e.html) || "");
  eleventyConfig.addFilter("recortar", (s, n) => (!s || s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…"));
  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
