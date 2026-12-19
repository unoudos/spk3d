// Cuerpos rígidos (cajas y bolas que caen, ruedan y se empujan) con cannon-es. Sin DOM ni Three.js.
// Trabaja en los ejes de Three (y arriba) y a escala 40 unidades del mapa = 1 m. Cada cuerpo mueve una "cosa" del juego.
// Chocan con lo mismo que el mapa: suelos de cada sala (con rampas, escalones y ascensores), techos, terreno, paredes (con ventanas y puertas) y muebles.
// Límite: el terreno se trata como triángulos y puede diferir unos pocos píxeles del que se ve.
import * as C from "../vendor/cannon-es.js";
const E = 40, RJ = 22;                       // escala y radio del jugador (unidades del mapa)
const GRUESO = 48;                           // grosor de suelos y techos

const giro = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
// quita puntos repetidos o en línea recta (cannon saca mal la cara si los tres primeros están alineados)
function limpia(P) {
  const R = P.slice();
  for (let i = 0; R.length > 2 && i < R.length; ) {
    const a = R[(i + R.length - 1) % R.length], b = R[i], c = R[(i + 1) % R.length], largo = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5 || (largo > 0.5 && Math.abs(giro(a, b, c)) / largo < 0.2)) { R.splice(i, 1); i = Math.max(0, i - 1); } else i++;
  }
  return R.length > 2 ? R : [];
}
// polígono antihorario → trozos convexos (entero si ya lo es; si no, triángulos por orejas)
function convexos(Q) {
  const P = limpia(Q); if (!P.length) return [];
  if (P.every((_, i) => giro(P[i], P[(i + 1) % P.length], P[(i + 2) % P.length]) >= -1e-6)) return [P];
  const R = P.slice(), out = [];
  while (R.length > 3) {
    let quitado = false;
    for (let i = 0; i < R.length && !quitado; i++) {
      const a = R[(i + R.length - 1) % R.length], b = R[i], c = R[(i + 1) % R.length], g = giro(a, b, c);
      if (Math.abs(g) < 1e-6) { R.splice(i, 1); quitado = true; }
      else if (g > 0 && !R.some((p) => p !== a && p !== b && p !== c && giro(a, b, p) >= 0 && giro(b, c, p) >= 0 && giro(c, a, p) >= 0)) { out.push([a, b, c]); R.splice(i, 1); quitado = true; }
    }
    if (!quitado) break;                      // polígono que se cruza: se deja lo que haya salido
  }
  if (R.length === 3 && giro(...R) > 1e-6) out.push(R);
  return out;
}
// parte del polígono donde f(p) <= 0
function recorta(P, f) {
  const out = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if (fa * fb < 0) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}
// prisma vertical sobre el polígono P, desde la altura z0 hasta arriba(p) (unidades del mapa)
function prisma(P, z0, arriba) {
  const n = P.length, tops = P.map(arriba), cx = P.reduce((t, p) => t + p[0], 0) / n, cy = P.reduce((t, p) => t + p[1], 0) / n, cz = (z0 + tops.reduce((t, z) => t + z, 0) / n) / 2;
  const v = (p, z) => new C.Vec3((p[0] - cx) / E, (z - cz) / E, -(p[1] - cy) / E);
  const vertices = [...P.map((p) => v(p, z0)), ...P.map((p, i) => v(p, tops[i]))];
  const faces = [P.map((_, i) => n - 1 - i), P.map((_, i) => n + i), ...P.map((_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])];
  return new C.Body({ mass: 0, shape: new C.ConvexPolyhedron({ vertices, faces }), position: new C.Vec3(cx / E, cz / E, -cy / E) });
}

