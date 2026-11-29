// node tests/rally.test.mjs — recorrido abierto de punta a punta (circuito6): salida, meta, sectores, IA
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador } from "../src/fisica.js";
import { Carrera } from "../src/carrera.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const mp = JSON.parse(readFileSync(new URL("../../juegos/carreras/assets/mapas/circuito6.json", import.meta.url))), m = new Mundo(mp), ini = mp.inicio, C = mp.carrera;
chk("mapa abierto, una sola 'vuelta'", C.abierto === true && C.vueltas === 1);
chk("salida y meta lejos una de otra", Math.hypot(C.puntos[0].x - C.puntos.at(-1).x, C.puntos[0].y - C.puntos.at(-1).y) > 10000);
const suelos = new Set(mp.salas.filter((s) => s.id[0] === "h").map((s) => s.tex.suelo + "|" + (s.tinte || ""))); chk("hierba cambia de sector", suelos.size >= 3, [...suelos].join(" "));
chk("la parrilla tiene suelo", C.parrilla.every((p) => m.suelo(p.x, p.y, 0) !== null));
{ const j0 = nuevoJugador(ini.x, ini.y, 0, ini.yaw), c0 = new Carrera(m, j0, C, () => {}), i0 = c0.info(); chk("HUD: recorrido abierto, empieza al 0 % y faltan ~3 km", i0.abierto && i0.progreso < 0.05 && i0.faltaKm > 2.5, `${(i0.progreso * 100).toFixed(0)} % · ${i0.faltaKm.toFixed(1)} km`); }
const jj = nuevoJugador(ini.x, ini.y, 0, ini.yaw), cr = new Carrera(m, jj, C, () => {}); cr.coches[0].ia = true;
let t = 0, aire = 0, fin = 0; const fueraDeMapa = new Set();
while (t < 600 && cr.coches.some((c) => !c.termino)) { cr.actualiza(1 / 60, { f: 1, s: 0 }); t += 1 / 60; for (const c of cr.coches) { if (c.j.aire) aire++; if (m.suelo(c.j.x, c.j.y, c.j.z + 60) === null) fueraDeMapa.add(c.nombre); } }
chk("todos llegan a la meta", cr.coches.every((c) => c.termino), cr.coches.map((c) => (c.termino || 0).toFixed(0)).join(" ") + " s");
chk("tiempo razonable (60–300 s)", cr.coches[0].termino > 60 && cr.coches[0].termino < 300, cr.coches[0].termino?.toFixed(0));
chk("nadie se sale del mapa", fueraDeMapa.size === 0, [...fueraDeMapa].join(","));
for (let i = 0; i < 60 * 10; i++) cr.actualiza(1 / 60, { f: 1, s: 0 });
chk("al terminar el progreso es 100 %", cr.info().progreso === 1 && cr.info().faltaKm === 0);
chk("clasificación de 6 con ganador distinto de los demás", new Set(cr.clasificacion().map((q) => q.pos)).size === 6);
chk("tras la meta la IA se queda quieta", cr.coches.every((c) => Math.hypot(c.j.vx, c.j.vy) < 60), cr.coches.map((c) => Math.hypot(c.j.vx, c.j.vy).toFixed(0)).join(" "));
// decorado: ni dentro de ninguna sala ni cerca de la pista
{ const d = C.decor || [], tipos = new Set(d.map((x) => x[0])); chk("hay decorado de los 3 sectores", ["arbol", "cactus", "edificio", "farola", "roca"].every((t) => tipos.has(t)), [...tipos].join(" "));
  const dentro = d.filter((x) => m.salaEn(x[1], x[2]) >= 0 && m.suelo(x[1], x[2], 0) !== null).length; chk("ninguna pieza dentro de la pista", dentro === 0, dentro); }
console.log(ok ? "TODO OK" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
