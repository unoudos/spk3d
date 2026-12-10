// Lógica de proyectos de Spk3d (crear, listar, leer, guardar, sincronizar). No toca el disco directamente: usa un "adaptador" de archivos,
// así la misma lógica sirve con Bun/Node (fsNode, en editor.ts) y más adelante con spkui (PC y Android).
// Rutas siempre relativas a la raíz (la carpeta «nuevo») y con «/». Adaptador (todo async):
//   leer(r) → texto · escribir(r, texto) · existe(r) → bool · lista(r) → [{ nombre, dir }] · crea(r) (mkdir -p) · copia(de, a) (archivo o carpeta, sobrescribe)
// By @uno_u_dos · https://github.com/unoudos
import { bonito } from "./json_compacto.mjs";

const ID = /^[a-z][a-z0-9_]{0,23}$/, MAPA = /^[a-z][a-z0-9_]{0,31}\.(json|js)$/, MAX = 2 * 1024 * 1024;
const TEX_BASE = ["cesped", "ladrillo", "losas", "piedra"];
const KITS = { blaster: "kenney_blaster", survival: "kenney_survival", pueblo: "kenney_pueblo", coches: "kenney_coches", afps: "afps_weapons" };
export class ErrorProyecto extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const falla = (m, s) => { throw new ErrorProyecto(m, s); };

export const validaId = (id) => typeof id === "string" && ID.test(id);
export const validaMapa = (n) => typeof n === "string" && MAPA.test(n);
/** Ruta relativa segura (sin «..», sin rutas absolutas ni unidades); devuelve la ruta limpia o null. */
export function rutaSegura(r) {
  if (typeof r !== "string" || !r || r.length > 200 || /[\\:\0]/.test(r) || r.startsWith("/")) return null;
  const p = r.split("/"); return p.some((x) => x === "" || x === "." || x === "..") ? null : p.join("/");
}

export async function listaIds(fs) { return (await fs.existe("juegos/lista.json")) ? JSON.parse(await fs.leer("juegos/lista.json")) : []; }
async function exigeProyecto(fs, id) { if (!validaId(id)) falla("nombre de proyecto no válido"); if (!(await fs.existe(`juegos/${id}/juego.json`))) falla("no existe el proyecto " + id, 404); }

export async function listaProyectos(fs) {
  const out = [];
  for (const id of await listaIds(fs)) { try { const j = JSON.parse(await fs.leer(`juegos/${id}/juego.json`)); out.push({ id, titulo: j.titulo || id, descripcion: j.descripcion || "", mapas: j.mapas || [] }); } catch { out.push({ id, titulo: id, descripcion: "(no se puede leer juego.json)", mapas: [] }); } }
  return out;
}
export async function leeProyecto(fs, id) {
  await exigeProyecto(fs, id);
  const juego = JSON.parse(await fs.leer(`juegos/${id}/juego.json`));
  const archivos = (await fs.existe(`juegos/${id}/assets/mapas`)) ? (await fs.lista(`juegos/${id}/assets/mapas`)).filter((e) => !e.dir && validaMapa(e.nombre)).map((e) => e.nombre).sort() : [];
  return { id, juego, archivos };
}
export async function leeArchivo(fs, id, nombre) {
  await exigeProyecto(fs, id); if (!validaMapa(nombre)) falla("nombre de archivo no válido");
  const r = `juegos/${id}/assets/mapas/${nombre}`; if (!(await fs.existe(r))) falla("no existe " + nombre, 404); return fs.leer(r);
}
/** Guarda un mapa (.json) o un script (.js) del proyecto. Un mapa nuevo se añade solo a juego.json. */
export async function guardaArchivo(fs, id, nombre, texto) {
  await exigeProyecto(fs, id); if (!validaMapa(nombre)) falla("nombre de archivo no válido (minúsculas, números y _; termina en .json o .js)");
  if (typeof texto !== "string" || texto.length > MAX) falla("contenido no válido o demasiado grande");
  if (nombre.endsWith(".json")) { try { JSON.parse(texto); } catch (e) { falla("el JSON no es válido: " + e.message); } }
  await fs.crea(`juegos/${id}/assets/mapas`); await fs.escribir(`juegos/${id}/assets/mapas/${nombre}`, texto);
  if (nombre.endsWith(".json")) {
    const j = JSON.parse(await fs.leer(`juegos/${id}/juego.json`)), m = nombre.slice(0, -5);
    if (!(j.mapas || []).includes(m)) { j.mapas = [...(j.mapas || []), m]; await fs.escribir(`juegos/${id}/juego.json`, JSON.stringify(j, null, 1)); }
  }
  return { ok: true, nombre };
}

