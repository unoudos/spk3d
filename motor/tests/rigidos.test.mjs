// Física de cuerpos rígidos contra la geometría del mapa: node motor/tests/rigidos.test.mjs
import { Mundo } from "../src/mundo.js";
import { Rigidos } from "../src/rigidos.js";
let mal = 0;
const ok = (c, t) => { console.log((c ? "  ok  " : "  MAL ") + t); if (!c) mal++; };
const caja = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const lejos = { x: -5000, y: -5000, z: 0 };
function monta(mapa, cosa, sobre) {
  const m = new Mundo(mapa), c = { ...cosa, z: (m.suelo(cosa.x, cosa.y) ?? 0) + sobre }, r = new Rigidos(c.z - sobre, m), vivas = [c];
  r.crea(c);
  return { m, c, r, corre(seg) { let t0 = performance.now(); for (let t = 0; t < seg; t += 1 / 60) { m.actualizar(1 / 60, []); r.paso(1 / 60, vivas, lejos); } return (performance.now() - t0) / (seg * 60); } };
}
const bola = (x, y) => ({ id: "b", x, y, radio: 16 }), cubo = (x, y) => ({ id: "c", x, y, lado: 32 });

// dos salas con escalón: lo que baja se queda en el suelo de abajo
const escalon = { salas: [{ id: "alta", poligono: caja(0, 0, 200, 200), suelo: 80, techo: 400 }, { id: "baja", poligono: caja(200, 0, 600, 200), suelo: 0, techo: 400 }] };
let s = monta(escalon, cubo(100, 100), 16); s.r.empuja(s.c, 600, 0, 120); s.corre(4);
ok(s.c.x > 200 && Math.abs(s.c.z - 16) < 4, `cae del escalón al suelo de abajo (x ${s.c.x | 0}, z ${s.c.z | 0})`);
s = monta(escalon, bola(400, 100), 16); s.r.empuja(s.c, -400, 0, 0); s.corre(4);
ok(s.c.x > 200, `no atraviesa el escalón desde abajo (x ${s.c.x | 0})`);

// rampa: la bola rueda cuesta abajo sola
s = monta({ salas: [{ poligono: caja(0, 0, 800, 200), techo: 400, rampa: { de: [200, 100], a: [600, 100], z0: 120, z1: 0 } }] }, bola(300, 100), 16); s.corre(5);
ok(s.c.x > 600 && Math.abs(s.c.z - 16) < 4, `la bola baja la rampa (x ${s.c.x | 0}, z ${s.c.z | 0})`);

// sala en L (polígono no convexo)
s = monta({ salas: [{ poligono: [[0, 0], [400, 0], [400, 150], [150, 150], [150, 400], [0, 400]], techo: 300 }] }, cubo(75, 320), 116); s.corre(3);
ok(Math.abs(s.c.z - 16) < 3, `cae sobre el suelo de una sala en L (z ${s.c.z | 0})`);

// techo
s = monta({ salas: [{ poligono: caja(0, 0, 400, 400), techo: 120 }] }, bola(200, 200), 16); s.r.empuja(s.c, 0, 0, 900);
let alto = 0; for (let i = 0; i < 90; i++) { s.corre(1 / 60); alto = Math.max(alto, s.c.z); }
ok(alto < 120 && s.c.z < 104, `el techo para la bola (máximo z ${alto | 0})`);

// terreno
s = monta({ terreno: { celdas: 32, celda: 64, ruido: { semilla: 4, amplitud: 100, escala: 500 } } }, cubo(1000, 1000), 232);
const ms = s.corre(6), dz = s.c.z - s.m.suelo(s.c.x, s.c.y);
ok(dz > 6 && dz < 32, `se apoya en el terreno (a ${dz | 0} del suelo, ${ms.toFixed(2)} ms por paso)`);

// ascensor: sube lo que lleva encima
s = monta({ salas: [{ poligono: caja(0, 0, 200, 200), techo: 500, ascensor: { alto: 160, modo: "ciclo", pausa: 0.5 } }] }, cubo(100, 100), 16);
let max = 0; for (let i = 0; i < 400; i++) { s.corre(1 / 60); max = Math.max(max, s.c.z); }
ok(max > 150, `el ascensor lo sube (máximo z ${max | 0})`);

console.log(mal ? `${mal} MAL` : "TODO OK"); process.exit(mal ? 1 : 0);
