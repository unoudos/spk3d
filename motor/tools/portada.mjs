// Regenera la portada (index.html): escribe la lista de juegos dentro de la propia página, así funciona también abierta como fichero o desde spkui.
//   bun motor/tools/portada.mjs      (lo llama nuevo_juego.mjs; los datos salen de juegos/lista.json y juegos/<juego>/juego.json)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const raiz = fileURLToPath(new URL("../../", import.meta.url));
export function portada() {
  const L = JSON.parse(readFileSync(raiz + "juegos/lista.json", "utf8")), J = L.map((id) => { const j = JSON.parse(readFileSync(`${raiz}juegos/${id}/juego.json`, "utf8")); return { id, titulo: j.titulo, descripcion: j.descripcion }; });
  let h = readFileSync(raiz + "index.html", "utf8");
  h = h.replace(/\/\*JUEGOS\*\/[\s\S]*?\/\*FIN\*\//, "/*JUEGOS*/" + JSON.stringify(J) + "/*FIN*/"); writeFileSync(raiz + "index.html", h); return J.length;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) console.log("portada: " + portada() + " juegos");
