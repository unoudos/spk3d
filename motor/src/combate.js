// Combate: armas, proyectiles, objetos con reaparición y bots. Sin render ni navegador: avisa de lo que pasa con ev(tipo, datos).
// Habla con el mundo solo por sus preguntas (rayo, vista, suelo, bloqueaPaso), así que vale en salas, en terreno y mezclado.
import { ALTO } from "./mundo.js";

export const ARMAS = {
  ametralladora: { n: "Ametralladora", dmg: 7, cd: 0.1, dispersion: 0.025, max: 200, rec: 50, col: "#c8c8c8", l: "M" },
  escopeta: { n: "Escopeta", dmg: 10, pel: 10, cd: 1.0, dispersion: 0.075, max: 50, rec: 10, col: "#c0a060", l: "E" },
  cohete: { n: "Cohetes", dmg: 100, area: 120, radio: 120, vel: 900, cd: 0.8, max: 50, rec: 5, col: "#e07020", l: "R" },
  plasma: { n: "Plasma", dmg: 20, area: 15, radio: 20, vel: 2000, cd: 0.1, max: 200, rec: 30, col: "#a050ff", l: "P" },
  railgun: { n: "Railgun", dmg: 100, cd: 1.5, max: 50, rec: 10, col: "#3aa0ff", l: "G" },
};
export const ORDEN = ["ametralladora", "escopeta", "cohete", "plasma", "railgun"];
export const TIPOS = new Set(["bot", "vida", "megasalud", "armadura", "arma", "municion", "poder"]);
export const PODERES = { daño: { n: "Damage Amplifier", seg: 25 }, velocidad: { n: "Haste", seg: 25 } };
const RACHA = { 3: "Killing Spree", 5: "Rampage", 7: "Dominating", 9: "Unstoppable", 11: "Godlike" }, MULTI = { 2: "Double Kill", 3: "Multi Kill", 4: "Ultra Kill", 5: "Monster Kill" };
const REAPARECE = { vida: 35, megasalud: 35, armadura: 25, arma: 5, municion: 40, poder: 60 };
export const LIMITE_FRAGS = 10;
export const LIMITE_EQUIPOS = 15, LIMITE_CAP = 3, T_SUELTA = 20;
export const OTRO = { rojo: "azul", azul: "rojo" };

export class Combate {
  constructor(mundo, j, ev = () => {}, rnd = Math.random) {
    this.m = mundo; this.j = j; this.ev = ev; this.rnd = rnd;
    this.hp = 100; this.armadura = 0; this.muerto = 0; this.frags = 0; this.muertes = 0; this.sig = 0; this.puntos = []; this.bots = []; this.items = []; this.proy = []; this.dec = 0; this.t = 0; this.inmune = 3;
    this.racha = 0; this.tUlt = -99; this.multi = 0; this.sangre = false; this.pod = { daño: 0, velocidad: 0 }; this.modo = "dm"; this.eqP = "jugador"; this.banderas = []; this.score = { rojo: 0, azul: 0 }; this.spawn = { rojo: [], azul: [] }; this.nodos = [];
    this.armas();
  }
  armas() { this.tiene = { ametralladora: true }; this.mun = { ametralladora: 100, escopeta: 0, cohete: 0, plasma: 0, railgun: 0 }; this.arma = "ametralladora"; this.armadura = 0; }

