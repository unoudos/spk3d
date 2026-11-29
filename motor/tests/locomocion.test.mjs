// Locomoción: sin parpadeos andar/correr, animación ligada a la velocidad y giro por el camino corto. By @uno_u_dos
import { Locomocion, VEL_ANIM, yawHacia, giraHacia } from "../src/locomocion.js";
let fallos = 0; const ok = (c, m, extra = "") => { console.log((c ? "OK  " : "FALLO ") + m + (extra ? "  → " + extra : "")); if (!c) fallos++; };

// Enemigo a 230 u/s con ruido de ±15 % en la velocidad medida: el estado no debe cambiar jamás
{ const L = new Locomocion(); let cambios = 0, ult = L.est, r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 600; i++) { const e = L.actualiza(1 / 60, 230 * (0.85 + 0.3 * rnd())); if (i > 30 && e !== ult) cambios++; ult = e; }
  ok(cambios === 0 && L.est === "corre", "a 230 u/s con ruido se queda en «corre»", `${cambios} cambios`);
  const [n, ts] = L.clip(); ok(n === "Sprint_Loop" && ts > 0.9 && ts < 1.3, "a 230 u/s usa Sprint al ritmo natural", `${n} x${ts.toFixed(2)}`); }
// Un salto de posición (un solo fotograma a 2000 u/s) apenas mueve la velocidad suavizada
{ const L = new Locomocion(); for (let i = 0; i < 60; i++) L.actualiza(1 / 60, 0); L.actualiza(1 / 60, 2000); ok(L.est !== "corre", "un pico de un fotograma no hace correr", L.est + " v=" + L.v.toFixed(0)); }
// Andar: ritmo del clip proporcional a la velocidad, con tope
{ const L = new Locomocion(); for (let i = 0; i < 120; i++) L.actualiza(1 / 60, 34); const [n, ts] = L.clip(); ok(n === "Walk_Loop" && Math.abs(ts - 1) < 0.1, "a 34 u/s anda a ritmo 1", `${n} x${ts.toFixed(2)}`); }
{ const L = new Locomocion(); for (let i = 0; i < 120; i++) L.actualiza(1 / 60, 120); const [n, ts] = L.clip(); ok(n === "Jog_Fwd_Loop" && ts > 0.7 && ts < 1.2, "a 120 u/s trota", `${n} x${ts.toFixed(2)}`); }
{ const L = new Locomocion(); for (let i = 0; i < 120; i++) L.actualiza(1 / 60, 320); const [n, ts] = L.clip(); ok(n === "Sprint_Loop" && ts <= 1.5, "a 320 u/s (jugador) sprint con tope 1.5", `${n} x${ts.toFixed(2)}`); }
{ const L = new Locomocion(); for (let i = 0; i < 60; i++) L.actualiza(1 / 60, 90); ok(L.est === "anda", "a 90 u/s anda"); for (let i = 0; i < 60; i++) L.actualiza(1 / 60, 0); ok(L.est === "quieto", "al parar vuelve a quieto"); }
// Orientación: adelante = (−sin yaw, cos yaw); gira por el camino corto
{ for (const [dx, dy] of [[0.6, 0.8], [1, 0], [-1, 0], [0, -1]]) { const y = yawHacia(dx, dy); ok(Math.abs(-Math.sin(y) - dx / Math.hypot(dx, dy)) < 1e-9 && Math.abs(Math.cos(y) - dy / Math.hypot(dx, dy)) < 1e-9, `yawHacia(${dx},${dy}) apunta al vector`); }
  ok(Math.abs(giraHacia(3.0, -3.0, 10) - (-3.0 + 2 * Math.PI)) < 1e-9, "gira por el camino corto cruzando ±π"); ok(Math.abs(giraHacia(0, 3, 0.1) - 0.1) < 1e-9, "respeta la velocidad máxima de giro"); }
console.log(fallos ? "\nFALLOS: " + fallos : "\nTODO OK"); if (fallos) process.exit(1);
