// Física del jugador (sin render ni navegador): andar al estilo Quake 3, andar clásico, y volar.
// Solo habla con el mundo a través de sus preguntas (suelo, techo, bloqueaPaso), así que vale para salas y terreno.
import { ALTO, ESCALON } from "./mundo.js";

export const C = { vel: 320, accel: 10, aire: 1, friccion: 6, parada: 100, salto: 270, vuelo: 460 };
const CLASICA = { vel: 312, grav: 950, salto: 330 };
const PLAT = { vel: 300, grav: 1500, saltos: [520, 600, 760], doble: 480, corte: 220, suelo: 14, aire: 4.5, pison: -1100, coyote: 0.1, buffer: 0.12, combo: 0.25 };

export function nuevoJugador(x = 0, y = 0, z = 0, yaw = 0) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, suelo: false, vuela: false, yaw, pitch: 0 };
}
export const ojo = (j) => j.z + 41;
export const velocidad = (j) => Math.hypot(j.vx, j.vy);

function acelera(j, wx, wy, wv, a, h) {
  const add = wv - (j.vx * wx + j.vy * wy); if (add <= 0) return;
  const k = Math.min(add, a * h * wv); j.vx += k * wx; j.vy += k * wy;
}
function desliza(j, m, h, libre) {                                  // avanza y, si choca, se desliza por la pared quitando la velocidad que entra en ella
  if (libre) { j.x += j.vx * h; j.y += j.vy * h; return; }
  for (let k = 0; k < 3; k++) {
    const nx = j.x + j.vx * h, ny = j.y + j.vy * h, b = m.bloqueaPaso(j.x, j.y, nx, ny, j.z);
    if (!b) { j.x = nx; j.y = ny; return; }
    const vn = j.vx * b.nx + j.vy * b.ny;
    if (vn >= 0) { j.x = nx; j.y = ny; return; }
    j.vx -= b.nx * vn * 1.001; j.vy -= b.ny * vn * 1.001;
  }
}

