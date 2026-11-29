// Modelos hechos con piezas (caja, cilindro, esfera, cono, cuña) del Modelador de Spk3d.
// Definición JSON: { nombre, tipo: "avion"|"coche"|"personaje"|"objeto", piezas: [{ n, f, p:[x,y,z], r:[rx,ry,rz grados], s:[sx,sy,sz], c:"#rrggbb", e:true|false (espejo en X) }] }
// Convención del motor: el frente del modelo mira a -z, arriba es +y, la base del modelo está en y = 0.
import * as THREE from "../vendor/three.module.js";

export const FORMAS = ["caja", "cilindro", "esfera", "cono", "cuna", "toro"];
export const ESQ0 = () => { const c = []; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) c.push([i - 0.5, j - 0.5, k - 0.5]); return c; };   // 8 esquinas: índice = i + 2j + 4k (x, y, z bajo/alto)
const geos = {};
function geo(f) {
  if (geos[f]) return geos[f];
  let g;
  if (f === "cilindro") g = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
  else if (f === "esfera") g = new THREE.SphereGeometry(0.5, 20, 14);
  else if (f === "toro") g = new THREE.TorusGeometry(0.5, 0.1, 8, 22, Math.PI);   // arco (media rosca): sonrisas, asas, arcos
  else if (f === "cono") g = new THREE.ConeGeometry(0.5, 1, 20);
  else if (f === "cuna") { const sh = new THREE.Shape(); sh.moveTo(-0.5, -0.5); sh.lineTo(0.5, -0.5); sh.lineTo(0.5, 0.5); sh.closePath(); g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); }   // sube hacia +x
  else g = new THREE.BoxGeometry(1, 1, 1);
  return (geos[f] = g);
}
const rad = (d) => (d * Math.PI) / 180;
// Deformación por 8 puntos: cada vértice se recoloca por interpolación trilineal entre las 8 esquinas movidas (d.v). Sirve para cualquier forma.
function deforma(g0, v) {
  const g = g0.clone(), a = g.attributes.position, q = [0, 0, 0];
  for (let n = 0; n < a.count; n++) {
    const u = a.getX(n) + 0.5, w = a.getY(n) + 0.5, t = a.getZ(n) + 0.5; q[0] = q[1] = q[2] = 0;
    for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const f = (i ? u : 1 - u) * (j ? w : 1 - w) * (k ? t : 1 - t), c = v[i + 2 * j + 4 * k]; q[0] += f * c[0]; q[1] += f * c[1]; q[2] += f * c[2]; }
    a.setXYZ(n, q[0], q[1], q[2]);
  }
  a.needsUpdate = true; return g;
}
function malla(d, espejo, i, bordes) {
  const G = d.v && d.v.length === 8 ? deforma(geo(d.f), d.v) : geo(d.f), m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: new THREE.Color(d.c || "#cccccc") }));
  const p = d.p || [0, 0, 0], r = d.r || [0, 0, 0], s = d.s || [10, 10, 10];
  m.position.set(espejo ? -p[0] : p[0], p[1], p[2]);
  m.rotation.set(rad(r[0]), rad(espejo ? -r[1] : r[1]), rad(espejo ? -r[2] : r[2]));   // reflejar en X: giros en Y y Z cambian de signo
  m.scale.set((espejo ? -1 : 1) * Math.max(0.01, s[0]), Math.max(0.01, s[1]), Math.max(0.01, s[2]));   // el espejo refleja también la forma (escala X negativa)
  m.userData = { i, esp: espejo };
  if (bordes) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(G, 30), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })); m.add(l); }
  return m;
}
// Grupo con todas las piezas (y sus espejos). escala 1 = unidades del motor (el muñeco mide ~60).
export function hazModeloPiezas(def, escala = 1, opciones = {}) {
  const g = new THREE.Group(); g.userData.def = def;
  (def.piezas || []).forEach((d, i) => { if (d.oculta) return; g.add(malla(d, false, i, opciones.bordes)); if (d.e) g.add(malla(d, true, i, opciones.bordes)); });
  g.scale.setScalar(escala); return g;
}

