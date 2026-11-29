// Lógica de carrera (sin render ni navegador): cuenta atrás, puntos de control, vueltas, posiciones, rivales con IA,
// cajas de objetos (turbo, plátano, misil teledirigido), choques entre coches y detección de sentido contrario.
// Mapa: carrera: { vueltas, puntos:[{x,y,r}] (el 0 es la meta), ruta:[[x,y]…] (línea ideal, en bucle), parrilla:[{x,y,yaw}], jugador, rivales, modelos:[…], cajas:[{x,y}] }
import { nuevoJugador, pasoCoche } from "./fisica.js";

const envuelve = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const OBJETOS = { turbo: { n: "TURBO", e: "⚡" }, banana: { n: "PLÁTANO", e: "🍌" }, aceite: { n: "ACEITE", e: "🛢️" }, misil: { n: "MISIL", e: "🚀" } };
export class Carrera {
  constructor(mundo, j, def, ev = () => {}, azar = Math.random, online = null) {
    this.m = mundo; this.d = def; this.ev = ev; this.az = azar; this.estado = "cuenta"; this.cuenta = 3.99; this.t = 0; this.ultimo = 4;
    this.online = online; this.emite = () => {}; this.nObj = 0; this.cajas = (def.cajas || []).map((c) => ({ x: c.x, y: c.y, vivo: true, t: 0 })); this.obj = []; this.misiles = [];
    const P = def.parrilla, ij = Math.min(def.jugador ?? 0, P.length - 1), nr = Math.min(def.rivales ?? P.length - 1, P.length - 1), mod = def.modelos || ["race"];
    const crea = (jj, nombre, ia, fac, modelo) => ({ j: jj, nombre, ia, fac, modelo, sig: 0, vueltas: -1, wp: 0, ultCp: 0, tVuelta: 0, mejor: Infinity, parado: 0, termino: null, carril: 0, fase: 0, prog: 0, item: null, tItem: 0, turbo: 0, giro: 0, inmune: 0, contra: 0 });
    this.coches = [crea(j, "Tú", false, 1, mod[0])];
    const libres = P.map((_, i) => i).filter((i) => i !== ij);
    if (online) {                                                      // en red: sin rivales de IA; cada jugador ocupa su hueco de la parrilla según el orden de la sala
      const ord = online.orden, miHueco = ord.indexOf(online.yo), huecos = ord.map((_, i) => P[Math.min(i, P.length - 1)]);
      this.coches[0].id = online.yo; this.coches[0].nombre = online.nombres[online.yo] || "Tú"; this.coches[0].modelo = online.coches?.[online.yo] || mod[miHueco % mod.length];
      ord.forEach((id, i) => { if (id === online.yo) return; const s = huecos[i], r = nuevoJugador(s.x, s.y, 0, s.yaw), c = crea(r, online.nombres[id] || "Jugador", false, 1, online.coches?.[id] || mod[i % mod.length]); c.remoto = true; c.id = id; c.dest = null; this.coches.push(c); });
      const s0 = huecos[miHueco]; Object.assign(j, { x: s0.x, y: s0.y, yaw: s0.yaw, vx: 0, vy: 0, vz: 0, z: mundo.suelo(s0.x, s0.y) ?? 0, suelo: true });
      this.coches.forEach((c) => { if (c.remoto) { const i = ord.indexOf(c.id), s = huecos[i]; Object.assign(c.j, { x: s.x, y: s.y, yaw: s.yaw, z: mundo.suelo(s.x, s.y) ?? 0, suelo: true }); } });
      for (let k = 0; k < (online.ias || 0); k++) {                    // rivales de IA para completar la parrilla: los lleva el anfitrión y los demás los ven como remotos
        const idx = ord.length + k, sl = P[Math.min(idx, P.length - 1)], r = nuevoJugador(sl.x, sl.y, 0, sl.yaw), c = crea(r, "Rival " + (k + 1), !!online.soyHost, [0.84, 0.66, 0.78, 0.72, 0.88, 0.69][k % 6], mod[idx % mod.length]);
        r.z = mundo.suelo(sl.x, sl.y) ?? 0; r.suelo = true; c.id = "ia" + (k + 1); c.carril = [-110, 90, 0, -50, 130, 40][k % 6]; c.fase = k * 1.7; if (!online.soyHost) { c.remoto = true; c.dest = null; } this.coches.push(c);
      }
      this.coches.forEach((c) => (c.wp = this.cercano(c.j.x, c.j.y))); return;
    }
    // Parrilla: la 1.ª carrera, al azar; las siguientes, por orden de llegada de la anterior (el 1.º sale en el primer hueco)
    const nombres = ["Tú", ...Array.from({ length: nr }, (_, k) => "Rival " + (k + 1))], previo = Carrera.ultima ? Carrera.ultima.clasificacion().map((q) => q.nombre) : null;
    const orden = previo && previo.length === nombres.length && nombres.every((n) => previo.includes(n)) ? previo : nombres.map((n) => [this.az(), n]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const hueco = (n) => P[Math.min(orden.indexOf(n), P.length - 1)];
    for (let k = 0; k < nr; k++) {
      const s = hueco("Rival " + (k + 1)), r = nuevoJugador(s.x, s.y, 0, s.yaw), c = crea(r, "Rival " + (k + 1), true, [0.84, 0.66, 0.78, 0.72, 0.88, 0.69][k % 6], mod[(k + 1) % mod.length]); c.carril = [-110, 90, 0, -50, 130, 40][k % 6]; c.fase = k * 1.7; this.coches.push(c);
    }
    this.coches.forEach((c, i) => { const s = hueco(c.nombre); Object.assign(c.j, { x: s.x, y: s.y, yaw: s.yaw, vx: 0, vy: 0, vz: 0, z: mundo.suelo(s.x, s.y) ?? 0, suelo: true }); c.wp = this.cercano(s.x, s.y); });
  }
  cercano(x, y) { const R = this.d.ruta; let b = 0, bd = 1e18; for (let i = 0; i < R.length; i++) { const d = (R[i][0] - x) ** 2 + (R[i][1] - y) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
  get jugador() { return this.coches[0]; }
  reaparece(c) {                                                      // recoloca el coche en el último punto de control, mirando hacia el siguiente tramo
    const R = this.d.ruta, p = this.d.puntos[c.ultCp], i = this.cercano(p.x, p.y), n = R[this.d.abierto ? Math.min(R.length - 1, i + 2) : (i + 2) % R.length], j = c.j;
    Object.assign(j, { x: R[i][0], y: R[i][1], vx: 0, vy: 0, yaw: Math.atan2(-(n[0] - R[i][0]), n[1] - R[i][1]), z: this.m.suelo(R[i][0], R[i][1]) ?? j.z, aire: false, vz: 0, vzs: 0, cab: 0, suelo: true }); c.wp = i; c.parado = 0; c.giro = 0; c.contra = 0;
  }
  ia(c, dt) {                                                         // sigue la línea ideal (con su carril): apunta 2 puntos más adelante, frena si la curva es cerrada
    const R = this.d.ruta, j = c.j, n = R.length;
    const ab = !!this.d.abierto, nx1 = (i) => (ab ? Math.min(n - 1, i) : i % n);
    const pasado = (i) => { const a = R[i], b = R[nx1(i + 1)], d = Math.hypot(a[0] - j.x, a[1] - j.y); return d < 170 || (d < 900 && (j.x - a[0]) * (b[0] - a[0]) + (j.y - a[1]) * (b[1] - a[1]) > 0); };   // llegó al punto, o ya lo ha pasado de largo (con su carril lateral nunca pasaba a menos de 170 y daba vueltas en círculo)
    for (let g = 0; g < 8 && pasado(c.wp) && !(ab && c.wp >= n - 1); g++) c.wp = nx1(c.wp + 1);
    if (ab && c.termino) return { f: (j.vf || 0) > 30 ? -0.35 : 0, s: 0, velMul: 1 };   // meta alcanzada: la IA frena y se queda parada
    const a0 = R[nx1(c.wp + 1)], b0 = R[nx1(c.wp + 2)], tl = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1, off = c.carril + Math.sin(this.t * 0.35 + c.fase) * 40, nx = -(b0[1] - a0[1]) / tl * off, ny = (b0[0] - a0[0]) / tl * off;
    const a = [a0[0] + nx, a0[1] + ny], b = [b0[0] + nx, b0[1] + ny], dx = a[0] - j.x, dy = a[1] - j.y;
    const err = envuelve(Math.atan2(-dx, dy) - j.yaw), fut = Math.abs(envuelve(Math.atan2(-(b[0] - a[0]), b[1] - a[1]) - Math.atan2(-dx, dy)));
    return { f: Math.abs(err) > 0.6 || fut > 0.35 && (j.vf || 0) > 650 ? 0.2 : 1, s: Math.max(-1, Math.min(1, -err * 2.4 + Math.sin(this.t * 1.3 + c.fase) * 0.05)), velMul: c.fac * this.elastico(c) };
  }
  elastico(c) {                                                       // se acercan si van muy por detrás y aflojan si van muy por delante: siempre se puede alcanzar y adelantar
    const p = this.coches[0]; if (c.termino || p.termino || this.estado !== "carrera") return 1;
    return Math.max(0.85, Math.min(1.2, 1 - 0.05 * (c.prog - p.prog)));
  }
  // ─ objetos
  coge(c) {
    const p = this.posicion(c), n = this.coches.length, wm = p === 1 ? 0.05 : 0.15 + 0.3 * (p - 1) / Math.max(1, n - 1), r = this.az();
    c.item = r < wm ? "misil" : r < wm + (1 - wm) * 0.4 ? "turbo" : r < wm + (1 - wm) * 0.75 ? "banana" : "aceite"; c.tItem = 1.2 + this.az() * 2.5;
    if (c === this.coches[0]) this.ev("sonido", "recoger");
  }
  idDe(c) { return c.id ?? 0; }
  objetivoMisil(c) { let b = null, bd = 1e9; for (const o of this.coches) { const d = o.prog - c.prog; if (o !== c && !o.fuera && d > 0 && d < bd && !o.termino) { bd = d; b = o; } } return b; }
  usa(c) {
    const it = c.item, j = c.j, fx = -Math.sin(j.yaw), fy = Math.cos(j.yaw); if (!it) return; c.item = null;
    if (it === "turbo") { c.turbo = 2.2; if (c === this.coches[0]) this.ev("sonido", "pad"); }
    else if (it === "banana" || it === "aceite") { const b = { id: this.idDe(c) + "-" + this.nObj++, x: j.x - fx * (it === "aceite" ? 110 : 70), y: j.y - fy * (it === "aceite" ? 110 : 70), dueno: c, edad: 0, vivo: true, tipo: it }; this.obj.push(b); this.emite({ k: "banana", id: b.id, x: b.x, y: b.y, por: c.id, tipo: it }); }
    else { const q = { id: this.idDe(c) + "-" + this.nObj++, x: j.x + fx * 70, y: j.y + fy * 70, vx: fx * 1700, vy: fy * 1700, de: c, obj: this.objetivoMisil(c), t: 0 }; this.misiles.push(q); this.emite({ k: "misil", id: q.id, x: q.x, y: q.y, vx: q.vx, vy: q.vy, obj: q.obj ? q.obj.id : null, por: c.id }); this.ev("sonido", "cohete"); }
  }
  /** Al pisar el aceite: empujón lateral (según la velocidad) y un giro de morro, para que el patinazo se note aunque vayas recto. */
  patina(c) { const j = c.j, sp = Math.hypot(j.vx, j.vy); if (sp < 80) return; const lado = this.az() > 0.5 ? 1 : -1, k = 0.3 * sp * lado; j.vx += Math.cos(j.yaw) * k; j.vy += Math.sin(j.yaw) * k; j.yaw += 0.35 * lado; if (c === this.coches[0]) this.ev("sonido", "golpe"); }
  golpea(c) { if (c.giro > 0 || c.inmune > 0 || c.termino) return; c.giro = 1.3; c.inmune = 3.5; c.j.vx *= 0.3; c.j.vy *= 0.3; if (c === this.coches[0]) { this.ev("sonido", "golpe"); this.ev("aviso", "¡Te han dado!"); } }
  objetos(dt) {
    for (const k of this.cajas) { if (!k.vivo) { k.t -= dt; if (k.t <= 0) k.vivo = true; continue; } for (const c of this.coches) if (!c.remoto && !c.fuera && !c.item && Math.hypot(c.j.x - k.x, c.j.y - k.y) < 60) { k.vivo = false; k.t = 6; this.coge(c); this.emite({ k: "caja", i: this.cajas.indexOf(k) }); break; } }
    for (const b of this.obj) { if (!b.vivo) continue; b.edad += dt;
      if (b.tipo === "aceite") { if (b.edad > 25) b.vivo = false; for (const c of this.coches) if (!c.fuera && !c.termino && Math.hypot(c.j.x - b.x, c.j.y - b.y) < 105) { if (!(c.aceite > 0) && !c.remoto) this.patina(c); c.aceite = 1.2; } continue; }   // la mancha no se gasta: dura 25 s y quien la pisa patina
      for (const c of this.coches) if (!c.remoto && !c.fuera && (c !== b.dueno || b.edad > 1) && Math.hypot(c.j.x - b.x, c.j.y - b.y) < 42) { b.vivo = false; this.golpea(c); this.emite({ k: "bhit", id: b.id }); break; } }
    this.obj = this.obj.filter((b) => b.vivo);
    for (const q of this.misiles) {
      q.t += dt; const o = q.obj; if (o && !o.termino) { const dx = o.j.x - q.x, dy = o.j.y - q.y, d = Math.hypot(dx, dy) || 1, vl = Math.hypot(q.vx, q.vy), a = Math.atan2(q.vy, q.vx), da = envuelve(Math.atan2(dy, dx) - a), na = a + Math.max(-5 * dt, Math.min(5 * dt, da)); q.vx = Math.cos(na) * vl; q.vy = Math.sin(na) * vl; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      for (const c of this.coches) if (c !== q.de && !c.fuera && Math.hypot(c.j.x - q.x, c.j.y - q.y) < 50) { q.t = 99; if (!c.remoto) { this.golpea(c); this.emite({ k: "mhit", id: q.id }); } this.ev("sonido", "explosion"); break; }
    }
    this.misiles = this.misiles.filter((q) => q.t < 6);
  }
  actualiza(dt, inpJ) {
    if (this.estado === "cuenta") {
      this.cuenta -= dt; const k = Math.ceil(this.cuenta); if (k < this.ultimo && k >= 1) { this.ultimo = k; this.ev("anuncio", String(k)); }
      if (this.cuenta <= 0) { this.estado = "carrera"; this.ev("anuncio", "¡YA!"); }
      for (const c of this.coches) if (!c.remoto) pasoCoche(c.j, this.m, { f: 0, s: 0 }, dt); else this.sigueRemoto(c, dt);
      return;
    }
    this.t += dt; const P = this.d.puntos, N = P.length, R = this.d.ruta;
    for (const c of this.coches) {
      if (c.fuera) continue; if (c.remoto) { this.sigueRemoto(c, dt); continue; }
      const j = c.j, manual = !c.ia && !c.termino; let inp = manual ? { ...inpJ } : this.ia(c, dt);
      c.turbo = Math.max(0, c.turbo - dt); c.inmune = Math.max(0, c.inmune - dt);
      if (manual && inpJ.item && c.item) this.usa(c);
      else if (c.ia && c.item && !c.termino && (c.tItem -= dt) <= 0) { if (c.item !== "misil" || this.objetivoMisil(c)) this.usa(c); else c.tItem = 0.8; }
      if (c.giro > 0) { c.giro -= dt; inp = { f: 0, s: 0 }; j.yaw += 11 * dt; const k = Math.pow(0.12, dt); j.vx *= k; j.vy *= k; }
      inp.turbo = c.turbo > 0; if (c.aceite > 0) { c.aceite -= dt; inp.aceite = true; if (c === this.coches[0] && c.aceite > 0.3 && !c.avisoAceite) { c.avisoAceite = 2; this.ev("aviso", "¡Aceite!"); } } if (c.avisoAceite) c.avisoAceite = Math.max(0, c.avisoAceite - dt);
      pasoCoche(j, this.m, inp, dt, c === this.coches[0] ? (k, v) => { if (k === "choque") this.ev("choque", v); } : undefined);
      const sp = Math.hypot(j.vx, j.vy); c.parado = sp < 40 && (c.ia || c.termino) && !(this.d.abierto && c.termino) ? c.parado + dt : 0; if (c.parado > 1.6) this.reaparece(c);
      if (c === this.coches[0] && !c.termino) {                         // sentido contrario: la velocidad va contra la dirección de la pista
        const i = this.cercano(j.x, j.y), a = R[this.d.abierto ? Math.max(0, i - 2) : (i + R.length - 2) % R.length], b = R[this.d.abierto ? Math.min(R.length - 1, i + 2) : (i + 2) % R.length], d = (b[0] - a[0]) * j.vx + (b[1] - a[1]) * j.vy;
        c.contra = d < -Math.hypot(b[0] - a[0], b[1] - a[1]) * 100 ? c.contra + dt : 0;
      }
      const p = P[c.sig];
      if (this.d.abierto && c.termino) { /* ya llegó a la meta */ }
      else if (Math.hypot(j.x - p.x, j.y - p.y) < p.r) {
        if (this.d.abierto && c.sig === N - 1) { c.vueltas = this.d.vueltas; const tv = this.t - c.tVuelta; c.mejor = Math.min(c.mejor, tv); c.termino = this.t; c.ia = true; if (c === this.coches[0]) { this.estado = "fin"; Carrera.ultima = this; this.ev("aviso", `¡Meta! ${this.formato(tv)}`); } c.ultCp = c.sig; c.sig = 0; c.prog = 1e6 - c.termino; continue; }
        if (c.sig === 0) { c.vueltas++; if (c.vueltas >= 1) { const tv = this.t - c.tVuelta; if (tv < c.mejor) c.mejor = tv; if (c === this.coches[0]) this.ev("aviso", `Vuelta ${Math.min(c.vueltas + 1, this.d.vueltas)}/${this.d.vueltas} · ${this.formato(tv)}`); } c.tVuelta = this.t; if (c.vueltas >= this.d.vueltas && !c.termino) { c.termino = this.t; c.ia = true; if (c === this.coches[0]) { this.estado = "fin"; Carrera.ultima = this; } } }
        c.ultCp = c.sig; c.sig = (c.sig + 1) % N;
      }
      const q = P[c.sig], a = P[(c.sig + N - 1) % N], seg = Math.hypot(q.x - a.x, q.y - a.y) || 1; c.prog = c.vueltas * N + c.sig + 1 - Math.min(1, Math.hypot(q.x - j.x, q.y - j.y) / seg); if (c.termino) c.prog = 1e6 - c.termino;
    }
    this.objetos(dt);
    for (let a = 0; a < this.coches.length; a++) for (let b = a + 1; b < this.coches.length; b++) { const A = this.coches[a], B = this.coches[b]; if (A.fuera || B.fuera || (A.remoto && B.remoto)) continue; if (A.remoto || B.remoto) this.choca((A.remoto ? B : A).j, (A.remoto ? A : B).j, true); else this.choca(A.j, B.j); }
  }
  choca(A, B, fijoB = false) {                                                       // cada coche son 2 círculos (morro y cola): no se atraviesan y se empujan
    const R = 31, L = 26, ax = -Math.sin(A.yaw) * L, ay = Math.cos(A.yaw) * L, bx = -Math.sin(B.yaw) * L, by = Math.cos(B.yaw) * L;
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const dx = B.x + sb * bx - (A.x + sa * ax), dy = B.y + sb * by - (A.y + sa * ay), d = Math.hypot(dx, dy);
      if (d < 2 * R && d > 1e-3) {
        const nx = dx / d, ny = dy / d, s = (2 * R - d) / (fijoB ? 1 : 2); A.x -= nx * s; A.y -= ny * s; if (!fijoB) { B.x += nx * s; B.y += ny * s; }
        const vr = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (vr < 0) { A.vx += nx * vr * 0.55; A.vy += ny * vr * 0.55; if (!fijoB) { B.vx -= nx * vr * 0.55; B.vy -= ny * vr * 0.55; } }
      }
    }
  }
  // ─ red: estado propio que se envía, estado ajeno que se recibe y eventos de objetos
  paquete(c = this.coches[0]) { const j = c.j, r = (v) => Math.round(v * 10) / 10; return { x: r(j.x), y: r(j.y), yaw: Math.round(j.yaw * 1000) / 1000, vx: Math.round(j.vx), vy: Math.round(j.vy), prog: Math.round(c.prog * 1000) / 1000, fin: c.termino ? r(c.termino) : 0, tb: c.turbo > 0 ? 1 : 0, gi: c.giro > 0 ? 1 : 0, z: r(j.z), ab: j.aire ? 1 : 0, cb: Math.round((j.cab || 0) * 100) / 100 }; }
  hayIA() { return this.coches.some((c) => typeof c.id === "string" && !c.remoto); }
  paqueteIA() { return this.coches.filter((c) => typeof c.id === "string" && !c.remoto).map((c) => ({ id: c.id, ...this.paquete(c) })); }
  recibeIA(lista) { for (const q of lista || []) this.recibeEstado(q.id, q); }
  asumeIA() {                                                         // si el anfitrión se va, el nuevo anfitrión toma el mando de los rivales de IA donde estaban
    const N = this.d.puntos.length;
    for (const c of this.coches) if (typeof c.id === "string" && c.remoto && !c.fuera) {
      c.remoto = false; c.ia = true; const d = c.dest; if (d) { c.j.vx = d.vx; c.j.vy = d.vy; } c.dest = null; c.parado = 0;
      if (c.termino) { c.vueltas = this.d.vueltas; c.sig = 0; } else { const p = Math.floor(c.prog), v = Math.floor(p / N); c.vueltas = v; c.sig = p - v * N; }
      c.ultCp = (c.sig + N - 1) % N; c.tVuelta = this.t; c.wp = this.cercano(c.j.x, c.j.y);
    }
  }
  porId(id) { return this.coches.find((c) => c.id === id); }
  recibeEstado(id, m) { const c = this.porId(id); if (!c || c.fuera) return; c.dest = { x: m.x, y: m.y, yaw: m.yaw, vx: m.vx, vy: m.vy, z: m.z, ab: !!m.ab, cb: m.cb || 0 }; if (c.recibido === undefined) { Object.assign(c.j, { x: m.x, y: m.y, yaw: m.yaw }); c.recibido = true; } c.prog = m.prog; c.termino = m.fin || null; c.turboR = !!m.tb; c.giroR = !!m.gi; c.turbo = m.tb ? 1 : 0; c.giro = m.gi ? 1 : 0; }
  sigueRemoto(c, dt) { const d = c.dest, j = c.j; if (!d) return; d.x += d.vx * dt; d.y += d.vy * dt; const k = Math.min(1, 14 * dt); j.x += (d.x - j.x) * k; j.y += (d.y - j.y) * k; j.yaw += envuelve(d.yaw - j.yaw) * k; j.vx = d.vx; j.vy = d.vy; const gz = this.m.suelo(j.x, j.y, (d.z ?? j.z) + 60) ?? j.z; j.aire = !!d.ab; if (d.ab && d.z !== undefined) j.z += (d.z - j.z) * k; else j.z = gz; j.cab = (j.cab || 0) + ((d.cb || 0) - (j.cab || 0)) * k; j.vf = d.vx * -Math.sin(j.yaw) + d.vy * Math.cos(j.yaw); }
  quita(id) { const c = this.porId(id); if (c) c.fuera = true; }
  recibeEvento(id, e) {
    const c = this.porId(e.por ?? id); if (!c) return;
    if (e.k === "caja") { const k = this.cajas[e.i]; if (k) { k.vivo = false; k.t = 6; } }
    else if (e.k === "banana") this.obj.push({ id: e.id, x: e.x, y: e.y, dueno: c, edad: 0, vivo: true, tipo: e.tipo || "banana" });
    else if (e.k === "bhit") this.obj = this.obj.filter((b) => b.id !== e.id);
    else if (e.k === "misil") this.misiles.push({ id: e.id, x: e.x, y: e.y, vx: e.vx, vy: e.vy, de: c, obj: e.obj === null ? null : this.porId(e.obj) || null, t: 0 }), this.ev("sonido", "cohete");
    else if (e.k === "mhit") this.misiles = this.misiles.filter((q) => q.id !== e.id);
  }
  formato(t) { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(1).padStart(4, "0")}`; }
  posicion(c = this.coches[0]) { let p = 1; for (const o of this.coches) if (o !== c && !o.fuera && o.prog > c.prog) p++; return p; }
  clasificacion() { return this.coches.filter((c) => !c.fuera || c.termino).sort((a, b) => b.prog - a.prog).map((c, i) => ({ pos: i + 1, nombre: c.nombre, termino: c.termino, mejor: c.mejor, tuyo: c === this.coches[0] })); }
  info() {
    const c = this.coches[0], ab = !!this.d.abierto; let prg = 0, falta = 0;
    if (ab) { const R = this.d.ruta; if (!this.rutaLen) { this.rutaLen = R.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0), 0); } prg = c.termino ? 1 : Math.max(0, Math.min(1, this.cercano(c.j.x, c.j.y) / (R.length - 1))); falta = (1 - prg) * this.rutaLen / 31 / 1000; }   // km que faltan (1 km ≈ 31 000 u)
    return { abierto: ab, progreso: prg, faltaKm: falta, estado: this.estado, cuenta: Math.max(0, Math.ceil(this.cuenta)), vuelta: Math.max(1, Math.min(c.vueltas + 1, this.d.vueltas)), vueltas: this.d.vueltas, pos: this.posicion(c), total: this.coches.filter((c) => !c.fuera).length, t: this.t, mejor: c.mejor, kmh: Math.round(Math.abs(c.j.vf || 0) / 31 * 3.6), item: c.item, contra: c.contra > 0.8, turbo: c.turbo > 0, sup: c.j.sup };
  }
}
