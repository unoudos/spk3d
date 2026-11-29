// Pruebas del núcleo (node tests/nucleo.test.mjs): mundo híbrido, terreno y física.
import { Mundo, ALTO, ESCALON } from "../src/mundo.js";
import { Terreno } from "../src/terreno.js";
import { nuevoJugador, paso, C, velocidad } from "../src/fisica.js";

let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ───── Arena de salas (sin terreno) ─────
const arena = new Mundo({ nombre: "arena", mundo: { fisica: "q3" }, salas: [
  { id: "a", poligono: rect(0, 0, 1600, 1000), suelo: 0, techo: 640 },
  { id: "p", poligono: rect(1600, 0, 2000, 1000), suelo: 192, techo: 640 },
  { id: "e0", poligono: rect(0, 1000, 400, 1100), suelo: 24, techo: 640 },
  { id: "e1", poligono: rect(0, 1100, 400, 1200), suelo: 48, techo: 640 },
] });
chk("las salas vecinas se unen (aristas con vecino)", arena.aristas.filter((a) => a.vec >= 0).length >= 6, arena.aristas.filter((a) => a.vec >= 0).length);
chk("una sala pequeña en el lado de otra grande parte su pared", arena.aristas.filter((a) => a.sala === 0 && a.ay === 1000 && a.by === 1000).length >= 2);
chk("suelo de la arena = 0 y de la plataforma = 192", arena.suelo(800, 500) === 0 && arena.suelo(1800, 500) === 192);
chk("fuera de todo es vacío (null)", arena.suelo(-500, 500) === null);
chk("la plataforma alta (192) bloquea desde el suelo", arena.bloqueaPaso(1590, 500, 1605, 500, 0) !== null);
chk("un escalón de 24 se sube", arena.bloqueaPaso(200, 995, 200, 1005, 0) === null);
chk("la plataforma se puede entrar saltando (z=180)", arena.bloqueaPaso(1590, 500, 1605, 500, 180) === null);
chk("pared exterior bloquea", arena.bloqueaPaso(5, 500, -10, 500, 0) !== null);
chk("el rayo choca con la pared exterior", arena.rayo(100, 500, 30, -500, 500, 30) < 0.3);
chk("el rayo no choca dentro de una sala vacía", arena.rayo(100, 500, 30, 1500, 500, 30) === 1);
chk("el rayo hacia arriba choca con el techo (640)", arena.rayo(500, 500, 30, 500, 500, 900) < 0.75);
chk("el rayo sobre la plataforma baja choca con la pared del escalón alto", arena.rayo(1000, 500, 100, 1900, 500, 100) < 0.8);

// ───── Física Q3 en la arena ─────
let j = nuevoJugador(200, 500, 0); j.suelo = true;
for (let i = 0; i < 90; i++) paso(j, arena, { f: 1, s: 0, yaw: -Math.PI / 2, pitch: 0 }, 1 / 60);
chk("correr recto: 320 u/s", Math.abs(velocidad(j) - 320) < 1, velocidad(j).toFixed(1));
for (let i = 0; i < 90; i++) paso(j, arena, { f: 0, s: 0, yaw: -Math.PI / 2 }, 1 / 60);
chk("soltar teclas: frena a 0", velocidad(j) < 0.5, velocidad(j).toFixed(1));
j = nuevoJugador(300, 500, 0); j.suelo = true; let vmax = 0, yaw = 0;
for (let i = 0; i < 60 * 6; i++) { if (!j.suelo) yaw -= 0.012; paso(j, arena, { f: 1, s: 1, yaw, salto: true }, 1 / 60); vmax = Math.max(vmax, velocidad(j)); if (j.x > 1500 || j.y > 900 || j.y < 100 || j.x < 100) { j.x = 300; j.y = 500; } }
chk("strafe-jump con autosalto supera los 320 u/s", vmax > 330, vmax.toFixed(0));
j = nuevoJugador(800, 940, 0); j.suelo = true; j.vx = 250; j.vy = 250;
for (let i = 0; i < 20; i++) paso(j, arena, { f: 0, s: 0, yaw: 0 }, 1 / 60);
chk("contra la pared norte desliza (x avanza, y no atraviesa)", j.x > 810 && j.y < 1000, `x=${j.x.toFixed(0)} y=${j.y.toFixed(0)}`);
j = nuevoJugador(1200, 500, 0); j.vx = 482; j.vz = 600; j.suelo = false; let t = 0;
for (; t < 300 && !j.suelo; t++) paso(j, arena, { f: 0, s: 0, yaw: 0 }, 1 / 60);
chk("plataforma de salto: aterriza sobre la plataforma alta", j.suelo && j.x > 1650 && j.x < 1800 && Math.abs(j.z - 192) < 0.01, `x=${j.x.toFixed(0)} z=${j.z.toFixed(0)} t=${(t / 60).toFixed(2)}s`);
// techo: al saltar no atraviesa
j = nuevoJugador(500, 500, 0); j.suelo = true; j.vz = 5000; j.suelo = false; for (let i = 0; i < 30; i++) paso(j, arena, { f: 0, s: 0, yaw: 0 }, 1 / 60);
chk("el techo detiene la cabeza (z ≤ 640−56)", j.z <= 640 - ALTO + 0.01, j.z.toFixed(1));
// subir escalones andando
j = nuevoJugador(200, 980, 0); j.suelo = true; for (let i = 0; i < 90; i++) paso(j, arena, { f: 1, s: 0, yaw: 0 }, 1 / 60);
chk("sube los escalones de 24 en 24 andando", j.z >= 48 - 0.01, "z=" + j.z.toFixed(0));

