// Gráficos mejorados (se activan y desactivan en caliente con el botón ✨ o la tecla G; ?graficos=0|1 en la dirección):
// luz de cielo + sol, sombras que siguen al jugador, relieve con los mapas _n, agua con brillo.
// No toca cómo se construye el mundo: cambia los materiales sin luz por otros con luz y guarda los originales.
// By @uno_u_dos · https://github.com/unoudos
import * as THREE from "../vendor/three.module.js";

const CLAVE = "spk3d_graficos";
const CON_RELIEVE = new Set(["ladrillo", "losas", "piedra"]);          // texturas que tienen <nombre>_n.jpg
const SOL = new THREE.Vector3(-0.4, 0.77, 0.5).normalize();            // misma dirección que el sombreado del terreno
const RADIO = 900;                                                     // zona con sombras alrededor del jugador

export function graficosActivos() {
  const q = new URLSearchParams(location.search).get("graficos");
  if (q !== null) return q !== "0";
  try { return localStorage.getItem(CLAVE) !== "0"; } catch (e) { return true; }
}

export class Graficos {
  constructor(vista) {
    this.v = vista; this.on = graficosActivos(); this.cache = new Map(); this.relieves = new Map(); this.n = 0; this.cuadros = 0; this.desde = performance.now();
    const r = vista.r, tactil = matchMedia("(pointer:coarse)").matches; this.mapaSombra = tactil ? 1024 : 2048;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.cielo = new THREE.HemisphereLight(0xffffff, 0xf0ece4, 2);
    this.sol = new THREE.DirectionalLight(0xfff0d8, 1.9);
    const s = this.sol.shadow; s.mapSize.set(this.mapaSombra, this.mapaSombra); s.bias = -0.0004; s.normalBias = 2;
    Object.assign(s.camera, { left: -RADIO, right: RADIO, top: RADIO, bottom: -RADIO, near: 100, far: 5000 }); s.camera.updateProjectionMatrix();
    vista.escena.add(this.cielo, this.sol, this.sol.target);
    this.linterna = new THREE.SpotLight(0xffe4b8, 4.2, 820, 0.6, 0.55, 0); this.linterna.visible = false;
    const ls = this.linterna.shadow; ls.mapSize.set(1024, 1024); ls.bias = -0.0008; ls.normalBias = 1.5; ls.camera.near = 12; ls.camera.far = 820;
    vista.escena.add(this.linterna, this.linterna.target);
    this.boton();
  }
  boton() {
    const b = (this.b = document.createElement("button"));
    b.style.cssText = "position:fixed;left:60px;top:34px;z-index:5;height:42px;padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.55);color:#fff;font:600 14px system-ui";
    const cambia = () => { this.on = !this.on; try { localStorage.setItem(CLAVE, this.on ? "1" : "0"); } catch (e) {} this.aplica(); b.blur(); };
    b.onclick = cambia; addEventListener("keydown", (e) => { if (e.code === "KeyG" && !e.repeat) cambia(); });
    this.rotulo(); document.body.appendChild(b);
  }
  rotulo(fps) { this.b.textContent = `✨ ${this.on ? "Mejorados" : "Normales"}${fps ? ` · ${fps} fps` : ""}`; }

