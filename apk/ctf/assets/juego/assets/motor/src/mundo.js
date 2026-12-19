// Mundo híbrido: salas (interiores, plataformas, arenas) + terreno opcional. Sin dependencias de render ni de navegador.
// Es la "capa de preguntas" que usan la física, el combate y los bots: suelo, techo, bloqueo, rayo, sala.
import { Terreno } from "./terreno.js";

// huecos (ventanas, óculos, puertas sin hoja) de una sala, pasados a coordenadas del mundo: {e: arista, t0, t1: tramo (0..1), z0, z1: altura sobre el suelo, forma}
const huecosDe = (r) => (r.huecos || []).filter((h) => r.poligono && r.poligono[h.e]).map((h) => { const n = r.poligono.length, A = r.poligono[h.e], B = r.poligono[(h.e + 1) % n], dx = B[0] - A[0], dy = B[1] - A[1], su = r.suelo || 0;
  return { ax: A[0] + dx * h.t0, ay: A[1] + dy * h.t0, bx: A[0] + dx * h.t1, by: A[1] + dy * h.t1, z0: su + h.z0, z1: su + h.z1, forma: h.forma || "rect" }; });
export const ALTO = 56, OJO = 41, RADIO = 16, ESCALON = 24, PEND_MAX = 1.0, TECHO_MUNDO = 4000;
const EPS = 1e-6;

