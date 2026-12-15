export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  // Fuentes alojadas en la propia web (vienen de npm, no de Google Fonts)
  for (const f of ["barlow-condensed-latin-600", "barlow-condensed-latin-800"])
    eleventyConfig.addPassthroughCopy({ [`node_modules/@fontsource/barlow-condensed/files/${f}-normal.woff2`]: `assets/fonts/${f}-normal.woff2` });
  for (const f of ["inter-latin-400", "inter-latin-500", "inter-latin-600"])
    eleventyConfig.addPassthroughCopy({ [`node_modules/@fontsource/inter/files/${f}-normal.woff2`]: `assets/fonts/${f}-normal.woff2` });

  eleventyConfig.addFilter("euros", (n) =>
    n == null ? "Consultar" : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n));
  eleventyConfig.addFilter("fecha", (s) =>
    new Date(s + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }));
  eleventyConfig.addFilter("deCategoria", (arr, c) => arr.filter((p) => p.categoria === c));
  eleventyConfig.addFilter("deMarca", (arr, m) => arr.filter((p) => p.marca === m));
  eleventyConfig.addFilter("destacados", (arr) => arr.filter((p) => p.destacado));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