// ── Archivos de texto del juego (pantalla de código del editor): todo lo editable de juegos/<id>/ menos la copia del motor, las texturas y los modelos.
const EXT_TEXTO = /\.(js|json|html|css|md|txt|spk)$/i, OCULTO = /^(assets\/(motor|vendor|tex|modelos)(\/|$)|node_modules(\/|$)|\.)/;
const rutaEditable = (r) => { const p = rutaSegura(r); return p && EXT_TEXTO.test(p) && !OCULTO.test(p) && !p.split("/").some((x) => x.startsWith(".")) ? p : null; };
export async function listaFicheros(fs, id) {
  await exigeProyecto(fs, id); const out = [];
  const anda = async (dir, pre, nivel) => {
    for (const e of (await fs.lista(`juegos/${id}/${dir}`)).sort((a, b) => a.nombre.localeCompare(b.nombre))) {
      const r = pre + e.nombre; if (e.nombre.startsWith(".") || OCULTO.test(r + (e.dir ? "/" : ""))) continue;
      if (e.dir) { if (nivel < 3) await anda(dir + e.nombre + "/", r + "/", nivel + 1); } else if (EXT_TEXTO.test(e.nombre)) out.push(r);
    }
  };
  await anda("", "", 0); return out;
}
export async function leeFichero(fs, id, ruta) {
  await exigeProyecto(fs, id); const r = rutaEditable(ruta); if (!r) falla("ese archivo no se puede abrir desde el editor");
  const f = `juegos/${id}/${r}`; if (!(await fs.existe(f))) falla("no existe " + r, 404); return fs.leer(f);
}
export async function guardaFichero(fs, id, ruta, texto) {
  await exigeProyecto(fs, id); const r = rutaEditable(ruta); if (!r) falla("ese archivo no se puede guardar desde el editor (el motor, las texturas y los modelos son de solo lectura)");
  if (typeof texto !== "string" || texto.length > MAX) falla("contenido no válido o demasiado grande");
  if (/\.json$/i.test(r)) { try { JSON.parse(texto); } catch (e) { falla("el JSON no es válido: " + e.message); } }
  const m = /^assets\/mapas\/([^/]+)$/.exec(r); if (m && validaMapa(m[1])) return guardaArchivo(fs, id, m[1], texto);            // los mapas siguen el camino de siempre (se anotan en juego.json)
  const dir = r.includes("/") ? r.slice(0, r.lastIndexOf("/")) : ""; if (dir) await fs.crea(`juegos/${id}/${dir}`);
  await fs.escribir(`juegos/${id}/${r}`, texto); return { ok: true, ruta: r };
}

