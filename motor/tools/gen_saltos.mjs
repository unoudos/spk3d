// Circuito de pruebas con un SALTO (rampa que sube y corta) y una COLINA, en forma de estadio. Uso: node gen_saltos.mjs  →  juegos/carreras/assets/mapas/circuito5.json
// By @uno_u_dos · https://github.com/unoudos
import { writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { construyePista } from "./pista_lib.mjs";
const aqui = dirname(fileURLToPath(import.meta.url)), L = 3200, R = 1800, pts = [];
for (let i = 0; i <= 8; i++) pts.push([-L + i * (2 * L) / 8, -R]);                          // recta inferior (→)
for (let i = 1; i < 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; pts.push([L + Math.cos(a) * R, Math.sin(a) * R]); }   // curva derecha
for (let i = 0; i <= 8; i++) pts.push([L - i * (2 * L) / 8, R]);                              // recta superior (←)
for (let i = 1; i < 16; i++) { const a = Math.PI / 2 + Math.PI * i / 16; pts.push([-L + Math.cos(a) * R, Math.sin(a) * R]); }
const { mapa, info } = construyePista({ id: "circuito5", titulo: "Saltos y colina (prueba)", puntos: pts, vueltas: 2, paso: 520,
  perfil: (k, N, a, b) => {                                                                    // a y b: extremos [x, y] de la estación
    if (a[1] < -R + 100 && b[1] < -R + 100 && a[0] >= -560 && a[0] < -40) return [0, 130];       // SALTO en la recta inferior: sube 130 en una estación y se corta
    const h = (p) => (p[1] > R - 100 && Math.abs(p[0]) <= 1500 ? Math.sin((p[0] + 1500) / 3000 * Math.PI) * 90 : 0);
    return h(a) || h(b) ? [h(a), h(b)] : null; } });                                              // COLINA en la recta superior (suave: sube y baja)
for (const sa of mapa.salas) sa.abierta = true;
const sal = join(aqui, "..", "..", "juegos", "carreras", "assets", "mapas", "circuito5.json"); writeFileSync(sal, JSON.stringify(mapa)); console.log(info, sal);
