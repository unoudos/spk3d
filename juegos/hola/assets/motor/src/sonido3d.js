// Sonido de mapa para Spk3d: música/ambiente de fondo y fuentes de sonido que suenan en un punto del mapa (se oyen según dónde estés y hacia dónde mires).
// Usa el mezclador del Anim2D (sintetizadores propios o archivos mp3/wav/ogg) y el AudioContext del juego. By @uno_u_dos · https://github.com/unoudos
//
// En el JSON del mapa:
//   "ambiente": { "sinte": "viento", "vol": 0.3 }                       ← de fondo en todo el mapa (también una lista [ {...}, {...} ]); "src": "sonidos/musica.mp3" para un archivo
//   "sonidos": [ { "id": "radio", "sinte": "motor", "x": 300, "y": 120, "z": 40, "radio": 600, "vol": 0.8 } ]   ← fuentes en el mapa; se apagan a "radio" unidades
// Desde los scripts:  sonido3d("ding", x, y, z)  ·  sonidoAmbiente("viento", 0.3)  ·  sonidoAmbiente(null)
import { Mezclador, SINTES } from "./anim2d_audio.js";

const lista = (v) => (Array.isArray(v) ? v : v ? [v] : []);
export class Sonido3D {
  constructor(son) { this.son = son; this.mez = new Mezclador(); this.fuentes = []; this.amb = []; this.mapa = null; this.base = ""; this.token = 0; }
  _listo() { const c = this.son.a; if (!c) return false; if (this.mez.ctx !== c) this.mez.usa(c, this.son.g); return true; }
  // Se llama al cargar un mapa y otra vez tras el primer gesto del jugador (cuando el audio ya se puede crear).
  async carga(mapa, base) { if (mapa !== undefined) { this.mapa = mapa; this.base = base || this.base; } this.para(); const m = this.mapa; if (!m || !this._listo()) return;
    const tk = ++this.token, todos = [...lista(m.ambiente), ...lista(m.sonidos)]; await this.mez.prepara(todos, this.base); if (tk !== this.token) return;
    for (const a of lista(m.ambiente)) this._ambiente(a); for (const s of lista(m.sonidos)) this._fuente(s); }
  para() { this.token++; for (const f of [...this.fuentes, ...this.amb]) { try { f.src.stop(); f.src.disconnect(); f.g.disconnect(); f.pan && f.pan.disconnect(); } catch (e) { /* ya parada */ } } this.fuentes = []; this.amb = []; }
  _bucle(s) { return s.bucle ?? (s.sinte ? !!(SINTES[s.sinte] && SINTES[s.sinte].bucle) : true); }
  _vol(s) { return s.vol ?? 1; }
  _crea(s) { const c = this.mez.ctx, b = this.mez.bufDe(s); if (!b) return null; const src = c.createBufferSource(); src.buffer = b; if (this._bucle(s)) { src.loop = true; src.loopStart = 0; src.loopEnd = b.duration; }
    const g = c.createGain(); g.gain.value = 0; src.connect(g); return { src, g, b }; }
  _ambiente(s) { const f = this._crea(s); if (!f) return; f.g.connect(this.son.g); const c = this.mez.ctx, v = this._vol(s); f.g.gain.setValueAtTime(0, c.currentTime); f.g.gain.linearRampToValueAtTime(v, c.currentTime + 1.5); f.src.start(); f.s = s; this.amb.push(f); }
  _fuente(s, unaVez) { const f = this._crea(s); if (!f) return null; const c = this.mez.ctx, P = c.createPanner(), R = Math.max(50, s.radio || 600);
    P.panningModel = "equalpower"; P.distanceModel = "linear"; P.refDistance = Math.min(60, R / 4); P.maxDistance = R; P.rolloffFactor = 1;
    this._pos(P, s.x || 0, s.y || 0, s.z ?? 40); f.g.gain.value = this._vol(s); f.g.connect(P); P.connect(this.son.g); f.pan = P; f.s = s; f.src.start();
    if (unaVez) { f.src.onended = () => { try { f.src.disconnect(); f.g.disconnect(); P.disconnect(); } catch (e) { /* */ } }; } else this.fuentes.push(f); return f; }
  // mapa (x derecha, y adelante, z arriba) → audio (x, y arriba, -z adelante)
  _pos(P, x, y, z) { if (P.positionX) { P.positionX.value = x; P.positionY.value = z; P.positionZ.value = -y; } else P.setPosition(x, z, -y); }
  // Un sonido suelto en un punto: nombre de sintetizador (motor, ding, pop…) o de una fuente del mapa (por su "id").
  async suena(nombre, x, y, z = 40, vol) { if (!this._listo()) return; const m = this.mapa || {}, def = lista(m.sonidos).find((q) => q.id === nombre) || { sinte: nombre };
    if (!def.src && !(SINTES[def.sinte])) return; const s = { ...def, x, y, z, bucle: false, ...(vol != null ? { vol } : {}) }; await this.mez.prepara([s], this.base); if (!this._listo()) return; this._fuente(s, true); }
  // Cambia (o quita, con null) el ambiente de fondo con un fundido.
  async ambiente(nombre, vol) { if (!this._listo()) return; const c = this.mez.ctx; for (const f of this.amb) { try { f.g.gain.cancelScheduledValues(c.currentTime); f.g.gain.setValueAtTime(f.g.gain.value, c.currentTime); f.g.gain.linearRampToValueAtTime(0, c.currentTime + 1); f.src.stop(c.currentTime + 1.05); } catch (e) { /* */ } } this.amb = [];
    if (!nombre) return; const def = { ...(nombre.src || nombre.sinte ? nombre : lista(this.mapa && this.mapa.sonidos).find((q) => q.id === nombre) || (nombre.includes(".") ? { src: nombre } : { sinte: nombre })), ...(vol != null ? { vol } : {}) };
    await this.mez.prepara([def], this.base); this._ambiente(def); }                 // un sintetizador sin bucle (ding, pop…) suena una vez; viento, motor y los archivos se repiten
  // Cada fotograma: dónde estás y hacia dónde miras.
  actualiza(j, yaw, ojo = 28) { const c = this.mez.ctx; if (!c || !j) return; const L = c.listener, fx = -Math.sin(yaw), fy = Math.cos(yaw);
    if (L.positionX) { L.positionX.value = j.x; L.positionY.value = j.z + ojo; L.positionZ.value = -j.y; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = -fy; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(j.x, j.z + ojo, -j.y); L.setOrientation(fx, 0, -fy, 0, 1, 0); } }
}
