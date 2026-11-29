// Prendas y complementos para vestir a cualquier personaje con esqueleto (maniquí UAL o humano MakeHuman):
//   const pr = new Prendas(modelo, matcap, { mapa: "ual" | "mh", u: 1 });   // u: unidades del modelo por metro
//   pr.viste(["casco", "chaleco", "mochila"])  |  pr.viste({ casco: "#4a5a3a", gafas: true })  |  pr.quita()
// Cada prenda es geometría procedural pegada al hueso de la cabeza o del pecho, así que sigue todas las animaciones.
import * as THREE from "../vendor/three.module.js";

export const PRENDAS = ["casco", "gorra", "gafas", "chaleco", "mochila", "cinturon"];
const V = THREE.Vector3, Q = THREE.Quaternion;
const HUESOS = {
  ual: { cabeza: "DEF-head", pecho: "DEF-spine003", cintura: "DEF-spine001", sup: (L) => `DEF-upper_arm${L}` },
  mh: { cabeza: "head", pecho: "spine01", cintura: "spine03", sup: (L) => `upperarm01${L}` },
};
const norm = (n) => n.replace(/\./g, "");
const COLOR = { casco: "#4f5b3e", gorra: "#2f3d5a", gafas: "#15171b", chaleco: "#3c4638", mochila: "#5a4a32", cinturon: "#2a2520" };

