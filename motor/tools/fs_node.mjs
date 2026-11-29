// Adaptador de archivos para Node/Bun: todas las rutas son relativas a `raiz` y no pueden salirse de ella. By @uno_u_dos
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, sep, dirname } from "node:path";
export function fsNode(raiz) {
  const R = resolve(raiz), P = (r) => { const f = resolve(R, r); if (f !== R && !f.startsWith(R + sep)) throw new Error("ruta fuera de la raíz: " + r); return f; };
  return {
    async leer(r) { return readFileSync(P(r), "utf8"); },
    async escribir(r, t) { mkdirSync(dirname(P(r)), { recursive: true }); writeFileSync(P(r), t); },
    async existe(r) { return existsSync(P(r)); },
    async lista(r) { return readdirSync(P(r), { withFileTypes: true }).map((e) => ({ nombre: e.name, dir: e.isDirectory() })); },
    async crea(r) { mkdirSync(P(r), { recursive: true }); },
    async copia(de, a) { mkdirSync(dirname(P(a)), { recursive: true }); cpSync(P(de), P(a), { recursive: true, force: true }); },
  };
}