/** Pone al día assets/ del proyecto: copia el motor y SOLO las texturas y modelos que usa (igual que sincroniza.mjs). */
export async function sincroniza(fs, id) {
  await exigeProyecto(fs, id);
  const g = `juegos/${id}/`, A = g + "assets/";
  await fs.crea(A + "mapas");
  for (const d of ["src", "vendor"]) await fs.copia(`motor/${d}`, `${A}motor/${d}`);
  const cfg = JSON.parse(await fs.leer(g + "juego.json"));
  const ficheros = (await fs.lista(A + "mapas")).filter((e) => !e.dir && /\.(json|js)$/.test(e.nombre)).map((e) => e.nombre);
  const textos = await Promise.all(ficheros.map((f) => fs.leer(A + "mapas/" + f))), txt = textos.join("\n");
  const mapas = ficheros.map((f, i) => [f, textos[i]]).filter(([f]) => f.endsWith(".json")).map(([, t]) => JSON.parse(t));
  const texLib = (await fs.lista("motor/tex")).filter((e) => e.nombre.endsWith(".jpg")).map((e) => e.nombre.slice(0, -4)), tex = new Set([...TEX_BASE, ...(cfg.tex || [])]);
  for (const n of texLib) if (!n.endsWith("_n") && txt.includes(`"${n}"`)) tex.add(n);
  await fs.crea(A + "tex"); for (const n of tex) for (const v of [n, n + "_n"]) if (texLib.includes(v)) await fs.copia(`motor/tex/${v}.jpg`, `${A}tex/${v}.jpg`);
  const modelos = new Set(cfg.modelos || []), soloCoches = mapas.length > 0 && mapas.every((m) => m.mundo && m.mundo.fisica === "coche");
  if (!soloCoches) { modelos.add("kenney_blocky"); modelos.add("quaternius_ual"); }
  if (mapas.some((m) => m.mundo && m.mundo.combate)) modelos.add("afps_weapons");
  if (/"humano"/.test(txt)) modelos.add("makehuman");   // personajes humanos (en el mapa o creados desde el script)
  for (const [k, d] of Object.entries(KITS)) if (txt.includes(`"${k}:`) || (k === "coches" && mapas.some((m) => m.mundo && m.mundo.fisica === "coche"))) modelos.add(d);
  for (const d of modelos) { if (!(await fs.existe(`motor/modelos/${d}`))) continue; await fs.crea(A + "modelos"); await fs.copia(`motor/modelos/${d}`, `${A}modelos/${d}`); }
  for (const f of ["creditos.html", "creditos.json"]) await fs.copia("motor/" + f, A + f);
  if (cfg.red) await fs.copia("servidor.ts", g + "servidor.ts");
  return { tex: [...tex], modelos: [...modelos] };
}

