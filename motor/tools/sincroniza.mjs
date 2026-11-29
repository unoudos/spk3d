// Pone al día la carpeta assets/ de un juego: copia el motor (src + vendor) y SOLO las texturas y modelos que ese juego usa.
//   bun motor/tools/sincroniza.mjs mijuego      ·      bun motor/tools/sincroniza.mjs todos
// Cada juego queda 100 % independiente: copiar su carpeta (o empaquetarla en un .wsk / compilarla a Kotlin) lo lleva todo.
// Nunca borra nada de assets/ (tus propias texturas, sonidos y modelos se respetan). By @uno_u_dos · https://github.com/unoudos
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const raiz = fileURLToPath(new URL("../../", import.meta.url)), M = raiz + "motor/";
const TEX_BASE = ["cesped", "ladrillo", "losas", "piedra"];          // las que el motor usa si un mapa no dice otra
const KITS = { blaster: "kenney_blaster", survival: "kenney_survival", pueblo: "kenney_pueblo", coches: "kenney_coches", afps: "afps_weapons" };

export function sincroniza(id) {
  const g = `${raiz}juegos/${id}/`, A = g + "assets/";
  if (!existsSync(g)) throw new Error("no existe juegos/" + id);
  mkdirSync(A + "mapas", { recursive: true });
  for (const d of ["src", "vendor"]) { cpSync(`${M}${d}`, `${A}motor/${d}`, { recursive: true, force: true }); }
  const cfg = existsSync(g + "juego.json") ? JSON.parse(readFileSync(g + "juego.json", "utf8")) : {};
  const ficheros = readdirSync(A + "mapas").filter((f) => /\.(json|js)$/.test(f)), txt = ficheros.map((f) => readFileSync(A + "mapas/" + f, "utf8")).join("\n");
  const mapas = ficheros.filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(A + "mapas/" + f, "utf8")));
  // texturas: las que nombra algún mapa, las base del motor y las que pida juego.json
  const texLib = readdirSync(M + "tex").filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4)), tex = new Set([...TEX_BASE, ...(cfg.tex || [])]);
  for (const n of texLib) if (!n.endsWith("_n") && txt.includes(`"${n}"`)) tex.add(n);
  mkdirSync(A + "tex", { recursive: true }); for (const n of tex) for (const v of [n, n + "_n"]) if (texLib.includes(v)) cpSync(`${M}tex/${v}.jpg`, `${A}tex/${v}.jpg`);
  // modelos: personajes (blocky, ual) salvo en juegos solo de coches; armas si hay combate; kits si algún mapa los nombra
  const modelos = new Set(cfg.modelos || []), soloCoches = mapas.length > 0 && mapas.every((m) => m.mundo && m.mundo.fisica === "coche");
  if (!soloCoches) { modelos.add("kenney_blocky"); modelos.add("quaternius_ual"); }
  if (mapas.some((m) => m.mundo && m.mundo.combate)) modelos.add("afps_weapons");
  for (const [k, d] of Object.entries(KITS)) if (txt.includes(`"${k}:`) || (k === "coches" && mapas.some((m) => m.mundo && m.mundo.fisica === "coche"))) modelos.add(d);
  for (const d of modelos) { if (!existsSync(`${M}modelos/${d}`)) continue; mkdirSync(A + "modelos", { recursive: true }); cpSync(`${M}modelos/${d}`, `${A}modelos/${d}`, { recursive: true }); }
  if (mapas.some((m) => m.mundo && m.mundo.personajes === "humano") || modelos.has("makehuman")) {                  // humano MakeHuman: malla + solo los peinados que usa la figura
    const O = M + "modelos/makehuman/", D = A + "modelos/makehuman/", PELOS = ["corto hombre 2", "pelo 5", "desgreñado", "flequillo recto", "shaggy", "bob con flequillo", "bob recto", "largo liso", "trenza francesa", "moño", "bob invertido con flequillo"];
    mkdirSync(D + "pelo", { recursive: true }); for (const f of ["mh.json", "mh.bin", "LICENSE.txt"]) cpSync(O + f, D + f);
    const idx = JSON.parse(readFileSync(O + "pelo/index.json", "utf8")), sel = {}; for (const [k, n] of Object.entries(idx)) if (PELOS.includes(n)) { sel[k] = n; for (const e of [".json", ".bin", ".png"]) cpSync(`${O}pelo/${k}${e}`, `${D}pelo/${k}${e}`); }
    writeFileSync(D + "pelo/index.json", JSON.stringify(sel)); modelos.add("makehuman");
  }
  for (const f of ["creditos.html", "creditos.json"]) cpSync(M + f, A + f);
  if (cfg.red) cpSync(raiz + "servidor.ts", g + "servidor.ts");
  return { tex: [...tex], modelos: [...modelos] };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const a = process.argv[2], ids = a === "todos" ? JSON.parse(readFileSync(raiz + "juegos/lista.json", "utf8")) : a ? [a] : [];
  if (!ids.length) { console.log("Uso: bun motor/tools/sincroniza.mjs nombre_del_juego | todos"); process.exit(1); }
  for (const id of ids) { const r = sincroniza(id); console.log(`${id}: motor + ${r.tex.length} texturas + ${r.modelos.length} modelos (${r.modelos.join(", ") || "—"})`); }
}
