// Crea un circuito REAL a partir de OpenStreetMap (necesita internet; se ejecuta en tu PC):
//   bun motor/tools/osm_circuito.mjs "Circuit de Barcelona-Catalunya"                     (busca el circuito por nombre)
//   bun motor/tools/osm_circuito.mjs --bbox 41.56,2.24,41.58,2.27 --id montmelo            (sur,oeste,norte,este)
//   bun motor/tools/osm_circuito.mjs --archivo datos.json --id prueba                       (JSON de Overpass ya descargado)
// Opciones: --juego carreras (donde se guarda) · --vueltas 2 · --escala 31 (unidades por metro; 31 = tamaño real) · --ancho 16 (metros de asfalto) · --invertir (sentido contrario)
// Datos: © colaboradores de OpenStreetMap, licencia ODbL (https://www.openstreetmap.org/copyright). El mapa generado lleva la atribución y hay que mantenerla.
// By @uno_u_dos · https://github.com/unoudos
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { construyePista } from "./pista_lib.mjs";
import { sincroniza } from "./sincroniza.mjs";

const raiz = fileURLToPath(new URL("../../", import.meta.url)), UA = { "User-Agent": "Spk3d/1.0 (https://github.com/unoudos)", Accept: "application/json" };
const A = process.argv.slice(2), op = {}, libres = []; for (let i = 0; i < A.length; i++) { if (A[i].startsWith("--")) { const k = A[i].slice(2); if (k === "invertir") op[k] = true; else op[k] = A[++i]; } else libres.push(A[i]); }
const busca = libres.join(" ").trim(), juego = op.juego || "carreras", escala = +(op.escala || 31), vueltas = +(op.vueltas || 2), ancho = +(op.ancho || 16);
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 20);

async function json(url, opts = {}) { const r = await fetch(url, { headers: UA, ...opts }); if (!r.ok) throw new Error(`${url.split("?")[0]} → HTTP ${r.status}`); return r.json(); }
async function overpass(consulta) {
  const SRV = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
  for (let ronda = 1; ronda <= 3; ronda++) {
    for (const srv of SRV) {
      try { return await json(srv, { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(consulta) }); } catch (e) { console.log("  (" + e.message + ")"); }
    }
    if (ronda < 3) { console.log(`  servidores saturados, reintento en ${ronda * 8} s…`); await new Promise((r) => setTimeout(r, ronda * 8000)); }
  } throw new Error("no responde ningún servidor de Overpass; prueba más tarde o descarga el JSON (overpass-turbo.eu → Exportar → datos JSON) y usa --archivo datos.json");
}

// ─ une los tramos (ways) en cadenas y se queda con la mayor que cierre un bucle
export function cadenaCircuito(ways) {
  const util = ways.filter((w) => w.geometry && w.geometry.length > 1 && !/pit/i.test((w.tags && (w.tags.raceway || w.tags.service || w.tags.name)) || ""));
  const pts = (w) => w.geometry.map((g) => [g.lon, g.lat]), key = (p) => p[0].toFixed(7) + "," + p[1].toFixed(7), largo = (c) => c.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0), 0);
  const usados = new Set(), cadenas = [];
  for (const w0 of util.slice().sort((a, b) => b.geometry.length - a.geometry.length)) {
    if (usados.has(w0.id)) continue; usados.add(w0.id); let c = pts(w0), crece = true;
    while (crece && key(c[0]) !== key(c[c.length - 1])) { crece = false;
      for (const w of util) { if (usados.has(w.id)) continue; const p = pts(w), fin = key(c[c.length - 1]), ini = key(c[0]);
        if (key(p[0]) === fin) { c = c.concat(p.slice(1)); usados.add(w.id); crece = true; } else if (key(p[p.length - 1]) === fin) { c = c.concat(p.reverse().slice(1)); usados.add(w.id); crece = true; }
        else if (key(p[p.length - 1]) === ini) { c = p.slice(0, -1).concat(c); usados.add(w.id); crece = true; } else if (key(p[0]) === ini) { c = p.reverse().slice(0, -1).concat(c); usados.add(w.id); crece = true; } } }
    cadenas.push({ c, cerrada: key(c[0]) === key(c[c.length - 1]), len: largo(c) });
  }
  cadenas.sort((a, b) => (b.cerrada - a.cerrada) || (b.len - a.len)); return cadenas;
}

