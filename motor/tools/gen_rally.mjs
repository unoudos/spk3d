// Rally de punta a punta con tres sectores: carretera → desierto → ciudad. Uso: node gen_rally.mjs → juegos/carreras/assets/mapas/circuito6.json
// By @uno_u_dos · https://github.com/unoudos
import { writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { construyePista } from "./pista_lib.mjs";
const aqui = dirname(fileURLToPath(import.meta.url));
const pts = [[0, 0], [5000, 0], [9500, 1500], [13000, 5000], [18000, 5500], [23000, 4000], [27000, 6500], [27000, 12000], [26000, 17000]];
const ESC = 2.5, P2 = pts.map(([x, y]) => [x * ESC, y * ESC]);
const mezcla = (t, a, b, c) => (t < 0.3 ? a : t < 0.62 ? b : c);                              // por progreso: 0–30 % carretera, 30–62 % desierto, resto ciudad
const { mapa, info } = construyePista({ id: "circuito6", titulo: "Rally: carretera, desierto y ciudad", puntos: P2, abierto: true, curvaMin: 1400, semiancho: 230, paso: 520,
  ambiente: [{ t: 0, cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2", horizonte: "montanas", nubes: true }, { t: 0.28, cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2", horizonte: "montanas", nubes: true }, { t: 0.36, cielo: ["#e0903c", "#f6dca8"], niebla: "#f2d8aa", cerca: 1800, lejos: 7500, horizonte: "dunas", nubes: false },
    { t: 0.6, cielo: ["#e0903c", "#f6dca8"], niebla: "#f2d8aa", cerca: 1800, lejos: 7500, horizonte: "dunas", nubes: false }, { t: 0.68, cielo: ["#4c5d78", "#b0b8c6"], niebla: "#aab3c2", cerca: 1000, lejos: 5200, horizonte: "ciudad", nubes: true }, { t: 1, cielo: ["#4c5d78", "#b0b8c6"], niebla: "#aab3c2", cerca: 1000, lejos: 5200, horizonte: "ciudad", nubes: true }],
  tema: { cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2" },
  sector: (k, N, a, b) => { const t = k / N;
    const asf = mezcla(t, { suelo: "asfalto" }, { suelo: "asfalto", tinte: ["#c9b08a", "#d6bd96"] }, { suelo: "asfalto", tinte: ["#8c8c94", "#9a9aa2"] });
    const hie = mezcla(t, { suelo: "cesped" }, { suelo: "arena", pared: "piedra", tinte: "#ffffff" }, { suelo: "losas", tinte: "#b8b8c0" });
    return { t: asf, h: hie, k: t >= 0.3 && t < 0.62 ? { tinte: ["#a8662c", "#e6d2a0"] } : undefined }; },
  decor: (k, N) => { const t = k / N;                                                          // carretera: árboles y alguna roca; desierto: cactus, rocas y arbustos; ciudad: edificios y farolas
    if (t < 0.3) return [{ tipo: "arbol", cada: 420, dmin: 60, dmax: 700, esc: [0.9, 1.6] }, { tipo: "roca", cada: 2400, dmin: 100, dmax: 500, esc: [0.8, 1.4] }];
    if (t < 0.62) return [{ tipo: "cactus", cada: 520, dmin: 60, dmax: 700, esc: [0.8, 1.5] }, { tipo: "roca", cada: 700, dmin: 80, dmax: 900, esc: [0.8, 2.2] }, { tipo: "arbusto", cada: 450, dmin: 40, dmax: 500, esc: [0.9, 1.4] }];
    return [{ tipo: "edificio", cada: 620, dmin: 90, dmax: 380, esc: [0.9, 1.3] }, { tipo: "farola", cada: 340, dmin: 20, dmax: 40, esc: [1, 1] }]; },
  perfil: (k, N, a, b) => { const t = k / N, h = (u) => (u > 0.34 && u < 0.58 ? Math.max(0, Math.sin((u - 0.34) / 0.24 * Math.PI * 3)) * 70 : 0); return h(t) || h((k + 1) / N) ? [h(t), h((k + 1) / N)] : null; } });
for (const sa of mapa.salas) sa.abierta = true;
const sal = join(aqui, "..", "..", "juegos", "carreras", "assets", "mapas", "circuito6.json"); writeFileSync(sal, JSON.stringify(mapa)); console.log(info);
