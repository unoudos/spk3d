// Render con Three.js (local, sin CDN). Sin luces: color de vértice (nivel de luz de cada sala) + niebla. Ligero para móvil y TV.
// Mapeo de ejes: juego (x, y, z arriba) → Three (x, z, −y). Con ese mapeo, adelante para un giro `yaw` es (−sin yaw, cos yaw), igual que la física.
import * as THREE from "../vendor/three.module.js";
import { ALTO, OJO } from "./mundo.js";
import { ARMAS } from "./combate.js";
import { construyeDecor } from "./decor.js";
import { hazPersonaje, hazObjeto } from "./figuras.js";
import { creaFigura } from "./modelo.js";
import { yawHacia, giraHacia } from "./locomocion.js";
import { hazModelo, ARMA_MODELO } from "./objeto3d.js";
import { Graficos, graficosActivos } from "./graficos.js";
import { camaraHombro } from "./camara.js";

const TEX_DEF = { suelo: "losas", techo: "piedra", pared: "ladrillo", terreno: "cesped" };
const col = (c) => new THREE.Color(c);
const P = (x, y, z) => [x, z, -y];
const COL_EQ = { rojo: "#d03a3a", azul: "#3a6fd0", bot: "#c24b3a" };

class Malla {                                                       // acumula triángulos con textura/colores; luego se vuelca a una BufferGeometry
  constructor() { this.pos = []; this.uv = []; this.col = []; this.idx = []; }
  v(p, u, v, c) { this.pos.push(p[0], p[1], p[2]); this.uv.push(u, v); if (Array.isArray(c)) this.col.push(c[0], c[1], c[2]); else this.col.push(c, c, c); return this.pos.length / 3 - 1; }
  quadG(a, b, c, d, uvs, l0, l1) { const i = this.v(a, uvs[0], uvs[1], l0); this.v(b, uvs[2], uvs[3], l0); this.v(c, uvs[4], uvs[5], l1); this.v(d, uvs[6], uvs[7], l1); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  quad(a, b, c, d, uvs, l) { const i = this.v(a, uvs[0], uvs[1], l); this.v(b, uvs[2], uvs[3], l); this.v(c, uvs[4], uvs[5], l); this.v(d, uvs[6], uvs[7], l); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  geom() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }
}
function lienzo(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// Plátano: curva con 5 costillas, punta marrón y rabito verde (se dibuja una vez por plátano; son pocos)
function platano() {
  const N = 14, R = 5, pos = [], col = [], idx = [], L = 46;   // x a lo largo; el arco se dobla en z (plano del suelo)
  for (let i = 0; i <= N; i++) { const t = i / N, cx = (t - 0.5) * L * 0.92, cz = -Math.pow(2 * t - 1, 2) * 12 + 12 + 0, rad = 6.2 * Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.88) * Math.PI), 0.55) * (t > 0.9 ? 0.55 : 1) + 0.8;
    const tx = 1, tz = -2 * (2 * t - 1) * 2 * 12 / (L * 0.92), tl = Math.hypot(tx, tz), nx = -tz / tl, nz = tx / tl;                                               // normal en el plano x-z
    for (let k = 0; k < R; k++) { const a = k / R * Math.PI * 2, rr = rad * (k % 2 ? 0.93 : 1), ox = nx * Math.cos(a) * rr, oz = nz * Math.cos(a) * rr, oy = Math.sin(a) * rr * 0.9;
      pos.push(cx + ox, 6 + oy, cz + oz - 6);
      const punta = t < 0.06 || t > 0.95, rabo = t > 0.9, sh = 0.78 + 0.22 * Math.cos(a - 0.6), c = punta && t < 0.5 ? [0.28, 0.17, 0.08] : rabo ? [0.42, 0.5, 0.16] : [1 * sh, 0.83 * sh, 0.1 * sh];
      col.push(c[0], c[1], c[2]); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const a = i * R + k, b = i * R + (k + 1) % R, c2 = (i + 1) * R + k, d = (i + 1) * R + (k + 1) % R; idx.push(a, c2, b, b, c2, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.scale.setScalar(1.05); return m;
}
// Mancha de aceite: charco oscuro de borde irregular con un brillo irisado, tumbado en el suelo
function manchaAceite(n) {
  const g = new THREE.Group(), pts = 22, sh = new THREE.Shape(); let r0 = 92;
  for (let i = 0; i < pts; i++) { const a = i / pts * Math.PI * 2, r = r0 * (0.8 + 0.2 * Math.sin(a * 3 + n) + 0.12 * Math.sin(a * 5 + n * 2.3)); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  sh.closePath();
  const base = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0x0c0a08, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const brillo = new THREE.Mesh(new THREE.RingGeometry(26, 58, 24), new THREE.MeshBasicMaterial({ color: 0x4a3a7a, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const luz = new THREE.Mesh(new THREE.CircleGeometry(15, 12), new THREE.MeshBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  luz.position.set(-26, 26, 0); luz.scale.set(1.6, 0.7, 1);
  const plano = new THREE.Group(); plano.add(base, brillo, luz); plano.rotation.x = -Math.PI / 2; plano.rotation.z = n * 1.3; g.add(plano); return g;
}
export class Vista {
  texUrl(n) { return `${this.base}tex/${n}.jpg`; }
  constructor(canvas, base = "") {
    this.base = base; this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: graficosActivos(), powerPreference: "high-performance" });
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 1.5 : 2)); this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.escena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(90, 1, 8, 9000); this.camO = new THREE.OrthographicCamera(-1, 1, 1, -1, -6000, 9000);
    this.texCache = new Map(); this.matCache = new Map(); this.loader = new THREE.TextureLoader(); this.modo = "primera"; this.camPos = null; this.efectos = []; this.fov = 90; this.zoomIso = 520;
    this.glow = lienzo(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    this.gfx = new Graficos(this);
    this.redimensiona(); const rd = () => { this.redimensiona(); setTimeout(() => this.redimensiona(), 250); setTimeout(() => this.redimensiona(), 800); };   // varias veces: al girar o entrar en pantalla completa el tamaño tarda en asentarse
    addEventListener("resize", rd); addEventListener("orientationchange", rd); document.addEventListener("fullscreenchange", rd); if (window.visualViewport) visualViewport.addEventListener("resize", rd);
  }
  redimensiona() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.ancho = w; this.alto = h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.ajustaOrto(); }
  ajustaOrto() { const a = this.ancho / this.alto, z = this.zoomIso; Object.assign(this.camO, { left: -z * a, right: z * a, top: z, bottom: -z }); this.camO.updateProjectionMatrix(); }

  textura(nombre) {
    if (this.texCache.has(nombre)) return this.texCache.get(nombre);
    const t = this.loader.load(this.texUrl(nombre)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.texCache.set(nombre, t); return t;
  }
  material(nombre) {
    if (!this.matCache.has(nombre)) this.matCache.set(nombre, new THREE.MeshBasicMaterial({ map: this.textura(nombre), vertexColors: true, side: THREE.DoubleSide }));
    const m = this.matCache.get(nombre); m.userData.nombre = nombre; return m;
  }

  // ───── construir el mundo ─────
  cargar(mundo, mapa) {
    this.limpia(); this.carr = null; this.suelo = null; this.camYaw = undefined; this.mundo = mundo; this.mapa = mapa; const ext = mapa.exterior || null, E = this.escena, G = (this.grupo = new THREE.Group()); E.add(G);
    this.camaras = mapa.camaras || []; const mc = mundo.cfg;
    if (ext) {
      const cielo = ext.cielo || ["#2a5db0", "#bcd8ee"], nb = ext.niebla || { color: cielo[1], cerca: 900, lejos: 4200 };
      E.fog = new THREE.Fog(col(nb.color), nb.cerca, nb.lejos); this.cam.far = nb.lejos + 400; this.cam.updateProjectionMatrix(); E.background = col(nb.color); this.cielo = this.domo(cielo[0], cielo[1], nb.color); E.add(this.cielo); this.cielo.scale.setScalar(this.cam.far * 0.92 / 5200); if (ext.horizonte || ext.nubes) this.poneHorizonte(ext.horizonte, ext.nubes, col(nb.color));
    } else { E.fog = null; this.cam.far = 6000; this.cam.updateProjectionMatrix(); E.background = col(mapa.fondo || "#06060a"); this.cielo = null; }
    this.pistas = new Map(); this.techos = []; this.puertas = [];
    this.salas(mundo, G); this.pads(mapa, G);
    if (mundo.terreno) this.terreno(mundo.terreno, G, ext);
    if (ext && ext.muro && mundo.terreno) this.muro(mundo.terreno, G, ext);
    this.entidades(G);
    for (const q of mapa.muebles || []) {                           // muebles: cajas con textura (chocan: ver mundo.bloqueaPaso)
      const [a, f, h] = q.tam; let t = null; if (q.tex) { t = this.loader.load(this.texUrl(q.tex)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(Math.max(a, f) / 128)), 1); }
      let mat = new THREE.MeshBasicMaterial({ map: t, color: col(q.color || "#ffffff") });
      if (q.tex === "libros") {                                     // estantería: los libros solo en las dos caras anchas; el resto, madera
        const m = this.loader.load(this.texUrl("madera")); m.colorSpace = THREE.SRGBColorSpace; const lisa = new THREE.MeshBasicMaterial({ map: m, color: col("#8a6a55") });
        mat = a <= f ? [mat, mat, lisa, lisa, lisa, lisa] : [lisa, lisa, lisa, lisa, mat, mat]; }
      const me = new THREE.Mesh(new THREE.BoxGeometry(a, h, f), mat), p = P(q.x, q.y, (mundo.suelo(q.x, q.y) ?? 0) + h / 2); me.position.set(p[0], p[1], p[2]); G.add(me);
    }
    if (mapa.carrera && mapa.carrera.decor) G.add(construyeDecor(mapa.carrera.decor));   // decorado fuera de la pista (cactus, rocas, edificios…)
    if (mc.camara) this.modo = mc.camara;
    this.gfx.cargar();
  }
  limpia() {
    if (this.grupo) { this.escena.remove(this.grupo); this.grupo.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    if (this.cielo) { this.escena.remove(this.cielo); this.cielo.geometry.dispose(); }
    if (this.horiz) { for (const m of Object.values(this.horiz)) { this.escena.remove(m); m.geometry.dispose(); m.material.map && m.material.map.dispose(); m.material.dispose(); } } this.horiz = {}; this.hTipo = null; this.hNubes = false;
    this.efectos = []; this.grupo = null; this.cielo = null; this.agua = null; this.camPos = null; this.combateRef = null;
  }
  // Horizonte en capas (parallax): anillos pintados que rodean la cámara, detrás de todo. Cada uno gira a su propio ritmo según lo que avanza el coche (las montañas lejanas se desplazan menos que las colinas cercanas) y las nubes derivan solas.
  anillo(tipo) {
    const R = 4300, alto = tipo === "nubes" ? 700 : 900, W = 2048, H = 256;
    const tx = lienzo(W, H, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = "#fff"; const base = h - 1, s = (i) => Math.sin(i);
      if (tipo === "montanas") { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const f = x / w * Math.PI * 2, y = base - (70 + 55 * s(f * 3 + 1) + 38 * s(f * 7 + 2) + 22 * s(f * 17) + 10 * s(f * 41)); g.lineTo(x, y); } g.lineTo(w, h); g.fill(); }
      else if (tipo === "colinas") { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const f = x / w * Math.PI * 2; g.lineTo(x, base - (34 + 20 * s(f * 4 + 1) + 12 * s(f * 9 + 3))); } g.lineTo(w, h); g.fill(); }
      else if (tipo === "dunas") { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const f = x / w * Math.PI * 2; g.lineTo(x, base - (26 + 16 * s(f * 5) + 9 * s(f * 11 + 2) + 40 * Math.max(0, s(f * 2 + 0.5)) ** 3)); } g.lineTo(w, h); g.fill(); }   // dunas suaves y alguna mesa grande
      else if (tipo === "ciudad") { let x = 0, i = 0; while (x < w) { const an = 18 + ((i * 37) % 30), al = 40 + ((i * 53) % 90) + (i % 7 === 0 ? 60 : 0); g.fillRect(x, base - al, an, al + 1); if (i % 5 === 2) g.fillRect(x + an * 0.35, base - al - 22, an * 0.3, 24); x += an + (i % 3); i++; } }
      else if (tipo === "nubes") { for (let i = 0; i < 16; i++) { const x = ((i * 337) % 1000) / 1000 * w, y = 40 + ((i * 71) % 100), r = 14 + ((i * 29) % 16); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + (k - 2.5) * r * 0.9, y + (k % 2 ? -4 : 3), r * 1.25, r * 0.7, 0, 0, 7); g.fill(); } } }
    });
    tx.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, alto, 48, 1, true), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, alphaTest: 0.5, depthWrite: false, depthTest: false }));
    m.renderOrder = -9; m.frustumCulled = false; m.userData = { tipo, alto }; m.visible = false; this.escena.add(m); return m;
  }
  poneHorizonte(tipo, nubes, color) {                                  // tipo: "montanas" | "colinas" | "dunas" | "ciudad" | null; color = el de la niebla (las siluetas se funden con ella)
    this.hTipo = tipo || null; this.hNubes = !!nubes;
    for (const t of ["montanas", "colinas", "dunas", "ciudad", "nubes"]) { const quiere = t === "nubes" ? this.hNubes : t === this.hTipo; if (quiere && !this.horiz[t]) this.horiz[t] = this.anillo(t); if (this.horiz[t]) { this.horiz[t].visible = quiere; if (quiere) this.horiz[t].material.color.copy(t === "nubes" ? color.clone().lerp(new THREE.Color(1, 1, 1), 0.75) : color.clone().multiplyScalar(t === "ciudad" ? 0.72 : 0.8)); } }
  }
  moverHorizonte(cam, t) {
    const k = { montanas: 0.000012, colinas: 0.00003, dunas: 0.00002, ciudad: 0.00003, nubes: 0.000006 };
    for (const [tipo, m] of Object.entries(this.horiz || {})) { if (!m.visible) continue; m.position.set(cam.position.x, cam.position.y + m.userData.alto / 2 - 120 + (tipo === "nubes" ? 380 : 0), cam.position.z); m.rotation.y = (cam.position.x - cam.position.z) * k[tipo] + (tipo === "nubes" ? t * 0.006 : 0); }
  }
  domo(arriba, horizonte, nieb) {
    const g = new THREE.SphereGeometry(5200, 24, 14), c = [], a = col(arriba), h = col(horizonte), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, Math.min(1, p.getY(i) / 5200)); const k = Math.pow(t, 0.6), q = h.clone().lerp(a, k); c.push(q.r, q.g, q.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
  }
  salas(mundo, G) {
    const por = new Map(), mallaDe = (n) => { if (!por.has(n)) por.set(n, new Malla()); return por.get(n); }, porT = new Map(), mallaT = (n) => { if (!porT.has(n)) porT.set(n, new Malla()); return porT.get(n); };
    const nombre = (S, k) => S.tex[k] || TEX_DEF[k], luz = (S, f = 1) => { const l = (S.luz / 255) * f; if (!S.tinte) return l; const c = new THREE.Color(S.tinte); return [l * (0.55 + 0.45 * c.r * 1.6), l * (0.55 + 0.45 * c.g * 1.6), l * (0.55 + 0.45 * c.b * 1.6)].map((x) => Math.min(1.25, x)); };
    const S = mundo.salas;
    for (const s of S) {
      const tri = this.triangula(s.poli), nf = nombre(s, "suelo"), nt = nombre(s, "techo");
      const poner = (m, z, t, l) => { const zf = typeof z === "function" ? z : () => z; for (const [a, b, c] of tri) { const A = s.poli[a], B = s.poli[b], C = s.poli[c], i = m.v(P(A[0], A[1], zf(A[0], A[1])), A[0] / 256, A[1] / 256, l); m.v(P(B[0], B[1], zf(B[0], B[1])), B[0] / 256, B[1] / 256, l); m.v(P(C[0], C[1], zf(C[0], C[1])), C[0] / 256, C[1] / 256, l); m.idx.push(i, i + 1, i + 2); } };
      if (!s.asc) poner(mallaDe(nf), s.rampa ? (x, y) => mundo.sueloS(s, x, y) : s.suelo, nf, luz(s));
      if (s.asc) this.hazAscensor(s, nf);
      if (s.puerta) continue;                                           // el techo y los lados de una puerta son dinámicos
      if (!s.abierta) poner(mallaT(nt), s.techo, nt, luz(s, 0.85));
    }
    const fs = (Q, d = 0) => (Q.rampa ? (x, y) => mundo.sueloS(Q, x, y) + d : Q.suelo + d);        // suelo de una sala (número o función si es una rampa)
    for (const a of mundo.aristas) {
      const s = S[a.sala], o = a.vec >= 0 ? S[a.vec] : null, pared = a.tex || nombre(s, "pared");
      if (s.puerta) continue;
      if (!o) { if (!a.libre) this.paredH(mallaDe(pared), a, s, fs(s), mundo.tope(s), luz(s)); else if (s.faldon !== false) this.pared(mallaDe(pared), a, fs(s, -(s.grosor || 48)), fs(s), luz(s, 0.6)); continue; }
      if (s.rampa || o.rampa) this.pared(mallaDe(pared), a, fs(s), (x, y) => Math.min(mundo.sueloS(o, x, y), mundo.tope(s)), luz(s, 0.9));   // escalón (o cantil) entre una rampa y su vecina
      else if (o.suelo > s.suelo) this.pared(mallaDe(pared), a, s.suelo, Math.min(o.suelo, mundo.tope(s)), luz(s, 0.9));
      if (!s.abierta && (!o.puerta || o.puerta.encaja) && o.techo < s.techo && !o.abierta) this.pared(mallaDe(pared), a, o.techo, s.techo, luz(s, 0.9));
    }
    for (const [n, m] of por) if (m.pos.length) this.grupo.add(new THREE.Mesh(m.geom(), this.material(n)));
    for (const [n, m] of porT) if (m.pos.length) { const me = new THREE.Mesh(m.geom(), this.material(n)); this.grupo.add(me); this.techos.push(me); }
    for (const d of mundo.puertas) { const me = new THREE.Mesh(new THREE.BufferGeometry(), this.material(d.tex.puerta || d.tex.pared || "piedra")); me.frustumCulled = false; me.userData = { s: d, t: null }; this.grupo.add(me); this.puertas.push(me); this.reconstruyePuerta(me); }
  }
  pads(mapa, G) {                                                      // trampolines (verdes) y teletransportes (violetas)
    this.padAnim = []; const y0 = (x, y) => (this.mundo.suelo(x, y) ?? 0) + 1.5, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    for (const p of mapa.impulsos || []) {
      const g = new THREE.Group(), r = p.radio || 40, disco = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3, 24), new THREE.MeshBasicMaterial({ color: 0x1f8f4a })), aro = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 2.2, 6, 28), new THREE.MeshBasicMaterial({ color: 0x5dff8f, ...add, opacity: 0.9 }));
      aro.rotation.x = Math.PI / 2; aro.position.y = 3; const fl = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, r * 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xb6ffcb, ...add, opacity: 0.85 })); fl.position.y = 18;
      g.add(disco, aro, fl); const q = P(p.x, p.y, y0(p.x, p.y)); g.position.set(q[0], q[1], q[2]); G.add(g); this.padAnim.push((t) => { fl.position.y = 14 + ((t * 40) % 40); fl.material.opacity = 0.9 - ((t * 40) % 40) / 50; });
    }
    for (const p of mapa.teletransportes || []) {
      const g = new THREE.Group(), r = p.radio || 40, disco = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3, 28), new THREE.MeshBasicMaterial({ color: 0x3a1f6b })), aro = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, 2.4, 6, 32), new THREE.MeshBasicMaterial({ color: 0xc58bff, ...add, opacity: 0.95 }));
      aro.rotation.x = Math.PI / 2; aro.position.y = 3; const rayo = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 160, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xa766ff, ...add, opacity: 0.22 })); rayo.position.y = 80;
      g.add(disco, aro, rayo); const q = P(p.x, p.y, y0(p.x, p.y)); g.position.set(q[0], q[1], q[2]); G.add(g); this.padAnim.push((t) => { rayo.rotation.y = t * 2; rayo.material.opacity = 0.18 + 0.1 * Math.sin(t * 5); aro.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); });
    }
  }
  hazAscensor(s, nf) {                                                 // plataforma móvil: caja con la textura del suelo; sube y baja con s.suelo
    const w = s.maxx - s.minx, h = s.maxy - s.miny, tex = this.loader.load(this.texUrl(nf)); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(w / 256, h / 256);
    const lado = new THREE.MeshBasicMaterial({ color: 0x3a3f46 }), tope = new THREE.MeshBasicMaterial({ map: tex, color: col(s.tinte || "#ffffff").multiplyScalar(0.95) });
    const me = new THREE.Mesh(new THREE.BoxGeometry(w, 14, h), [lado, lado, tope, lado, lado, lado]), cx = (s.minx + s.maxx) / 2, cy = (s.miny + s.maxy) / 2;
    me.position.set(cx, s.suelo - 7, -cy); me.userData = { s }; this.grupo.add(me); (this.ascensores ||= []).push(me);
    const am = new THREE.MeshBasicMaterial({ color: 0xffc928 }), tira = (bw, bh, x, z) => { const t = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.2, bh), am); t.position.set(x, 7.3, z); me.add(t); };   // marco amarillo
    tira(w, 6, 0, h / 2 - 3); tira(w, 6, 0, -h / 2 + 3); tira(6, h - 12, w / 2 - 3, 0); tira(6, h - 12, -w / 2 + 3, 0);
  }
  triangula(poli) {
    const v = poli.map((p) => new THREE.Vector2(p[0], p[1])), r = THREE.ShapeUtils.triangulateShape(v, []); return r;
  }
  paredH(m, a, s, z0, z1, l) {                                         // pared con huecos: la parte de abajo y la de arriba de cada hueco (el óculo es una elipse en tiras)
    const hs = s.huecos; if (!hs || !hs.length || typeof z0 !== "number" || typeof z1 !== "number") return this.pared(m, a, z0, z1, l);
    const dx = a.bx - a.ax, dy = a.by - a.ay, L2 = dx * dx + dy * dy, L = Math.sqrt(L2), hh = [], cortes = [0, 1];
    for (const h of hs) { if (Math.abs((h.ax - a.ax) * dy - (h.ay - a.ay) * dx) / L > 2 || Math.abs((h.bx - a.ax) * dy - (h.by - a.ay) * dx) / L > 2) continue;
      let u0 = ((h.ax - a.ax) * dx + (h.ay - a.ay) * dy) / L2, u1 = ((h.bx - a.ax) * dx + (h.by - a.ay) * dy) / L2; if (u0 > u1) [u0, u1] = [u1, u0]; if (Math.min(1, u1) - Math.max(0, u0) < 1e-4) continue;
      hh.push({ u0, u1, h }); const n = h.forma === "oculo" ? 14 : 1; for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; if (u > 1e-4 && u < 1 - 1e-4) cortes.push(u); } }
    if (!hh.length) return this.pared(m, a, z0, z1, l);
    cortes.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cortes.length; i++) { const ua = cortes[i], ub = cortes[i + 1]; if (ub - ua < 1e-5) continue; const um = (ua + ub) / 2, H = hh.find((q) => q.u0 <= um && um <= q.u1);
      const sub = { ax: a.ax + dx * ua, ay: a.ay + dy * ua, bx: a.ax + dx * ub, by: a.ay + dy * ub };
      if (!H) { this.pared(m, sub, z0, z1, l); continue; }
      const h = H.h, zc = (h.z0 + h.z1) / 2, rh = (h.z1 - h.z0) / 2, uc = (H.u0 + H.u1) / 2, rw = Math.max(1e-6, (H.u1 - H.u0) * L / 2), U = (x, y) => ((x - a.ax) * dx + (y - a.ay) * dy) / L2;
      const bajo = h.forma === "oculo" ? (x, y) => zc - rh * Math.sqrt(Math.max(0, 1 - Math.pow((U(x, y) - uc) * L / rw, 2))) : h.z0, alto = h.forma === "oculo" ? (x, y) => zc + rh * Math.sqrt(Math.max(0, 1 - Math.pow((U(x, y) - uc) * L / rw, 2))) : h.z1;
      this.pared(m, sub, z0, bajo, l); this.pared(m, sub, alto, z1, l); }
  }
  pared(m, a, z0, z1, l) {                                             // z0 (pie) y z1 (borde de arriba): un número, o una función (x, y) → altura si el suelo es una rampa
    const f0 = typeof z0 === "function" ? z0 : () => z0, f1 = typeof z1 === "function" ? z1 : () => z1;
    const a0 = f0(a.ax, a.ay), b0 = f0(a.bx, a.by), a1 = Math.max(a0, f1(a.ax, a.ay)), b1 = Math.max(b0, f1(a.bx, a.by)), alto = Math.max(a1 - a0, b1 - b0);
    if (alto < 0.5) return; const L = Math.hypot(a.bx - a.ax, a.by - a.ay), u0 = 0, u1 = L / 256, n = Math.abs(a.bx - a.ax) > Math.abs(a.by - a.ay) ? 1 : 0.86;
    const k = (q, f) => (Array.isArray(q) ? q.map((x) => x * f) : q * f), g = 1 - 0.3 * Math.min(1, alto / 300);            // las paredes altas se oscurecen hacia arriba
    m.quadG(P(a.ax, a.ay, a0), P(a.bx, a.by, b0), P(a.bx, a.by, b1), P(a.ax, a.ay, a1), [u0, a0 / 256, u1, b0 / 256, u1, b1 / 256, u0, a1 / 256], k(l, n), k(l, n * g));
  }
  reconstruyePuerta(me) {                                              // los lados y el techo de una puerta cambian de altura al abrir/cerrar
    const d = me.userData.s, S = this.mundo.salas, M = new Malla(), l = d.luz / 255, bate = !!d.puerta.abate, top = bate ? d.techo : d.techoActual;   // abatible: el marco no se mueve
    const tri = this.triangula(d.poli); for (const [a, b, c] of tri) { const A = d.poli[a], B = d.poli[b], C = d.poli[c], i = M.v(P(A[0], A[1], top), A[0] / 256, A[1] / 256, l); M.v(P(B[0], B[1], top), B[0] / 256, B[1] / 256, l); M.v(P(C[0], C[1], top), C[0] / 256, C[1] / 256, l); M.idx.push(i, i + 1, i + 2); }
    for (const a of this.mundo.aristas) {
      if (a.sala === d.idx) { if (a.vec < 0) this.pared(M, a, d.suelo, top, l); }
      else if (a.vec === d.idx && (d.puerta.encaja || bate)) {                      // puerta.encaja [u0, u1]: la hoja ocupa solo el hueco, con ese trozo de textura
        if (d.techo - top > 0.5) { const [u0, u1] = d.puerta.encaja, v = (d.techo - top) / (d.techo - d.suelo); M.quad(P(a.ax, a.ay, top), P(a.bx, a.by, top), P(a.bx, a.by, d.techo), P(a.ax, a.ay, d.techo), [u0, 0, u1, 0, u1, v, u0, v], (S[a.sala].luz / 255) * 0.95); } }
      else if (a.vec === d.idx) { const s = S[a.sala]; this.pared(M, a, top, Math.max(top, s.abierta ? top : s.techo), (s.luz / 255) * 0.95); }       // la hoja vista desde la sala vecina
    }
    me.geometry.dispose(); me.geometry = M.geom(); me.userData.t = d.techoActual;
    if (bate) this.hojasBatientes(me);
  }
  hojasBatientes(me) {                                                 // puerta.abate (1 | -1): las hojas giran sobre bisagras hacia ese lado del paso
    const d = me.userData.s, [u0, u1] = d.puerta.encaja || [0, 1], enX = d.maxx - d.minx < d.maxy - d.miny;   // enX: se cruza en x, el hueco va a lo largo de y
    const ancho = enX ? d.maxy - d.miny : d.maxx - d.minx, alto = d.techo - d.suelo, n = ancho >= 90 ? 2 : 1, w = ancho / n;
    if (!me.userData.hojas) me.userData.hojas = [...Array(n).keys()].map((i) => {
      const s = i ? -1 : 1, t = this.loader.load(this.texUrl(d.tex.puerta || d.tex.pared || "piedra")); t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.x = s * (u1 - u0) / n; t.offset.x = i ? u1 : u0;                  // la segunda hoja va en espejo: los pomos quedan en el centro
      const g = new THREE.PlaneGeometry(w, alto); g.translate(w / 2, alto / 2, 0);
      const h = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: new THREE.Color().setScalar(d.luz / 255) }));
      const x = enX ? (d.minx + d.maxx) / 2 : (i ? d.maxx : d.minx), y = enX ? (i ? d.maxy : d.miny) : (d.miny + d.maxy) / 2, p = P(x, y, d.suelo);
      h.position.set(p[0], p[1], p[2]);
      const cerrada = enX ? Math.atan2(s, 0) : Math.atan2(0, s), abierta = enX ? Math.atan2(0, d.puerta.abate) : Math.atan2(d.puerta.abate, 0);
      let giro = abierta - cerrada; giro -= Math.round(giro / 6.283185307) * 6.283185307;
      h.userData = { cerrada, giro }; me.add(h); return h; });
    const k = Math.min(1, Math.max(0, (d.techoActual - d.suelo) / alto));
    for (const h of me.userData.hojas) h.rotation.y = h.userData.cerrada + h.userData.giro * 0.95 * k;
  }
  terreno(T, G, ext) {
    const n = T.n, c = T.celda, W = n + 1, H = T.alturas, CH = 16, mat = this.material(TEX_DEF.terreno), sol = [0.4, 0.5, 0.77], hr = (i, j) => H[Math.min(n, Math.max(0, j)) * W + Math.min(n, Math.max(0, i))];
    const color = (i, j) => {
      const h = hr(i, j), gx = (hr(i + 1, j) - hr(i - 1, j)) / (2 * c), gy = (hr(i, j + 1) - hr(i, j - 1)) / (2 * c), pend = Math.hypot(gx, gy);
      const l = Math.hypot(gx, gy, 1), sh = Math.max(0.35, Math.min(1.1, 0.55 + 0.6 * (-gx * sol[0] - gy * sol[1] + sol[2]) / l));
      let r = 0.62, g = 0.82, b = 0.5;                                                            // hierba
      const mar = T.mar > -1e8 ? T.mar : -1e9, kA = Math.max(0, Math.min(1, 1 - (h - (mar + 20)) / 40)); r += (0.95 - r) * kA; g += (0.88 - g) * kA; b += (0.62 - b) * kA;   // arena junto al agua
      const kR = Math.max(0, Math.min(1, (pend - 0.55) / 0.5)); r += (0.62 - r) * kR; g += (0.6 - g) * kR; b += (0.58 - b) * kR;   // roca en cuestas
      return [r * sh, g * sh, b * sh];
    };
    for (let cj = 0; cj < n; cj += CH) for (let ci = 0; ci < n; ci += CH) {
      const M = new Malla(), ie = Math.min(n, ci + CH), je = Math.min(n, cj + CH), anch = ie - ci + 1; const base = [];
      for (let j = cj; j <= je; j++) for (let i = ci; i <= ie; i++) { const x = T.x0 + i * c, y = T.y0 + j * c, q = color(i, j), p = P(x, y, H[j * W + i]); M.pos.push(p[0], p[1], p[2]); M.uv.push(x / 256, y / 256); M.col.push(q[0], q[1], q[2]); }
      for (let j = 0; j < je - cj; j++) for (let i = 0; i < ie - ci; i++) { const a = j * anch + i, b = a + 1, d = a + anch, e = d + 1; M.idx.push(a, d, b, b, d, e); }
      this.grupo.add(new THREE.Mesh(M.geom(), mat));
    }
    if (T.agua != null) {
      const ag = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ color: col((ext && ext.agua) || "#2c6fa8"), transparent: true, opacity: 0.78, depthWrite: false }));
      ag.rotation.x = -Math.PI / 2; ag.position.set((T.x0 + T.x1) / 2, T.agua, -(T.y0 + T.y1) / 2); this.grupo.add(ag); this.agua = ag;
    }
  }
  muro(T, G, ext) {                                                   // el cielo pintado del borde del mundo (guiño a El Show de Truman)
    const R = (T.x1 - T.x0) / 2 - T.celda * 1.5, tx = lienzo(1024, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(61,115,196,0)"); gr.addColorStop(0.35, "rgba(110,160,215,.85)"); gr.addColorStop(1, "rgba(198,224,242,1)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.92)"; for (let i = 0; i < 14; i++) { const x = (i / 14) * w + 20, y = 120 + ((i * 53) % 90), s = 12 + ((i * 37) % 12); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * s * 0.7, y + (k % 2) * 6, s * (0.7 + (k % 3) * 0.15), 0, 7); g.fill(); } }
    });
    tx.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1400, 48, 1, true), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false }));
    m.position.set((T.x0 + T.x1) / 2, 560, -(T.y0 + T.y1) / 2); this.grupo.add(m);
  }

  // ───── objetos, bots, proyectiles ─────
  entidades(G) {
    this.gItems = new THREE.Group(); this.gBots = new THREE.Group(); this.gProy = new THREE.Group(); this.gFx = new THREE.Group(); this.gNpc = new THREE.Group(); this.verJ = -1; this.juegoRef = null; G.add(this.gItems, this.gBots, this.gProy, this.gFx, this.gNpc);
    const mb = (c) => new THREE.MeshBasicMaterial({ color: col(c) }); this.itemMesh = []; this.botMesh = []; this.banMesh = [];
    this.matBot = mb("#c24b3a"); this.matFlash = mb("#ffffff"); this.matCab = mb("#e8c9a0"); this.matVisor = mb("#101010");
    this.escena.add(this.cam); this.vm = new THREE.Group(); this.vm.position.set(9, -8, -20); this.cam.add(this.vm); this.vmArma = null; this.vmKick = 0; this.vmSig = 0;
    this.jugM = creaFigura(this.apJugador()); this.jug = this.jugM.grupo; this.jug.visible = false; this.jug.scale.setScalar(0.85); G.add(this.jug); this.munecos = [];
  }
  apJugador() { if (this.mapa && this.mapa.jugador) return this.mapa.jugador; try { return JSON.parse(localStorage.getItem("spk3d_personaje") || "null") || { camisa: "#3a6fd0" }; } catch (e) { return { camisa: "#3a6fd0" }; } }
  hazHumano(c) {
    const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CapsuleGeometry(13, 26, 3, 8), new THREE.MeshBasicMaterial({ color: col(c) })), ca = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), this.matCab || new THREE.MeshBasicMaterial({ color: col("#e8c9a0") })), vi = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 4), new THREE.MeshBasicMaterial({ color: 0x101010 }));
    cu.position.y = 26; ca.position.y = 50; vi.position.set(0, 51, -8); g.add(cu, ca, vi); g.userData = { cu, ca }; return g;
  }
  // Bandera: mástil metálico con remate dorado, tela con emblema que ondea, base con aro y rayo de luz visible de lejos
  hazBandera(f) {
    const cl = col(COL_EQ[f.eq]), g = new THREE.Group(), fl = new THREE.Group(), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 84, 8), new THREE.MeshBasicMaterial({ color: 0xcfd3d8 })); mastil.position.y = 42;
    const remate = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a })); remate.position.y = 86;
    const tex = lienzo(128, 80, (c, w, h) => { const base = "#" + cl.getHexString(), osc = "#" + cl.clone().multiplyScalar(0.55).getHexString(); c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = osc; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7);
      c.fillStyle = "#ffffff"; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); });
    const geo = new THREE.PlaneGeometry(44, 28, 14, 1); geo.translate(22, 0, 0); const tela = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); tela.position.set(2, 68, 0);
    fl.add(mastil, remate, tela);
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(30, 32, 4, 28), new THREE.MeshBasicMaterial({ color: cl.clone().multiplyScalar(0.6) })), aro = new THREE.Mesh(new THREE.TorusGeometry(26, 1.6, 6, 32), new THREE.MeshBasicMaterial({ color: cl, ...add, opacity: 0.9 })); aro.rotation.x = Math.PI / 2; aro.position.y = 3;
    const rayo = new THREE.Mesh(new THREE.CylinderGeometry(20, 24, 260, 20, 1, true), new THREE.MeshBasicMaterial({ color: cl, ...add, opacity: 0.16, side: THREE.DoubleSide })); rayo.position.y = 130;
    const bp = P(f.bx, f.by, (this.mundo.suelo(f.bx, f.by) ?? 0) + 1), base = new THREE.Group(); base.add(disco, aro, rayo); base.position.set(bp[0], bp[1], bp[2]); this.gBots.add(base);
    g.add(fl); g.userData = { fl, tela, geo, base, aro, rayo, pos: geo.attributes.position.array.slice() }; this.gBots.add(g); return g;
  }
  ondea(g, t, viento) {                                                   // ondulación de la tela, más fuerte lejos del mástil
    const a = g.userData.geo.attributes.position, o = g.userData.pos;
    for (let i = 0; i < a.count; i++) { const x = o[i * 3] / 44; a.setZ(i, Math.sin(o[i * 3] * 0.22 - t * 6) * 5 * x * viento + Math.sin(o[i * 3] * 0.1 - t * 3) * 2 * x); a.setY(i, o[i * 3 + 1] - x * x * 2 * viento); }
    a.needsUpdate = true;
  }
  soldadoJugador(c) {                                                  // en modos de equipo, el jugador también es un soldado del color de su equipo
    if (c.modo === "dm" || this.jugSold === c.eqP) return; const G = this.jug.parent; G.remove(this.jug);
    this.jugM = creaFigura({ modelo: this.mundo.cfg.personajes === "humano" ? "humano" : "soldado", color: COL_EQ[c.eqP], mujer: false, semilla: 7, arma: this.mundo.cfg.armaHumano }); this.jug = this.jugM.grupo; this.jug.visible = false; G.add(this.jug); this.jugSold = c.eqP;
  }
  esquiva() { if (this.jugSold && this.jugM.rueda) this.jugM.rueda(); }
  sincroniza(c) {                                                      // crea las mallas de bots/objetos la primera vez (cuando cambia el combate)
    if (this.combateRef === c) return; this.combateRef = c;
    for (const g of [this.gItems, this.gBots]) while (g.children.length) g.remove(g.children[0]);
    this.itemMesh = c.items.map((it) => {
      const W = ARMAS[it.arma], k = it.tipo, color = k === "poder" ? (it.poder === "daño" ? "#ff7a1a" : "#33e0ff") : k === "vida" ? "#e03030" : k === "megasalud" ? "#3070ff" : k === "armadura" ? "#e0c030" : W ? W.col : "#fff";
      const m = k === "arma" && ARMA_MODELO[it.arma] ? hazModelo(ARMA_MODELO[it.arma], 0.8, { flota: true }) : new THREE.Mesh(k === "municion" ? new THREE.BoxGeometry(10, 10, 10) : k === "arma" ? new THREE.BoxGeometry(24, 8, 10) : new THREE.OctahedronGeometry(k === "poder" ? 16 : 11), new THREE.MeshBasicMaterial({ color: col(color) }));
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col(color), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.set(46, 46, 1); m.add(h); this.gItems.add(m); return m;
    });
    this.botFig = c.bots.map((b, bi) => { const f = creaFigura({ modelo: this.mundo.cfg.personajes === "humano" ? "humano" : "soldado", color: COL_EQ[b.eq] || "#c24b3a", semilla: bi * 3 + 1, arma: this.mundo.cfg.armaHumano }); f.px = b.x; f.py = b.y; f.cool = b.cool; this.gBots.add(f.grupo); return f; }); this.botMesh = this.botFig.map((f) => f.grupo);
    this.banMesh = c.banderas.map((f) => this.hazBandera(f));
  }
  humo(x, y, z) {                                                    // bocanada de humo gris (estela de cohete)
    const G = this.gFx; if (!G) return; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0x8a8a8a, transparent: true, opacity: 0.5, depthWrite: false })); sp.position.set(x, y, z); sp.scale.set(8, 8, 1); G.add(sp); this.efectos.push({ o: sp, t: 0, dur: 0.9, tam: 40, tipo: "humo", fijo: true, op: 0.45, v: { x: 0, y: 8, z: 0 } });
  }
  chispa(x, y, z, color, dur = 0.5, tam = 9, g = 520, vel = 0) {          // chispa/escombro; con vel>0 sale disparada en una dirección al azar
    const G = this.gFx; if (!G) return; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(x, y, z); sp.scale.set(tam, tam, 1);
    const a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.2; G.add(sp); this.efectos.push({ o: sp, t: 0, dur: dur * (0.7 + Math.random() * 0.6), tam, tipo: "chispa", fijo: true, g, v: { x: Math.cos(a) * vel * Math.cos(e), y: Math.sin(e) * vel + vel * 0.4, z: Math.sin(a) * vel * Math.cos(e) } });
  }
  bocaArma(d) {                                                        // 3ª persona: si el disparo es el propio, la estela sale de la punta del arma del muñeco
    const j = this.jLocal, M = this.jugM, ag = this.jugSold && M && (M.H ? M.H.ag : M.ag);
    if (this.modo !== "tercera" || !ag || !j || !this.jug.visible || !ag.armaG.visible || Math.hypot(d.x0 - j.x, d.y0 - j.y) > 30 || Math.abs(d.z0 - j.z - 32) > 26) return null;
    this.jug.updateMatrixWorld(true); return ag.armaG.localToWorld(new THREE.Vector3(0, 0.07, 0.8));
  }
  fx(tipo, d) {
    const G = this.gFx; if (!G) return;
    if (tipo === "explosion" || tipo === "impacto") {
      const exp = tipo === "explosion", s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col(exp ? "#ffa040" : "#ffe9a0"), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
      const p = P(d.x, d.y, d.z); s.position.set(p[0], p[1], p[2]); const tam = exp ? 260 * (d.tam || 1) : 22; s.scale.set(tam * 0.3, tam * 0.3, 1); G.add(s); this.efectos.push({ o: s, t: 0, dur: exp ? 0.45 : 0.16, tam, tipo });
      if (exp) { for (let i = 0; i < 14; i++) this.chispa(p[0], p[1], p[2], i % 3 ? "#ffb347" : "#ff5a1a", 0.7, 9, 520, 260 * (d.tam || 1) + 90); for (let i = 0; i < 5; i++) this.humo(p[0] + (Math.random() - 0.5) * 40, p[1] + Math.random() * 20, p[2] + (Math.random() - 0.5) * 40); } else for (let i = 0; i < 4; i++) this.chispa(p[0], p[1], p[2], "#ffe9a0", 0.3, 5, 300, 110);
    } else if (tipo === "traza") {                                       // estela corta de bala (ametralladora/escopeta)
      const boca = this.bocaArma(d), a = boca || new THREE.Vector3(...P(d.x0, d.y0, d.z0)), b = new THREE.Vector3(...P(d.x1, d.y1, d.z1)), dir = b.clone().sub(a), L = dir.length(), len = Math.min(L, 160), cil = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, len, 5, 1), new THREE.MeshBasicMaterial({ color: col("#ffe08a"), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
      dir.normalize(); cil.position.copy(a).addScaledVector(dir, len / 2 + (boca ? 0 : Math.min(40, L * 0.2))); cil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); G.add(cil); this.efectos.push({ o: cil, t: 0, dur: 0.09, tipo: "rayo", v: { x: dir.x * 1800, y: dir.y * 1800, z: dir.z * 1800 } });
    } else if (tipo === "rayo") {
      const a = this.bocaArma(d) || new THREE.Vector3(...P(d.x0, d.y0, d.z0)), b = new THREE.Vector3(...P(d.x1, d.y1, d.z1)), L = a.distanceTo(b), cil = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, L, 6, 1), new THREE.MeshBasicMaterial({ color: col("#6fc4ff"), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
      cil.position.copy(a).add(b).multiplyScalar(0.5); cil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); G.add(cil); this.efectos.push({ o: cil, t: 0, dur: 0.5, tipo });
    }
  }

  // ───── cada fotograma ─────
  sincronizaJuego(J) {
    if (this.verJ === J.ver && this.juegoRef === J) { this.mueveCosas(); return; } this.juegoRef = J; this.verJ = J.ver; const G = this.gNpc; while (G.children.length) G.remove(G.children[0]); this.munecos = [];
    for (const n of J.npcs) { let h; if (n.apariencia || n.tipo === "mii") { const mu = creaFigura(n.apariencia || {}); mu.fase = n.x; h = mu.grupo; mu.movil = !!n.movil; h.userData.mu = mu; this.munecos.push(mu); } else h = hazPersonaje(n); h.userData.npc = n; const p = P(n.x, n.y, n.z); h.position.set(p[0], p[1], p[2]); h.rotation.y = n.yaw || 0; const et = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(256, 64, (g, w, hh) => { g.font = "700 34px system-ui"; g.textAlign = "center"; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 6; g.strokeText(n.nombre || n.id, w / 2, 44); g.fillText(n.nombre || n.id, w / 2, 44); }), transparent: true, depthWrite: false })); et.scale.set(80, 20, 1); et.position.y = 78; et.scale.multiplyScalar(1 / (n.escala || 1)); et.position.y = 78 / (n.escala || 1); h.add(et); G.add(h); }
    for (const c of J.cosas) {
      const col = c.color || "#ffd23a", m = hazObjeto(c), flota = m.userData.flota; const p = P(c.x, c.y, c.z + (flota ? 10 : 0)); m.position.set(p[0], p[1], p[2]); m.userData.cosa = true; m.userData.flota = flota; m.userData.base = p[1]; if (c.movil) m.userData.ref = c;
      if (flota) { const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); hl.scale.set(50, 50, 1); hl.position.y = 12; m.add(hl); }
      G.add(m);
    }
    this.mueveCosas();
  }
  mueveCosas() {                                                       // cosas que se mueven (mover() o física)
    for (const m of this.gNpc.children) { const c = m.userData.ref; if (!c) continue; const p = P(c.x, c.y, c.z); m.position.set(p[0], p[1], p[2]); m.userData.base = p[1]; if (c.q) m.quaternion.set(...c.q); }
  }
  animar(quien, clip, ts) {                                            // gesto de una vez en el jugador o en un personaje (solo figuras con "accion": el humano)
    if (quien === "jugador") { this.jugM && this.jugM.accion && this.jugM.accion(clip, ts); return; }
    for (const h of this.gNpc ? this.gNpc.children : []) if (h.userData.npc && h.userData.npc.id === quien && h.userData.mu && h.userData.mu.accion) h.userData.mu.accion(clip, ts);
  }
  actualiza(dt, j, c, aim, J) {
    this.sincroniza(c); if (J) this.sincronizaJuego(J); const tt = performance.now() / 1000; if (this.gNpc) for (const m of this.gNpc.children) if (m.userData.flota) { m.rotation.y = tt * 2; m.position.y = m.userData.base + Math.sin(tt * 2 + m.position.x) * 2; } const t = performance.now() / 1000;
    this.itemMesh.forEach((m, i) => { const it = c.items[i]; m.visible = it.vivo; const p = P(it.x, it.y, it.z + 18 + Math.sin(t * 2 + i) * 3); m.position.set(p[0], p[1], p[2]); m.rotation.y = t * 1.6 + i; });
    this.botMesh.forEach((h, i) => { const b = c.bots[i], f = this.botFig[i]; h.visible = b.muerto <= 0 || b.muerto > 1.2; if (f.arma) f.arma(ARMA_MODELO.cohete); const p = P(b.x, b.y, b.z); h.position.set(p[0], p[1], p[2]);
      // velocidad real (los saltos de posición al reaparecer no cuentan) y hacia dónde se mueve, suavizados
      const fx = b.fx ?? j.x - b.x, fy = b.fy ?? j.y - b.y, mdx = b.x - f.px, mdy = b.y - f.py, ml = Math.hypot(mdx, mdy); let v = ml / Math.max(dt, 1e-3);
      if (v > 600) v = f.vv || 0; else if (v > 25) { const k = Math.min(1, 8 * dt); f.mdx = (f.mdx || 0) + (mdx / ml - (f.mdx || 0)) * k; f.mdy = (f.mdy || 0) + (mdy / ml - (f.mdy || 0)) * k; }
      f.vv = v; f.px = b.x; f.py = b.y; if (b.cool > f.cool + 0.05 && b.muerto <= 0) { f.dispara(); f.tdis = 0.7; } f.cool = b.cool; f.tdis = Math.max(0, (f.tdis || 0) - dt);
      // el cuerpo mira hacia donde ANDA (así nunca camina de espaldas ni de lado); solo encara al objetivo al disparar o si está parado
      { const anda = f.vv > 30 && Math.hypot(f.mdx || 0, f.mdy || 0) > 0.2, encara = f.tdis > 0 || !anda; h.rotation.y = giraHacia(h.rotation.y, encara ? yawHacia(fx, fy) : yawHacia(f.mdx, f.mdy), (encara ? 7 : 5) * dt); }
      const fl = b.flash > 0; if (fl !== f.flash) f.tinte(COL_EQ[b.eq] || "#c24b3a", fl); f.anima(dt, { vel: v, suelo: true, muerto: b.muerto > 0 }); });
    this.banMesh.forEach((g, i) => { const f = c.banderas[i], u = g.userData, llev = f.estado === "llevada", p = P(f.x, f.y, f.z + (llev ? 10 : 0)); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(llev ? 0.55 : 1); u.fl.rotation.y = Math.atan2(this.cam.position.x - p[0], this.cam.position.z - p[2]); u.fl.position.set(llev ? -10 : 0, llev ? 18 : 0, 0); this.ondea(g, t + i, llev ? 1.6 : 1);
      const lejos = f.estado !== "base"; u.aro.material.opacity = lejos ? 0.35 + 0.35 * Math.sin(t * 6) : 0.9; u.rayo.material.opacity = lejos ? 0.3 + 0.2 * Math.sin(t * 6) : 0.16; });
    while (this.gProy.children.length < c.proy.length) { const m = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(34, 34, 1); m.add(s); const cu = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 28, 8), new THREE.MeshBasicMaterial({ color: 0x9a9a9a })); cu.visible = false; m.add(cu); this.gProy.add(m); }
    this.gProy.children.forEach((m, i) => { const p = c.proy[i]; m.visible = !!p; if (!p) return; const q = P(p.x, p.y, p.z), cc = col(ARMAS[p.w].col); m.position.set(q[0], q[1], q[2]); m.material.color.copy(cc); m.children[0].material.color.copy(cc);
      const coh = p.w === "cohete", cu = m.children[1]; m.material.visible = !coh; cu.visible = coh; m.children[0].scale.setScalar(coh ? 46 : p.w === "plasma" ? 30 : 22);
      if (coh) { const d = new THREE.Vector3(p.vx, p.vz, -p.vy).normalize(); cu.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); p.hum = (p.hum || 0) + dt; if (p.hum > 0.025) { p.hum = 0; this.humo(q[0] - d.x * 14, q[1] - d.y * 14, q[2] - d.z * 14); } }
      else if (p.w === "plasma") { p.hum = (p.hum || 0) + dt; if (p.hum > 0.04) { p.hum = 0; this.chispa(q[0], q[1], q[2], "#c08aff", 0.18, 10, 0); } } });
    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const e = this.efectos[i]; e.t += dt; const k = e.t / e.dur;
      if (k >= 1) { this.gFx.remove(e.o); e.o.material.dispose(); this.efectos.splice(i, 1); continue; }
      if (e.v) { e.o.position.x += e.v.x * dt; e.o.position.y += e.v.y * dt; e.o.position.z += e.v.z * dt; e.v.y -= (e.g || 0) * dt; }
      e.o.material.opacity = (e.op ?? 1) * (1 - k); if (e.fijo) { const z = e.tam * (0.4 + 0.6 * k); e.o.scale.set(z, z, 1); } else if (e.tipo !== "rayo") { const s = e.tam * (0.3 + 0.7 * Math.sqrt(k)); e.o.scale.set(s, s, 1); }
    }
    for (const f of this.padAnim || []) f(t);
    for (const me of this.ascensores || []) me.position.y = me.userData.s.suelo - 7;
    for (const me of this.puertas) if (me.userData.t !== me.userData.s.techoActual) this.reconstruyePuerta(me);
    if (this.agua) this.agua.position.y = this.mundo.terreno.agua + Math.sin(t * 0.8) * 1.5;
    // arma en primera persona
    { const k = c.arma, on = this.modo === "primera" && c.muerto <= 0 && this.mundo.cfg.combate; this.vm.visible = on; if (on) { if (this.vmArma !== k) { this.vmArma = k; while (this.vm.children.length) this.vm.remove(this.vm.children[0]); const h = hazModelo(ARMA_MODELO[k] || ARMA_MODELO.ametralladora, 1.05, { flota: false, tinte: 0xe0e4ea }); this.vm.add(h); if (!this.vmFlash) { this.vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffd27a, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 })); this.vmFlash.renderOrder = 30; } this.vmFlash.position.set(-4, 6, -30); this.vm.add(this.vmFlash); } if (c.sig > this.vmSig + 0.001 && c.sig - c.t > 0) this.vmKick = 1; this.vmSig = c.sig; this.vmKick = Math.max(0, this.vmKick - dt * 6); if (this.vmFlash) { const f = Math.max(0, this.vmKick - 0.35) / 0.65; this.vmFlash.material.opacity = f; this.vmFlash.scale.setScalar(10 + 22 * f); this.vmFlash.material.rotation = Math.random() * 6; } const bob = Math.sin(performance.now() / 160) * Math.min(1, Math.hypot(j.vx || 0, j.vy || 0) / 300); this.vm.position.set(11, -13 + bob * 0.5, -30 + this.vmKick * 5); this.vm.rotation.x = this.vmKick * 0.12; } }
    // cámara
    if (this.carr) this.sincCarrera(dt);
    const m = this.modo, vis = m !== "primera" && m !== "coche"; this.soldadoJugador(c); if (this.jugSold && this.jugM.arma) this.jugM.arma(ARMA_MODELO[c.arma] || ARMA_MODELO.ametralladora); if (this.jugSold && c.sig > (this.jSig ?? c.sig) && this.jugM.dispara) this.jugM.dispara(); this.jSig = c.sig; this.jug.visible = vis && !this.sinJugador && (c.muerto <= 0 || !!this.jugSold); const pj = P(j.x, j.y, j.z); this.jug.position.set(pj[0], pj[1], pj[2]); this.jLocal = j; this.jug.rotation.y = j.cara ?? j.yaw; this.jugM.anima(dt, { vel: Math.hypot(j.vx || 0, j.vy || 0), suelo: j.suelo !== false, vz: j.vz || 0, agacha: !!j.agacha, pitch: m === "tercera" ? j.pitch || 0 : 0, atras: m === "fija" && (j.vy || 0) * Math.cos(j.yaw) - (j.vx || 0) * Math.sin(j.yaw) < -5, muerto: !!this.jugSold && c.muerto > 0 }); for (const mu of this.munecos) if (!mu.movil) mu.anima(dt, {});
    if (this.gNpc) for (const h of this.gNpc.children) { const n = h.userData.npc; if (n && n.movil) { const p = P(n.x, n.y, n.z); h.position.set(p[0], p[1], p[2]); h.rotation.y = n.yaw || 0; if (h.userData.mu) h.userData.mu.anima(dt, { vel: n.rapidez || 0, suelo: true }); } }
    for (const me of this.techos) me.visible = m === "primera" || m === "tercera" || m === "fija";
    { const f = m === "fija" && this.fija ? this.fija.fov || 62 : this.fov || 90; if (this.cam.fov !== f) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
    this.camaraActual = m === "isometrica" ? this.camO : this.cam;
    const cam = this.camaraActual, ob = new THREE.Vector3(pj[0], pj[1] + 28, pj[2]);
    if (m === "primera") { const e = P(j.x, j.y, j.z + OJO); cam.position.set(e[0], e[1], e[2]); cam.rotation.set(j.pitch || 0, j.yaw, 0, "YXZ"); }
    else if (m === "tercera") {                                                                    // al hombro, para que el muñeco no tape la mira
      const h = camaraHombro(this.mundo, j, j.z + OJO * (this.apJugador().escala || 1), j.yaw, j.pitch || 0, this.apJugador().escala || 1), e = P(h.x, h.y, h.z);
      cam.position.set(e[0], e[1], e[2]); cam.rotation.set(j.pitch || 0, j.yaw, 0, "YXZ");
    } else if (m === "fija" && this.fija) {                                                        // cámara fija de la habitación: no se mueve, solo gira siguiendo al jugador
      const F = this.fija, s = F.sigue ?? 0.65, o = F.mira || [j.x, j.y, 30], e = P(F.desde[0], F.desde[1], F.desde[2]), a = P(o[0] + (j.x - o[0]) * s, o[1] + (j.y - o[1]) * s, (o[2] ?? 30) + (j.z + 30 - (o[2] ?? 30)) * s);
      cam.position.set(e[0], e[1], e[2]); cam.lookAt(a[0], a[1], a[2]);
    } else if (m === "coche") {                                                                    // cámara de persecución: detrás del coche, con el giro suavizado
      let d = j.yaw - (this.camYaw ?? j.yaw); d -= Math.round(d / 6.2832) * 6.2832; this.camYaw = (this.camYaw ?? j.yaw) + d * Math.min(1, 5 * dt);
      const cyw = this.camYaw, D = 200, H = 80, e = P(j.x + Math.sin(cyw) * D, j.y - Math.cos(cyw) * D, j.z + H);
      cam.position.set(e[0], e[1], e[2]); cam.rotation.set(-0.2, cyw, 0, "YXZ");
    } else if (m === "cenital") { cam.position.set(ob.x, ob.y + 900, ob.z); cam.rotation.set(-Math.PI / 2, 0, 0, "YXZ"); cam.rotation.y = 0; }
    else {                                                                                           // isométrica: ortográfica, ángulo clásico, 45° de giro, sigue al jugador con suavizado
      const ya = ((this.mapa.camara && this.mapa.camara.yaw) ?? 45) * Math.PI / 180, el = 35.264 * Math.PI / 180, D = 2200;
      const dest = new THREE.Vector3(ob.x + Math.sin(ya) * Math.cos(el) * D, ob.y + Math.sin(el) * D, ob.z - Math.cos(ya) * Math.cos(el) * D);
      if (!this.camPos) this.camPos = dest.clone(); this.camPos.lerp(dest, Math.min(1, dt * 6)); cam.position.copy(this.camPos); cam.lookAt(this.camPos.clone().sub(dest).add(ob));
    }
    if (m !== "isometrica") this.camPos = null;
    if (this.cielo) this.cielo.position.copy(cam.position);
    this.moverHorizonte(cam, performance.now() / 1000);
    const amb = this.carr && this.carr.d.ambiente;                       // recorridos con sectores: cielo y niebla cambian según el progreso del coche (ambiente: [{t, cielo:[arriba, horizonte], niebla, cerca, lejos}])
    if (amb && this.cielo) { const N = Math.max(1, this.carr.d.puntos.length - 1), f = Math.max(0, Math.min(1, this.carr.coches[0].prog / N)); if (Math.abs(f - (this._af ?? -1)) > 0.003) { this._af = f; this.pintaAmbiente(amb, f); } }
    this.gfx.actualiza(pj, dt, j);
  }
  pintaAmbiente(amb, f) {
    let i = 0; while (i < amb.length - 1 && f > amb[i + 1].t) i++; const a = amb[i], b = amb[Math.min(i + 1, amb.length - 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (f - a.t) / (b.t - a.t))) : 0;
    const mez = (x, y) => col(x).lerp(col(y), k), arriba = mez(a.cielo[0], b.cielo[0]), hor = mez(a.cielo[1], b.cielo[1]), nb = mez(a.niebla || a.cielo[1], b.niebla || b.cielo[1]);
    const g = this.cielo.geometry, p = g.attributes.position, c = g.attributes.color; for (let q = 0; q < p.count; q++) { const t = Math.max(0, Math.min(1, p.getY(q) / 5200)), z = hor.clone().lerp(arriba, Math.pow(t, 0.6)); c.setXYZ(q, z.r, z.g, z.b); } c.needsUpdate = true;
    const dom = k < 0.5 ? a : b; if (dom.horizonte !== this.hTipo || !!dom.nubes !== this.hNubes || this._hc !== nb.getHex()) { this._hc = nb.getHex(); this.poneHorizonte(dom.horizonte, dom.nubes, nb); }
    this.escena.fog.color.copy(nb); this.escena.background = nb.clone(); this.cam.far = Math.max(this.cam.far, (a.lejos ?? 6500) + 400, (b.lejos ?? 6500) + 400); this.cam.updateProjectionMatrix(); this.escena.fog.near = (a.cerca ?? 1500) + ((b.cerca ?? a.cerca ?? 1500) - (a.cerca ?? 1500)) * k; this.escena.fog.far = (a.lejos ?? 6500) + ((b.lejos ?? a.lejos ?? 6500) - (a.lejos ?? 6500)) * k;
  }
  // ───── carrera: modelos de los coches (Kenney Car Kit, CC0) y suelo exterior ─────
  hazCarrera(cr) {
    this.carr = cr; const G = this.grupo; this.cochesG = [];
    const ext = this.mapa.exterior; if (ext && ext.suelo) { const t = this.loader.load(this.texUrl(ext.suelo)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(160, 160); const pl = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshBasicMaterial({ map: t, color: 0xb8c8a8 })); pl.rotation.x = -Math.PI / 2; pl.position.y = -4; G.add(pl); this.suelo = pl; }
    const sombra = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
    for (const c of cr.coches) {
      const g = new THREE.Group(), mod = hazModelo("coches:" + c.modelo, 1, { flota: false, giro: Math.PI }), sh = new THREE.Mesh(new THREE.PlaneGeometry(62, 112), sombra); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.6; g.add(sh, mod);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xff9a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.scale.set(70, 70, 1); fl.position.set(0, 14, 62); fl.visible = false; g.add(fl); g.userData.llama = fl;     // llama del turbo
      G.add(g); this.cochesG.push(g);
    }
    // cajas de objetos, plátanos y misiles
    this.cajasM = cr.cajas.map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(38, 38, 38), new THREE.MeshBasicMaterial({ color: 0x33d0ff, transparent: true, opacity: 0.7 })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffe066, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.set(80, 80, 1); m.add(h); G.add(m); return m; });
    this.bananaM = []; this.misilM = [];
  }
  sincCarrera(dt) {
    this.carr.coches.forEach((c, i) => { const g = this.cochesG[i], p = P(c.j.x, c.j.y, c.j.z); g.visible = !c.fuera; g.position.set(p[0], p[1], p[2]); g.rotation.order = "YXZ"; g.rotation.y = c.j.yaw; g.rotation.x = c.j.cab || 0; });
    const t = performance.now() / 1000, cr = this.carr;
    cr.cajas.forEach((k, i) => { const m = this.cajasM[i], p = P(k.x, k.y, (this.mundo.suelo(k.x, k.y) ?? 0) + 34 + Math.sin(t * 2.5 + i) * 4); m.visible = k.vivo; m.position.set(p[0], p[1], p[2]); m.rotation.set(0.5, t * 2 + i, 0.3); });
    const bs = cr.obj.filter((b) => b.tipo !== "aceite"), as = cr.obj.filter((b) => b.tipo === "aceite");
    while (this.bananaM.length < bs.length) { const g = new THREE.Group(); g.add(platano()); this.grupo.add(g); this.bananaM.push(g); }
    this.bananaM.forEach((g, i) => { const b = bs[i]; g.visible = !!b; if (b) { const p = P(b.x, b.y, (this.mundo.suelo(b.x, b.y) ?? 0) + 4); g.position.set(p[0], p[1], p[2]); g.rotation.y = (b.x * 0.013 + b.y * 0.007) % 6.28; } });   // cada plátano tumbado con su propio rumbo
    this.aceiteM = this.aceiteM || [];
    while (this.aceiteM.length < as.length) { const g = manchaAceite(this.aceiteM.length); this.grupo.add(g); this.aceiteM.push(g); }
    this.aceiteM.forEach((g, i) => { const b = as[i]; g.visible = !!b; if (b) { const p = P(b.x, b.y, (this.mundo.suelo(b.x, b.y) ?? 0) + 1.6); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(Math.min(1, b.edad * 3) * (b.edad > 22 ? Math.max(0, (25 - b.edad) / 3) : 1)); } });   // se extiende al caer y se encoge antes de desaparecer
    while (this.misilM.length < cr.misiles.length) { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 46, 10), new THREE.MeshBasicMaterial({ color: 0xe03030 })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); c.rotation.z = Math.PI / 2; h.scale.set(60, 60, 1); h.position.x = -30; g.add(c, h); this.grupo.add(g); this.misilM.push(g); }
    this.misilM.forEach((g, i) => { const q = cr.misiles[i]; g.visible = !!q; if (q) { const p = P(q.x, q.y, (this.mundo.suelo(q.x, q.y) ?? 0) + 22); g.position.set(p[0], p[1], p[2]); g.rotation.y = Math.atan2(q.vy, q.vx); } });
    this.carr.coches.forEach((c, i) => { const f = this.cochesG[i].userData.llama; f.visible = c.turbo > 0; if (f.visible) f.scale.setScalar(55 + Math.random() * 30); });
    if (this.suelo) { this.suelo.position.x = this.cam.position.x; this.suelo.position.z = this.cam.position.z; const t = this.suelo.material.map; t.offset.set(this.cam.position.x / 250, -this.cam.position.z / 250); }
  }
  dibuja() { this.r.render(this.escena, this.camaraActual || this.cam); }
  setFov(f) { this.fov = f; this.cam.fov = f; this.cam.updateProjectionMatrix(); }
  // Punto del suelo (plano z = zPlano) bajo un píxel de pantalla: apunta con el ratón en cenital / isométrica
  apunta(px, py, zPlano) {
    const cam = this.camaraActual || this.cam, v = new THREE.Vector3((px / this.ancho) * 2 - 1, -(py / this.alto) * 2 + 1, 0.5).unproject(cam), o = cam.position, d = v.sub(o).normalize();
    if (Math.abs(d.y) < 1e-4) return null; const t = (zPlano - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t, y: -(o.z + d.z * t) } : null;
  }
  yawIso() { return ((this.mapa.camara && this.mapa.camara.yaw) ?? 45) * Math.PI / 180; }
}
