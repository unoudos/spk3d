// node tests/mapas.test.mjs — los mapas demo cargan, se puede andar y los objetos están sobre suelo
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador, paso } from "../src/fisica.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const L = (n) => JSON.parse(readFileSync(new URL(`../../juegos/${({ circuito: "carreras", ctf: "ctf", hola: "hola", plataformas: "plataformas", camino: "camino" })[n] || "isla"}/assets/mapas/${n}.json`, import.meta.url)));
for (const n of ["isla", "arena", "fase_iso", "plataformas", "ctf"]) {
  const mp = L(n), m = new Mundo(mp), i = mp.inicio;
  chk(`${n}: inicio sobre suelo`, m.suelo(i.x, i.y) !== null, m.suelo(i.x, i.y));
  const malos = (mp.objetos || []).filter((o) => m.suelo(o.x, o.y) === null || (m.terreno && m.salaEn(o.x, o.y) < 0 && m.suelo(o.x, o.y) < m.terreno.mar));
  chk(`${n}: objetos sobre suelo firme`, malos.length === 0, JSON.stringify(malos));
  const mp2 = (mp.puntos || []).filter((o) => m.suelo(o.x, o.y) === null); chk(`${n}: puntos de aparición válidos`, mp2.length === 0);
  for (const p of mp.pasos || []) if (p.llegada) { const d = L(p.destino), md = new Mundo(d); chk(`${n}→${p.destino}: la llegada tiene suelo`, md.suelo(p.llegada.x, p.llegada.y) !== null); }
}
// trampolín de la arena: ¿llega a la plataforma?
{ const m = new Mundo(L("arena")), j = nuevoJugador(1400, 500, 0); j.suelo = true; let pisoPlat = false;
  for (let i = 0; i < 60 * 2; i++) { const pad = L("arena").impulsos[0]; if (j.suelo && Math.hypot(j.x - pad.x, j.y - pad.y) < pad.radio) { [j.vx, j.vy, j.vz] = pad.v; j.suelo = false; } paso(j, m, { f: 1, s: 0, yaw: -Math.PI / 2 }, 1 / 60); if (j.suelo && j.x > 1620 && j.z >= 191) { pisoPlat = true; break; } }
  chk("el trampolín lleva a la plataforma alta", pisoPlat, `x=${j.x.toFixed(0)} z=${j.z.toFixed(0)}`); }
// muelle: de la costa hasta la puerta de salida
{ const mp = L("isla"), m = new Mundo(mp), j = nuevoJugador(2048, 1500, 0); j.z = m.suelo(2048, 1500); j.suelo = true; let minY = 1e9;
  for (let i = 0; i < 60 * 40; i++) { for (const d of m.puertas) if (d.estado === "cerrada" && Math.hypot(j.x - 2048, j.y - 130) < 160) m.abrir(d.id); paso(j, m, { f: 1, s: 0, yaw: Math.PI }, 1 / 60); m.actualizar(1 / 60); minY = Math.min(minY, j.y); if (j.y < 85) break; }
  chk("andando recto hacia el sur por el muelle se llega a la puerta del plató", j.y < 100 && j.x > 1990 && j.x < 2106, `x=${j.x.toFixed(0)} y=${j.y.toFixed(0)}`); }
// la casa: del porche al hall, y puerta
{ const mp = L("isla"), m = new Mundo(mp), j = nuevoJugador(2048, 1700, 0); j.z = m.suelo(2048, 1700); j.suelo = true;
  for (let i = 0; i < 60 * 8; i++) { for (const d of m.puertas) if (d.id === "puerta1" && d.estado === "cerrada" && j.y > 2100) m.abrir(d.id); paso(j, m, { f: 1, s: 0, yaw: 0 }, 1 / 60); m.actualizar(1 / 60); }
  chk("de la calle al cuarto por el porche, el hall y la puerta", j.y > 2200, `y=${j.y.toFixed(0)}`); }
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