export class Prendas {
  constructor(modelo, matcap, opt = {}) {
    this.m = modelo; this.matcap = matcap; this.u = opt.u || 1; this.H = HUESOS[opt.mapa || "ual"]; this.lista = []; this.puestas = {};
    this.b = {}; modelo.traverse((o) => { if (o.isBone) this.b[norm(o.name)] = o; });
  }
  bn(n) { return this.b[norm(n)]; }
  mat(c) { return new THREE.MeshMatcapMaterial({ color: new THREE.Color(c), matcap: typeof this.matcap === "function" ? this.matcap() : this.matcap }); }
  setMatcap(m) { this.matcap = m; for (const o of this.lista) o.material.matcap = m; }
  quita() { for (const o of this.lista) { o.parent && o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); } this.lista = []; this.puestas = {}; }
  // pega la malla a un hueso: `pos` y `q` en el espacio del modelo (con el esqueleto en la pose actual)
  pega(mesh, hueso, pos, q) {
    this.m.updateMatrixWorld(true); const pw = this.m.localToWorld(pos.clone()), qm = new Q(); this.m.getWorldQuaternion(qm);
    const qh = new Q(); hueso.getWorldQuaternion(qh); const sc = new V(); hueso.getWorldScale(sc);
    mesh.position.copy(hueso.worldToLocal(pw)); mesh.quaternion.copy(qh.invert().multiply(qm).multiply(q || new Q()));
    const sm = this.m.getWorldScale(new V()); mesh.scale.multiplyScalar((sm.x || 1) / (sc.x || 1)); mesh.frustumCulled = false; mesh.userData.prenda = true; mesh.traverse((c) => { c.userData.prenda = true; }); hueso.add(mesh); this.lista.push(mesh); return mesh;
  }
  // extensión delantera/trasera del tronco (espacio del modelo) a la altura yc, sin contar los brazos (|x| < hw): para que la ropa no quede dentro del cuerpo
  tronco(yc, hw, dy) {
    let zmin = Infinity, zmax = -Infinity, xmax = 0; const v = new V(); this.m.updateMatrixWorld(true);
    this.m.traverse((o) => { if (!o.isSkinnedMesh || o.userData.prenda || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 6000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, v); o.localToWorld(v); this.m.worldToLocal(v); if (Math.abs(v.y - yc) < dy && Math.abs(v.x) < hw) { zmin = Math.min(zmin, v.z); zmax = Math.max(zmax, v.z); xmax = Math.max(xmax, Math.abs(v.x)); } } });
    return zmin < zmax ? { zmin, zmax, xmax } : null;
  }
  viste(que) {
    this.quita(); const o = Array.isArray(que) ? Object.fromEntries(que.map((k) => [k, true])) : que || {}, u = this.u, M = this.mat.bind(this), col = (k) => (typeof o[k] === "string" ? o[k] : COLOR[k]);
    const head = this.bn(this.H.cabeza), pecho = this.bn(this.H.pecho), cin = this.bn(this.H.cintura); if (!head || !pecho) return this;
    this.m.updateMatrixWorld(true); const hp = this.m.worldToLocal(head.getWorldPosition(new V())), cp = this.m.worldToLocal(pecho.getWorldPosition(new V()));
    const top = new THREE.Box3().setFromObject(this.m, true).max.y, H = top - hp.y, R = H * 0.42, cen = new V(hp.x, top - R, hp.z + R * 0.12);   // esfera aproximada de la cabeza
    const sR = this.bn(this.H.sup("R")), sL = this.bn(this.H.sup("L")), sp = sR && sL ? this.m.worldToLocal(sR.getWorldPosition(new V())).distanceTo(this.m.worldToLocal(sL.getWorldPosition(new V()))) : 0.36 * u;
    const mesh = (g, c, p) => { const x = new THREE.Mesh(g, M(c)); if (p) x.position.set(...p); return x; };
    if (o.casco) {   // casco: semiesfera algo más grande que el cráneo, con borde y cinta de cámara
      const g = new THREE.Group(), cap = mesh(new THREE.SphereGeometry(R * 1.18, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), col("casco")); cap.scale.set(1, 0.7, 1.08); g.add(cap);
      const ala = mesh(new THREE.TorusGeometry(R * 1.1, R * 0.07, 8, 28), col("casco"), [0, 0, 0]); ala.rotation.x = Math.PI / 2; ala.scale.set(1, 1.08, 1); g.add(ala);
      g.position.set(cen.x, top + 0.012 * u - R * 1.18 * 0.7, cen.z - R * 0.04); this.pega(g, head, g.position.clone(), new Q());
    }
    if (o.gorra) {
      const g = new THREE.Group(), cap = mesh(new THREE.SphereGeometry(R * 1.08, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), col("gorra")); cap.scale.set(1, 0.8, 1.05); g.add(cap);
      const vis = mesh(new THREE.BoxGeometry(R * 1.5, R * 0.07, R * 1.0), col("gorra"), [0, R * 0.04, R * 1.25]); vis.rotation.x = 0.12; g.add(vis);
      g.position.copy(cen).add(new V(0, R * 0.2, 0)); this.pega(g, head, g.position.clone(), new Q());
    }
    if (o.gafas) {
      const g = new THREE.Group(), cr = col("gafas"), lente = new THREE.BoxGeometry(R * 0.78, R * 0.34, R * 0.07);
      g.add(mesh(lente, cr, [-R * 0.4, 0, 0]), mesh(lente, cr, [R * 0.4, 0, 0]), mesh(new THREE.BoxGeometry(R * 0.2, R * 0.07, R * 0.07), cr, [0, R * 0.04, 0]));
      for (const s of [-1, 1]) { const pat = mesh(new THREE.BoxGeometry(R * 0.06, R * 0.06, R * 1.0), cr, [s * R * 0.72, 0, -R * 0.45]); g.add(pat); }
      g.position.set(cen.x, top - 0.115 * u, cen.z + R * 0.9); this.pega(g, head, g.position.clone(), new Q());
    }
    const T = this.tronco(cp.y, sp * 0.4, 0.05 * u), ancho = sp * 0.95, alto = 0.26 * u, fondo = T ? Math.min((T.zmax - T.zmin) * 1.12, 0.26 * u) : 0.23 * u, cz = T ? (T.zmin + T.zmax) / 2 : cp.z + 0.04 * u;
    if (o.chaleco) {   // chaleco táctico: cuerpo + dos bolsillos de cargadores delante
      const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(ancho, alto, fondo), col("chaleco")));
      for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(ancho * 0.3, alto * 0.38, fondo * 0.3), "#2b3128", [s * ancho * 0.22, -alto * 0.18, fondo * 0.62]));
      g.position.set(cp.x, cp.y - 0.02 * u, cz); this.pega(g, pecho, g.position.clone(), new Q());
    }
    if (o.mochila) {
      const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(ancho * 0.58, alto * 1.0, fondo * 0.55), col("mochila")), mesh(new THREE.BoxGeometry(ancho * 0.5, alto * 0.4, fondo * 0.3), "#463a27", [0, -alto * 0.3, -fondo * 0.5]));
      g.position.set(cp.x, cp.y - 0.04 * u, cz - fondo * 0.5 - 0.06 * u); this.pega(g, pecho, g.position.clone(), new Q());
    }
    if (o.cinturon && cin) {
      const cw = this.m.worldToLocal(cin.getWorldPosition(new V())), g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(ancho * 0.95, 0.05 * u, fondo * 0.95), col("cinturon")), mesh(new THREE.BoxGeometry(0.07 * u, 0.06 * u, 0.02 * u), "#9a9a90", [0, 0, fondo * 0.5]));
      g.position.set(cw.x, cw.y + 0.03 * u, cw.z + 0.01 * u); this.pega(g, cin, g.position.clone(), new Q());
    }
    this.puestas = o; return this;
  }
}
