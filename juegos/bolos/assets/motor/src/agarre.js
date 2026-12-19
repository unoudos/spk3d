// Agarre de arma para esqueletos tipo Quaternius UAL (huesos DEF-*). Se aplica DESPUÉS de mixer.update():
//   const ag = new Agarre(modelo, matcap) ; ag.setArma("escopeta"|"pistola"|"") ; ... mixer.update(dt) ; ag.aplica(dt, fx)
// El arma manda: se coloca respecto a los hombros (sigue al torso animado) y las manos se adaptan a ella:
// IK de dos huesos en cada brazo, muñeca orientada con la empuñadura y dedos cerrados sobre ella.
// Todo se calcula en el espacio del modelo (metros, el modelo mira a +z). By @uno_u_dos
import * as THREE from "../vendor/three.module.js";

const V = THREE.Vector3, Q = THREE.Quaternion, UP = new V(0, 1, 0);
export const ARMAS = ["ninguna", "escopeta", "pistola"];

// ── armas procedurales (origen = punto de agarre de la mano derecha; cañón hacia +z)
function geometria(tipo, matcap) {
  const g = new THREE.Group(), mm = (c) => { const m = new THREE.MeshMatcapMaterial({ color: c }); m.matcap = matcap; return m; };
  const acero = mm(0x4a5059), madera = mm(0x8a5a30), negro = mm(0x25282c);
  const add = (geo, mat, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.x = rx; o.frustumCulled = false; g.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cil = (r, l) => { const c = new THREE.CylinderGeometry(r, r, l, 14); c.rotateX(Math.PI / 2); return c; };
  if (tipo === "pistola") {
    add(box(0.032, 0.04, 0.2), acero, 0, 0.03, 0.1); add(cil(0.009, 0.05), negro, 0, 0.03, 0.225);
    add(box(0.03, 0.1, 0.045), negro, 0, -0.03, -0.005, -0.2); add(box(0.02, 0.006, 0.05), negro, 0, 0.0, 0.06); add(box(0.008, 0.01, 0.01), negro, 0, 0.054, 0.19);
  } else {
    add(box(0.05, 0.065, 0.24), acero, 0, 0.05, 0.1); add(cil(0.018, 0.64), acero, 0, 0.07, 0.46); add(cil(0.0135, 0.5), acero, 0, 0.028, 0.4);
    add(box(0.058, 0.05, 0.17), madera, 0, 0.01, 0.38); add(box(0.046, 0.1, 0.3), madera, 0, 0.015, -0.2, 0.12); add(box(0.04, 0.1, 0.045), madera, 0, -0.035, 0.0, -0.25);
    add(box(0.012, 0.02, 0.012), negro, 0, 0.096, 0.77); add(box(0.052, 0.012, 0.1), negro, 0, -0.008, 0.08);
  }
  return g;
}

export const DEF = {
  escopeta: {
    // posición del arma respecto a los hombros (en unidades de brazo) y puntos de agarre en el sistema del arma (x = hacia fuera de la mano derecha)
    R: { p: [0, -0.04, 0.0], eje: [0, -0.35, 0.94], palma: [-1, 0, 0.0], curl: { idx: [0.7, 0.9, 0.7], dedos: [1.3, 1.5, 1.1], pulgar: [0.35, 0.5, 0.3] } },
    L: { p: [0, 0.0, 0.38], eje: [0, 0.1, 1], palma: [0.25, 1, 0.0], curl: { idx: [1.0, 1.2, 0.9], dedos: [1.2, 1.4, 1.1], pulgar: [0.2, 0.3, 0.2] } },
  },
  pistola: {
    // mano derecha: orientación y dedos medidos en la pose «Pistol_Aim_Neutral» de la Universal Animation Library (Quaternius, CC0)
    R: { p: [0.031, -0.035, 0.045], eje: [0, 0.23, 0.97], palma: [-1, -0.04, 0.03],
      curl: { idx: [0.0, 0.15, 0.15], med: [1.3, 1.1, 0.6], anu: [1.76, 0.7, 0.8], men: [1.89, 0.71, 0.52], pulgar: [0.1, 0.2, 0.2] },
      quat: { idx: [[-0.033, -0.706, 0.03, 0.706], [0.383, -0.028, 0.012, 0.923], [0.506, 0, 0, 0.862]], med: [[0.39, -0.551, 0.466, 0.572], [0.519, 0.054, -0.034, 0.852], [0.297, 0, 0.001, 0.955]], anu: [[0.55, -0.442, 0.538, 0.461], [0.325, 0.098, -0.034, 0.94], [0.391, 0, 0.001, 0.92]], men: [[0.587, -0.396, 0.556, 0.435], [0.325, 0.113, -0.038, 0.938], [0.257, 0, -0.001, 0.966]], pul: [[-0.386, 0.916, 0.112, 0.002], [0.235, -0.137, 0.225, 0.936], [0.478, 0, 0.001, 0.878]] } },
    // mano izquierda de apoyo: abraza la derecha por debajo y por el lado
    L: { p: [-0.031, -0.045, 0.055], eje: [0, 0.1, 1], palma: [1, 0.0, 0.0], curl: { idx: [0.9, 1.1, 0.8], med: [1.3, 1.1, 0.6], anu: [1.5, 0.9, 0.7], men: [1.6, 0.9, 0.6], pulgar: [0.1, 0.2, 0.2] } },
  },
};

const norm = (n) => n.replace(/\./g, "");
// nombres de huesos por esqueleto: brazo (upper, fore, hand) y dedos (idx, med, anu, men, pul; segmentos 1..3)
export const MAPAS = {
  ual: { sup: (L) => `DEF-upper_arm${L}`, ant: (L) => `DEF-forearm${L}`, man: (L) => `DEF-hand${L}`, dedo: (d, k, L) => `DEF-${{ idx: "f_index", med: "f_middle", anu: "f_ring", men: "f_pinky", pul: "thumb" }[d]}0${k}${L}` },
  mh: { sup: (L) => `upperarm01${L}`, ant: (L) => `lowerarm01${L}`, man: (L) => `wrist${L}`, dedo: (d, k, L) => `finger${{ pul: 1, idx: 2, med: 3, anu: 4, men: 5 }[d]}-${k}${L}` },
};
export class Agarre {
  // modelo: raíz del personaje (el que mira a +z); opt.mapa: "ual" | "mh"; opt.u: unidades del modelo por metro (UAL = 1)
  constructor(modelo, matcap, opt = {}) {
    this.m = modelo; this.matcap = matcap; this.tipo = ""; this.armaG = new THREE.Group(); this.armaG.visible = false; modelo.add(this.armaG); this.map = MAPAS[opt.mapa || "ual"]; this.u = opt.u || 1;
    this.b = {}; modelo.traverse((o) => { if (o.isBone) this.b[norm(o.name)] = o; });
    this.mano = { R: this.iniMano("R"), L: this.iniMano("L") };
    this.fx = { retro: 0, p: -1, rl: -1 }; this.baja = 0; this.bajaObj = 0; this.alza = 0;   // baja: 0 = arma en posición de tiro, 1 = arma bajada al andar/correr (bajaObj lo pone el personaje) this.libre = false; this.noQuat = true; this.una = true;   // pistola a una mano por defecto (ag.una = false → a dos manos)
  }
  bn(n) { return this.b[norm(n)]; }
  // matriz del modelo: posición de un hueso en el espacio del modelo
  mp(o, out = new V()) { return this.m.worldToLocal(o.getWorldPosition(out)); }
  mq(o) { const q = new Q(); const lista = []; for (let p = o; p && p !== this.m; p = p.parent) lista.push(p); for (let i = lista.length - 1; i >= 0; i--) q.multiply(lista[i].quaternion); return q; }
  ponQ(o, qm) { const pq = o.parent && o.parent !== this.m ? this.mq(o.parent) : new Q(); o.quaternion.copy(pq.invert().multiply(qm)); o.updateMatrixWorld(true); }
  giraA(o, desde, hasta) { const q0 = this.mq(o), qd = new Q().setFromUnitVectors(desde.clone().normalize(), hasta.clone().normalize()); this.ponQ(o, qd.multiply(q0)); }

  iniMano(L) {
    const M = this.map, h = this.bn(M.man(L)); if (!h) return null;
    const dedo = (d) => { const o = []; for (const k of [1, 2, 3]) { const b = this.bn(M.dedo(d, k, L)); if (b) o.push({ b, rest: b.quaternion.clone() }); } return o; };
    return { h, F: { idx: dedo("idx"), med: dedo("med"), anu: dedo("anu"), men: dedo("men"), pul: dedo("pul") }, yl: new V(0, 1, 0), nl: new V(1, 0, 0), largo: 0.1 };
  }
  // ejes de la mano calculados con el esqueleto actual: yl = dirección de los dedos, nl = normal de la palma (en el sistema local de la mano)
  geom(L) {
    const M = this.mano[L], mp = (o) => this.mp(o), qi = this.mq(M.h).invert(), d = (b) => mp(b).sub(mp(M.h)).applyQuaternion(qi);
    const med = M.F.med[0], idx = M.F.idx[0], men = M.F.men[0]; if (!med || !idx || !men) return;
    const vm = d(med.b); M.largo = vm.length(); M.yl = vm.normalize(); const lat = d(idx.b).sub(d(men.b)); lat.addScaledVector(M.yl, -lat.dot(M.yl)).normalize(); M.nl = new V().crossVectors(lat, M.yl).normalize();
  }
  setArma(t) {
    t = t && t !== "ninguna" ? t : ""; this.tipo = t; while (this.armaG.children.length) this.armaG.remove(this.armaG.children[0]);
    if (t) { this.armaG.add(geometria(t, typeof this.matcap === "function" ? this.matcap() : this.matcap)); this.armaG.visible = true; this.libre = false; if (this.armaG.parent !== this.m) this.m.add(this.armaG); } else this.armaG.visible = false;
    if (!t) this.suelta0();
  }
  suelta0() { for (const L of ["R", "L"]) { const M = this.mano[L]; if (!M) continue; for (const k in M.F) for (const f of M.F[k]) f.b.quaternion.copy(f.rest); } }
  dispara(pistola) { this.alza = 0.9; const f = this.fx; if (f.rl >= 0) return; f.retro = 1; this.tiros = (this.tiros || 0) + 1; if (pistola) { if (this.tiros % 8 === 0) f.rl = 0; } else f.p = 0; }
  // Al andar o correr el arma se baja (como en la vida real: nadie corre con la culata en el hombro); al disparar o recargar sube enseguida
  bajaTick(dt) { this.alza = Math.max(0, this.alza - dt); const obj = this.alza > 0 || this.fx.rl >= 0 ? 0 : this.bajaObj; this.baja += (obj - this.baja) * Math.min(1, dt * 7); }
  tick(dt) { this.bajaTick(dt); const f = this.fx; f.retro = Math.max(0, f.retro - dt * 9); if (f.p >= 0) { f.p += dt / 0.45; if (f.p > 1) f.p = -1; } if (f.rl >= 0) { f.rl += dt / 1.6; if (f.rl > 1) f.rl = -1; } }

  // IK de dos huesos hacia T (espacio del modelo); polo: dónde "apunta" el codo
  ik(L, T, polo) {
    const S0 = this.bn(this.map.sup(L)), E0 = this.bn(this.map.ant(L)), W0 = this.bn(this.map.man(L)); if (!S0 || !E0 || !W0) return;
    const S = this.mp(S0), E = this.mp(E0), W = this.mp(W0), A = E.distanceTo(S), F = W.distanceTo(E), v = T.clone().sub(S);
    let d = v.length(); d = Math.min(Math.max(d, Math.abs(A - F) + 1e-3), (A + F) * 0.998); const dir = v.clone().normalize(), a = (A * A - F * F + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - a * a));
    const pole = polo.clone().sub(dir.clone().multiplyScalar(polo.dot(dir))).normalize(), E2 = S.clone().add(dir.clone().multiplyScalar(a)).add(pole.multiplyScalar(h)), T2 = S.clone().add(dir.clone().multiplyScalar(d));
    this.giraA(S0, E.clone().sub(S), E2.clone().sub(S)); const W1 = this.mp(W0), E1 = this.mp(E0);
    this.giraA(E0, W1.clone().sub(E1), T2.clone().sub(E1));
  }
  // orienta la mano: dedos hacia `eje`, palma hacia `palma` (espacio del modelo)
  orientaMano(L, eje, palma, signo) {
    const M = this.mano[L]; if (!M) return; this.geom(L); const y = eje.clone().normalize(), n = palma.clone().sub(y.clone().multiplyScalar(palma.dot(y))).normalize(), x = new V().crossVectors(n, y).normalize();
    const nl = M.nl.clone().multiplyScalar(signo), xl = new V().crossVectors(nl, M.yl).normalize();
    const B = new THREE.Matrix4().makeBasis(x, y, n), Bl = new THREE.Matrix4().makeBasis(xl, M.yl, nl), q = new Q().setFromRotationMatrix(B.multiply(Bl.transpose()));
    this.ponQ(M.h, q);
  }
  centro(L) {   // centro de la mano cerrada (media de las articulaciones de los 4 dedos), en el espacio del modelo
    const M = this.mano[L], c = new V(), v = new V(); let n = 0; for (const k of ["idx", "med", "anu", "men"]) for (const f of M.F[k]) { c.add(this.mp(f.b, v)); n++; } return c.multiplyScalar(1 / (n || 1));
  }
  agarra(L, objetivo, eje, palma, curl, signo, polo, margen) {
    const M = this.mano[L]; this.geom(L); let T = objetivo.clone().addScaledVector(eje, -M.largo * 0.45);
    for (let it = 0; it < 3; it++) {    // bucle cerrado: se mide dónde quedan los dedos y se corrige la muñeca hasta que abracen el punto de agarre
      this.ik(L, T, polo); this.orientaMano(L, eje, palma, signo); this.cierra(L, curl, signo); this.m.updateMatrixWorld(true);
      const err = objetivo.clone().sub(this.centro(L)); if (err.length() < 0.004 * this.u) break; T.addScaledVector(err, 0.9);
    }
    if (this.pulgarAdelante) {   // pulgar tendido hacia delante a lo largo de la corredera, apoyado en el costado del arma
      const P = M.F.pul; if (P[0] && P[1]) { const d = this.pulgarAdelante.clone().addScaledVector(palma, 0.12);
        this.giraA(P[0].b, this.mp(P[1].b).sub(this.mp(P[0].b)), d); if (P[2]) { P[1].b.quaternion.copy(P[1].rest); P[2].b.quaternion.copy(P[2].rest); } this.m.updateMatrixWorld(true); }
    }
  }
  cierra(L, c, signo) {
    const M = this.mano[L]; if (!M) return;
    if (c.quat && !this.noQuat && this.map === MAPAS.ual && L === "R") { for (const k in c.quat) M.F[k].forEach((f, i) => f.b.quaternion.fromArray(c.quat[k][i])); return; }   // pose medida: mismo esqueleto, se copia tal cual
    const nl = M.nl.clone().multiplyScalar(signo), ejeM = new V().crossVectors(M.yl, nl).normalize().applyQuaternion(this.mq(M.h));   // eje de flexión (espacio del modelo)
    for (const [k, ang] of [["idx", c.idx], ["med", c.med || c.dedos], ["anu", c.anu || c.dedos], ["men", c.men || c.dedos], ["pul", c.pulgar]]) {
      M.F[k].forEach((f, i) => { const ax = ejeM.clone().applyQuaternion(this.mq(f.b.parent).invert()); f.b.quaternion.copy(new Q().setFromAxisAngle(ax, ang[i]).multiply(f.rest)); });
    }
  }

  // Coloca el arma y las manos. u = metros del modelo (el esqueleto ya está en metros)
  aplica(dt, opt = {}) {
    if (!this.tipo || this.libre) return;
    const SG = opt.signoPalma ?? { R: 1, L: -1 }; if (opt.tick !== false) this.tick(dt); this.m.updateMatrixWorld(true);
    const sR0 = this.bn(this.map.sup("R")), sL0 = this.bn(this.map.sup("L")); if (!sR0 || !sL0) return;
    const sR = this.mp(sR0), sL = this.mp(sL0), mid = sR.clone().add(sL).multiplyScalar(0.5), outR = Math.sign(sR.x - mid.x) || 1, anc = sR.distanceTo(sL) / 2;
    const eR = this.bn(this.map.ant("R")), wR = this.bn(this.map.man("R")), brazo = this.mp(eR).distanceTo(sR) + this.mp(wR).distanceTo(this.mp(eR)), f = this.fx, rl = f.rl, e = rl >= 0 ? Math.max(0, Math.min(1, rl / 0.18, (1 - rl) / 0.18)) : 0, w = rl >= 0 ? Math.max(0, 1 - Math.abs(rl - 0.45) / 0.15) : 0;
    const pis = this.tipo === "pistola", D = DEF[this.tipo], k = brazo / 0.62;   // k: escala de las proporciones del brazo
    // dirección del arma y punto de agarre derecho
    let pitch = pis ? 0.02 : 0.03; pitch += 0.2 * f.retro + (pis ? 0.6 : 0.5) * e - (pis ? 0.85 : 0.95) * this.baja; pitch += (this.apunta || 0) * (1 - this.baja); const yaw = pis ? 0 : 0.06;
    const dir = new V(-outR * Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).normalize(), Qw = new Q().setFromUnitVectors(new V(0, 0, 1), dir);
    const esc = pis ? 1.3 * Math.min(1.2, Math.max(0.6, this.mano.R.largo / (this.u * 0.122))) : 1, sw = (p) => new V(p[0] * outR, p[1], p[2]).multiplyScalar(this.u * esc).applyQuaternion(Qw);   // del sistema del arma al del modelo
    let grip;
    if (pis) {   // pistola a dos manos, brazos casi extendidos delante del pecho
      grip = this.una ? sR.clone().add(new V(-outR * 0.04 * k, -0.05 * k - 0.1 * e * k - 0.45 * k * this.baja, 0.8 * brazo * (1 - 0.3 * e - 0.4 * this.baja)))   // una mano: brazo derecho extendido delante del hombro
        : mid.clone().add(new V(outR * anc * 0.18, -0.1 * k - 0.12 * e * k - 0.4 * k * this.baja, 0.82 * brazo * (1 - 0.35 * e - 0.4 * this.baja)));
      grip.addScaledVector(dir, -0.04 * k * f.retro);
    } else {     // escopeta al hombro: la culata en el hueco del hombro derecho
      const culata = sR.clone().add(new V(-outR * 0.035 * k, -0.07 * k - 0.22 * k * e - 0.3 * k * this.baja, 0.1 * k + 0.04 * k * this.baja)); grip = culata.add(dir.clone().multiplyScalar(0.39 * k)); grip.addScaledVector(dir, -0.05 * k * f.retro);
    }
    this.pulgarAdelante = pis ? dir.clone() : null; this.armaG.position.copy(grip); this.armaG.quaternion.copy(Qw); this.armaG.scale.setScalar(this.u * esc);
    // manos
    const hmR = this.mano.R, hmL = this.mano.L, ejeW = (a) => new V(a[0] * outR, a[1], a[2]).applyQuaternion(Qw).normalize(), palmaW = (a) => new V(a[0] * outR, a[1], a[2]).applyQuaternion(Qw).normalize();
    const polo = (L) => new V((L === "R" ? outR : -outR) * 0.7, -1, -0.15);
    const TR = grip.clone().add(sw(D.R.p)), ejeR = ejeW(D.R.eje), palR = palmaW(D.R.palma);
    this.agarra("R", TR, ejeR, palR, { ...D.R.curl, quat: D.R.quat }, SG.R, polo("R"));
    let TL = grip.clone().add(sw(D.L.p)); const ejeL = ejeW(D.L.eje), palL = palmaW(D.L.palma);
    if (!pis && f.p >= 0) TL.addScaledVector(dir, -0.14 * k * Math.sin(Math.PI * f.p));                         // bombeo de la escopeta
    if (e > 0) { const cinto = sL.clone().add(new V(0, -0.62 * k, 0.1 * k)); TL.lerp(pis ? TL.clone().lerp(cinto, w) : TL.clone().lerp(cinto, w), e); }   // recarga: la izquierda baja al cinturón
    if (!(pis && this.una)) this.agarra("L", TL, ejeL, palL, D.L.curl, SG.L, polo("L"));   // con una mano la izquierda sigue la animación
    this.m.updateMatrixWorld(true);
  }
}
