// Paisajes listos para el editor de circuitos: carretera, desierto, ciudad, o los tres seguidos. By @uno_u_dos · https://github.com/unoudos
// paisaje("cambia") → { ambiente, sector, decor, tema } para pasar a construyePista. Los tramos van por progreso (0–1) del recorrido.
const A = {
  carretera: { cielo: ["#2a5db0", "#cfe4f2"], niebla: "#cfe4f2", horizonte: "montanas", nubes: true },
  desierto: { cielo: ["#e0903c", "#f6dca8"], niebla: "#f2d8aa", cerca: 1800, lejos: 7500, horizonte: "dunas", nubes: false },
  ciudad: { cielo: ["#4c5d78", "#b0b8c6"], niebla: "#aab3c2", cerca: 1000, lejos: 5200, horizonte: "ciudad", nubes: true },
};
const SUELO = { carretera: [{ suelo: "asfalto" }, { suelo: "cesped" }, undefined], desierto: [{ suelo: "asfalto", tinte: ["#c9b08a", "#d6bd96"] }, { suelo: "arena", pared: "piedra", tinte: "#ffffff" }, { tinte: ["#a8662c", "#e6d2a0"] }], ciudad: [{ suelo: "asfalto", tinte: ["#8c8c94", "#9a9aa2"] }, { suelo: "losas", tinte: "#b8b8c0" }, undefined] };
const DECOR = {
  carretera: [{ tipo: "arbol", cada: 420, dmin: 60, dmax: 700, esc: [0.9, 1.6] }, { tipo: "roca", cada: 2400, dmin: 100, dmax: 500, esc: [0.8, 1.4] }],
  desierto: [{ tipo: "cactus", cada: 520, dmin: 60, dmax: 700, esc: [0.8, 1.5] }, { tipo: "roca", cada: 700, dmin: 80, dmax: 900, esc: [0.8, 2.2] }, { tipo: "arbusto", cada: 450, dmin: 40, dmax: 500, esc: [0.9, 1.4] }],
  ciudad: [{ tipo: "edificio", cada: 620, dmin: 90, dmax: 380, esc: [0.9, 1.3] }, { tipo: "farola", cada: 340, dmin: 20, dmax: 40, esc: [1, 1] }],
};
export const PAISAJES = { carretera: "Carretera con árboles", desierto: "Desierto", ciudad: "Ciudad", cambia: "Carretera → desierto → ciudad" };
export function paisaje(nombre) {
  const zonas = nombre === "cambia" ? [[0.3, "carretera"], [0.62, "desierto"], [1.01, "ciudad"]] : [[1.01, nombre in A ? nombre : "carretera"]];
  const de = (t) => zonas.find((z) => t < z[0])[1];
  const ambiente = [];
  if (zonas.length === 1) ambiente.push({ t: 0, ...A[zonas[0][1]] });
  else { ambiente.push({ t: 0, ...A.carretera }, { t: 0.28, ...A.carretera }, { t: 0.36, ...A.desierto }, { t: 0.6, ...A.desierto }, { t: 0.68, ...A.ciudad }, { t: 1, ...A.ciudad }); }
  return {
    tema: { cielo: A.carretera.cielo, niebla: A.carretera.niebla }, ambiente,
    sector: (k, N) => { const z = de(k / N), s = SUELO[z]; return { t: s[0], h: s[1], k: s[2] }; },
    decor: (k, N) => DECOR[de(k / N)],
  };
}
// Perfil de alturas a partir de una lista de elementos del editor: {tipo:"colina"|"salto", u:0–1, alto:unidades, largo:estaciones}
//  colina: sube y baja suave (sin escalón). salto: rampa de subida y corte seco (el coche despega). Siempre se ajusta a estaciones enteras.
export function perfilDe(items) {
  if (!items || !items.length) return null;
  const altura = (k, N, fin) => { let z = 0;
    for (const it of items) { const k0 = Math.round(it.u * N), L = Math.max(2, Math.round(it.largo || (it.tipo === "salto" ? 2 : 8)));
      if (it.tipo === "colina") { if (k >= k0 && k <= k0 + L) z += Math.sin((k - k0) / L * Math.PI) * it.alto; }
      else { const kk = fin && k === k0 + L ? k - 1e-6 : k; if (kk >= k0 && k <= k0 + L) z += (fin && k === k0 + L ? 1 : (k - k0) / L) * it.alto; } }
    return z; };
  return (k, N) => { const z0 = altura(k, N, false), z1 = altura(k + 1, N, true); return z0 || z1 ? [z0, z1] : null; };
}
