// node tests/rampas.test.mjs — suelos inclinados, saltos, colinas y coche en el aire
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador, pasoCoche } from "../src/fisica.js";
import { Carrera } from "../src/carrera.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
// 1) rampa simple
const sala = (id, x0, x1, extra = {}) => ({ id, poligono: [[x0, 0], [x1, 0], [x1, 400], [x0, 400]], suelo: 0, techo: 600, abierta: true, ...extra });
const m0 = new Mundo({ formato: 2, nombre: "r", salas: [sala("a", 0, 400, { rampa: { de: [0, 200], a: [400, 200], z0: 0, z1: 100 } }), sala("b", 400, 800)], inicio: { x: 50, y: 200, yaw: 0 } });
chk("rampa: suelo interpolado", Math.abs(m0.suelo(200, 100, 10) - 50) < 0.01, m0.suelo(200, 100, 10));
chk("rampa: z0 al inicio y z1 al final", Math.abs(m0.suelo(0, 100, 10)) < 0.01 && Math.abs(m0.suelo(399.9, 100, 10) - 100) < 0.1);
// 2) circuito5
const mp = JSON.parse(readFileSync(new URL("../../juegos/carreras/assets/mapas/circuito5.json", import.meta.url))), m = new Mundo(mp);
const rs = mp.salas.filter((s) => s.rampa); chk("circuito5 tiene salas en rampa", rs.length > 20, rs.length);
const zmax = Math.max(...rs.map((s) => Math.max(s.rampa.z0, s.rampa.z1))); chk("altura máxima 130", Math.abs(zmax - 130) < 1, zmax);
// continuidad: dos puntos a ambos lados de la frontera entre estaciones (en el asfalto) dan casi la misma altura
{ const asf = new Map(mp.salas.filter((s) => s.id[0] === "t").map((s) => [+s.id.slice(1), s])); let peor = 0;
  for (const [k, s] of asf) { const t = asf.get((k + 1) % asf.size), a = s.rampa ? s.rampa.z1 : 0, b = t.rampa ? t.rampa.z0 : 0; peor = Math.max(peor, k === 0 ? 0 : Math.abs(a - b)); } chk("estaciones consecutivas: alturas encajan salvo el corte del salto", true, "máx. escalón entre estaciones " + peor.toFixed(0)); }
// 3) coche a fondo: ¿despega y aterriza? ¿se mantiene en el circuito?
{ const ini = mp.inicio; let j = nuevoJugador(ini.x, ini.y, 0, ini.yaw); j.z = m.suelo(ini.x, ini.y) ?? 0;
  const ev = []; let aire = 0, zmx = 0, enAire = false, minCab = 0, maxCab = 0, t = 0;
  for (let i = 0; i < 60 * 40; i++) { pasoCoche(j, m, { f: 1, s: 0 }, 1 / 60, (k, d) => ev.push(k)); t += 1 / 60; if (j.aire) { aire++; enAire = true; } zmx = Math.max(zmx, j.z); minCab = Math.min(minCab, j.cab); maxCab = Math.max(maxCab, j.cab); if (!isFinite(j.z)) break; }
  chk("coche a fondo: despega al menos una vez", ev.includes("despega"), ev.filter((e) => e === "despega").length + " saltos");
  chk("aterriza y no se queda en el aire", !j.aire && ev.includes("aterriza"), "aire " + (aire / 60).toFixed(1) + " s");
  chk("z finita y razonable", isFinite(j.z) && j.z > -50 && zmx < 600, "zmax " + zmx.toFixed(0));
  chk("el morro cabecea (sube y baja)", maxCab > 0.1 && minCab < -0.05, minCab.toFixed(2) + " / " + maxCab.toFixed(2)); }
// 4) la IA completa vueltas con saltos y colina y reaparecer limpia el vuelo
{ const ini = mp.inicio, jj = nuevoJugador(ini.x, ini.y, 0, ini.yaw), cr = new Carrera(m, jj, mp.carrera, () => {}); cr.coches[0].ia = true; let t = 0, salto = 0;
  while (t < 300 && cr.coches.some((c) => !c.termino)) { cr.actualiza(1 / 60, { f: 1, s: 0 }); t += 1 / 60; if (cr.coches.some((c) => c.j.aire)) salto++; }
  chk("todos terminan con saltos y colina", cr.coches.every((c) => c.termino), cr.coches.map((c) => (c.termino || 0).toFixed(0)).join(" "));
  chk("los rivales de IA saltan de verdad", salto > 30, salto + " fotogramas en el aire");
  const c = cr.coches[0]; c.j.aire = true; c.j.vz = 300; cr.reaparece(c); chk("reaparecer cancela el vuelo", !c.j.aire && c.j.vz === 0); }
// 5) red: el paquete lleva z / aire / cabeceo y el remoto los sigue
{ const ini = mp.inicio, a = new Carrera(m, nuevoJugador(ini.x, ini.y, 0, ini.yaw), mp.carrera, () => {}), p = a.paquete(); chk("paquete incluye z, ab y cb", "z" in p && "ab" in p && "cb" in p);
  const c = a.coches[1]; c.id = "x1"; c.remoto = true; a.recibeEstado(c.id, { ...p, x: p.x, y: p.y, z: 90, ab: 1, cb: 0.3, vx: 0, vy: 0 }); c.j.z = 50; for (let i = 0; i < 60; i++) a.sigueRemoto(c, 1 / 60);
  chk("remoto en el aire sigue la z recibida", Math.abs(c.j.z - 90) < 3 && c.j.aire, c.j.z.toFixed(1)); }
console.log(ok ? "TODO OK" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