function poliEn(x, y, P) {
  let d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0], ay = P[j][1], bx = P[i][0], by = P[i][1];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) d = !d;
  }
  return d;
}
function segT(ax, ay, bx, by, cx, cy, dx, dy) {                    // t (0..1) a lo largo de a→b donde corta c→d, o -1
  const r1x = bx - ax, r1y = by - ay, r2x = dx - cx, r2y = dy - cy, den = r1x * r2y - r1y * r2x; if (Math.abs(den) < 1e-12) return -1;
  const t = ((cx - ax) * r2y - (cy - ay) * r2x) / den, u = ((cx - ax) * r1y - (cy - ay) * r1x) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
class Rejilla {                                                     // índice espacial sencillo: celda → lista
  constructor(c) { this.c = c; this.m = new Map(); }
  clave(i, j) { return i * 73856093 ^ j * 19349663; }
  mete(minx, miny, maxx, maxy, v) {
    const c = this.c;
    for (let j = Math.floor(miny / c); j <= Math.floor(maxy / c); j++) for (let i = Math.floor(minx / c); i <= Math.floor(maxx / c); i++) {
      const k = this.clave(i, j); let l = this.m.get(k); if (!l) this.m.set(k, (l = [])); l.push(v);
    }
  }
  en(x, y) { return this.m.get(this.clave(Math.floor(x / this.c), Math.floor(y / this.c))) || []; }
}

export class Mundo {
  constructor(mapa) {
    this.nombre = mapa.nombre || "mapa";
    this.cfg = Object.assign({ fisica: "q3", vuelo: false, combate: false, gravedad: 800, techoVuelo: 1500, abismo: -2500 }, mapa.mundo || {});
    this.salas = []; this.aristas = []; this.puertas = []; this.ascensores = [];
    this.muebles = mapa.muebles || [];                              // cajas que estorban: { x, y, tam: [ancho, fondo, alto], tex?, color? }
    (mapa.salas || []).forEach((r, i) => this._sala(r, i));
    this._unir();
    this.terreno = mapa.terreno ? Terreno.desdeMapa(mapa.terreno, this.salas) : null;
    this.mapa = mapa;
  }

  _sala(r, idx) {
    let P = (r.poligono || []).map((p) => [p[0], p[1]]);
    if (P.length < 3) throw new Error(`la sala "${r.id || idx}" necesita al menos 3 puntos`);
    let area = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const orig = P.map((_, i) => i); if (area < 0) { P = P.reverse(); orig.reverse(); }          // siempre sentido antihorario: el interior queda a la izquierda
    const tex = Object.assign({}, r.tex || {}), pu = r.puerta ? (r.puerta === true ? {} : r.puerta) : null;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (const p of P) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
    const s = { id: r.id || "s" + idx, idx, poli: P, orig, suelo: r.suelo || 0, techo: r.techo == null ? 256 : r.techo, abierta: !!r.abierta, grosor: r.grosor, huecos: huecosDe(r), luz: r.luz == null ? 220 : r.luz, tinte: r.tinte || null, tex,
      bordesLibres: r.bordes === "libres", paredes: r.paredes || {}, puerta: pu, minx, miny, maxx, maxy, sobreTerreno: r.sobreTerreno, margen: r.margen };
    if (r.rampa) {                                                   // suelo inclinado: va de z0 en el punto «de» a z1 en el punto «a» (plano; fuera del tramo se queda en z0 / z1)
      const d = r.rampa; if (!Array.isArray(d.de) || !Array.isArray(d.a)) throw new Error(`la rampa de la sala "${s.id}" necesita "de": [x, y] y "a": [x, y]`);
      const dx = d.a[0] - d.de[0], dy = d.a[1] - d.de[1], l2 = dx * dx + dy * dy; if (l2 < 1) throw new Error(`la rampa de la sala "${s.id}" necesita dos puntos distintos`);
      s.rampa = { ax: d.de[0], ay: d.de[1], dx, dy, l2, z0: d.z0 ?? 0, z1: d.z1 ?? 0 }; s.suelo = Math.min(s.rampa.z0, s.rampa.z1);
    }
    s.techoActual = pu ? s.suelo : s.techo; s.estado = "cerrada"; s.t = 0;
    if (r.ascensor) { const a = r.ascensor; s.asc = { bajo: s.suelo, alto: a.alto ?? s.suelo + 96, vel: a.vel || 90, pausa: a.pausa ?? 3, modo: a.modo || "pisa", estado: "abajo", t: 0 }; this.ascensores.push(s); }
    this.salas.push(s); if (pu) this.puertas.push(s);
  }

  _unir() {                                                          // parte las aristas por vecino: cada tramo queda unido a otra sala o es pared/borde libre
    const S = this.salas, bruto = [], grid = new Rejilla(256);
    for (const s of S) for (let i = 0; i < s.poli.length; i++) {
      const a = s.poli[i], b = s.poli[(i + 1) % s.poli.length], e = { sala: s.idx, ax: a[0], ay: a[1], bx: b[0], by: b[1], orig: s.orig[i] };
      bruto.push(e); grid.mete(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), e);
    }
    for (const e of bruto) {
      const dx = e.bx - e.ax, dy = e.by - e.ay, L = Math.hypot(dx, dy); if (L < EPS) continue;
      const vistos = new Set(), tr = [];
      const cand = []; const g = grid, c = g.c;
      for (let j = Math.floor(Math.min(e.ay, e.by) / c); j <= Math.floor(Math.max(e.ay, e.by) / c); j++) for (let i = Math.floor(Math.min(e.ax, e.bx) / c); i <= Math.floor(Math.max(e.ax, e.bx) / c); i++)
        for (const o of g.m.get(g.clave(i, j)) || []) if (o.sala !== e.sala && !vistos.has(o)) { vistos.add(o); cand.push(o); }
      for (const o of cand) {
        const ox = o.ax - e.ax, oy = o.ay - e.ay, px = o.bx - e.ax, py = o.by - e.ay;
        if (Math.abs(dx * oy - dy * ox) > 1e-4 * L || Math.abs(dx * py - dy * px) > 1e-4 * L) continue;     // no colineal
        if ((o.bx - o.ax) * dx + (o.by - o.ay) * dy >= 0) continue;                                          // mismo sentido: no es vecina
        const t0 = (ox * dx + oy * dy) / (L * L), t1 = (px * dx + py * dy) / (L * L), a = Math.max(0, Math.min(t0, t1)), b = Math.min(1, Math.max(t0, t1));
        if (b - a > 1e-6) tr.push([a, b, o.sala]);
      }
      tr.sort((p, q) => p[0] - q[0]);
      const sala = S[e.sala], pared = sala.paredes[e.orig] || {}, libre = pared.libre != null ? !!pared.libre : sala.bordesLibres;
      const pon = (a, b, vec) => { if (b - a < 1e-6) return; this.aristas.push({ sala: e.sala, vec, libre: vec < 0 && libre, tex: pared.tex || null,
        ax: e.ax + dx * a, ay: e.ay + dy * a, bx: e.ax + dx * b, by: e.ay + dy * b, orig: e.orig }); };
      let cur = 0; for (const [a, b, v] of tr) { if (a < cur - 1e-6) continue; pon(cur, a, -1); pon(a, b, v); cur = b; } pon(cur, 1, -1);
    }
    this._gAr = new Rejilla(128); this._gSa = new Rejilla(256);
    for (const a of this.aristas) this._gAr.mete(Math.min(a.ax, a.bx) - RADIO, Math.min(a.ay, a.by) - RADIO, Math.max(a.ax, a.bx) + RADIO, Math.max(a.ay, a.by) + RADIO, a);
    for (const s of S) this._gSa.mete(s.minx, s.miny, s.maxx, s.maxy, s);
  }

  // ───── preguntas básicas ─────
  huecoPasa(S, cx, cy, z) {                                        // ¿hay un hueco de la pared S en (cx, cy) por el que quepa el cuerpo a la altura z?
    for (const h of S.huecos) { const dx = h.bx - h.ax, dy = h.by - h.ay, l2 = dx * dx + dy * dy; if (l2 < 1) continue; const u = ((cx - h.ax) * dx + (cy - h.ay) * dy) / l2;
      if (u >= 0 && u <= 1 && Math.abs((cx - h.ax) * dy - (cy - h.ay) * dx) / Math.sqrt(l2) < 3 && h.z0 <= z + ESCALON && h.z1 >= z + ALTO) return true; }
    return false;
  }
  salaEn(x, y) {
    for (const s of this._gSa.en(x, y)) if (x >= s.minx && x <= s.maxx && y >= s.miny && y <= s.maxy && poliEn(x, y, s.poli)) return s.idx;
    return -1;
  }
  sueloS(s, x, y) {                                                // altura del suelo de la sala s en (x, y): plano si lleva rampa
    const r = s.rampa; if (!r) return s.suelo; let t = ((x - r.ax) * r.dx + (y - r.ay) * r.dy) / r.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return r.z0 + (r.z1 - r.z0) * t;
  }
  techoSala(s) { return s.abierta ? TECHO_MUNDO : s.techoActual; }
  tope(s) { return s.abierta ? s.techo : s.techoActual; }                  // altura de sus paredes
  suelo(x, y, z = Infinity) {                                          // altura del suelo bajo (x,y) para alguien con los pies en z; null = vacío. Si z está sobre un techo, el techo es suelo
    const si = this.salaEn(x, y);
    if (si >= 0) { const s = this.salas[si]; return !s.abierta && z >= s.techoActual - 1 && z < Infinity ? s.techoActual : this.sueloS(s, x, y); }
    return this.terreno ? this.terreno.altura(x, y) : null;
  }
  techo(x, y, z = -Infinity) {                                         // altura del techo sobre (x,y)
    const si = this.salaEn(x, y);
    if (si >= 0) { const s = this.salas[si]; return s.abierta || z >= s.techoActual - 1 ? TECHO_MUNDO : s.techoActual; }
    return TECHO_MUNDO;
  }
  luzEn(x, y) { const si = this.salaEn(x, y); return si >= 0 ? this.salas[si].luz : 255; }

  // ¿puede un cuerpo con los pies en z pasar de (x0,y0) a (x1,y1)? → null o la normal de lo que choca (apunta hacia donde se debe apartar)
  bloqueaPaso(x0, y0, x1, y1, z) {
    const mx = x1 - x0, my = y1 - y0, ml = Math.hypot(mx, my) || 1, fb = { nx: -mx / ml, ny: -my / ml };
    for (const q of this.muebles) { const hw = q.tam[0] / 2 + RADIO, hd = q.tam[1] / 2 + RADIO, dx = x1 - q.x, dy = y1 - q.y; if (Math.abs(dx) < hw && Math.abs(dy) < hd && z < q.tam[2] - 1) return hw - Math.abs(dx) < hd - Math.abs(dy) ? { nx: Math.sign(dx) || 1, ny: 0 } : { nx: 0, ny: Math.sign(dy) || 1 }; }
    const h1 = this.suelo(x1, y1, z);
    if (h1 === null) return this.cfg.vacio === "cae" ? null : fb;                                 // vacío: bloquea, o se cae en plataformas
    const T = this.terreno, enSala = this.salaEn(x1, y1) >= 0;
    if (T && !enSala && h1 < T.mar && z < T.mar + 8) { const g = T.gradiente(x1, y1), l = Math.hypot(g[0], g[1]) || 1; return { nx: g[0] / l, ny: g[1] / l }; }   // mar profundo
    for (const a of this._gAr.en(x1, y1)) {
      const abx = a.bx - a.ax, aby = a.by - a.ay, l2 = abx * abx + aby * aby; let t = l2 ? ((x1 - a.ax) * abx + (y1 - a.ay) * aby) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = a.ax + abx * t, cy = a.ay + aby * t, ex = x1 - cx, ey = y1 - cy, d = Math.hypot(ex, ey); if (d >= RADIO) continue;
      const S = this.salas[a.sala]; let bloquea = false;
      if (a.vec < 0) { if (!a.libre) bloquea = z < this.tope(S) - 1 && !(S.huecos.length && this.huecoPasa(S, cx, cy, z)); }
      else { const B = this.salas[a.vec], lo = Math.max(this.sueloS(S, cx, cy), this.sueloS(B, cx, cy)), hi = Math.min(this.techoSala(S), this.techoSala(B)); bloquea = lo - z > ESCALON || z + ALTO > hi + 0.01; }
      if (!bloquea) continue;
      if (d > 1e-3) return { nx: ex / d, ny: ey / d };
      const l = Math.sqrt(l2) || 1; return { nx: -aby / l, ny: abx / l };                    // la normal del lado interior (izquierda)
    }
    if (h1 - z > ESCALON) { if (T && !enSala) { const g = T.gradiente(x1, y1), l = Math.hypot(g[0], g[1]) || 1; return { nx: -g[0] / l, ny: -g[1] / l }; } return fb; }
    if (T && !enSala && h1 - z > 0.5) {                                                      // cuesta: demasiado empinada no se sube andando
      const ho = this.salaEn(x0, y0) >= 0 ? null : T.altura(x0, y0);
      if (ho !== null && (h1 - ho) / ml > PEND_MAX) { const g = T.gradiente(x1, y1), l = Math.hypot(g[0], g[1]) || 1; return { nx: -g[0] / l, ny: -g[1] / l }; }
    }
    return null;
  }

  // primer choque de un segmento 3D (balas, cohetes, visión): fracción 0..1 (1 = no choca)
  rayo(x0, y0, z0, x1, y1, z1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); if (L < 1e-6) return 1;
    let best = 1; const vistos = new Set(), pasos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 100));
    for (let k = 0; k <= pasos; k++) {                                                      // paredes: aristas cerca del recorrido
      const px = x0 + dx * k / pasos, py = y0 + dy * k / pasos;
      for (const oi of [-1, 0, 1]) for (const oj of [-1, 0, 1]) for (const a of this._gAr.en(px + oi * 128, py + oj * 128)) {
        if (vistos.has(a)) continue; vistos.add(a); if (a.vec < 0 && a.libre) continue;
        const t = segT(x0, y0, x1, y1, a.ax, a.ay, a.bx, a.by); if (t < 0 || t >= best) continue; const z = z0 + dz * t, S = this.salas[a.sala];
        if (a.vec < 0) { if (z <= this.tope(S) && z >= S.suelo - 64) best = t; }
        else { const B = this.salas[a.vec], px2 = x0 + dx * t, py2 = y0 + dy * t, lo = Math.max(this.sueloS(S, px2, py2), this.sueloS(B, px2, py2)), hi = Math.min(this.techoSala(S), this.techoSala(B)); if (z < lo || z > hi) best = t; }
      }
    }
    const paso = 12, n = Math.max(1, Math.ceil(L / paso)); let pv = this._puntoRayo(x0, y0, z0);
    for (let k = 1; k <= n; k++) {                                                          // suelo, techo y terreno: se avanza a pasos
      const t = k / n; if (t >= best) break; const x = x0 + dx * t, y = y0 + dy * t, z = z0 + dz * t, q = this._puntoRayo(x, y, z);
      let hit = false;
      if (q.s >= 0) { const S = this.salas[q.s]; if (z < this.sueloS(S, x, y)) hit = true; else if (!S.abierta && (pv.z - S.techoActual) * (z - S.techoActual) < 0 && pv.s >= 0) hit = true; }
      else if (q.h !== null && z < q.h) hit = true;
      if (pv.s < 0 && q.s >= 0 && !hit) { const S = this.salas[q.s]; if (!S.abierta && pv.z > S.techoActual && z < S.techoActual) hit = true; }
      if (hit) { let a = (k - 1) / n, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, w = this._puntoRayo(x0 + dx * m, y0 + dy * m, z0 + dz * m);
          const h2 = w.s >= 0 ? (z0 + dz * m < this.sueloS(this.salas[w.s], x0 + dx * m, y0 + dy * m)) : (w.h !== null && z0 + dz * m < w.h); if (h2) b = m; else a = m; }
        if (b < best) best = b; break; }
      pv = q;
    }
    return best;
  }
  _puntoRayo(x, y, z) { const s = this.salaEn(x, y); return { s, z, h: s >= 0 ? null : this.terreno ? this.terreno.altura(x, y) : null }; }
  vista(x0, y0, z0, x1, y1, z1) { return this.rayo(x0, y0, z0, x1, y1, z1) >= 1; }

  // ───── puertas ─────
  abrir(id) { const s = this.salas.find((q) => q.id === id); if (s && s.puerta && (s.estado === "cerrada" || s.estado === "cerrando")) { s.estado = "abriendo"; return true; } return false; }
  // Ascensores: sala cuyo suelo sube y baja. modo "pisa": sube cuando alguien se sube y baja pasado `pausa` s sin nadie; "ciclo": sube y baja solo.
  // pisan = [{x,y,z}] entidades que pueden activarlo. Devuelve true si algún ascensor arrancó (para el sonido).
  // Teletransportes: lista [{x,y,radio,a:{x,y,yaw?}}]. Si j pisa uno lo mueve al destino y devuelve ese teletransporte (enfriamiento j.tTele para no rebotar).
  tele(j, lista) {
    if (j.tTele > 0 || !lista) return null;
    for (const t of lista) if (Math.hypot(j.x - t.x, j.y - t.y) < t.radio && Math.abs(j.z - (this.suelo(t.x, t.y) ?? j.z)) < 60) { j.x = t.a.x; j.y = t.a.y; j.z = this.suelo(t.a.x, t.a.y) ?? j.z; j.tTele = 1.2; return t; }
    return null;
  }
  actualizar(dt, pisan = []) {
    let arranca = false;
    for (const s of this.ascensores) {
      const a = s.asc, encima = pisan.some((e) => this.salaEn(e.x, e.y) === s.idx && Math.abs(e.z - s.suelo) < 6);
      if (a.estado === "abajo") { if (a.modo === "ciclo" ? (a.t -= dt) <= 0 : encima) { a.estado = "sube"; arranca = true; } }
      else if (a.estado === "sube") { s.suelo = Math.min(a.alto, s.suelo + a.vel * dt); if (s.suelo >= a.alto) { a.estado = "arriba"; a.t = a.pausa; } }
      else if (a.estado === "arriba") { if (!encima || a.modo === "ciclo") a.t -= dt; if (a.t <= 0) a.estado = "baja"; }
      else if (a.estado === "baja") { s.suelo = Math.max(a.bajo, s.suelo - a.vel * dt); if (s.suelo <= a.bajo) { a.estado = "abajo"; a.t = a.pausa; } }
    }
    this.puertasPaso(dt); return arranca;
  }
  puertasPaso(dt) {
    for (const s of this.puertas) {
      const v = (s.puerta.rapida ? 2 : 1) * 90 * dt;
      if (s.estado === "abriendo") { s.techoActual = Math.min(s.techo, s.techoActual + v); if (s.techoActual >= s.techo) { s.estado = "abierta"; s.t = 4; } }
      else if (s.estado === "abierta") { s.t -= dt; if (s.t <= 0 && !s.puerta.quedaAbierta) s.estado = "cerrando"; }
      else if (s.estado === "cerrando") { s.techoActual = Math.max(s.suelo, s.techoActual - v); if (s.techoActual <= s.suelo) s.estado = "cerrada"; }
    }
  }
}
