// Soldado: maniquí esquelético de Quaternius («Universal Animation Library», CC0) con animaciones de andar, correr, saltar,
// agacharse, disparar, recibir un golpe, rodar (esquiva) y morir. Misma interfaz que Muneco/ModeloGLB:
//   const s = new Soldado("#d03a3a", 1, { arma:"escopeta"|"pistola", mujer:false, origen:"Europeo", estilo:"corto" }) ;
//   s.grupo ; s.anima(dt, { vel, suelo, vz, agacha, muerto }) ; s.dispara() ; s.golpe() ; s.rueda() ; s.setArma("pistola")
// Reutiliza lo aprendido con el humano: arma agarrada con IK de dos manos y dedos cerrados (agarre.js), ropa con texturas (ropa.js),
// cara y pelo (persona.js), aterrizaje tras el salto, agacharse con el arma y soltar el arma al morir.
import { ASSETS } from "./rutas.js";
import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { clone } from "../vendor/SkeletonUtils.js";
import { hazModelo } from "./objeto3d.js";
import { Agarre } from "./agarre.js";
import { Prendas } from "./prendas.js";
import { aplicaRopa, ROPA0 } from "./ropa.js";
import { poneCara, ORIGENES, PERSONA0, ESTILOS, PELOS_REAL, cargaPelosReal } from "./persona.js";
import { Locomocion } from "./locomocion.js";

const URL_GLB = ASSETS + "modelos/quaternius_ual/ual.glb";
let promesa = null; const carga = () => (promesa ||= new GLTFLoader().loadAsync(URL_GLB));
// "matcap" generado: da volumen (luz arriba a la izquierda) sin luces en la escena
let matcap = null; const mate = () => { if (matcap) return matcap; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(24, 20, 4, 32, 32, 34); r.addColorStop(0, "#ffffff"); r.addColorStop(0.55, "#b8b8b8"); r.addColorStop(1, "#4a4a4a"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); matcap = new THREE.CanvasTexture(c); matcap.colorSpace = THREE.SRGBColorSpace; return matcap; };
export const ALTO_MANIQUI = 1.8;                                  // el maniquí mide ~1.8 m; el juego usa ALTO = 56 unidades
const V = THREE.Vector3, Q = THREE.Quaternion;
const PELOS = ["#2a1a10", "#4a2f1c", "#7a5230", "#1c1c1c", "#a8742c"], TEZ = ["#e8c3a2", "#c98f64", "#8a5a3a", "#e6c29a"];

