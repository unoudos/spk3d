// Genera los mapas de demostración: node tools/gen_mapas.mjs   (isla con casa y muelle, arena Q3, fase isométrica)
import { writeFileSync } from "node:fs";
import { Terreno } from "../src/terreno.js";
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const JUEGO = { isla: "isla", arena: "isla", fase_iso: "isla", hola: "hola", plataformas: "plataformas", camino: "camino", ctf: "ctf" };   // cada mapa se escribe en la carpeta de su juego
const out = (n, m) => writeFileSync(new URL(`../../juegos/${JUEGO[n] || (n.startsWith("circuito") ? "carreras" : n)}/assets/mapas/${n}.json`, import.meta.url), JSON.stringify(m, null, 1));

// ───── ISLA ─────
const terr = { celdas: 128, celda: 32, x0: 0, y0: 0, ruido: { semilla: 7, amplitud: 120, escala: 700, base: 70 }, isla: { radio: 2048, borde: 0.55, fondo: -170 }, mar: -30, agua: -6, aplanar: [{ x: 2048, y: 2048, radio: 330, alto: 60, margen: 260 }] };
const casa = [
  { id: "porche", poligono: R(1900, 1750, 2200, 1900), suelo: 60, techo: 120, abierta: true, bordes: "libres", luz: 255, tex: { suelo: "losas" } },
  { id: "hall", poligono: R(1900, 1900, 2200, 2150), suelo: 60, techo: 240, luz: 230, tex: { suelo: "losas", pared: "ladrillo", techo: "piedra" } },
  { id: "puerta1", poligono: R(2020, 2150, 2080, 2170), suelo: 60, techo: 200, puerta: { rapida: true, manual: true }, luz: 200, tex: { pared: "piedra" } },
  { id: "cuarto", poligono: R(1900, 2170, 2200, 2400), suelo: 60, techo: 240, luz: 190, tex: { suelo: "losas", pared: "ladrillo", techo: "piedra" } },
];
const T = Terreno.desdeMapa(terr, casa.map((s, i) => ({ ...s, poli: s.poligono, suelo: s.suelo })));
let costa = 2048; for (let y = 1700; y > 0; y -= 8) { const h = T.altura(2048, y); if (h < -12) { costa = y; break; } }
const y0 = Math.min(1700, costa + 120), muelle = []; const fin = 150, seg = 160; let ys = y0, k = 0;
while (ys - seg > fin) { muelle.push({ id: "muelle" + k++, poligono: R(1968, ys - seg, 2128, ys), suelo: 6, techo: 60, abierta: true, bordes: "libres", sobreTerreno: false, luz: 255, tex: { suelo: "losas" } }); ys -= seg; }
muelle.push({ id: "muelle" + k++, poligono: R(1968, fin, 2128, ys), suelo: 6, techo: 60, abierta: true, bordes: "libres", sobreTerreno: false, luz: 255, tex: { suelo: "losas" } });
const salidaPuerta = { id: "exit", poligono: R(1998, 110, 2098, fin), suelo: 6, techo: 150, puerta: { quedaAbierta: true }, luz: 255, tex: { pared: "ladrillo" }, sobreTerreno: false };
const fuera = { id: "fuera", poligono: R(1998, 60, 2098, 110), suelo: 6, techo: 170, luz: 70, tex: { suelo: "losas", pared: "piedra", techo: "piedra" }, sobreTerreno: false };
const ang = (k) => [2048 + Math.cos(k) * 1000, 2048 + Math.sin(k) * 1000];
out("isla", { formato: 2, nombre: "isla", titulo: "La isla", mundo: { fisica: "q3", combate: true, vuelo: true, camara: "primera" },
  exterior: { cielo: ["#2f62b5", "#c6e0f0"], niebla: { color: "#c6e0f0", cerca: 1100, lejos: 4300 }, agua: "#2c6fa8", muro: true },
  terreno: terr, salas: [...casa, ...muelle, salidaPuerta, fuera],
  scripts: ["isla.js"],
  npcs: [{ id: "marta", nombre: "Marta", x: 2000, y: 1800, color: "#d9467a", yaw: 0 }],
  
  zonas: [{ id: "puertaCuarto", x: 2050, y: 2110, radio: 90 }, { id: "slimes", x: 1700, y: 1600, radio: 70 }],
  cosas: [{ id: "llave", x: 2048, y: 680, color: "#ffd23a" }, { id: "cofre", x: 2050, y: 2320, color: "#4fd0ff" }],
  batallas: { slimes: { fondo: "linear-gradient(#27406b,#1b3a2a 60%,#0f1d16)", enemigos: [{ id: "slime", nombre: "Slime", icono: "🟢", hp: 26, atq: 6, def: 1, vel: 7, xp: 12 }, { id: "slime", nombre: "Slime", icono: "🟢", hp: 26, atq: 6, def: 1, vel: 8, xp: 12 }, { id: "rey", nombre: "Slime rey", icono: "👑", hp: 50, atq: 9, def: 2, vel: 6, xp: 25 }] } },
  inicio: { x: 2048, y: 1500, yaw: 0 },
  objetos: [{ tipo: "armadura", x: 2000, y: 2000 }, { tipo: "arma", arma: "cohete", x: 2100, y: 2300, cantidad: 10 }, { tipo: "vida", x: 2048, y: 1800 }, { tipo: "municion", arma: "ametralladora", x: 2150, y: 1850 },
    { tipo: "bot", x: 1500, y: 2300 }, { tipo: "bot", x: 2600, y: 1900 }],
  puntos: [{ x: 2048, y: 1500 }, { x: 1700, y: 2200 }, { x: 2500, y: 2300 }],
  pasos: [{ x: 2050, y: 2330, radio: 60, destino: "arena", efecto: "cueva", llegada: { x: 200, y: 500, yaw: -1.5708 } },
    { x: 2048, y: 80, radio: 40, mensaje: "¡Fin de la demo! Te has salido del plató.", vuelve: true }] });

