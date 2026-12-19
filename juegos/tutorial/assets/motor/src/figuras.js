// Personajes y objetos hechos con formas simples (sin ficheros de modelo).
// Personaje (npc): { tipo, color, escala, sombrero }  ·  Objeto (cosa): { forma, color, escala, texto }
import * as THREE from "../vendor/three.module.js";
import { esModelo, hazModelo } from "./objeto3d.js";

export const TIPOS_PERSONAJE = ["humano", "robot", "perro", "gato", "fantasma", "slime", "mago"];
export const FORMAS_OBJETO = ["gema", "estrella", "moneda", "corazon", "llave", "cofre", "botella", "cartel", "flor", "arbol", "roca", "farol"];

const mat = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
const oscuro = (c, k = 0.7) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const caja = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m; };
const esf = (r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const cil = (r1, r2, h, c, x = 0, y = 0, z = 0, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c)); m.position.set(x, y, z); return m; };
const cono = (r, h, c, x = 0, y = 0, z = 0) => cil(0, r, h, c, x, y, z);
const ojos = (g, y, z, sep = 4, r = 2) => { g.add(esf(r, "#ffffff", -sep, y, z), esf(r, "#ffffff", sep, y, z), esf(r * 0.5, "#111111", -sep, y, z - r * 0.6), esf(r * 0.5, "#111111", sep, y, z - r * 0.6)); };

// El personaje mira hacia -z local (igual que el muñeco original).
export function hazPersonaje(spec = {}) {
  const c = spec.color || "#3aa86b", t = spec.tipo || "humano", g = new THREE.Group();
  if (t === "humano" || t === "mago") {
    const cu = new THREE.Mesh(new THREE.CapsuleGeometry(13, 26, 3, 8), mat(c)); cu.position.y = 26;
    const ca = esf(9, "#e8c9a0", 0, 50, 0); g.add(cu, ca, caja(12, 4, 4, "#101010", 0, 51, -8)); g.userData = { cu, ca };
    if (t === "mago") { g.add(cono(11, 22, oscuro(c, 0.6), 0, 66, 0), cil(13, 13, 2, oscuro(c, 0.5), 0, 56, 0, 14)); g.add(cil(1.5, 1.5, 44, "#8b5a2b", 20, 24, -4), esf(4, "#7fe0ff", 20, 47, -4)); }
  } else if (t === "robot") {
    g.add(caja(26, 28, 20, c, 0, 24, 0), caja(20, 16, 16, oscuro(c, 0.85), 0, 46, 0), caja(14, 4, 3, "#7fe0ff", 0, 47, -8.5), cil(1, 1, 10, "#888", 0, 58, 0, 6), esf(3, "#ff5050", 0, 64, 0), caja(6, 18, 6, oscuro(c), -17, 24, 0), caja(6, 18, 6, oscuro(c), 17, 24, 0), caja(8, 10, 8, oscuro(c, 0.6), -7, 5, 0), caja(8, 10, 8, oscuro(c, 0.6), 7, 5, 0));
    g.userData = { cu: g.children[0], ca: g.children[1] };
  } else if (t === "perro" || t === "gato") {
    const gato = t === "gato", L = gato ? 0.85 : 1;
    const cu = esf(1, c, 0, 18, 0, 11 * L, 10 * L, 20 * L), cb = esf(9 * L, c, 0, 28, -17 * L); g.add(cu, cb);
    for (const x of [-6, 6]) for (const z of [-10, 10]) g.add(cil(2.5, 2.5, 12, oscuro(c), x, 6, z * L, 6));
    g.add(cil(2, 1.5, 18, c, 0, 26, 18 * L, 6)); g.children[g.children.length - 1].rotation.x = -0.9;
    if (gato) g.add(cono(3.5, 8, c, -5, 38, -17), cono(3.5, 8, c, 5, 38, -17)); else g.add(caja(4, 10, 3, oscuro(c, 0.6), -9, 26, -17), caja(4, 10, 3, oscuro(c, 0.6), 9, 26, -17), esf(3, "#222", 0, 27, -26));
    ojos(g, 31, -24, 4, 2); g.userData = { cu, ca: cb };
  } else if (t === "fantasma") {
    const cu = new THREE.Mesh(new THREE.CapsuleGeometry(14, 22, 4, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.8 })); cu.position.y = 34; g.add(cu);
    ojos(g, 40, -12, 5, 3.5); g.add(esf(3, "#222", 0, 30, -13, 1, 1.4, 0.5)); g.userData = { cu, ca: cu };
  } else {                                                              // slime
    const cu = esf(1, c, 0, 12, 0, 18, 13, 18); g.add(cu); ojos(g, 16, -14, 6, 3.5); g.add(esf(2, "#222", 0, 8, -16, 2, 0.8, 0.5)); g.userData = { cu, ca: cu };
  }
  if (spec.sombrero && t !== "mago" && ["humano", "robot", "perro", "gato"].includes(t)) { const y = t === "humano" ? 58 : t === "robot" ? 55 : 36; g.add(cil(11, 11, 2, spec.sombrero, 0, y, 0, 14), cil(7, 7, 8, spec.sombrero, 0, y + 5, 0, 12)); }
  if (spec.escala && spec.escala !== 1) g.scale.setScalar(spec.escala);
  return g;
}

