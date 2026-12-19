// Muñeco animado (estilo Mii): cabeza, torso, brazos y piernas con rodilla y codo.
// Apariencia en un objeto sencillo y animaciones por estado: quieto, anda, corre, salta, cae, agacha.
// Mira hacia -z local (igual que el resto de figuras). Positivo en rotation.x = adelante.
import * as THREE from "../vendor/three.module.js";
import { Locomocion } from "./locomocion.js";

export const APARIENCIA_BASE = { piel: "#f2c9a0", pelo: "#4a2f1a", peloEstilo: "corto", camisa: "#3a6fd0", pantalon: "#2d3a63", zapatos: "#222222", altura: 1, ancho: 1, cabeza: 1, ojos: "#1d1d1d", ojosTipo: "normal", boca: "sonrisa", barba: false, gafas: false, sombrero: "" };
export const OPCIONES = { peloEstilo: ["calvo", "corto", "largo", "punk", "coleta", "gorro"], ojosTipo: ["normal", "grandes", "felices"], boca: ["sonrisa", "neutral", "o"] };
export const PRESETS = {
  "Chico": {},
  "Chica": { pelo: "#7a3b1c", peloEstilo: "largo", camisa: "#e0508a", pantalon: "#5a4a9a", altura: 0.95, ancho: 0.92 },
  "Fontanero": { pelo: "#3a2312", camisa: "#d03030", pantalon: "#2a55c0", sombrero: "#d03030", barba: true, altura: 0.9, ancho: 1.15, cabeza: 1.1, zapatos: "#5a3a1a" },
  "Elfo": { piel: "#f0d0b0", pelo: "#e8d080", peloEstilo: "coleta", camisa: "#3a9a4a", pantalon: "#7a5a2a", sombrero: "#3a9a4a", altura: 1.05, ancho: 0.9 },
  "Punk": { pelo: "#ff3ca0", peloEstilo: "punk", camisa: "#1a1a1a", pantalon: "#6a1a1a", zapatos: "#aa1a1a", gafas: true },
  "Abuelo": { piel: "#e8c3a0", pelo: "#dddddd", peloEstilo: "calvo", camisa: "#8a6a3a", pantalon: "#444", barba: true, altura: 0.9, ancho: 1.05, gafas: true },
  "Robot-niño": { piel: "#b8c4d0", pelo: "#7fe0ff", peloEstilo: "gorro", camisa: "#e0a020", pantalon: "#556", altura: 0.8, cabeza: 1.3, ojosTipo: "grandes" },
  "Gigante": { piel: "#c9a07a", pelo: "#222", peloEstilo: "corto", camisa: "#5a2a8a", pantalon: "#222", altura: 1.3, ancho: 1.3, cabeza: 0.9 },
};

const M = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
const sombra = (c, k) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); return m; };
const sph = (r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), M(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const cyl = (r1, r2, h, c, x = 0, y = 0, z = 0, seg = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), M(c)); m.position.set(x, y, z); return m; };
const piv = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const lerp = (a, b, k) => a + (b - a) * k;

export class Muneco {
  constructor(ap = {}) { this.loc = new Locomocion(); this.grupo = new THREE.Group(); this.fase = Math.random() * 6; this.t = 0; this.estado = "quieto"; this.pose = null; this.setApariencia(ap); }

