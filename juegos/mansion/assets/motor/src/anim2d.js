// anim2d.js — Reproductor de animaciones 2D vectoriales para Spk3d / SporkZero.
// Capas, pivotes, keyframes con curvas, cámara con paralaje, texto y sonido. Sin dependencias (Canvas 2D).
// Formato: ver ANIM2D.md. By @uno_u_dos · https://github.com/unoudos

// ── curvas de movimiento ("easing"): u va de 0 a 1 ──────────────────────────
export const CURVAS = {
  lineal: (u) => u,
  suave: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  entra: (u) => u * u * u,                       // arranca despacio
  sale: (u) => 1 - Math.pow(1 - u, 3),           // frena al llegar
  atras: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }, // se pasa y vuelve
  rebote: (u) => {
    const n = 7.5625, d = 2.75;
    if (u < 1 / d) return n * u * u;
    if (u < 2 / d) { u -= 1.5 / d; return n * u * u + 0.75; }
    if (u < 2.5 / d) { u -= 2.25 / d; return n * u * u + 0.9375; }
    u -= 2.625 / d; return n * u * u + 0.984375;
  },
  elastico: (u) => (u === 0 ? 0 : u === 1 ? 1 : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
  paso: () => 0,                                  // mantiene el valor hasta la siguiente clave
};

import { Mezclador } from "./anim2d_audio.js";

const POR_DEFECTO = { x: 0, y: 0, rot: 0, esc: 1, escX: 1, escY: 1, alfa: 1, vis: 1, zoom: 1 };