// ───── ARENA ─────
const sa = (id, p, s, extra = {}) => ({ id, poligono: p, suelo: s, techo: 640, luz: 235, tex: { suelo: "losas", pared: "ladrillo", techo: "piedra" }, ...extra });
out("arena", { formato: 2, nombre: "arena", titulo: "Arena", mundo: { fisica: "q3", combate: true, camara: "primera" },
  salas: [sa("a", R(0, 0, 1600, 1000), 0), sa("p", R(1600, 0, 2000, 1000), 192, { luz: 255 }), sa("e0", R(0, 1000, 400, 1100), 24), sa("e1", R(0, 1100, 400, 1200), 48), sa("e2", R(400, 1100, 800, 1200), 72), sa("e3", R(800, 1100, 1200, 1200), 96)],
  inicio: { x: 200, y: 500, yaw: -1.5708 },
  impulsos: [{ x: 1480, y: 500, radio: 40, v: [330, 0, 560] }],
  camaras: [{ x: 1800, y: 500, radio: 260, modo: "cenital" }],
  objetos: [{ tipo: "arma", arma: "escopeta", x: 600, y: 200 }, { tipo: "arma", arma: "plasma", x: 600, y: 800 }, { tipo: "arma", arma: "railgun", x: 1850, y: 850 }, { tipo: "arma", arma: "cohete", x: 1000, y: 500, cantidad: 10 },
    { tipo: "megasalud", x: 1800, y: 150 }, { tipo: "armadura", x: 1200, y: 150 }, { tipo: "vida", x: 200, y: 150 }, { tipo: "vida", x: 200, y: 850 }, { tipo: "municion", arma: "ametralladora", x: 900, y: 150 },
    { tipo: "bot", x: 1300, y: 200 }, { tipo: "bot", x: 1300, y: 800 }, { tipo: "bot", x: 900, y: 500 }, { tipo: "bot", x: 1850, y: 500 }],
  puntos: [{ x: 200, y: 500 }, { x: 1300, y: 150 }, { x: 1300, y: 850 }, { x: 800, y: 500 }, { x: 1850, y: 500 }],
  pasos: [{ x: 1900, y: 500, radio: 70, destino: "fase_iso", efecto: "niebla", llegada: { x: 120, y: 500, yaw: -1.5708 } }] });