/** Escribe la lista de juegos dentro de index.html (la portada), como portada.mjs. */
export async function portada(fs) {
  const L = await listaIds(fs), J = [];
  for (const id of L) { const j = JSON.parse(await fs.leer(`juegos/${id}/juego.json`)); J.push({ id, titulo: j.titulo || id, descripcion: j.descripcion || "" }); }
  let h = await fs.leer("index.html"); h = h.replace(/\/\*JUEGOS\*\/[\s\S]*?\/\*FIN\*\//, () => "/*JUEGOS*/" + JSON.stringify(J) + "/*FIN*/"); await fs.escribir("index.html", h); return J.length;
}

/** Proyecto nuevo e independiente a partir del ejemplo «hola» (como nuevo_juego.mjs). */
export const PLANTILLAS = { hola: "Vacío (hola mundo)", aventura: "Aventura: la casa de Marta (llave, puerta y tesoro)", plataformas: "Plataformas: saltos, monedas y una estrella" };
export async function nuevoProyecto(fs, id, titulo = id, plantilla = "hola") {
  if (!Object.hasOwn(PLANTILLAS, plantilla)) falla("plantilla desconocida");
  if (!validaId(id)) falla("el nombre debe empezar por letra y llevar solo minúsculas, números o _ (máx. 24)");
  if (typeof titulo !== "string" || !titulo.trim() || titulo.length > 80) falla("título no válido");
  if (await fs.existe(`juegos/${id}`)) falla(`ya existe el proyecto ${id}`, 409);
  await fs.crea(`juegos/${id}/assets/mapas`);
  await fs.escribir(`juegos/${id}/index.html`, (await fs.leer("motor/plantilla/jugar.html")).replace("/*CONFIG*/{}", () => JSON.stringify({ inicio: id, assets: "assets/" })));
  const dePl = plantilla !== "hola", mapa = JSON.parse(await fs.leer(dePl ? `motor/plantillas/${plantilla}/mapa.json` : "juegos/hola/assets/mapas/hola.json")); mapa.nombre = id; mapa.titulo = dePl ? mapa.titulo : titulo; mapa.scripts = [id + ".js"];
  await fs.escribir(`juegos/${id}/assets/mapas/${id}.json`, bonito(mapa));
  await fs.escribir(`juegos/${id}/assets/mapas/${id}.js`, await fs.leer(dePl ? `motor/plantillas/${plantilla}/mapa.js` : "juegos/hola/assets/mapas/hola.js"));
  await fs.escribir(`juegos/${id}/juego.json`, JSON.stringify({ titulo, descripcion: "Mi juego hecho con Spk3d.", inicio: id, mapas: [id], tex: [], modelos: [] }, null, 1));
  const L = await listaIds(fs); if (!L.includes(id)) L.push(id); await fs.escribir("juegos/lista.json", JSON.stringify(L));
  const r = await sincroniza(fs, id); await portada(fs); return { id, ...r };
}

// ── texturas propias del proyecto (editor de texturas): juegos/<id>/assets/tex/<nombre>.jpg · se envían en base64 ──
const NOM_TEX = /^[a-z][a-z0-9_]{0,31}$/;
export async function listaTexturas(fs, id) {
  await exigeProyecto(fs, id); const d = `juegos/${id}/assets/tex`; if (!(await fs.existe(d))) return [];
  return (await fs.lista(d)).filter((e) => !e.dir && /\.jpg$/.test(e.nombre) && NOM_TEX.test(e.nombre.slice(0, -4).replace(/_n$/, ""))).map((e) => e.nombre.slice(0, -4)).sort();
}
export async function guardaTextura(fs, id, nombre, b64) {
  await exigeProyecto(fs, id); const base = String(nombre).replace(/_n$/, "");
  if (!NOM_TEX.test(base)) falla("nombre no válido: usa minúsculas, números y _ (empieza por letra, máx. 32)");
  if (await fs.existe(`motor/tex/${base}.jpg`)) falla(`«${base}» ya es una textura del motor: elige otro nombre`);
  if (typeof b64 !== "string" || b64.length > 3.2 * 1024 * 1024) falla("imagen demasiado grande", 413);
  const buf = Buffer.from(b64, "base64"); if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) falla("no es un JPEG válido");
  const ruta = `juegos/${id}/assets/tex/${nombre}.jpg`; await fs.crea(`juegos/${id}/assets/tex`); await fs.escribir(ruta, buf); return { ok: true, ruta: `assets/tex/${nombre}.jpg` };
}

// ── audio propio del proyecto (pestaña Sonido): juegos/<id>/assets/sonidos/<nombre>.mp3|wav|ogg · en base64 ──
const NOM_SON = /^[a-z0-9][a-z0-9_-]{0,39}\.(mp3|wav|ogg)$/;
export async function listaSonidos(fs, id) {
  await exigeProyecto(fs, id); const d = `juegos/${id}/assets/sonidos`; if (!(await fs.existe(d))) return [];
  return (await fs.lista(d)).filter((e) => !e.dir && NOM_SON.test(e.nombre)).map((e) => e.nombre).sort();
}
export async function guardaSonido(fs, id, nombre, b64) {
  await exigeProyecto(fs, id); if (!NOM_SON.test(String(nombre))) falla("nombre no válido: minúsculas, números, - y _, acabado en .mp3, .wav u .ogg (máx. 40)");
  if (typeof b64 !== "string" || b64.length > 14 * 1024 * 1024) falla("audio demasiado grande (máx. unos 10 MB)", 413);
  const b = Buffer.from(b64, "base64"), ext = nombre.slice(nombre.lastIndexOf(".") + 1);
  const ok = ext === "wav" ? b.length > 44 && b.toString("latin1", 0, 4) === "RIFF" : ext === "ogg" ? b.toString("latin1", 0, 4) === "OggS" : b.length > 100 && (b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));
  if (!ok) falla("el archivo no parece un " + ext.toUpperCase() + " válido");
  await fs.crea(`juegos/${id}/assets/sonidos`); await fs.escribir(`juegos/${id}/assets/sonidos/${nombre}`, b); return { ok: true, ruta: `sonidos/${nombre}` };
}