export class Rigidos {
  constructor(altura, mundo) {
    this.mundo = mundo; this.altura = altura; this.muros = []; this.marca = null;
    const w = (this.w = new C.World({ gravity: new C.Vec3(0, -20, 0), allowSleep: true }));
    w.solver.iterations = 20; w.defaultContactMaterial.friction = 0.5; w.defaultContactMaterial.restitution = 0.15;
    w.broadphase = new C.SAPBroadphase(w);
    this.ascensores = []; this.pendientes = [];
    this.suelos();
    this.jug = new C.Body({ type: C.Body.KINEMATIC, shape: new C.Sphere(RJ / E), position: new C.Vec3(0, -1000, 0) });
    this.jug.allowSleep = false; w.addBody(this.jug); this.puesto = false; this.cuerpos = new Map(); this.resto = 0;
  }
  // lo que no cambia nunca (o solo sube y baja, como un ascensor)
  suelos() {
    const M = this.mundo, S = M?.salas || [], T = M?.terreno;
    for (const s of S) {
      const r = s.rampa, t = r && ((p) => ((p[0] - r.ax) * r.dx + (p[1] - r.ay) * r.dy) / r.l2);
      for (const P of convexos(s.poli)) {
        // una rampa se parte en sus tres planos: antes, la cuesta y después
        const trozos = r ? [recorta(P, t), recorta(recorta(P, (p) => -t(p)), (p) => t(p) - 1), recorta(P, (p) => 1 - t(p))] : [P];
        for (const Q of trozos) {
          const L = limpia(Q); if (!L.length) continue;
          const xs = L.map((p) => p[0]), ys = L.map((p) => p[1]), z0 = s.asc ? s.asc.bajo : s.suelo;
          const pon = () => {
            const b = prisma(L, z0 - GRUESO, (p) => (s.asc ? z0 : M.sueloS(s, p[0], p[1]))); this.w.addBody(b);
            if (s.asc) { b.type = C.Body.KINEMATIC; this.ascensores.push({ sala: s, b, y: b.position.y, z: z0 }); b.position.y += (s.suelo - z0) / E; }
          };
          this.pendientes.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), pon });
        }
      }
    }
    if (T) {
      const W = T.n + 1, datos = Array.from({ length: W }, (_, i) => Array.from({ length: W }, (_, j) => T.alturas[j * W + i] / E));
      const b = new C.Body({ mass: 0, shape: new C.Heightfield(datos, { elementSize: T.celda / E }), position: new C.Vec3(T.x0 / E, 0, -T.y0 / E) });
      b.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.w.addBody(b);
    }
    if (!S.length && !T) {                    // sin mapa: un plano
      const b = new C.Body({ mass: 0, shape: new C.Plane(), position: new C.Vec3(0, this.altura / E, 0) });
      b.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.w.addBody(b);
    }
  }
  // los suelos se crean solo donde hay algo que pueda pisarlos: un circuito tiene cientos de tramos
  cerca(x, y, r) {
    for (let i = this.pendientes.length - 1; i >= 0; i--) {
      const p = this.pendientes[i];
      if (x > p.x0 - r && x < p.x1 + r && y > p.y0 - r && y < p.y1 + r) { this.pendientes.splice(i, 1); p.pon(); }
    }
  }
  // cajas fijas que forman las paredes: { x, y, giro, largo, grueso, z0, z1 } en unidades del mapa
  tabiques() {
    const M = this.mundo, out = [], S = M?.salas || [];
    const pon = (ax, ay, dx, dy, t0, t1, z0, z1, grueso, fuera) => {
      const L = Math.hypot(dx, dy), largo = (t1 - t0) * L; if (largo < 1 || z1 - z0 < 1) return;
      const m = (t0 + t1) / 2, k = fuera ? grueso / 2 / L : 0;          // fuera: la cara interior queda justo en la pared
      out.push({ x: ax + dx * m + dy * k, y: ay + dy * m - dx * k, giro: Math.atan2(dy, dx), largo, grueso, z0, z1 });
    };
    for (const a of M?.aristas || []) {
      const A = S[a.sala], dx = a.bx - a.ax, dy = a.by - a.ay, L = Math.hypot(dx, dy); if (L < 1) continue;
      if (a.vec < 0) {
        if (a.libre) continue;
        const arriba = M.tope(A), abajo = A.suelo - GRUESO, huecos = [];
        for (const h of A.huecos) {                                     // ventanas de este tramo
          const t = (x, y) => ((x - a.ax) * dx + (y - a.ay) * dy) / (L * L), lejos = Math.abs((h.ax - a.ax) * dy - (h.ay - a.ay) * dx) / L;
          const t0 = Math.max(0, Math.min(t(h.ax, h.ay), t(h.bx, h.by))), t1 = Math.min(1, Math.max(t(h.ax, h.ay), t(h.bx, h.by)));
          if (lejos < 3 && t1 > t0) huecos.push({ t0, t1, z0: h.z0, z1: h.z1 });
        }
        let cur = 0;
        for (const h of huecos.sort((p, q) => p.t0 - q.t0)) {
          pon(a.ax, a.ay, dx, dy, cur, h.t0, abajo, arriba, 32, true);
          pon(a.ax, a.ay, dx, dy, h.t0, h.t1, abajo, h.z0, 32, true); pon(a.ax, a.ay, dx, dy, h.t0, h.t1, h.z1, arriba, 32, true);
          cur = h.t1;
        }
        pon(a.ax, a.ay, dx, dy, cur, 1, abajo, arriba, 32, true);
      } else if (a.sala < a.vec) {                                      // paso entre salas: el escalón lo hacen los suelos; aquí el dintel (o la puerta)
        const B = S[a.vec], hi = Math.min(M.techoSala(A), M.techoSala(B)), max = Math.max(M.tope(A), M.tope(B), A.techo, B.techo);
        pon(a.ax, a.ay, dx, dy, 0, 1, hi, max, 8, false);
      }
    }
    for (const q of M?.muebles || []) out.push({ x: q.x, y: q.y, giro: 0, largo: q.tam[0], grueso: q.tam[1], z0: 0, z1: q.tam[2] });
    return out;
  }
  // (re)levanta las paredes al empezar y cuando se mueve una puerta
  levanta() {
    const marca = (this.mundo?.puertas || []).map((p) => Math.round(p.techoActual / 8)).join();
    if (marca === this.marca) return; this.marca = marca;
    for (const b of this.muros) this.w.removeBody(b);
    this.muros = this.tabiques().map((t) => {
      const b = new C.Body({ mass: 0, shape: new C.Box(new C.Vec3(t.largo / E / 2, (t.z1 - t.z0) / E / 2, t.grueso / E / 2)), position: new C.Vec3(t.x / E, (t.z0 + t.z1) / E / 2, -t.y / E) });
      b.quaternion.setFromEuler(0, t.giro, 0); this.w.addBody(b); return b;
    });
    for (const s of this.mundo.salas || []) if (!s.abierta) for (const P of convexos(s.poli)) {   // techos (por arriba se pueden pisar)
      const b = prisma(P, s.techoActual, () => Math.max(s.techo, s.techoActual) + 8); this.w.addBody(b); this.muros.push(b);
    }
    for (const o of this.cuerpos.values()) o.wakeUp();
  }
  // c = cosa del juego { x, y, z (centro), lado | radio }
  crea(c) {
    this.cerca(c.x, c.y, 200);
    const forma = c.radio ? new C.Sphere(c.radio / E) : new C.Box(new C.Vec3(c.lado / E / 2, c.lado / E / 2, c.lado / E / 2));
    const b = new C.Body({ mass: c.radio ? 2 : 1, shape: forma, position: new C.Vec3(c.x / E, c.z / E, -c.y / E), sleepSpeedLimit: 0.2, sleepTimeLimit: 0.5 });
    b.collisionFilterGroup = 2; this.w.addBody(b); this.cuerpos.set(c, b); b.inicio = b.position.clone(); this.copia(c, b);
    if (!this.cuesta(c)) b.sleep();           // en plano empieza quieto; en una cuesta, rueda o resbala
  }
  cuesta(c) {
    const r = c.radio || c.lado / 2, z = [[-r, 0], [r, 0], [0, -r], [0, r]].map(([x, y]) => this.mundo?.suelo?.(c.x + x, c.y + y, c.z)).filter((v) => v != null);
    return z.length > 1 && Math.max(...z) - Math.min(...z) > 1 && Math.max(...z) - Math.min(...z) < 2 * r;
  }
  copia(c, b) { c.x = b.position.x * E; c.y = -b.position.z * E; c.z = b.position.y * E; const q = b.quaternion; c.q = [q.x, q.y, q.z, q.w]; }
  empuja(c, vx, vy, vz) { const b = this.cuerpos.get(c); if (!b) return; for (const o of this.cuerpos.values()) o.wakeUp(); b.velocity.set(vx / E, vz / E, -vy / E); }  // despiertos todos: contra un cuerpo dormido rebotaría como en una pared
  // ───── disparos (coordenadas y unidades del mapa) ─────
  // primer cuerpo que corta el rayo o (origen) → d (dirección normalizada) antes de `max`: { s: distancia, cosa, punto }
  tirar(o, d, max) {
    if (!this.cuerpos.size || !(max > 0)) return null;
    const v = (x, y, z) => new C.Vec3(x / E, z / E, -y / E), r = new C.RaycastResult();
    this.w.raycastClosest(v(o.x, o.y, o.z), v(o.x + d.dx * max, o.y + d.dy * max, o.z + d.dz * max), { collisionFilterMask: 2, skipBackfaces: true }, r);
    if (!r.hasHit) return null;
    for (const [cosa, b] of this.cuerpos) if (b === r.body) return { s: r.distance * E, cosa, punto: r.hitPointWorld.clone() };
    return null;
  }
  despierta() { for (const b of this.cuerpos.values()) b.wakeUp(); }
  // impacto de bala en el punto que dio tirar(): empuja ahí (si no da en el centro, además gira)
  golpea(h, d, dmg) {
    const b = this.cuerpos.get(h.cosa); if (!b) return; this.despierta();
    const k = Math.min(15, dmg * 0.35);
    b.applyImpulse(new C.Vec3(d.dx * k, d.dz * k, -d.dy * k), h.punto.vsub(b.position));
  }
  explosion(x, y, z, radio, dmg) {
    const R = radio * 1.5;
    for (const [c, b] of this.cuerpos) {
      const dx = c.x - x, dy = c.y - y, dz = c.z - z, l = Math.hypot(dx, dy, dz); if (l >= R) continue;
      const k = (dmg * 0.14 * (1 - l / R)) / (l || 1); this.despierta();
      b.applyImpulse(new C.Vec3(dx * k, (dz + l * 0.6) * k, -dy * k));
    }
  }
  blancos() { return [...this.cuerpos.keys()].map((c) => ({ x: c.x, y: c.y, z: c.z - 30, muerto: 0 })); }   // para la mira en tercera persona
  // vivas: las cosas que siguen en el juego; j: el jugador
  paso(dt, vivas, j) {
    this.levanta();
    for (const [c, b] of this.cuerpos) if (!vivas.includes(c)) { this.w.removeBody(b); this.cuerpos.delete(c); }
    for (const a of this.ascensores) if (a.sala.suelo !== a.z) { a.z = a.sala.suelo; a.b.position.y = a.y + (a.z - a.sala.asc.bajo) / E; a.b.aabbNeedsUpdate = true; this.despierta(); }
    const p = this.jug.position, x = j.x / E, y = (j.z + RJ) / E, z = -j.y / E, d = Math.max(dt, 1e-3);
    if (this.puesto) this.jug.velocity.set((x - p.x) / d, (y - p.y) / d, (z - p.z) / d);
    if (!this.puesto || Math.hypot(x - p.x, z - p.z) > 3) { p.set(x, y, z); this.jug.velocity.setZero(); this.puesto = true; }   // teletransporte: no empuja
    for (const b of this.cuerpos.values()) if (b.sleepState === C.Body.SLEEPING && b.position.distanceTo(p) < (RJ + 40) / E) b.wakeUp();
    for (const b of this.cuerpos.values()) if (b.sleepState !== C.Body.SLEEPING) this.cerca(b.position.x * E, -b.position.z * E, 200);
    this.resto = Math.min(this.resto + dt, 0.1); while (this.resto >= 1 / 60 - 1e-6) { this.w.step(1 / 60); this.resto -= 1 / 60; }
    this.jug.position.set(x, y, z);
    const fondo = (this.mundo?.cfg?.abismo ?? -2500) / E;
    for (const [c, b] of this.cuerpos) { if (b.position.y < fondo) { b.position.copy(b.inicio); b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1); b.sleep(); } this.copia(c, b); }   // lo que se cae del mapa vuelve a su sitio
  }
}