// ───── CAPTURA DE LA BANDERA: «Fortalezas» (3200×1400, simétrico; rojo al oeste, azul al este; el jugador es azul) ─────
// Cada base es una sala cubierta a 96 de altura con escalera de 3 peldaños a un patio abierto. En el centro, una plataforma
// a 96 con escaleras a ambos lados y trampolines en los carriles norte y sur. `ruta` son los puntos por los que andan los bots.
{
  const W = 3200, esp = (id, x0, y0, x1, y1, suelo, extra = {}) => [{ id: id + "_r", poligono: R(x0, y0, x1, y1), suelo, ...extra, tinte: "#ff6a5a" }, { id: id + "_a", poligono: R(W - x1, y0, W - x0, y1), suelo, ...extra, tinte: "#6a8cff" }];
  const patio = (id, x0, y0, x1, y1, suelo = 0, extra = {}) => ({ id, poligono: R(x0, y0, x1, y1), suelo, techo: 420, abierta: true, luz: 150, tinte: "#9aa6c8", tex: { suelo: "hormigon", pared: "bloques", techo: "metal" }, ...extra });
  const base = (id, x0, y0, x1, y1, suelo, extra = {}) => esp(id, x0, y0, x1, y1, suelo, { techo: suelo + 340, luz: 190, tex: { suelo: "placa", pared: "metal", techo: "metal" }, ...extra });
  const salas = [
    ...base("base", 0, 300, 500, 1100, 96),
    ...[[500, 560, 72], [560, 620, 48], [620, 680, 24]].flatMap(([x0, x1, z], i) => esp("esc" + i, x0, 500, x1, 900, z, { techo: z + 300, luz: 165, tex: { suelo: "placa", pared: "metal", techo: "metal" } })),
    patio("norte_o", 680, 0, 1500, 450), patio("norte_c", 1500, 0, 1700, 300), patio("norte_e", 1700, 0, 2520, 450), patio("sur_o", 680, 950, 1500, 1400), patio("sur_c", 1500, 1100, 1700, 1400), patio("sur_e", 1700, 950, 2520, 1400),
    patio("lift_n", 1500, 300, 1700, 450, 0, { ascensor: { alto: 96, vel: 100, pausa: 3 }, tex: { suelo: "placa", pared: "metal", techo: "metal" } }), patio("lift_s", 1500, 950, 1700, 1100, 0, { ascensor: { alto: 96, vel: 100, pausa: 3 }, tex: { suelo: "placa", pared: "metal", techo: "metal" } }), patio("oeste", 680, 450, 1150, 950), patio("este", 2050, 450, 2520, 950),
    ...[[1150, 1210, 24], [1210, 1270, 48], [1270, 1330, 72]].flatMap(([x0, x1, z], i) => [{ id: "pesc_r" + i, poligono: R(x0, 600, x1, 800), suelo: z, techo: 520, abierta: true, luz: 165, tex: { suelo: "placa", pared: "metal", techo: "metal" } }, { id: "pesc_a" + i, poligono: R(W - x1, 600, W - x0, 800), suelo: z, techo: 520, abierta: true, luz: 165, tex: { suelo: "placa", pared: "metal", techo: "metal" } }]),
    patio("plataforma", 1330, 450, 1870, 950, 96, { luz: 175, tinte: "#8fb0d0", tex: { suelo: "placa", pared: "metal", techo: "metal" } }),
  ];
  const sp = (x, y) => [x, y], ruta = [[350, 700], [470, 700], [620, 700], [830, 700], [900, 225], [1600, 225], [900, 1175], [1600, 1175], [1240, 700], [1300, 700], [1500, 700], [1700, 700]];
  const rutaF = [...ruta.map(([x, y]) => ({ x, y })), ...ruta.filter(([x]) => x !== 1600 && x !== 1700 && x !== 1500).map(([x, y]) => ({ x: W - x, y })), { x: 1700, y: 700 }, { x: 2300, y: 225 }, { x: 2300, y: 1175 }];
  out("ctf", { formato: 2, nombre: "ctf", titulo: "Fortalezas · Captura la bandera", mundo: { fisica: "q3", combate: true, camara: "primera", modo: "ctf", equipo: "azul" },
    exterior: { cielo: ["#0c0820", "#4a2a6e"], niebla: { color: "#1c1238", cerca: 700, lejos: 3600 } },
    salas, inicio: { x: 2950, y: 700, yaw: 1.5708 },
    banderas: [{ eq: "rojo", x: 150, y: 700 }, { eq: "azul", x: W - 150, y: 700 }],
    ruta: rutaF,
    teletransportes: [{ x: 100, y: 380, radio: 40, a: { x: 1420, y: 700, yaw: -Math.PI / 2 } }, { x: 1420, y: 500, radio: 40, a: { x: 220, y: 440, yaw: -Math.PI / 2 } },
      { x: W - 100, y: 380, radio: 40, a: { x: W - 1420, y: 700, yaw: Math.PI / 2 } }, { x: W - 1420, y: 500, radio: 40, a: { x: W - 220, y: 440, yaw: Math.PI / 2 } }],
    impulsos: [{ x: 1500, y: 150, radio: 40, v: [0, 300, 560] }, { x: 1700, y: 150, radio: 40, v: [0, 300, 560] }, { x: 1500, y: 1250, radio: 40, v: [0, -300, 560] }, { x: 1700, y: 1250, radio: 40, v: [0, -300, 560] }],
    objetos: [{ tipo: "bot", eq: "rojo", x: 250, y: 520 }, { tipo: "bot", eq: "rojo", x: 250, y: 880 }, { tipo: "bot", eq: "rojo", x: 330, y: 700 },
      { tipo: "bot", eq: "azul", x: W - 250, y: 520 }, { tipo: "bot", eq: "azul", x: W - 250, y: 880 }, { tipo: "bot", eq: "azul", x: W - 330, y: 700 },
      { tipo: "arma", arma: "railgun", x: 1600, y: 700 }, { tipo: "poder", poder: "daño", x: 1600, y: 560 }, { tipo: "poder", poder: "velocidad", x: 1600, y: 840 }, { tipo: "megasalud", x: 1500, y: 560 }, { tipo: "armadura", x: 1700, y: 840 },
      { tipo: "arma", arma: "cohete", x: 1000, y: 200, cantidad: 10 }, { tipo: "arma", arma: "cohete", x: 2200, y: 1200, cantidad: 10 },
      { tipo: "arma", arma: "plasma", x: 1000, y: 1200 }, { tipo: "arma", arma: "plasma", x: 2200, y: 200 }, { tipo: "arma", arma: "escopeta", x: 900, y: 700 }, { tipo: "arma", arma: "escopeta", x: W - 900, y: 700 },
      { tipo: "armadura", x: 100, y: 400 }, { tipo: "armadura", x: W - 100, y: 400 }, { tipo: "vida", x: 100, y: 1000 }, { tipo: "vida", x: W - 100, y: 1000 }, { tipo: "vida", x: 800, y: 80 }, { tipo: "vida", x: W - 800, y: 80 }, { tipo: "vida", x: 800, y: 1320 }, { tipo: "vida", x: W - 800, y: 1320 },
      { tipo: "municion", arma: "ametralladora", x: 1300, y: 200 }, { tipo: "municion", arma: "ametralladora", x: 1900, y: 1200 }, { tipo: "municion", arma: "cohete", x: 1300, y: 1200 }, { tipo: "municion", arma: "cohete", x: 1900, y: 200 },
      { tipo: "municion", arma: "railgun", x: 1300, y: 700 }, { tipo: "municion", arma: "railgun", x: 1900, y: 700 }, { tipo: "municion", arma: "plasma", x: 1000, y: 1100 }, { tipo: "municion", arma: "plasma", x: 2200, y: 300 },
      { tipo: "municion", arma: "escopeta", x: 900, y: 820 }, { tipo: "municion", arma: "escopeta", x: W - 900, y: 580 },
      { tipo: "municion", arma: "plasma", x: 250, y: 420 }, { tipo: "municion", arma: "escopeta", x: 250, y: 980 }, { tipo: "municion", arma: "plasma", x: W - 250, y: 420 }, { tipo: "municion", arma: "escopeta", x: W - 250, y: 980 },
      { tipo: "vida", x: 250, y: 700 }, { tipo: "vida", x: W - 250, y: 700 }, { tipo: "armadura", x: 1400, y: 150 }, { tipo: "armadura", x: 1800, y: 1250 }],
    cosas: [...[800, 1000, 1200, 1400, 1800, 2000, 2200, 2400].flatMap((x, i) => [{ id: `pn${i}`, x, y: 45, forma: i % 2 ? "survival:barrel" : "blaster:crate-wide", fijo: true, escala: 1.4 }, { id: `ps${i}`, x, y: 1355, forma: i % 2 ? "blaster:crate-wide" : "survival:barrel", fijo: true, escala: 1.4 }]),
      ...[150, W - 150].flatMap((x) => [{ id: `fu${x}a`, x: x + (x < 1000 ? 330 : -330), y: 330, forma: "fuego", fijo: true }, { id: `fu${x}b`, x: x + (x < 1000 ? 330 : -330), y: 1070, forma: "fuego", fijo: true }]),
      ...[150, W - 150].flatMap((x) => [{ id: `fa${x}a`, x: x + (x < 1000 ? 120 : -120), y: 360, forma: "farol", fijo: true, escala: 1.6 }, { id: `fa${x}b`, x: x + (x < 1000 ? 120 : -120), y: 1040, forma: "farol", fijo: true, escala: 1.6 }])],
    puntos: [] });
}