// inp: { f, s (−1..1), yaw, pitch, salto (mantenido), pulso (recién pulsado), subir (−1..1, solo vuelo), atravesar }
export function paso(j, m, inp, dt, ev = () => {}) {
  if (m.cfg.fisica === "coche") return pasoCoche(j, m, inp, dt, ev);
  const n = Math.max(1, Math.ceil(dt / 0.0085)), h = dt / n, cfg = m.cfg, cl = cfg.fisica === "clasica", pl = cfg.fisica === "plataformas", grav = pl ? PLAT.grav : cl ? CLASICA.grav : cfg.gravedad;
  j.yaw = inp.yaw; j.pitch = inp.pitch || 0;
  const f = Math.max(-1, Math.min(1, inp.f || 0)), s = Math.max(-1, Math.min(1, inp.s || 0)), sy = Math.sin(inp.yaw), cy = Math.cos(inp.yaw);
  let wx = -sy * f + cy * s, wy = cy * f + sy * s; const wl = Math.hypot(wx, wy), mag = Math.min(1, wl); if (wl) { wx /= wl; wy /= wl; }
  const vmax = (pl ? PLAT.vel : cl ? CLASICA.vel : C.vel) * mag * (inp.velMul || 1);
  if (pl && wl > 0.1) { const o = Math.atan2(-wx, wy); let d = o - (j.cara ?? o); d = Math.atan2(Math.sin(d), Math.cos(d)); j.cara = (j.cara ?? o) + d * Math.min(1, 14 * dt); }
  else if (!pl) {                                                     // cuerpo visible (tercera persona): mira hacia donde anda; al disparar, hacia donde apunta
    if (!inp.cuerpo) j.cara = undefined;
    else { const o = inp.apunta ? inp.yaw : wl > 0.1 ? Math.atan2(-wx, wy) : (j.cara ?? inp.yaw); let d = o - (j.cara ?? o); d = Math.atan2(Math.sin(d), Math.cos(d)); j.cara = (j.cara ?? o) + d * Math.min(1, 10 * dt); }
  }
  let pulso = !!inp.pulso; if (j.tEsq > 0) j.tEsq -= dt; if (j.esqT > 0) j.esqT -= dt;
  for (let i = 0; i < n; i++) {
    if (j.vuela) { vuelo(j, m, inp, h, ev); continue; }
    if (j.suelo) {                                                    // ¿sigue pisando suelo? (bajar cuestas / salirse de un borde)
      const g = m.suelo(j.x, j.y, j.z);
      if (g !== null && j.z - g <= 0.5) { if (g > j.z) j.z = g; }
      else if (g !== null && j.z - g <= ESCALON) j.z = g;
      else j.suelo = false;
    }
    if (pl) saltaPl(j, inp, pulso, h, ev);
    else if (j.suelo && (inp.salto || pulso)) { j.vz = cl ? CLASICA.salto : C.salto; j.suelo = false; ev("salto"); }
    else if (pulso && !j.suelo && !j.dsal && !cl && cfg.dobleSalto !== false && cfg.fisica === "q3") { j.vz = Math.max(j.vz, 0) + C.salto * 0.85; j.dsal = true; ev("salto2"); }   // doble salto (estilo UT)
    if (inp.esq && !pl && !cl && cfg.esquiva !== false && j.suelo && (j.tEsq || 0) <= 0 && !j.vuela) {                  // esquiva (doble toque de una dirección): impulso lateral y un saltito
      const ef = Math.max(-1, Math.min(1, inp.esq.f || 0)), es = Math.max(-1, Math.min(1, inp.esq.s || 0)), ex = -sy * ef + cy * es, ey = cy * ef + sy * es, el = Math.hypot(ex, ey) || 1;
      j.vx = ex / el * 560; j.vy = ey / el * 560; j.vz = 140; j.suelo = false; j.tEsq = 0.9; j.esqT = 0.35; ev("esquiva");
    }
    pulso = false; inp.esq = null;
    if (pl) { const k = Math.min(1, (j.suelo ? PLAT.suelo : PLAT.aire) * h); if (j.pison) { j.vx = j.vy = 0; } else { j.vx += (wx * vmax - j.vx) * k; j.vy += (wy * vmax - j.vy) * k; } }
    else if (cl) { j.vx = wx * vmax; j.vy = wy * vmax; }                    // clásico: velocidad directa, el aire no se frena
    else if (j.suelo) {
      const sp = Math.hypot(j.vx, j.vy);
      if (sp > 0.1) { const ctl = sp < C.parada ? C.parada : sp, ns = Math.max(0, sp - ctl * C.friccion * h), k = ns / sp; j.vx *= k; j.vy *= k; } else j.vx = j.vy = 0;
      acelera(j, wx, wy, vmax, C.accel, h);
    } else acelera(j, wx, wy, vmax, C.aire, h);
    desliza(j, m, h, inp.atravesar);
    const g = m.suelo(j.x, j.y, j.z);
    if (!j.suelo) {
      const v0 = j.vz; j.vz -= grav * h; j.z += (v0 + j.vz) * 0.5 * h;
      const t = m.techo(j.x, j.y, j.z); if (j.z + ALTO > t) { j.z = t - ALTO; if (j.vz > 0) j.vz = 0; }
      if (g !== null && j.z <= g) { if (j.vz <= 0) { const imp = -j.vz; j.suelo = true; j.vz = 0; j.z = g; j.dsal = false; if (imp > 150) ev("aterrizar", imp); if (pl) { j.tAt = 0; j.aereo = 0; if (j.pison) { j.pison = false; ev("pisoton", imp); } } } else j.z = g; }
    } else if (g !== null) { if (g > j.z) j.z = g; else if (j.z - g <= ESCALON) j.z = g; else j.suelo = false; }
  }
  if (!j.vuela && m.suelo(j.x, j.y, j.z) === null) { /* fuera del mundo: se queda donde está */ }
}

// Plataformas: margen para saltar tras salir del borde (coyote), salto recordado, altura variable, doble salto, triple con combo y pisotón
function saltaPl(j, inp, pulso, h, ev) {
  j.coy = j.suelo ? PLAT.coyote : (j.coy ?? 0) - h; j.buf = pulso ? PLAT.buffer : (j.buf ?? 0) - h; j.tAt = (j.tAt ?? 9) + h; if (j.suelo) j.aereo = 0;
  if (j.buf > 0 && (j.suelo || j.coy > 0)) {
    j.nsal = j.tAt < PLAT.combo ? Math.min(2, (j.nsal || 0) + 1) : 0; j.vz = PLAT.saltos[j.nsal]; j.suelo = false; j.coy = 0; j.buf = 0; j.corta = true; ev("salto", j.nsal);
  } else if (j.buf > 0 && !j.suelo && j.aereo < 1 && !j.pison) { j.vz = PLAT.doble; j.aereo = 1; j.buf = 0; j.corta = true; j.nsal = 0; ev("salto", 3); }
  if (j.corta && !inp.salto && j.vz > PLAT.corte) { j.vz = PLAT.corte; j.corta = false; }
  if (j.vz <= 0) j.corta = false;
  if (inp.pison && !j.suelo && !j.pison) { j.pison = true; j.vz = PLAT.pison; ev("pison"); }
}

