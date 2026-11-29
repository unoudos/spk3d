// Genera motor/modelos/catalogo.json: lista de modelos de cada kit para la pantalla de catálogo (motor/catalogo.html). Uso: node motor/tools/catalogo.mjs
import { readdirSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const M = join(dirname(fileURLToPath(import.meta.url)), "..", "modelos");
const lista = (dir, ext) => readdirSync(join(M, dir)).filter((f) => f.endsWith("." + ext)).map((f) => f.slice(0, -ext.length - 1)).sort();
const cat = {
  objetos: [["blaster", "kenney_blaster", "glb"], ["survival", "kenney_survival", "glb"], ["pueblo", "kenney_pueblo", "glb"], ["afps", "afps_weapons", "obj"]].map(([kit, dir, ext]) => ({ kit, dir, ext, nombres: lista(dir, ext) })),
  coches: lista("kenney_coches", "glb"),
  personajes: lista("kenney_blocky", "glb").filter((n) => n.startsWith("character-")).map((n) => n.slice(10)),
};
writeFileSync(join(M, "catalogo.json"), JSON.stringify(cat)); console.log(Object.entries(cat).map(([k, v]) => k + ": " + (Array.isArray(v) && v[0]?.nombres ? v.map((x) => x.kit + " " + x.nombres.length).join(", ") : v.length)).join(" | "));