// ───── FASE ISOMÉTRICA ─────
const patio = (id, p, s = 0, extra = {}) => ({ id, poligono: p, suelo: s, techo: 110, abierta: true, luz: 240, tex: { suelo: "losas", pared: "ladrillo" }, ...extra });
out("fase_iso", { formato: 2, nombre: "fase_iso", titulo: "Fase isométrica", mundo: { fisica: "q3", combate: true, camara: "isometrica" }, camara: { yaw: 45 },
  fondo: "#10131a",
  salas: [patio("izq", R(0, 0, 500, 1000)), patio("der", R(900, 0, 1400, 1000)), patio("n", R(500, 700, 900, 1000)), patio("s", R(500, 0, 900, 300)), patio("caja", R(500, 300, 900, 700), 48, { tex: { suelo: "piedra", pared: "ladrillo" }, luz: 255 })],
  inicio: { x: 120, y: 500, yaw: -1.5708 },
  objetos: [{ tipo: "arma", arma: "ametralladora", x: 700, y: 500, cantidad: 100 }, { tipo: "vida", x: 250, y: 150 }, { tipo: "armadura", x: 250, y: 850 }, { tipo: "arma", arma: "cohete", x: 1150, y: 150, cantidad: 10 },
    { tipo: "bot", x: 1100, y: 800 }, { tipo: "bot", x: 1150, y: 400 }, { tipo: "bot", x: 700, y: 850 }],
  puntos: [{ x: 120, y: 500 }, { x: 1100, y: 500 }, { x: 700, y: 850 }, { x: 700, y: 150 }],
  pasos: [{ x: 60, y: 500, radio: 40, destino: "arena", efecto: "niebla", llegada: { x: 1850, y: 500, yaw: 1.5708 } }] });
