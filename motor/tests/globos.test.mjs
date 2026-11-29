// node tests/globos.test.mjs — los 40 globos de la isla (juegos/isla/assets/mapas/isla.js): salen, se revientan, se guardan y no vuelven
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador } from "../src/fisica.js";
import { Combate } from "../src/combate.js";
import { Juego } from "../src/juego.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const mapa = { salas: [{ id: "a", poligono: [[0, 0], [4096, 0], [4096, 4096], [0, 4096]], suelo: 40, techo: 900 }] };
const crea = (estado) => {
  const m = new Mundo(mapa), j = nuevoJugador(100, 100, 40); j.suelo = true; const c = new Combate(m, j, () => {}), avisos = [], errores = [];
  const host = { mundo: m, j, c, decir: async () => {}, elegir: async () => 0, aviso: (t) => avisos.push(t), irA: () => {}, sonido: () => {}, error: (e) => errores.push(String(e)) };
  const J = new Juego(host, estado); J.cargarMapa(mapa); J.ejecuta(readFileSync(new URL("../../juegos/isla/assets/mapas/isla.js", import.meta.url), "utf8"), "isla.js"); J.empezar();
  return { J, j, avisos, errores };
};
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const A = crea(); await esp(10);
const gl = A.J.cosas.filter((c) => /^globo\d+$/.test(c.id));
chk("sin errores al cargar el script", A.errores.length === 0, A.errores.join("|"));
chk("salen los 40 globos", gl.length === 40, gl.length);
chk("todos con forma globo y en el aire (z por encima del suelo)", gl.every((c) => c.forma === "globo" && c.z > 40 + 30), gl.map((c) => Math.round(c.z)).slice(0, 4).join(","));
const g0 = gl[0]; A.j.x = g0.x; A.j.y = g0.y; A.j.z = g0.z - 20; A.J.actualizar(0.016, A.j); await esp(10);
chk("al tocar uno se quita y se cuenta", A.J.cosas.filter((c) => /^globo/.test(c.id)).length === 39 && A.J.e.vars.globos.length === 1 && A.avisos.at(-1) === "Globos: 1/40", A.avisos.at(-1));
const B = crea(JSON.parse(JSON.stringify(A.J.e))); await esp(10);
chk("al volver a cargar no reaparece el reventado", B.J.cosas.filter((c) => /^globo/.test(c.id)).length === 39 && !B.J.cosas.some((c) => c.id === g0.id));
for (const c of [...B.J.cosas.filter((c) => /^globo/.test(c.id))]) { B.j.x = c.x; B.j.y = c.y; B.j.z = c.z - 20; B.J.actualizar(0.016, B.j); }
await esp(20);
chk("al reventar los 40 avisa «Isla limpia»", B.J.e.vars.globos.length === 40 && /Isla limpia/.test(B.avisos.at(-1)), B.avisos.at(-1));
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
