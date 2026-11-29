// Piel y ropa con texturas para el maniquí realista (Quaternius, CC0): el cuerpo se divide por zonas (según el hueso dominante de cada triángulo)
// y cada zona lleva una textura generada por código: piel, tela, vaquero, camuflaje, cuero o liso.
import * as THREE from "../vendor/three.module.js";

export const TIPOS = ["liso", "tela", "vaquero", "camuflaje", "cuero", "piel"];
export const ROPA0 = { piel: "#dcae8c", mangas: "corta", camiseta: { c: "#e9e9ec", t: "tela" }, pantalon: { c: "#3d5d8e", t: "vaquero" }, zapatos: { c: "#f2f2f2", t: "cuero" } };
export const ROPAS = {
  Casual: { ...ROPA0 },
  Militar: { piel: "#c99a78", mangas: "larga", camiseta: { c: "#5c6650", t: "camuflaje" }, pantalon: { c: "#5c6650", t: "camuflaje" }, zapatos: { c: "#1f1f1f", t: "cuero" } },
  Deporte: { piel: "#e6b99a", mangas: "corta", camiseta: { c: "#d83a3a", t: "tela" }, pantalon: { c: "#1f2430", t: "liso" }, zapatos: { c: "#ffffff", t: "tela" } },
  Invierno: { piel: "#d4a283", mangas: "larga", camiseta: { c: "#6a4a30", t: "cuero" }, pantalon: { c: "#2a2a30", t: "vaquero" }, zapatos: { c: "#3a2a1c", t: "cuero" } },
};
const ORDEN = ["piel", "camiseta", "pantalon", "zapatos"];
const regionDe = (n, mangas) => /head|neck|hand|f_|thumb/.test(n) ? "piel" : /forearm/.test(n) ? (mangas === "larga" ? "camiseta" : "piel") : /shoulder|upper_arm|spine/.test(n) ? "camiseta" : /foot|toe/.test(n) ? "zapatos" : "pantalon";

const sombra = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).convertLinearToSRGB().getHexString();   // k<1 oscurece, k>1 aclara (en sRGB aproximado)
const clr = (hex, k) => { const c = new THREE.Color(hex); const o = { r: c.r, g: c.g, b: c.b }; const f = (v) => Math.max(0, Math.min(1, v * k)); return "#" + new THREE.Color(f(o.r), f(o.g), f(o.b)).getHexString(); };
let sem = 1; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
const cache = new Map();
export function textura(tipo, color) {
  const key = tipo + color; if (cache.has(key)) return cache.get(key); sem = 1234567;
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d");
  const base = new THREE.Color(color).getStyle(); g.fillStyle = base; g.fillRect(0, 0, N, N);
  const ruido = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`; g.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const wrap = (f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };   // para que la textura repita sin cortes
  if (tipo === "tela") { g.strokeStyle = "rgba(0,0,0,0.10)"; g.lineWidth = 1; for (let i = 0; i < N; i += 4) { g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(N, i + 0.5); g.stroke(); g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, N); g.stroke(); } g.strokeStyle = "rgba(255,255,255,0.07)"; for (let i = 2; i < N; i += 4) { g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(N, i + 0.5); g.stroke(); } ruido(1500, 0.08); }
  else if (tipo === "vaquero") { g.strokeStyle = "rgba(255,255,255,0.10)"; g.lineWidth = 1; for (let i = -N; i < N * 2; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); } g.strokeStyle = "rgba(0,0,0,0.12)"; for (let i = -N + 1; i < N * 2; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); } ruido(3000, 0.16);
    for (let i = 0; i < 26; i++) { const x = rnd() * N, y = rnd() * N, r = 20 + rnd() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.07)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; wrap((dx, dy) => { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }); } }   // desgaste
  else if (tipo === "camuflaje") { const pal = [clr(color, 0.55), clr(color, 1.3), clr(color, 0.32)]; for (let c = 0; c < 3; c++) for (let i = 0; i < 16; i++) { const x = rnd() * N, y = rnd() * N, rx = 14 + rnd() * 34, ry = 8 + rnd() * 22, rot = rnd() * 3.14; g.fillStyle = pal[c]; wrap((dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, rot, 0, 6.2832); g.fill(); }); } ruido(2200, 0.1); }
  else if (tipo === "cuero") { ruido(5000, 0.14); g.strokeStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 90; i++) { const x = rnd() * N, y = rnd() * N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 16, y + (rnd() - 0.5) * 16); g.stroke(); } }
  else if (tipo === "piel") { for (let i = 0; i < 40; i++) { const x = rnd() * N, y = rnd() * N, r = 16 + rnd() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r), t = rnd() < 0.5 ? "255,120,110" : "230,190,120"; gr.addColorStop(0, `rgba(${t},0.10)`); gr.addColorStop(1, `rgba(${t},0)`); g.fillStyle = gr; wrap((dx, dy) => { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }); } ruido(2500, 0.05); }
  else ruido(2000, 0.07);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}
function reagrupa(g0, sk, mangas) {
  g0.userData.rg ||= {}; if (g0.userData.rg[mangas]) return g0.userData.rg[mangas];
  const g = g0.clone(), pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = pos.count, reg = new Uint8Array(n), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    let mj = 0, mw = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > mw) { mw = w; mj = c; } }
    const b = sk.bones[si.getComponent(i, mj)]; reg[i] = ORDEN.indexOf(regionDe(b ? b.name : "", mangas));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); uv[i * 2] = Math.atan2(x, z) / (2 * Math.PI) * 5; uv[i * 2 + 1] = y * 4.5;   // proyección cilíndrica alrededor del eje vertical
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); const ix = g0.index.array, cub = [[], [], [], []];
  for (let t = 0; t < ix.length; t += 3) cub[reg[ix[t]]].push(ix[t], ix[t + 1], ix[t + 2]);
  const todo = [].concat(...cub); g.setIndex(new THREE.BufferAttribute(new Uint32Array(todo), 1)); g.clearGroups(); let ini = 0; cub.forEach((a, k) => { if (a.length) { g.addGroup(ini, a.length, k); ini += a.length; } });
  return (g0.userData.rg[mangas] = g);
}
// root = el maniquí clonado; ropa = { piel, mangas, camiseta:{c,t}, pantalon:{c,t}, zapatos:{c,t} }; matcap = textura de volumen
export function aplicaRopa(root, ropa = {}, matcap) {
  const R = { ...ROPA0, ...ropa }, mk = (t, c) => new THREE.MeshMatcapMaterial({ map: textura(t, c), matcap, color: 0xffffff }), mats = [mk("piel", R.piel), mk(R.camiseta.t, R.camiseta.c), mk(R.pantalon.t, R.pantalon.c), mk(R.zapatos.t, R.zapatos.c)];
  root.traverse((o) => { if (!o.isSkinnedMesh) return; o.userData.geoOrig ||= o.geometry; o.geometry = reagrupa(o.userData.geoOrig, o.skeleton, R.mangas); o.material = mats; });
}
