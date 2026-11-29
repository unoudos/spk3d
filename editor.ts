// Servidor del editor de Spk3d (Bun): sirve el editor y los juegos y guarda los proyectos en juegos/<nombre>/ (carpeta, assets y copia del motor).
// Uso:  bun editor.ts [puerto]          (por defecto 8081, solo accesible desde este PC)
//       bun editor.ts 8081 --red        (abre la red local, p. ej. para la tablet; cualquiera en tu wifi podría guardar proyectos: úsalo en una red de confianza)
// By @uno_u_dos · https://github.com/unoudos
import { networkInterfaces } from "node:os";
import { join, normalize, sep } from "node:path";
import { crearApi } from "./motor/tools/api_editor.mjs";
import { fsNode } from "./motor/tools/fs_node.mjs";

const RAIZ = import.meta.dir, RED = process.argv.includes("--red"), PUERTO = +(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || process.env.PORT || 8081);
const api = crearApi({ fs: fsNode(RAIZ), red: RED });

export function arranca(puerto = PUERTO) {
  return Bun.serve({
    port: puerto, hostname: RED ? "0.0.0.0" : "127.0.0.1",
    async fetch(req) {
      const r = await api(req); if (r) return r;
      const u = new URL(req.url); let ruta = decodeURIComponent(u.pathname); if (ruta.endsWith("/")) ruta += "index.html";
      const f = normalize(join(RAIZ, ruta)); if (!f.startsWith(RAIZ + sep) || /\.ts$|[\\/]\.git[\\/]/.test(f)) return new Response("No", { status: 403 });
      return (await Bun.file(f).exists()) ? new Response(Bun.file(f), { headers: { "cache-control": "no-store" } }) : new Response("No encontrado", { status: 404 });
    },
  });
}
if (import.meta.main) {
  arranca(); console.log(`Editor de Spk3d — puerto ${PUERTO}${RED ? " (abierto a la red local)" : " (solo este PC)"}`);
  console.log(`  Editor:  http://localhost:${PUERTO}/motor/editor.html`);
  if (RED) for (const l of Object.values(networkInterfaces())) for (const a of l || []) if (a.family === "IPv4" && !a.internal) console.log(`  En red:  http://${a.address}:${PUERTO}/motor/editor.html`);
}
