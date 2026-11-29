// node tests/objetos.test.mjs — plátano y mancha de aceite
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador, pasoCoche } from "../src/fisica.js";
import { Carrera } from "../src/carrera.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const mp = JSON.parse(readFileSync(new URL("../../juegos/carreras/assets/mapas/circuito.json", import.meta.url))), m = new Mundo(mp), ini = mp.inicio;
// 1) física: con aceite el coche patina (la velocidad se desvía del rumbo) y acelera menos
const desvio = (aceite) => { const j = nuevoJugador(ini.x, ini.y, 0, ini.yaw); j.z = m.suelo(ini.x, ini.y) ?? 0; for (let i = 0; i < 40; i++) pasoCoche(j, m, { f: 1, s: 0 }, 1 / 60); for (let i = 0; i < 20; i++) pasoCoche(j, m, { f: 1, s: 1, aceite }, 1 / 60);
  const fx = -Math.sin(j.yaw), fy = Math.cos(j.yaw), v = Math.hypot(j.vx, j.vy) || 1; return Math.acos(Math.max(-1, Math.min(1, (j.vx * fx + j.vy * fy) / v))); };
const d0 = desvio(false), d1 = desvio(true); chk("con aceite derrapa mucho más", d1 > d0 * 2 && d1 > 0.15, `${d0.toFixed(2)} → ${d1.toFixed(2)} rad`);
// 2) carrera: soltar aceite, pasar por encima, no se gasta, caduca; el plátano sigue siendo de un solo uso
const jj = nuevoJugador(ini.x, ini.y, 0, ini.yaw), cr = new Carrera(m, jj, mp.carrera, () => {}), ev = []; cr.emite = (e) => ev.push(e); cr.estado = "carrera";
const A = cr.coches[0], B = cr.coches[1]; A.item = "aceite"; A.j.vx = 0; A.j.vy = 0; cr.usa(A);
const ac = cr.obj.find((o) => o.tipo === "aceite"); chk("el aceite se suelta detrás y se anuncia por red", !!ac && ev.some((e) => e.k === "banana" && e.tipo === "aceite"));
B.j.x = ac.x; B.j.y = ac.y; B.ia = false; cr.objetos(1 / 60); chk("quien lo pisa queda marcado como patinando", B.aceite > 0);
chk("la mancha sigue ahí tras pisarla", cr.obj.includes(ac) && ac.vivo);
ac.edad = 26; cr.objetos(1 / 60); chk("a los 25 s desaparece", !cr.obj.includes(ac));
A.item = "banana"; cr.usa(A); const bn = cr.obj.find((o) => o.tipo === "banana"); B.j.x = bn.x; B.j.y = bn.y; B.giro = 0; B.inmune = 0; B.termino = null; bn.edad = 2; cr.objetos(1 / 60); chk("el plátano hace girar y se gasta", B.giro > 0 && !cr.obj.includes(bn));
// 3) un remoto recibe el tipo
cr.recibeEvento(A.id, { k: "banana", id: "z-1", x: 5, y: 5, por: A.id, tipo: "aceite" }); chk("el evento remoto conserva el tipo", cr.obj.some((o) => o.id === "z-1" && o.tipo === "aceite"));
console.log(ok ? "TODO OK" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