function vuelo(j, m, inp, h, ev) {
  const cp = Math.cos(inp.pitch || 0), sp = Math.sin(inp.pitch || 0), sy = Math.sin(inp.yaw), cy = Math.cos(inp.yaw), f = inp.f || 0, s = inp.s || 0, up = inp.subir || 0;
  let tx = -sy * cp * f + cy * s, ty = cy * cp * f + sy * s, tz = sp * f + up; const l = Math.hypot(tx, ty, tz); if (l > 1) { tx /= l; ty /= l; tz /= l; }
  const k = Math.min(1, 3 * h); j.vx += (tx * C.vuelo - j.vx) * k; j.vy += (ty * C.vuelo - j.vy) * k; j.vz += (tz * C.vuelo - j.vz) * k;
  desliza(j, m, h, inp.atravesar);
  j.z += j.vz * h;
  const g = m.suelo(j.x, j.y, j.z), t = Math.min(m.techo(j.x, j.y, j.z) - ALTO, m.cfg.techoVuelo);
  if (g !== null && j.z < g) { j.z = g; if (j.vz < 0) j.vz = 0; if (tz < -0.2 && Math.hypot(j.vx, j.vy) < 120) { j.vuela = false; j.suelo = true; ev("aterrizar", 0); } }
  if (j.z > t) { j.z = t; if (j.vz > 0) j.vz = 0; }
}