// ───── Terreno + casa ─────
const T = new Terreno({ x0: 0, y0: 0, celda: 10, n: 4, alturas: new Float32Array(25).map((_, i) => (i % 5) * 10), mar: -1e9 });
chk("terreno: interpolación bilineal", Math.abs(T.altura(15, 20) - 15) < 1e-6 && T.altura(-5, 0) === null, T.altura(15, 20));
const mapaIsla = { nombre: "isla", mundo: { fisica: "q3", vuelo: true }, terreno: { celdas: 128, celda: 32, ruido: { semilla: 7, amplitud: 120, escala: 700 }, isla: { borde: 0.6 }, mar: -20 },
  salas: [{ id: "casa", poligono: rect(1900, 1900, 2100, 2100), suelo: 60, techo: 316, bordes: "paredes" }, { id: "porche", poligono: rect(2100, 1980, 2160, 2020), suelo: 60, techo: 316, abierta: true, bordes: "libres" }] };
const isla = new Mundo(mapaIsla), T2 = isla.terreno;
chk("isla: el centro está por encima del mar y el borde por debajo", T2.altura(2048, 2048) > -20 && T2.altura(10, 10) < -20, `${T2.altura(2048, 2048).toFixed(0)} / ${T2.altura(10, 10).toFixed(0)}`);
chk("la casa aplana el terreno bajo ella (suelo−2)", Math.abs(T2.altura(2000, 2000) - 58) < 3, T2.altura(2000, 2000).toFixed(1));
chk("dentro de la casa el suelo es el de la sala", isla.suelo(2000, 2000) === 60);
chk("el techo de la casa es suelo para quien vuela encima", isla.suelo(2000, 2000, 330) === 316);
chk("terreno determinista (misma semilla = mismas alturas)", new Mundo(mapaIsla).terreno.altura(1000, 1000) === T2.altura(1000, 1000));
// caminar por el terreno hasta la casa por el porche
j = nuevoJugador(2300, 2000, T2.altura(2300, 2000)); j.suelo = true;
for (let i = 0; i < 140; i++) paso(j, isla, { f: 1, s: 0, yaw: Math.PI / 2 }, 1 / 60);     // yaw=+90° → hacia −x? comprobamos dirección real abajo
chk("anda por el terreno sin atravesar el vacío", isla.suelo(j.x, j.y) !== null && j.suelo, `x=${j.x.toFixed(0)} y=${j.y.toFixed(0)} z=${j.z.toFixed(1)}`);
j = nuevoJugador(2300, 2000, T2.altura(2300, 2000)); j.suelo = true;
for (let i = 0; i < 160; i++) paso(j, isla, { f: 1, s: 0, yaw: Math.PI / 2 }, 1 / 60);
chk("entra en la casa por el porche (x < 2100)", j.x < 2100 && isla.salaEn(j.x, j.y) === 0, `x=${j.x.toFixed(0)} sala=${isla.salaEn(j.x, j.y)}`);
// pared de la casa desde fuera: por un lado sin puerta no entra
j = nuevoJugador(2000, 2300, T2.altura(2000, 2300)); j.suelo = true;
for (let i = 0; i < 160; i++) paso(j, isla, { f: 1, s: 0, yaw: Math.PI }, 1 / 60);                // yaw=π → hacia −y
chk("la pared de la casa lo detiene desde fuera", j.y > 2100 && isla.salaEn(j.x, j.y) < 0, `y=${j.y.toFixed(0)}`);
// mar profundo bloquea al caminar
j = nuevoJugador(2400, 2400, T2.altura(2400, 2400)); j.suelo = true; const x0m = j.y; for (let i = 0; i < 60 * 40; i++) paso(j, isla, { f: 1, s: 0, yaw: 0 }, 1 / 60);   // hacia +y
chk("caminando se llega hasta la orilla y no se entra en el mar profundo", T2.altura(j.x, j.y) >= -28 && j.y - x0m > 100, `y=${j.y.toFixed(0)} h=${T2.altura(j.x, j.y).toFixed(0)}`);
// pendientes: 45° o menos se sube andando, más empinado no
const rampa = (k) => { const m = new Mundo({ nombre: "r", mundo: { fisica: "q3" }, terreno: { celdas: 20, celda: 10 }, salas: [] }); const H = new Float32Array(21 * 21); for (let jj = 0; jj < 21; jj++) for (let ii = 0; ii < 21; ii++) H[jj * 21 + ii] = ii * 10 * k; m.terreno.alturas = H; return m; };
for (const [k, esp, nom] of [[0.5, true, "suave (27°)"], [2.5, false, "empinada (68°)"]]) {
  const m = rampa(k); j = nuevoJugador(20, 100, 0); j.suelo = true; for (let i = 0; i < 120; i++) paso(j, m, { f: 1, s: 0, yaw: -Math.PI / 2 }, 1 / 60);
  chk("cuesta " + nom + (esp ? ": se sube" : ": no se sube"), esp ? j.x > 150 : j.x < 60, `x=${j.x.toFixed(0)} z=${j.z.toFixed(0)}`);
}
// vuelo: despegar, cruzar sobre la casa, aterrizar encima del tejado
j = nuevoJugador(1800, 2000, T2.altura(1800, 2000)); j.suelo = true; j.vuela = true;
for (let i = 0; i < 120; i++) paso(j, isla, { f: 0, s: 0, yaw: Math.PI / 2, subir: 1 }, 1 / 60);
chk("volando se sube (z crece)", j.z > T2.altura(1800, 2000) + 200, j.z.toFixed(0));
for (let i = 0; i < 400; i++) paso(j, isla, { f: 1, s: 0, yaw: Math.PI / 2, pitch: 0, subir: 0 }, 1 / 60);
chk("volando cruza por encima de la casa (la pared no lo para si z>316)", j.x < 1900 || j.x > 2100 || j.z >= 316 - 1, `x=${j.x.toFixed(0)} z=${j.z.toFixed(0)}`);

