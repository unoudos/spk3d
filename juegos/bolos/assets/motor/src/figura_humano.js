// Figura de combate con el humano de MakeHuman (CC0): misma interfaz que Soldado/Muneco
//   const f = new FiguraHumano({ color:"#d03a3a", mujer:true, pelo:"bob con flequillo", pcolor:"#4a2f1c" }) ; f.grupo ; f.anima(dt,{vel,suelo,vz,agacha,muerto}) ; f.dispara() ; f.golpe() ; f.tinte(c, flash)
// Lleva una escopeta apuntando (postura de hombro). Los datos (mh.json/mh.bin/pelo/) viven en assets/modelos/makehuman/. By @uno_u_dos
import * as THREE from "../vendor/three.module.js";
import { ASSETS } from "./rutas.js";
import { cargaHumano } from "./humano.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { clone } from "../vendor/SkeletonUtils.js";
import { Locomocion, VEL_ANIM } from "./locomocion.js";

// Las piernas y el balanceo de caderas salen de las animaciones de captura de movimiento del maniquí de Quaternius (UAL, CC0):
// se leen las direcciones de muslo/pierna/pie de ese esqueleto y se las damos al de MakeHuman (retargeting por direcciones).
let promUAL = null; const cargaUAL = () => (promUAL ||= new GLTFLoader().loadAsync(ASSETS + "modelos/quaternius_ual/ual.glb"));
const V = THREE.Vector3, Q = THREE.Quaternion;
const CADENA = (L) => [["upperleg01." + L, "DEF-thigh" + L, "lowerleg01." + L, "DEF-shin" + L], ["lowerleg01." + L, "DEF-shin" + L, "foot." + L, "DEF-foot" + L], ["foot." + L, "DEF-foot" + L, "toe2-1." + L, "DEF-toe" + L]];

let mc = null; const matcap = () => { if (mc) return mc; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(24, 20, 4, 32, 32, 34); r.addColorStop(0, "#ffffff"); r.addColorStop(0.6, "#c8ccd4"); r.addColorStop(1, "#5a6070"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); mc = new THREE.CanvasTexture(c); mc.colorSpace = THREE.SRGBColorSpace; return mc; };
let cola = Promise.resolve();                                         // se montan de uno en uno para no congelar la página
const TEZ = ["#e8c3a2", "#c98f64", "#8a5a3a", "#e6c29a"], PELOS = ["#2a1a10", "#4a2f1c", "#7a5230", "#1c1c1c", "#a8742c"];
const ESTILO_H = ["corto hombre 2", "pelo 5", "desgreñado", "flequillo recto", "shaggy"], ESTILO_M = ["bob con flequillo", "bob recto", "largo liso", "trenza francesa", "moño", "bob invertido con flequillo"];

