// Personajes de modelo glTF (Kenney «Blocky Characters», CC0) con la misma interfaz que Muneco:
//   const f = creaFigura({ modelo: "kenney:a" }) ; f.grupo ; f.anima(dt, { vel, suelo, vz, agacha }) ; f.estado
// Trae idle / walk / sprint; salto, caída y agacharse se hacen moviendo las piezas por código.
import { ASSETS } from "./rutas.js";
import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { clone } from "../vendor/SkeletonUtils.js";
import { Muneco } from "./muneco.js";
import { Soldado } from "./soldado.js";
import { FiguraHumano } from "./figura_humano.js";
import { Locomocion } from "./locomocion.js";

export const MODELOS_KENNEY = "abcdefghijklmnopqr".split("");
const BASE = ASSETS + "modelos/kenney_blocky/";
const cargador = new GLTFLoader(), cache = new Map();
const carga = (letra) => { if (!cache.has(letra)) cache.set(letra, cargador.loadAsync(`${BASE}character-${letra}.glb`)); return cache.get(letra); };
const ESCALA = 27;                                              // el modelo mide ~2.3 unidades; el juego usa ~60

export class ModeloGLB {
  constructor(letra = "a", escala = 1, color = null) {
    this.color = color;
    this.loc = new Locomocion(); this.grupo = new THREE.Group(); this.estado = "quieto"; this.listo = false; this.escala = escala; this.t = 0; this.act = {}; this.actual = null;
    carga(letra).then((gltf) => this.monta(gltf)).catch((e) => console.warn("modelo no cargado:", e.message));
  }
  monta(gltf) {
    const m = clone(gltf.scene); m.scale.setScalar(ESCALA * this.escala); m.rotation.y = Math.PI;       // el modelo mira a +z; el juego a -z
    m.traverse((o) => { if (o.isMesh) { const t = o.material.map; if (t) { t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; } o.material = new THREE.MeshBasicMaterial({ map: t, color: this.color || 0xffffff }); } });
    this.modelo = m; this.grupo.add(m);
    this.parte = {}; m.traverse((o) => { if (["leg-left", "leg-right", "arm-left", "arm-right", "torso", "head", "root"].includes(o.name)) this.parte[o.name] = o; });
    this.mixer = new THREE.AnimationMixer(m);
    for (const c of gltf.animations) this.act[c.name] = this.mixer.clipAction(c);
    this.base = {}; for (const k in this.parte) this.base[k] = { r: this.parte[k].rotation.clone(), p: this.parte[k].position.clone() };
    this.listo = true;
  }
  pon(nombre, ts = 1) {
    if (this.actual === nombre) { if (this.act[nombre]) this.act[nombre].timeScale = ts; return; }
    const nueva = this.act[nombre], vieja = this.actual && this.act[this.actual]; this.actual = nombre;
    if (nueva) { nueva.reset().play(); nueva.timeScale = ts; if (vieja) nueva.crossFadeFrom(vieja, 0.2, false); }
    else if (vieja) vieja.fadeOut(0.15);
  }
  anima(dt, e = {}) {
    dt = Math.min(dt, 0.05); const vel = e.vel || 0, suelo = e.suelo !== false;
    const lo = this.loc.actualiza(dt, vel), vs = this.loc.v;            // velocidad suavizada + histéresis
    this.estado = !suelo ? ((e.vz || 0) > 40 ? "salta" : "cae") : e.agacha ? "agacha" : lo;
    if (!this.listo) return this.estado; this.t += dt; const P = this.parte, B = this.base, s = this.estado;
    if (s === "quieto") this.pon("idle", 1); else if (s === "anda") this.pon("walk", Math.max(0.6, Math.min(1.6, vs / 90))); else if (s === "corre") this.pon("sprint", Math.max(0.8, Math.min(1.4, vs / 230)));
    const proc = s === "salta" || s === "cae" || s === "agacha";
    if (proc) { if (this.actual && this.act[this.actual]) this.act[this.actual].stop(); this.actual = null; this.eraProc = true; }
    else { if (this.eraProc) { for (const k in P) { P[k].rotation.copy(B[k].r); P[k].position.copy(B[k].p); } this.eraProc = false; } this.mixer.update(dt); }
    if (proc) {
      for (const k in P) { P[k].rotation.copy(B[k].r); P[k].position.copy(B[k].p); }
      const w = Math.sin(this.t * 16);
      if (s === "salta") { P["leg-left"].rotation.x = -0.8; P["leg-right"].rotation.x = 0.35; P["arm-left"].rotation.x = -2.5; P["arm-right"].rotation.x = -2.5; }
      else if (s === "cae") { P["leg-left"].rotation.x = -0.25 + 0.25 * w; P["leg-right"].rotation.x = 0.15 - 0.25 * w; P["arm-left"].rotation.z = -1.5; P["arm-right"].rotation.z = 1.5; P["arm-left"].rotation.x = 0.5 * w; P["arm-right"].rotation.x = -0.5 * w; }
      else { P.torso.rotation.x = -0.35; P.head.rotation.x = 0.3; P["leg-left"].rotation.x = -1.1; P["leg-right"].rotation.x = -1.1; P["arm-left"].rotation.x = -0.9; P["arm-right"].rotation.x = -0.9; }
    }
    const alto = s === "agacha" ? 0.68 : 1; this.modelo.scale.y += (ESCALA * this.escala * alto - this.modelo.scale.y) * Math.min(1, dt * 14);
    return s;
  }
}

// Fábrica: apariencia.modelo = "kenney:a".."kenney:r" → modelo glTF; si no, el muñeco paramétrico.
// apariencia.modelo = "soldado" (+ ap.color) → maniquí esquelético con animaciones de combate (Quaternius, CC0).
export function creaFigura(ap = {}) {
  if (ap && ap.modelo === "humano") return new FiguraHumano(ap);
  if (ap && ap.modelo === "soldado") return new Soldado(ap.color || "#c24b3a", ap.escala || 1, ap);
  const m = ap && typeof ap.modelo === "string" && ap.modelo.match(/^kenney:([a-r])$/);
  return m ? new ModeloGLB(m[1], ap.escala || 1, ap.color) : new Muneco(ap);
}