// ───── doble salto y esquiva (q3) ─────
{ const j = nuevoJugador(500, 500, 0); j.suelo = true; const ev = [], I = (o) => ({ f: 0, s: 0, yaw: 0, pitch: 0, ...o });
  paso(j, arena, I({ pulso: true, salto: true }), 1 / 60, (k) => ev.push(k)); for (let i = 0; i < 10; i++) paso(j, arena, I({}), 1 / 60, (k) => ev.push(k));
  const v1 = j.vz; paso(j, arena, I({ pulso: true, salto: true }), 1 / 60, (k) => ev.push(k)); chk("segundo salto en el aire sube de nuevo", ev.includes("salto2") && j.vz > v1, `vz ${v1.toFixed(0)} → ${j.vz.toFixed(0)}`);
  const v2 = j.vz; paso(j, arena, I({ pulso: true }), 1 / 60, (k) => ev.push(k)); chk("no hay un tercer salto", j.vz < v2);
  for (let i = 0; i < 200; i++) paso(j, arena, I({}), 1 / 60); chk("al aterrizar se recupera el doble salto", j.suelo && j.dsal === false);
  j.vx = j.vy = 0; const x0 = j.x, y0 = j.y; paso(j, arena, I({ esq: { f: 0, s: 1 } }), 1 / 60, (k) => ev.push(k)); for (let i = 0; i < 20; i++) paso(j, arena, I({}), 1 / 60);
  chk("esquiva: impulso lateral rápido", ev.includes("esquiva") && Math.hypot(j.x - x0, j.y - y0) > 80, Math.hypot(j.x - x0, j.y - y0).toFixed(0));
  chk("la esquiva tiene enfriamiento", j.tEsq > 0, j.tEsq.toFixed(2)); }

