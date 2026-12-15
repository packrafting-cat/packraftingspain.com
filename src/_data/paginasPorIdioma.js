// Páginas informativas × idiomas. Si el importador ha traído el texto original
// (paginas.json), se usa ese; si no, el texto provisional de paginasInfo.json.
import fs from "node:fs";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));

export default function () {
  const info = leer("./paginasInfo.json");
  const importadas = leer("./paginas.json");
  const langs = leer("./langs.json");
  return langs.flatMap((lang) =>
    info.map((p) => {
      const imp = importadas[lang]?.[p.ruta];
      return { lang, ruta: p.ruta, titulo: imp?.titulo || p[lang].titulo, descripcion: p[lang].descripcion, html: imp?.html || p[lang].html, importada: !!imp?.html };
    })
  );
}