  cargar() {                                                           // tras construir un mapa
    const exterior = !!this.v.mapa.exterior; this.exterior = exterior;
    this.oscuro = this.v.mapa.oscuro || null;                          // "oscuro": true o { ambiente } en el mapa
    this.cielo.intensity = this.oscuro ? this.oscuro.ambiente ?? 0.9 : exterior ? 3 : 2.8; this.sol.intensity = exterior ? 1.4 : 0.8;
    this.cielo.color.set(this.oscuro ? 0x8fa3d8 : 0xffffff); this.cielo.groundColor.set(this.oscuro ? 0x6a6478 : 0xf0ece4);
    this.aplica();
  }
  aplica() {
    const r = this.v.r;
    this.cielo.visible = this.on; this.sol.visible = this.on && !this.oscuro;
    this.linterna.visible = this.linterna.castShadow = this.on && !!this.oscuro;
    this.sol.castShadow = this.on && this.exterior && !this.oscuro; r.shadowMap.enabled = this.on && (this.exterior || !!this.oscuro);   // en mapas interiores los techos taparían el sol
    // sin tone mapping: probado, y con estos colores planos solo apagaba el asfalto y los muros
    this.repasa();
    for (const m of this.cache.values()) m.needsUpdate = true;
    this.rotulo();
  }
  relieve(nombre) {
    if (!this.relieves.has(nombre)) { const t = this.v.loader.load(this.v.texUrl(nombre + "_n")); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; this.relieves.set(nombre, t); }
    return this.relieves.get(nombre);
  }
  conLuz(m, agua) {                                                    // versión con luz de un material básico
    if (!this.cache.has(m)) {
      const P = { map: m.map, color: m.color, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, fog: m.fog,
        polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits };
      const n = m.userData.nombre; if (n && CON_RELIEVE.has(n)) P.normalMap = this.relieve(n);
      const l = agua ? new THREE.MeshPhongMaterial({ ...P, shininess: 90, specular: 0x8899aa }) : new THREE.MeshLambertMaterial(P);
      l.userData.basico = m; this.cache.set(m, l);
    }
    return this.cache.get(m);
  }
  cambia(o) {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const m = o.material, agua = o === this.v.agua;
    if (this.on) {
      // a oscuras, los personajes humanos (matcap, brillarían solos) pasan a recibir la linterna
      if (this.oscuro && m.isMeshMatcapMaterial) o.material = this.conLuz(m, false);
      // se quedan sin luz: brillos, cielo pintado, cosas translúcidas (menos el agua) y lo que ya usa otro material
      const apto = m.isMeshBasicMaterial && m.blending === THREE.NormalBlending && m.side !== THREE.BackSide && (!m.transparent || agua);
      if (apto) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = this.conLuz(m, agua); }
      if (o.material.userData.basico) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.castShadow = !o.material.transparent; o.receiveShadow = true; }
      if (o.material.isMeshMatcapMaterial) o.castShadow = !o.material.transparent;     // los personajes no necesitan luz, pero sí dan sombra
    } else if (m.userData.basico) { o.material = m.userData.basico; o.castShadow = o.receiveShadow = false; }
  }
  repasa() {
    const v = this.v, fuera = new Set([v.gProy, v.gFx]);                // proyectiles y efectos brillan solos
    const baja = (o) => { if (fuera.has(o)) return; this.cambia(o); for (const h of o.children) baja(h); };
    if (v.grupo) baja(v.grupo);
  }
  actualiza(foco, dt, j) {                                                // cada fotograma
    this.cuadros++; const ahora = performance.now(); if (ahora - this.desde > 1000) { this.rotulo(Math.round(this.cuadros * 1000 / (ahora - this.desde))); this.cuadros = 0; this.desde = ahora; }
    if (!this.on) return;
    if (++this.n % (this.oscuro ? 2 : 20) === 0) this.repasa();          // a oscuras, un objeto nuevo sin repasar brillaría                            // modelos que terminan de cargar y objetos nuevos
    for (const me of this.v.puertas) if (!me.geometry.attributes.normal && me.geometry.attributes.position) me.geometry.computeVertexNormals();
    const paso = (2 * RADIO) / this.mapaSombra, q = (x) => Math.round(x / paso) * paso;   // a saltos de un texel para que la sombra no tiemble
    if (this.oscuro && j) { const sx = -Math.sin(j.yaw), sz = -Math.cos(j.yaw); this.linterna.position.set(foco[0] + sx * 16, foco[1] + 40, foco[2] + sz * 16); this.linterna.target.position.set(foco[0] + sx * 260, foco[1] + 6, foco[2] + sz * 260); }
    this.sol.target.position.set(q(foco[0]), q(foco[1]), q(foco[2])); this.sol.position.copy(this.sol.target.position).addScaledVector(SOL, 2500);
  }
}