// ───── ascensor ─────
{ const m = new Mundo({ nombre: "asc", mundo: { fisica: "q3" }, salas: [
    { id: "a", poligono: rect(0, 0, 400, 400), suelo: 0, techo: 640 },
    { id: "lift", poligono: rect(400, 100, 500, 200), suelo: 0, techo: 640, ascensor: { alto: 96, vel: 100, pausa: 1 } },
    { id: "b", poligono: rect(500, 0, 900, 400), suelo: 96, techo: 640 } ] });
  const j = nuevoJugador(300, 150, 0); j.suelo = true; const I = (o) => ({ f: 0, s: 0, yaw: 0, pitch: 0, ...o });
  const anda = (n, o) => { for (let i = 0; i < n; i++) { paso(j, m, I(o), 1 / 60); m.actualizar(1 / 60, [j]); } };
  anda(120, { f: 1, yaw: -Math.PI / 2 }); chk("entrando andando al ascensor (a nivel del suelo) te sube hasta la plataforma", j.x > 500 && j.z >= 96, `x=${j.x.toFixed(0)}`);
  const j2 = nuevoJugador(450, 150, 0); j2.suelo = true; for (let i = 0; i < 40; i++) { paso(j2, m, I({}), 1 / 60); m.actualizar(1 / 60, [j2]); }
  chk("al subirte, el ascensor sube y te lleva con él", j2.z > 30 && j2.suelo, `z=${j2.z.toFixed(0)}`);
  for (let i = 0; i < 80; i++) { paso(j2, m, I({}), 1 / 60); m.actualizar(1 / 60, [j2]); } chk("llega arriba y espera mientras estés encima", Math.abs(j2.z - 96) < 1, `z=${j2.z.toFixed(0)}`);
  for (let i = 0; i < 90; i++) { paso(j2, m, I({ f: 1, yaw: -Math.PI / 2 }), 1 / 60); m.actualizar(1 / 60, [j2]); } chk("desde arriba puedes pasar a la plataforma alta", j2.x > 505 && j2.z >= 96, `x=${j2.x.toFixed(0)} z=${j2.z.toFixed(0)}`);
  for (let i = 0; i < 300; i++) m.actualizar(1 / 60, [j2]); chk("sin nadie, el ascensor vuelve a bajar", m.salas[1].suelo === 0, m.salas[1].suelo); }

// ───── teletransporte ─────
{ const m = new Mundo({ nombre: "tp", mundo: { fisica: "q3" }, salas: [{ id: "a", poligono: rect(0, 0, 800, 400), suelo: 0, techo: 640 }, { id: "b", poligono: rect(800, 0, 1200, 400), suelo: 96, techo: 640 }] });
  const lista = [{ x: 100, y: 100, radio: 40, a: { x: 1000, y: 200, yaw: 1 } }], j = nuevoJugador(100, 110, 0); const t = m.tele(j, lista);
  chk("pisar un teletransporte te lleva al destino (a su altura)", t && j.x === 1000 && j.y === 200 && j.z === 96, `${j.x},${j.y},${j.z}`);
  chk("enfriamiento: no rebota al instante", m.tele(Object.assign(j, { x: 100, y: 110, z: 0 }), lista) === null && j.x === 100); }
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
