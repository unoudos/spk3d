// Cara y pelo para el maniquí realista. Las piezas se pegan al hueso de la cabeza (siguen las animaciones) y se colocan
// sobre la superficie real del cráneo, medida con los vértices del propio modelo.
import * as THREE from "../vendor/three.module.js";
import { ASSETS } from "./rutas.js";

export const ORIGENES = {   // rasgos de partida (todo se puede retocar luego con los controles)
  "Europeo":           { piel: "#e8c3a2", nariz: 1.0, labios: 0.95, ojos: 1.0, ojoY: 1.0, ceja: 1.0, pelo: "#6a4a2a", ojo: "#4a7ab0" },
  "Africano":          { piel: "#6b4530", nariz: 1.15, labios: 1.35, ojos: 1.05, ojoY: 1.0, ceja: 1.0, pelo: "#17120e", ojo: "#2a1a10" },
  "Asiático oriental": { piel: "#e6c29a", nariz: 0.85, labios: 0.95, ojos: 0.92, ojoY: 0.7, ceja: 0.9, pelo: "#14100d", ojo: "#2a1a10" },
  "Latino":            { piel: "#c48e68", nariz: 1.0, labios: 1.1, ojos: 1.0, ojoY: 1.0, ceja: 1.1, pelo: "#2a1a10", ojo: "#4a2e18" },
  "Sudasiático":       { piel: "#a8744c", nariz: 1.0, labios: 1.05, ojos: 1.1, ojoY: 1.0, ceja: 1.15, pelo: "#14100c", ojo: "#2a1a10" },
  "Oriente Medio":     { piel: "#c99870", nariz: 1.15, labios: 1.0, ojos: 1.05, ojoY: 1.0, ceja: 1.2, pelo: "#1c1410", ojo: "#3a2a18" },
};
export const ESTILOS = ["calvo", "rapado", "corto", "tupe", "cresta", "rizado", "largo", "coleta", "afro"];
// Peinados reales de MakeHuman (CC0), ya ajustados a una cabeza "tipo" y normalizados al cuadro de la cabeza (modelos/pelo_rig/). Se estiran a la cabeza del maniquí.
export const PELOS_REAL = {};   // nombre del estilo → clave del archivo (se rellena con cargaPelosReal)
const DIR_PELO = ASSETS + "modelos/pelo_rig/", rigC = {};
export function cargaPelosReal() {
  return (cargaPelosReal.p ||= fetch(DIR_PELO + "index.json").then((r) => (r.ok ? r.json() : {})).then((ix) => { for (const [k, v] of Object.entries(ix)) if (!PELOS_REAL[v.n]) { PELOS_REAL[v.n] = { key: k, nE: v.nE, nT: v.nT }; if (!ESTILOS.includes(v.n)) ESTILOS.push(v.n); } return PELOS_REAL; }).catch(() => PELOS_REAL));
}
const cargaRig = (e) => (rigC[e.key] ||= (async () => {
  const buf = await (await fetch(DIR_PELO + e.key + ".rig.bin")).arrayBuffer(), nE = e.nE;
  const pos = new Float32Array(buf, 0, nE * 3), uv = new Float32Array(buf, nE * 12, nE * 2), tri = new Uint32Array(buf, nE * 20, e.nT);
  const tex = await new Promise((ok, ko) => new THREE.TextureLoader().load(DIR_PELO + e.key + ".png", ok, undefined, ko)); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return { pos, uv, tri, tex };
})());
export const PERSONA0 = { genero: "hombre", origen: "Europeo", estilo: "corto", ...ORIGENES["Europeo"] };

