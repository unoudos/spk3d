// node tests/osm.test.mjs — circuito desde datos tipo OpenStreetMap: se unen los tramos, se construye y 6 coches de IA dan la vuelta sin salirse
import { readFileSync } from "node:fs";
import { cadenaCircuito } from "../tools/osm_circuito.mjs";
import { construyePista } from "../tools/pista_lib.mjs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador } from "../src/fisica.js";
import { Carrera } from "../src/carrera.js";
let ok = true; const chk = (n, c, x = "") => { console.log((c ? "OK  " : "FALLA ") + n + (x !== "" ? "  → " + x : "")); if (!c) ok = false; };
const datos = JSON.parse(readFileSync(new URL("./osm_fixture.json", import.meta.url))), ways = datos.elements;
const cad = cadenaCircuito(ways);
chk("los 3 tramos del circuito se unen en un bucle cerrado (sin la calle de boxes)", cad[0].cerrada && cad[0].c.length > 590, `${cad[0].c.length} puntos, ${cad.length} trazados`);
const lat0 = 41.57, kx = Math.cos(lat0 * Math.PI / 180) * 111320 * 31, ky = 110574 * 31, P = cad[0].c.slice(0, -1).map((p) => [(p[0] - 2.26) * kx + 6000, (p[1] - lat0) * ky + 6000]);
const { mapa, info } = construyePista({ id: "t", titulo: "T", puntos: P, vueltas: 1, atribucion: "x" });
chk("circuito generado", mapa.salas.length > 500 && info.longitud > 100000, `${mapa.salas.length} salas, ${(info.longitud / 31 / 1000).toFixed(2)} km`);
const m = new Mundo(mapa), ini = mapa.inicio, j = nuevoJugador(ini.x, ini.y, 0, ini.yaw), cr = new Carrera(m, j, mapa.carrera, () => {}); cr.coches[0].ia = true;
chk("parrilla sobre el asfalto", cr.coches.every((c) => m.suelo(c.j.x, c.j.y, c.j.z) !== null) && cr.coches.length === 6);
let t = 0, fuera = 0; while (t < 500 && cr.coches.some((c) => !c.termino)) { cr.actualiza(1 / 60, { f: 1, s: 0 }); t += 1 / 60; for (const c of cr.coches) if (m.suelo(c.j.x, c.j.y, c.j.z) === null) fuera++; }
chk("todos terminan la vuelta", cr.coches.every((c) => c.termino), cr.coches.map((c) => (c.termino || 0).toFixed(0)).join(" ") + " s");
chk("nadie sale del circuito", fuera === 0, fuera);
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
