// Construye un circuito (mapa Spk3d) a partir de una línea central cerrada: asfalto + piano (kerb) + hierba, con aristas compartidas (sin muros).
// Se usa desde osm_circuito.mjs. By @uno_u_dos · https://github.com/unoudos
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function remuestrea(P, paso, ab = false) {                      // polilínea cerrada (o abierta si ab) → puntos a distancia constante
  const n = P.length, ns = ab ? n - 1 : n, cum = [0]; for (let i = 1; i <= ns; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i % n]));
  const L = cum[ns], m = ab ? Math.max(2, Math.round(L / paso) + 1) : Math.max(8, Math.round(L / paso)), Q = []; let k = 0;
  for (let i = 0; i < m; i++) { const s = ab ? i / (m - 1) * L : i / m * L; while (k < ns - 1 && cum[k + 1] < s) k++; const f = (s - cum[k]) / ((cum[k + 1] - cum[k]) || 1), a = P[k % n], b = P[(k + 1) % n]; Q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return Q;
}
export function suaviza(Q, k, ab = false) { const n = Q.length; return Q.map((_, i) => { if (ab && (i === 0 || i === n - 1)) return Q[i]; let x = 0, y = 0; for (let d = -k; d <= k; d++) { const p = Q[ab ? Math.max(0, Math.min(n - 1, i + d)) : (i + d + n * 4) % n]; x += p[0]; y += p[1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; }); }
export function radios(Q, ab = false) {                                          // radio de curvatura en cada punto (circunferencia por 3 puntos separados)
  const n = Q.length, s = 2; return Q.map((_, i) => { const a = Q[ab ? Math.max(0, i - s) : (i - s + n) % n], b = Q[i], c = Q[ab ? Math.min(n - 1, i + s) : (i + s) % n], aB = dist(a, b), bc = dist(b, c), ac = dist(a, c), ar = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return ar < 1e-6 ? 1e9 : aB * bc * ac / (4 * ar); });
}

export function construyePista({ id, titulo, puntos, tema = {}, vueltas = 2, semiancho = 250, paso = 520, atribucion = "", perfil = null, abierto = false, extremo = 900, sector = null, curvaMin = 0, ambiente = null, decor = null }) {
  const T = { cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2", asf: ["#a8a8a8", "#b8b8b8"], kerb: "#d01010", hierba: "#b8c8a8", luz: 255, ...tema };
  const W = semiancho, KB = 70;
  const AB = !!abierto;                                              // abierto: recorrido de punta a punta (salida y meta distintas), con un tramo recto antes de la salida y después de la meta
  let Q = remuestrea(puntos, 40, AB); Q = suaviza(Q, 3, AB);
  let r = radios(Q, AB), rmin = Math.min(...r), pasadas = 0;
  while (rmin < Math.max(W + 110, curvaMin) && pasadas < 120) { Q = suaviza(Q, 2, AB); Q = remuestrea(Q, 40, AB); r = radios(Q, AB); rmin = Math.min(...r); pasadas++; }   // curvas demasiado cerradas para el ancho: se redondean
  let best = 0, bs = 1e18; const n0 = Q.length; if (!AB) {                      // la salida se coloca en la recta más larga
  for (let i = 0; i < n0; i++) { let s = 0; for (let d = 0; d < 12; d++) s += 1 / Math.min(r[(i + d) % n0], 1e5); if (s < bs) { bs = s; best = i; } }
  Q = Q.slice(best).concat(Q.slice(0, best)); } else {                // abierto: se alarga el principio y el final en línea recta
    const ext = (A, B, sg) => { const l = dist(A, B) || 1, ux = (A[0] - B[0]) / l, uy = (A[1] - B[1]) / l, o = []; for (let i = 1; i <= Math.round(extremo / 40); i++) o.push([A[0] + ux * 40 * i, A[1] + uy * 40 * i]); return o; };
    const pre = ext(Q[0], Q[2] || Q[1]).reverse(), post = ext(Q[Q.length - 1], Q[Q.length - 3] || Q[Q.length - 2]); Q = pre.concat(Q, post); }
  const n = Q.length, len = AB ? Q.reduce((s, p, i) => s + (i ? dist(Q[i - 1], p) : 0), 0) : n * (Q.reduce((s, p, i) => s + dist(p, Q[(i + 1) % n]), 0) / n), us = AB ? Math.round(extremo / 40) * 40 / len : 0, Tg = Q.map((_, i) => { const a = Q[AB ? Math.max(0, i - 1) : (i - 1 + n) % n], b = Q[AB ? Math.min(n - 1, i + 1) : (i + 1) % n], l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const pt = (u, o = 0) => { let f, i, g; if (AB) { const ns = n - 1; let x = u * ns; if (x < 0) { i = 0; g = x; } else if (x >= ns) { i = ns - 1; g = x - i; } else { i = Math.floor(x); g = x - i; } } else { u = ((u % 1) + 1) % 1; f = u * n; i = Math.floor(f); g = f - i; }
    const a = Q[i % n], b = Q[(i + 1) % n], ta = Tg[i % n], tb = Tg[(i + 1) % n]; let tx = ta[0] + (tb[0] - ta[0]) * g, ty = ta[1] + (tb[1] - ta[1]) * g; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    return [Math.round(a[0] + (b[0] - a[0]) * g + ty * o), Math.round(a[1] + (b[1] - a[1]) * g - tx * o)]; };
  const rminFinal = Math.min(...radios(Q, AB)), HB = Math.max(60, Math.min(520, Math.floor(rminFinal * 0.85 - W)));
  // ¿se pega a sí misma?
  let dmin = 1e18; for (let i = 0; i < n; i += 3) for (let j = i + 1; j < n; j += 3) { const dj = AB ? j - i : Math.min(j - i, n - (j - i)); if (dj * (len / n) > 2500) dmin = Math.min(dmin, dist(Q[i], Q[j])); }
  const aviso = []; if (dmin < 2 * (W + HB) + 60) aviso.push(`dos tramos del circuito están a ${Math.round(dmin)} u: las hierbas se solapan (se puede subir --escala o bajar el ancho)`); if (rminFinal < W + 60) aviso.push("hay curvas muy cerradas");
  const N = Math.ceil(len / paso), salas = [], tx = (k, base) => ({ techo: 60, tinte: base, tex: { suelo: k, pared: "hormigon", techo: "metal" } });
  const quad = (qid, u0, u1, o0, o1, extra, m0 = false, m1 = false) => { const um = (u0 + u1) / 2, poli = [pt(u0, o0), pt(u0, o1)]; if (m1) poli.push(pt(um, o1)); poli.push(pt(u1, o1), pt(u1, o0)); if (m0) poli.push(pt(um, o0)); salas.push({ id: qid, poligono: poli, suelo: 0, abierta: true, luz: T.luz, ...extra }); };
  for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, um = (u0 + u1) / 2;
    quad("t" + k, u0, u1, -(W - KB), W - KB, { techo: 60, tinte: k === 0 ? "#ffffff" : k % 2 ? T.asf[0] : T.asf[1], tex: { suelo: "asfalto", pared: "hormigon", techo: "metal" } }, true, true);
    [[u0, um, 0], [um, u1, 1]].forEach(([a, b, h]) => { const c = (k * 2 + h) % 2 ? "#ffffff" : T.kerb; quad(`k${k}_${h}i`, a, b, -W, -(W - KB), tx("piano", c)); quad(`k${k}_${h}o`, a, b, W - KB, W, tx("piano", c)); });
    quad("h" + k + "o", u0, u1, W, W + HB, tx("cesped", T.hierba), true); quad("h" + k + "i", u0, u1, -W - HB, -W, tx("cesped", T.hierba), false, true); }
  // Perfil de altura: perfil(k, N, a, b) → [z0, z1] (altura al principio y al final de la estación k; a y b son los puntos [x, y] de esos extremos) o null si es llana.
  // Cada estación es una rampa con el mismo plano para todas sus salas (asfalto, piano y hierba), así que no hay grietas dentro de ella. Si z1 de una estación no coincide con z0
  // de la siguiente hay un escalón: hacia abajo es un SALTO (el coche despega), hacia arriba un muro. Úsalo solo en rectas: en curva el plano no coincide con la dirección de la vecina.
  if (perfil) { const cache = new Map();
    for (const sa of salas) { const k = +/^[a-z](\d+)/.exec(sa.id)[1]; if (!cache.has(k)) { const a = pt(k / N), b = pt((k + 1) / N), v = perfil(k, N, a, b); cache.set(k, v && { de: a, a: b, z0: Math.round(v[0] * 100) / 100, z1: Math.round(v[1] * 100) / 100 }); }
      const rp = cache.get(k); if (rp && (rp.z0 || rp.z1)) sa.rampa = { ...rp }; } }
  // Sectores (el paisaje cambia a lo largo del recorrido): sector(k, N, a, b) → { t: {suelo, tinte}, k: {...}, h: {...} } con lo que cambia en el asfalto (t), el piano (k) y la hierba (h) de la estación k. tinte puede ser [color par, color impar].
  if (sector) { const cs = new Map(); for (const sa of salas) { const k = +/^[a-z](\d+)/.exec(sa.id)[1]; if (!cs.has(k)) cs.set(k, sector(k, N, pt(k / N), pt((k + 1) / N)) || {}); const o = cs.get(k)[sa.id[0]]; if (!o) continue;
      if (o.suelo) sa.tex = { ...sa.tex, suelo: o.suelo }; if (o.pared) sa.tex = { ...sa.tex, pared: o.pared }; if (o.tinte) sa.tinte = Array.isArray(o.tinte) ? o.tinte[k % 2] : o.tinte; } }
  // Decorado fuera de la pista: decor(k, N, a, b) → [{tipo, cada, dmin, dmax, esc:[min,max]}] (uno cada «cada» unidades por lado, entre dmin y dmax más allá de la hierba) o null. Va en carrera.decor = [[tipo, x, y, rumbo, escala, semilla]].
  const decorList = [];
  if (decor) { let sem = 7; const al = () => { sem = (Math.imul(sem, 1103515245) + 12345) >>> 0; return (sem >>> 8) / 16777216; }, estL = len / N, cl = Q.filter((_, i) => i % 2 === 0), lejos = (x, y, lim) => { for (const q of cl) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < lim * lim) return false; return true; };
    for (let k = 0; k < N; k++) { const defs = decor(k, N, pt(k / N), pt((k + 1) / N)); if (!defs) continue;
      for (const d of defs) for (const lado of [-1, 1]) { const nn = Math.max(1, Math.round(estL / d.cada)); for (let i = 0; i < nn; i++) { const u = (k + (i + al()) / nn) / N, o = lado * (W + HB + (d.dmin ?? 80) + al() * ((d.dmax ?? 400) - (d.dmin ?? 80))), p = pt(u, o);
        if (!lejos(p[0], p[1], W + HB + 10)) continue;                            // no dentro de la hierba de otro tramo
        const esc = (d.esc?.[0] ?? 1) + al() * ((d.esc?.[1] ?? 1) - (d.esc?.[0] ?? 1)); decorList.push([d.tipo, p[0], p[1], Math.round((al() * 6.28) * 100) / 100, Math.round(esc * 100) / 100, Math.floor(al() * 7)]); } } } }
  const uf = AB ? 1 - us : 1, NP = AB ? Math.max(3, Math.round((uf - us) * len / 1800) + 1) : Math.max(8, Math.round(len / 1800)), puntosCp = [];
  for (let i = 0; i < NP; i++) { const p = pt(AB ? us + (uf - us) * i / (NP - 1) : i / NP); puntosCp.push({ x: p[0], y: p[1], r: 420 }); }   // abierto: el 0 es la salida y el último la meta
  const NR = Math.max(40, Math.round(len / 230)), ruta = []; for (let i = 0; i < NR; i++) ruta.push(pt(AB ? i / (NR - 1) : i / NR));
  const parrilla = []; for (let q = 0; q < 3; q++) for (const lado of [-1, 1]) { const u = us - (175 + q * 210) / len, p = pt(u, lado * 85), g = pt(u + 0.0004, lado * 85); parrilla.push({ x: p[0], y: p[1], yaw: Math.round(Math.atan2(-(g[0] - p[0]), g[1] - p[1]) * 1000) / 1000 }); }
  const NG = Math.max(8, Math.round(len / 2700)), cajas = []; for (let i = 0; i < NG; i++) for (const o of [-130, 0, 130]) { const p = pt(AB ? us + (uf - us) * (i + 0.5) / NG : (i + 0.5) / NG + 0.03, o); cajas.push({ x: p[0], y: p[1] }); }
  const mapa = { formato: 2, nombre: id, titulo, mundo: { fisica: "coche", combate: false, camara: "coche" },
    exterior: { cielo: T.cielo, niebla: { color: T.niebla, cerca: 1500, lejos: 6500 }, suelo: "cesped" }, salas, inicio: { x: parrilla[3].x, y: parrilla[3].y, yaw: parrilla[3].yaw },
    carrera: { ...(ambiente ? { ambiente } : {}), ...(decorList.length ? { decor: decorList } : {}), vueltas: AB ? 1 : vueltas, ...(AB ? { abierto: true } : {}), puntos: puntosCp, ruta, parrilla, cajas, jugador: 3, rivales: 5, modelos: ["race", "race-future", "hatchback-sports", "sedan-sports", "taxi", "police"] } };
  if (atribucion) mapa.atribucion = atribucion;
  return { mapa, info: { longitud: Math.round(len), metros: null, tramos: N, salas: salas.length, radioMin: Math.round(rminFinal), hierba: HB, distMin: Math.round(dmin), aviso } };
}
