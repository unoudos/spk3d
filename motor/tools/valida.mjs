// Comprueba un juego de Spk3d ANTES de abrirlo: mapas, scripts, texturas y sonidos. Dice qué está mal y dónde.
//   node motor/tools/valida.mjs faro      ·      bun motor/tools/valida.mjs todos
// Sale con código 1 si hay errores (❌). Los avisos (⚠) son cosas raras pero posibles. By @uno_u_dos · https://github.com/unoudos
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SINTES } from "../src/anim2d_audio.js";
const raiz = fileURLToPath(new URL("../../", import.meta.url));
const lista = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const dentro = (x, y, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };

export function valida(id) {
  const E = [], A = [], g = `${raiz}juegos/${id}/`, as = g + "assets/";
  const err = (m, f) => E.push((f ? `[${f}] ` : "") + m), av = (m, f) => A.push((f ? `[${f}] ` : "") + m);
  if (!existsSync(g + "juego.json")) { err("no existe juegos/" + id + "/juego.json"); return { E, A }; }
  let cfg; try { cfg = JSON.parse(readFileSync(g + "juego.json", "utf8")); } catch (e) { err("juego.json no es JSON válido: " + e.message); return { E, A }; }
  const mapas = lista(cfg.mapas); if (!mapas.length) av("juego.json no lista ningún mapa");
  if (cfg.inicio && !mapas.includes(cfg.inicio)) err(`"inicio": "${cfg.inicio}" no está en "mapas"`, "juego.json");
  const texMotor = new Set(readdirSync(raiz + "motor/tex").filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4)));
  const texProp = existsSync(as + "tex") ? new Set(readdirSync(as + "tex").filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4))) : new Set();
  const hayTex = (n) => texMotor.has(n) || texProp.has(n);
  for (const nom of mapas) {
    const f = nom + ".json", ruta = as + "mapas/" + f; if (!existsSync(ruta)) { err("no existe assets/mapas/" + f, "juego.json"); continue; }
    let m; try { m = JSON.parse(readFileSync(ruta, "utf8")); } catch (e) { err("JSON no válido: " + e.message, f); continue; }
    const salas = lista(m.salas), ids = { npc: new Set(), cosa: new Set(), zona: new Set(), sala: new Set() };
    const unico = (k, o, que) => { if (!o.id) return; if (ids[k].has(o.id)) err(`${que} repetido: "${o.id}"`, f); ids[k].add(o.id); };
    for (const s of salas) {
      unico("sala", s, "id de sala"); const P = s.poligono;
      if (!Array.isArray(P) || P.length < 3 || P.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((n) => typeof n !== "number"))) { err(`la sala "${s.id}" necesita "poligono" con 3+ puntos [x,y]`, f); continue; }
      if (typeof s.techo === "number" && typeof s.suelo === "number" && s.techo <= s.suelo + 56 && !s.abierta) av(`la sala "${s.id}" tiene menos de 56 de alto libre: el jugador no cabe`, f);
      for (const k of ["suelo", "pared", "techo"]) { const t = s.tex && s.tex[k]; if (t && !hayTex(t)) err(`textura "${t}" (sala "${s.id}") no existe en motor/tex ni en assets/tex`, f); }
    }
    if (!salas.length && !m.terreno) av("el mapa no tiene salas ni terreno", f);
    if (m.inicio && salas.length && !m.terreno && !salas.some((s) => s.poligono && dentro(m.inicio.x, m.inicio.y, s.poligono))) err(`"inicio" (${m.inicio.x}, ${m.inicio.y}) no está dentro de ninguna sala: aparecerías en el vacío`, f);
    if (!m.inicio) av('falta "inicio"', f);
    for (const o of lista(m.npcs)) unico("npc", o, "npc"); for (const o of lista(m.cosas)) ids.cosa.add(o.id); /* varias cosas pueden compartir id (p. ej. 5 monedas) */ for (const o of lista(m.zonas)) unico("zona", o, "zona");
    for (const o of [...lista(m.npcs), ...lista(m.cosas), ...lista(m.zonas)]) if (typeof o.x !== "number" || typeof o.y !== "number") err(`"${o.id || "?"}" necesita x e y numéricos`, f);
    if (salas.length && !m.terreno) for (const o of [...lista(m.npcs), ...lista(m.cosas)]) if (typeof o.x === "number" && !salas.some((s) => s.poligono && dentro(o.x, o.y, s.poligono))) av(`"${o.id}" (${o.x}, ${o.y}) está fuera de toda sala`, f);
    for (const s of [...lista(m.ambiente), ...lista(m.sonidos)]) { if (s.sinte && !SINTES[s.sinte]) err(`sonido "${s.sinte}" no existe (hay: ${Object.keys(SINTES).join(", ")})`, f); else if (!s.sinte && !s.src) err("un sonido necesita \"sinte\" o \"src\"", f); else if (s.src && !existsSync(as + s.src)) err(`falta el archivo de sonido assets/${s.src}`, f); }
    for (const s of lista(m.ambiente)) if (s.sinte && SINTES[s.sinte] && !SINTES[s.sinte].bucle && s.bucle !== true) av(`el ambiente "${s.sinte}" no se repite (suena una vez); para fondo usa viento o motor, o "bucle": true`, f);
    for (const s of lista(m.sonidos)) if (typeof s.x !== "number" || typeof s.y !== "number") err(`la fuente de sonido "${s.id || "?"}" necesita x e y`, f);
    for (const p of lista(m.pasos)) if (p.destino && !mapas.includes(p.destino) && !existsSync(as + "mapas/" + p.destino + ".json")) err(`paso a "${p.destino}": ese mapa no existe`, f);
    // scripts: los ids que nombran deben existir
    const scripts = [...lista(m.scripts).map((s) => [s, as + "mapas/" + s]), ...(m.script ? [["script del mapa", null]] : [])];
    for (const [s, r] of scripts) {
      let t; if (r) { if (!existsSync(r)) { err(`no existe el script assets/mapas/${s}`, f); continue; } t = readFileSync(r, "utf8"); } else t = m.script;
      const q = (re) => [...t.matchAll(re)].map((x) => x[1]), nuevas = new Set(q(/aparecer\(\s*["']([^"']+)["']/g));
      for (const n of q(/alHablar\(\s*["']([^"']+)["']/g)) if (!ids.npc.has(n)) err(`alHablar("${n}"): no hay ningún npc con ese id (mayúsculas importan)`, s);
      for (const n of q(/alRecoger\(\s*["']([^"']+)["']/g)) if (!ids.cosa.has(n) && !nuevas.has(n)) av(`alRecoger("${n}"): no hay ninguna cosa con ese id`, s);
      for (const n of [...q(/alEntrar\(\s*["']([^"']+)["']/g), ...q(/alSalir\(\s*["']([^"']+)["']/g)]) if (!ids.zona.has(n)) err(`alEntrar/alSalir("${n}"): no hay ninguna zona con ese id`, s);
      for (const n of [...q(/\babrir\(\s*["']([^"']+)["']/g), ...q(/\bcerrar\(\s*["']([^"']+)["']/g)]) { if (!ids.sala.has(n)) err(`abrir/cerrar("${n}"): no hay ninguna sala con ese id`, s); else if (!salas.find((x) => x.id === n).puerta) av(`la sala "${n}" no tiene "puerta": abrir() no hará nada`, s); }
      for (const n of q(/\bir\(\s*["']([^"']+)["']/g)) if (!mapas.includes(n) && !existsSync(as + "mapas/" + n + ".json")) err(`ir("${n}"): ese mapa no existe`, s);
      for (const n of q(/\bbatalla\(\s*["']([^"']+)["']/g)) if (!(m.batallas || {})[n]) err(`batalla("${n}"): no está definida en "batallas" del mapa`, s);
      for (const n of q(/\bsonidoAmbiente\(\s*["']([^"']+)["']/g)) if (SINTES[n] && !SINTES[n].bucle) av(`sonidoAmbiente("${n}") suena una sola vez (no es un sonido de fondo)`, s);
      for (const n of q(/\bsonido3d\(\s*["']([^"']+)["']/g)) if (!SINTES[n] && !lista(m.sonidos).some((x) => x.id === n)) av(`sonido3d("${n}"): ni es un sintetizador ni una fuente de "sonidos"`, s);
    }
    for (const k of ["npcs", "cosas", "zonas"]) { /* ids duplicados ya comprobados */ void k; }
  }
  return { E, A };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const a = process.argv[2]; if (!a) { console.log("Uso: node motor/tools/valida.mjs nombre_del_juego | todos"); process.exit(1); }
  const ids = a === "todos" ? JSON.parse(readFileSync(raiz + "juegos/lista.json", "utf8")) : [a]; let mal = 0;
  for (const id of ids) { const { E, A } = valida(id); console.log(`${E.length ? "❌" : A.length ? "⚠ " : "✔ "} ${id}: ${E.length} errores, ${A.length} avisos`); for (const e of E) console.log("   ❌ " + e); for (const w of A) console.log("   ⚠  " + w); mal += E.length; }
  process.exit(mal ? 1 : 0);
}