async function main() {
  let datos, nombre = busca || op.id || "circuito";
  if (op.archivo) datos = JSON.parse(readFileSync(op.archivo, "utf8"));
  else {
    let bbox = op.bbox;
    if (!bbox) {
      if (!busca) { console.log('Uso: bun motor/tools/osm_circuito.mjs "nombre del circuito"  |  --bbox sur,oeste,norte,este  |  --archivo datos.json'); process.exit(1); }
      console.log("Buscando «" + busca + "» en OpenStreetMap…"); const r = await json("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(busca));
      if (!r.length) throw new Error("no se encontró «" + busca + "»; usa --bbox"); const b = r[0].boundingbox.map(Number); nombre = r[0].display_name.split(",")[0]; bbox = [b[0] - 0.003, b[2] - 0.003, b[1] + 0.003, b[3] + 0.003].join(",");
      console.log("  → " + r[0].display_name + "\n  bbox " + bbox);
    }
    datos = await overpass(`[out:json][timeout:60];(way["highway"="raceway"](${bbox});way["leisure"="track"]["sport"~"motor|karting|motocross"](${bbox}););out geom;`);
  }
  const ways = (datos.elements || []).filter((e) => e.type === "way"); if (!ways.length) throw new Error("no hay pistas (highway=raceway) en esa zona");
  const cadenas = cadenaCircuito(ways), c = cadenas[0]; console.log(`  ${ways.length} tramos → ${cadenas.length} trazados; elijo el mayor (${Math.round(c.len * 111320 * Math.cos(c.c[0][1] * Math.PI / 180))} m aprox.${c.cerrada ? ", cerrado" : ", ABIERTO: se cierra con una recta"})`);
  let P = c.c.slice(); if (c.cerrada) P.pop(); if (op.invertir) P.reverse();
  const lat0 = P.reduce((s, p) => s + p[1], 0) / P.length, lon0 = P.reduce((s, p) => s + p[0], 0) / P.length, kx = Math.cos(lat0 * Math.PI / 180) * 111320 * escala, ky = 110574 * escala;
  const G = P.map((p) => [(p[0] - lon0) * kx + 6000, (p[1] - lat0) * ky + 6000]), id = op.id || "osm_" + slug(nombre), titulo = "Circuito " + nombre;
  const { mapa, info } = construyePista({ id, titulo, puntos: G, vueltas, semiancho: Math.round(ancho / 2 * escala), atribucion: "Datos de OpenStreetMap © colaboradores (ODbL)" });
  const dir = `${raiz}juegos/${juego}/`; if (!existsSync(dir)) throw new Error("no existe juegos/" + juego);
  writeFileSync(`${dir}assets/mapas/${id}.json`, JSON.stringify(mapa)); const jj = JSON.parse(readFileSync(dir + "juego.json", "utf8")); if (!jj.mapas.includes(id)) jj.mapas.push(id); writeFileSync(dir + "juego.json", JSON.stringify(jj, null, 1));
  sincroniza(juego);
  console.log(`Listo: ${titulo} — ${(info.longitud / escala / 1000).toFixed(2)} km, ${info.salas} salas, radio mínimo ${Math.round(info.radioMin / escala)} m${info.aviso.length ? "\n  ⚠ " + info.aviso.join("\n  ⚠ ") : ""}\n  Juégalo: http://localhost:8080/juegos/${juego}/jugar.html?mapa=${id}  (bun servidor.ts)\n  Datos © colaboradores de OpenStreetMap (ODbL) — la atribución sale en el juego.`);
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) main().catch((e) => { console.log("Error: " + e.message); process.exit(1); });
