// Decorado procedural para recorridos (sin modelos externos): cactus, rocas, arbustos secos, árboles, farolas y edificios.
// Cada pieza es una malla pequeña con color por vértice; todas las de una zona se funden en una sola malla (pocas llamadas de dibujo).
// El mapa lo lleva en carrera.decor = [[tipo, x, y, rumbo, escala, semilla], …]. Si algún día se quiere usar un kit de modelos (p. ej. Kenney, CC0), basta con cambiar aquí cada tipo por su glTF.
// By @uno_u_dos · https://github.com/unoudos
import * as THREE from "../vendor/three.module.js";

const rnd = (s) => { let t = (s * 2654435761) >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

class Malla {                                                           // acumulador de triángulos con color por vértice (espacio local: x, y arriba, z)
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, col) { for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2]); } }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  caja(cx, y0, cz, sx, sy, sz, col) {                                   // caja con caras de distinto brillo (falsa luz)
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, y1 = y0 + sy;
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], mul(col, 1.15));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], mul(col, 0.95));
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], mul(col, 0.8));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], mul(col, 0.7));
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], mul(col, 0.85));
  }
  cono(cx, y0, cz, r0, r1, h, n, col) {                                 // cilindro / cono truncado de n lados
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, s = 0.7 + 0.3 * Math.cos((a0 + a1) / 2 - 0.8);
      const A = [cx + Math.cos(a0) * r0, y0, cz + Math.sin(a0) * r0], B = [cx + Math.cos(a1) * r0, y0, cz + Math.sin(a1) * r0], C = [cx + Math.cos(a1) * r1, y0 + h, cz + Math.sin(a1) * r1], D = [cx + Math.cos(a0) * r1, y0 + h, cz + Math.sin(a0) * r1];
      this.quad(A, B, C, D, mul(col, s)); if (r1 < 0.01) { /* punta */ } else this.tri([cx, y0 + h, cz], D, C, mul(col, 1.1)); }
  }
  rocaBruta(cx, cy, cz, r, n, col, R) {                                 // piedra: esfera baja con vértices desplazados
    const bandas = 3, pts = []; for (let b = 0; b <= bandas; b++) { const f = b / bandas, y = cy + (f - 0.35) * r * 1.5, rr = r * Math.sin(Math.min(1, 0.25 + f * 0.9) * Math.PI * 0.62 + (b === bandas ? 0.4 : 0)); const fila = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, j = 0.78 + R() * 0.42; fila.push([cx + Math.cos(a) * rr * j, b === bandas ? y + R() * r * 0.15 : y, cz + Math.sin(a) * rr * j]); } pts.push(fila); }
    for (let b = 0; b < bandas; b++) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, k = 0.72 + 0.4 * (b / bandas) + 0.12 * Math.sin(i * 1.7 + b); this.quad(pts[b][i], pts[b][i2], pts[b + 1][i2], pts[b + 1][i], mul(col, k)); }
    const top = pts[bandas], c = [cx, top[0][1] + r * 0.05, cz]; for (let i = 0; i < n; i++) this.tri(top[i], top[(i + 1) % n], c, mul(col, 1.18));
  }
}

