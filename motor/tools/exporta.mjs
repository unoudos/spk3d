// Copia un juego a otra carpeta lista para usar (ya es independiente): bun motor/tools/exporta.mjs carreras [salida]
// Antes pone al día su motor y recursos. Esa carpeta se puede abrir con spkui, empaquetar en un .wsk, copiar al móvil o a un hosting.
// By @uno_u_dos · https://github.com/unoudos
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sincroniza } from "./sincroniza.mjs";
const [id, salida = `dist/${id}`] = process.argv.slice(2), raiz = fileURLToPath(new URL("../../", import.meta.url));
if (!id || !existsSync(`${raiz}juegos/${id}/`)) { console.log("Uso: bun motor/tools/exporta.mjs nombre_del_juego [carpeta_de_salida]"); process.exit(1); }
sincroniza(id); rmSync(salida, { recursive: true, force: true }); cpSync(`${raiz}juegos/${id}`, salida, { recursive: true });
console.log(`Exportado ${id} → ${salida}/ (independiente: index.html + assets/)`);