  // opciones: { modo: "dm"|"equipos"|"ctf", equipo: "rojo"|"azul" (el del jugador), banderas: [{eq,x,y}] }
  cargar(objetos = [], puntos = [], op = {}) {
    this.puntos = puntos.map((p) => ({ x: p.x, y: p.y }));
    this.modo = op.modo === "equipos" || op.modo === "ctf" ? op.modo : "dm"; const eqs = this.modo !== "dm"; this.eqP = eqs ? (op.equipo === "rojo" ? "rojo" : "azul") : "jugador";
    let nb = 0; const cuenta = { rojo: 0, azul: 0 };
    for (const o of objetos) {
      if (!TIPOS.has(o.tipo)) continue;
      const z = this.m.suelo(o.x, o.y) ?? 0;
      if (o.tipo === "bot") {
        const eq = eqs ? (o.eq === "rojo" || o.eq === "azul" ? o.eq : nb % 2 ? "azul" : "rojo") : "bot"; nb++; const rol = eqs && cuenta[eq]++ === 0 ? "defiende" : "ataca";
        this.bots.push({ x: o.x, y: o.y, z, hp: 100, muerto: 0, cool: 1 + this.rnd(), strafe: 1, tstr: 0, flash: 0, kx: 0, ky: 0, wp: null, twp: 0, sx: o.x, sy: o.y, ts: 0, casa: { x: o.x, y: o.y }, eq, rol });
        if (eqs) this.spawn[eq].push({ x: o.x, y: o.y }); else this.puntos.push({ x: o.x, y: o.y });
      } else this.items.push({ tipo: o.tipo, poder: o.poder, arma: o.arma, cant: o.cantidad || 0, x: o.x, y: o.y, z, vivo: true, resp: 0 });
    }
    this.nodos = (op.ruta || []).map((n) => ({ x: n.x, y: n.y, z: this.m.suelo(n.x, n.y) ?? 0, ady: [] }));       // puntos de ruta: los bots rodean paredes y suben escaleras
    for (let i = 0; i < this.nodos.length; i++) for (let k = i + 1; k < this.nodos.length; k++) { const a = this.nodos[i], b = this.nodos[k]; if (this.m.vista(a.x, a.y, a.z + 30, b.x, b.y, b.z + 30)) { const d = Math.hypot(a.x - b.x, a.y - b.y); a.ady.push([k, d]); b.ady.push([i, d]); } }
    if (this.modo === "ctf") for (const f of op.banderas || []) if (f.eq === "rojo" || f.eq === "azul") { const z = this.m.suelo(f.x, f.y) ?? 0; this.banderas.push({ eq: f.eq, bx: f.x, by: f.y, x: f.x, y: f.y, z, estado: "base", porta: null, tsuelta: 0 }); this.spawn[f.eq].push({ x: f.x, y: f.y }); }
  }
  // ───── equipos ─────
  // Ayuda de puntería para táctil/giroscopio: acerca suavemente la mirada al enemigo visible más centrado (cono de ~10°); más fuerte al disparar
  ayuda(yaw, pitch, dt, fuego, fuerza = 1) {
    const j = this.j, ojo = j.z + 41, cono = 0.17; let mejor = null, ms = 1e9;
    for (const b of this.bots) {
      if (b.muerto > 0 || b.eq === this.eqP) continue; const dx = b.x - j.x, dy = b.y - j.y, d = Math.hypot(dx, dy); if (d < 30 || d > 1800) continue;
      const a = Math.atan2(-dx, dy) - yaw, ey = Math.atan2(Math.sin(a), Math.cos(a)), ep = Math.atan2(b.z + 30 - ojo, d) - pitch, s = Math.hypot(ey, ep);
      if (Math.abs(ey) < cono && Math.abs(ep) < cono * 0.8 && s < ms && this.m.vista(j.x, j.y, ojo, b.x, b.y, b.z + 30)) { ms = s; mejor = { ey, ep }; }
    }
    if (!mejor) return { yaw, pitch }; const k = Math.min(1, (fuego ? 6 : 1.5) * fuerza * dt);
    return { yaw: yaw + mejor.ey * k, pitch: pitch + mejor.ep * k };
  }
  anuncia(t) { this.ev("anuncio", t); }
  eqDe(d) { return d === "p" ? this.eqP : d.eq; }                          // equipo del dueño de un disparo
  lleva(e) { return this.banderas.find((f) => f.porta === e) || null; }       // bandera que lleva e ("p" = jugador, o un bot)
  sumaEq(eq, n = 1) {
    this.score[eq] += n;
    if (this.modo === "equipos" && this.score[eq] >= LIMITE_EQUIPOS) this.fin(eq);
  }
  fin(eq) {
    this.ev("fin", { eq });
    this.ev("aviso", eq === this.eqP ? `¡Gana tu equipo! ${this.score.rojo}-${this.score.azul}` : `Gana el equipo ${eq}. ${this.score.rojo}-${this.score.azul}`);
    this.score = { rojo: 0, azul: 0 }; this.frags = 0; this.muertes = 0; for (const f of this.banderas) this.vuelve(f);
    for (const b of this.bots) { b.muerto = 0.01; } this.reaparece();
  }
  vuelve(f) { f.estado = "base"; f.porta = null; f.x = f.bx; f.y = f.by; f.z = this.m.suelo(f.bx, f.by) ?? f.z; f.tsuelta = 0; }
  suelta(e) { const f = this.lleva(e); if (f) { f.estado = "suelta"; f.porta = null; f.tsuelta = 0; this.ev("aviso", `Bandera ${f.eq} caída`); } }
  banderasPaso(dt) {
    if (!this.banderas.length) return;
    const ents = []; if (this.muerto <= 0) ents.push({ e: "p", eq: this.eqP, x: this.j.x, y: this.j.y, z: this.j.z }); for (const b of this.bots) if (b.muerto <= 0) ents.push({ e: b, eq: b.eq, x: b.x, y: b.y, z: b.z });
    for (const f of this.banderas) {
      if (f.estado === "llevada") { const e = ents.find((q) => q.e === f.porta); if (e) { f.x = e.x; f.y = e.y; f.z = e.z; } else this.suelta(f.porta); continue; }
      if (f.estado === "suelta") { f.tsuelta += dt; if (f.tsuelta > T_SUELTA) { this.vuelve(f); this.ev("aviso", `Bandera ${f.eq} devuelta`); continue; } }
      for (const q of ents) {
        if (Math.hypot(q.x - f.x, q.y - f.y) > 36 || Math.abs(q.z - f.z) > 80) continue;
        if (f.eq !== q.eq) { f.estado = "llevada"; f.porta = q.e; this.ev("aviso", q.e === "p" ? "¡Llevas la bandera! Vuelve a tu base" : `¡Han cogido la bandera ${f.eq}!`); this.anuncia(q.eq === this.eqP ? "You have the flag" : "Your flag has been taken"); this.ev("sfx", { k: "recoger" }); break; }
        if (f.estado === "suelta") { this.vuelve(f); this.ev("aviso", `Bandera ${f.eq} devuelta`); this.ev("sfx", { k: "recoger" }); break; }
      }
    }
    for (const q of ents) {                                                // captura: llegar a mi base con su bandera (no hace falta tener la mía en casa, así no hay bloqueos)
      const g = this.lleva(q.e); if (!g) continue; const mia = this.banderas.find((f) => f.eq === q.eq);
      if (mia && Math.hypot(q.x - mia.bx, q.y - mia.by) < 40) {
        this.vuelve(g); this.score[q.eq]++; this.ev("aviso", `¡Captura del equipo ${q.eq}! ${this.score.rojo}-${this.score.azul}`); this.anuncia(q.eq === this.eqP ? "Your team scores" : "Enemy team scores"); this.ev("sfx", { k: "recoger" });
        if (this.score[q.eq] >= LIMITE_CAP) this.fin(q.eq);
      }
    }
  }
  // hacia dónde andar para llegar a g: directo si se ve; si no, por la ruta de puntos más corta
  rumbo(b, g) {
    const m = this.m, N = this.nodos; if (!N.length || m.vista(b.x, b.y, b.z + 30, g.x, g.y, (m.suelo(g.x, g.y) ?? b.z) + 30)) return g;
    if (b.rt && this.t < b.trt) return b.rt;
    const gz = (m.suelo(g.x, g.y) ?? b.z) + 30, dist = new Array(N.length).fill(1e9), prev = new Array(N.length).fill(-1), hecho = new Array(N.length).fill(false);
    let vis = N.map((n, i) => (m.vista(b.x, b.y, b.z + 30, n.x, n.y, n.z + 30) ? i : -1)).filter((i) => i >= 0); const lejos = vis.filter((i) => Math.hypot(N[i].x - b.x, N[i].y - b.y) > 40); if (lejos.length) vis = lejos;
    for (const i of vis) dist[i] = Math.hypot(N[i].x - b.x, N[i].y - b.y);
    for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!hecho[i] && dist[i] < 1e9 && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0) break; hecho[u] = true; for (const [v, d] of N[u].ady) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; } }
    let mejor = -1, mc = 1e9; for (let i = 0; i < N.length; i++) if (dist[i] < 1e9 && m.vista(N[i].x, N[i].y, N[i].z + 30, g.x, g.y, gz)) { const c = dist[i] + Math.hypot(N[i].x - g.x, N[i].y - g.y); if (c < mc) { mc = c; mejor = i; } }
    let r = g; if (mejor >= 0) { let i = mejor; while (prev[i] >= 0) i = prev[i]; r = N[i]; }
    b.rt = { x: r.x, y: r.y }; b.trt = this.t + 0.4; return b.rt;
  }
  // objetivo de un bot en CTF
  metaCtf(b) {
    const mia = this.banderas.find((f) => f.eq === b.eq), suya = this.banderas.find((f) => f.eq !== b.eq); if (!mia || !suya) return null;
    if (suya.porta === b) return { x: mia.bx, y: mia.by };                  // llevo su bandera: a casa
    if (mia.estado !== "base") { if (mia.estado === "suelta" || b.rol === "defiende") return { x: mia.x, y: mia.y }; }   // recuperar/perseguir la mía
    if (b.rol === "defiende") { const a = b.t_pat || 0; return { x: mia.bx + Math.cos(a) * 160, y: mia.by + Math.sin(a) * 160 }; }
    if (suya.estado === "llevada" && suya.porta !== b) return { x: mia.bx, y: mia.by };   // la lleva un compañero: abrirle paso hacia casa
    return { x: suya.x, y: suya.y };
  }
  // Estado que viaja de un mapa a otro (vida, armas, frags) sin tocar objetos ni bots del mapa
  exportar() { return { hp: this.hp, armadura: this.armadura, tiene: { ...this.tiene }, mun: { ...this.mun }, arma: this.arma, frags: this.frags, muertes: this.muertes }; }
  importar(e) { if (!e) return; this.hp = e.hp; this.armadura = e.armadura; this.tiene = { ...e.tiene }; this.mun = { ...e.mun }; this.arma = e.arma; this.frags = e.frags; this.muertes = e.muertes; }
  centro() { return this.j.z + 28; }
  ojo() { return this.j.z + 41; }

  // ───── jugador ─────
  disparar(t, a) {                                                      // a = dirección normalizada {dx,dy,dz}
    if (this.muerto > 0 || t < this.sig) return false;
    const k = this.arma, W = ARMAS[k];
    if (this.mun[k] <= 0) { if (t > (this.sinMun || 0)) { this.sinMun = t + 0.5; this.ev("sfx", { k: "vacio" }); this.auto(); } return false; }
    this.mun[k]--; this.sig = t + W.cd;
    const o = { x: this.j.x, y: this.j.y, z: this.ojo() };
    if (this.visual) this.ev("tiro", { w: k, o, a });                    // en red, quien no es anfitrión solo dibuja: el daño lo calcula el anfitrión
    this.tiro(k, o, a, "p");
    return true;
  }
  // disparo de otro jugador (red): lo pide su móvil y lo resuelve el anfitrión
  disparaDe(e, k, o, a) {
    const W = ARMAS[k];
    if (!W || e.muerto > 0 || !e.tiene[k] || e.mun[k] <= 0 || this.t < (e.sig || 0) - 0.08) return false;
    e.mun[k]--; e.sig = this.t + W.cd; e.cool = 0.2; this.tirador = e; this.tiro(k, o, a, e); this.tirador = null; return true;
  }
  tiro(k, o, a, dueño) {
    const W = ARMAS[k], son = (n) => this.ev("sfx", dueño === "p" ? { k: n } : { k: n, x: o.x, y: o.y });
    if (k === "ametralladora" || k === "escopeta") {
      for (let i = 0; i < (W.pel || 1); i++) { const d = this.dispersa(a, W.dispersion), e = this.hitscan(o, d, W.dmg, false, dueño); if (e < 3999) this.ev("impacto", { x: o.x + d.dx * (e - 2), y: o.y + d.dy * (e - 2), z: o.z + d.dz * (e - 2) });
        const rh = Math.hypot(d.dx, d.dy) || 1, rx = d.dy / rh, ry = -d.dx / rh, ee = Math.min(e, 2500); this.ev("traza", { x0: o.x + rx * 12 + d.dx * 20, y0: o.y + ry * 12 + d.dy * 20, z0: o.z - 9 + d.dz * 20, x1: o.x + d.dx * ee, y1: o.y + d.dy * ee, z1: o.z + d.dz * ee }); }
      son(k === "escopeta" ? "escopeta" : "ametralladora");
    } else if (k === "railgun") {
      const e = this.hitscan(o, a, W.dmg, true, dueño), rh = Math.hypot(a.dx, a.dy) || 1, rx = a.dy / rh, ry = -a.dx / rh;
      this.ev("rayo", { x0: o.x + rx * 12 + a.dx * 14, y0: o.y + ry * 12 + a.dy * 14, z0: o.z - 9 + a.dz * 14, x1: o.x + a.dx * e, y1: o.y + a.dy * e, z1: o.z + a.dz * e }); son("rail");
    } else {                                                              // el proyectil sale de la boca del arma (a la derecha y abajo) y converge hacia donde apuntas
      const rh = Math.hypot(a.dx, a.dy) || 1, rx = a.dy / rh, ry = -a.dx / rh, far = 3000, tt = this.m.rayo(o.x, o.y, o.z, o.x + a.dx * far, o.y + a.dy * far, o.z + a.dz * far), dist = Math.max(120, Math.min(far, tt * far));
      const mx = o.x + rx * 12 + a.dx * 16, my = o.y + ry * 12 + a.dy * 16, mz = o.z - 9 + a.dz * 16;
      let dx = o.x + a.dx * dist - mx, dy = o.y + a.dy * dist - my, dz = o.z + a.dz * dist - mz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      const libre = !this.m.bloqueaPaso(o.x, o.y, o.x + a.dx * 16, o.y + a.dy * 16, o.z);
      if (libre && tt * far > 60) this.lanza(k, mx, my, mz, dx, dy, dz, dueño); else this.lanza(k, o.x, o.y, o.z, a.dx, a.dy, a.dz, dueño);
      son(k === "cohete" ? "cohete" : "plasma"); }
  }
  dispersa(a, sp) {
    if (!sp) return a;
    const rh = Math.hypot(a.dx, a.dy) || 1, rx = a.dy / rh, ry = -a.dx / rh, ux = ry * a.dz, uy = -rx * a.dz, uz = rx * a.dy - ry * a.dx, r1 = (this.rnd() * 2 - 1) * sp, r2 = (this.rnd() * 2 - 1) * sp;
    const x = a.dx + rx * r1 + ux * r2, y = a.dy + ry * r1 + uy * r2, z = a.dz + uz * r2, l = Math.hypot(x, y, z) || 1; return { dx: x / l, dy: y / l, dz: z / l };
  }
  cilindro(o, d, cx, cy, z0, z1, r) {                                   // distancia del rayo (dirección normalizada) a un cilindro, o -1
    const h2 = d.dx * d.dx + d.dy * d.dy; if (h2 < 1e-9) return -1;
    const fx = cx - o.x, fy = cy - o.y, s0 = (fx * d.dx + fy * d.dy) / h2, p2 = fx * fx + fy * fy - s0 * s0 * h2; if (p2 > r * r) return -1;
    if (s0 < 0 && fx * fx + fy * fy > r * r) return -1;
    const s = Math.max(0, s0 - Math.sqrt((r * r - p2) / h2)), z = o.z + d.dz * s; return z >= z0 && z <= z1 ? s : -1;
  }
  hitscan(o, d, dmg, atraviesa, atq = "p") {                            // distancia hasta el final del disparo
    const R = 4000, hits = []; let tw = this.m.rayo(o.x, o.y, o.z, o.x + d.dx * R, o.y + d.dy * R, o.z + d.dz * R) * R;
    const rig = !this.visual && this.cuerpos?.(), caja = rig ? rig.tirar(o, d, tw) : null; if (caja && !atraviesa) tw = caja.s;   // cajas y bolas de la física
    const eq = this.eqDe(atq);
    for (const b of this.bots) { if (b.muerto > 0 || b.eq === eq) continue; const s = this.cilindro(o, d, b.x, b.y, b.z, b.z + ALTO, 16); if (s >= 0 && s <= tw) hits.push([s, b]); }
    if (atq !== "p" && eq !== this.eqP && this.muerto <= 0) { const s = this.cilindro(o, d, this.j.x, this.j.y, this.j.z, this.j.z + ALTO, 16); if (s >= 0 && s <= tw) hits.push([s, "p"]); }
    hits.sort((p, q) => p[0] - q[0]); let fin = tw;
    for (const [s, b] of hits) { if (!this.visual) { if (b === "p") this.daña(dmg, atq); else { this.cab = atq === "p" && o.z + d.dz * s > b.z + ALTO * 0.82; this.dañaBot(b, dmg, d.dx, d.dy, 0, atq); this.cab = false; } } fin = s; if (!atraviesa) break; }
    if (caja && (atraviesa || !hits.length)) rig.golpea(caja, d, dmg);
    return atraviesa ? tw : fin;
  }
  lanza(w, x, y, z, dx, dy, dz, dueño) { if (this.visual) return; const W = ARMAS[w]; this.proy.push({ w, x, y, z, vx: dx * W.vel, vy: dy * W.vel, vz: dz * W.vel, dueño, edad: 0 }); }
  elige(k) { if (this.tiene[k]) { this.arma = k; this.sig = Math.max(this.sig, this.t + 0.15); } }
  cicla(d) { const mis = ORDEN.filter((k) => this.tiene[k]), i = mis.indexOf(this.arma); this.elige(mis[(i + d + mis.length) % mis.length]); }
  auto() { for (const k of ["railgun", "cohete", "plasma", "escopeta", "ametralladora"]) if (this.tiene[k] && this.mun[k] > 0) { this.elige(k); return; } }

  // ───── daño ─────
  daña(n, atq) {
    if (this.muerto > 0 || n <= 0 || this.inmune > 0) return; n = Math.round(n);
    if (this.armadura > 0) { const a = Math.min(Math.round(n * 2 / 3), Math.ceil(this.armadura)); this.armadura -= a; n -= a; }
    this.hp -= n; this.ev("dano", { n });
    if (this.hp <= 0) { this.muertes++; this.racha = 0; this.pod.daño = this.pod.velocidad = 0; this.suelta("p"); if (this.modo === "equipos" && atq && atq !== "p" && atq.eq) this.sumaEq(atq.eq); this.muerto = 1.6; this.hp = 1; this.ev("aviso", "Te han abatido"); this.ev("sfx", { k: "muerte" }); }
  }
  empuja(dx, dy, dz, dmg) {                                             // 5·daño (máx. 1000) u/s, como Quake 3
    const l = Math.hypot(dx, dy, dz) || 1, k = 5 * Math.min(dmg, 200) / l, j = this.j; j.vx += dx * k; j.vy += dy * k; j.vz += dz * k; if (dz * k > 10) { j.suelo = false; j.vuela = false; }
  }
  dañaBot(b, n, kx, ky, kn, atq = "p") {
    if ((atq === "p" ? this.pod : atq?.pod)?.daño > 0) n *= 2;
    if (b.muerto > 0) return;
    if (b.remoto) { if (b.inmune > 0) return; n = Math.round(n); if (b.armadura > 0) { const a = Math.min(Math.round(n * 2 / 3), Math.ceil(b.armadura)); b.armadura -= a; n -= a; } }
    b.hp -= n; b.flash = 0.12; this.ev("sfx", { k: "golpe" });
    if (kn && b.remoto) { const l = Math.hypot(kx, ky) || 1, k = 5 * Math.min(kn, 200) / l; this.ev("empuje", { b, v: [kx * k, ky * k, 120] }); }   // su móvil es quien mueve al jugador
    else if (kn) { const l = Math.hypot(kx, ky) || 1, k = 3 * Math.min(kn, 200) / l; b.kx += kx * k; b.ky += ky * k; }
    if (b.hp <= 0) {
      b.muerto = 3; this.ev("baja", {}); this.ev("explosion", { x: b.x, y: b.y, z: b.z + 28, tam: 0.5 }); this.ev("sfx", { k: "muerte", x: b.x, y: b.y }); this.suelta(b);
      if (!this.sangre) { this.sangre = true; this.anuncia("First Blood"); }
      if (atq === "p") { this.racha++; this.multi = this.t - this.tUlt < 3 ? this.multi + 1 : 1; this.tUlt = this.t; if (this.cab) this.anuncia("Headshot!"); else if (MULTI[Math.min(5, this.multi)] && this.multi > 1) this.anuncia(MULTI[Math.min(5, this.multi)]); else if (RACHA[this.racha]) this.anuncia(RACHA[this.racha]); }
      if (atq === "p") this.frags++; if (this.modo === "dm") this.ev("aviso", `Frag ${this.frags}/${LIMITE_FRAGS}`); else if (this.modo === "equipos") { const q = atq === "p" ? this.eqP : atq.eq; if (q) this.sumaEq(q); }
      if (this.modo === "dm" && this.frags >= LIMITE_FRAGS) { this.ev("aviso", `¡Has ganado! ${this.frags} frags, ${this.muertes} muertes`); this.frags = 0; this.muertes = 0; for (const o of this.bots) o.muerto = 0.01; this.reaparece(); }
    }
  }
  area(x, y, z, dmg, radio, dueño, salta) {
    const dist = (px, py, pz) => Math.max(0, Math.hypot(px - x, py - y, pz - z) - 18), eo = this.eqDe(dueño);
    if (this.muerto <= 0 && salta !== "jugador" && (dueño === "p" || eo !== this.eqP)) {      // el jugador se daña con lo suyo (a la mitad) y con lo enemigo
      const j = this.j, cz = this.centro(), d = dist(j.x, j.y, cz);
      if (d < radio && (d < 30 || this.m.vista(x, y, z, j.x, j.y, cz))) { const p = dmg * (1 - d / radio); this.empuja(j.x - x, j.y - y, cz - z + 24, p); this.daña(dueño === "p" ? p / 2 : p, dueño); }
    }
    for (const b of this.bots) { const propio = b === dueño && b.remoto; if (b === salta || b.muerto > 0 || (b.eq === eo && !propio)) continue; const d = dist(b.x, b.y, b.z + 28);
      if (d < radio && (d < 30 || this.m.vista(x, y, z, b.x, b.y, b.z + 28))) { const p = dmg * (1 - d / radio); this.dañaBot(b, propio ? p / 2 : p, b.x - x, b.y - y, p, dueño); } }
  }
  explota(p, x, y, z, directo) {
    const W = ARMAS[p.w]; this.ev("explosion", { x, y, z, tam: p.w === "cohete" ? 1 : 0.35 }); this.ev("sfx", { k: p.w === "cohete" ? "explosion" : "plasma", x, y });
    if (directo === "jugador") { this.empuja(p.vx, p.vy, p.vz + 24, W.dmg); this.daña(W.dmg, p.dueño); } else if (directo) this.dañaBot(directo, W.dmg, p.vx, p.vy, W.dmg, p.dueño);
    this.area(x, y, z, W.area, W.radio, p.dueño, directo);
    this.cuerpos?.()?.explosion(x, y, z, W.radio, W.area);
  }
  reaparece() {
    const eq = this.modo !== "dm" && this.spawn[this.eqP].length ? this.spawn[this.eqP] : null, c = eq || (this.puntos.length ? this.puntos : [{ x: this.j.x, y: this.j.y }]); let mejor = c[0], bd = -1;
    for (let k = 0; k < 4; k++) { let p = c[Math.floor(this.rnd() * c.length)]; if (eq) p = { x: p.x + (this.rnd() - 0.5) * 120, y: p.y + (this.rnd() - 0.5) * 120 }; let dm = 1e9; for (const b of this.bots) if (b.muerto <= 0 && b.eq !== this.eqP) dm = Math.min(dm, Math.hypot(b.x - p.x, b.y - p.y)); if (dm > bd) { bd = dm; mejor = p; } }
    const j = this.j; j.x = mejor.x; j.y = mejor.y; j.z = this.m.suelo(j.x, j.y) ?? j.z; j.vx = j.vy = j.vz = 0; j.suelo = true; j.vuela = false; this.hp = 100; this.armas(); this.muerto = 0; this.inmune = 2;
  }

  // ───── objetos ─────
  recoge(it, e = this) {
    const yo = e === this, avisa = (t) => (yo ? this.ev("aviso", t) : this.ev("avisoDe", { b: e, t }));
    const W = ARMAS[it.arma];
    if (it.tipo === "vida") { if (e.hp >= 100) return; e.hp = Math.min(100, e.hp + 25); avisa("+25 vida"); }
    else if (it.tipo === "megasalud") { if (e.hp >= 200) return; e.hp = Math.min(200, e.hp + 100); avisa("+100 vida"); }
    else if (it.tipo === "armadura") { if (e.armadura >= 200) return; e.armadura = Math.min(200, e.armadura + 50); avisa("+50 armadura"); }
    else if (it.tipo === "arma" && W) { const tenia = e.tiene[it.arma]; if (tenia && e.mun[it.arma] >= W.max) return; e.tiene[it.arma] = true; e.mun[it.arma] = Math.min(W.max, e.mun[it.arma] + (it.cant || W.rec * 2)); if (!tenia && yo) this.elige(it.arma); avisa(W.n); }
    else if (it.tipo === "municion" && W) { if (e.mun[it.arma] >= W.max) return; e.mun[it.arma] = Math.min(W.max, e.mun[it.arma] + (it.cant || W.rec)); avisa("+munición " + W.n.toLowerCase()); }
    else if (it.tipo === "poder" && PODERES[it.poder]) { e.pod[it.poder] = PODERES[it.poder].seg; if (yo) this.anuncia(PODERES[it.poder].n); }
    else return;
    it.vivo = false; it.resp = REAPARECE[it.tipo] || 30; this.ev("sfx", { k: "recoger" });
  }

  // ───── bots ─────
  // hueco ocupado por un jugador de la red (mismo sitio que un bot: se ve igual y cuenta igual para banderas)
  hazRemoto(e, id) { this.suelta(e); e.remoto = id; this.botReaparece(e); }
  hazBot(e) { this.suelta(e); e.remoto = 0; e.wp = null; e.cool = 1; e.hp = Math.max(1, e.hp); }
  botReaparece(b) {
    this.colocaBot(b);
    if (b.remoto) { b.armadura = 0; b.tiene = { ametralladora: true }; b.mun = { ametralladora: 100, escopeta: 0, cohete: 0, plasma: 0, railgun: 0 }; b.pod = { daño: 0, velocidad: 0 }; b.inmune = 2; b.vida = (b.vida || 0) + 1; b.tx = b.x; b.ty = b.y; b.tz = b.z; this.ev("reaparece", { b }); }
  }
  colocaBot(b) {
    if (this.modo !== "dm" && this.spawn[b.eq].length) { const c = this.spawn[b.eq], p = c[Math.floor(this.rnd() * c.length)]; b.x = p.x + (this.rnd() - 0.5) * 120; b.y = p.y + (this.rnd() - 0.5) * 120; if (this.m.suelo(b.x, b.y) === null) { b.x = p.x; b.y = p.y; } b.z = this.m.suelo(b.x, b.y) ?? b.z; b.hp = 100; b.muerto = 0; b.kx = b.ky = 0; b.cool = 1; b.wp = null; return; }
    const c = this.puntos.length ? this.puntos : [b.casa]; let mejor = c[0], bd = -1;
    for (let k = 0; k < 4; k++) { const p = c[Math.floor(this.rnd() * c.length)], d = Math.hypot(p.x - this.j.x, p.y - this.j.y); if (d > bd) { bd = d; mejor = p; } }
    b.x = mejor.x; b.y = mejor.y; b.z = this.m.suelo(b.x, b.y) ?? b.z; b.hp = 100; b.muerto = 0; b.kx = b.ky = 0; b.cool = 1; b.wp = null;
  }
  botMueve(b, mx, my, vel, dt) {
    const l = Math.hypot(mx, my); if (l > 0) { const k = Math.min(1, l); mx = mx / l * vel * dt * k; my = my / l * vel * dt * k; }   // |(mx,my)|<1 = frena al llegar
    mx += b.kx * dt; my += b.ky * dt; const kd = Math.max(0, 1 - 4 * dt); b.kx *= kd; b.ky *= kd;
    const m = this.m, z = b.z;
    if (!m.bloqueaPaso(b.x, b.y, b.x + mx, b.y + my, z)) { b.x += mx; b.y += my; } else if (!m.bloqueaPaso(b.x, b.y, b.x + mx, b.y, z)) b.x += mx; else if (!m.bloqueaPaso(b.x, b.y, b.x, b.y + my, z)) b.y += my;
    const g = m.suelo(b.x, b.y, b.z); if (g !== null) b.z = g;
  }
  // blanco más cercano y visible entre los enemigos de b: el jugador (si es enemigo) y los bots del otro equipo
  botBlanco(b) {
    let mejor = null, md = 1e9; const j = this.j;
    const prueba = (t, vivo) => { if (!vivo) return; const d = Math.hypot(t.x - b.x, t.y - b.y) || 1; if (d < md && d < 1600 && Math.abs(t.z - b.z) < 400 && this.m.vista(b.x, b.y, b.z + 40, t.x, t.y, t.z + 30)) { md = d; mejor = { t, d }; } };
    if (this.eqP !== b.eq) prueba({ x: j.x, y: j.y, z: j.z, vx: j.vx, vy: j.vy, jugador: true }, this.muerto <= 0);
    for (const o of this.bots) if (o.eq !== b.eq) prueba(o, o.muerto <= 0);
    return mejor;
  }
  botDispara(b, t, d) {
    const sx = b.x, sy = b.y, sz = b.z + 40, ez = t.z + 30;
    if (d > 220 && d < 1300) {
      b.cool = 1.8 + this.rnd() * 0.8; const adelanto = d / ARMAS.cohete.vel * 0.5; let dx = t.x + (t.vx || 0) * adelanto - sx, dy = t.y + (t.vy || 0) * adelanto - sy, dz = ez - sz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      const a = (this.rnd() - 0.5) * 0.16, c = Math.cos(a), s = Math.sin(a); this.lanza("cohete", sx, sy, sz, dx * c - dy * s, dx * s + dy * c, dz + (this.rnd() - 0.5) * 0.06, b); this.ev("sfx", { k: "cohete", x: sx, y: sy });
    } else { b.cool = 0.14; this.ev("sfx", { k: "ametralladora", x: sx, y: sy }); if (this.rnd() < 0.2) { const n = 4 + Math.floor(this.rnd() * 3); if (t.jugador) this.daña(n, b); else this.dañaBot(t, n, 0, 0, 0, b); } }
  }
  botsPaso(dt) {
    for (const b of this.bots) {
      if (b.muerto > 0) { b.muerto -= dt; if (b.muerto <= 0) this.botReaparece(b); continue; }
      if (b.remoto) { this.remotoPaso(b, dt); continue; }
      b.cool -= dt; b.flash -= dt; b.t_pat = (b.t_pat || 0) + dt * 0.25;
      let bl = this.botBlanco(b);
      if (bl) { b.bl = bl; b.blt = 0.7; } else if (b.blt > 0 && b.bl && (b.bl.t.jugador ? this.muerto <= 0 : b.bl.t.muerto <= 0)) { b.blt -= dt; if (b.bl.t.jugador) { b.bl.t.x = this.j.x; b.bl.t.y = this.j.y; b.bl.t.z = this.j.z; } bl = { t: b.bl.t, d: Math.hypot(b.bl.t.x - b.x, b.bl.t.y - b.y) || 1, mem: true }; }   // memoria corta: evita parpadeos al perder/recuperar la vista
      const ve = !!bl, ctf = this.modo === "ctf", porta = ctf && this.lleva(b);
      let mx = 0, my = 0;
      if (ve) {
        const t = bl.t, d = bl.d, dx = t.x - b.x, dy = t.y - b.y; b.tstr -= dt; if (b.tstr <= 0) { b.strafe = this.rnd() < 0.5 ? -1 : 1; b.tstr = 0.5 + this.rnd() * 1.2; }
        const ux = dx / d, uy = dy / d, av = d > 450 ? 1 : d < 220 ? -1 : 0; mx = ux * av - uy * b.strafe; my = uy * av + ux * b.strafe;
        if (b.cool <= 0 && !bl.mem) this.botDispara(b, t, d);
      }
      if (ctf && (porta || !ve || b.rol === "ataca")) { const g = this.metaCtf(b); if (g) { const rr = this.rumbo(b, g); b.wp = g; b.twp = 1; const gx = rr.x - b.x, gy = rr.y - b.y, gl = Math.hypot(gx, gy) || 1; const kk = Math.min(1, gl / 50); mx = gx / gl * kk; my = gy / gl * kk; if (ve) { const q = bl.t, qd = bl.d; mx += -(q.y - b.y) / qd * b.strafe * 0.4; my += (q.x - b.x) / qd * b.strafe * 0.4; } } }
      else if (!ve) {
        b.twp -= dt; const pool = this.items.length ? this.items : this.puntos;
        if (!b.wp || b.twp <= 0 || Math.hypot(b.x - b.wp.x, b.y - b.wp.y) < 40) { const c = pool[Math.floor(this.rnd() * pool.length)]; b.wp = c ? { x: c.x, y: c.y } : null; b.twp = 6 + this.rnd() * 4; }
        if (b.wp) { mx = b.wp.x - b.x; my = b.wp.y - b.y; }
      }
      if (bl) { b.fx = bl.t.x - b.x; b.fy = bl.t.y - b.y; } else if (Math.hypot(mx, my) > 0.3) { b.fx = mx; b.fy = my; }
      this.botMueve(b, mx, my, 230, dt);
      b.ts += dt; if (b.ts > 0.5) { if (Math.hypot(b.x - b.sx, b.y - b.sy) < 20 && (mx || my)) { b.wp = null; b.strafe = -b.strafe; b.twp = 0; } b.sx = b.x; b.sy = b.y; b.ts = 0; }
    }
  }
  remotoPaso(b, dt) {                                                  // la posición llega de su móvil; aquí solo se suaviza y bajan los tiempos
    b.cool -= dt; b.flash -= dt; if (b.inmune > 0) b.inmune -= dt; for (const k in b.pod) if (b.pod[k] > 0) b.pod[k] -= dt;
    if (b.tx !== undefined) { const k = Math.min(1, 15 * dt); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; b.z += (b.tz - b.z) * k; }
    for (const it of this.items) if (it.vivo && Math.hypot(b.x - it.x, b.y - it.y) < 28 && Math.abs(b.z + 28 - (it.z + 14)) < 50) this.recoge(it, b);
  }
  proyPaso(dt) {
    const m = this.m, j = this.j;
    for (let i = this.proy.length - 1; i >= 0; i--) {
      const p = this.proy[i]; p.edad += dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt, len = Math.hypot(nx - p.x, ny - p.y, nz - p.z) || 1, d = { dx: (nx - p.x) / len, dy: (ny - p.y) / len, dz: (nz - p.z) / len };
      const t = m.rayo(p.x, p.y, p.z, nx, ny, nz); let ds = t * len, directo = null; const o = { x: p.x, y: p.y, z: p.z };
      const eo = this.eqDe(p.dueño), rig = this.cuerpos?.(), caja = rig ? rig.tirar(o, d, ds) : null; if (caja) ds = caja.s;
      for (const b of this.bots) { if (b.muerto > 0 || b.eq === eo) continue; const s = this.cilindro(o, d, b.x, b.y, b.z, b.z + ALTO, 18); if (s >= 0 && s <= ds) { ds = s; directo = b; } }
      if (p.dueño !== "p" && eo !== this.eqP && this.muerto <= 0) { const s = this.cilindro(o, d, j.x, j.y, j.z, j.z + ALTO, 18); if (s >= 0 && s <= ds) { ds = s; directo = "jugador"; } }
      if (directo || caja || t < 1) { if (caja && !directo) rig.golpea(caja, d, ARMAS[p.w].dmg); this.explota(p, p.x + d.dx * (ds - 2), p.y + d.dy * (ds - 2), p.z + d.dz * (ds - 2), directo); this.proy.splice(i, 1); continue; }
      p.x = nx; p.y = ny; p.z = nz; if (p.edad > 6) this.proy.splice(i, 1);
    }
  }

  actualizar(dt) {
    this.t += dt; const j = this.j; if (this.inmune > 0) this.inmune -= dt; for (const k in this.pod) if (this.pod[k] > 0) this.pod[k] -= dt;
    if (this.muerto > 0) { this.muerto -= dt; if (this.muerto <= 0) this.reaparece(); }
    for (const it of this.items) {
      if (!it.vivo) { it.resp -= dt; if (it.resp <= 0) { it.vivo = true; this.ev("sfx", { k: "recoger", x: it.x, y: it.y }); } continue; }
      if (this.muerto <= 0 && Math.hypot(j.x - it.x, j.y - it.y) < 28 && Math.abs(j.z + 28 - (it.z + 14)) < 50) this.recoge(it);
    }
    this.botsPaso(dt); this.banderasPaso(dt); this.proyPaso(dt);
    this.dec += dt; if (this.dec >= 1) { this.dec -= 1; if (this.hp > 100) this.hp -= 1; if (this.armadura > 100) this.armadura -= 1; for (const b of this.bots) if (b.remoto) { if (b.hp > 100) b.hp -= 1; if (b.armadura > 100) b.armadura -= 1; } }
  }
}