  setApariencia(ap) {
    this.ap = { ...APARIENCIA_BASE, ...ap }; const a = this.ap, G = this.grupo;
    while (G.children.length) G.remove(G.children[0]);
    this.root = piv(); G.add(this.root); this.root.scale.set(a.ancho, a.altura, a.ancho);
    const cad = (this.cad = piv(0, 26, 0)); this.root.add(cad);
    // torso
    cad.add(box(15, 18, 10, a.camisa, 0, 10, 0), box(15, 4, 10.2, sombra(a.camisa, 0.8), 0, 2, 0), box(10, 3, 9, a.piel, 0, 20.5, 0));
    this.torso = cad.children[0];
    // cabeza
    const r = 9 * a.cabeza, cab = (this.cab = piv(0, 22 + r, 0)); cad.add(cab);
    cab.add(sph(r, a.piel, 0, 0, 0, 1, 1.05, 1));
    const ez = r * 0.88, oy = r * 0.1, sep = r * 0.38, big = a.ojosTipo === "grandes" ? 1.5 : 1;
    if (a.ojosTipo === "felices") for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.7, 6, 10, Math.PI), M(a.ojos)); m.position.set(s * sep, oy + 0.5, -ez); cab.add(m); }
    else for (const s of [-1, 1]) cab.add(sph(1.8 * big, "#ffffff", s * sep, oy, -ez * 0.99, 1, 1.25, 0.5), sph(1 * big, a.ojos, s * sep, oy - 0.2, -ez - 0.8 * big, 1, 1.2, 0.5));
    if (a.boca === "sonrisa") { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.55, 6, 12, Math.PI), M("#7a2a2a")); m.rotation.z = Math.PI; m.position.set(0, -r * 0.33 + 1.6, -ez * 0.95); cab.add(m); }
    else if (a.boca === "o") cab.add(sph(1.4, "#7a2a2a", 0, -r * 0.4, -ez * 0.95, 1, 1.2, 0.4)); else cab.add(box(4, 0.8, 0.8, "#7a2a2a", 0, -r * 0.4, -ez * 0.97));
    cab.add(sph(1.2, sombra(a.piel, 0.93), 0, -r * 0.08, -ez - 0.5, 1, 1.2, 1));   // nariz
    if (a.barba) cab.add(sph(r * 0.8, a.pelo, 0, -r * 0.45, -r * 0.35, 1, 0.55, 0.8));
    if (a.gafas) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.8 * big * 0.8, 0.5, 6, 14), M("#111")); m.position.set(s * sep, oy, -ez - 1); cab.add(m); }
    const H = a.pelo, cap = (k = 1.08) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * k, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.44), M(H)); m.position.y = r * 0.1; m.rotation.x = 0.14; return m; };
    const st = a.peloEstilo;
    if (st === "corto") cab.add(cap());
    else if (st === "largo") { cab.add(cap(1.1), box(r * 1.9, r * 1.9, r * 0.5, H, 0, -r * 0.35, r * 0.65)); }
    else if (st === "coleta") { cab.add(cap(1.08), sph(r * 0.35, H, 0, r * 0.1, r * 1.05), box(r * 0.3, r * 1.1, r * 0.3, H, 0, -r * 0.5, r * 1.1)); }
    else if (st === "punk") { cab.add(cap(1.04)); for (let i = -2; i <= 2; i++) { const c = cyl(0, r * 0.22, r * 0.8, H, 0, r * 1.1, i * r * 0.32, 6); c.rotation.x = i * 0.12; cab.add(c); } }
    else if (st === "gorro") { cab.add(cap(1.14), sph(r * 0.25, "#ffffff", 0, r * 1.18, 0)); }
    if (a.sombrero) cab.add(cyl(r * 1.25, r * 1.25, 1.6, a.sombrero, 0, r * 0.62, 0, 18), cyl(r * 0.8, r * 0.85, r * 0.75, a.sombrero, 0, r * 0.98, 0, 14));
    // brazos
    const brazo = (s) => { const h = piv(s * 11, 19, 0); h.add(sph(3.6, a.camisa, 0, 0, 0)); h.add(cyl(2.7, 2.5, 11, a.camisa, 0, -5.5, 0, 8)); const co = piv(0, -11, 0); co.add(cyl(2.4, 2.1, 10, a.piel, 0, -5, 0, 8), sph(2.8, a.piel, 0, -11, 0)); h.add(co); h.userData.co = co; cad.add(h); return h; };
    this.brI = brazo(-1); this.brD = brazo(1);
    // piernas
    const pierna = (s) => { const h = piv(s * 4.2, 0, 0); h.add(cyl(3.6, 3, 13, a.pantalon, 0, -6.5, 0, 8)); const ro = piv(0, -13, 0); ro.add(cyl(3, 2.6, 13, a.pantalon, 0, -6.5, 0, 8), box(6.5, 4, 11, a.zapatos, 0, -14.5, -2)); h.add(ro); h.userData.ro = ro; cad.add(h); return h; };
    this.pI = pierna(-1); this.pD = pierna(1);
    this.pose = null;
  }

  // e = { vel, suelo, vz, agacha }   ·   devuelve el nombre del estado
  anima(dt, e = {}) {
    dt = Math.min(dt, 0.05); this.t += dt; const vel = e.vel || 0, suelo = e.suelo !== false;
    const lo = this.loc.actualiza(dt, vel), vs = this.loc.v;            // velocidad suavizada + histéresis
    const est = !suelo ? ((e.vz || 0) > 40 ? "salta" : "cae") : e.agacha ? "agacha" : lo;
    this.estado = est;
    // la fase del paso avanza con la distancia recorrida (pasos/s ∝ velocidad), con tope para que nunca "vibre"
    if (est === "anda" || est === "corre") this.fase += dt * Math.min(est === "corre" ? 12 : 7.5, est === "corre" ? 5 + vs / 70 : 2.2 + vs / 40);
    const s = Math.sin(this.fase), c = Math.cos(this.fase), P = {
      pI: 0, pD: 0, rI: 0, rD: 0, bI: 0, bD: 0, cI: 0.12, cD: 0.12, bzI: 0.05, bzD: -0.05, incl: 0, cab: 0, tw: 0, dy: 0 };
    const q = this.t;
    if (est === "quieto") { P.bI = P.bD = 0.04 * Math.sin(q * 1.8); P.cI = P.cD = 0.1 + 0.03 * Math.sin(q * 1.8); P.dy = 0.25 * Math.sin(q * 1.8); P.cab = 0.04 * Math.sin(q * 0.9); }
    else if (est === "anda" || est === "corre") {
      const run = est === "corre", A = run ? 1.1 : 0.62, KB = run ? 1.5 : 0.8;
      P.pI = s * A; P.pD = -s * A; P.rI = Math.max(0, -Math.sin(this.fase + 1.0)) * KB; P.rD = Math.max(0, Math.sin(this.fase + 1.0)) * KB;
      const AB = run ? 1.0 : 0.55; P.bI = -s * AB; P.bD = s * AB; P.cI = P.cD = run ? 1.5 : 0.25; P.cI += Math.max(0, s) * 0.2; P.cD += Math.max(0, -s) * 0.2;
      P.incl = run ? 0.2 : 0.05; P.tw = s * (run ? 0.18 : 0.08); P.cab = -P.incl * 0.8; P.dy = Math.abs(c) * (run ? 1.4 : 0.8) - 0.8;
    } else if (est === "salta") { P.pI = 0.75; P.rI = 1.0; P.pD = -0.35; P.rD = 0.3; P.bI = P.bD = 2.5; P.cI = P.cD = 0.3; P.bzI = 0.25; P.bzD = -0.25; P.incl = 0.05; P.cab = 0.1; }
    else if (est === "cae") { const w = Math.sin(q * 16); P.pI = 0.25 + 0.2 * w; P.pD = -0.1 - 0.2 * w; P.rI = 0.4; P.rD = 0.6; P.bI = 0.6 + 0.5 * w; P.bD = 0.6 - 0.5 * w; P.bzI = 1.6; P.bzD = -1.6; P.cI = P.cD = 0.2; P.incl = -0.08; P.cab = 0.2; }
    else if (est === "agacha") { P.pI = P.pD = 1.25; P.rI = P.rD = 2.3; P.bI = P.bD = 0.9; P.cI = P.cD = 0.9; P.incl = 0.38; P.cab = -0.38; if (vs > 18) { P.pI += s * 0.3; P.pD -= s * 0.3; } }
    if (!this.pose) this.pose = { ...P };
    const k = 1 - Math.exp(-(est === "cae" || est === "salta" ? 16 : 14) * dt), o = this.pose; for (const n in P) o[n] = lerp(o[n], P[n], k);
    this.pI.rotation.x = o.pI; this.pD.rotation.x = o.pD; this.pI.userData.ro.rotation.x = -o.rI; this.pD.userData.ro.rotation.x = -o.rD;
    this.brI.rotation.x = o.bI; this.brD.rotation.x = o.bD; this.brI.rotation.z = -o.bzI * 1 + 0.0; this.brD.rotation.z = -o.bzD;
    this.brI.userData.co.rotation.x = o.cI; this.brD.userData.co.rotation.x = o.cD;
    // la cadera baja para que el pie más bajo siga en el suelo
    const hI = 13 * Math.cos(o.pI) + 13 * Math.cos(o.pI - o.rI), hD = 13 * Math.cos(o.pD) + 13 * Math.cos(o.pD - o.rD);
    const suelo_ = suelo ? Math.min(hI, hD) : Math.max(hI, hD); this.cad.position.y = suelo_ + 3.5 + (suelo ? o.dy : 0);
    this.cad.rotation.x = -o.incl; this.cad.rotation.y = o.tw; this.cab.rotation.x = o.cab; this.cab.rotation.y = -o.tw * 1.4;
    return est;
  }
}
