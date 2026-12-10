// Cámara en tercera persona "al hombro" y su puntería: el disparo sale del muñeco pero va a donde marca la mira.
// By @uno_u_dos · https://github.com/unoudos
const ATRAS = 75, HOMBRO = 22, ALTURA = 10;
const mirada = (yaw, pitch) => { const c = Math.cos(pitch); return { x: -Math.sin(yaw) * c, y: Math.cos(yaw) * c, z: Math.sin(pitch) }; };

export function camaraHombro(mundo, j, ojo, yaw, pitch) {              // posición de la cámara (coordenadas del juego); se acerca si hay pared
  const f = mirada(yaw, pitch), x = j.x + Math.cos(yaw) * HOMBRO - f.x * ATRAS, y = j.y + Math.sin(yaw) * HOMBRO - f.y * ATRAS, z = ojo + ALTURA - f.z * ATRAS;
  const q = Math.max(0.12, mundo.rayo(j.x, j.y, ojo, x, y, z) - 0.06);
  return { x: j.x + (x - j.x) * q, y: j.y + (y - j.y) * q, z: ojo + (z - ojo) * q };
}

export function punteria(mundo, j, ojo, yaw, pitch, bots) {            // dirección de disparo desde el muñeco hacia lo que hay bajo la mira
  const f = mirada(yaw, pitch), c = camaraHombro(mundo, j, ojo, yaw, pitch), LEJOS = 3000;
  let d = mundo.rayo(c.x, c.y, c.z, c.x + f.x * LEJOS, c.y + f.y * LEJOS, c.z + f.z * LEJOS) * LEJOS;
  for (const b of bots) {                                              // un enemigo bajo la mira está antes que la pared
    if (b.muerto > 0) continue; const bx = b.x - c.x, by = b.y - c.y, bz = b.z + 30 - c.z, t = bx * f.x + by * f.y + bz * f.z;
    if (t > 0 && t < d && Math.hypot(bx - f.x * t, by - f.y * t, bz - f.z * t) < 24) d = t;
  }
  let dx = c.x + f.x * d - j.x, dy = c.y + f.y * d - j.y, dz = c.z + f.z * d - ojo; const L = Math.hypot(dx, dy, dz);
  if (L < 60 || dx * f.x + dy * f.y + dz * f.z <= 0) return { dx: f.x, dy: f.y, dz: f.z };
  return { dx: dx / L, dy: dy / L, dz: dz / L };
}