// ───── PLATAFORMAS 3D ─────
const plat = (id, x0, x1, y0, y1, h) => ({ id, poligono: R(x0, y0, x1, y1), suelo: h, techo: 120, abierta: true, bordes: "libres", luz: 255, tex: { suelo: id === "meta" ? "piedra" : "losas", pared: "ladrillo" } });
const P = [plat("p0", 0, 300, 0, 300, 0), plat("p1", 420, 580, 60, 240, 30), plat("p2", 700, 860, 90, 270, 60), plat("p3", 980, 1140, 30, 210, 100), plat("p4", 1260, 1420, 80, 260, 140), plat("meta", 1540, 1900, 0, 360, 200)];
out("plataformas", { formato: 2, nombre: "plataformas", titulo: "Plataformas", mundo: { fisica: "plataformas", vacio: "cae", abismo: -500, combate: false, camara: "tercera" },
  exterior: { cielo: ["#3b7bd8", "#d4ecff"], niebla: { color: "#d4ecff", cerca: 1800, lejos: 6000 } }, scripts: ["plataformas.js"],
  salas: P, inicio: { x: 150, y: 150, yaw: -1.5708 },
  cosas: [...[[500, 150], [780, 180], [1060, 120], [1340, 170], [1600, 100], [1700, 260]].map(([x, y]) => ({ id: "moneda", x, y, color: "#ffd23a" })), { id: "estrella", x: 1720, y: 180, color: "#fff27a" }] });
console.log("mapas generados; muelle desde y=" + y0 + " (costa en y=" + costa + ")");

// ───── CAMINO (paseo con mensajes positivos, al estilo Walter Mitty) ─────
const terrC = { celdas: 128, celda: 32, x0: 0, y0: 0, ruido: { semilla: 21, amplitud: 150, escala: 900, base: 60 }, isla: { radio: 2048, borde: 0.6, fondo: -170 }, mar: -30, agua: -6, aplanar: [{ x: 2048, y: 700, radio: 200, alto: 50, margen: 200 }] };
out("camino", { formato: 2, nombre: "camino", titulo: "El camino", mundo: { fisica: "q3", combate: false, vuelo: true, camara: "tercera" },
  exterior: { cielo: ["#4a86d8", "#f3dfc4"], niebla: { color: "#f3dfc4", cerca: 900, lejos: 3800 }, agua: "#2c6fa8" },
  terreno: terrC, salas: [], scripts: ["camino.js"], inicio: { x: 2048, y: 700, yaw: 0 },
  npcs: [{ id: "viajero", nombre: "Viajero", tipo: "perro", x: 2150, y: 1950, color: "#c98a4a", yaw: 3.14 }, { id: "mago", nombre: "Mago", tipo: "mago", x: 1900, y: 2400, color: "#6a4ad0", yaw: 3.14, sombrero: null }, { id: "tendero", nombre: "Tendero", x: 2010, y: 1470, yaw: 3.14, apariencia: { modelo: "kenney:j" } }, { id: "kai", nombre: "Kai", x: 2130, y: 1180, yaw: 3.14, apariencia: { modelo: "kenney:g" } }, { id: "lia", nombre: "Lía", x: 1950, y: 1200, yaw: 3.14, apariencia: { pelo: "#7a3b1c", peloEstilo: "largo", camisa: "#e0508a", pantalon: "#5a4a9a", altura: 0.95, ancho: 0.92 } }, { id: "fontanero", nombre: "Mario-no", x: 2160, y: 2850, yaw: 3.14, apariencia: { pelo: "#3a2312", camisa: "#d03030", pantalon: "#2a55c0", sombrero: "#d03030", barba: true, altura: 0.9, ancho: 1.15, cabeza: 1.1, zapatos: "#5a3a1a" } }, { id: "fantasma", nombre: "Fantasma", tipo: "fantasma", x: 2200, y: 2700, color: "#e8f0ff", yaw: 3.14 }],
  cosas: [{ id: "botella", forma: "botella", x: 1960, y: 1650, color: "#6fd3ff" },
    { id: "d_cartel", fijo: true, forma: "cartel", texto: "Hoy es un buen dia para empezar", x: 2000, y: 1050 },
    { id: "d_cartel2", fijo: true, forma: "cartel", texto: "Sigue", x: 2100, y: 2250 },
    { id: "d_farol", fijo: true, forma: "farol", x: 2110, y: 1350 }, { id: "d_cofre", fijo: true, forma: "cofre", x: 2110, y: 3200, color: "#ffd23a" },
    ...[[1900, 900], [2200, 1100], [1850, 1500], [2250, 1700], [1800, 2000], [2300, 2200], [1850, 2800], [2250, 3000], [1980, 3050]].map(([x, y], i) => ({ id: "d_arbol" + i, fijo: true, forma: "arbol", x, y, escala: 1.4 + (i % 3) * 0.4 })),
    ...[[2010, 800], [2090, 1250], [1990, 1800], [2080, 2100], [2000, 2650], [2100, 2950]].map(([x, y], i) => ({ id: "d_flor" + i, fijo: true, forma: "flor", x, y, color: ["#ff6a8a", "#ffd23a", "#c07aff"][i % 3] })),
    ...[[2150, 1500], [1920, 2200], [2180, 2500]].map(([x, y], i) => ({ id: "d_roca" + i, fijo: true, forma: "roca", x, y, escala: 1.5 })),
    { id: "d_puesto", fijo: true, forma: "pueblo:stall-red", x: 1960, y: 1450, escala: 1.2, giro: 0 },
    { id: "d_banner", fijo: true, forma: "pueblo:banner-red", x: 1900, y: 1440 }, { id: "d_farol2", fijo: true, forma: "pueblo:lantern", x: 2030, y: 1400 },
    { id: "d_barril", fijo: true, forma: "survival:barrel", x: 2040, y: 1500 }, { id: "d_exp", fijo: true, forma: "blaster:blaster-p", x: 1960, y: 1450, escala: 0.9 },
    { id: "d_tienda", fijo: true, forma: "survival:tent", x: 1790, y: 2100, escala: 1.5 }, { id: "d_fuego", fijo: true, forma: "survival:campfire-pit", x: 1850, y: 2060 },
    { id: "d_poste", fijo: true, forma: "survival:signpost", x: 2070, y: 900, escala: 1.2 },
    ...[[2000, 900], [2120, 1300], [1950, 1850], [2100, 2400], [2000, 2900], [2100, 3150]].map(([x, y], i) => ({ id: "moneda", forma: "moneda", x, y, color: "#ffd23a" })),
    { id: "estrella", forma: "estrella", x: 2048, y: 3260, color: "#ffe45a" }, { id: "corazon", forma: "corazon", x: 1990, y: 2850, color: "#ff5a7a" }],
  zonas: [{ id: "cartel", x: 2048, y: 1050, radio: 110 }, { id: "viento", x: 2048, y: 1350, radio: 110 }, { id: "cielo", x: 2048, y: 2250, radio: 120 }, { id: "huellas", x: 2048, y: 2550, radio: 120 }, { id: "grafiti", x: 2048, y: 2850, radio: 120 }, { id: "cumbre", x: 2048, y: 3200, radio: 130 }] });

