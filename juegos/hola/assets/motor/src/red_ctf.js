// Captura la bandera en red. Cada jugador ocupa el sitio de un bot (entra y sale cuando quiere). Uno es el anfitrión: simula bots,
// daño, objetos y banderas y reparte el estado 20 veces por segundo; los demás solo mueven su jugador y dibujan. By @uno_u_dos
import { Red } from "./red.js";
import { ARMAS, ORDEN } from "./combate.js";

const r1 = (v) => Math.round(v * 10) / 10, ESTADOS = ["base", "llevada", "suelta"];
const VISUALES = new Set(["traza", "rayo", "explosion", "impacto", "sfx"]), SONIDOS = new Set(["ametralladora", "escopeta", "rail", "cohete", "plasma", "explosion", "muerte"]);

export class PartidaCtf {
  constructor(g, { sala, nombre, srv, mirar }) {
    this.g = g; this.sala = sala; this.mirando = !!mirar; this.listo = false; this.soyHost = false; this.anfitrion = 0; this.gente = []; this.yo = 0; this.mio = -1; this.t = 0; this.ver = 0; this.visto = 0; this.error = ""; this.ultima = null;
    this.prepara();
    this.red = new Red(sala, nombre || "Jugador " + Math.floor(Math.random() * 90 + 10), (m) => this.llega(m),
      () => { this.error = this.red.nunca ? "No se puede conectar con " + this.red.url + " · ¿hay un servidor abierto? ¿misma wifi?" : "Se perdió la conexión con el servidor"; this.cartel(); }, srv, mirar ? "mirar" : "", { max: 12 });
    this.alOcultar = () => { if (document.hidden && this.soyHost) this.red.envia({ t: "cede" }); };
    document.addEventListener("visibilitychange", this.alOcultar);
    if (this.mirando) { const css = document.createElement("style"); css.textContent = ".tz,.tb,#combatehud,#icos,#xh,#muerto{display:none!important}"; document.head.appendChild(css); g.ent.el.addEventListener("pointerdown", () => this.siguiente()); }
    this.cartel();
  }
  // todos parten del mismo mapa: el hueco i es el bot i
  prepara() {
    const c = this.g.nuevoCombate(); this.c = c; this.huecos = c.bots.slice(); this.huecos.forEach((b, i) => { b.hueco = i; }); this.mio = -1; this.ids = this.huecos.map(() => 0);
    c.visual = true; this.enchufa();
  }
  enchufa() {
    const c = this.c, local = this.g.evento;
    c.ev = (t, d) => {
      if (t === "tiro") { this.red.envia({ t: "ev", k: "tiro", w: d.w, o: [r1(d.o.x), r1(d.o.y), r1(d.o.z)], a: [d.a.dx, d.a.dy, d.a.dz] }); return; }
      if (t === "reaparece") { this.red.envia({ t: "ev", k: "reaparece", h: d.b.hueco, x: r1(d.b.x), y: r1(d.b.y), z: r1(d.b.z), vida: d.b.vida }); return; }
      if (t === "empuje" || t === "avisoDe") { this.red.envia({ t: "ev", k: t, h: d.b.hueco, v: d.v, m: d.t }); return; }
      if (t === "fin") { if (this.soyHost) this.red.envia({ t: "ev", k: "gana", eq: d.eq }); return; }
      if (this.soyHost && VISUALES.has(t) && (t !== "sfx" || SONIDOS.has(d.k))) this.red.envia({ t: "ev", k: "fx", f: t, h: c.tirador ? c.tirador.hueco : this.mio, d: t === "sfx" && d.x === undefined ? { k: d.k, x: this.g.j.x, y: this.g.j.y } : d });
      local(t, d);
    };
  }
  // ───── huecos ─────
  ocupa(i) {                                                            // mi jugador pasa a ser el hueco i
    const c = this.c, h = this.huecos[i], j = this.g.j;
    this.mio = i; c.bots = this.huecos.filter((b) => b !== h); c.eqP = h.eq; c.hp = 100; c.armas(); c.muerto = 0; c.vida = h.vida || 0;
    j.x = h.x; j.y = h.y; j.z = h.z; j.vx = j.vy = j.vz = 0; this.g.vista.jugSold = null; this.g.vista.combateRef = null; c.proy.length = 0;   // cambian las figuras: se rehacen
    this.g.mira(j.x < 1600 ? -Math.PI / 2 : Math.PI / 2); this.listo = true;
  }
  reparte() {                                                           // solo el anfitrión: quién lleva cada hueco
    const c = this.c, jugadores = this.gente.filter((q) => q.coche !== "mirar"), vivos = new Set(jugadores.map((q) => q.id));
    this.huecos.forEach((h, i) => { if (this.ids[i] && !vivos.has(this.ids[i])) { this.ids[i] = 0; if (i !== this.mio) c.hazBot(h); } });
    for (const q of jugadores) {
      if (this.ids.includes(q.id)) continue;
      const cuantos = (eq) => this.huecos.filter((h, i) => this.ids[i] && h.eq === eq).length, eq = cuantos("azul") <= cuantos("rojo") ? "azul" : "rojo";
      let i = this.huecos.findIndex((h, k) => !this.ids[k] && h.eq === eq); if (i < 0) i = this.ids.indexOf(0); if (i < 0) continue;
      this.ids[i] = q.id;
      if (q.id === this.yo) { const h = this.huecos[i]; c.suelta(h); c.colocaBot(h); this.ocupa(i); } else c.hazRemoto(this.huecos[i], q.id);
    }
  }
  manda() {                                                             // paso a ser el anfitrión (al entrar el primero o si el anterior se va)
    const c = this.c; this.soyHost = true; c.visual = false;
    this.huecos.forEach((h, i) => { const id = this.ids[i]; h.remoto = id && id !== this.yo ? id : 0; if (h.remoto) { h.tx = h.x; h.ty = h.y; h.tz = h.z; h.pod ||= { daño: 0, velocidad: 0 }; h.tiene ||= { ametralladora: true }; h.mun ||= { ametralladora: 100, escopeta: 0, cohete: 0, plasma: 0, railgun: 0 }; h.armadura ||= 0; } else h.wp = null; });
    for (const it of c.items) if (!it.vivo && !(it.resp > 0)) it.resp = 10;
    c.proy.length = 0; this.reparte();
  }
  // ───── mensajes ─────
  llega(m) {
    if (m.t === "bienvenida") { this.yo = m.id; this.gente = m.jugadores; this.anfitrion = m.host; if (m.host === m.id) this.manda(); }
    else if (m.t === "entra") { this.gente.push({ id: m.id, nombre: m.nombre, coche: m.coche }); if (m.coche !== "mirar") this.g.aviso(m.nombre + " se une"); if (this.soyHost) this.reparte(); }
    else if (m.t === "sale") { const q = this.gente.find((x) => x.id === m.id); this.gente = this.gente.filter((x) => x.id !== m.id); if (q && q.coche !== "mirar") this.g.aviso(q.nombre + " se ha ido"); if (this.soyHost) this.reparte(); }
    else if (m.t === "host") { this.anfitrion = m.id; if (m.id === this.yo) { if (!this.soyHost) this.manda(); } else if (this.soyHost) { this.soyHost = false; this.c.visual = true; for (const h of this.huecos) h.remoto = 0; } }
    else if (m.t === "error") this.error = m.msg;
    else if (m.t === "est") this.soyHost && this.recibeJugador(m);
    else if (m.t === "ia") !this.soyHost && m.de === this.anfitrion && this.recibeEstado(m);
    else if (m.t === "ev") this.recibeEvento(m);
    this.cartel();
  }
  recibeJugador(m) {
    const i = this.ids.indexOf(m.de), h = this.huecos[i]; if (!h || i === this.mio || !h.remoto || m.vida !== (h.vida || 0)) return;
    if (![m.x, m.y, m.z, m.yaw].every(Number.isFinite)) return;
    h.tx = m.x; h.ty = m.y; h.tz = m.z; h.fx = -Math.sin(m.yaw) * 100; h.fy = Math.cos(m.yaw) * 100; if (h.tiene[m.arma]) h.arma = m.arma;
  }
  recibeEvento(m) {
    const c = this.c, mio = m.h === this.mio;
    if (m.k === "tiro") {
      if (!this.soyHost) return; const h = this.huecos[this.ids.indexOf(m.de)]; if (!h || !h.remoto || !ARMAS[m.w] || ![...m.o, ...m.a].every(Number.isFinite)) return;
      let o = { x: m.o[0], y: m.o[1], z: m.o[2] }; if (Math.hypot(o.x - h.x, o.y - h.y) > 250) o = { x: h.x, y: h.y, z: h.z + 41 };
      const l = Math.hypot(...m.a) || 1; c.disparaDe(h, m.w, o, { dx: m.a[0] / l, dy: m.a[1] / l, dz: m.a[2] / l }); return;
    }
    if (m.de !== this.anfitrion) return;
    if (m.k === "fx") { if (!mio) this.g.evento(m.f, m.d); }
    else if (m.k === "gana") { this.g.aviso(m.eq === c.eqP ? "¡Gana tu equipo!" : "Gana el equipo " + m.eq); }
    else if (!mio) return;
    else if (m.k === "reaparece") { const j = this.g.j; j.x = m.x; j.y = m.y; j.z = m.z; j.vx = j.vy = j.vz = 0; j.suelo = true; c.vida = m.vida; c.hp = 100; c.armas(); c.muerto = 0; }
    else if (m.k === "empuje" && Array.isArray(m.v)) { const j = this.g.j; j.vx += m.v[0]; j.vy += m.v[1]; j.vz += m.v[2]; j.suelo = false; }
    else if (m.k === "avisoDe") { this.g.aviso(m.m); this.g.son.suena("recoger"); }
  }
  // ───── estado (anfitrión → todos) ─────
  paquete() {
    const c = this.c, j = this.g.j;
    return {
      t: "ia", ids: this.ids, sc: [c.score.rojo, c.score.azul], it: c.items.map((i) => (i.vivo ? 1 : 0)).join(""),
      s: this.huecos.map((h, i) => {
        const yo = i === this.mio, e = yo ? c : h, p = yo ? j : h;
        return [r1(p.x), r1(p.y), r1(p.z), r1(yo ? -Math.sin(j.yaw) * 100 : h.fx ?? 0), r1(yo ? Math.cos(j.yaw) * 100 : h.fy ?? 1), r1(Math.max(0, e.muerto)), Math.ceil(e.hp), Math.ceil(e.armadura || 0), r1(yo ? Math.max(0, c.sig - c.t) : h.cool), h.flash > 0 ? 1 : 0, yo ? c.vida || 0 : h.vida || 0,
          this.ids[i] && !yo ? [ORDEN.reduce((n, k, b) => n | (h.tiene?.[k] ? 1 << b : 0), 0), ORDEN.map((k) => h.mun?.[k] || 0), r1(h.pod?.daño || 0), r1(h.pod?.velocidad || 0)] : 0];
      }),
      f: c.banderas.map((f) => [ESTADOS.indexOf(f.estado), f.porta === "p" ? this.mio : f.porta ? f.porta.hueco : -1, r1(f.x), r1(f.y), r1(f.z)]),
      pr: c.proy.map((p) => [p.w, r1(p.x), r1(p.y), r1(p.z), r1(p.vx), r1(p.vy), r1(p.vz)]),
    };
  }
  recibeEstado(m) {
    const c = this.c; this.ids = m.ids;
    const i = m.ids.indexOf(this.yo); if (!this.mirando && i >= 0 && i !== this.mio) { const s = m.s[i], h = this.huecos[i]; h.x = s[0]; h.y = s[1]; h.z = s[2]; h.vida = s[10]; this.ocupa(i); }
    m.s.forEach((s, k) => {
      const h = this.huecos[k]; if (!h || k === this.mio) return;
      const salto = h.tx === undefined || h.vida !== s[10] || Math.hypot(s[0] - h.x, s[1] - h.y) > 200;
      h.tx = s[0]; h.ty = s[1]; h.tz = s[2]; if (salto) { h.x = s[0]; h.y = s[1]; h.z = s[2]; }
      h.fx = s[3]; h.fy = s[4]; h.muerto = s[5]; h.hp = s[6]; h.armadura = s[7]; if (s[8] > h.cool + 0.05) h.cool = s[8]; if (s[9]) h.flash = 0.1; h.vida = s[10];
      if (s[11]) { h.tiene = Object.fromEntries(ORDEN.map((w, b) => [w, !!(s[11][0] & (1 << b))])); h.mun = Object.fromEntries(ORDEN.map((w, b) => [w, s[11][1][b]])); h.pod = { daño: s[11][2], velocidad: s[11][3] }; }
    });
    const s = m.s[this.mio];
    if (s) {                                                            // lo mío que decide el anfitrión
      if (s[6] < c.hp && s[5] <= 0 && s[10] === c.vida) this.g.evento("dano", { n: c.hp - s[6] });
      if (s[5] > 0 && c.muerto <= 0) { this.g.aviso("Te han abatido"); this.g.son.suena("muerte"); }
      c.muerto = s[5]; c.hp = s[6]; c.armadura = s[7];
      if (s[11]) { ORDEN.forEach((w, b) => { const tiene = !!(s[11][0] & (1 << b)), nueva = tiene && !c.tiene[w]; c.tiene[w] = tiene; c.mun[w] = s[11][1][b]; if (nueva) c.elige(w); }); c.pod = { daño: s[11][2], velocidad: s[11][3] }; }
    }
    m.f.forEach((v, k) => {
      const f = c.banderas[k]; if (!f) return; const antes = f.estado; f.estado = ESTADOS[v[0]]; f.porta = v[1] < 0 ? null : v[1] === this.mio ? "p" : this.huecos[v[1]]; f.x = v[2]; f.y = v[3]; f.z = v[4];
      if (antes === f.estado) return;
      if (f.estado === "llevada") { this.g.aviso(f.porta === "p" ? "¡Llevas la bandera! Vuelve a tu base" : `¡Han cogido la bandera ${f.eq}!`); this.g.anuncio(f.eq !== c.eqP ? "You have the flag" : "Your flag has been taken"); this.g.son.suena("recoger"); }
      else this.g.aviso(`Bandera ${f.eq} ${f.estado === "suelta" ? "caída" : "en su base"}`);
    });
    ["rojo", "azul"].forEach((eq, k) => { if (m.sc[k] > c.score[eq]) { this.g.aviso(`¡Captura del equipo ${eq}! ${m.sc[0]}-${m.sc[1]}`); this.g.anuncio(eq === c.eqP ? "Your team scores" : "Enemy team scores"); } c.score[eq] = m.sc[k]; });
    c.items.forEach((it, k) => { it.vivo = m.it[k] === "1"; });
    c.proy = m.pr.map((p, k) => ({ w: p[0], x: p[1], y: p[2], z: p[3], vx: p[4], vy: p[5], vz: p[6], hum: c.proy[k]?.hum }));
    if (this.mirando) this.listo = true;
  }
  // ───── paso ─────
  suaviza(dt) {                                                         // en quien no es anfitrión: acerca las figuras a la última posición recibida
    const k = Math.min(1, 15 * dt);
    for (const h of this.huecos) { if (h.tx !== undefined) { h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k; h.z += (h.tz - h.z) * k; } h.cool -= dt; h.flash -= dt; }
    for (const p of this.c.proy) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  }
  clientePaso(dt) { this.c.t += dt; this.suaviza(dt); }
  envia(dt, yaw) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.05;
    if (this.soyHost) this.red.envia(this.paquete());
    else if (!this.mirando) { const j = this.g.j; this.red.envia({ t: "est", x: r1(j.x), y: r1(j.y), z: r1(j.z), yaw, arma: this.c.arma, vida: this.c.vida || 0 }); }
    this.cartel();
  }
  // ───── mirar ─────
  siguiente() { this.ver++; }
  espera(dt, I) {
    if (this.soyHost) { this.c.actualizar(dt); this.envia(dt, 0); } else this.clientePaso(dt);
    if (!this.mirando || !this.listo) return;
    const fu = !!(I.usa || I.pulso || I.salto); if (fu && !this.fuAntes) this.siguiente(); this.fuAntes = fu;
    const h = this.huecos[this.ver % this.huecos.length], j = this.g.j, a = Math.atan2(-(h.fx || 0), h.fy || 1);
    j.x = h.x; j.y = h.y; j.z = h.z; j.vx = j.vy = 0; j.yaw += Math.atan2(Math.sin(a - j.yaw), Math.cos(a - j.yaw)) * Math.min(1, 5 * dt); this.g.mira(j.yaw);
    this.g.vista.modo = "tercera"; this.g.vista.sinJugador = true; this.c.eqP = h.eq; this.cartel();
  }
  cartel() {
    let e = document.getElementById("lobby"); if (!e) { e = document.createElement("div"); e.id = "lobby"; document.body.appendChild(e); }
    const esc = (t) => String(t).replace(/[<>&]/g, (x) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[x]);
    const listo = this.listo && !this.error;
    e.style.cssText = "position:fixed;left:50%;z-index:8;color:#fff;font:13px system-ui;text-align:center;pointer-events:none;text-shadow:0 1px 3px #000;transform:translateX(-50%);" + (listo ? "top:30px" : "top:40%;background:rgba(10,16,28,.88);padding:14px 20px;border-radius:12px");
    const nombres = this.gente.map((q) => (q.coche === "mirar" ? "👁 " : "") + esc(q.nombre)).join(" · ");
    const texto = this.error ? esc(this.error) : !this.red || !this.red.abierta ? "Conectando…" : !this.listo ? "Esperando a la partida…" : this.mirando ? `👁 Mirando (toca para cambiar de jugador) · ${this.g.c.score.rojo}-${this.g.c.score.azul}<br>${nombres}` : `Sala ${esc(this.sala.toUpperCase())} · ${nombres}`;
    if (e.dataset.t !== texto) { e.dataset.t = texto; e.innerHTML = texto; }
  }
}
