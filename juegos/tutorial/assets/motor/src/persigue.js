// Un personaje que persigue al jugador (juegos de terror, guardias, perros…). Sin DOM ni Three.js.
// Busca camino por una rejilla del mapa, así rodea paredes y pasa por las puertas.
// By @uno_u_dos · https://github.com/unoudos
const P = 20, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function siguientePunto(m, a, b) {                              // primer tramo del camino de a hasta b, o null si no se puede
  const abiertas = [];                                                 // las puertas automáticas no le frenan: se abren a su paso
  for (const d of m.puertas) if (!d.puerta.manual) { abiertas.push([d, d.techoActual]); d.techoActual = d.techo; }
  try {
    const z = a.z, libre = (x0, y0, x1, y1) => !m.bloqueaPaso(x0, y0, x1, y1, z);
    const recto = (p, q) => { const L = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(L / 10); let x = p.x, y = p.y; for (let i = 1; i <= n; i++) { const nx = p.x + (q.x - p.x) * i / n, ny = p.y + (q.y - p.y) * i / n; if (!libre(x, y, nx, ny)) return false; x = nx; y = ny; } return true; };
    if (recto(a, b)) return b;
    const clave = (i, k) => i + "," + k, cola = [[0, 0]], de = new Map([[clave(0, 0), null]]);
    for (let h = 0; h < cola.length && h < 6000; h++) {
      const [i, k] = cola[h], x = a.x + i * P, y = a.y + k * P;
      if (Math.hypot(b.x - x, b.y - y) < P * 1.5) {                    // llegó: se vuelve atrás y se toma el punto más lejano visible en línea recta
        const camino = []; for (let q = [i, k]; q; q = de.get(clave(q[0], q[1]))) camino.push({ x: a.x + q[0] * P, y: a.y + q[1] * P });
        for (let n = 0; n < camino.length - 1; n++) if (recto(a, camino[n])) return camino[n];
        return camino[camino.length - 2] || b;
      }
      for (const [di, dk] of DIR) { const ni = i + di, nk = k + dk, c = clave(ni, nk); if (!de.has(c) && libre(x, y, x + di * P, y + dk * P)) { de.set(c, [i, k]); cola.push([ni, nk]); } }
    }
    return null;
  } finally { for (const [d, t] of abiertas) d.techoActual = t; }
}

export function persigue(juego, dt, j) {
  const p = juego.perse, n = p && juego.npcs.find((q) => q.id === p.id); if (!n) return;
  const m = juego.h.mundo; n.rapidez = 0;
  if (p.espera > 0) { p.espera -= dt; return; }
  if (Math.hypot(j.x - n.x, j.y - n.y) < p.radio) { p.espera = p.pausa; juego.dispara(p.alTocar ? [p.alTocar] : []); return; }
  p.t -= dt; if (p.t <= 0 || !p.meta || Math.hypot(p.meta.x - n.x, p.meta.y - n.y) < 6) { p.t = 0.25; p.meta = siguientePunto(m, n, j); }
  if (!p.meta) return;
  const dx = p.meta.x - n.x, dy = p.meta.y - n.y, L = Math.hypot(dx, dy); if (L < 1) return;
  const paso = Math.min(L, p.vel * dt); n.x += dx / L * paso; n.y += dy / L * paso; n.z = m.suelo(n.x, n.y, n.z + 1) ?? n.z; n.yaw = Math.atan2(-dx, dy); n.rapidez = p.vel;
  for (const d of m.puertas) if (!d.puerta.manual && d.estado === "cerrada" && n.x > d.minx - 60 && n.x < d.maxx + 60 && n.y > d.miny - 60 && n.y < d.maxy + 60) { m.abrir(d.id); juego.h.sonido("puerta"); }
}