// ───── CIRCUITO: óvalo de asfalto (elipse) hecho con 48 salas-trapecio; carrera de 3 vueltas con 5 rivales ─────
{
  const cx = 5000, cy = 3400, A = 4200, B = 2600, W = 250, N = 48, pt = (t, o = 0) => { const nx = B * Math.cos(t), ny = A * Math.sin(t), l = Math.hypot(nx, ny); return [Math.round(cx + A * Math.cos(t) + nx / l * o), Math.round(cy + B * Math.sin(t) + ny / l * o)]; };
  const salas = [], quad = (id, t0, t1, o0, o1, extra, m0 = false, m1 = false) => { const tm = (t0 + t1) / 2, poli = [pt(t0, o0), pt(t0, o1)]; if (m1) poli.push(pt(tm, o1)); poli.push(pt(t1, o1), pt(t1, o0)); if (m0) poli.push(pt(tm, o0));   // m0/m1: vértice intermedio para que las aristas coincidan con las salas vecinas partidas en dos
    salas.push({ id, poligono: poli, suelo: 0, abierta: true, luz: 255, ...extra }); };
  // Prefijo del id = superficie: "t" asfalto, "k" piano (bordillo rojo y blanco, frena), "h" hierba (frena mucho). Más allá de la hierba hay un muro bajo.
  const KB = 70, HB = 520;
  for (let k = 0; k < N; k++) { const t0 = k / N * Math.PI * 2, t1 = (k + 1) / N * Math.PI * 2, tm = (t0 + t1) / 2;
    quad("t" + k, t0, t1, -(W - KB), W - KB, { techo: 60, tinte: k === 0 ? "#ffffff" : k % 2 ? "#a8a8a8" : "#b8b8b8", tex: { suelo: "asfalto", pared: "hormigon", techo: "metal" } }, true, true);
    [[t0, tm, 0], [tm, t1, 1]].forEach(([a, b, h]) => { const c = (k * 2 + h) % 2 ? "#ffffff" : "#d01010";
      quad(`k${k}_${h}i`, a, b, -W, -(W - KB), { techo: 60, tinte: c, tex: { suelo: "piano", pared: "hormigon", techo: "metal" } }); quad(`k${k}_${h}o`, a, b, W - KB, W, { techo: 60, tinte: c, tex: { suelo: "piano", pared: "hormigon", techo: "metal" } }); });
    quad("h" + k + "o", t0, t1, W, W + HB, { techo: 60, tinte: "#b8c8a8", tex: { suelo: "cesped", pared: "hormigon", techo: "metal" } }, true); quad("h" + k + "i", t0, t1, -W - HB, -W, { techo: 60, tinte: "#b8c8a8", tex: { suelo: "cesped", pared: "hormigon", techo: "metal" } }, false, true); }
  const puntos = [], NP = 12; for (let i = 0; i < NP; i++) { const t = i / NP * Math.PI * 2, p = pt(t); puntos.push({ x: p[0], y: p[1], r: 420 }); }
  const ruta = []; for (let i = 0; i < 96; i++) { const p = pt(i / 96 * Math.PI * 2, 0); ruta.push(p); }
  const parrilla = []; for (let r = 0; r < 3; r++) for (const lado of [-1, 1]) { const t = -0.06 * (r + 1) + 0.01, p = pt(t, lado * 85), tg = pt(t + 0.001, lado * 85); parrilla.push({ x: p[0], y: p[1], yaw: Math.round(Math.atan2(-(tg[0] - p[0]), tg[1] - p[1]) * 1000) / 1000 }); }
  const cajas = []; for (let i = 0; i < 8; i++) for (const o of [-130, 0, 130]) { const p = pt((i + 0.5) / 8 * Math.PI * 2 + 0.2, o); cajas.push({ x: p[0], y: p[1] }); }
  out("circuito", { formato: 2, nombre: "circuito", titulo: "Circuito Óvalo", mundo: { fisica: "coche", combate: false, camara: "coche" },
    exterior: { cielo: ["#2a5db0", "#cfe4f2"], niebla: { color: "#cfe4f2", cerca: 1500, lejos: 6500 }, suelo: "cesped" },
    salas, inicio: { x: parrilla[3].x, y: parrilla[3].y, yaw: parrilla[3].yaw },
    carrera: { vueltas: 3, puntos, ruta, parrilla, cajas, jugador: 3, rivales: 5, modelos: ["race", "race-future", "hatchback-sports", "sedan-sports", "taxi", "police"] } });
}

