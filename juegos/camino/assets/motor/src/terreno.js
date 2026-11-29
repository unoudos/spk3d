// Terreno: malla regular de alturas. Sin dependencias (se puede probar en node).
// Se genera con ruido determinista (isla) o se lee de datos, y se aplana bajo los edificios (salas).

function hash(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
const suave = (t) => t * t * (3 - 2 * t);
function ruido(x, y, seed) {                                    // ruido de valor 0..1
  const ix = Math.floor(x), iy = Math.floor(y), fx = suave(x - ix), fy = suave(y - iy);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, seed, oct = 4) {
  let s = 0, amp = 0.5, f = 1, tot = 0;
  for (let i = 0; i < oct; i++) { s += ruido(x * f, y * f, seed + i * 101) * amp; tot += amp; amp *= 0.5; f *= 2; }
  return s / tot;
}
// distancia de (x,y) a un polígono (0 si está dentro)
function distPoli(x, y, P) {
  let dentro = false, dmin = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0], ay = P[j][1], bx = P[i][0], by = P[i][1];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro;
    const abx = bx - ax, aby = by - ay, l2 = abx * abx + aby * aby;
    let t = l2 ? ((x - ax) * abx + (y - ay) * aby) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = x - (ax + abx * t), dy = y - (ay + aby * t), d = dx * dx + dy * dy; if (d < dmin) dmin = d;
  }
  return dentro ? 0 : Math.sqrt(dmin);
}

export class Terreno {
  // d: { x0, y0, celda, n, alturas:Float32Array((n+1)^2), mar }
  constructor(d) { Object.assign(this, d); this.x1 = d.x0 + d.n * d.celda; this.y1 = d.y0 + d.n * d.celda; }

  static desdeMapa(t, salas = []) {
    const n = t.celdas || 64, celda = t.celda || 32, x0 = t.x0 || 0, y0 = t.y0 || 0, W = n + 1, H = new Float32Array(W * W);
    const r = t.ruido || {}, seed = r.semilla || 1, amp = r.amplitud == null ? 140 : r.amplitud, esc = r.escala || 600, base = r.base || 0;
    const isla = t.isla || null, mar = t.mar == null ? -1e9 : t.mar;
    const cx = x0 + (n * celda) / 2, cy = y0 + (n * celda) / 2;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i * celda, y = y0 + j * celda;
      let h = base + (fbm(x / esc, y / esc, seed) - 0.5) * 2 * amp;
      if (isla) {                                                  // la isla baja hacia el mar en el borde
        const d = Math.hypot(x - cx, y - cy) / (isla.radio || (n * celda) / 2), k = Math.max(0, Math.min(1, (d - (isla.borde == null ? 0.6 : isla.borde)) / (1 - (isla.borde == null ? 0.6 : isla.borde))));
        h = h * (1 - suave(k)) + (isla.fondo == null ? -160 : isla.fondo) * suave(k);
      }
      H[j * W + i] = h;
    }
    for (const a of t.aplanar || []) {                              // zonas planas: { x, y, radio, alto, margen }
      const m = a.margen == null ? 120 : a.margen;
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const d = Math.hypot(x0 + i * celda - a.x, y0 + j * celda - a.y) - a.radio; if (d >= m) continue;
        const w = d <= 0 ? 1 : 1 - suave(d / m); H[j * W + i] += (a.alto - H[j * W + i]) * w;
      }
    }
    for (const s of salas) {                                        // bajo cada sala el terreno queda un poco por debajo de su suelo
      if (s.sobreTerreno === false) continue;
      const m = s.margen == null ? 90 : s.margen, P = s.poli;
      let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (const p of P) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
      const i0 = Math.max(0, Math.floor((minx - m - x0) / celda)), i1 = Math.min(n, Math.ceil((maxx + m - x0) / celda));
      const j0 = Math.max(0, Math.floor((miny - m - y0) / celda)), j1 = Math.min(n, Math.ceil((maxy + m - y0) / celda));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = distPoli(x0 + i * celda, y0 + j * celda, P); if (d >= m) continue;
        const w = d <= 0 ? 1 : 1 - suave(d / m); H[j * W + i] += (s.suelo - 2 - H[j * W + i]) * w;
      }
    }
    return new Terreno({ x0, y0, celda, n, alturas: H, mar, agua: t.agua == null ? null : t.agua });
  }

  dentro(x, y) { return x >= this.x0 && x <= this.x1 && y >= this.y0 && y <= this.y1; }
  altura(x, y) {                                                   // interpolación bilineal; null fuera del terreno
    if (!this.dentro(x, y)) return null;
    const W = this.n + 1, fx = (x - this.x0) / this.celda, fy = (y - this.y0) / this.celda;
    const i = Math.min(this.n - 1, Math.floor(fx)), j = Math.min(this.n - 1, Math.floor(fy)), u = fx - i, v = fy - j, H = this.alturas;
    const a = H[j * W + i], b = H[j * W + i + 1], c = H[(j + 1) * W + i], d = H[(j + 1) * W + i + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  gradiente(x, y) {                                                // (dh/dx, dh/dy)
    const e = this.celda * 0.5, h = (px, py) => this.altura(Math.max(this.x0, Math.min(this.x1, px)), Math.max(this.y0, Math.min(this.y1, py)));
    return [(h(x + e, y) - h(x - e, y)) / (2 * e), (h(x, y + e) - h(x, y - e)) / (2 * e)];
  }
}
