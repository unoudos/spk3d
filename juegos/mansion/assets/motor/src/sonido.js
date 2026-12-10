// Sonido sintetizado con WebAudio (sin archivos). Se activa tras el primer gesto del usuario.
export class Sonido {
  constructor() { this.a = null; this.vol = 0.5; }
  inicia() { if (this.a) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.a = new A(); this.g = this.a.createGain(); this.g.gain.value = this.vol; this.g.connect(this.a.destination); const n = this.a.sampleRate; this.ruido = this.a.createBuffer(1, n, n); const d = this.ruido.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  tono(f0, f1, dur, tipo = "square", v = 0.3, p = 0) { const a = this.a; if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); this.sal(g, p); o.start(t); o.stop(t + dur); }
  sal(g, p) { if (this.a.createStereoPanner) { const s = this.a.createStereoPanner(); s.pan.value = p; g.connect(s); s.connect(this.g); } else g.connect(this.g); }
  rui(dur, fc, v = 0.4, p = 0) { const a = this.a; if (!a) return; const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.ruido; f.type = "lowpass"; f.frequency.setValueAtTime(fc, t); f.frequency.exponentialRampToValueAtTime(100, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); this.sal(g, p); s.start(t); s.stop(t + dur); }
  // k: nombre; lejos: 0..1 para atenuar los sonidos de los bots
  suena(k, v = 1, p = 0) {
    if (!this.a) return; const q = (x) => x * v;
    switch (k) {
      case "ametralladora": this.rui(0.07, 3500, q(0.3), p); this.tono(220, 90, 0.06, "square", q(0.12), p); break;
      case "escopeta": this.rui(0.3, 2500, q(0.6), p); this.tono(120, 40, 0.2, "sawtooth", q(0.3), p); break;
      case "cohete": this.rui(0.25, 1200, q(0.35), p); this.tono(180, 60, 0.25, "sawtooth", q(0.2), p); break;
      case "plasma": this.tono(1200, 300, 0.1, "sine", q(0.25), p); break;
      case "rail": this.tono(2400, 200, 0.5, "sine", q(0.35), p); this.rui(0.2, 6000, q(0.2), p); break;
      case "explosion": this.rui(0.9, 900, q(0.8), p); this.tono(90, 25, 0.7, "sine", q(0.5), p); break;
      case "golpe": this.tono(300, 120, 0.08, "square", q(0.2), p); break;
      case "muerte": this.tono(260, 40, 0.5, "sawtooth", q(0.3), p); break;
      case "recoger": this.tono(520, 1040, 0.12, "triangle", q(0.25), p); break;
      case "vacio": this.tono(90, 70, 0.05, "square", q(0.2), p); break;
      case "salto": this.tono(200, 380, 0.12, "sine", q(0.18), p); break;
      case "aterrizar": this.rui(0.12, 500, q(0.25), p); break;
      case "puerta": this.rui(0.5, 400, q(0.3), p); this.tono(80, 50, 0.5, "sine", q(0.2), p); break;
      case "pad": this.tono(200, 900, 0.4, "triangle", q(0.35), p); break;
      case "paso": this.tono(400, 100, 0.8, "sine", q(0.2), p); this.rui(0.8, 600, q(0.2), p); break;
    }
  }
}
