// node tests/carrera.test.mjs — coche (física arcade) y carrera: cuenta atrás, vueltas, rivales con IA
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { nuevoJugador, pasoCoche } from "../src/fisica.js";
import { Carrera } from "../src/carrera.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const mp = JSON.parse(readFileSync(new URL("../../juegos/carreras/assets/mapas/circuito.json", import.meta.url))), m = new Mundo(mp), ini = mp.inicio;
// 1) acelerar, girar y chocar
let j = nuevoJugador(ini.x, ini.y, 0, ini.yaw); j.z = m.suelo(ini.x, ini.y) ?? 0;
for (let i = 0; i < 40; i++) pasoCoche(j, m, { f: 1, s: 0 }, 1 / 60);
chk("acelera hasta >35 km/h en 0,7 s", j.vf / 31 * 3.6 > 35, (j.vf / 31 * 3.6).toFixed(0) + " km/h");
const y0 = j.yaw; for (let i = 0; i < 30; i++) pasoCoche(j, m, { f: 1, s: 1 }, 1 / 60); chk("volante a la derecha: el rumbo baja", j.yaw < y0 - 0.1, (j.yaw - y0).toFixed(2));
j = nuevoJugador(ini.x, ini.y, 0, ini.yaw); j.z = 0; for (let i = 0; i < 60 * 15; i++) pasoCoche(j, m, { f: 1, s: 0.15 }, 1 / 60);
chk("contra el muro no sale del circuito", m.suelo(j.x, j.y, j.z) !== null, `x=${j.x.toFixed(0)} y=${j.y.toFixed(0)}`);
j = nuevoJugador(ini.x, ini.y, 0, ini.yaw); for (let i = 0; i < 60; i++) pasoCoche(j, m, { f: 1, s: 0 }, 1 / 60); for (let i = 0; i < 90; i++) pasoCoche(j, m, { f: -1, s: 0 }, 1 / 60); chk("frena y marcha atrás", j.vf < 0, j.vf.toFixed(0));
// 2) carrera completa: el "jugador" lo lleva la IA y todos terminan las 3 vueltas
{ const jj = nuevoJugador(ini.x, ini.y, 0, ini.yaw), ev = [], cr = new Carrera(m, jj, mp.carrera, (k, d) => ev.push(k + ":" + d)); cr.coches[0].ia = true;
  chk("6 coches en parrilla", cr.coches.length === 6);
  for (let i = 0; i < 60 * 2; i++) cr.actualiza(1 / 60, { f: 1, s: 0 }); chk("durante la cuenta atrás nadie se mueve", cr.estado === "cuenta" || cr.coches.every((c) => Math.hypot(c.j.vx, c.j.vy) < 400), cr.estado);
  let t = 0; while (t < 400 && cr.coches.some((c) => !c.termino)) { cr.actualiza(1 / 60, { f: 1, s: 0 }); t += 1 / 60; }
  chk("todos terminan 3 vueltas", cr.coches.every((c) => c.termino), cr.coches.map((c) => (c.termino || 0).toFixed(0)).join(" "));
  chk("tiempo de vuelta razonable (20–70 s)", cr.coches[0].mejor > 20 && cr.coches[0].mejor < 70, cr.coches[0].mejor.toFixed(1));
  chk("anuncios 3,2,1 y ¡YA!", ["anuncio:3", "anuncio:2", "anuncio:1", "anuncio:¡YA!"].every((e) => ev.includes(e)), ev.slice(0, 6).join(" "));
  { const cl = cr.clasificacion(); chk("clasificación de los 6, ordenada", cl.length === 6 && cl.every((q, i) => q.pos === i + 1) && cl.some((q) => q.tuyo)); }
  chk("posición válida", cr.posicion() >= 1 && cr.posicion() <= 6);
}
// 3) superficies: hierba y piano frenan
{ let sup0; const top = (x, y, yaw) => { sup0 = undefined; const j = nuevoJugador(x, y, 0, yaw); j.z = 0; let v = 0; for (let i = 0; i < 90; i++) { pasoCoche(j, m, { f: 1, s: 0 }, 1 / 60); v = Math.max(v, j.vf || 0); if (i < 20 && j.sup !== undefined) sup0 ||= j.sup; } return { v, sup: sup0 }; };
  const c0 = mp.carrera.ruta[0], c1 = mp.carrera.ruta[1], yaw = Math.atan2(-(c1[0] - c0[0]), c1[1] - c0[1]);
  const R = mp.carrera.ruta[48], R2 = mp.carrera.ruta[49], yw = Math.atan2(-(R2[0] - R[0]), R2[1] - R[1]);
  const nx = (R2[1] - R[1]), ny = -(R2[0] - R[0]), l = Math.hypot(nx, ny);
  const en = (o, t0, T) => { const q = nuevoJugador(R[0] + nx / l * o, R[1] + ny / l * o, 0, yw); q.z = 0; q.tSup = t0; q.vx = -Math.sin(yw) * 900; q.vy = Math.cos(yw) * 900; for (let i = 0; i < Math.round(T * 60); i++) pasoCoche(q, m, { f: 1, s: 0 }, 1 / 60); return { v: q.vf, sup: q.sup }; };
  const ca = en(0, 0, 0.3), g0 = en(400, 0, 0.1), g3 = en(400, 3, 0.5), p0 = en(215, 0, 0.05), p3 = en(215, 3, 0.2);
  chk("asfalto detectado", ca.sup === "asfalto" && ca.v > 850, ca.v.toFixed(0));
  chk("hierba al entrar: apenas frena (progresivo)", g0.sup === "hierba" && g0.v > 850, g0.v.toFixed(0));
  chk("hierba tras 3 s seguidos: frena bastante", g3.sup === "hierba" && g3.v < 800, g3.v.toFixed(0));
  chk("piano al cruzarlo: roce suave", p0.sup === "piano" && p0.v > 840, p0.v.toFixed(0));
  chk("piano si te quedas encima: frena más", p3.sup === "piano" && p3.v < p0.v - 40, p3.v.toFixed(0));
}
// 4) objetos, choques y sentido contrario
{ const mk = () => { const jj = nuevoJugador(ini.x, ini.y, 0, ini.yaw), ev = [], cr = new Carrera(m, jj, mp.carrera, (k, d) => ev.push(k + ":" + d), () => 0.99); cr.estado = "carrera"; return { cr, ev, jj }; };
  let { cr, ev } = mk(); const a = cr.coches[0], b = cr.coches[1]; b.j.x = a.j.x + 8; b.j.y = a.j.y + 5; for (let i = 0; i < 30; i++) cr.choca(a.j, b.j);
  chk("dos coches solapados se separan (no se atraviesan)", Math.hypot(a.j.x - b.j.x, a.j.y - b.j.y) > 40, Math.hypot(a.j.x - b.j.x, a.j.y - b.j.y).toFixed(0));
  ({ cr, ev } = mk()); const p = cr.coches[0], k0 = cr.cajas[0]; p.j.x = k0.x; p.j.y = k0.y; cr.objetos(0.016);
  chk("al pasar por una caja se coge un objeto", !!p.item && !k0.vivo, p.item);
  p.item = "turbo"; const v0 = (() => { const q = nuevoJugador(ini.x, ini.y, 0, ini.yaw); for (let i = 0; i < 90; i++) pasoCoche(q, m, { f: 1, s: 0 }, 1 / 60); return q.vf; })(); const q = nuevoJugador(ini.x, ini.y, 0, ini.yaw); for (let i = 0; i < 90; i++) pasoCoche(q, m, { f: 1, s: 0, turbo: true }, 1 / 60);
  chk("turbo: más velocidad", q.vf > v0 * 1.25, `${v0.toFixed(0)} → ${q.vf.toFixed(0)}`);
  ({ cr, ev } = mk()); const v = cr.coches[1]; cr.coches[0].item = "banana"; cr.usa(cr.coches[0]); const ba = cr.obj[0]; v.j.x = ba.x; v.j.y = ba.y; cr.objetos(0.016);
  chk("plátano: el coche que lo pisa derrapa", v.giro > 0 && cr.obj.length === 0, v.giro);
  ({ cr, ev } = mk()); const t = cr.coches[2]; t.prog = 5; cr.coches[0].prog = 1; cr.coches[0].item = "misil"; cr.usa(cr.coches[0]); chk("misil: apunta al coche de delante", cr.misiles.length === 1 && cr.misiles[0].obj !== null);
  const mi = cr.misiles[0], ob = mi.obj; for (let i = 0; i < 400 && cr.misiles.length; i++) cr.objetos(1 / 60); chk("misil: acaba golpeando", ob.giro > 0, ob.giro);
  ({ cr, ev } = mk()); cr.estado = "carrera"; const pj = cr.coches[0], R0 = mp.carrera.ruta; const i0 = 40, n0 = R0[i0], n1 = R0[(i0 + 1) % R0.length]; pj.j.x = n0[0]; pj.j.y = n0[1]; pj.j.yaw = Math.atan2(n1[0] - n0[0], -(n1[1] - n0[1]));
  for (let i = 0; i < 150; i++) cr.actualiza(1 / 60, { f: 1, s: 0 }); chk("sentido contrario detectado", cr.info().contra, pj.contra.toFixed(2));
  ({ cr, ev } = mk()); cr.estado = "carrera"; for (let i = 0; i < 150; i++) cr.actualiza(1 / 60, { f: 1, s: 0 }); chk("sentido correcto: sin aviso", !cr.info().contra);
}
// 5) en red: dos Carrera conectadas entre sí (sin IA; estado, cajas, plátanos y misiles se reflejan)
{ const orden = [1, 2], nombres = { 1: "Ana", 2: "Beto" }, jA = nuevoJugador(0, 0, 0, 0), jB = nuevoJugador(0, 0, 0, 0), evA = [], evB = [];
  const A = new Carrera(m, jA, mp.carrera, (k, d) => evA.push(k + ":" + d), () => 0.99, { yo: 1, orden, nombres }), B = new Carrera(m, jB, mp.carrera, (k, d) => evB.push(k + ":" + d), () => 0.99, { yo: 2, orden, nombres });
  A.emite = (e) => B.recibeEvento(1, e); B.emite = (e) => A.recibeEvento(2, e);
  chk("en red: 2 coches, sin rivales de IA, cada uno en su hueco", A.coches.length === 2 && B.coches.length === 2 && A.coches[1].remoto && Math.hypot(jA.x - jB.x, jA.y - jB.y) > 50, `${A.coches[1].nombre}/${B.coches[1].nombre}`);
  A.cuenta = B.cuenta = 0.01; A.actualiza(0.02, { f: 0, s: 0 }); B.actualiza(0.02, { f: 0, s: 0 });
  const xa0 = jA.x; for (let i = 0; i < 120; i++) { A.actualiza(1 / 60, { f: 1, s: 0 }); B.actualiza(1 / 60, { f: 0, s: 0 }); if (i % 3 === 0) B.recibeEstado(1, A.paquete()); }
  chk("el coche de A se ve moverse en B (interpolado)", Math.hypot(B.coches[1].j.x - xa0, B.coches[1].j.y - A.coches[0].j.y) < 400 && Math.hypot(B.coches[1].j.x - jA.x, B.coches[1].j.y - jA.y) < 120 && Math.hypot(jA.vx, jA.vy) > 200, `${Math.hypot(B.coches[1].j.x - jA.x, B.coches[1].j.y - jA.y).toFixed(0)} u de diferencia`);
  const k0 = A.cajas[3]; jA.x = k0.x; jA.y = k0.y; A.objetos(0.016); chk("la caja que coge A desaparece también en B", !k0.vivo && !B.cajas[3].vivo);
  A.coches[0].item = "banana"; A.usa(A.coches[0]); chk("el plátano de A aparece en B", B.obj.length === 1 && B.obj[0].id === A.obj[0].id);
  jB.x = B.obj[0].x; jB.y = B.obj[0].y; B.objetos(0.016); A.objetos(0.016); chk("B lo pisa: derrapa, y desaparece en A", B.coches[0].giro > 0 && A.obj.length === 0 && B.obj.length === 0);
  A.coches[0].item = "misil"; A.coches[1].prog = 99; A.coches[0].prog = 1; A.usa(A.coches[0]); chk("el misil de A llega a B y apunta a B", B.misiles.length === 1 && B.misiles[0].obj === B.coches[0], B.misiles.length);
  B.coches[0].giro = 0; B.coches[0].inmune = 0; jB.x = B.misiles[0].x + 30; jB.y = B.misiles[0].y; B.objetos(0.016); chk("el misil golpea a B y se retira en A", B.coches[0].giro > 0 && A.misiles.length === 0);
  B.quita(1); chk("si un jugador se va, deja de contar", B.info().total === 1);
}
// 6) en red con rivales de IA: el anfitrión los lleva, el otro los ve; si cambia el anfitrión, se traspasan
{ const orden = [1, 2], nombres = { 1: "Ana", 2: "Beto" }, jA = nuevoJugador(0, 0, 0, 0), jB = nuevoJugador(0, 0, 0, 0);
  const A = new Carrera(m, jA, mp.carrera, () => {}, () => 0.99, { yo: 1, orden, nombres, ias: 4, soyHost: true }), B = new Carrera(m, jB, mp.carrera, () => {}, () => 0.99, { yo: 2, orden, nombres, ias: 4, soyHost: false });
  A.emite = (e) => B.recibeEvento(1, e); B.emite = (e) => A.recibeEvento(2, e);
  chk("IA en red: 6 coches en ambos", A.coches.length === 6 && B.coches.length === 6, `${A.coches.length}/${B.coches.length}`);
  chk("IA en red: anfitrión lleva las IA, el otro las ve remotas", A.hayIA() && !B.hayIA() && B.coches.filter((c) => typeof c.id === "string").every((c) => c.remoto) && A.paqueteIA().length === 4);
  A.cuenta = B.cuenta = 0.01; A.actualiza(0.02, { f: 0, s: 0 }); B.actualiza(0.02, { f: 0, s: 0 });
  const x0 = A.coches[2].j.x, y0 = A.coches[2].j.y;
  for (let i = 0; i < 300; i++) { A.actualiza(1 / 60, { f: 0, s: 0 }); B.actualiza(1 / 60, { f: 0, s: 0 }); if (i % 3 === 0) B.recibeIA(A.paqueteIA()); }
  const a = A.coches[2], b = B.coches[2];
  chk("IA en red: se mueven en el anfitrión", Math.hypot(a.j.x - x0, a.j.y - y0) > 300, Math.hypot(a.j.x - x0, a.j.y - y0).toFixed(0));
  chk("IA en red: el otro cliente las ve en el mismo sitio", a.id === b.id && Math.hypot(a.j.x - b.j.x, a.j.y - b.j.y) < 150, Math.hypot(a.j.x - b.j.x, a.j.y - b.j.y).toFixed(0));
  B.asumeIA(); chk("IA en red: al cambiar de anfitrión B las lleva él", B.hayIA());
  const bx = b.j.x, by = b.j.y; for (let i = 0; i < 120; i++) B.actualiza(1 / 60, { f: 0, s: 0 });
  chk("IA en red: tras el traspaso siguen corriendo", Math.hypot(b.j.x - bx, b.j.y - by) > 150 && !Number.isNaN(b.j.x), Math.hypot(b.j.x - bx, b.j.y - by).toFixed(0));
}
// 7) circuitos de la copa: carrera completa con IA en cada uno, sin muros ni coches atascados
for (const nom of ["circuito2", "circuito3", "circuito4"]) {
  const mp2 = JSON.parse(readFileSync(new URL(`../../juegos/carreras/assets/mapas/${nom}.json`, import.meta.url))), m2 = new Mundo(mp2), i2 = mp2.inicio, j2 = nuevoJugador(i2.x, i2.y, 0, i2.yaw), cr = new Carrera(m2, j2, mp2.carrera, () => {}); cr.coches[0].ia = true;
  chk(nom + ": parrilla sobre el asfalto", cr.coches.every((c) => m2.suelo(c.j.x, c.j.y, c.j.z) !== null) && cr.coches.length === 6);
  let t = 0, fuera = 0; while (t < 600 && cr.coches.some((c) => !c.termino)) { cr.actualiza(1 / 60, { f: 1, s: 0 }); t += 1 / 60; for (const c of cr.coches) if (m2.suelo(c.j.x, c.j.y, c.j.z) === null) fuera++; }
  chk(nom + ": todos terminan 3 vueltas", cr.coches.every((c) => c.termino), `${cr.coches.map((c) => (c.termino || 0).toFixed(0)).join(" ")} s`);
  chk(nom + ": nadie sale del circuito", fuera === 0, fuera);
  chk(nom + ": vuelta de 20–120 s", cr.coches[0].mejor > 20 && cr.coches[0].mejor < 120, cr.coches[0].mejor.toFixed(1));
}
// 8) elección de coche en red: cada jugador se ve con el modelo que eligió
{ const o = { yo: 1, orden: [1, 2], nombres: { 1: "A", 2: "B" }, coches: { 1: "taxi", 2: "police" } }, cr = new Carrera(m, nuevoJugador(0, 0, 0, 0), mp.carrera, () => {}, () => 0.99, o);
  chk("coche elegido: el mío y el del otro", cr.coches[0].modelo === "taxi" && cr.coches[1].modelo === "police", cr.coches.map((c) => c.modelo).join(" "));
}
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