// ───── Coche: arcade. El coche tiene su propio rumbo (j.yaw); la velocidad se separa en "hacia delante" y "de lado": el agarre quita la de lado (derrape si es poco).
// inp: { f: acelerador/freno −1..1, s: volante −1..1 (+ = derecha), salto: freno de mano, velMul }. Unidades: 1 m ≈ 31 u.
export const CO = { acel: 700, freno: 1100, vmax: 1300, atras: 280, roz: 0.28, agarre: 7, agarreMano: 1.4, giro: 2.3, ancho: 15 };
export function pasoCoche(j, m, inp, dt, ev = () => {}) {
  const n = Math.max(1, Math.ceil(dt / 0.0085)), h = dt / n;
  const turbo = !!inp.turbo, f = turbo ? 1 : Math.max(-1, Math.min(1, inp.f || 0)), s = Math.max(-1, Math.min(1, inp.s || 0));
  const sala = m.salas[m.salaEn(j.x, j.y)], pre = sala ? sala.id[0] : "t", sup = pre === "h" ? "hierba" : pre === "k" ? "piano" : "asfalto"; j.sup = sup;   // por el prefijo del id de la sala: h = hierba, k = piano (bordillo)
  j.tSup = sup === "asfalto" ? Math.max(0, (j.tSup || 0) - dt * 2) : Math.min(4, (j.tSup || 0) + dt);          // tiempo seguido fuera del asfalto: el castigo crece poco a poco
  const rampa = Math.min(1, j.tSup / (sup === "hierba" ? 2.5 : 3)), kSup = sup === "hierba" ? 1 - 0.45 * rampa : sup === "piano" ? 1 - 0.2 * rampa : 1, vmax = CO.vmax * (inp.velMul || 1) * (turbo ? 1.45 : 1), vtop = vmax * kSup;   // fuera del asfalto el coche no pasa de vtop y se frena
  if (j.aire && j.suelo === true) { j.aire = false; j.vz = 0; j.vzs = 0; }              // alguien lo recolocó (reaparecer): deja de volar
  j.vuela = false; j.pitch = 0; j.aire = !!j.aire; j.vz = j.vz || 0; j.vzs = j.vzs || 0; j.cab = j.cab || 0;
  const G = m.cfg.gravedad || 800;
  for (let i = 0; i < n; i++) {
    const aire = j.aire;
    const fx0 = -Math.sin(j.yaw), fy0 = Math.cos(j.yaw); let vf0 = j.vx * fx0 + j.vy * fy0;
    j.yaw -= s * CO.giro * Math.max(-1, Math.min(1, vf0 / 160)) * (1 - 0.4 * Math.min(1, Math.abs(vf0) / vmax)) * h * (inp.salto ? 1.35 : 1) * (aire ? 0.2 : 1);   // más volante con velocidad, menos a tope; con freno de mano gira más
    const fx = -Math.sin(j.yaw), fy = Math.cos(j.yaw), rx = Math.cos(j.yaw), ry = Math.sin(j.yaw);
    let vf = j.vx * fx + j.vy * fy, vl = j.vx * rx + j.vy * ry;
    if (aire) { /* en el aire: sin motor, sin agarre, sin rozamiento */ }
    else if (f > 0) vf += (vf < 0 ? CO.freno : CO.acel * (turbo ? 2.6 : 1) * Math.max(0, 1 - vf / vmax)) * f * h * (inp.aceite ? 0.5 : 1);
    else if (f < 0) { if (vf > 0) vf += CO.freno * f * h; else if (vf > -CO.atras) vf += CO.acel * 0.6 * f * h; }
    if (!aire && vf > vtop) vf -= (vf - vtop) * Math.min(1, (sup === "hierba" ? 3.2 : 2.2) * h);
    if (!aire && sup === "piano") vf -= vf * 0.9 * h * (0.4 + rampa);                             // el bordillo frena suave, más si te quedas encima
    if (!aire) { vf -= vf * CO.roz * h * (f === 0 ? 2 : 1) * (inp.aceite ? 1.8 : 1); if (inp.salto) vf -= vf * 0.9 * h; }
    if (!aire) vl -= vl * Math.min(1, (inp.salto ? CO.agarreMano : CO.agarre * (sup === "hierba" ? 1 - 0.45 * rampa : 1)) * (inp.aceite ? 0.1 : 1) * h);   // aceite: casi sin agarre lateral, el coche patina
    j.vx = fx * vf + rx * vl; j.vy = fy * vf + ry * vl;
    const nx = j.x + j.vx * h, ny = j.y + j.vy * h, b = m.bloqueaPaso(j.x, j.y, nx, ny, j.z);
    if (b) {
      const vn = j.vx * b.nx + j.vy * b.ny;
      if (vn < 0) { if (vn < -120) ev("choque", -vn); j.vx -= 1.35 * vn * b.nx; j.vy -= 1.35 * vn * b.ny; j.vx *= 0.88; j.vy *= 0.88; }
      j.x += b.nx * 0.5; j.y += b.ny * 0.5;
    } else { j.x = nx; j.y = ny; }
    const g = m.suelo(j.x, j.y, j.z + (aire ? 0 : 60));
    if (g === null) { /* sin suelo: se queda como está */ }
    else if (j.aire) {
      j.vz -= G * h; j.z += j.vz * h;
      if (j.z <= g) { if (j.vz < -260) ev("aterriza", -j.vz); j.z = g; j.aire = false; j.vz = 0; j.vzs = 0; }
    } else {
      const gv = (g - j.z) / h, zb = j.z + j.vzs * h - 0.5 * G * h * h;               // ¿el suelo se aleja más rápido que la caída libre? → despega
      if (g < zb - 2 && j.vzs > 120) { j.aire = true; j.vz = j.vzs - G * h; j.z = zb; ev("despega", j.vzs); }
      else { j.z = g; j.vzs = Math.max(-900, Math.min(900, gv)); }
    }
  }
  j.suelo = !j.aire;
  // morro: sigue la pendiente del suelo (de pie) o la trayectoria (en el aire)
  const fx = -Math.sin(j.yaw), fy = Math.cos(j.yaw), vf1 = j.vx * fx + j.vy * fy; let objetivo;
  if (j.aire) objetivo = Math.atan2(j.vz, Math.max(80, Math.abs(vf1))) * 0.8;
  else { const a = m.suelo(j.x + fx * 45, j.y + fy * 45, j.z + 60), b = m.suelo(j.x - fx * 45, j.y - fy * 45, j.z + 60); objetivo = a !== null && b !== null ? Math.atan2(a - b, 90) : 0; }
  j.cab += (objetivo - j.cab) * Math.min(1, 10 * dt);
  j.vf = j.vx * -Math.sin(j.yaw) + j.vy * Math.cos(j.yaw);
}