// Valor de una pista (lista de claves [t, valor, curva?]) en el instante t.
// La curva de una clave se usa en el tramo que EMPIEZA en esa clave.
export function evaluaPista(p, t) {
  const k = p.claves, n = k.length;
  if (!n) return 0;
  t += p.fase || 0;
  if (p.bucle) { const T = k[n - 1][0]; if (T > 0) t = ((t % T) + T) % T; }
  if (t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (i < n - 2 && t >= k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1];
  const u = (t - a[0]) / (b[0] - a[0]);
  const f = CURVAS[a[2] || p.curva || "lineal"] || CURVAS.lineal;
  return a[1] + (b[1] - a[1]) * f(u);
}

function rectRedondo(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export class Anim2D {
  // lienzo: <canvas> · escena: objeto del formato (ver ANIM2D.md)
  // op: { ajuste: "contener"|"cubrir", velocidad, Path2D, urlBase, sonido: true|false }
  constructor(lienzo, escena, op = {}) {
    this.cv = lienzo;
    this.ctx = lienzo.getContext("2d");
    this.E = escena;
    this.op = { ajuste: "contener", sonido: true, ...op };
    this.P2D = op.Path2D || globalThis.Path2D;
    this.velocidad = op.velocidad || 1;
    this.t = 0;
    this.reproduciendo = false;
    this.alAvanzar = null;
    this._pistas = new Map();   // nodo → Map(prop → pista)
    this._osc = new Map();      // nodo → [osc]
    this.audio = null;          // Mezclador (se crea si la escena tiene sonidos y op.sonido no es false)
    this._pp = new WeakMap();   // nodo → { d, p } caché de Path2D (así el JSON de la escena queda limpio)
    // ── ganchos para el editor ──
    this.seleccion = null;      // nodo seleccionado (objeto)
    this.overlay = false;       // dibuja contorno y pivote de la selección
    this.matSel = null;         // matriz (px de pantalla) del nodo seleccionado, tras el último dibuja()
    this.matPadre = null;       // matriz de su padre
    this._pick = null;
    this._enSel = false;
    this._cur = null;
    this._indexa();
    this._preparaAudio();
  }

  // Vuelve a indexar la escena tras cambiar nodos, ids, pistas o sonidos (lo usa el editor).
  reindexa() {
    this._pistas = new Map();
    this._osc = new Map();
    this._indexa();
    this._preparaAudio();
  }

  setEscena(E) { this.E = E; this.reindexa(); }

  _preparaAudio() {
    const hay = this.op.sonido && (this.E.sonidos || []).length > 0;
    if (!hay) { if (this.audio) this.audio.para(); return; }
    if (!this.audio) this.audio = new Mezclador();
    this.audioListo = this.audio.prepara(this.E.sonidos, this.op.urlBase || "");
  }

  // Los navegadores solo dejan sonar tras un gesto del usuario: llama a esto desde un clic o una tecla.
  desbloqueaAudio() { return this.audio ? this.audio.reanuda() : Promise.resolve(false); }

  _audioInicia() {
    if (!this.audio) return;
    const arranca = () => { if (this.reproduciendo) this.audio.inicia(this.E.sonidos, this.t, this.velocidad, this.duracion); };
    if (this.audio.ctx && this.audio.ctx.state === "running") arranca();
    else this.audio.reanuda().then((ok) => { if (ok) arranca(); });
  }

  // Nodo que hay bajo el píxel (px, py) del lienzo (el de más arriba), o null. Ignora los nodos con `bloqueado: true`.
  golpea(px, py, t = this.t) {
    const ov = this.overlay;
    this.overlay = false;
    this._pick = { x: px, y: py, hit: null };
    this.dibuja(t);
    const h = this._pick.hit;
    this._pick = null;
    this.overlay = ov;
    return h;
  }

  static async carga(lienzo, url, op = {}) {
    const r = await fetch(url);
    if (!r.ok) throw new Error("No se pudo cargar " + url);
    const a = new Anim2D(lienzo, await r.json(), { urlBase: url.replace(/[^/]*$/, ""), ...op });
    return a;
  }

  get duracion() { return this.E.duracion || 5; }

  _indexa() {
    const E = this.E;
    E.camara = E.camara || {};
    this.nodos = new Map();
    const rec = (n) => {
      if (n.id) this.nodos.set(n.id, n);
      if (n.osc) this._osc.set(n, n.osc);
      (n.hijos || []).forEach(rec);
    };
    (E.nodos || []).forEach(rec);
    this.nodos.set("camara", E.camara);
    if (E.camara.osc) this._osc.set(E.camara, E.camara.osc);
    for (const p of E.pistas || []) {
      const n = this.nodos.get(p.nodo);
      if (!n) { console.warn("anim2d: pista de un nodo que no existe:", p.nodo); continue; }
      if (!this._pistas.has(n)) this._pistas.set(n, new Map());
      this._pistas.get(n).set(p.prop, p);
    }
  }

  // valor de una propiedad de un nodo en el instante t: base → pista → oscilaciones
  val(n, prop, t) {
    let v = n[prop];
    if (v === undefined) v = POR_DEFECTO[prop] ?? 0;
    const tr = this._pistas.get(n);
    if (tr && tr.has(prop)) v = evaluaPista(tr.get(prop), t);
    const os = this._osc.get(n);
    if (os) {
      for (const o of os) {
        if (o.prop !== prop) continue;
        const s = Math.sin(2 * Math.PI * (t / (o.per || 1)) + (o.fase || 0));
        v += (o.amp || 0) * (o.onda === "cuadrada" ? (s >= 0 ? 1 : -1) : s);
      }
    }
    return v;
  }

  // ── dibujo ────────────────────────────────────────────────────────────────
  dibuja(t = this.t) {
    const E = this.E, ctx = this.ctx;
    const W = E.ancho, H = E.alto, cw = this.cv.width, ch = this.cv.height;
    const s = this.op.ajuste === "cubrir" ? Math.max(cw / W, ch / H) : Math.min(cw / W, ch / H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = this.op.margen || "#000";
    ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate((cw - W * s) / 2, (ch - H * s) / 2);
    ctx.scale(s, s);
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (E.fondo) { ctx.fillStyle = E.fondo; ctx.fillRect(0, 0, W, H); }
    const cam = { x: this.val(E.camara, "x", t), y: this.val(E.camara, "y", t), zoom: this.val(E.camara, "zoom", t) };
    for (const n of E.nodos || []) {
      const par = n.par === undefined ? 1 : n.par;      // 0 = pegado a la pantalla · 1 = se mueve con la cámara
      ctx.save();
      const z = 1 + (cam.zoom - 1) * par;
      ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      ctx.translate(-cam.x * par, -cam.y * par);
      this._nodo(n, t);
      ctx.restore();
    }
    ctx.restore();
  }

  _nodo(n, t) {
    if (this.val(n, "vis", t) < 0.5) return;
    const alfa = this.val(n, "alfa", t);
    if (alfa <= 0.001) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha *= alfa;
    const esSel = n === this.seleccion;
    if (esSel) this.matPadre = ctx.getTransform();
    ctx.translate(this.val(n, "x", t), this.val(n, "y", t));
    const rot = this.val(n, "rot", t);
    if (rot) ctx.rotate(rot * Math.PI / 180);
    const e = this.val(n, "esc", t);
    ctx.scale(e * this.val(n, "escX", t), e * this.val(n, "escY", t));
    const enSelAntes = this._enSel;
    if (esSel) { this._enSel = true; this.matSel = ctx.getTransform(); }
    this._cur = n;
    if (!(this._pick && n.bloqueado)) this._forma(n);
    if (esSel && this.overlay && !this._pick) this._pivote();
    if (n.hijos) for (const h of n.hijos) this._nodo(h, t);
    this._enSel = enSelAntes;
    ctx.restore();
  }

  // cruz del pivote del nodo seleccionado (solo en el editor)
  _pivote() {
    const ctx = this.ctx, m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, L = 12 / k;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2 / k;
    ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.moveTo(0, -L); ctx.lineTo(0, L); ctx.stroke();
    ctx.lineWidth = 1 / k;
    ctx.strokeStyle = "#ff2d6f"; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.moveTo(0, -L); ctx.lineTo(0, L); ctx.stroke();
    ctx.restore();
  }

  _relleno(n) {
    const ctx = this.ctx, g = n.grad;
    if (g) {
      const gr = g.tipo === "radial"
        ? ctx.createRadialGradient(g.c[0], g.c[1], g.r0 || 0, g.c[0], g.c[1], g.r)
        : ctx.createLinearGradient(g.de[0], g.de[1], g.a[0], g.a[1]);
      for (const [p, c] of g.paradas) gr.addColorStop(p, c);
      return gr;
    }
    return n.color || null;
  }

  _pinta(n, path) {
    const ctx = this.ctx;
    if (this._pick) {                       // modo "¿qué hay bajo este píxel?": no pinta, solo comprueba
      const P = this._pick, b = n.borde;
      let dentro = false;
      if (n.color || n.grad) dentro = path ? ctx.isPointInPath(path, P.x, P.y) : ctx.isPointInPath(P.x, P.y);
      if (!dentro && b) { ctx.lineWidth = b.ancho || 1; dentro = path ? ctx.isPointInStroke(path, P.x, P.y) : ctx.isPointInStroke(P.x, P.y); }
      if (dentro) P.hit = n;
      return;
    }
    const f = this._relleno(n);
    if (f) { ctx.fillStyle = f; path ? ctx.fill(path) : ctx.fill(); }
    const b = n.borde;
    if (b) {
      ctx.lineWidth = b.ancho || 1; ctx.strokeStyle = b.color || "#000";
      ctx.lineCap = b.cap || "butt"; ctx.lineJoin = b.union || "round";
      path ? ctx.stroke(path) : ctx.stroke();
    }
    if (this.overlay && this._enSel) {      // contorno azul de la selección (y de los hijos si es un grupo)
      const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1;
      ctx.save();
      ctx.globalAlpha = 1; ctx.lineCap = "butt";
      ctx.lineWidth = 2 / k; ctx.setLineDash([6 / k, 4 / k]);
      ctx.strokeStyle = this._cur === this.seleccion ? "#35a7ff" : "rgba(53,167,255,.6)";
      path ? ctx.stroke(path) : ctx.stroke();
      ctx.restore();
    }
  }

  _path2d(n) {
    let c = this._pp.get(n);
    if (!c || c.d !== n.d) { c = { d: n.d, p: new this.P2D(n.d || "") }; this._pp.set(n, c); }
    return c.p;
  }

  _forma(n) {
    const tipo = n.tipo || "grupo";
    if (tipo === "grupo") return;
    const ctx = this.ctx, o = n.o || [0, 0];
    if (tipo === "texto") {
      const tam = n.tam || 32;
      ctx.font = `${n.peso || 700} ${tam}px ${n.fuente || "Nunito, 'Trebuchet MS', system-ui, sans-serif"}`;
      ctx.textAlign = n.align || "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = n.color || "#000";
      const ls = String(n.texto || "").split("\n"), lh = tam * (n.interlineado || 1.25);
      if (this._pick || (this.overlay && this._enSel)) {   // caja del texto (para elegirlo / marcarlo en el editor)
        const w = Math.max(10, ...ls.map((l) => ctx.measureText(l).width)), h = lh * ls.length;
        const ax = (n.align || "center") === "left" ? 0 : (n.align === "right" ? 1 : 0.5);
        ctx.beginPath(); ctx.rect(o[0] - w * ax, o[1] - h / 2, w, h);
        if (this._pick) { if (ctx.isPointInPath(this._pick.x, this._pick.y)) this._pick.hit = n; return; }
        const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1;
        ls.forEach((l, i) => ctx.fillText(l, o[0], o[1] + (i - (ls.length - 1) / 2) * lh));
        ctx.save(); ctx.lineWidth = 2 / k; ctx.setLineDash([6 / k, 4 / k]);
        ctx.strokeStyle = this._cur === this.seleccion ? "#35a7ff" : "rgba(53,167,255,.6)"; ctx.stroke(); ctx.restore();
        return;
      }
      ls.forEach((l, i) => ctx.fillText(l, o[0], o[1] + (i - (ls.length - 1) / 2) * lh));
      return;
    }
    if (tipo === "path") {
      ctx.save(); ctx.translate(o[0], o[1]);
      this._pinta(n, this._path2d(n));
      ctx.restore();
      return;
    }
    ctx.beginPath();
    if (tipo === "rect") rectRedondo(ctx, o[0], o[1], n.w, n.h, n.r || 0);
    else if (tipo === "elipse") ctx.ellipse(o[0], o[1], n.rx, n.ry, 0, 0, Math.PI * 2);
    else if (tipo === "circulo") ctx.arc(o[0], o[1], n.r, 0, Math.PI * 2);
    else return;
    this._pinta(n);
  }

  // ── reproducción ───────────────────────────────────────────────────────────
  seek(t) {
    this.t = Math.max(0, Math.min(this.duracion, t));
    this.dibuja(this.t);
    if (this.reproduciendo) this._audioInicia();        // si estaba sonando, el sonido sigue desde el nuevo instante
  }

  play() {
    if (this.reproduciendo) return;
    this.reproduciendo = true;
    let ultimo = performance.now();
    this._audioInicia();
    const paso = (ahora) => {
      if (!this.reproduciendo) return;
      const dt = Math.min(0.1, (ahora - ultimo) / 1000);
      ultimo = ahora;
      this.t += dt * this.velocidad;
      const D = this.duracion;
      if (this.t >= D) {
        if (this.E.bucle !== false) { this.t %= D; this._audioInicia(); }    // vuelve a empezar: también el sonido
        else { this.t = D; this.reproduciendo = false; }
      }
      this.dibuja(this.t);
      if (this.alAvanzar) this.alAvanzar(this.t);
      this._raf = requestAnimationFrame(paso);
    };
    this._raf = requestAnimationFrame(paso);
  }

  pause() {
    this.reproduciendo = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.audio) this.audio.para();
  }

  // Ajusta el tamaño interno del <canvas> al de la pantalla (nítido en móviles de mucha densidad).
  ajusta() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(this.cv.clientWidth * dpr)), h = Math.max(1, Math.round(this.cv.clientHeight * dpr));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    if (!this.reproduciendo) this.dibuja(this.t);
  }

  autoAjusta() {
    this.ajusta();
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => this.ajusta()).observe(this.cv);
    else window.addEventListener("resize", () => this.ajusta());
  }
}