const TIPOS = {
  cactus(m, R) {                                                        // saguaro: tronco con 0–2 brazos
    const verde = hex(0x4f8a3c), h = 110 + R() * 90, r = 9 + R() * 4; m.cono(0, 0, 0, r, r * 0.85, h, 8, verde); m.cono(0, h, 0, r * 0.85, 0.01, r * 1.3, 8, mul(verde, 1.1));
    for (const lado of [-1, 1]) if (R() < 0.7) { const yb = h * (0.35 + R() * 0.25), ah = h * (0.25 + R() * 0.2), rb = r * 0.6; m.caja(lado * (r + rb * 1.7) / 2, yb, 0, r + rb * 1.7, rb * 1.6, rb * 1.6, verde); m.cono(lado * (r + rb * 1.3), yb, 0, rb * 0.8, rb * 0.65, ah, 7, verde); m.cono(lado * (r + rb * 1.3), yb + ah, 0, rb * 0.65, 0.01, rb, 7, mul(verde, 1.1)); }
  },
  roca(m, R) { const s = 55 + R() * 90, c = [hex(0xb99467), hex(0xa07c58), hex(0x8f8577), hex(0xc4a77a)][Math.floor(R() * 4)]; m.rocaBruta(0, 0, 0, s, 7, c, R); if (R() < 0.6) m.rocaBruta(s * 0.9, 0, s * 0.3, s * 0.45, 6, mul(c, 0.95), R); },
  arbusto(m, R) { const seco = [hex(0x8c7a3e), hex(0x7a8248), hex(0x9a7f4a)][Math.floor(R() * 3)]; const n = 5 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const a = R() * 6.28, d = R() * 26; m.cono(Math.cos(a) * d, 0, Math.sin(a) * d, 5 + R() * 6, 0.01, 22 + R() * 30, 5, mul(seco, 0.85 + R() * 0.3)); } },
  arbol(m, R) { const h = 90 + R() * 70, tronco = hex(0x6b4a2b), verde = [hex(0x2f6b34), hex(0x3a7a3a), hex(0x2a5d3a)][Math.floor(R() * 3)]; m.cono(0, 0, 0, 9, 7, h * 0.4, 6, tronco); for (let i = 0; i < 3; i++) m.cono(0, h * (0.28 + i * 0.22), 0, 62 - i * 14, 0.01, h * 0.5, 8, mul(verde, 0.9 + i * 0.08)); },
  farola(m, R) { const m0 = hex(0x4a4f57); m.cono(0, 0, 0, 3.5, 2.5, 190, 6, m0); m.caja(14, 186, 0, 34, 4, 5, m0); m.caja(30, 178, 0, 14, 7, 12, hex(0xfff0b0)); },
  edificio(m, R) {                                                      // bloque con ventanas (filas oscuras / encendidas) y coronación
    const w = 240 + R() * 200, d = 240 + R() * 200, h = 450 + R() * 1100, bases = [0x8d96a3, 0xa8a49a, 0x7c8795, 0xb59c86, 0x6f7b8a, 0x9aa7b4], b = hex(bases[Math.floor(R() * bases.length)]);
    m.caja(0, 0, 0, w, h, d, b); m.caja(0, h, 0, w * 0.82, 26, d * 0.82, mul(b, 0.8));
    if (R() < 0.5) m.caja(w * 0.15, h + 26, d * 0.1, w * 0.3, 70 + R() * 80, d * 0.25, mul(b, 0.7));
    const fil = Math.floor(h / 70), col = Math.max(2, Math.floor(w / 62)), cd = Math.max(2, Math.floor(d / 62)), osc = [0.16, 0.2, 0.28], enc = hex(0xffe9a0);
    const vent = (x, y, z, ax, az) => { const c = R() < 0.18 ? enc : mul([0.14, 0.2, 0.3], 1 + R() * 0.6); const sx = ax * 17, sz = az * 17; m.quad([x - sx, y, z - sz], [x + sx, y, z + sz], [x + sx, y + 36, z + sz], [x - sx, y + 36, z - sz], c); };
    for (let f = 1; f < fil; f++) { const y = f * 70 - 14; for (let i = 0; i < col; i++) { const x = (i + 0.5) / col * w - w / 2; vent(x, y, d / 2 + 0.8, 1, 0); vent(x, y, -d / 2 - 0.8, -1, 0); } for (let i = 0; i < cd; i++) { const z = (i + 0.5) / cd * d - d / 2; vent(w / 2 + 0.8, y, z, 0, -1); vent(-w / 2 - 0.8, y, z, 0, 1); } }
  },
};

export function geometriaDecor(tipo, semilla) { const m = new Malla(); (TIPOS[tipo] || TIPOS.roca)(m, rnd(semilla + 1)); return m; }

// Lista [[tipo, x, y, rumbo, escala, semilla]] → grupo de mallas por zonas (celdas de `celda` unidades; así Three.js descarta las que no se ven)
export function construyeDecor(lista, celda = 5000) {
  const zonas = new Map(), cache = new Map();
  for (const [tipo, x, y, rumbo = 0, esc = 1, sem = 0] of lista) {
    const clave = tipo + ":" + (sem % 7); let g = cache.get(clave); if (!g) { g = geometriaDecor(tipo, sem % 7); cache.set(clave, g); }
    const zk = Math.floor(x / celda) + "," + Math.floor(y / celda); let z = zonas.get(zk); if (!z) { z = { p: [], c: [] }; zonas.set(zk, z); }
    const cs = Math.cos(rumbo), sn = Math.sin(rumbo);
    for (let i = 0; i < g.p.length; i += 3) { const lx = g.p[i] * esc, ly = g.p[i + 1] * esc, lz = g.p[i + 2] * esc; z.p.push(x + lx * cs - lz * sn, ly, -(y + lx * sn + lz * cs)); }   // (x, y) del mapa → (x, z, −y) de Three
    for (let i = 0; i < g.c.length; i++) z.c.push(g.c[i]);
  }
  const grupo = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const z of zonas.values()) { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(z.p, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(z.c, 3)); geo.computeBoundingSphere(); grupo.add(new THREE.Mesh(geo, mat)); }
  return grupo;
}
