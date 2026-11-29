// Mando: perfil de botones/ejes para Spk3d (Gamepad API). Lo usa entrada.js y lo edita motor/mando.html.
// Un botón se guarda como "kKeyW" (tecla), "b7" (botón 7) o "a2+" / "a2-" (eje 2 empujado hacia + o -, p. ej. gatillos analógicos).
// Perfil por defecto = el de Spk3d (mapeo estándar: A salta, RT/RB disparan, X usa, B agacha, Y cambia de arma...).
export const ACCIONES = [
  { id: "fuego", nombre: "Disparar", def: ["b7", "b5"] },
  { id: "salto", nombre: "Saltar", def: ["b0"] },
  { id: "usar", nombre: "Usar / abrir / hablar", def: ["b2"] },
  { id: "agacharse", nombre: "Agacharse / bajar", def: ["b1"] },
  { id: "arma", nombre: "Arma siguiente", def: ["b3"] },
  { id: "armaPrev", nombre: "Arma anterior", def: ["b4"] },
  { id: "esquiva", nombre: "Esquivar", def: ["b10"] },
  { id: "volar", nombre: "Modo vuelo (activar)", def: ["b11"] },
  { id: "subir", nombre: "Subir (vuelo)", def: ["b12"] },
  { id: "pausa", nombre: "Pausa / menú", def: ["b9"] },
];
export const DEFECTO = () => ({
  version: 1, id: "", zona: 0.15, sensX: 18, sensY: 14, invertirY: false,
  ejes: { mx: [0, 1], my: [1, -1], ax: [2, 1], ay: [3, 1] },       // [índice de eje, signo]: mx derecha+, my adelante+, ax derecha+, ay abajo+
  botones: Object.fromEntries(ACCIONES.map((a) => [a.id, [...a.def]])),
});
export const teclas = new Set();                                    // teclas pulsadas ahora (mandos en modo teclado)
if (typeof addEventListener === "function") { addEventListener("keydown", (e) => teclas.add(e.code)); addEventListener("keyup", (e) => teclas.delete(e.code)); addEventListener("blur", () => teclas.clear()); }
const CLAVE = "spk3d.mando";
export function cargaPerfil() {
  try { const p = JSON.parse(localStorage.getItem(CLAVE)); if (p && p.botones) { const d = DEFECTO(); return { ...d, ...p, ejes: { ...d.ejes, ...p.ejes }, botones: { ...d.botones, ...p.botones } }; } } catch (e) {}
  return DEFECTO();
}
export function guardaPerfil(p) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) {} }
export function borraPerfil() { try { localStorage.removeItem(CLAVE); } catch (e) {} }
export function primerMando() { const l = (navigator.getGamepads && [...navigator.getGamepads()]) || []; return l.find((g) => g && g.connected) || null; }
export function pulsado(gp, tokens) {
  for (const t of tokens || []) {
    if (t[0] === "k") { if (teclas.has(t.slice(1))) return true; }
    else if (t[0] === "b") { const b = gp.buttons[+t.slice(1)]; if (b && (b.pressed || b.value > 0.6)) return true; }
    else if (t[0] === "a") { const v = gp.axes[+t.slice(1, -1)]; if (v !== undefined && (t.slice(-1) === "+" ? v > 0.6 : v < -0.6)) return true; }
  }
  return false;
}
// Lee el mando con el perfil: sticks con zona muerta + estado de cada acción
export function lee(gp, p) {
  gp = gp || { axes: [], buttons: [] }; const z = (v) => (Math.abs(v) < p.zona ? 0 : v), e = (k) => { const [i, s] = p.ejes[k]; return z(gp.axes[i] || 0) * s; };
  const b = {}; for (const a of ACCIONES) b[a.id] = pulsado(gp, p.botones[a.id]);
  return { mx: e("mx"), my: e("my"), ax: e("ax"), ay: e("ay") * (p.invertirY ? -1 : 1), sensX: p.sensX, sensY: p.sensY, b };
}
