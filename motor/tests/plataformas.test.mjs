// node tests/plataformas.test.mjs — modo plataformas: coyote, salto recordado, altura variable, doble/triple salto, pisotón, huecos
import { Mundo } from "../src/mundo.js";
import { nuevoJugador, paso } from "../src/fisica.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const pl = (id, p, s) => ({ id, poligono: p, suelo: s, techo: 200, abierta: true, bordes: "libres" });
const m = new Mundo({ mundo: { fisica: "plataformas", vacio: "cae", abismo: -600 }, salas: [pl("a", R(0, 0, 400, 400), 0), pl("b", R(560, 0, 960, 400), 0), pl("c", R(0, 700, 400, 1100), 100)] });
const nuevo = () => { const j = nuevoJugador(200, 200, 0); j.suelo = true; return j; };
const ev = []; const evf = (k, v) => ev.push(k + (v ?? ""));
const corre = (j, n, inp = {}, dt = 1 / 60) => { for (let i = 0; i < n; i++) paso(j, m, { f: 0, s: 0, yaw: 0, ...inp }, dt, evf); };
let j = nuevo(); let zmax = 0; paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); for (let i = 0; i < 90; i++) { paso(j, m, { salto: true, yaw: 0 }, 1 / 60, evf); zmax = Math.max(zmax, j.z); }
chk("salto mantenido: altura ~90", zmax > 80 && zmax < 110, zmax.toFixed(0));
j = nuevo(); zmax = 0; paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); for (let i = 0; i < 90; i++) { paso(j, m, { salto: false, yaw: 0 }, 1 / 60, evf); zmax = Math.max(zmax, j.z); }
chk("salto corto soltando el botón: más bajo", zmax < 50 && zmax > 5, zmax.toFixed(0));
// doble salto
j = nuevo(); ev.length = 0; paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); corre(j, 30, { salto: true }); const z1 = j.z; paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); corre(j, 30, { salto: true });
chk("doble salto en el aire", ev.includes("salto3") && j.z > z1 - 5, ev.join(","));
// coyote: sale del borde y salta unos fotogramas después
j = nuevo(); j.x = 380; ev.length = 0; let n = 0; while (j.suelo && n++ < 200) paso(j, m, { f: 1, yaw: -Math.PI / 2 }, 1 / 60, evf); corre(j, 3, { f: 1, yaw: -Math.PI / 2 }); paso(j, m, { f: 1, yaw: -Math.PI / 2, salto: true, pulso: true }, 1 / 60, evf);
chk("coyote: salta justo después de salir del borde", ev.includes("salto0") && j.vz > 300, `x=${j.x.toFixed(0)} vz=${j.vz.toFixed(0)} ev=${ev.join(",")}`);
// triple salto: tres saltos seguidos al aterrizar
j = nuevo(); ev.length = 0; const picos = [];
for (let s = 0; s < 3; s++) { paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); let pk = 0; for (let i = 0; i < 200 && !(j.suelo && i > 5); i++) { paso(j, m, { salto: true, yaw: 0 }, 1 / 60, evf); pk = Math.max(pk, j.z); } picos.push(pk); }
chk("triple salto: cada salto más alto", picos[2] > picos[1] && picos[1] > picos[0], picos.map((p) => p.toFixed(0)).join(" < "));
// pisotón
j = nuevo(); ev.length = 0; paso(j, m, { salto: true, pulso: true, yaw: 0 }, 1 / 60, evf); corre(j, 15, { salto: true }); corre(j, 40, { pison: true });
chk("pisotón cae rápido y avisa al aterrizar", ev.includes("pison") && ev.some((e) => e.startsWith("pisoton")) && j.suelo, ev.join(","));
// huecos: cruzar el hueco de 160 con carrerilla
j = nuevo(); j.x = 150; ev.length = 0; let q = 0; while (j.x < 375 && q++ < 300) paso(j, m, { f: 1, yaw: -Math.PI / 2 }, 1 / 60, evf); paso(j, m, { f: 1, yaw: -Math.PI / 2, salto: true, pulso: true }, 1 / 60, evf); for (let i = 0; i < 80; i++) paso(j, m, { f: 1, yaw: -Math.PI / 2, salto: true }, 1 / 60, evf);
chk("salto con carrerilla cruza el hueco de 160", j.x > 560 && j.suelo && j.z === 0, `x=${j.x.toFixed(0)} z=${j.z.toFixed(0)}`);
j = nuevo(); j.x = 390; corre(j, 120, { f: 1, yaw: -Math.PI / 2 }); chk("sin saltar, se cae por el hueco", j.z < -100 && !j.suelo, j.z.toFixed(0));
// plataforma más alta (100) alcanzable con triple salto/doble
j = nuevo(); j.x = 200; j.y = 690; corre(j, 1); j.z = 0; j.suelo = false; j.vz = 0; chk("el mundo permite estar bajo una plataforma sin bloquear (vacío que cae)", m.bloqueaPaso(200, 640, 200, 650, 0) === null);
chk("la cara del personaje gira hacia donde se mueve", (() => { const k = nuevo(); corre(k, 30, { f: 1, yaw: 0 }); return Math.abs(Math.sin(k.cara)) < 0.1; })());
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
