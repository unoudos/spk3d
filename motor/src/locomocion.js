// Locomoción común a todas las figuras (Muneco, ModeloGLB, Soldado, FiguraHumano): evita que anden "locas".
//  · la velocidad se suaviza (un fotograma con un salto de posición ya no cambia de animación);
//  · el estado quieto/anda/corre tiene histéresis (no parpadea entre andar y correr en el umbral);
//  · la animación va ligada a la velocidad REAL: cada clip se reproduce a su ritmo natural (VEL_ANIM, en unidades/s;
//    la figura mide 56 u ≈ 1,8 m) para que los pies no patinen ni se aceleren.
// By @uno_u_dos
export const VEL_ANIM = { anda: 34, trota: 140, sprint: 215, agacha: 19 };
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export class Locomocion {
  constructor() { this.v = 0; this.est = "quieto"; this.sprint = false; }
  // vel = velocidad horizontal medida este fotograma (unidades/s). Devuelve "quieto" | "anda" | "corre".
  actualiza(dt, vel) {
    this.v += (Math.min(vel || 0, 480) - this.v) * (1 - Math.exp(-10 * Math.min(dt, 0.1)));
    const v = this.v;
    if (this.est === "quieto") { if (v > 22) this.est = "anda"; }
    else if (this.est === "anda") { if (v < 12) this.est = "quieto"; else if (v > 110) this.est = "corre"; }
    else if (v < 85) this.est = "anda";
    if (this.sprint ? v < 170 : v > 195) this.sprint = !this.sprint;
    return this.est;
  }
  // [clip, timeScale] de locomoción para el estado actual (nombres del maniquí de Quaternius)
  clip(agachado = false) {
    const v = this.v;
    if (agachado) return v > 12 ? ["Crouch_Fwd_Loop", lim(v / VEL_ANIM.agacha, 0.7, 1.6)] : ["Crouch_Idle_Loop", 1];
    if (this.est === "anda") return ["Walk_Loop", lim(v / VEL_ANIM.anda, 0.6, 2.2)];
    if (this.est === "corre") return this.sprint ? ["Sprint_Loop", lim(v / VEL_ANIM.sprint, 0.85, 1.5)] : ["Jog_Fwd_Loop", lim(v / VEL_ANIM.trota, 0.7, 1.4)];
    return ["Idle_Loop", 1];
  }
}
// Ángulo (yaw del juego: adelante = (−sin yaw, cos yaw)) hacia un vector (dx, dy) del juego.
export const yawHacia = (dx, dy) => Math.atan2(-dx, dy);
// Gira `a` hacia `b` por el camino corto, como mucho `max` radianes.
export const giraHacia = (a, b, max) => { let d = b - a; d -= Math.round(d / 6.283185307) * 6.283185307; return a + Math.max(-max, Math.min(max, d)); };
