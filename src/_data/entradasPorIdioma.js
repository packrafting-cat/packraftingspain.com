// Una página por entrada y por idioma (ES en la URL original, EN bajo /en/).
import fs from "node:fs";

export default function () {
  const entradas = JSON.parse(fs.readFileSync(new URL("./entradas.json", import.meta.url), "utf8"));
  const langs = JSON.parse(fs.readFileSync(new URL("./langs.json", import.meta.url), "utf8"));
  return langs.flatMap((lang) => entradas.map((e, i) => ({ lang, e, anterior: entradas[i + 1] || null, siguiente: entradas[i - 1] || null })));
}
