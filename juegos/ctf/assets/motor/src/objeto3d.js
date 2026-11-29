// Objetos glTF de los kits de Kenney (CC0): blasters, utensilios/supervivencia y pueblo (puestos, faroles…).
// Referencia: "kit:nombre", por ejemplo "blaster:blaster-p", "survival:tool-axe", "pueblo:stall-red".
import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { clone } from "../vendor/SkeletonUtils.js";
import { ASSETS } from "./rutas.js";

export const KITS = {
  blaster: { dir: "kenney_blaster", escala: 30, flota: true },
  survival: { dir: "kenney_survival", escala: 26, flota: false },
  pueblo: { dir: "kenney_pueblo", escala: 34, flota: false },
  coches: { dir: "kenney_coches", escala: 39, flota: false },      // Kenney Car Kit (CC0): ~100 u de largo; en el glTF el morro mira a +z (usar giro: Math.PI)
  afps: { dir: "afps_weapons", escala: 30, flota: true, obj: true },   // Drummyfish, CC0: armas estilo arena-shooter clásico (OBJ + JPG)
};
// Qué modelo usa cada arma del combate (visor y objetos del suelo)
export const ARMA_MODELO = { ametralladora: "afps:weapon3", escopeta: "afps:weapon4", cohete: "afps:weapon6", plasma: "afps:weapon5", railgun: "afps:weapon8" };

const cargador = new GLTFLoader(), cache = new Map();
export const esModelo = (ref) => typeof ref === "string" && /^[a-z]+:[\w-]+$/.test(ref) && ref.split(":")[0] in KITS;
const url = (ref) => { const [k, n] = ref.split(":"); return `${ASSETS}modelos/${KITS[k].dir}/${n}.${KITS[k].obj ? "obj" : "glb"}`; };
const carga = (ref) => { if (!cache.has(ref)) cache.set(ref, KITS[ref.split(":")[0]].obj ? cargaObj(ref) : cargador.loadAsync(url(ref))); return cache.get(ref); };
// OBJ sencillo (v/vt/vn/f) → grupo con la misma convención que los GLB de Kenney: cañón hacia -z, centrado, 0,86 de largo.
// Textura = mismo nombre en .jpg.
async function cargaObj(ref) {
  const u = url(ref), txt = await (await fetch(u)).text(), V = [], T = [], N = [], pos = [], uv = [], nor = [];
  for (const l of txt.split("\n")) { const w = l.trim().split(/\s+/); if (w[0] === "v") V.push(w.slice(1, 4).map(Number)); else if (w[0] === "vt") T.push(w.slice(1, 3).map(Number)); else if (w[0] === "vn") N.push(w.slice(1, 4).map(Number));
    else if (w[0] === "f") { const c = w.slice(1).map((q) => q.split("/").map((n) => (n ? +n - 1 : -1))); for (let i = 1; i < c.length - 1; i++) for (const k of [c[0], c[i], c[i + 1]]) { pos.push(...V[k[0]]); uv.push(...(k[1] >= 0 ? [T[k[1]][0], T[k[1]][1]] : [0, 0])); nor.push(...(k[2] >= 0 ? N[k[2]] : [0, 1, 0])); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), L = b.max.z - b.min.z; g.translate(-c.x, -c.y, -c.z); g.scale(0.86 / L, 0.86 / L, 0.86 / L);
  g.rotateY(Math.PI);                                                                                      // en estos OBJ el cañón mira a +z; el juego usa -z
  const tex = new THREE.TextureLoader().load(u.replace(".obj", ".jpg")); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = true;
  const sc = new THREE.Group(); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }))); return { scene: sc };
}

// Devuelve enseguida un grupo; el modelo se añade cuando termina de cargar. Base del modelo en y = 0.
export function hazModelo(ref, escala = 1, opciones = {}) {
  const g = new THREE.Group(), kit = KITS[ref.split(":")[0]]; g.userData.flota = opciones.flota ?? kit.flota;
  carga(ref).then((gltf) => {
    const m = clone(gltf.scene); m.scale.setScalar(kit.escala * escala);
    m.traverse((o) => { if (o.isMesh) { const t = o.material.map; if (t) { t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; } o.material = new THREE.MeshBasicMaterial({ map: t, color: opciones.tinte ?? 0xffffff, vertexColors: false }); } });
    if (g.userData.flota) { const b = new THREE.Box3().setFromObject(m); m.position.y = -b.min.y + 4; }   // los objetos que flotan se centran sobre su base
    if (opciones.giro) m.rotation.y = opciones.giro;
    g.add(m); g.userData.modelo = m; g.userData.listo = true;
  }).catch((e) => console.warn("modelo no cargado:", ref, e.message));
  return g;
}