// ───── MÁS CIRCUITOS: la línea central es una curva cerrada (radio polar con armónicos) y se reparte por longitud de arco.
//       Misma construcción que el óvalo: asfalto + piano (kerb) + hierba, con aristas compartidas para que no haya muros. Se valida que no se pegue a sí misma.
function pista(nombre, titulo, f, tema) {
  const { cx, cy, X, Y, arm } = f, W = 250, KB = 70, HB = 520, M = 6000;
  const C = (th) => { let r = 1; for (const [k, a, p] of arm) r += a * Math.cos(k * th + p); return [cx + X * r * Math.cos(th), cy + Y * r * Math.sin(th)]; };
  const th = [], cum = [0]; for (let i = 0; i <= M; i++) { th.push(i / M * Math.PI * 2); if (i) { const a = C(th[i - 1]), b = C(th[i]); cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } }
  const len = cum[M], T = (u) => { u = ((u % 1) + 1) % 1; const L = u * len; let lo = 0, hi = M; while (hi - lo > 1) { const mi = (lo + hi) >> 1; if (cum[mi] <= L) lo = mi; else hi = mi; } return th[lo] + (L - cum[lo]) / (cum[hi] - cum[lo] || 1) * (th[hi] - th[lo]); };
  const c1 = (u) => C(T(u)), pt = (t, o = 0) => { const u = t / (Math.PI * 2), e = 0.0004, a = c1(u - e), b = c1(u + e), c = c1(u), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty); return [Math.round(c[0] + ty / l * o), Math.round(c[1] - tx / l * o)]; };
  // validación: radio de curvatura mínimo y distancia entre tramos lejanos
  const S = 600, Q = []; for (let i = 0; i < S; i++) Q.push(c1(i / S)); let rmin = 1e9, dmin = 1e9;
  for (let i = 0; i < S; i++) { const a = Q[(i + S - 1) % S], b = Q[i], c = Q[(i + 1) % S], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]), ar = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; rmin = Math.min(rmin, ab * bc * ac / (4 * ar || 1e-9));
    for (let j = 0; j < S; j++) { const dj = Math.min(Math.abs(i - j), S - Math.abs(i - j)); if (dj * len / S > 2500) dmin = Math.min(dmin, Math.hypot(Q[j][0] - b[0], Q[j][1] - b[1])); } }
  if (rmin < 1000 || dmin < 1900) throw new Error(`${nombre}: curva demasiado cerrada (radio mín ${rmin.toFixed(0)}, distancia mín ${dmin.toFixed(0)})`);
  const N = Math.ceil(len / 450), salas = [], tx = (k, base) => ({ techo: 60, tinte: base, tex: { suelo: k, pared: "hormigon", techo: "metal" } });
  const quad = (id, t0, t1, o0, o1, extra, m0 = false, m1 = false) => { const tm = (t0 + t1) / 2, poli = [pt(t0, o0), pt(t0, o1)]; if (m1) poli.push(pt(tm, o1)); poli.push(pt(t1, o1), pt(t1, o0)); if (m0) poli.push(pt(tm, o0)); salas.push({ id, poligono: poli, suelo: 0, abierta: true, luz: tema.luz || 255, ...extra }); };
  for (let k = 0; k < N; k++) { const t0 = k / N * Math.PI * 2, t1 = (k + 1) / N * Math.PI * 2, tm = (t0 + t1) / 2;
    quad("t" + k, t0, t1, -(W - KB), W - KB, { techo: 60, tinte: k === 0 ? "#ffffff" : k % 2 ? tema.asf[0] : tema.asf[1], tex: { suelo: "asfalto", pared: "hormigon", techo: "metal" } }, true, true);
    [[t0, tm, 0], [tm, t1, 1]].forEach(([a, b, h]) => { const c = (k * 2 + h) % 2 ? "#ffffff" : tema.kerb; quad(`k${k}_${h}i`, a, b, -W, -(W - KB), tx("piano", c)); quad(`k${k}_${h}o`, a, b, W - KB, W, tx("piano", c)); });
    quad("h" + k + "o", t0, t1, W, W + HB, tx("cesped", tema.hierba), true); quad("h" + k + "i", t0, t1, -W - HB, -W, tx("cesped", tema.hierba), false, true); }
  const NP = Math.round(len / 1800), puntos = []; for (let i = 0; i < NP; i++) { const p = pt(i / NP * Math.PI * 2); puntos.push({ x: p[0], y: p[1], r: 420 }); }
  const NR = Math.round(len / 230), ruta = []; for (let i = 0; i < NR; i++) ruta.push(pt(i / NR * Math.PI * 2, 0));
  const parrilla = []; for (let r = 0; r < 3; r++) for (const lado of [-1, 1]) { const d = 175 + r * 210, t = -d / len * Math.PI * 2, p = pt(t, lado * 85), g = pt(t + 0.001, lado * 85); parrilla.push({ x: p[0], y: p[1], yaw: Math.round(Math.atan2(-(g[0] - p[0]), g[1] - p[1]) * 1000) / 1000 }); }
  const NG = Math.round(len / 2700), cajas = []; for (let i = 0; i < NG; i++) for (const o of [-130, 0, 130]) { const p = pt((i + 0.5) / NG * Math.PI * 2 + 0.2, o); cajas.push({ x: p[0], y: p[1] }); }
  out(nombre, { formato: 2, nombre, titulo, mundo: { fisica: "coche", combate: false, camara: "coche" },
    exterior: { cielo: tema.cielo, niebla: { color: tema.niebla, cerca: 1500, lejos: 6500 }, suelo: "cesped" },
    salas, inicio: { x: parrilla[3].x, y: parrilla[3].y, yaw: parrilla[3].yaw },
    carrera: { vueltas: 3, puntos, ruta, parrilla, cajas, jugador: 3, rivales: 5, modelos: ["race", "race-future", "hatchback-sports", "sedan-sports", "taxi", "police"] } });
  console.log(`${nombre}: ${len.toFixed(0)} u de longitud, ${N} tramos, radio mín ${rmin.toFixed(0)}, distancia mín entre tramos ${dmin.toFixed(0)}`);
}
pista("circuito2", "Circuito Trébol", { cx: 6000, cy: 6000, X: 5200, Y: 5200, arm: [[3, 0.16, 0]] }, { cielo: ["#e0884a", "#ffe2b8"], niebla: "#ffe2b8", asf: ["#a0a0a0", "#acacac"], kerb: "#d01010", hierba: "#c8c890", luz: 245 });
pista("circuito3", "Circuito Riñón", { cx: 6500, cy: 5000, X: 6500, Y: 4200, arm: [[2, 0.12, 0.6], [3, 0.1, 0.4]] }, { cielo: ["#1c2a5a", "#7f93c8"], niebla: "#7f93c8", asf: ["#909090", "#9c9c9c"], kerb: "#1060d0", hierba: "#a0b8a0", luz: 215 });
pista("circuito4", "Circuito Gran Premio", { cx: 7000, cy: 6000, X: 7000, Y: 5500, arm: [[2, 0.14, 0], [3, 0.08, 1.2], [5, 0.05, 0.3]] }, { cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2", asf: ["#a8a8a8", "#b8b8b8"], kerb: "#d01010", hierba: "#b8c8a8", luz: 255 });
