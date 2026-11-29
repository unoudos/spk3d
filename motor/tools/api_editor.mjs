// API del editor de proyectos (sin servidor propio: recibe un Request y devuelve un Response; la usa editor.ts con Bun y se prueba con Node).
// Seguridad: solo toca juegos/<proyecto>/ a través de proyecto.mjs (nombres validados); exige la cabecera X-Spk3d (una página de otra web no puede
// añadirla sin permiso del navegador) y, salvo con --red, solo atiende a localhost. By @uno_u_dos · https://github.com/unoudos
import { ErrorProyecto, nuevoProyecto, listaProyectos, leeProyecto, leeArchivo, guardaArchivo, sincroniza, listaFicheros, leeFichero, guardaFichero, listaTexturas, guardaTextura, listaSonidos, guardaSonido } from "./proyecto.mjs";

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** crearApi({ fs, red }) → async (req) => Response | null  (null = no es de la API: que lo atienda el servidor de ficheros) */
export function crearApi({ fs, red = false }) {
  return async (req) => {
    const u = new URL(req.url); if (!u.pathname.startsWith("/api/")) return null;
    if (!red && !LOCAL.has(u.hostname)) return json({ error: "el editor solo acepta peticiones locales (usa --red para la tablet)" }, 403);
    if (req.headers.get("x-spk3d") !== "1") return json({ error: "falta la cabecera X-Spk3d" }, 403);
    const p = u.pathname.slice(5).split("/").map((s) => { try { return decodeURIComponent(s); } catch { return "\0"; } }), m = req.method;
    try {
      if (m === "GET" && p[0] === "proyectos" && p.length === 1) return json(await listaProyectos(fs));
      if (m === "POST" && p[0] === "proyecto" && p.length === 1) { const b = await cuerpoJson(req); return json(await nuevoProyecto(fs, b.id, b.titulo || b.id, b.plantilla || "hola"), 201); }
      if (p[0] === "proyecto" && p[1]) {
        if (m === "GET" && p.length === 2) return json(await leeProyecto(fs, p[1]));
        if (p[2] === "archivo" && p[3] && p.length === 4) {
          if (m === "GET") return new Response(await leeArchivo(fs, p[1], p[3]), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
          if (m === "PUT") return json(await guardaArchivo(fs, p[1], p[3], await cuerpoTexto(req)));
        }
        if (m === "GET" && p[2] === "ficheros" && p.length === 3) return json(await listaFicheros(fs, p[1]));
        if (p[2] === "f" && p.length > 3) {                                                                                  // /api/proyecto/<id>/f/<ruta con / …>
          const ruta = p.slice(3).join("/");
          if (m === "GET") return new Response(await leeFichero(fs, p[1], ruta), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
          if (m === "PUT") return json(await guardaFichero(fs, p[1], ruta, await cuerpoTexto(req)));
        }
        if (m === "GET" && p[2] === "texturas" && p.length === 3) return json(await listaTexturas(fs, p[1]));
        if (m === "PUT" && p[2] === "tex" && p[3] && p.length === 4) return json(await guardaTextura(fs, p[1], p[3], await cuerpoTexto(req)));
        if (m === "GET" && p[2] === "sonidos" && p.length === 3) return json(await listaSonidos(fs, p[1]));
        if (m === "PUT" && p[2] === "sonido" && p[3] && p.length === 4) return json(await guardaSonido(fs, p[1], p[3], await cuerpoTexto(req, 14 * 1024 * 1024)));
        if (m === "POST" && p[2] === "sincroniza" && p.length === 3) return json(await sincroniza(fs, p[1]));
      }
      return json({ error: "no existe esa ruta" }, 404);
    } catch (e) {
      if (e instanceof ErrorProyecto) return json({ error: e.message }, e.status);
      console.error("editor:", e); return json({ error: "error interno" }, 500);
    }
  };
}
async function cuerpoTexto(req, max = 2.2 * 1024 * 1024) { const t = await req.text(); if (t.length > max) throw new ErrorProyecto("contenido demasiado grande", 413); return t; }
async function cuerpoJson(req) { try { const b = JSON.parse(await cuerpoTexto(req)); if (!b || typeof b !== "object") throw 0; return b; } catch (e) { if (e instanceof ErrorProyecto) throw e; throw new ErrorProyecto("el cuerpo debe ser JSON"); } }