// ── ejemplos para empezar
const P = (n, f, p, s, c, extra = {}) => ({ n, f, p, r: [0, 0, 0], s, c, e: false, ...extra });
export const EJEMPLOS = {
  avion: {
    nombre: "avioneta", tipo: "avion", piezas: [
      P("fuselaje", "caja", [0, 14, 4], [10, 10, 44], "#f2f2f2"),
      P("morro", "cono", [0, 14, -22], [10, 8, 10], "#d03030", { r: [-90, 0, 0] }),
      P("helice", "caja", [0, 14, -27], [1.2, 26, 2.5], "#333333"),
      P("buje", "esfera", [0, 14, -26.5], [3, 3, 3], "#555555"),
      P("ala", "caja", [0, 13, -2], [64, 1.6, 11], "#d03030"),
      P("cola vertical", "caja", [0, 22, 24], [1.6, 12, 9], "#d03030"),
      P("estabilizador", "caja", [0, 16, 25], [22, 1.4, 7], "#d03030"),
      P("cabina", "esfera", [0, 19, -3], [8, 6, 13], "#9fd8ff"),
      P("rueda", "cilindro", [7, 4, -8], [8, 3, 8], "#222222", { r: [0, 0, 90], e: true }),
      P("pata", "caja", [7, 8, -8], [1.2, 9, 1.2], "#888888", { e: true }),
      P("rueda cola", "esfera", [0, 3, 26], [4, 4, 4], "#222222"),
    ],
  },
  coche: {
    nombre: "coche", tipo: "coche", piezas: [
      P("carroceria", "caja", [0, 9, 0], [24, 8, 50], "#d03030"),
      P("cabina", "caja", [0, 16, 3], [20, 8, 24], "#a02020"),
      P("parabrisas", "caja", [0, 16.5, -9.5], [18, 6, 1], "#9fd8ff"),
      P("rueda", "cilindro", [13, 5, -15], [10, 4, 10], "#222222", { r: [0, 0, 90], e: true }),
      P("rueda trasera", "cilindro", [13, 5, 15], [10, 4, 10], "#222222", { r: [0, 0, 90], e: true }),
      P("faro", "caja", [8, 10, -25.2], [4, 3, 0.8], "#ffe27a", { e: true }),
    ],
  },
  personaje: {
    nombre: "personaje", tipo: "personaje", piezas: [
      P("torso", "caja", [0, 30, 0], [15, 18, 9], "#3a6fd0"),
      P("cabeza", "esfera", [0, 49, 0], [16, 17, 16], "#f2c9a0"),
      P("pelo", "esfera", [0, 52, 1.5], [17, 12, 16], "#4a2f1a"),
      P("brazo", "cilindro", [10.5, 30, 0], [5, 17, 5], "#f2c9a0", { e: true, r: [0, 0, 6] }),
      P("pierna", "cilindro", [4, 10, 0], [6, 20, 6], "#2d3a63", { e: true }),
      P("zapato", "caja", [4, 1.5, -1.5], [7, 3, 11], "#222222", { e: true }),
    ],
  },
  objeto: { nombre: "objeto", tipo: "objeto", piezas: [P("bloque", "caja", [0, 10, 0], [20, 20, 20], "#e0a020")] },
};
// puntos ya deformados: parte de abajo escalada b y parte de arriba escalada t (en x y z): sirve para piernas, brazos, torsos que se afinan
const afila = (b, t) => ESQ0().map(([x, y, z]) => { const k = y < 0 ? b : t; return [+(x * k).toFixed(3), y, +(z * k).toFixed(3)]; });
const piel = "#f2c9a0";
EJEMPLOS.persona = { nombre: "persona", tipo: "personaje", piezas: [
  P("torso", "cilindro", [0, 33, 0], [14, 19, 9], "#3a6fd0", { v: afila(0.78, 1) }),
  P("cadera", "esfera", [0, 24, 0], [11.5, 7, 8.5], "#2d3a63"),
  P("cuello", "cilindro", [0, 44.5, 0], [4.2, 3, 4.2], piel),
  P("cabeza", "esfera", [0, 53, 0], [13, 15, 13], piel),
  P("pelo", "esfera", [0, 56.5, 1.6], [14, 10.5, 13.5], "#4a2f1a"),
  P("ojo", "esfera", [2.7, 54, -5.9], [3.2, 3.8, 1.6], "#ffffff", { e: true }),
  P("pupila", "esfera", [2.7, 54, -6.6], [1.6, 2.2, 1], "#1d1d1d", { e: true }),
  P("nariz", "esfera", [0, 51.8, -6.7], [2, 2.6, 3], "#e0b088"),
  P("boca", "toro", [0, 49.6, -6.4], [4.6, 3, 1.4], "#7a2a2a", { r: [0, 0, 180] }),
  P("oreja", "esfera", [6.6, 53, 0], [1.6, 3.2, 2.4], piel, { e: true }),
  P("brazo", "cilindro", [9.4, 34.5, 0], [4.4, 17, 4.4], "#3a6fd0", { e: true, r: [0, 0, 7], v: afila(0.75, 1) }),
  P("mano", "esfera", [11.4, 24.8, 0], [4.4, 4.8, 4.4], piel, { e: true }),
  P("pierna", "cilindro", [3.7, 11.5, 0], [6, 23, 6], "#2d3a63", { e: true, v: afila(0.62, 1) }),
  P("zapato", "esfera", [3.7, 2.2, -1.6], [6.4, 4.4, 10.5], "#222222", { e: true }),
] };
EJEMPLOS.mujer = { nombre: "mujer", tipo: "personaje", piezas: [
  P("torso", "cilindro", [0, 33.5, 0], [11.5, 17, 8], "#d0508a", { v: afila(0.8, 1) }),
  P("falda", "cilindro", [0, 21.5, 0], [13.5, 13, 10], "#7a3fa0", { v: afila(1.45, 0.85) }),
  P("cuello", "cilindro", [0, 44, 0], [3.6, 3, 3.6], piel),
  P("cabeza", "esfera", [0, 52.5, 0], [12.5, 14.5, 12.5], piel),
  P("pelo", "esfera", [0, 56, 1.6], [14, 10.5, 14], "#7a3b1c"),
  P("melena", "cilindro", [0, 46, 4.6], [13.6, 20, 5], "#7a3b1c", { v: afila(0.7, 1) }),
  P("flequillo", "esfera", [0, 57, -3.2], [12, 5, 6], "#7a3b1c"),
  P("ojo", "esfera", [2.6, 53.5, -5.7], [3.2, 3.8, 1.6], "#ffffff", { e: true }),
  P("pupila", "esfera", [2.6, 53.5, -6.4], [1.7, 2.3, 1], "#2a1a10", { e: true }),
  P("pestana", "caja", [2.8, 55.6, -6.1], [3.8, 0.5, 0.6], "#1d1d1d", { e: true, r: [0, 0, 10] }),
  P("nariz", "esfera", [0, 51.4, -6.5], [1.7, 2.1, 2.4], "#e8b898"),
  P("boca", "toro", [0, 49.2, -6.2], [4, 2.6, 1.3], "#d02a4a", { r: [0, 0, 180] }),
  P("oreja", "esfera", [6.3, 52.5, 0], [1.4, 2.8, 2.2], piel, { e: true }),
  P("brazo", "cilindro", [8, 34.5, 0], [3.6, 16, 3.6], piel, { e: true, r: [0, 0, 7], v: afila(0.72, 1) }),
  P("mano", "esfera", [9.8, 25, 0], [3.8, 4.4, 3.8], piel, { e: true }),
  P("pierna", "cilindro", [3.2, 8.5, 0], [5, 17, 5], piel, { e: true, v: afila(0.6, 1) }),
  P("zapato", "esfera", [3.2, 1.8, -1.2], [5.4, 3.6, 8.6], "#b02a50", { e: true }),
] };
EJEMPLOS.heroe = { nombre: "heroe", tipo: "personaje", piezas: [
  P("torso", "cilindro", [0, 36, 0], [15.5, 19, 9.5], "#3d5a3a", { v: afila(0.8, 1.05) }),
  P("chaleco", "caja", [0, 37, -0.3], [16, 13, 10.6], "#2a3a2a", { v: afila(0.88, 1) }),
  P("bolsillo", "caja", [3.8, 33.5, -5.5], [4.4, 3.8, 1.8], "#1f2a1f", { e: true }),
  P("cinturon", "cilindro", [0, 27.5, 0], [12.8, 2.4, 8.8], "#3a2a1a"),
  P("hebilla", "caja", [0, 27.5, -4.6], [3, 2.2, 1], "#c8a040"),
  P("cadera", "esfera", [0, 25, 0], [12.4, 6.5, 8.8], "#4a4a3a"),
  P("cuello", "cilindro", [0, 47.5, 0], [5.2, 3, 5.2], piel),
  P("cabeza", "esfera", [0, 55.5, 0], [13.5, 15, 13.5], piel),
  P("casco", "esfera", [0, 58.5, 0.8], [15.4, 11.5, 15.4], "#3a4a3a"),
  P("visera", "cuna", [0, 56.2, -7.6], [12.4, 1.6, 5.4], "#2a2a2a", { r: [0, -90, 0] }),
  P("gafas", "caja", [0, 55.2, -6.9], [12, 3.2, 1.6], "#10202a"),
  P("cristal", "caja", [0, 55.2, -7.8], [10.8, 2, 0.5], "#4ac8ff"),
  P("nariz", "esfera", [0, 52.6, -7], [2.2, 2.8, 3.2], "#e0b088"),
  P("boca", "toro", [0, 50.2, -6.6], [4.8, 3, 1.4], "#7a2a2a", { r: [0, 0, 180] }),
  P("oreja", "esfera", [6.9, 54.5, 0], [1.6, 3.2, 2.4], piel, { e: true }),
  P("mochila", "caja", [0, 38, 7.6], [12.4, 16, 6.4], "#4a5a3a", { v: afila(0.85, 1) }),
  P("saco", "cilindro", [0, 26, 8], [4.6, 13, 4.6], "#6a5a3a", { r: [0, 0, 90] }),
  P("hombrera", "esfera", [10, 45.5, 0], [7.4, 6.2, 7.4], "#2a3a2a", { e: true }),
  P("brazo", "cilindro", [10.8, 38, 0], [5.6, 17.5, 5.6], "#3d5a3a", { e: true, r: [0, 0, 8], v: afila(0.8, 1) }),
  P("guante", "esfera", [12.9, 27.2, 0], [5.8, 6, 5.8], "#2a2a2a", { e: true }),
  P("pierna", "cilindro", [4.2, 14, 0], [7.4, 26, 7.4], "#4a4a3a", { e: true, v: afila(0.72, 1) }),
  P("rodillera", "esfera", [4.2, 15.5, -3.2], [5.6, 5.6, 3.2], "#2a2a2a", { e: true }),
  P("bota", "caja", [4.2, 3.8, -1.4], [7.6, 7.6, 11.4], "#2a1f18", { e: true, v: afila(1.05, 0.9) }),
  P("suela", "caja", [4.2, 0.9, -1.4], [7.9, 1.8, 11.9], "#111111", { e: true }),
] };
EJEMPLOS.aventurera = { nombre: "aventurera", tipo: "personaje", piezas: [
  P("suela", "caja", [3.5, 0.8, -1.4], [6.6, 1.6, 10.8], "#111111", { e: true }),
  P("bota", "caja", [3.5, 3.6, -1.4], [6.2, 6.4, 10], "#232323", { e: true, v: afila(1.05, 0.9) }),
  P("caña", "cilindro", [3.5, 8.6, 0], [6.1, 5, 6.1], "#232323", { e: true }),
  P("bajo pantalon", "cilindro", [3.5, 10.6, 0], [7.6, 4.4, 7.6], "#4f5544", { e: true }),
  P("pierna", "cilindro", [3.5, 21, 0], [6.6, 21, 6.6], "#5a6050", { e: true, v: afila(0.68, 1) }),
  P("mancha", "caja", [3.8, 23, -3.4], [3.4, 4.6, 0.6], "#3a4030", { e: true }),
  P("mancha 2", "caja", [2.6, 15.5, -3.2], [2.6, 3.4, 0.6], "#7a806a", { e: true }),
  P("rodillera", "caja", [3.5, 17.5, -3.7], [4.8, 6.2, 2.4], "#6a7058", { e: true }),
  P("cadera", "esfera", [0, 30.5, 0], [11.4, 8, 7.8], "#5a6050"),
  P("cinturon", "cilindro", [0, 33, 0], [11.8, 3, 8], "#1f1f1f"),
  P("cartucho", "cilindro", [3.2, 33, -4.2], [1.3, 2.4, 1.3], "#c8a040", { e: true }),
  P("cartucho 2", "cilindro", [5, 33, -3.6], [1.3, 2.4, 1.3], "#b03030", { e: true }),
  P("torso", "cilindro", [0, 40.5, 0], [11.4, 16, 7.4], "#26a69a", { v: afila(0.76, 1.02) }),
  P("pecho", "esfera", [2.6, 43, -2.8], [5, 4.6, 3.6], "#26a69a", { e: true }),
  P("cuello", "cilindro", [0, 49.3, 0], [3.6, 3, 3.6], piel),
  P("hombro", "esfera", [6.6, 46.4, 0], [4.6, 4.6, 4.6], "#26a69a", { e: true }),
  P("manga", "cilindro", [7.2, 43.6, 0], [4.4, 7, 4.4], "#26a69a", { e: true, r: [0, 0, 8], v: afila(0.85, 1) }),
  P("antebrazo", "cilindro", [8.6, 36.2, 0], [3.5, 10.6, 3.5], piel, { e: true, r: [0, 0, 6], v: afila(0.7, 1) }),
  P("mano", "esfera", [9.5, 30.4, 0], [3.6, 4.8, 3], piel, { e: true }),
  P("cabeza", "esfera", [0, 56.6, 0], [11, 13, 11.2], piel, { v: afila(0.82, 1) }),
  P("ojo", "esfera", [2.4, 56.4, -5.1], [2.7, 2.7, 1.4], "#ffffff", { e: true }),
  P("iris", "esfera", [2.4, 56.4, -5.75], [1.6, 1.8, 0.8], "#3a8ac8", { e: true }),
  P("ceja", "caja", [2.5, 58.5, -5.2], [3.2, 0.5, 0.6], "#b09050", { e: true, r: [0, 0, -8] }),
  P("nariz", "esfera", [0, 54.4, -5.9], [1.6, 2.1, 2.4], "#e8b898"),
  P("boca", "toro", [0, 52.1, -5.5], [3.6, 2.4, 1.2], "#d0605a", { r: [0, 0, 180] }),
  P("oreja", "esfera", [5.5, 56, 0], [1.2, 2.6, 2], piel, { e: true }),
  P("pelo", "esfera", [0, 59, 1.2], [11.8, 8.6, 12], "#e8d08a"),
  P("mechon", "esfera", [4.6, 55.6, -2.6], [2.4, 7, 5], "#e8d08a", { e: true }),
  P("coleta", "esfera", [0, 55.5, 6.4], [3.6, 3.6, 3.6], "#e8d08a"),
  P("coleta 2", "cilindro", [0, 51.4, 7.4], [2.8, 9, 2.8], "#e8d08a", { r: [18, 0, 0], v: afila(0.5, 1) }),
  P("gorra", "esfera", [0, 60.2, 1.4], [12.4, 6.4, 12.6], "#e0562a"),
  P("visera gorra", "caja", [0, 58.6, 7.2], [8.6, 0.8, 4.4], "#e0562a", { r: [-14, 0, 0] }),
] };
EJEMPLOS.criatura = { nombre: "criatura", tipo: "personaje", piezas: [
  P("cuerpo", "esfera", [0, 17, 0], [28, 26, 24], "#5ac86a"),
  P("barriga", "esfera", [0, 14, -7], [18, 16, 12], "#d8f2b8"),
  P("ojo", "esfera", [5.2, 24, -9.5], [8, 9, 4], "#ffffff", { e: true }),
  P("pupila", "esfera", [5.2, 24, -11.6], [3.6, 4.6, 2], "#111111", { e: true }),
  P("boca", "toro", [0, 17.5, -11.6], [9, 6, 2], "#7a2a2a", { r: [0, 0, 180] }),
  P("oreja", "cono", [8.5, 33, -1], [6, 9, 6], "#5ac86a", { e: true, r: [0, 0, -18] }),
  P("pie", "esfera", [6, 2.2, -3], [8, 4.4, 11], "#3fa050", { e: true }),
  P("brazo", "esfera", [14.5, 15, -2], [5.5, 9, 5.5], "#5ac86a", { e: true, r: [0, 0, -20] }),
  P("cola", "cono", [0, 8, 12], [6, 14, 6], "#3fa050", { r: [70, 0, 0] }),
] };
EJEMPLOS.real = { nombre: "persona real", tipo: "personaje", base: "maniqui", poseBase: "Idle_Loop", piezas: [] };   // maniquí realista sin piezas: se viste con la ropa y se le añade equipo
EJEMPLOS["real hombre"] = { nombre: "hombre real", tipo: "personaje", base: "humano", humano: { macro: { genero: 1, edad: 0.5, african: 0, asian: 0, caucasian: 1 }, mod: {}, ojo: "#4a7ab0", pelo: { e: "corto hombre 2", c: "#3b2a1d" } }, piezas: [] };   // MakeHuman: hombre (peinado real de MakeHuman: el «corto» procedural parece un casco)
EJEMPLOS["real mujer"] = { nombre: "mujer real", tipo: "personaje", base: "humano", humano: { macro: { genero: 0, edad: 0.5, african: 0, asian: 0, caucasian: 1 }, mod: { "breast/size:menos|mas": 0.7 }, ojo: "#4a7ab0", pelo: { e: "bob con flequillo", c: "#4a2f1c" } }, piezas: [] };   // MakeHuman: mujer con el pecho mejorado
export const clonaDef = (d) => JSON.parse(JSON.stringify(d));
