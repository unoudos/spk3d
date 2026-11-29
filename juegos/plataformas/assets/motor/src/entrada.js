import { cargaPerfil, lee as leeMando, primerMando } from "./mando.js";
// Entrada: teclado, ratón (bloqueo de puntero), táctil (dos palancas + botones), mando y giroscopio. Solo produce valores; no sabe de cámaras.
export class Entrada {
  constructor(el) {
    this.el = el; this.k = new Set(); this.mx = 0; this.my = 0; this.dx = 0; this.dy = 0; this.fuego = false; this.salto = false; this.pulso = false; this.sube = 0; this.arma = 0; this.tecla = null;
    this.ptr = { x: innerWidth / 2, y: innerHeight / 2 }; this.stickA = { x: 0, y: 0, on: false }; this.tactil = false; this.gyro = false; this.gy = null; this.gyroK = 8; this.sens = 0.0022; this.pad = null; this.usa = false; this.perfil = cargaPerfil(); this._pe = {}; addEventListener("storage", () => { this.perfil = cargaPerfil(); });
    addEventListener("keydown", (e) => this.tecla_(e, true)); addEventListener("keyup", (e) => this.tecla_(e, false));
    el.addEventListener("mousedown", (e) => { if (e.button === 0) { this.fuego = true; if (this.bloquea && document.pointerLockElement !== el) el.requestPointerLock && el.requestPointerLock(); } });
    addEventListener("mouseup", (e) => { if (e.button === 0) this.fuego = false; });
    addEventListener("mousemove", (e) => { this.ptr.x = e.clientX; this.ptr.y = e.clientY; if (document.pointerLockElement === el) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener("wheel", (e) => { this.arma += e.deltaY > 0 ? 1 : -1; }, { passive: true });
    addEventListener("contextmenu", (e) => e.preventDefault());
    this.bloquea = true; this.ui();
  }
  tecla_(e, d) {
    const c = e.code; if (["Space", "ArrowUp", "ArrowDown", "Tab"].includes(c)) e.preventDefault();
    if (d) { if (!this.k.has(c)) { const dir = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] }[c]; if (dir) { const ahora = performance.now(); if (this.ult && this.ult.c === c && ahora - this.ult.t < 260) { this.esq = { f: dir[0], s: dir[1] }; this.ult = null; } else this.ult = { c, t: ahora }; } if (c === "Space") this.pulso = true; if (/^Digit[1-5]$/.test(c)) this.tecla = +c[5] - 1; if (c === "KeyE" || c === "Enter") this.usa = true; if (c === "KeyF") this.fl = true; } this.k.add(c); } else this.k.delete(c);
  }
  ui() {                                                              // controles táctiles: se crean al primer toque
    const css = document.createElement("style"); css.textContent = `.tz{position:fixed;touch-action:none;z-index:5}.tz .b{position:absolute;border-radius:50%;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.35)}.tb{position:fixed;z-index:6;width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.4);color:#fff;font:700 13px system-ui;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none}`; document.head.appendChild(css);
    const mk = (cls, st) => { const d = document.createElement("div"); d.className = cls; Object.assign(d.style, st); document.body.appendChild(d); d.style.display = "none"; return d; };
    this.zi = mk("tz", { left: 0, bottom: 0, width: "50%", height: "70%" }); this.zd = mk("tz", { right: 0, bottom: 0, width: "50%", height: "70%" });
    this.bS = mk("tb", { right: "22px", bottom: "190px" }); this.bS.textContent = "SALTA"; this.bA = mk("tb", { right: "100px", bottom: "230px", width: "50px", height: "50px" }); this.bA.textContent = "ARMA"; this.bU = mk("tb", { right: "100px", bottom: "300px", width: "50px", height: "50px" }); this.bU.textContent = "USAR"; this.bF = mk("tb", { right: "22px", bottom: "110px", width: "72px", height: "72px", background: "rgba(255,80,60,.3)" }); this.bF.textContent = "FUEGO"; this.bE = mk("tb", { right: "22px", bottom: "280px", width: "50px", height: "50px" }); this.bE.textContent = "ESQ.";
    this.pal = (z, cb, fin) => { let id = null, ox = 0, oy = 0; z.addEventListener("touchstart", (e) => { const t = e.changedTouches[0]; if (id === null) { id = t.identifier; ox = t.clientX; oy = t.clientY; } e.preventDefault(); }, { passive: false });
      z.addEventListener("touchmove", (e) => { for (const t of e.changedTouches) if (t.identifier === id) cb(t.clientX - ox, t.clientY - oy, t); e.preventDefault(); }, { passive: false });
      const f = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; fin(); } }; z.addEventListener("touchend", f); z.addEventListener("touchcancel", f); };
    this.pal(this.zi, (x, y) => { const m = Math.hypot(x, y), k = Math.min(1, m / 60) / (m || 1); this.mx = x * k; this.my = -y * k; }, () => { this.mx = this.my = 0; });
    // Dibujo de los mandos: el joystick (base + bola) sale donde pones el dedo izquierdo y vuelve a su sitio al soltar; el anillo azul sigue al dedo derecho
    const mkv = (sz, css) => { const d = document.createElement("div"); d.style.cssText = `position:fixed;z-index:4;pointer-events:none;border-radius:50%;width:${sz}px;height:${sz}px;display:none;box-sizing:border-box;${css}`; document.body.appendChild(d); return d; };
    this.vb = mkv(120, "border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12)"); this.vk = mkv(54, "background:rgba(255,255,255,.4);border:2px solid rgba(255,255,255,.65)"); this.vr = mkv(84, "border:2px solid rgba(120,220,255,.55);background:rgba(120,220,255,.12)");
    const cen = (d, x, y) => { const w = parseFloat(d.style.width) / 2; d.style.left = x - w + "px"; d.style.top = y - w + "px"; };
    this.joyIdle = () => { this.jx = 100; this.jy = innerHeight - 100; cen(this.vb, this.jx, this.jy); cen(this.vk, this.jx, this.jy); this.vb.style.opacity = this.vk.style.opacity = ".55"; };
    this.joyIdle(); addEventListener("resize", () => { if (!this.jOn) this.joyIdle(); });
    { let id = null;
      this.zi.addEventListener("touchstart", (e) => { if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; this.jOn = true; this.jx = t.clientX; this.jy = t.clientY; cen(this.vb, this.jx, this.jy); cen(this.vk, this.jx, this.jy); this.vb.style.opacity = this.vk.style.opacity = "1"; }, { passive: true });
      this.zi.addEventListener("touchmove", (e) => { for (const t of e.changedTouches) if (t.identifier === id) { let x = t.clientX - this.jx, y = t.clientY - this.jy; const m = Math.hypot(x, y) || 1, k = Math.min(1, 60 / m); cen(this.vk, this.jx + x * k, this.jy + y * k); } }, { passive: true });
      const f = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; this.jOn = false; this.joyIdle(); } }; this.zi.addEventListener("touchend", f); this.zi.addEventListener("touchcancel", f); }
    let lx = null, ly = null, ap = 0, idD = null;                       // zona de mirar: sigue SOLO el dedo que empezó en ella (con dos manos no se mezclan)
    this.zd.addEventListener("touchstart", (e) => { if (idD !== null) return; const t = e.changedTouches[0]; idD = t.identifier; lx = t.clientX; ly = t.clientY; ap = performance.now(); cen(this.vr, lx, ly); this.vr.style.display = "block"; e.preventDefault(); }, { passive: false });
    this.zd.addEventListener("touchmove", (e) => { for (const t of e.changedTouches) if (t.identifier === idD) { const ddx = Math.max(-120, Math.min(120, t.clientX - lx)), ddy = Math.max(-120, Math.min(120, t.clientY - ly)); this.dx += ddx * 3.6; this.dy += ddy * 3.6; this.stickA = { x: t.clientX - lx, y: t.clientY - ly, on: true }; lx = t.clientX; ly = t.clientY; cen(this.vr, lx, ly); } e.preventDefault(); }, { passive: false });
    const finD = (e) => { for (const t of e.changedTouches) if (t.identifier === idD) { idD = null; this.stickA.on = false; this.vr.style.display = "none"; } }; this.zd.addEventListener("touchend", finD); this.zd.addEventListener("touchcancel", finD);
    const bt = (b, d, u) => { b.addEventListener("touchstart", (e) => { d(); e.preventDefault(); }, { passive: false }); b.addEventListener("touchend", (e) => { u && u(); e.preventDefault(); }, { passive: false }); };
    bt(this.bS, () => { this.pulso = true; this.salto = true; }, () => { this.salto = false; }); bt(this.bA, () => { this.arma++; }); bt(this.bU, () => { this.usa = true; }); bt(this.bF, () => { this.fuego = true; }, () => { this.fuego = false; }); bt(this.bE, () => { const l = Math.hypot(this.mx, this.my); this.esq = l > 0.2 ? { f: this.my / l, s: this.mx / l } : { f: 0, s: 1 }; });
    addEventListener("touchstart", () => this.activaTactil(), { once: true, passive: true });
    if (matchMedia("(pointer:coarse)").matches || "ontouchstart" in window) this.activaTactil();                    // en móvil los mandos se ven desde el principio
    // Pantalla completa apaisada: se intenta en cada toque/clic hasta que el navegador la concede (necesita un gesto del usuario)
    const pc = () => { if (document.fullscreenElement || document.webkitFullscreenElement || !this.tactil) return; this.pantallaCompleta(); };
    for (const ev of ["fullscreenchange", "webkitfullscreenchange", "orientationchange", "resize"]) addEventListener(ev, () => setTimeout(() => this.reiniciaGiro(), 250));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.reiniciaGiro(); });
    addEventListener("touchend", pc, { passive: true }); addEventListener("pointerup", pc); addEventListener("click", pc);
  }
  pantallaCompleta() {
    const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const ahora = performance.now(); if (ahora - (this.pcT || 0) < 700) return; this.pcT = ahora;           // un solo intento por gesto (touchend + pointerup + click llegan juntos)
    const avisa = (m) => dispatchEvent(new CustomEvent("pcfallo", { detail: m }));
    if (!f) return avisa("este navegador no ofrece pantalla completa");
    try { const p = f.call(d); if (p && p.then) p.then(() => { try { screen.orientation.lock("landscape").catch((x) => avisa("giro: " + x.message)); } catch (x) { avisa("giro: " + x.message); } }).catch((x) => avisa("pantalla completa: " + (x && x.message))); } catch (x) { avisa("pantalla completa: " + x.message); }
  }
  activaTactil() { if (this.tactil) return; this.tactil = true; this.vb.style.display = this.vk.style.display = "block"; for (const d of [this.zi, this.zd, this.bS, this.bA, this.bU, this.bF, this.bE]) d.style.display = d === this.zi || d === this.zd ? "block" : "flex"; }
  // Giroscopio: usa la velocidad de giro (devicemotion) y la gravedad para separar "girar a los lados" (eje vertical del mundo) de
  // "mirar arriba/abajo" (eje horizontal de la pantalla). Vale en vertical y apaisado y sin deriva. Si no llegan datos, avisa.
  desactivaGiro() { if (this.gyroH) removeEventListener("devicemotion", this.gyroH); this.gyroH = null; this.gyro = false; this.dx = this.dy = 0; }
  // Chrome (Android) puede dejar de enviar devicemotion al cambiar de pantalla completa, de orientación o al tocar la pantalla (p. ej. al cerrar un cartel).
  // Se vuelve a enganchar el escuchador cuando pasa algo de eso y, por si acaso, cuando llevan más de 0,6 s sin llegar datos.
  reiniciaGiro() { if (!this.gyroH) return; removeEventListener("devicemotion", this.gyroH); addEventListener("devicemotion", this.gyroH); this.gyroT = performance.now(); this.gyroR = this.gyroT; this.gyroN = (this.gyroN || 0) + 1; }
  async activaGiro() {
    if (this.gyro) return true;
    try {
      const iOS = !!(window.DeviceMotionEvent && DeviceMotionEvent.requestPermission);
      if (iOS) { if ((await DeviceMotionEvent.requestPermission()) !== "granted") return false; if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission().catch(() => {}); }
      if (!window.DeviceMotionEvent) return false;
      let u = null, t0 = 0; this.gyroDatos = 0;
      this.gyroH = (e) => {
        const r = e.rotationRate, a = e.accelerationIncludingGravity; if (!r || r.alpha == null || !a || a.x == null) return;
        const now = performance.now(), dt = t0 && now - t0 < 500 ? Math.min(0.1, (now - t0) / 1000) : 0; t0 = now; this.gyroT = now; this.gyroDatos++; if (!dt) return;
        const g = Math.hypot(a.x, a.y, a.z) || 1, k = iOS ? -1 : 1, n = [k * a.x / g, k * a.y / g, k * a.z / g];       // "arriba" del mundo en ejes del móvil
        u = u ? [u[0] + (n[0] - u[0]) * 0.15, u[1] + (n[1] - u[1]) * 0.15, u[2] + (n[2] - u[2]) * 0.15] : n; const l = Math.hypot(...u) || 1, up = [u[0] / l, u[1] / l, u[2] / l];
        const w = [r.beta, r.gamma, r.alpha];                                                                          // velocidad de giro en x, y, z (º/s)
        const yaw = (w[0] * up[0] + w[1] * up[1] + w[2] * up[2]) * dt;                                                 // º girados a la izquierda
        const ve = [0, 0, -1], rd = [ve[1] * up[2] - ve[2] * up[1], ve[2] * up[0] - ve[0] * up[2], ve[0] * up[1] - ve[1] * up[0]], lr = Math.hypot(...rd);   // derecha del mundo (ve × up)
        let pit = 0; if (lr > 0.25) pit = ((w[0] * rd[0] + w[1] * rd[1] + w[2] * rd[2]) / lr) * dt;                      // º girados hacia arriba
        this.dx += -yaw * this.gyroK; this.dy += -pit * this.gyroK;
      }; addEventListener("devicemotion", this.gyroH); this.gyroT = performance.now();
      this.gyro = true; setTimeout(() => { if (!this.gyroDatos) this.gyro = false; }, 1500); return true;
    } catch (e) { return false; }
  }
  // lee el estado actual; consume movimiento de ratón
  lee() {
    if (this.gyroH) { const ahora = performance.now(); if (ahora - (this.gyroT || 0) > 600 && ahora - (this.gyroR || 0) > 1000) this.reiniciaGiro(); }   // vigilante: si el giroscopio se calla, se reengancha
    const K = this.k; let mx = this.mx, my = this.my;
    if (K.has("KeyW") || K.has("ArrowUp")) my += 1; if (K.has("KeyS") || K.has("ArrowDown")) my -= 1; if (K.has("KeyD")) mx += 1; if (K.has("KeyA")) mx -= 1;
    const gp = primerMando(); let fuego = this.fuego, salto = this.salto || K.has("Space"), sube = (K.has("Space") ? 1 : 0) + (K.has("ShiftLeft") ? -1 : 0), ax = 0, ay = 0, dx = this.dx, dy = this.dy, arma = this.arma, padBaja = false;
    { const L = leeMando(gp, this.perfil), B = L.b, bor = (k, v) => { const r = v && !this._pe[k]; this._pe[k] = v; return r; };   // bor = flanco de subida (una vez por pulsación)
      mx += L.mx; my += L.my; ax = L.ax; ay = L.ay; dx += ax * L.sensX; dy += ay * L.sensY; fuego = fuego || B.fuego; salto = salto || B.salto; padBaja = B.agacharse; if (B.subir) sube += 1;
      if (bor("arma", B.arma)) arma++; if (bor("armaPrev", B.armaPrev)) arma--; if (bor("usar", B.usar)) this.usa = true; if (bor("volar", B.volar)) this.fl = true;
      if (bor("esquiva", B.esquiva)) { const l = Math.hypot(L.mx, L.my); this.esq = l > 0.2 ? { f: L.my / l, s: L.mx / l } : { f: 0, s: 1 }; }
      if (!this._ps && salto) this.pulso = true; this._ps = salto; }
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    const r = { mx, my, dx: dx * this.sens, dy: dy * this.sens, fuego, salto, pulso: this.pulso, sube, arma: arma, baja: padBaja || K.has("KeyC") || K.has("ShiftLeft") || K.has("ControlLeft"), vuela: this.fl, tecla: this.tecla, ptr: this.ptr, stick: this.stickA.on ? this.stickA : gp && (ax || ay) ? { x: ax, y: ay, on: true } : { x: 0, y: 0, on: false }, usa: this.usa, esq: this.esq || null };
    this.esq = null; this.dx = this.dy = 0; this.pulso = false; this.arma = 0; this.tecla = null; this.usa = false; this.fl = false; return r;
  }
}
