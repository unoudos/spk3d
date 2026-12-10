// Revisa un juego de Spk3d (mapa + script) sin abrir el navegador y explica los fallos en cristiano,
// para poder pegárselos a la IA que lo escribió. Uso:  bun motor/tools/revisa.mjs <respuesta.txt | mapa.json> [script.js]
// By @uno_u_dos · https://github.com/unoudos
import { readFileSync } from "node:fs";
import { Mundo } from "../src/mundo.js";
import { Juego } from "../src/juego.js";

/** Saca el mapa y el script de lo que sea: la respuesta entera de un chat (bloques ```json y ```js) o un .json con "script" dentro. */
export function separa(texto, script = "") {
  const bloques = [...texto.matchAll(/```(\w*)[^\n]*\n([\s\S]*?)```/g)];
  let j = bloques.find((b) => /^json/i.test(b[1]) || b[2].trim().startsWith("{"))?.[2];
  const js = bloques.find((b) => /^(js|javascript)$/i.test(b[1]))?.[2];
  j ??= texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1);
  let mapa; try { mapa = JSON.parse(j); } catch (e) { throw new Error("el JSON del mapa no se puede leer (sin comentarios ni comas sobrantes): " + e.message); }
  const guion = script || js || mapa.script || ""; delete mapa.script; delete mapa.scripts;
  return { mapa, script: guion };
}

const dentro = (x, y, P) => { let c = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i][1] > y) !== (P[k][1] > y) && x < (P[k][0] - P[i][0]) * (y - P[i][1]) / (P[k][1] - P[i][1]) + P[i][0]) c = !c; return c; };

export async function revisa(mapa, script) {
  const E = [], A = [], error = (t) => E.includes(t) || E.push(t), aviso = (t) => A.includes(t) || A.push(t);
  if (mapa.formato !== 2) error('falta "formato": 2');
  if (!/^[a-z][a-z0-9_]{0,23}$/.test(mapa.nombre || "")) error('"nombre" debe empezar por letra y llevar solo minúsculas, números o _ (máximo 24)');
  const salas = Array.isArray(mapa.salas) ? mapa.salas : [];
  if (!salas.length) error('no hay salas');
  const ids = new Set();
  for (const s of salas) {
    if (!s.id) error("hay una sala sin id"); if (ids.has(s.id)) error("id de sala repetido: " + s.id); ids.add(s.id);
    if (!Array.isArray(s.poligono) || s.poligono.length < 3) error(`la sala "${s.id}" necesita un poligono de 3 puntos o más`);
    else if ((s.techo ?? 256) - (s.suelo ?? 0) < 70) error(`la sala "${s.id}" tiene el techo demasiado bajo (el jugador mide 56)`);
  }
  if (E.length) return { errores: E, avisos: A };
  // salas montadas unas sobre otras
  for (const a of salas) for (const b of salas) {
    if (a === b || a.pieza || b.pieza) continue;
    const c = [a.poligono.reduce((n, p) => n + p[0], 0) / a.poligono.length, a.poligono.reduce((n, p) => n + p[1], 0) / a.poligono.length];
    if (dentro(c[0], c[1], b.poligono)) error(`las salas "${a.id}" y "${b.id}" se pisan: solo pueden tocarse por el borde`);
  }
  let mundo; try { mundo = new Mundo(structuredClone(mapa)); } catch (e) { return { errores: [...E, e.message], avisos: A }; }
  const sobreSala = (x, y) => salas.some((s) => dentro(x, y, s.poligono));
  const ini = mapa.inicio;
  if (!ini || !sobreSala(ini.x, ini.y)) { error('"inicio" tiene que estar dentro de una sala'); return { errores: E, avisos: A }; }
  for (const [lista, nombre] of [["cosas", "la cosa"], ["npcs", "el personaje"], ["zonas", "la zona"], ["muebles", "el mueble"]])
    (mapa[lista] || []).forEach((o, i) => { if (!sobreSala(o.x, o.y)) error(`${nombre} ${o.id || i + 1} está fuera de las salas (x ${o.x}, y ${o.y})`); });
  for (const q of mapa.muebles || []) if (!Array.isArray(q.tam) || q.tam.length !== 3) error('cada mueble necesita "tam": [ancho, fondo, alto]');
  if (E.length) return { errores: E, avisos: A };

  // por dónde puede andar el jugador (con todas las puertas abiertas)
  for (const s of mundo.puertas) { s.techoActual = s.techo; s.estado = "abierta"; }
  const P = 10, visto = new Map(), clave = (x, y) => Math.round(x / P) + "," + Math.round(y / P), cola = [[ini.x, ini.y]];
  visto.set(clave(ini.x, ini.y), [ini.x, ini.y]);
  while (cola.length && visto.size < 200000) {
    const [x, y] = cola.pop(), z = mundo.suelo(x, y) ?? 0;
    for (const [dx, dy] of [[P, 0], [-P, 0], [0, P], [0, -P]]) {
      const nx = x + dx, ny = y + dy, k = clave(nx, ny); if (visto.has(k) || mundo.suelo(nx, ny) == null || mundo.bloqueaPaso(x, y, nx, ny, z)) continue;
      visto.set(k, [nx, ny]); cola.push([nx, ny]);
    }
  }
  const puntos = [...visto.values()], llega = (x, y, r) => puntos.some(([a, b]) => Math.hypot(a - x, b - y) < r);
  for (const s of salas) if (!s.pieza && !s.puerta && !puntos.some(([x, y]) => dentro(x, y, s.poligono)))
    error(`no se puede llegar a la sala "${s.id}": tiene que compartir al menos 60 unidades de borde con otra (o con una puerta), sin muebles en medio`);
  for (const c of mapa.cosas || []) if (!c.fijo && !llega(c.x, c.y, 38)) error(`no se puede coger "${c.id}": queda inalcanzable (¿dentro de un mueble o pegada a la pared?)`);
  for (const z of mapa.zonas || []) if (!llega(z.x, z.y, z.radio || 0)) error(`no se puede pisar la zona "${z.id}"`);

  const fija = mapa.mundo?.camara === "fija";
  for (const c of mapa.camaras || []) if (c.modo === "fija") { if (!ids.has(c.sala)) error(`hay una cámara para una sala que no existe: "${c.sala}"`); if (!c.desde || !c.mira) error(`la cámara de "${c.sala}" necesita "desde" y "mira" [x, y, altura]`); }
  if (fija) for (const s of salas) if (!s.puerta && !s.pieza && !(mapa.camaras || []).some((c) => c.modo === "fija" && c.sala === s.id)) error(`la sala "${s.id}" no tiene cámara fija`);

  await pruebaScript(mapa, mundo, script, { error, aviso, llega, salas });
  return { errores: E, avisos: A };
}

