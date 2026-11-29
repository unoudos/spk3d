// anim2d_audio.js — sonido para Anim2D: sintetizador de efectos y mezclador (WebAudio). Sin archivos externos.
// Un sonido de la escena:  { t, src | sinte, vol, dur, bucle, fundido, nombre }
//   t        instante de inicio (s)            vol      0–1 (por defecto 1)
//   src      archivo o data: URL (mp3, ogg, wav…)    sinte    nombre de un sonido sintetizado (ver SINTES)
//   dur      cuánto suena (s). Sin `dur`: lo que dure el sonido, o hasta el final de la escena si es de bucle
//   bucle    se repite hasta que acaba              fundido  entrada y salida suaves (s)
// By @uno_u_dos · https://github.com/unoudos

export const SINTES = {
  motor:  { dur: 1,   bucle: true, vol: 0.35, desc: "Motor de moto (bucle)" },
  viento: { dur: 4,   bucle: true, vol: 0.25, desc: "Viento (bucle)" },
  whoosh: { dur: 0.9, vol: 0.5, desc: "Whoosh: algo pasa rápido" },
  boing:  { dur: 0.7, vol: 0.6, desc: "Boing" },
  ding:   { dur: 1.2, vol: 0.5, desc: "Ding (campanilla)" },
  pop:    { dur: 0.15, vol: 0.6, desc: "Pop" },
  click:  { dur: 0.08, vol: 0.6, desc: "Click" },
};

function rng(semilla) {
  let a = semilla >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// filtro paso bajo de un polo aplicado en círculo (dos vueltas) para que los bucles no hagan «clic» al repetirse
function pasoBajoCircular(x, alfa) {
  const n = x.length; let y = 0;
  for (let vuelta = 0; vuelta < 2; vuelta++) for (let i = 0; i < n; i++) { y += alfa * (x[i] - y); if (vuelta) x[i] = y; }
  return x;
}
function normaliza(x, pico) {
  let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) { const k = pico / m; for (let i = 0; i < x.length; i++) x[i] *= k; }
  return x;
}

// Muestras (Float32Array mono) de un sonido sintetizado. No usa AudioContext: se puede probar y calcular en cualquier sitio.
export function generaMuestras(nombre, sr = 44100, p = {}) {
  const info = SINTES[nombre];
  if (!info) throw new Error("Sonido sintetizado desconocido: " + nombre);
  const dur = p.dur || info.dur, n = Math.max(1, Math.round(dur * sr)), x = new Float32Array(n), r = rng(1234 + nombre.length * 77);
  const TAU = Math.PI * 2;
  if (nombre === "motor") {
    // 1 s de bucle: tono fijo con ciclos enteros + armónicos + latido (modulación de amplitud entera) + rumor de baja frecuencia
    const f0 = Math.max(10, Math.round(36 * (p.tono || 1)));
    const w = [1, 0.7, 0.5, 0.35, 0.25, 0.15];
    const ruido = new Float32Array(n); for (let i = 0; i < n; i++) ruido[i] = r() * 2 - 1;
    pasoBajoCircular(ruido, 0.04);
    for (let i = 0; i < n; i++) {
      const t = i / n * dur;
      let v = 0; for (let h = 0; h < w.length; h++) v += w[h] * Math.sin(TAU * f0 * (h + 1) * t + h * 0.7);
      const am = 1 + 0.35 * Math.sin(TAU * 3 * t) + 0.15 * Math.sin(TAU * 7 * t + 1);
      x[i] = Math.tanh(1.5 * (v * 0.35 * am + ruido[i] * 6));
    }
    return normaliza(x, 0.8);
  }
  if (nombre === "viento") {
    for (let i = 0; i < n; i++) x[i] = r() * 2 - 1;
    pasoBajoCircular(x, 0.05); pasoBajoCircular(x, 0.2);
    for (let i = 0; i < n; i++) { const t = i / n * dur; x[i] *= 1 + 0.45 * Math.sin(TAU * 0.5 * t) + 0.2 * Math.sin(TAU * 1.25 * t + 2); }
    return normaliza(x, 0.7);
  }
  if (nombre === "whoosh") {
    let y = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, env = Math.pow(Math.sin(Math.PI * u), 2), alfa = 0.015 + 0.35 * env;
      y += alfa * ((r() * 2 - 1) - y); x[i] = y * env;
    }
    return normaliza(x, 0.8);
  }
  if (nombre === "boing") {
    let fase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = 200 * (1 + 0.9 * Math.exp(-7 * t)) * (1 + 0.04 * Math.sin(TAU * 14 * t));
      fase += TAU * f / sr; x[i] = Math.sin(fase) * Math.exp(-5 * t) * (t < 0.004 ? t / 0.004 : 1);
    }
    return normaliza(x, 0.8);
  }
  if (nombre === "ding") {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      x[i] = (Math.sin(TAU * 880 * t) * Math.exp(-4 * t) + 0.5 * Math.sin(TAU * 1320 * t) * Math.exp(-6 * t)) * (t < 0.003 ? t / 0.003 : 1);
    }
    return normaliza(x, 0.8);
  }
  if (nombre === "pop") {
    let fase = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; fase += TAU * (150 + 450 * Math.exp(-30 * t)) / sr; x[i] = Math.sin(fase) * Math.exp(-28 * t); }
    return normaliza(x, 0.85);
  }
  // click
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (r() * 2 - 1) * Math.exp(-70 * t); }
  return normaliza(x, 0.8);
}