// El objeto tiene su base en y=0 local; flota/gira según flota.
export function hazObjeto(spec = {}) {
  if (spec.fis) {                                                   // cuerpo rígido: centrado en el origen para que gire sobre sí mismo
    const color = spec.color || "#c9985a", g = new THREE.Group();
    g.add(spec.forma === "bola" ? esf(spec.radio, color, 0, 0, 0) : caja(spec.lado * 0.96, spec.lado * 0.96, spec.lado * 0.96, color, 0, 0, 0)); g.userData.flota = false; return g;
  }
  if (esModelo(spec.forma)) return hazModelo(spec.forma, spec.escala || 1, { flota: spec.flota, giro: spec.giro });
  const c = spec.color || "#ffd23a", f = spec.forma || "gema", g = new THREE.Group(); let flota = false;
  if (f === "gema") { g.add(new THREE.Mesh(new THREE.OctahedronGeometry(10), mat(c))); g.children[0].position.y = 12; flota = true; }
  else if (f === "estrella") { const m = new THREE.Mesh(new THREE.OctahedronGeometry(11), mat(c)); m.scale.set(1, 1, 0.35); m.position.y = 14; const m2 = m.clone(); m2.rotation.z = Math.PI / 4; g.add(m, m2); flota = true; }
  else if (f === "moneda") { const m = cil(9, 9, 2.5, c, 0, 12, 0, 16); m.rotation.x = Math.PI / 2; g.add(m); flota = true; }
  else if (f === "corazon") { for (const s of [-1, 1]) g.add(esf(6, c, s * 5, 16, 0)); const p = cono(11, 14, c, 0, 8, 0); p.rotation.z = Math.PI; g.add(p); flota = true; }
  else if (f === "nota") { const h = caja(18, 1, 22, "#f2e8c6", 0, 14, 0); g.add(h, caja(12, 0.4, 1.6, "#5a4a30", 0, 14.8, -5), caja(12, 0.4, 1.6, "#5a4a30", 0, 14.8, 0), caja(8, 0.4, 1.6, "#5a4a30", -2, 14.8, 5)); h.rotation.x = 0; flota = true; }
  else if (f === "llave") { const a = cil(5, 5, 2, c, 0, 20, 0, 12); a.rotation.x = Math.PI / 2; g.add(a, caja(2.5, 16, 2.5, c, 0, 10, 0), caja(6, 3, 2.5, c, 4, 4, 0), caja(5, 3, 2.5, c, 3.5, 9, 0)); flota = true; }
  else if (f === "globo") { g.add(esf(12, c, 0, 24, 0, 1, 1.18, 1), cil(0.35, 0.35, 12, "#dddddd", 0, 7, 0, 4)); flota = true; }
  else if (f === "cofre") g.add(caja(26, 14, 16, "#8b5a2b", 0, 7, 0), cil(8, 8, 26, "#a06a33", 0, 14, 0, 12), caja(4, 5, 2, c, 0, 11, -8.5)), g.children[1].rotation.z = Math.PI / 2;
  else if (f === "botella") { g.add(cil(5, 5, 14, c, 0, 8, 0, 10), cil(2.2, 4, 6, c, 0, 18, 0, 8), cil(2.4, 2.4, 3, "#a0733a", 0, 23, 0, 8), caja(6, 0.5, 5, "#fff6d8", 0, 8, -4.6)); g.children.forEach((m, i) => { if (i < 2) m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.75 }); }); }
  else if (f === "cartel") {
    g.add(cil(1.8, 1.8, 30, "#7a4f2a", 0, 15, 0, 6)); const tab = caja(34, 20, 2.5, "#c9985a", 0, 36, 0); tab.rotation.z = 0.04; g.add(tab);
    if (spec.texto) { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 150; const x = cv.getContext("2d"); x.fillStyle = "#c9985a"; x.fillRect(0, 0, 256, 150); x.fillStyle = "#3b2410"; x.font = "700 30px system-ui"; x.textAlign = "center"; const pal = String(spec.texto).split(" "), ls = []; let l = ""; for (const p of pal) { if ((l + " " + p).length > 13 && l) { ls.push(l); l = p; } else l = l ? l + " " + p : p; } ls.push(l); ls.slice(0, 4).forEach((s, i, a) => x.fillText(s, 128, 75 + (i - (a.length - 1) / 2) * 34 + 10)); const tx = new THREE.CanvasTexture(cv); for (const z of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(31, 17), new THREE.MeshBasicMaterial({ map: tx })); p.position.set(0, 36, z); if (z < 0) p.rotation.y = Math.PI; g.add(p); } }
  }
  else if (f === "flor") { g.add(cil(1, 1, 16, "#3a9a3a", 0, 8, 0, 5)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(esf(3.5, c, Math.cos(a) * 5, 17, Math.sin(a) * 5)); } g.add(esf(3, "#ffe070", 0, 17, 0)); }
  else if (f === "arbol") { g.add(cil(3, 4, 22, "#7a4f2a", 0, 11, 0, 7), esf(14, c === "#ffd23a" ? "#3f9a45" : c, 0, 32, 0), esf(10, oscuro(c === "#ffd23a" ? "#3f9a45" : c, 0.85), 5, 42, 3)); }
  else if (f === "roca") { const m = esf(1, c === "#ffd23a" ? "#8a8a92" : c, 0, 7, 0, 14, 9, 11); g.add(m, esf(1, oscuro(c === "#ffd23a" ? "#8a8a92" : c, 0.85), 8, 4, 5, 8, 5, 6)); }
  else if (f === "farol") { g.add(cil(1.5, 2, 34, "#444", 0, 17, 0, 6), caja(8, 10, 8, "#ffe9a0", 0, 38, 0), cono(7, 6, "#444", 0, 46, 0)); }
  else g.add(new THREE.Mesh(new THREE.OctahedronGeometry(10), mat(c)));
  g.userData.flota = flota; if (spec.escala && spec.escala !== 1) g.scale.setScalar(spec.escala);
  return g;
}