// Ejecuta el script con un jugador de mentira y lanza todos sus eventos para cazar nombres mal escritos y errores.
async function pruebaScript(mapa, mundo, script, { error, aviso, llega, salas }) {
  if (!script.trim()) { aviso("el juego no tiene script: no pasará nada"); return; }
  const puertas = new Set(salas.filter((s) => s.puerta).map((s) => s.id)), ini = mapa.inicio;
  let todo = false;
  const J = new Juego({ mundo, j: { x: ini.x, y: ini.y, z: 0 }, c: { hp: 100, armadura: 0, tiene: {}, mun: {}, elige() {} }, decir: async () => {}, elegir: async () => 0, aviso() {}, sonido() {}, irA() {}, batalla: async () => {}, error: (m) => error("script: " + m) });
  J.cargarMapa(structuredClone(mapa));
  const base = J.api.bind(J), aparecidos = new Set(), creados = new Set(), abiertas = new Set();
  J.api = () => { const a = base(); return { ...a, esperar: async () => {}, tiene: (o, n) => todo || a.tiene(o, n),
    abrir: (id) => { abiertas.add(id); a.abrir(id); }, cerrar: (id) => { abiertas.add(id); a.cerrar(id); },
    aparecer: (id, x, y, ...r) => { aparecidos.add(id); if (!llega(x, y, 38)) error(`aparecer("${id}") la pone donde no se puede coger (x ${x}, y ${y})`); a.aparecer(id, x, y, ...r); },
    crearNpc: (d) => { creados.add(d.id); a.crearNpc(d); } }; };
  const consola = console.error; console.error = () => {};
  try {
    J.ejecuta(script, "script");
    for (const vuelta of [false, true]) {
      todo = vuelta;
      const tablas = [J.man.empezar, J.man.matar, J.timers.map((t) => t.fn), ...[J.man.entrar, J.man.salir, J.man.hablar, J.man.recoger].flatMap((t) => Object.values(t))];
      if (J.perse?.alTocar) tablas.push([J.perse.alTocar]);
      for (const lista of tablas) for (const fn of [...lista]) await Promise.race([J.lanza(fn), new Promise((r) => setTimeout(r, 200))]);
    }
  } finally { console.error = consola; }
  const cosas = new Set([...(mapa.cosas || []).map((c) => c.id), ...aparecidos]), zonas = new Set((mapa.zonas || []).map((z) => z.id)), npcs = new Set([...(mapa.npcs || []).map((n) => n.id), ...creados]);
  for (const k in J.man.recoger) if (!cosas.has(k)) error(`el script espera recoger "${k}" pero no hay ninguna cosa con ese id`);
  for (const k in J.man.hablar) if (!npcs.has(k)) error(`el script espera hablar con "${k}" pero no hay ningún personaje con ese id`);
  for (const t of [J.man.entrar, J.man.salir]) for (const k in t) if (!zonas.has(k)) error(`el script usa la zona "${k}" pero no está en "zonas"`);
  for (const k of abiertas) if (!puertas.has(k)) error(`abrir("${k}"): no hay ninguna sala-puerta con ese id`);
  for (const s of salas) if (s.puerta?.manual && !abiertas.has(s.id)) aviso(`la puerta "${s.id}" es manual y ningún evento la abre`);
}

if (process.argv[1]?.endsWith("revisa.mjs")) {
  const [f, js] = process.argv.slice(2);
  if (!f) { console.log("Uso: bun motor/tools/revisa.mjs <respuesta.txt | mapa.json> [script.js]"); process.exit(2); }
  try {
    const { mapa, script } = separa(readFileSync(f, "utf8"), js ? readFileSync(js, "utf8") : "");
    const r = await revisa(mapa, script);
    for (const a of r.avisos) console.log("Aviso: " + a);
    for (const e of r.errores) console.log("ERROR: " + e);
    console.log(r.errores.length ? `\n${r.errores.length} error(es).` : "✓ El juego está bien montado."); process.exit(r.errores.length ? 1 : 0);
  } catch (e) { console.log("ERROR: " + e.message); process.exit(1); }
}