const esAbsoluta = (u) => /^(https?:|data:|blob:|\/)/.test(u);

export class Mezclador {
  constructor() {
    this.ctx = null; this.maestro = null;
    this.cache = new Map();   // clave → AudioBuffer | null (si falló)
    this.fuentes = [];        // fuentes sonando
    this.volumen = 1; this.silenciado = false;
    this._avisados = new Set();
  }

  _ctx() {
    if (!this.ctx) {
      const C = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!C) return null;
      this.ctx = new C();
      this.maestro = this.ctx.createGain();
      this.maestro.gain.value = this.silenciado ? 0 : this.volumen;
      this.maestro.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  // Usa un AudioContext (y su salida) que ya existe, p. ej. el del sonido del juego 3D, en vez de crear otro.
  usa(ctx, salida) { this.ctx = ctx; this.maestro = salida; }

  // Los navegadores solo dejan sonar tras un gesto del usuario (clic, tecla…): llamar a esto dentro de uno.
  reanuda() {
    const c = this._ctx();
    if (!c) return Promise.resolve(false);
    if (c.state === "running") return Promise.resolve(true);
    return c.resume().then(() => c.state === "running").catch(() => false);
  }

  ajusta({ volumen, silenciado } = {}) {
    if (volumen !== undefined) this.volumen = volumen;
    if (silenciado !== undefined) this.silenciado = silenciado;
    if (this.maestro) this.maestro.gain.value = this.silenciado ? 0 : this.volumen;
  }

  clave(s, urlBase = "") {
    if (s.sinte) return "s:" + s.sinte + ":" + JSON.stringify(s.params || {});
    if (s.src) return "u:" + (esAbsoluta(s.src) ? s.src : urlBase + s.src);
    return null;
  }
  bufDe(s) { const k = this.clave(s, this.urlBase); return k ? this.cache.get(k) || null : null; }
  duracionDe(s) { const b = this.bufDe(s); return b ? b.duration : (s.sinte && SINTES[s.sinte] ? (s.params?.dur || SINTES[s.sinte].dur) : null); }

  // Prepara (genera o descarga y decodifica) todos los sonidos de la escena. Es incremental: lo ya hecho no se repite.
  async prepara(sonidos = [], urlBase = "") {
    this.urlBase = urlBase;
    const c = this._ctx(); if (!c) return;
    await Promise.all(sonidos.map(async (s) => {
      const k = this.clave(s, urlBase);
      if (!k || this.cache.has(k)) return;
      this.cache.set(k, null);                       // marca «en curso / fallido» para no repetir
      try {
        if (s.sinte) {
          const d = generaMuestras(s.sinte, c.sampleRate, s.params || {});
          const b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0);
          this.cache.set(k, b);
        } else {
          const url = esAbsoluta(s.src) ? s.src : urlBase + s.src;
          const r = await fetch(url);
          if (!r.ok) throw new Error("HTTP " + r.status);
          this.cache.set(k, await c.decodeAudioData(await r.arrayBuffer()));
        }
      } catch (e) {
        if (!this._avisados.has(k)) { this._avisados.add(k); console.warn("anim2d: no se pudo cargar el sonido", s.src || s.sinte, e.message || e); }
      }
    }));
  }

