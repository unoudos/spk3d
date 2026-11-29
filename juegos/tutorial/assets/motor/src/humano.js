// Humano de MakeHuman (CC0): malla base + morfologías (género, edad, origen y rasgos de la cara) con esqueleto propio.
// Los datos salen de modelos/makehuman/mh.json + mh.bin (conversión de base.obj, targets, esqueleto y pesos de MakeHuman).
import * as THREE from "../vendor/three.module.js";
import { Agarre, ARMAS } from "./agarre.js";
import { Prendas, PRENDAS } from "./prendas.js";
import { textura } from "./ropa.js";

const PIEL_ORIGEN = { african: "#6b4530", asian: "#e6c29a", caucasian: "#e8c3a2" };
// Los tres pesos de origen (africano / asiático / caucásico) se reparten siempre en 1. Si todos están a 0 vale el caucásico (el valor por defecto).
export const pesosOrigen = (m) => { const a = Math.max(0, m.african || 0), s = Math.max(0, m.asian || 0), c = Math.max(0, m.caucasian || 0), t = a + s + c; return t < 1e-4 ? { african: 0, asian: 0, caucasian: 1 } : { african: a / t, asian: s / t, caucasian: c / t }; };
// peso: 0 delgado · 0.5 normal · 1 corpulento   ·   musculo: 0 fino · 0.5 normal · 1 musculoso
export const MACRO0 = { genero: 1, edad: 0.5, african: 0.0, asian: 0.0, caucasian: 1.0, peso: 0.5, musculo: 0.5 };

