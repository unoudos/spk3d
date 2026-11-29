// Crea un juego nuevo, completamente independiente:  bun motor/tools/nuevo_juego.mjs mijuego "Mi juego"
// juegos/mijuego/ trae su página, su copia del motor y sus recursos en assets/ (parte del ejemplo «Hola mundo»).
// By @uno_u_dos · https://github.com/unoudos
import { bonito } from "./json_compacto.mjs";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { sincroniza } from "./sincroniza.mjs";
import { portada } from "./portada.mjs";
const [id, titulo = id] = process.argv.slice(2);
if (!id || !/^[a-z][a-z0-9_]{0,23}$/.test(id)) { console.log('Uso: bun motor/tools/nuevo_juego.mjs nombre_sin_espacios "Título del juego"'); process.exit(1); }
const R = new URL("../../juegos/", import.meta.url), P = (f) => new URL(f, R), T = new URL("../plantilla/jugar.html", import.meta.url);
if (existsSync(P(id + "/"))) { console.log(`Ya existe juegos/${id}/`); process.exit(1); }
mkdirSync(P(id + "/assets/mapas/"), { recursive: true });
writeFileSync(P(id + "/index.html"), readFileSync(T, "utf8").replace("/*CONFIG*/{}", JSON.stringify({ inicio: id, assets: "assets/" })));
const mapa = JSON.parse(readFileSync(P("hola/assets/mapas/hola.json"), "utf8")); mapa.nombre = id; mapa.titulo = titulo; mapa.scripts = [id + ".js"];
writeFileSync(P(id + "/assets/mapas/" + id + ".json"), bonito(mapa));
writeFileSync(P(id + "/assets/mapas/" + id + ".js"), readFileSync(P("hola/assets/mapas/hola.js"), "utf8"));
writeFileSync(P(id + "/juego.json"), JSON.stringify({ titulo, descripcion: "Mi juego hecho con Spk3d.", inicio: id, mapas: [id], tex: [], modelos: [] }, null, 1));
const L = JSON.parse(readFileSync(P("lista.json"), "utf8")); if (!L.includes(id)) L.push(id); writeFileSync(P("lista.json"), JSON.stringify(L));
const r = sincroniza(id); portada();
console.log(`Listo: juegos/${id}/ (${r.tex.length} texturas, ${r.modelos.length} modelos). Ábrelo en http://localhost:8080/juegos/${id}/ con bun servidor.ts. Edita assets/mapas/${id}.json y ${id}.js`);