export class FiguraHumano {
  constructor(ap = {}) {
    this.grupo = new THREE.Group(); this.estado = "quieto"; this.listo = false; this.muerto = false; this.flash = false; this.puntual = 0; this.tmuerte = 0; this.alto = 56 * (ap.escala || 1); this.color = ap.color || "#c24b3a"; this.ap = ap; this.agach = 1; this.loc = new Locomocion();
    cola = cola.then(() => this.monta()).catch((e) => console.warn("humano no cargado:", e));
  }
  async monta() {
    const ap = this.ap, n = ap.semilla ?? Math.floor(Math.random() * 1000), mujer = ap.mujer ?? (n % 2 === 0);
    const H = await cargaHumano(ASSETS + "modelos/makehuman/"); this.H = H;
    H.macro = { genero: mujer ? 0 : 1, edad: 0.5, african: 0, asian: 0, caucasian: 1, peso: ap.peso ?? 0.5, musculo: ap.musculo ?? 0.5 }; H.mod = mujer ? { "breast/size:menos|mas": 0.5 } : {}; H.alto = this.alto;
    if (ap.mangas) H.ropa.mangas = ap.mangas; if (ap.pantalonCorto) H.ropa.pantalon = "corto"; if (ap.zapatos) H.ropa.zapatos = ap.zapatos; H.colores.camiseta = this.color; H.colores.pantalon = ap.pantalon || "#2b303b"; if (ap.tela) H.ropa.t.camiseta = ap.tela; H.colores.zapatos = "#1c1c1c"; H.colores.piel = ap.piel || TEZ[n % TEZ.length];
    H.setMatcap(matcap()); H.ponOjo(ap.ojos || "#4a7ab0");
    const lista = mujer ? ESTILO_M : ESTILO_H; H.pelo = { e: ap.pelo && H.ESTILOS.includes(ap.pelo) ? ap.pelo : lista[Math.floor(n / 2) % lista.length], c: ap.pcolor || PELOS[(n >> 1) % PELOS.length] };
    H.aplica(); H.setArma(this.ap.arma || "escopeta"); if (ap.prendas) H.viste(ap.prendas); this.grupo.add(H.grupo); this.listo = true;
    try { await this.montaUAL(); } catch (e) { console.warn("animaciones UAL no cargadas:", e.message); }
  }
  async montaUAL() {
    const gltf = await cargaUAL(), m = clone(gltf.scene), H = this.H; this.ual = m; this.mixer = new THREE.AnimationMixer(m); this.act = {}; this.actual = null;
    for (const c of gltf.animations) this.act[c.name] = this.mixer.clipAction(c);
    const ub = {}; m.traverse((o) => { if (o.isBone) ub[o.name.replace(/\./g, "")] = o; }); this.ub = ub;
    const rw = (b) => { const p = new V(); for (let o = b; o && o.isBone; o = o.parent) p.add(o.position); return p; };          // posición en reposo (los huesos no tienen rotación de reposo)
    const lista = (cad) => { const o = []; for (const [a, ua, b, ub2] of cad) { const A = H.bones[a], B = H.bones[b]; if (A && B && ub[ua] && ub[ub2]) o.push({ A, a: ua, b: ub2, rest: rw(B).sub(rw(A)).normalize() }); } return o; };
    this.rt = [...lista(CADENA("L")), ...lista(CADENA("R"))];                                                                      // solo piernas (vivo)
    this.rtF = [...lista([["spine05", "DEF-hips", "spine01", "DEF-spine003"], ["spine01", "DEF-spine003", "head", "DEF-head"]]), ...lista(["L", "R"].flatMap((L) => [["upperarm01." + L, "DEF-upper_arm" + L, "lowerarm01." + L, "DEF-forearm" + L], ["lowerarm01." + L, "DEF-forearm" + L, "wrist." + L, "DEF-hand" + L]])), ...this.rt];   // cuerpo entero (muerto)
    const R = H.bones.root; this.raiz0 = R ? R.position.y : 0; this.rx0 = R ? R.position.x : 0; this.rz0 = R ? R.position.z : 0; this.k = (H.y1 - H.y0) / 1.8; this.hRef = null; this.pon("Idle_Loop"); this.mixer.update(0); m.updateMatrixWorld(true);
    const hb = ub["DEF-hips"]; this.pRef = hb.getWorldPosition(new V()); this.qRef = hb.getWorldQuaternion(new Q()); this.hRef = this.pRef.y;
  }
  pon(n, ts = 1, una = false) {
    const nueva = this.act && this.act[n]; if (!nueva) return; if (this.actual === n) { nueva.timeScale = ts; return; }
    const vieja = this.actual && this.act[this.actual]; this.actual = n; nueva.reset(); nueva.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); nueva.clampWhenFinished = una; nueva.play(); nueva.timeScale = ts; if (vieja) nueva.crossFadeFrom(vieja, 0.22, false);   // fundido: sin saltos entre animaciones if (vieja) nueva.crossFadeFrom(vieja, una ? 0.08 : 0.25, false);
  }
  accion(clip, ts = 1) {                                                  // un gesto de una vez (recoger, golpe, puñetazo…): accion("PickUp_Table")
    const a = this.act && this.act[clip]; if (!a) return; if (this.actual === clip) this.actual = null; this.acc = { clip, ts, t: a.getClip().duration / ts };
  }
  piernas(dt, st, vel) {                                                    // piernas y caderas (y cuerpo entero si muere) desde la animación de captura
    if (!this.rt || !this.rt.length) return false; const H = this.H, muerto = st === "muerto";
    if (muerto) this.pon("Death01", 3.2, true);
    else if (this.actual === "Death01") { this.act.Death01.stop(); this.actual = null; this.pon("Idle_Loop"); }   // sin stop() la caída sigue mezclándose y se levanta torcido
    if (muerto) { /* nada más: la animación de muerte manda */ }
    else if (st !== "salta" && st !== "cae" && this.aire) { this.aire = false; this.tAter = 0.3; }
    const A = this.ap.anim || {}, v = this.loc.v, ritmo = (n) => Math.max(0.6, Math.min(2.6, v / (/Walk/.test(n) ? VEL_ANIM.anda : VEL_ANIM.trota)));
    if (this.acc && (this.acc.t <= 0 || muerto || (st !== "quieto" && !/Hit|Punch/.test(this.acc.clip)))) this.acc = null;
    if (this.acc) { this.acc.t -= dt; this.pon(this.acc.clip, this.acc.ts, true); }
    else if (!muerto && this.tAter > 0) { this.tAter -= dt; this.pon("Jump_Land", 1.3, true); }
    else if (muerto) { }
    else if (st === "quieto") this.pon(A.quieto || "Idle_Loop"); else if (st === "anda" || st === "corre") { let [n, ts] = this.loc.clip(); if (A[st]) { n = A[st]; ts = ritmo(n); } this.pon(n, this.atras ? -ts : ts); if (this.act[n]) this.act[n].timeScale = this.atras ? -ts : ts; }
    else if (st === "salta" || st === "cae") { if (!this.aire) { this.aire = true; this.tAire = 0; } this.tAire += dt; if (st === "salta" && this.tAire < 0.25) this.pon("Jump_Start", 1, true); else this.pon("Jump_Loop"); }
    else if (st === "agacha") { const [n, ts] = this.loc.clip(true); this.pon(n, ts); }
    this.mixer.update(dt); this.ual.updateMatrixWorld(true);
    const pa = new V(), pb = new V(), d = new V(), wq = {}, R = H.bones.root, hb = this.ub["DEF-hips"];
    const qn = hb.getWorldQuaternion(new Q()), dq = muerto ? qn.multiply(this.qRef.clone().invert()) : new Q(); wq.root = dq;
    const entero = muerto || !H.arma;                                          // sin arma, brazos, espalda y cabeza también salen de la captura
    for (const r of (entero ? this.rtF : this.rt)) {
      this.ub[r.a].getWorldPosition(pa); this.ub[r.b].getWorldPosition(pb); d.copy(pb).sub(pa).normalize();
      const w = new Q().setFromUnitVectors(r.rest, d); wq[r.A.name] = w;
      let pw = wq.root; for (let o = r.A.parent; o && o.isBone; o = o.parent) if (wq[o.name]) { pw = wq[o.name]; break; }
      r.A.quaternion.copy(pw.clone().invert().multiply(w));
    }
    const pp = hb.getWorldPosition(pa); if (R) { R.quaternion.copy(dq); R.position.set(this.rx0 + (muerto ? (pp.x - this.pRef.x) * this.k : 0), this.raiz0 + (pp.y - this.hRef) * this.k, this.rz0 + (muerto ? (pp.z - this.pRef.z) * this.k : 0)); }
    return true;
  }
  suelta() {                                                              // al morir el arma se suelta de la mano y cae al suelo
    const G = this.H.armaG; if (!G || !G.parent) return; this.H.arma = ""; this.grupo.attach(G); this.libre = true; this.gv = new V((Math.random() - 0.5) * 30, 40, -(30 + Math.random() * 40)); this.gw = new V(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 8 - 4); this.gSuelo = false;
  }
  cae(dt) {
    const G = this.H.armaG; if (!this.libre || !G) return;
    if (!this.gSuelo) {
      this.gv.y -= 800 * dt; G.position.addScaledVector(this.gv, dt); G.rotateX(this.gw.x * dt); G.rotateY(this.gw.y * dt); G.rotateZ(this.gw.z * dt);
      if (G.position.y <= 2 && this.gv.y < 0) { G.position.y = 2; this.gSuelo = true; }
    } else {                                                              // en el suelo: queda tumbada de lado, apuntando adonde cayó
      const d = new V(0, 0, 1).applyQuaternion(G.quaternion), yaw = Math.atan2(d.x, d.z), f = new Q().setFromEuler(new THREE.Euler(0, yaw, Math.PI / 2, "YXZ"));
      G.quaternion.slerp(f, Math.min(1, dt * 8)); G.position.y += (2 - G.position.y) * Math.min(1, dt * 10);
    }
  }
  una(t) { this.puntual = t; }
  dispara() {                                                             // retroceso al disparar; la escopeta se bombea y la pistola se recarga cada 8 tiros
    const fx = this.H && this.H.fx; if (!fx || this.muerto || fx.rl >= 0) return; fx.retro = 1; if (this.H.ag) this.H.ag.alza = 0.9; this.tiros = (this.tiros || 0) + 1;
    if ((this.ap.arma || "escopeta") === "pistola") { if (this.tiros % 8 === 0) fx.rl = 0; } else fx.p = 0;
  }
  recarga() { const fx = this.H && this.H.fx; if (fx && fx.rl < 0) fx.rl = 0; }
  golpe() { }
  tinte(c, flash = false) { this.flash = flash; }                          // render.js lo llama al recibir un impacto; sin él se rompía el fotograma entero (el juego "se paraba")
  rueda() { }
  arma() { }                                                              // la escopeta ya va en la mano
  anima(dt, e = {}) {
    dt = Math.min(dt, 0.05); const vel = e.vel || 0, suelo = e.suelo !== false;
    const lo = this.loc.actualiza(dt, vel);                              // velocidad suavizada + histéresis (sin parpadeos andar/correr)
    this.estado = this.muerto ? "muerto" : !suelo ? ((e.vz || 0) > 40 ? "salta" : "cae") : e.agacha ? "agacha" : lo;
    if (e.muerto && !this.muerto) { this.muerto = true; if (this.listo) this.suelta(); } else if (!e.muerto && this.muerto) { this.muerto = false; this.tmuerte = 0; if (this.listo) { this.libre = false; this.H.setArma(this.ap.arma || "escopeta"); } }
    this.atras = !!e.atras;
    if (!this.listo) return this.estado;
    const fx = this.H.fx; if (fx) { if (this.muerto) { fx.retro = 0; fx.p = -1; fx.rl = -1; } else { fx.retro = Math.max(0, fx.retro - dt * 9); if (fx.p >= 0) { fx.p += dt / 0.45; if (fx.p > 1) fx.p = -1; } if (fx.rl >= 0) { fx.rl += dt / 1.6; if (fx.rl > 1) fx.rl = -1; } } }
    const fin = this.muerto ? 1 : 0; this.tmuerte += (fin - this.tmuerte) * Math.min(1, dt * 12);
    const g = this.H.grupo, real = this.rt && this.rt.length && this.act && this.act.Death01; if (!real) { g.rotation.x = -this.tmuerte * Math.PI / 2; g.position.y = this.tmuerte * 6; }        // cae de espaldas
    const ob = this.estado === "agacha" && !this.rt ? 0.72 : 1; this.agach += (ob - this.agach) * Math.min(1, dt * 12); g.scale.y = this.agach;
    this.H.armaDespues = true; this.H.pose(dt, !this.muerto && this.loc.v > 18 ? 1 : 0, false); this.piernas(dt, this.estado, vel); if (!this.muerto && this.H.arma) { const ag = this.H.ag; if (ag) { ag.apunta = e.pitch || 0; ag.bajaObj = this.estado === "anda" ? 0.35 : this.estado === "corre" ? 0.7 : 0; ag.bajaTick(dt); } this.H.aplicaArma(dt); } this.cae(dt);
    return this.estado;
  }
}