  // Programa todos los sonidos para sonar desde el instante `tDesde` de la escena. Para antes lo que sonara.
  inicia(sonidos = [], tDesde = 0, vel = 1, D = Infinity) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    this.para();
    const ahora = c.currentTime + 0.03;
    for (const s of sonidos) {
      const buf = this.bufDe(s); if (!buf) continue;
      const bd = buf.duration, t0 = s.t || 0;
      const fin = s.dur != null ? t0 + s.dur : (s.bucle ? D : t0 + bd);
      if (tDesde >= fin) continue;
      let off = Math.max(0, tDesde - t0);
      if (s.bucle) off %= bd; else if (off >= bd) continue;
      const espera = Math.max(0, t0 - tDesde) / vel;
      const ini = ahora + espera, finT = ini + (fin - Math.max(t0, tDesde)) / vel;
      const src = c.createBufferSource(); src.buffer = buf;
      if (s.bucle) { src.loop = true; src.loopStart = 0; src.loopEnd = bd; }
      const g = c.createGain(), vol = s.vol ?? 1, f = Math.max(0, s.fundido || 0) / vel, yaDentro = tDesde > t0;
      if (f > 0 && !yaDentro) { g.gain.setValueAtTime(0, ini); g.gain.linearRampToValueAtTime(vol, ini + f); }
      else g.gain.setValueAtTime(vol, ini);
      if (f > 0) {
        const sal = Math.max(finT - f, yaDentro ? ini : ini + f);
        if (sal < finT) { g.gain.setValueAtTime(vol, sal); g.gain.linearRampToValueAtTime(0, finT); }
      }
      src.connect(g); g.connect(this.maestro);
      src.start(ini, off); src.stop(finT);
      this.fuentes.push(src);
    }
  }

  para() {
    for (const s of this.fuentes) { try { s.stop(); } catch (e) { /* ya parada */ } }
    this.fuentes = [];
  }

  // Suena un sonido suelto ahora mismo (para probarlo en el editor).
  prueba(s) {
    const c = this.ctx, b = this.bufDe(s);
    if (!c || !b) return false;
    const g = c.createGain(); g.gain.value = s.vol ?? 1;
    const src = c.createBufferSource(); src.buffer = b; src.connect(g); g.connect(this.maestro);
    src.start(); if (s.bucle) src.stop(c.currentTime + Math.min(3, b.duration * 3)); else if (s.dur != null) src.stop(c.currentTime + s.dur);
    return true;
  }

  // Picos (0–1) del sonido en `n` tramos, para dibujar su forma de onda.
  picos(s, n = 100) {
    const b = this.bufDe(s); if (!b) return null;
    const d = b.getChannelData(0), out = new Float32Array(n), paso = Math.max(1, Math.floor(d.length / n));
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * paso; j < Math.min(d.length, (i + 1) * paso); j++) m = Math.max(m, Math.abs(d[j])); out[i] = m; }
    return out;
  }
}