// Subdivide (4 triángulos por triángulo, varias veces) solo la zona de la cara, para poder esculpir relieve en una malla de pocos polígonos
function subdivide(g, bindM, hi, reg, niveles) {
  const names = Object.keys(g.attributes), A = {}; for (const n of names) { const a = g.attributes[n]; A[n] = { arr: Array.from(a.array), k: a.itemSize, T: a.array.constructor, nz: a.normalized }; }
  const P = A.position.arr, SI = A.skinIndex.arr, SW = A.skinWeight.arr; let N = P.length / 3;
  const grupos = g.groups.length ? g.groups.map((q) => ({ s: q.start, c: q.count, m: q.materialIndex })) : [{ s: 0, c: g.index ? g.index.count : N, m: 0 }];
  let tris = grupos.map((q) => { const t = []; for (let i = q.s; i < q.s + q.c; i++) t.push(g.index ? g.index.array[i] : i); return t; });
  const v = new THREE.Vector3(), cacheQ = new Map();
  const q = (a) => { if (cacheQ.has(a)) return cacheQ.get(a); let mj = 0, mw = -1; for (let c = 0; c < 4; c++) if (SW[a * 4 + c] > mw) { mw = SW[a * 4 + c]; mj = c; } let r = false; if (SI[a * 4 + mj] === hi) { v.set(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]).applyMatrix4(bindM); r = Math.abs(v.x - reg.cx) < reg.w * 0.72 && v.y > reg.y0 && v.z > reg.z0; } cacheQ.set(a, r); return r; };
  for (let lv = 0; lv < niveles; lv++) {
    const mids = new Map(), mid = (a, b) => {
      const key = a < b ? a + "_" + b : b + "_" + a; if (mids.has(key)) return mids.get(key);
      for (const n of names) { const o = A[n], ka = o.k; if (n === "skinIndex" || n === "skinWeight") { for (let c = 0; c < ka; c++) o.arr.push(o.arr[a * ka + c]); } else { let l = 0; const tmp = []; for (let c = 0; c < ka; c++) { const x = (o.arr[a * ka + c] + o.arr[b * ka + c]) / 2; tmp.push(x); l += x * x; } if (n === "normal") { l = Math.sqrt(l) || 1; for (let c = 0; c < ka; c++) tmp[c] /= l; } for (const x of tmp) o.arr.push(x); } }
      return (mids.set(key, N), N++);
    };
    tris = tris.map((t) => { const out = []; for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2]; if (q(a) && q(b) && q(c)) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); } else out.push(a, b, c); } return out; });
    if (N > 250000) break;
  }
  const g2 = new THREE.BufferGeometry(); for (const n of names) { const o = A[n]; g2.setAttribute(n, new THREE.BufferAttribute(new o.T(o.arr), o.k, o.nz)); }
  const all = []; let st = 0; for (let k = 0; k < tris.length; k++) { g2.addGroup(st, tris[k].length, grupos[k].m); st += tris[k].length; all.push(...tris[k]); }
  g2.setIndex(new THREE.BufferAttribute(N > 65000 ? new Uint32Array(all) : new Uint16Array(all), 1)); if (!g.groups.length) g2.clearGroups();
  g2.userData.base = Float32Array.from(g2.attributes.position.array); return g2;
}
function cabezaInfo(m) {
  let bone = null, inv = null; const lista = [];
  m.traverse((o) => { if (!o.isSkinnedMesh || !o.skeleton) return; const hi = o.skeleton.bones.findIndex((b) => b.name === "DEF-head"); if (hi < 0) return; if (!bone) { bone = o.skeleton.bones[hi]; inv = o.skeleton.boneInverses[hi].clone(); } lista.push({ o, hi }); });
  if (!bone) return null;
  // 1) medidas del cráneo con la malla original
  const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  for (const { o, hi } of lista) { const g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; for (let i = 0; i < pos.count; i++) { let mj = 0, mw = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > mw) { mw = w; mj = c; } } if (si.getComponent(i, mj) !== hi) continue; v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); n++; } }
  if (n < 30) return null;
  const hh = Math.min(y1 - y0, (x1 - x0) * 1.3), I = { bone, inv, pts: [], mallas: [], cx: (x0 + x1) / 2, cy: y1 - hh / 2, cz: (z0 + z1) / 2, w: x1 - x0, h: hh, d: z1 - z0, minY: y1 - hh, maxY: y1 };
  const reg = { cx: I.cx, w: I.w, y0: I.minY - I.h * 0.02, z0: I.cz - I.d * 0.05 };
  // 2) subdividir la cara (se guarda en la geometría para no repetirlo) y sacar los datos de trabajo
  for (const { o, hi } of lista) {
    const g = o.geometry; if (!g.userData.sub) g.userData.sub = g.userData.esSub ? g : subdivide(g, o.bindMatrix, hi, reg, 3); const g2 = g.userData.sub; g2.userData.esSub = true; o.geometry = g2;
    const pos = g2.attributes.position, nm = g2.attributes.normal, si = g2.attributes.skinIndex, sw = g2.attributes.skinWeight, base = g2.userData.base, nv = new THREE.Vector3(), nmx = new THREE.Matrix3().getNormalMatrix(o.bindMatrix), Nn = pos.count;
    const P3 = new Float32Array(Nn * 3), N3 = new Float32Array(Nn * 3), hd = new Uint8Array(Nn);
    for (let i = 0; i < Nn; i++) {
      let mj = 0, mw = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > mw) { mw = w; mj = c; } }
      v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).applyMatrix4(o.bindMatrix); P3[i * 3] = v.x; P3[i * 3 + 1] = v.y; P3[i * 3 + 2] = v.z;
      if (nm) { nv.fromBufferAttribute(nm, i).applyMatrix3(nmx).normalize(); N3[i * 3] = nv.x; N3[i * 3 + 1] = nv.y; N3[i * 3 + 2] = nv.z; }
      if (si.getComponent(i, mj) === hi) { hd[i] = 1; I.pts.push(v.x, v.y, v.z); }
    }
    I.mallas.push({ P3, P0: P3.slice(), N3, hd, idx: g2.index ? g2.index.array : null, N: g2.index ? g2.index.count : Nn, pos, g: g2, mod: new Uint8Array(Nn), inv: new THREE.Matrix4().copy(o.bindMatrix).invert(), nvert: Nn });
  }
  return I;
}
// Esculpe el relieve de la cara sobre la propia malla (órbitas, puente y punta de la nariz, labios, pómulos, mentón)
function esculpe(I, P) {
  const { cx, cz, w, h, d, minY } = I, gen = P.genero === "mujer", nar = P.nariz * (gen ? 0.85 : 1), lab = P.labios * (gen ? 1.25 : 1), ojo = P.ojos;
  const gs = (u, v, u0, v0, su, sv) => Math.exp(-(((u - u0) / su) ** 2 + ((v - v0) / sv) ** 2)), cl = (t) => Math.max(0, Math.min(1, t)), tmp = new THREE.Vector3();
  I.pts.length = 0;
  for (const M of I.mallas) {
    for (let i = 0; i < M.nvert; i++) {
      const x = M.P0[i * 3], y = M.P0[i * 3 + 1], z = M.P0[i * 3 + 2]; let dz = 0;
      const fm = cl((z - cz) / (d * 0.3)), u = (x - cx) / w, v = (y - minY) / h;
      if (fm > 0 && Math.abs(u) < 0.75 && v > 0.04 && v < 0.96) {
        const au = Math.abs(u);
        dz += 0.024 * nar * gs(au, v, 0, 0.37, 0.07, 0.07)        // punta de la nariz
            + 0.008 * nar * gs(au, v, 0, 0.48, 0.045, 0.12)             // puente
            + 0.008 * nar * gs(au, v, 0.1, 0.36, 0.05, 0.05)           // alas
            - 0.011 * ojo * gs(au, v, 0.22, 0.58, 0.1, 0.06)           // cuencas de los ojos
            + 0.008 * gs(au, v, 0.2, 0.67, 0.17, 0.035)               // arco de las cejas
            + 0.010 * lab * gs(au, v, 0, 0.225, 0.14, 0.035)           // labios
            - 0.004 * gs(au, v, 0, 0.19, 0.12, 0.012)                  // hendidura de la boca
            - 0.005 * gs(au, v, 0, 0.145, 0.12, 0.03)                  // bajo el labio
            + 0.011 * gs(au, v, 0.1, 0.07, 0.13, 0.07)                 // mentón
            + 0.009 * gs(au, v, 0.33, 0.43, 0.1, 0.09);                // pómulos
        dz *= fm; M.mod[i] = 1;
      } else M.mod[i] = 0;
      const nz = z + dz; M.P3[i * 3] = x; M.P3[i * 3 + 1] = y; M.P3[i * 3 + 2] = nz;
      tmp.set(x, y, nz).applyMatrix4(M.inv); M.pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      if (M.hd[i]) I.pts.push(x, y, nz);
    }
    M.pos.needsUpdate = true;
    const na = M.g.attributes.normal; if (na) {   // normales nuevas solo en la zona esculpida (si no, la luz pinta la cara plana)
      const nb = M.g.userData.nbase ||= Float32Array.from(na.array); M.g.computeVertexNormals();
      for (let i = 0; i < M.nvert; i++) if (!M.mod[i]) na.setXYZ(i, nb[i * 3], nb[i * 3 + 1], nb[i * 3 + 2]);
      na.needsUpdate = true;
    }
  }
}
export function poneCara(m, P = PERSONA0, matcap) {
  const old = m.userData.caraG; if (old) { old.parent && old.parent.remove(old); old.traverse((o) => { o.geometry && o.geometry.dispose(); }); m.userData.caraG = null; }
  const I = m.userData.cabeza = cabezaInfo(m); if (!I) return;
  esculpe(I, P);
  const G = new THREE.Group(); G.matrixAutoUpdate = false; G.matrix.copy(I.inv); I.bone.add(G); m.userData.caraG = G;   // coordenadas del modelo en reposo → hueso de la cabeza
  const { cx, cy, cz, w, h, d, minY, maxY, pts } = I, gen = P.genero === "mujer", piel = new THREE.Color(P.piel), pelo = new THREE.Color(P.pelo);
  const surf = (x, y) => { for (let r = 0.012; r < 0.08; r *= 1.5) { let z = -1e9; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i] - x) < r && Math.abs(pts[i + 1] - y) < r && pts[i + 2] > cz && pts[i + 2] > z) z = pts[i + 2]; if (z > -1e8) return z; } return cz + d * 0.4; };
  const Mt = (c) => new THREE.MeshMatcapMaterial({ color: new THREE.Color(c), matcap }), SG = new THREE.SphereGeometry(1, 18, 12);
  const sph = (c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(SG, Mt(c)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); G.add(o); return o; };
  const box = (c, x, y, z, sx, sy, sz, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), Mt(c)); o.position.set(x, y, z); o.rotation.z = rz; G.add(o); return o; };
  const sombra = (c, k) => new THREE.Color(c).multiplyScalar(k);
  // sombras suaves (translúcidas) que dan volumen: cuencas, bajo la nariz, bajo el labio, mejillas
  const sh = (c, op, x, y, z, sx, sy, sz, rz = 0) => { const o = new THREE.Mesh(SG, new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: op, depthWrite: false })); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.z = rz; o.renderOrder = 2; G.add(o); return o; };
  const oscura = sombra(P.piel, 0.55).getStyle(), tenue = sombra(P.piel, 0.72).getStyle();
  // ojos
  const ex = w * 0.22, ey = minY + h * 0.58, ez = surf(ex, ey), re = w * 0.072 * P.ojos * (gen ? 1.2 : 1), oy = P.ojoY;
  for (const s of [-1, 1]) {
    sh(tenue, 0.2, s * ex, ey + re * 0.3, ez - re * 0.15, re * 1.9, re * 1.35 * oy, re * 0.3);                    // sombra de la cuenca
    sph("#2a1e18", s * ex, ey, ez - re * 0.3, re * 1.08, re * 0.8 * oy, re * 0.45);                               // contorno del ojo
    sph("#efede7", s * ex, ey, ez - re * 0.25, re * 0.98, re * 0.7 * oy, re * 0.5);                               // blanco (algo apagado, no puro)
    sph(sombra(P.ojo, 0.5).getStyle(), s * ex, ey, ez + re * 0.0, re * 0.56, re * 0.56 * Math.min(1, oy + 0.1), re * 0.4);   // borde del iris
    sph(P.ojo, s * ex, ey, ez + re * 0.04, re * 0.47, re * 0.47 * Math.min(1, oy + 0.1), re * 0.4);               // iris
    sph("#080808", s * ex, ey, ez + re * 0.16, re * 0.22, re * 0.22, re * 0.5);                                   // pupila
    sph("#ffffff", s * ex - re * 0.16, ey + re * 0.17, ez + re * 0.3, re * 0.11, re * 0.11, re * 0.1);            // brillo: da vida a la mirada
    box(gen ? "#1a1210" : sombra(P.piel, 0.5).getStyle(), s * ex, ey + re * 0.6 * oy, ez + re * 0.06, re * (gen ? 2.5 : 2.2), re * (gen ? 0.34 : 0.24), re * 0.36, s * -0.08);   // párpado superior / pestañas
    box(sombra(P.piel, 0.72).getStyle(), s * ex, ey - re * 0.62 * oy, ez + re * 0.02, re * 1.7, re * 0.1, re * 0.3, s * 0.04);                                           // línea del párpado inferior
    sh(oscura, 0.16, s * ex, ey + re * 1.15 * oy, ez + re * 0.02, re * 1.9, re * 0.22, re * 0.2);                                                                         // pliegue sobre el ojo
    // ceja en tres tramos: arranca gruesa, hace arco y se afina hacia fuera
    const kb = P.ceja * (gen ? 0.85 : 1.15), by0 = ey + h * 0.085 + (gen ? 0.003 : 0), cb = sombra(P.pelo, 0.85).getStyle();
    for (const [dx, dy, th, rz] of [[-0.065, 0, 1, 0.2], [0.012, 0.0035, 0.9, 0], [0.088, 0.0005, 0.6, -0.32]]) {
      const bx = ex + w * dx, by = by0 + dy; box(cb, s * bx, by, surf(bx, by) + 0.001, w * 0.078, h * 0.03 * kb * th, 0.007, s * rz);
    }
  }
  // nariz: el relieve ya está esculpido en la malla; fosas oscuras y sombra debajo para que se lea el volumen
  const ny = minY + h * 0.37, nz = surf(0, ny), r = w * 0.058 * P.nariz * (gen ? 0.85 : 1), fosa = sombra(P.piel, 0.45).getStyle();
  for (const s of [-1, 1]) sph(fosa, s * r * 0.4, ny - r * 0.5, nz - r * 0.1, r * 0.2, r * 0.12, r * 0.2);
  sh(oscura, 0.14, 0, ny - r * 1.05, nz - r * 0.25, r * 1.0, r * 0.28, r * 0.5);
  // mejillas (rubor suave)
  for (const s of [-1, 1]) { const cx2 = s * w * 0.3, cy2 = minY + h * 0.4; sh(gen ? "#d86a68" : "#cf7a64", gen ? 0.12 : 0.08, cx2, cy2, surf(Math.abs(cx2), cy2) - 0.002, w * 0.13, h * 0.07, 0.004); }
  // boca: línea, comisuras, labio superior con arco, labio inferior más lleno y sombra debajo
  const my = minY + h * 0.22, mz = surf(0, my), lab2 = P.labios * (gen ? 1.15 : 1), lip = piel.clone().lerp(new THREE.Color(gen ? "#c0405a" : "#a04a48"), gen ? 0.6 : 0.5).multiplyScalar(0.9), lipB = lip.clone().lerp(new THREE.Color("#ffffff"), 0.07).getStyle();
  box("#35120f", 0, my, mz + 0.0005, w * 0.2, 0.0012, 0.004);
  for (const s of [-1, 1]) sph(oscura, s * w * 0.105, my + 0.0007, mz - 0.0004, 0.0022, 0.0016, 0.003);
  for (const s of [-1, 1]) sph(lip.getStyle(), s * w * 0.042, my + 0.0032 * lab2, mz + 0.0005, w * 0.07, 0.0042 * lab2, 0.0075);
  sph(lip.getStyle(), 0, my + 0.0027 * lab2, mz + 0.0006, w * 0.045, 0.0038 * lab2, 0.0072);
  sph(lipB, 0, my - 0.0048 * lab2, mz + 0.001, w * 0.108, 0.0062 * lab2, 0.0084);
  sh(oscura, 0.13, 0, my - 0.0112, mz - 0.0006, w * 0.09, 0.0022, 0.004);
  // orejas: pabellón y concha interior
  for (const s of [-1, 1]) { sph(piel.getStyle(), s * (w * 0.5 + 0.002), cy + h * 0.0, cz - d * 0.02, 0.009, h * 0.085, 0.02); sph(sombra(P.piel, 0.78).getStyle(), s * (w * 0.5 + 0.0045), cy + h * 0.0, cz - d * 0.012, 0.0042, h * 0.052, 0.011); }
  // pelo: una "cáscara" ajustada al cráneo real (copia de sus triángulos hinchada) + volúmenes según el peinado
  const real = PELOS_REAL[P.estilo]; let st = P.estilo; const ph = pelo.getStyle(), ph2 = sombra(P.pelo, 1.25).getStyle();
  const ell = (c, x, y, z, sx, sy, sz, rx = 0) => sph(c, x, y, z, sx, sy, sz, rx);
  const cl = (t) => Math.max(0, Math.min(1, t));
  const kf = 2 * Math.PI / w, ruido = (x, z) => (Math.sin(x * kf * 5.3 + 1.1) * 0.55 + Math.sin(x * kf * 12.7 + z * kf * 3.1) * 0.45) * h * 0.028;   // borde del pelo irregular, como mechones
  const shell = (off, c, linea, mechones = true) => {
    const pos = [], nor = [], col = [], base = new THREE.Color(c);
    for (const M of I.mallas) {
      const n = M.idx ? M.idx.length : M.N;
      for (let t = 0; t < n; t += 3) {
        const a = M.idx ? M.idx[t] : t, b = M.idx ? M.idx[t + 1] : t + 1, c2 = M.idx ? M.idx[t + 2] : t + 2; if (Math.abs(M.P3[a * 3] - cx) > w * 0.6 || Math.abs(M.P3[b * 3] - cx) > w * 0.6 || Math.abs(M.P3[c2 * 3] - cx) > w * 0.6 || M.P3[a * 3 + 1] < minY + h * 0.3) continue;
        let ok = true; for (const q of [a, b, c2]) if (M.P3[q * 3 + 1] < linea(M.P3[q * 3 + 2]) + (mechones ? ruido(M.P3[q * 3], M.P3[q * 3 + 2]) : 0)) { ok = false; break; }
        if (!ok) continue;
        for (const q of [a, b, c2]) { const nx = M.N3[q * 3], ny2 = M.N3[q * 3 + 1], nz2 = M.N3[q * 3 + 2]; pos.push(M.P3[q * 3] + nx * off, M.P3[q * 3 + 1] + ny2 * off, M.P3[q * 3 + 2] + nz2 * off); nor.push(nx, ny2, nz2);
          if (mechones) { const X = M.P3[q * 3], Y = M.P3[q * 3 + 1], Z = M.P3[q * 3 + 2], an = Math.atan2(X - cx, Z - (cz - d * 0.12)), sr = 0.5 + 0.5 * Math.sin(an * 22 + 2.2 * Math.sin(an * 5.3) + (Y - minY) / h * 6), top = cl(((Y - minY) / h - 0.45) / 0.4), f = 0.74 + 0.28 * sr + 0.2 * top; col.push(base.r * f, base.g * f, base.b * f); } }
      }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    let mat; if (mechones) { g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); mat = new THREE.MeshMatcapMaterial({ color: 0xffffff, vertexColors: true, matcap }); } else mat = Mt(c);
    const o = new THREE.Mesh(g, mat); G.add(o); return o;
  };
  if (real) {   // peinado real: malla de MakeHuman estirada al cuadro de la cabeza, pegada al hueso (si no carga, queda el peinado "corto" de arriba)
    st = "calvo";
    cargaRig(real).then((R) => {
      if (m.userData.caraG !== G) return;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] >= maxY - 0.5 * w) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 2]); z1 = Math.max(z1, pts[i + 2]); }   // misma medida que al preparar los peinados: mitad alta de la cabeza, sin orejas ni cuello
      const kw = x1 - x0, kd = z1 - z0, kh = 1.3 * kw, kx = (x0 + x1) / 2, kz = (z0 + z1) / 2, ky = maxY - kh;
      const n = R.pos.length / 3, pp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pp[i * 3] = kx + R.pos[i * 3] * kw * 1.08; pp[i * 3 + 1] = ky + kh * 0.45 + (R.pos[i * 3 + 1] - 0.45) * kh * 1.06; pp[i * 3 + 2] = kz + R.pos[i * 3 + 2] * kd * 1.08; }   // algo más grande que el cráneo para que la cabeza no asome entre los mechones
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pp, 3)); g.setAttribute("uv", new THREE.BufferAttribute(R.uv, 2)); g.setIndex(new THREE.BufferAttribute(R.tri, 1)); g.computeVertexNormals();
      const mat = new THREE.MeshMatcapMaterial({ color: new THREE.Color(P.pelo), map: R.tex, matcap, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 });
      const o = new THREE.Mesh(g, mat); o.frustumCulled = false; G.add(o);
    }).catch(() => { if (m.userData.caraG === G) poneCara(m, { ...P, estilo: "corto" }, matcap); });
  }
  const lineaCorta = (z) => minY + h * (0.74 - 0.52 * cl((cz + d * 0.35 - z) / (d * 0.5)));              // frente alta, sube a la nuca
  const lineaLarga = (z) => z < cz - d * 0.05 ? minY + h * 0.05 : minY + h * (0.8 - 0.1 * cl((cz + d * 0.35 - z) / (d * 0.5)));
  if (st === "rapado") shell(0.0015, sombra(P.pelo, 0.7).lerp(piel, 0.45).getStyle(), lineaCorta, false);
  else if (st === "cresta") {   // lados rapados + mechones erizados arriba
    shell(0.0015, sombra(P.pelo, 0.7).lerp(piel, 0.45).getStyle(), lineaCorta, false);
    shell(0.008, ph, (z) => minY + h * (0.86 - 0.04 * cl((cz + d * 0.3 - z) / (d * 0.6))));
    for (let n = 0; n < 11; n++) { const t = n / 10, c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.075, h * (0.22 - Math.abs(t - 0.45) * 0.12), 6), Mt(n % 2 ? ph : ph2)); c.position.set(cx + (n % 3 - 1) * w * 0.07, maxY + h * 0.06, cz + d * 0.22 - t * d * 0.5); c.rotation.x = 0.5 - t * 0.9; c.rotation.z = (n % 3 - 1) * 0.25; G.add(c); }
  } else if (st !== "calvo") {
    const big = st === "afro", largo = st === "largo" || st === "coleta";
    shell(big ? 0.03 : 0.002, ph, largo ? lineaLarga : lineaCorta);
    if (st === "corto") for (let n = 0; n < 8; n++) { const t = n / 7, sgn = n % 2 ? 1 : -1; const o = sph(n % 3 ? ph : ph2, cx + (t - 0.35) * w * 0.8, maxY - h * (0.07 + 0.03 * Math.abs(t - 0.4)), cz + d * (0.1 - 0.1 * Math.abs(t - 0.4)), w * 0.1, h * 0.034, d * 0.17); o.rotation.set(0.25, 0, (t - 0.35) * -0.9 + sgn * 0.08); }   // mechones peinados hacia un lado
    if (st === "tupe") { ell(ph2, cx, maxY + h * 0.05, cz + d * 0.12, w * 0.38, h * 0.17, d * 0.32, 0.5); ell(ph, cx, maxY, cz - d * 0.1, w * 0.4, h * 0.1, d * 0.32); }
    if (st === "rizado") { let q = 7; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let n = 0; n < 80; n++) { const th = Math.acos(rn() * 0.8 + 0.2), ph_ = rn() * Math.PI * 2, dx = Math.sin(th) * Math.cos(ph_), dz = Math.sin(th) * Math.sin(ph_), dy = Math.cos(th); if (dz > 0.3 && dy < 0.8) continue; ell(n % 3 ? ph : ph2, cx + dx * w * 0.5, cy + h * 0.02 + dy * h * 0.52, cz - d * 0.05 + dz * d * 0.5, w * 0.08, w * 0.08, w * 0.08); } }
    if (st === "largo") { ell(ph, cx, cy - h * 0.55, cz - d * 0.38, w * 0.52, h * 0.75, d * 0.14); for (const s of [-1, 1]) ell(ph, cx + s * w * 0.58, cy - h * 0.3, cz - d * 0.14, w * 0.08, h * 0.55, d * 0.3); ell(ph2, cx - w * 0.12, maxY - h * 0.02, cz + d * 0.15, w * 0.45, h * 0.06, d * 0.28, 0.4); }
    if (st === "coleta") { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.006, 0.17, 10), Mt(ph)); c.position.set(cx, cy - h * 0.35, cz - d * 0.7); c.rotation.x = 0.2; G.add(c); ell(ph, cx, cy + h * 0.15, cz - d * 0.62, w * 0.12, w * 0.12, w * 0.12); }
  }
  G.traverse((o) => { o.frustumCulled = false; });
}