export class Soldado {
  constructor(color = "#c24b3a", escala = 1, ap = {}) {
    this.grupo = new THREE.Group(); this.estado = "quieto"; this.listo = false; this.escala = escala; this.color = new THREE.Color(color); this.act = {}; this.actual = null; this.puntual = 0; this.muerto = false; this.flash = false;
    this.ap = ap; this.loc = new Locomocion(); this.armaTipo = ap.arma || ""; this.tAter = 0; this.aire = false; this.libre = false;
    carga().then((g) => this.monta(g)).catch((e) => console.warn("soldado no cargado:", e.message));
  }
  monta(gltf) {
    const ap = this.ap, m = clone(gltf.scene); this.modelo = m; this.mats = [];
    const n = ap.semilla ?? Math.floor(Math.random() * 1000), mujer = ap.mujer ?? false, M = mate();
    m.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; if (ap.ropa === false) { o.material = new THREE.MeshMatcapMaterial({ color: this.color.clone(), matcap: M }); this.mats.push(o.material); } } });
    if (ap.ropa !== false) this.vistete(ap.ropa);
    if (ap.cara !== false) {
      const O = ORIGENES[ap.origen || "Europeo"] || ORIGENES["Europeo"], P = { ...PERSONA0, ...O, genero: mujer ? "mujer" : "hombre", estilo: ap.estilo || (mujer ? "largo" : "corto"), pelo: ap.pcolor || O.pelo || PELOS[n % PELOS.length], piel: ap.piel || O.piel || TEZ[n % TEZ.length] };
      try { poneCara(m, P, M); } catch (e) { console.warn("cara no puesta:", e.message); }
      if (P.estilo && !ESTILOS.includes(P.estilo)) cargaPelosReal().then(() => { if (PELOS_REAL[P.estilo]) try { poneCara(m, P, M); } catch (e) {} });   // peinado real de MakeHuman (si está en assets/modelos/pelo_rig)
    }
    const caja = new THREE.Box3().setFromObject(m), h = caja.max.y - caja.min.y || 1.8; m.scale.setScalar(56 * this.escala / h); m.position.y = -caja.min.y * m.scale.y; { const pw = (0.82 + 0.36 * (ap.peso ?? 0.5)) * (mujer ? 0.9 : 1.03); m.scale.x *= pw; m.scale.z *= pw; }   // físico: delgado ↔ corpulento (+ proporción por sexo)
    m.rotation.y = Math.PI;                                        // el modelo mira a +z; el juego a -z
    this.grupo.add(m); this.mixer = new THREE.AnimationMixer(m); this.mixer.addEventListener("finished", () => { this.puntual = 0; });
    for (const c of gltf.animations) this.act[c.name] = this.mixer.clipAction(c);
    this.ag = new Agarre(m, M); this.ag.setArma(this.armaTipo);
    this.pr = new Prendas(m, M, { mapa: "ual" }); if (ap.prendas) this.pr.viste(ap.prendas);   // casco, gorra, gafas, chaleco, mochila, cinturon
    this.listo = true; if (this.armaPend) this.arma(this.armaPend);
  }
  // ropa con texturas; la camiseta lleva el color del equipo
  vistete(ropa) {
    const R = { ...ROPA0, mangas: "larga", ...(ropa || {}) }; R.camiseta = { ...R.camiseta, c: this.color.getStyle() }; if (this.ap.piel) R.piel = this.ap.piel;
    aplicaRopa(this.modelo, R, mate()); this.mats = []; this.modelo.traverse((o) => { if (o.isSkinnedMesh && Array.isArray(o.material)) for (const q of o.material) if (!this.mats.includes(q)) this.mats.push(q); });
  }
  // Arma procedural con agarre a dos manos ("escopeta" | "pistola" | ""), o un objeto de kit en la mano derecha (ref tipo "blaster:blaster-h", ver arma())
  setArma(t) { this.armaTipo = t || ""; if (!this.listo) return; this.libre = false; this.ag.setArma(this.armaTipo); this.kit = false; if (this.armaTipo && this.armaObj) { this.armaObj.parent?.remove(this.armaObj); this.armaObj = null; this.armaRef = null; } }
  // Pone un arma (ref de objeto3d, p. ej. "blaster:blaster-h") en la mano derecha. Se puede llamar antes de que cargue el modelo.
  arma(ref) {
    this.armaPend = ref; if (!this.listo || this.armaRef === ref) return;
    this.armaRef = ref; if (this.armaObj) this.armaObj.parent?.remove(this.armaObj);
    const g = hazModelo(ref, 0.8, { flota: false }), w = new THREE.Group(); w.add(g); w.userData.g = g; this.armaObj = w;
    this.kit = true; if (!this.armaTipo) this.armaTipo = "escopeta"; this.ag.setArma(this.armaTipo); this.ocultaProc();   // el modelo del kit va en el marco del agarre (como la escopeta procedural): culata en el hombro, mano izquierda en el guardamanos
    this.ag.armaG.add(w);
  }
  // Ajusta el modelo del kit al marco del agarre cuando ya ha cargado: cañón hacia +z, longitud de escopeta, culata en el hombro
  ajustaKit() {
    const w = this.armaObj, g = w && w.userData.g; if (!g || !g.userData.listo || w.userData.ok) return;
    w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); w.position.set(0, 0, 0); this.modelo.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), B = new THREE.Box3(), t = new THREE.Box3();
    g.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(inv.clone().multiply(o.matrixWorld)); B.union(t); } });
    if (B.isEmpty()) return;
    const L = B.max.z - B.min.z, k = 1.1 / L, c = B.getCenter(new THREE.Vector3());
    w.rotation.y = Math.PI; w.scale.setScalar(k); w.position.set(k * c.x, 0.04 - k * c.y, -0.3 + k * B.max.z); w.userData.ok = true;
  }
  ocultaProc() { if (this.kit && this.ag) this.ag.armaG.traverse((o) => { if (o.isMesh) o.visible = false; }); }   // con arma de kit no se ve la procedural
  tinte(c, flash = false) {
    if (!this.listo) return; this.flash = flash; const col = c !== undefined && c !== null ? new THREE.Color(c) : null;
    if (col && !col.equals(this.color) && !flash) { this.color.copy(col); if (this.ap.ropa !== false) this.vistete(this.ap.ropa); }
    for (const q of this.mats) { if (this.ap.ropa === false) q.color.copy(flash ? new THREE.Color(0xffffff) : this.color); else q.color.setScalar(flash ? 4 : 1); }   // con textura, el destello es sobreexponer
  }
  pon(nombre, { ts = 1, una = false, fade = 0.15 } = {}) {
    const nueva = this.act[nombre]; if (!nueva) return; if (this.actual === nombre && !una) { nueva.timeScale = ts; return; }
    const vieja = this.actual && this.act[this.actual]; this.actual = nombre;
    nueva.reset(); nueva.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); nueva.clampWhenFinished = una; nueva.timeScale = ts; nueva.play(); if (vieja && vieja !== nueva) nueva.crossFadeFrom(vieja, fade, false);
  }
  una(nombre, dur) { this.puntual = dur; this.pon(nombre, { una: true, fade: 0.08 }); }
  dispara() { if (this.muerto) return; if (this.armaTipo && this.ag) this.ag.dispara(this.armaTipo === "pistola"); else if (this.puntual <= 0) this.una("Pistol_Shoot", 0.35); }
  recarga() { const f = this.ag && this.ag.fx; if (f && f.rl < 0) f.rl = 0; }
  golpe() { if (!this.muerto && this.puntual <= 0) this.una("Hit_Chest", 0.4); }
  rueda() { if (!this.muerto) this.una("Roll", 0.8); }
  // al morir el arma se suelta de las manos y cae al suelo (cae() la mueve con gravedad en unidades del juego)
  suelta() {
    const G = this.ag && this.ag.armaG; if (!G || !this.armaTipo || !G.visible) return; if (this.kit && this.armaObj) G.attach(this.armaObj); this.grupo.attach(G); this.libre = true; this.ag.libre = true;   // con arma de kit cae el propio modelo del kit
    this.gv = new V((Math.random() - 0.5) * 30, 40, -(30 + Math.random() * 40)); this.gw = new V(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 8 - 4); this.gSuelo = false;
  }
  cae(dt) {
    const G = this.ag && this.ag.armaG; if (!this.libre || !G) return;
    if (!this.gSuelo) { this.gv.y -= 800 * dt; G.position.addScaledVector(this.gv, dt); G.rotateX(this.gw.x * dt); G.rotateY(this.gw.y * dt); G.rotateZ(this.gw.z * dt); if (G.position.y <= 2 && this.gv.y < 0) { G.position.y = 2; this.gSuelo = true; } }
    else { const d = new V(0, 0, 1).applyQuaternion(G.quaternion), yaw = Math.atan2(d.x, d.z), f = new Q().setFromEuler(new THREE.Euler(0, yaw, Math.PI / 2, "YXZ")); G.quaternion.slerp(f, Math.min(1, dt * 8)); G.position.y += (2 - G.position.y) * Math.min(1, dt * 10); }
  }
  recoge() { if (!this.armaTipo || !this.listo) return; this.libre = false; this.ag.libre = false; this.ag.setArma(this.armaTipo); if (this.kit) { this.armaRef = null; this.arma(this.armaPend); } this.ocultaProc(); }
  anima(dt, e = {}) {
    dt = Math.min(dt, 0.05); const vel = e.vel || 0, suelo = e.suelo !== false;
    if (e.muerto && !this.muerto) { this.muerto = true; this.puntual = 99; this.pon("Death01", { ts: 3.2, una: true, fade: 0.05 }); this.suelta(); } else if (!e.muerto && this.muerto) { this.muerto = false; this.puntual = 0; this.actual = null; this.recoge(); }
    const lo = this.loc.actualiza(dt, vel);                              // velocidad suavizada + histéresis (sin parpadeos andar/correr)
    this.estado = this.muerto ? "muerto" : !suelo ? ((e.vz || 0) > 40 ? "salta" : "cae") : e.agacha ? "agacha" : lo;
    if (!this.listo) return this.estado;
    if (!this.muerto) { if (!suelo) { if (!this.aire) { this.aire = true; this.tAire = 0; } this.tAire += dt; } else if (this.aire) { this.aire = false; this.tAter = this.tAire > 0.2 ? 0.3 : 0; } }   // aterrizaje tras una caída
    if (this.puntual > 0 && !this.muerto) this.puntual -= dt; if (this.tAter > 0) this.tAter -= dt;
    if (this.puntual <= 0 && !this.muerto) {
      const s = this.estado;
      if (this.tAter > 0 && s !== "salta") this.pon("Jump_Land", { ts: 1.3, una: true, fade: 0.06 });
      else if (s === "quieto") this.pon(this.armaTipo === "pistola" || !this.armaTipo ? "Pistol_Idle_Loop" : "Idle_Loop"); else if (s === "anda" || s === "corre") { const [n, ts] = this.loc.clip(); this.pon(n, { ts, fade: 0.25 }); }
      else if (s === "salta" || s === "cae") { if (s === "salta" && this.tAire < 0.25) this.pon("Jump_Start", { una: true, fade: 0.08 }); else this.pon("Jump_Loop"); } else if (s === "agacha") { const [n, ts] = this.loc.clip(true); this.pon(n, { ts, fade: 0.2 }); }
    }
    this.mixer.update(dt);
    if (this.kit) this.ajustaKit();
    if (this.armaTipo && !this.muerto) { this.ag.apunta = e.pitch || 0; this.ag.bajaObj = this.estado === "anda" ? 0.35 : this.estado === "corre" ? 0.7 : 0; this.ag.aplica(dt); }   // el arma manda sobre los brazos de la animación
    this.cae(dt); return this.estado;
  }
}