export async function cargaHumano(dir = "./modelos/makehuman/") {
  const J = await (await fetch(dir + "mh.json")).json(), B = await (await fetch(dir + "mh.bin")).arrayBuffer();
  const TT = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array };
  const arr = (k) => { const m = J.meta[k]; return new TT[m.t](B, m.o, m.n); };
  const base = arr("base"), src = arr("src"), uv = arr("uv"), tri = arr("tri"), SI = arr("si"), SW = arr("sw"), nV = J.nV, nS = J.nSrc;
  const cache = {}, tg = (k) => cache[k] ||= J.meta["ti:" + k] ? { i: arr("ti:" + k), d: arr("td:" + k) } : null;
  const H = { J, macro: { ...MACRO0 }, mod: {}, alto: 62, colores: { piel: null, camiseta: "#e8e8ea", pantalon: "#3b5b8c", zapatos: "#f2f2f2" } };
  const P = new Float32Array(nV * 3), delta = new Float32Array(nV * 3), Nb = new Float32Array(nV * 3);
  // geometría
  const geo = new THREE.BufferGeometry(), gpos = new Float32Array(nS * 3), gnor = new Float32Array(nS * 3), gcol = new Float32Array(nS * 3).fill(1), gsi = new Uint16Array(nS * 4), gsw = new Float32Array(nS * 4);
  for (let e = 0; e < nS; e++) for (let c = 0; c < 4; c++) { gsi[e * 4 + c] = SI[src[e] * 4 + c]; gsw[e * 4 + c] = SW[src[e] * 4 + c]; }
  geo.setAttribute("position", new THREE.BufferAttribute(gpos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(gnor, 3)); geo.setAttribute("color", new THREE.BufferAttribute(gcol, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("skinIndex", new THREE.BufferAttribute(gsi, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(gsw, 4)); geo.setIndex(new THREE.BufferAttribute(tri, 1));
  // esqueleto: huesos sin rotación (ejes del mundo), solo posición; el hueso cuelga de su padre
  const bones = J.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }), porNombre = {};
  J.bones.forEach((b, i) => { porNombre[b.n] = bones[i]; if (b.p >= 0) bones[b.p].add(bones[i]); });
  const raiz = bones.filter((_, i) => J.bones[i].p < 0), skeleton = new THREE.Skeleton(bones);
  const matcap = null, mat = new THREE.MeshMatcapMaterial({ vertexColors: true, color: 0xffffff });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.frustumCulled = false; for (const r of raiz) mesh.add(r); mesh.bind(skeleton, new THREE.Matrix4());
  const esc = new THREE.Group(), grupo = new THREE.Group(); esc.add(mesh); esc.rotation.y = Math.PI; grupo.add(esc);   // la cara mira a −Z como el resto del Modelador
  H.grupo = grupo; H.mesh = mesh; H.bones = porNombre; H.setMatcap = (mc) => { mat.matcap = mc; mat.needsUpdate = true; };
  const jw = J.bones.map(() => new THREE.Vector3()), rest = J.bones.map(() => new THREE.Vector3());
  // ojos (esferas) colgando de los huesos de los ojos
  H.ojoColor = "#4a7ab0"; const ojos = [];
  for (const s of ["L", "R"]) {
    const g = new THREE.Group(), mk = (c, r, z, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshMatcapMaterial({ color: c })); m.position.z = z; m.scale.y = sy; g.add(m); return m; };
    mk("#f4f4f2", 0.125, 0); const iris = mk(H.ojoColor, 0.075, 0.075, 1); mk("#0a0a0a", 0.035, 0.105); ojos.push({ g, iris, bone: porNombre["eye." + s] }); porNombre["eye." + s].add(g);
  }
  H.ponOjo = (c) => { H.ojoColor = c; for (const o of ojos) o.iris.material.color.set(c); };
  H.setMatcap = (mc) => { mat.matcap = mc; mat.needsUpdate = true; for (const o of ojos) o.g.children.forEach((m) => { m.material.matcap = mc; m.material.needsUpdate = true; }); };
  // colores por zona (piel / camiseta / pantalón / zapatos) según el hueso dominante
  const zona = (n) => /^(head|neck|jaw|eye|oculi|orbicularis|oris|tongue|temporalis|levator|risorius|special|wrist|finger|metacarpal|lowerarm)/.test(n) ? 0 : /^(clavicle|shoulder|spine|breast|upperarm)/.test(n) ? 1 : /^(foot|toe)/.test(n) ? 3 : 2;
  const zb = J.bones.map((b) => zona(b.n)), zv = new Uint8Array(nV);
  for (let v = 0; v < nV; v++) { let mj = 0, mw = -1; for (let c = 0; c < 4; c++) if (SW[v * 4 + c] > mw) { mw = SW[v * 4 + c]; mj = c; } zv[v] = zb[SI[v * 4 + mj]]; }
  H.pintaColores = () => {
    const C = H.colores, w = H.macro, pc = new THREE.Color(0, 0, 0), rw0 = pesosOrigen(w);   // pesos normalizados: nunca "todo a 0" (daba negro)
    for (const k of ["african", "asian", "caucasian"]) pc.add(new THREE.Color(PIEL_ORIGEN[k]).multiplyScalar(rw0[k]));
    const piel = C.piel ? new THREE.Color(C.piel) : pc, vestido = H.ropa && H.ropa.activa, cs = [piel, vestido ? piel : new THREE.Color(C.camiseta), vestido ? piel : new THREE.Color(C.pantalon), vestido ? piel : new THREE.Color(C.zapatos)];
    for (let e = 0; e < nS; e++) { const c = cs[zv[src[e]]]; gcol[e * 3] = c.r; gcol[e * 3 + 1] = c.g; gcol[e * 3 + 2] = c.b; }
    geo.attributes.color.needsUpdate = true; if (H.pintaRopa) H.pintaRopa();
  };
  // aplica morfologías
  H.aplica = () => {
    delta.fill(0); const add = (k, w) => { if (w < 1e-4) return; const t = tg(k); if (!t) return; for (let i = 0; i < t.i.length; i++) { const j = t.i[i] * 3; delta[j] += t.d[i * 3] * w; delta[j + 1] += t.d[i * 3 + 1] * w; delta[j + 2] += t.d[i * 3 + 2] * w; } };
    const m = H.macro, ow = Math.max(0, Math.min(1, (m.edad - 0.5) / 0.5)), aw = { young: 1 - ow, old: ow }, sw = { male: m.genero, female: 1 - m.genero }, rw = pesosOrigen(m);
    const pe = m.peso ?? 0.5, mu = m.musculo ?? 0.5, wMin = Math.max(0, 1 - 2 * pe), wMax = Math.max(0, 2 * pe - 1), mMin = Math.max(0, 1 - 2 * mu), mMax = Math.max(0, 2 * mu - 1);   // complexión: extremos aditivos sobre la malla media
    for (const a of ["young", "old"]) for (const s of ["male", "female"]) { add(`macrodetails/universal-${s}-${a}-averagemuscle-averageweight`, sw[s] * aw[a]); { const g = sw[s] * aw[a], u = `macrodetails/universal-${s}-${a}-`; add(u + "averagemuscle-minweight", g * wMin); add(u + "averagemuscle-maxweight", g * wMax); add(u + "minmuscle-averageweight", g * mMin); add(u + "maxmuscle-averageweight", g * mMax); } for (const r of ["african", "asian", "caucasian"]) add(`macrodetails/${r}-${s}-${a}`, rw[r] * sw[s] * aw[a]); }
    for (const s of J.sliders) { let v = H.mod[s.n] || 0; if (!v) continue; if (/^breast\/(size|firmness)/.test(s.n)) v *= sw.female; if (v > 0) for (const k of s.pos) add(k, v); else for (const k of s.neg) add(k, -v); }
    for (let i = 0; i < nV * 3; i++) P[i] = base[i] + delta[i];
    for (let e = 0; e < nS; e++) { const v = src[e] * 3; gpos[e * 3] = P[v]; gpos[e * 3 + 1] = P[v + 1]; gpos[e * 3 + 2] = P[v + 2]; }
    Nb.fill(0); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < tri.length; t += 3) { const i0 = src[tri[t]] * 3, i1 = src[tri[t + 1]] * 3, i2 = src[tri[t + 2]] * 3; a.set(P[i0], P[i0 + 1], P[i0 + 2]); b.set(P[i1] - a.x, P[i1 + 1] - a.y, P[i1 + 2] - a.z); c.set(P[i2] - a.x, P[i2 + 1] - a.y, P[i2 + 2] - a.z); b.cross(c); for (const i of [i0, i1, i2]) { Nb[i] += b.x; Nb[i + 1] += b.y; Nb[i + 2] += b.z; } }
    for (let e = 0; e < nS; e++) { const v = src[e] * 3, l = Math.hypot(Nb[v], Nb[v + 1], Nb[v + 2]) || 1; gnor[e * 3] = Nb[v] / l; gnor[e * 3 + 1] = Nb[v + 1] / l; gnor[e * 3 + 2] = Nb[v + 2] / l; }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    // esqueleto sobre las articulaciones nuevas
    J.bones.forEach((bn, i) => { jw[i].set(0, 0, 0); for (const v of bn.h) jw[i].add(a.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); jw[i].multiplyScalar(1 / bn.h.length); });
    J.bones.forEach((bn, i) => { rest[i].copy(jw[i]); if (bn.p >= 0) rest[i].sub(jw[bn.p]); bones[i].position.copy(rest[i]); });
    esc.updateMatrixWorld(true); const M = new THREE.Matrix4(); bones.forEach((_, i) => skeleton.boneInverses[i].copy(M.makeTranslation(-jw[i].x, -jw[i].y, -jw[i].z)));
    // altura y escala
    let y0 = 1e9, y1 = -1e9; for (let e = 0; e < nS; e++) { y0 = Math.min(y0, gpos[e * 3 + 1]); y1 = Math.max(y1, gpos[e * 3 + 1]); }
    const k = H.alto / (y1 - y0); esc.scale.setScalar(k); esc.position.y = 0; mesh.position.y = -y0; H.k = k; H.y0 = y0; H.y1 = y1; H.cabezaY = (jw[J.bones.findIndex((b) => b.n === "head")].y - y0) * k;
    H.pintaColores(); if (H.actualizaPelo) H.actualizaPelo(); if (H.actualizaRopa) H.actualizaRopa(); H.pose(0, 0, true);
  };
  // animación procedural: parado / andando
  let fase = 0, amp = 0; const rot = (n, x = 0, y = 0, z = 0) => { const b = porNombre[n]; if (b) b.rotation.set(x, y, z); };
  H.pose = (dt, vel, fuerza) => {
    const t = performance.now() / 1000; amp += ((vel ? 1 : 0) - amp) * (fuerza ? 1 : 0.15); fase += dt * 5.2 * (vel ? 1 : 0.4);
    const s = Math.sin(fase) * amp, c = Math.cos(fase) * amp;
    const X = new THREE.Vector3(1, 0, 0), nom = (n) => J.bones.findIndex((q) => q.n === n);
    for (const L of ["L", "R"]) {   // postura calculada desde el reposo real de MakeHuman: piernas juntas, brazos colgando
      const sg = L === "L" ? 1 : -1, ph = L === "L" ? s : -s, ch = L === "L" ? c : -c;   // fase de este lado (ph>0: pierna adelantada)
      const iu = nom("upperarm01." + L), il = nom("lowerarm01." + L), iw = nom("wrist." + L);
      if (iu >= 0 && il >= 0 && iw >= 0) {
        const ua = jw[il].clone().sub(jw[iu]).normalize(), fa = jw[iw].clone().sub(jw[il]).normalize();
        const qu = new THREE.Quaternion().setFromUnitVectors(ua, new THREE.Vector3(ua.x * 0.3, -1, 0).normalize());
        const ql = new THREE.Quaternion().setFromUnitVectors(fa, new THREE.Vector3(ua.x * 0.25, -1, 0.25).normalize());
        const qs = new THREE.Quaternion().setFromAxisAngle(X, ph * 0.42);   // el brazo va al revés que la pierna del mismo lado
        porNombre["upperarm01." + L].quaternion.copy(qs.multiply(qu));
        const lw = porNombre["lowerarm01." + L]; lw.quaternion.copy(qu.clone().invert().multiply(ql)); lw.rotateX(-(0.15 * amp + Math.max(0, ph) * 0.35));
      }
      const pu = nom("upperleg01." + L), pl = nom("lowerleg01." + L), pf = nom("foot." + L);
      if (pu >= 0 && pl >= 0 && pf >= 0) {
        const ua = jw[pl].clone().sub(jw[pu]).normalize(), fa = jw[pf].clone().sub(jw[pl]).normalize();
        const qu = new THREE.Quaternion().setFromUnitVectors(ua, new THREE.Vector3(-Math.sign(ua.x) * 0.02, -1, 0).normalize());
        const ql = new THREE.Quaternion().setFromUnitVectors(fa, new THREE.Vector3(Math.sign(ua.x) * 0.04, -1, 0).normalize());
        const hip = -ph * 0.55, q1 = new THREE.Quaternion().setFromAxisAngle(X, hip).multiply(qu);
        porNombre["upperleg01." + L].quaternion.copy(q1);
        const flex = 0.05 + Math.max(0, ch) * 0.9, q2 = qu.clone().invert().multiply(ql).multiply(new THREE.Quaternion().setFromAxisAngle(X, flex));
        porNombre["lowerleg01." + L].quaternion.copy(q2);
        const q3 = q1.clone().multiply(q2).invert().multiply(new THREE.Quaternion().setFromAxisAngle(X, hip * 0.4 + flex * 0.3));   // el pie se mantiene plano
        porNombre["foot." + L].quaternion.copy(q3);
      }
    }
    rot("spine01", 0.03 * amp, s * 0.1); rot("spine03", 0.03 * amp + Math.sin(t * 1.6) * 0.012 * (1 - amp), -s * 0.16); rot("head", 0, s * 0.05);
    const r = porNombre.root; if (r && J.bones[0]) { const i = J.bones.findIndex((b) => b.n === "root"); r.position.y = rest[i].y + Math.abs(Math.sin(fase)) * 0.12 * amp; }
  };

  // ── pelo y cejas: cáscara de triángulos del cráneo inflada por la normal + cintas para las cejas; siguen al esqueleto y a los deslizadores
  H.pelo = { e: "corto", c: "#3b2a1d" }; H.ESTILOS = ["calvo", "rapado", "corto", "tupe", "cresta", "rizado", "largo", "afro", "melena", "ondas", "bob", "pixie", "coleta", "lob", "wolf"];
  const matP = new THREE.MeshMatcapMaterial({ vertexColors: true, color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const hpos = new Float32Array(nS * 3), hcol = new Float32Array(nS * 3), hgeo = new THREE.BufferGeometry();
  hgeo.setAttribute("position", new THREE.BufferAttribute(hpos, 3)); hgeo.setAttribute("normal", geo.attributes.normal); hgeo.setAttribute("color", new THREE.BufferAttribute(hcol, 3));
  hgeo.setAttribute("skinIndex", geo.attributes.skinIndex); hgeo.setAttribute("skinWeight", geo.attributes.skinWeight); hgeo.setIndex(new THREE.BufferAttribute(new Uint32Array(0), 1));
  const pelo = new THREE.SkinnedMesh(hgeo, matP); pelo.frustumCulled = false; pelo.bind(skeleton, new THREE.Matrix4()); esc.add(pelo);
  const NC = 11, cpos = new Float32Array(2 * NC * 2 * 3), ccol = new Float32Array(2 * NC * 2 * 3), cidx = [], csi = new Uint16Array(2 * NC * 2 * 4), csw = new Float32Array(2 * NC * 2 * 4), cgeo = new THREE.BufferGeometry();
  for (let b = 0; b < 2; b++) for (let i = 0; i < NC - 1; i++) { const a = (b * NC + i) * 2; cidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  cgeo.setAttribute("position", new THREE.BufferAttribute(cpos, 3)); cgeo.setAttribute("color", new THREE.BufferAttribute(ccol, 3)); cgeo.setAttribute("skinIndex", new THREE.BufferAttribute(csi, 4)); cgeo.setAttribute("skinWeight", new THREE.BufferAttribute(csw, 4)); cgeo.setIndex(cidx);
  const cejas = new THREE.SkinnedMesh(cgeo, matP); cejas.frustumCulled = false; cejas.bind(skeleton, new THREE.Matrix4()); esc.add(cejas);
  const NCOL = 44, NR = 16, kpos = new Float32Array(NCOL * NR * 3), kcol = new Float32Array(NCOL * NR * 3), ksi = new Uint16Array(NCOL * NR * 4), ksw = new Float32Array(NCOL * NR * 4), kidx = [], kgeo = new THREE.BufferGeometry();
  for (let r = 0; r < NR - 1; r++) for (let i = 0; i < NCOL - 1; i++) { const a = r * NCOL + i; kidx.push(a, a + 1, a + NCOL, a + 1, a + NCOL + 1, a + NCOL); }
  kgeo.setAttribute("position", new THREE.BufferAttribute(kpos, 3)); kgeo.setAttribute("color", new THREE.BufferAttribute(kcol, 3)); kgeo.setAttribute("skinIndex", new THREE.BufferAttribute(ksi, 4)); kgeo.setAttribute("skinWeight", new THREE.BufferAttribute(ksw, 4)); kgeo.setIndex(kidx);
  const cortina = new THREE.SkinnedMesh(kgeo, matP); cortina.frustumCulled = false; cortina.bind(skeleton, new THREE.Matrix4()); cortina.visible = false; esc.add(cortina);
  const ihead = J.bones.findIndex((b) => b.n === "head"), isHeadB = J.bones.map((b) => /^(head|jaw|eye|oculi|temporalis|orbicularis|oris|levator|risorius|tongue|special)/.test(b.n));
  for (let q = 0; q < 2 * NC * 2; q++) { csi[q * 4] = Math.max(0, ihead); csw[q * 4] = 1; }
  for (let q = 0; q < NCOL * NR; q++) { ksi[q * 4] = Math.max(0, ihead); ksw[q * 4] = 1; }
  const supB = J.bones.map((b) => /^(head|jaw|neck|spine|clavicle|shoulder|breast|oculi|temporalis)/.test(b.n)), hash = (i) => ((i * 2654435761) >>> 0) % 1000 / 1000;
  // ── peinados reales de MakeHuman (CC0, paquete hair01): malla de pelo ajustada a la cabeza con el archivo .mhclo
  let IDX = {}; try { IDX = await (await fetch(dir + "pelo/index.json")).json(); } catch (e) {}
  const ASSET = Object.fromEntries(Object.entries(IDX).map(([k, n]) => [n, k]));
  H.ESTILOS = [...H.ESTILOS, ...Object.keys(ASSET)];
  const matA = new THREE.MeshMatcapMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), assetsC = {};
  const cargaAsset = (key) => {
    if (assetsC[key]) return assetsC[key];
    const A = assetsC[key] = { listo: false };
    (async () => {
      const dj = await (await fetch(dir + "pelo/" + key + ".json")).json(), db = await (await fetch(dir + "pelo/" + key + ".bin")).arrayBuffer();
      const g = (k, T) => new T(db, dj.meta[k].o, dj.meta[k].n), ids = g("ids", Uint32Array), w = g("w", Float32Array), off = g("off", Float32Array), src2 = g("src", Uint32Array), uv2 = g("uv", Float32Array), tri2 = g("tri", Uint32Array), nE = dj.nE;
      const geo2 = new THREE.BufferGeometry(), pos = new Float32Array(nE * 3), si = new Uint16Array(nE * 4), sw = new Float32Array(nE * 4);
      for (let e = 0; e < nE; e++) { const m = src2[e]; let bk = 0; for (let k = 1; k < 3; k++) if (w[m * 3 + k] > w[m * 3 + bk]) bk = k; const v = ids[m * 3 + bk]; for (let c = 0; c < 4; c++) { si[e * 4 + c] = SI[v * 4 + c]; sw[e * 4 + c] = SW[v * 4 + c]; } }
      geo2.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo2.setAttribute("uv", new THREE.BufferAttribute(uv2, 2)); geo2.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo2.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); geo2.setIndex(new THREE.BufferAttribute(tri2, 1));
      const tex = await new Promise((ok) => new THREE.TextureLoader().load(dir + "pelo/" + key + ".png", ok)); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      const mat = matA.clone(); mat.map = tex; mat.matcap = matP.matcap; mat.needsUpdate = true;
      const mesh2 = new THREE.SkinnedMesh(geo2, mat); mesh2.frustumCulled = false; mesh2.bind(skeleton, new THREE.Matrix4()); mesh2.visible = false; esc.add(mesh2);
      Object.assign(A, { dj, ids, w, off, src2, nE, pos, geo2, mesh2, mat, listo: true }); H.actualizaPelo();
    })().catch((e) => console.warn("pelo", key, e));
    return A;
  };
  const actualizaAsset = () => {
    for (const k in assetsC) if (assetsC[k].listo) assetsC[k].mesh2.visible = false;
    const key = ASSET[H.pelo.e]; if (!key) return; const A = cargaAsset(key); if (!A.listo) return;
    const sc = {}; for (const ax of ["x", "y", "z"]) { const [a, b, den] = A.dj.scales[ax], i = ax === "x" ? 0 : ax === "y" ? 1 : 2; sc[ax] = Math.abs(P[a * 3 + i] - P[b * 3 + i]) / den; }
    const mp = new Float32Array(A.dj.nM * 3);
    for (let m = 0; m < A.dj.nM; m++) for (let i = 0; i < 3; i++) { let v = 0; for (let k = 0; k < 3; k++) v += A.w[m * 3 + k] * P[A.ids[m * 3 + k] * 3 + i]; mp[m * 3 + i] = v + A.off[m * 3 + i] * sc[["x", "y", "z"][i]]; }
    for (let e = 0; e < A.nE; e++) { const m = A.src2[e] * 3; A.pos[e * 3] = mp[m]; A.pos[e * 3 + 1] = mp[m + 1]; A.pos[e * 3 + 2] = mp[m + 2]; }
    A.geo2.attributes.position.needsUpdate = true; A.geo2.computeVertexNormals(); A.geo2.computeBoundingSphere();
    A.mat.color.set(H.pelo.c); A.mat.matcap = matP.matcap; A.mesh2.visible = true;
  };
  let ultEstilo = "", ultTri = tri;
  const col = new THREE.Color(), cl = (x, a, b) => Math.max(a, Math.min(b, x));
  H.actualizaPelo = () => {
    const yj = jw[ihead].y; let ymax = -1e9, cz = 0, n = 0, xmax = 0;
    for (let e = 0; e < nS; e++) { if (!isHeadB[gsi[e * 4]] && gpos[e * 3 + 1] < yj + 0.2) continue; const y = gpos[e * 3 + 1]; if (y < yj - 0.5) continue; ymax = Math.max(ymax, y); cz += gpos[e * 3 + 2]; n++; }
    cz /= n || 1; const hh = ymax - yj; let ysum = 0; for (let e = 0; e < nS; e++) { const y = gpos[e * 3 + 1]; if (y > yj + hh * 0.3 && y < yj + hh * 0.6 && gpos[e * 3 + 2] > cz - 1) xmax = Math.max(xmax, Math.abs(gpos[e * 3])); }
    const R = xmax || hh * 0.5; const st = ASSET[H.pelo.e] ? "calvo" : H.pelo.e, inc = new Uint8Array(nS), off = new Float32Array(nS);
    if (st !== "calvo") for (let e = 0; e < nS; e++) {
      const x = gpos[e * 3], y = gpos[e * 3 + 1], z = gpos[e * 3 + 2], t = (y - yj) / hh, fr = cl((z - cz) / R, -1, 1), sd = Math.abs(x) / R;
      const larg2 = st === "melena" || st === "ondas" || st === "bob" || st === "lob" || st === "wolf", cort = st === "lob" || st === "wolf", largo = st === "largo", afro = st === "afro", flec = st === "bob" || st === "pixie";
      if (!isHeadB[gsi[e * 4]] && !(largo && y > yj - hh * 1.5 && fr < 0.1 && sd < 1.1) && t < 0.3) continue;
      let thr = 0.62 - 0.38 * cl((1 - fr) / 2, 0, 1); thr -= 0.22 * cl((sd - 0.55) / 0.35, 0, 1) * cl(fr * 2, 0, 1); if (afro || st === "rizado") thr -= 0.06;
      if (largo) thr = fr < 0.25 ? -1.5 : 0.66; if (flec && fr > 0.2) thr = 0.55 + 0.1 * cl(0.5 - x / R * 0.8, 0, 1); if (st === "cresta" && sd > 0.3) continue;
      const el = (y - (yj + hh * 0.12)) / (hh * 0.88), ph = Math.atan2(Math.abs(x), z - cz);   // elevación y ángulo respecto al frente: línea del pelo natural
      let e0 = ph < 0.55 ? 0.57 : ph < 1.1 ? 0.57 - (ph - 0.55) / 0.55 * 0.8 : -0.23 - (ph - 1.1) / (Math.PI - 1.1) * 0.3;   // el pelo tapa las orejas
      if (flec && ph < 0.7) e0 = 0.52 + 0.04 * cl(1 - x / R, 0, 2); if ((st === "corto" || st === "tupe" || st === "pixie" || st === "rizado") && ph > 1.0) { const u = cl((ph - 1.15) / 0.3, 0, 1); e0 = 0.57 - 0.57 * u * u * (3 - 2 * u); if (ph > 1.45) e0 = 0; } if (cort && ph < 0.7) e0 = 0.5 + 0.06 * cl(1 - Math.abs(x) / R * 1.2, 0, 1); if (larg2 && ph > 0.55) e0 -= 0.3; if (afro || st === "rizado") e0 -= 0.12;
      if (ph < 1.05 && el < 0.4 && !largo) continue; if ((st === "corto" || st === "tupe" || st === "pixie" || st === "rizado") && y < yj + hh * (ph < 1.0 ? 0.62 : 0.97 - 0.06 * (1 - Math.cos(ph)) - 0.09)) continue;   // zona de ojos y cejas: nunca hay pelo
      if (largo) { if (fr > 0.2 && t < thr + 0.02) continue; if (t < thr) continue; } else if (el < e0 - 0.1) continue;
      inc[e] = 1; const fade = largo || st === "corto" || st === "tupe" || st === "pixie" || st === "rizado" ? 1 : cl((el - (e0 - 0.1)) / 0.1, 0, 1); const alto = cl((t - 0.7) / 0.3, 0, 1);
      let o = R * (st === "rapado" ? 0.012 : st === "afro" ? 0.3 : st === "rizado" ? 0.2 : largo ? 0.09 : st === "pixie" ? 0.08 : st === "corto" ? 0.045 : 0.07);
      if (st === "tupe") o += R * 0.2 * alto * cl(0.4 + fr, 0, 1); if (st === "pixie") o += R * 0.14 * alto; if (flec && fr > 0.2) o += R * 0.05; if (st === "cresta") o += R * 0.5 * alto; if (largo && t < 0.4) o += R * 0.05;
      if (ph > 1.1 && ph < 2.2 && sd > 0.8 && !largo && !(st === "corto" || st === "tupe" || st === "pixie" || st === "rizado")) o += R * 0.1; off[e] = Math.max(R * 0.006, o * fade * fade * (3 - 2 * fade));
    }
    // índice: solo triángulos con los 3 vértices dentro
    const ix = []; for (let t = 0; t < tri.length; t += 3) if (inc[tri[t]] && inc[tri[t + 1]] && inc[tri[t + 2]]) ix.push(tri[t], tri[t + 1], tri[t + 2]);
    hgeo.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); pelo.visible = ix.length > 0;
    col.set(H.pelo.c);
    for (let e = 0; e < nS; e++) { hpos[e * 3] = gpos[e * 3] + gnor[e * 3] * off[e]; hpos[e * 3 + 1] = gpos[e * 3 + 1] + gnor[e * 3 + 1] * off[e]; hpos[e * 3 + 2] = gpos[e * 3 + 2] + gnor[e * 3 + 2] * off[e]; const brillo = 1 + 0.45 * Math.exp(-Math.pow(((gpos[e * 3 + 1] - yj) / hh - 0.9) / 0.07, 2)), xr = gpos[e * 3] / R, raya = (st === "melena" || st === "ondas" || st === "bob") && Math.abs(xr) < 0.035 && (gpos[e * 3 + 1] - yj) / hh > 0.75 ? 0.5 : 1, v = ((st === "corto" || st === "tupe" || st === "pixie" || st === "rizado") ? 1 : brillo) * raya * (st === "rapado" ? 0.9 + 0.1 * hash(e) : (st === "corto" || st === "tupe" || st === "pixie" || st === "rizado") ? 0.9 : 0.8 + 0.22 * Math.sin(xr * 38 + 3 * Math.sin((gpos[e * 3 + 1] - yj) / hh * 7) + 6 * hash(e % 9)) + 0.12 * hash(e)); hcol[e * 3] = col.r * v; hcol[e * 3 + 1] = col.g * v; hcol[e * 3 + 2] = col.b * v; }
    hgeo.attributes.position.needsUpdate = true; hgeo.attributes.color.needsUpdate = true;
    // cortina de pelo largo (melena / ondas / bob): columnas que caen desde el cráneo y rodean cabeza, cuello y hombros
    const shortCur = st === "corto" || st === "tupe" || st === "pixie" || st === "rizado", cur = shortCur || st === "melena" || st === "ondas" || st === "bob" || st === "lob" || st === "wolf";
    cortina.visible = cur || st === "coleta";
    if (st === "coleta") {
      let zmx = -1e9, zmn = 1e9; for (let e = 0; e < nS; e++) { const t = (gpos[e * 3 + 1] - yj) / hh; if (t > 0.45 && t < 0.72) { zmx = Math.max(zmx, gpos[e * 3 + 2]); zmn = Math.min(zmn, gpos[e * 3 + 2]); } }
      const cz2 = (zmx + zmn) / 2, rz = (zmx - zmn) / 2, P0 = [0, yj + hh * 0.9, cz2 - rz * 0.55], P1 = [0, yj + hh * 1.3, cz2 - rz * 1.9], P2 = [0, yj - hh * 0.8, cz2 - rz * 2.1];
      const bz = (s, k) => (1 - s) * (1 - s) * P0[k] + 2 * s * (1 - s) * P1[k] + s * s * P2[k], dz = (s, k) => 2 * (1 - s) * (P1[k] - P0[k]) + 2 * s * (P2[k] - P1[k]);
      for (let r = 0; r < NR; r++) {
        const sN = r / (NR - 1), cx = 0.07 * hh * Math.sin(sN * 7) * sN, c = [cx, bz(sN, 1), bz(sN, 2)], T = [0, dz(sN, 1), dz(sN, 2)], tl = Math.hypot(T[1], T[2]) || 1, N2 = [0, T[2] / tl * -1, T[1] / tl];
        const rho = hh * (0.2 * (1 - 0.72 * sN) + 0.05 * Math.sin(sN * 3.14) + (sN < 0.06 ? -0.06 : 0));
        for (let i = 0; i < NCOL; i++) {
          const a = 2 * Math.PI * i / (NCOL - 1), q = r * NCOL + i, wob = 1 + 0.12 * Math.sin(a * 3 + sN * 6);
          kpos[q * 3] = c[0] + rho * wob * Math.cos(a); kpos[q * 3 + 1] = c[1] + rho * wob * Math.sin(a) * N2[1]; kpos[q * 3 + 2] = c[2] + rho * wob * Math.sin(a) * N2[2];
          const g = (0.8 + 0.28 * hash(i * 13 + 1) + 0.12 * Math.sin(i * 2.1 + sN * 3)) * (0.82 + 0.3 * sN) * (1 + 0.5 * Math.exp(-Math.pow((sN - 0.3) / 0.1, 2)) * (0.5 + 0.5 * Math.cos(a)));
          kcol[q * 3] = col.r * g; kcol[q * 3 + 1] = col.g * g; kcol[q * 3 + 2] = col.b * g;
        }
      }
      kgeo.attributes.position.needsUpdate = true; kgeo.attributes.color.needsUpdate = true;
    }
    if (cur) {
      let zmx = -1e9, zmn = 1e9; for (let e = 0; e < nS; e++) { const y = gpos[e * 3 + 1], t = (y - yj) / hh; if (t > 0.45 && t < 0.72 && (isHeadB[gsi[e * 4]] || t > 0.3)) { zmx = Math.max(zmx, gpos[e * 3 + 2]); zmn = Math.min(zmn, gpos[e * 3 + 2]); } }
      const cz2 = (zmx + zmn) / 2, sup = []; for (let e = 0; e < nS; e++) if (supB[gsi[e * 4]] && gpos[e * 3 + 1] < ymax + 0.1) sup.push(e);
      const yb0 = shortCur ? yj - hh * (st === "rizado" ? 0.5 : 0.32) : st === "bob" ? yj - hh * 0.02 : st === "lob" ? yj - hh * 0.7 : st === "wolf" ? yj - hh * 0.55 : st === "ondas" ? yj - hh * 1.25 : yj - hh * 1.6, phi0 = shortCur ? 0 : 0.62, ond = st === "ondas", dir = [], nrm = new Float32Array(NCOL), bobS = st === "bob";
      const yTop = (b) => yj + hh * ((shortCur ? 0.97 : 0.8) - 0.12 * b), prev = new Float32Array(NCOL);
      for (let r = 0; r < NR; r++) {
        const v = r / (NR - 1); let yRow = 0;
        // banda de vértices a la altura media de esta fila
        const ys = []; for (let i = 0; i < NCOL; i++) { const ph = phi0 + (2 * Math.PI - 2 * phi0) * i / (NCOL - 1), back = (1 - Math.cos(ph)) / 2, y0 = yTop(back), len = (y0 - (shortCur ? yb0 + (yj + hh * 0.58 - yb0) * (1 - ((u) => u * u * (3 - 2 * u))(cl((Math.min(ph, 2 * Math.PI - ph) - 1.15) / 0.3, 0, 1))) : yb0 - (bobS ? hh * 0.32 * (1 - back) : 0))) * (shortCur ? 1 : bobS ? 0.97 + 0.06 * hash(i * 7 + 3) : st === "wolf" ? 0.5 + 0.65 * hash(i * 7 + 3) : 0.9 + 0.2 * hash(i * 7 + 3)); ys.push(y0 - v * len); }
        const ymin = Math.min(...ys) - hh * 0.05, ymaxr = Math.max(...ys) + hh * 0.05, band = sup.filter((e) => gpos[e * 3 + 1] > ymin && gpos[e * 3 + 1] < ymaxr);
        for (let i = 0; i < NCOL; i++) {
          const ph = phi0 + (2 * Math.PI - 2 * phi0) * i / (NCOL - 1), y = ys[i], sx = Math.sin(ph), sz = Math.cos(ph); let m = 0;
          for (const e of band) { if (Math.abs(gpos[e * 3 + 1] - y) > hh * (v < 0.25 ? 0.035 : 0.09)) continue; const p = gpos[e * 3] * sx + (gpos[e * 3 + 2] - cz2) * sz; if (p > m) m = p; }
          if (m === 0) for (const e of band) { if (Math.abs(gpos[e * 3 + 1] - y) > hh * 0.2) continue; const p = gpos[e * 3] * sx + (gpos[e * 3 + 2] - cz2) * sz; if (p > m) m = p; }
          const lock = 1 + 0.07 * Math.sin(i * 1.7 + 1.3 * Math.sin(v * 3 + i)) * Math.min(1, v * 3); let rr = (m + R * ((shortCur ? 0.07 + 0.08 * Math.min(1, v * 4) * cl(1 - Math.abs(Math.min(ph, 2 * Math.PI - ph) - 1.6) / 0.9, 0, 1) : 0.03) + 0.07 * Math.min(1, v * 4)) + R * (shortCur ? (st === "rizado" ? 0.18 : 0.06) : ond ? 0.22 : st === "wolf" ? 0.2 : 0.12) * Math.pow(v, 1.1)) * lock; rr = Math.max(rr, prev[i] * 0.985); if ((bobS || st === "lob") && v > 0.7) rr *= 1 - 0.2 * ((v - 0.7) / 0.3) ** 1.5; prev[i] = rr;
          const pw = ond ? 0.16 * Math.sin(v * 9 + i * 0.55) * (0.4 + v) : shortCur ? 0 : 0.012 * Math.sin(v * 5 + i * 0.9), q = r * NCOL + i, ph2 = ph + pw;
          kpos[q * 3] = rr * Math.sin(ph2); kpos[q * 3 + 1] = y; kpos[q * 3 + 2] = cz2 + rr * Math.cos(ph2);
          const mech = shortCur ? 0.97 : 0.78 + 0.28 * hash(i * 13 + 1) + 0.12 * Math.sin(i * 2.1 + v * 3), g = shortCur ? mech * 0.93 : mech * (0.8 + 0.28 * v) * (1 + 0.5 * Math.exp(-Math.pow((v - 0.22) / 0.1, 2)) * (0.5 + 0.5 * Math.cos(ph * 2 - Math.PI)));
          kcol[q * 3] = col.r * g; kcol[q * 3 + 1] = col.g * g; kcol[q * 3 + 2] = col.b * g;
        }
      }
      kgeo.attributes.position.needsUpdate = true; kgeo.attributes.color.needsUpdate = true;
    }
    // cejas: cinta siguiendo la superficie de la cara
    const cara = []; for (let e = 0; e < nS; e++) if (isHeadB[gsi[e * 4]] && gpos[e * 3 + 2] > cz + R * 0.2 && gpos[e * 3 + 1] > yj + hh * 0.3) cara.push(e);
    const surf = (x, y) => { let b = [1e9, 1e9, 1e9, 1e9], bz = [0, 0, 0, 0]; for (const e of cara) { const d = (gpos[e * 3] - x) ** 2 + (gpos[e * 3 + 1] - y) ** 2; let k = 3; if (d >= b[k]) continue; while (k > 0 && d < b[k - 1]) { b[k] = b[k - 1]; bz[k] = bz[k - 1]; k--; } b[k] = d; bz[k] = gpos[e * 3 + 2]; } let w = 0, z = 0; for (let k = 0; k < 4; k++) { const ww = 1 / (b[k] + 1e-4); w += ww; z += bz[k] * ww; } return z / w; };
    const ceja = new THREE.Color(H.pelo.c).multiplyScalar(0.75); if (st === "calvo") ceja.set(H.pelo.c).multiplyScalar(0.8);
    for (let b = 0; b < 2; b++) {
      const eb = porNombre[b ? "eye.R" : "eye.L"], ex = jw[J.bones.findIndex((q) => q.n === (b ? "eye.R" : "eye.L"))], sg = Math.sign(ex.x) || 1, ew = Math.abs(ex.x);
      for (let i = 0; i < NC; i++) {
        const u = i / (NC - 1), x = ex.x + sg * ew * (-0.55 + u * 1.25), arco = 4 * (u - 0.35) * (0.35 - u) * -1 + 0, y0 = ex.y + hh * (0.16 + 0.05 * (u > 0.3 ? 1 : u / 0.3) * 0.7) - hh * 0.03 * Math.max(0, u - 0.65) * 2 + hh * 0.025 * (1 - ((u - 0.4) / 0.6) ** 2);
        const hw = hh * (0.007 + 0.009 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)) * (1 - u * 0.5)), z = surf(x, y0) + hh * 0.012;
        for (let k = 0; k < 2; k++) { const q = (b * NC + i) * 2 + k, yy = y0 + (k ? hw : -hw); cpos[q * 3] = x; cpos[q * 3 + 1] = yy; cpos[q * 3 + 2] = Math.max(z, surf(x, yy) + hh * 0.012); ccol[q * 3] = ceja.r; ccol[q * 3 + 1] = ceja.g; ccol[q * 3 + 2] = ceja.b; }
      }
    }
    cgeo.attributes.position.needsUpdate = true; cgeo.attributes.color.needsUpdate = true;
  };
  { const base0 = H.actualizaPelo; H.actualizaPelo = () => { base0(); actualizaAsset(); }; }

  // ── prendas modeladas: camiseta, pantalón y zapatos como mallas encima del cuerpo (siguen al esqueleto). Se recortan con planos limpios
  //    (dobladillo recto, mangas cortadas perpendiculares al brazo) en vez de colorear zonas del cuerpo. H.estiloRopa({ mangas:"corta"|"larga"|"sin", pantalon:{l:"largo"|"corto"}, zapatos:{e:"zapatillas"|"botas"|"descalzo"}, camiseta/pantalon/zapatos:{t:tipo} })
  H.ropa = { activa: true, mangas: "corta", pantalon: "largo", zapatos: "zapatillas", t: { camiseta: "tela", pantalon: "vaquero", zapatos: "liso" } };
  const PRN = ["camiseta", "pantalon", "zapatos"], prM = {}, prG = {}, bi = (n) => J.bones.findIndex((b) => b.n === n);
  const cod = J.bones.map((b) => /^(upperarm|lowerarm|shoulder)/.test(b.n) ? 1 : /^(wrist|finger|metacarpal)/.test(b.n) ? 2 : /^(pelvis|upperleg|lowerleg)/.test(b.n) ? 3 : /^(foot|toe)/.test(b.n) ? 4 : /^(head|neck|jaw|eye|oculi|orbicularis|oris|tongue|temporalis|levator|risorius|special)/.test(b.n) ? 5 : 0);
  const domC = new Uint8Array(nS); for (let e = 0; e < nS; e++) { let mj = 0, mw = -1; for (let c = 0; c < 4; c++) if (gsw[e * 4 + c] > mw) { mw = gsw[e * 4 + c]; mj = c; } domC[e] = cod[gsi[e * 4 + mj]]; }
  for (const k of PRN) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nS * 3), 3)); g.setAttribute("normal", geo.attributes.normal); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nS * 2), 2));
    g.setAttribute("skinIndex", geo.attributes.skinIndex); g.setAttribute("skinWeight", geo.attributes.skinWeight); g.setIndex(new THREE.BufferAttribute(new Uint32Array(0), 1));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshMatcapMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.frustumCulled = false; m.bind(skeleton, new THREE.Matrix4()); m.visible = false; esc.add(m); prM[k] = m; prG[k] = g;
  }
  H.pintaRopa = () => { for (const k of PRN) { const m = prM[k].material, c = H.colores[k] || "#cccccc", t = (H.ropa.t && H.ropa.t[k]) || "liso", sig = t + c; if (m.userData.sig !== sig) { m.userData.sig = sig; m.map = textura(t, c); m.needsUpdate = true; } } };
  H.estiloRopa = (R = {}) => {
    const r = H.ropa; if (R.mangas) r.mangas = R.mangas; if (R.pantalon && R.pantalon.l) r.pantalon = R.pantalon.l; if (R.zapatos && R.zapatos.e) r.zapatos = R.zapatos.e; if (R.activa !== undefined) r.activa = R.activa;
    for (const k of PRN) if (R[k] && R[k].t) r.t[k] = R[k].t; H.pintaColores(); H.actualizaRopa();
  };
  H.actualizaRopa = () => {
    const r = H.ropa; if (!r.activa) { for (const k of PRN) prM[k].visible = false; return; }
    let y0 = 1e9, y1 = -1e9; for (let e = 0; e < nS; e++) { const y = gpos[e * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; } const Hh = y1 - y0;
    const J3 = (n) => jw[bi(n)], hip = J3("upperleg01.L").y, ank = (J3("foot.L").y + J3("foot.R").y) / 2, rod = J3("lowerleg01.L").y, cuello = J3("neck01").y;
    const brazo = {}; for (const L of ["L", "R"]) { const S = J3("upperarm01." + L).clone(), W = J3("wrist." + L).clone(), a = W.clone().sub(S), len = a.length(); a.normalize(); const sg = Math.sign(S.x) || 1, e1 = new THREE.Vector3().crossVectors(a, new THREE.Vector3(0, 0, 1)).normalize(), e2 = new THREE.Vector3().crossVectors(a, e1); brazo[sg] = { S, a, len, e1, e2 }; }
    const zc = J3("spine01").z, eje = (x, y, z, c) => {                // coordenadas cilíndricas (u alrededor, v a lo largo) según la parte del cuerpo
      let ang, v; if (c === 1) { const B = brazo[x >= 0 ? 1 : -1], qx = x - B.S.x, qy = y - B.S.y, qz = z - B.S.z, al = qx * B.a.x + qy * B.a.y + qz * B.a.z, rx = qx - B.a.x * al, ry = qy - B.a.y * al, rz = qz - B.a.z * al; ang = Math.atan2(rx * B.e2.x + ry * B.e2.y + rz * B.e2.z, rx * B.e1.x + ry * B.e1.y + rz * B.e1.z); v = al; }
      else if (c === 3 || c === 4) { const s = J3("upperleg01." + (x >= 0 ? (J3("upperleg01.L").x >= 0 ? "L" : "R") : (J3("upperleg01.L").x >= 0 ? "R" : "L"))); ang = Math.atan2(x - s.x, z - s.z); v = y; } else { ang = Math.atan2(x, z - zc); v = y; }
      return [ang / (2 * Math.PI) * 5, v / Hh * 1.8 * 4.5]; };
    const par = {                                                       // [offset, banda de ajuste del corte]
      camiseta: { off: 0.017 * Hh }, pantalon: { off: 0.008 * Hh }, zapatos: { off: 0.016 * Hh } };
    const hem = hip - 0.03 * Hh, top = cuello - 0.012 * Hh, cintura = hip + 0.045 * Hh, corte = r.pantalon === "corto" ? rod + 0.035 * Hh : ank + 0.002 * Hh, caña = r.zapatos === "botas" ? ank + 0.13 * Hh : ank + 0.03 * Hh, banda = 0.014 * Hh;
    const tMax = r.mangas === "larga" ? 0.965 : 0.36;
    const q = new THREE.Vector3(), ok = { camiseta: new Uint8Array(nS), pantalon: new Uint8Array(nS), zapatos: new Uint8Array(nS) };
    for (const k of PRN) {
      const P = prG[k].attributes.position.array, UV = prG[k].attributes.uv.array, inc = ok[k], off = par[k].off;
      for (let e = 0; e < nS; e++) {
        const x = gpos[e * 3], y = gpos[e * 3 + 1], z = gpos[e * 3 + 2], c = domC[e]; let dentro = false, tt = 0, B = null;
        if (k === "camiseta") {
          if (c === 1) { if (r.mangas !== "sin") { B = brazo[x >= 0 ? 1 : -1]; tt = ((x - B.S.x) * B.a.x + (y - B.S.y) * B.a.y + (z - B.S.z) * B.a.z) / B.len; dentro = tt <= tMax; } }
          else if (c !== 2 && c !== 5) { dentro = y >= hem && y <= top; if (dentro && r.mangas === "sin" && Math.abs(x) > Math.abs(brazo[x >= 0 ? 1 : -1].S.x) * 0.95) dentro = false; }
        } else if (k === "pantalon") dentro = c !== 1 && c !== 2 && c !== 5 && y >= corte && y <= cintura;
        else dentro = r.zapatos !== "descalzo" && (c === 3 || c === 4) && y <= caña;
        inc[e] = dentro ? 1 : 0; if (!dentro) continue;
        let px = x + gnor[e * 3] * off, py = y + gnor[e * 3 + 1] * off, pz = z + gnor[e * 3 + 2] * off;
        if (k === "camiseta") { if (c === 1) { if (tt > tMax - banda / (B.len || 1)) { const d = (tMax - tt) * B.len; px = x + B.a.x * d + gnor[e * 3] * off; py = y + B.a.y * d + gnor[e * 3 + 1] * off; pz = z + B.a.z * d + gnor[e * 3 + 2] * off; } } else { if (y < hem + banda) py = hem; if (y > top - banda) py = top; } }
        else if (k === "pantalon") { if (y < corte + banda) py = corte; if (y > cintura - banda) py = cintura; }
        else { if (py > caña) py = caña; if (py < y0) py = y0; }
        P[e * 3] = px; P[e * 3 + 1] = py; P[e * 3 + 2] = pz; const uv = eje(x, y, z, c); UV[e * 2] = uv[0]; UV[e * 2 + 1] = uv[1];
      }
      const ix = []; for (let t = 0; t < tri.length; t += 3) if (inc[tri[t]] && inc[tri[t + 1]] && inc[tri[t + 2]]) ix.push(tri[t], tri[t + 1], tri[t + 2]);
      prG[k].setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); prG[k].attributes.position.needsUpdate = true; prG[k].attributes.uv.needsUpdate = true; prM[k].visible = ix.length > 0;
    }
    H.pintaRopa();
  };
  H.setMatcap = ((prev) => (mc) => { prev(mc); for (const k of PRN) { prM[k].material.matcap = mc; prM[k].material.needsUpdate = true; } })(H.setMatcap);
  // ── arma sostenida: el módulo común agarre.js (IK de dos manos, muñeca orientada y dedos cerrados sobre la empuñadura)
  H.ARMAS = ARMAS; H.arma = "";
  const ag = new Agarre(esc, () => matP.matcap, { mapa: "mh", u: 1 }); H.ag = ag; H.armaG = ag.armaG; H.fx = ag.fx;
  { const pr = new Prendas(esc, () => matP.matcap, { mapa: "mh", u: 1 }); H.pr = pr; H.PRENDAS = PRENDAS; H.viste = (l) => { pr.u = (H.y1 - H.y0) / 1.7; pr.viste(l || []); H.prendas = l || []; }; }   // H.viste(["casco","chaleco",...]) | {casco:"#hex"}
  H.aplicaArma = (dt = 0) => { if (!H.arma) return; ag.u = (H.y1 - H.y0) / 1.7; ag.aplica(dt, { tick: false, signoPalma: H.signo }); };   // tick:false: FiguraHumano mueve retroceso/bombeo/recarga por su cuenta
  { const pose0 = H.pose; H.pose = (dt, vel, fuerza) => { pose0(dt, vel, fuerza); if (!H.armaDespues) H.aplicaArma(dt); }; }   // H.armaDespues: quien anima las piernas después llama a aplicaArma
  H.setArma = (n) => { H.arma = n && n !== "ninguna" ? n : ""; ag.u = (H.y1 - H.y0) / 1.7 || 1; ag.setArma(H.arma); H.pose(0, 0, true); };
  H.setPelo = (e, c) => { if (e) H.pelo.e = e; if (c) H.pelo.c = c; H.actualizaPelo(); };
  H.setMatcap = ((prev) => (mc) => { prev(mc); matP.matcap = mc; matP.needsUpdate = true; H.pr.setMatcap(mc); ag.armaG.traverse((o) => { if (o.material && o.material.isMeshMatcapMaterial) { o.material.matcap = mc; o.material.needsUpdate = true; } }); for (const k in assetsC) if (assetsC[k].listo) { assetsC[k].mat.matcap = mc; assetsC[k].mat.needsUpdate = true; } })(H.setMatcap);
  H.pintaColores(); H.aplica();
  return H;
}
