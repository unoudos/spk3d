// Convierte la respuesta de una IA en un juego de Spk3d: la revisa y, si está bien, crea juegos/<nombre>/.
// Uso:  bun motor/tools/importa.mjs respuesta.txt        (--sobrescribir para rehacer un juego importado antes)
// By @uno_u_dos · https://github.com/unoudos
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fsNode } from "./fs_node.mjs";
import { sincroniza, portada, listaIds } from "./proyecto.mjs";
import { bonito } from "./json_compacto.mjs";
import { separa, revisa } from "./revisa.mjs";

const args = process.argv.slice(2), fichero = args.find((a) => !a.startsWith("--")), otra = args.includes("--sobrescribir");
const sale = (m) => { console.log(m); process.exit(1); };
if (!fichero) sale("Uso: bun motor/tools/importa.mjs respuesta.txt [--sobrescribir]");
let partes; try { partes = separa(readFileSync(fichero, "utf8")); } catch (e) { sale("ERROR: " + e.message); }
const { mapa, script } = partes, r = await revisa(mapa, script);
for (const a of r.avisos) console.log("Aviso: " + a);
if (r.errores.length) sale(r.errores.map((e) => "ERROR: " + e).join("\n") + "\n\nPega estos errores a la IA y pídele que devuelva el juego entero corregido.");

const fs = fsNode(fileURLToPath(new URL("../../", import.meta.url))), id = mapa.nombre, g = `juegos/${id}`;
if (await fs.existe(g)) {   // nunca se pisa un juego que no haya salido de aquí
  const j = (await fs.existe(g + "/juego.json")) ? JSON.parse(await fs.leer(g + "/juego.json")) : {};
  if (!j.importado) sale(`Ya hay un juego «${id}» que no es importado: cambia "nombre" en el mapa.`);
  if (!otra) sale(`El juego «${id}» ya existe: añade --sobrescribir para rehacerlo.`);
}
await fs.crea(g + "/assets/mapas");
await fs.escribir(g + "/index.html", (await fs.leer("motor/plantilla/jugar.html")).replace("/*CONFIG*/{}", () => JSON.stringify({ inicio: id, assets: "assets/" })));
await fs.escribir(`${g}/assets/mapas/${id}.js`, script);
await fs.escribir(`${g}/assets/mapas/${id}.json`, bonito({ ...mapa, scripts: [id + ".js"] }));
await fs.escribir(g + "/juego.json", JSON.stringify({ titulo: mapa.titulo || id, descripcion: "Juego hecho con Spk3d y una IA.", inicio: id, mapas: [id], tex: [], modelos: [], importado: true }, null, 1));
const L = await listaIds(fs); if (!L.includes(id)) L.push(id); await fs.escribir("juegos/lista.json", JSON.stringify(L));
await sincroniza(fs, id); await portada(fs);
console.log(`✓ Juego creado en ${g}\n  Ejecuta  bun editor.ts  y abre  http://localhost:8081/${g}/`);
