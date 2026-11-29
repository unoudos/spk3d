// Servidor de red de Spk3d (Bun): sirve los ficheros del juego y reenvía mensajes entre los jugadores de una sala por WebSocket (TCP).
// Uso:  bun servidor.ts [puerto]      (por defecto 8080)   → en cada móvil/PC de la misma wifi: http://IP-DEL-PC:8080/juegos/carreras/
// By @uno_u_dos · https://github.com/unoudos
import { networkInterfaces } from "node:os";
import { existsSync } from "node:fs";
import { join, normalize, sep } from "node:path";

const RAIZ = import.meta.dir, PUERTO = +(process.argv[2] || process.env.PORT || 8080), MAX = 6;
type Dat = { id: number; sala: string; nombre: string; coche: string };
type Sala = { cod: string; jugadores: Map<number, any>; host: number; empezada: boolean };
const salas = new Map<string, Sala>(); let siguiente = 1;
const envia = (ws: any, m: object) => { try { ws.send(JSON.stringify(m)); } catch {} };
const todos = (s: Sala, m: object, menos = -1) => { for (const [id, w] of s.jugadores) if (id !== menos) envia(w, m); };
const lista = (s: Sala) => [...s.jugadores].map(([id, w]) => ({ id, nombre: w.data.nombre, coche: w.data.coche }));

export function arranca(puerto = PUERTO) {
  const srv = Bun.serve({
    port: puerto, hostname: "0.0.0.0",
    fetch(req, server) {
      const u = new URL(req.url);
      if (u.pathname === "/ws") return server.upgrade(req, { data: { id: 0, sala: "", nombre: "", coche: "" } as Dat }) ? undefined : new Response("WebSocket", { status: 400 });
      let r = decodeURIComponent(u.pathname); if (r.endsWith("/")) r += "index.html";
      const f = normalize(join(RAIZ, r)); if (!f.startsWith(RAIZ + sep) || f.endsWith(".ts")) return new Response("No", { status: 403 });
      return Bun.file(f).exists().then((ok) => (ok ? new Response(Bun.file(f)) : new Response("No encontrado", { status: 404 })));
    },
    websocket: {
      message(ws, raw) {
        let m: any; try { m = JSON.parse(String(raw)); } catch { return; }
        const d = ws.data as Dat;
        if (m.t === "hola") {
          if (d.sala) return; const cod = String(m.sala || "").trim().toUpperCase().slice(0, 12) || "SALA"; let s = salas.get(cod);
          if (!s) { s = { cod, jugadores: new Map(), host: 0, empezada: false }; salas.set(cod, s); }
          if (s.empezada) return envia(ws, { t: "error", msg: "La carrera de esta sala ya ha empezado" });
          if (s.jugadores.size >= MAX) return envia(ws, { t: "error", msg: "Sala llena (máx. " + MAX + ")" });
          d.id = siguiente++; d.sala = cod; d.nombre = String(m.nombre || "Jugador").slice(0, 14); d.coche = /^[a-z0-9-]{1,24}$/.test(String(m.coche)) ? String(m.coche) : ""; s.jugadores.set(d.id, ws); if (!s.host) s.host = d.id;
          envia(ws, { t: "bienvenida", id: d.id, host: s.host, sala: cod, jugadores: lista(s) }); todos(s, { t: "entra", id: d.id, nombre: d.nombre, coche: d.coche }, d.id); return;
        }
        const s = salas.get(d.sala); if (!s) return;
        if (m.t === "empieza" && d.id === s.host && !s.empezada) { s.empezada = true; todos(s, { t: "empieza", orden: [...s.jugadores.keys()], ias: Math.max(0, Math.min(MAX, Math.floor(+m.ias || 0))) }); }
        else if (m.t === "lobby" && d.id === s.host) { s.empezada = false; todos(s, { t: "lobby", jugadores: lista(s), mapa: typeof m.mapa === "string" && /^[a-z0-9_]{1,24}$/.test(m.mapa) ? m.mapa : undefined }); }
        else if (m.t === "est" || m.t === "ev" || m.t === "ia") todos(s, { ...m, de: d.id }, d.id);
      },
      close(ws) {
        const d = ws.data as Dat; const s = salas.get(d.sala); if (!s) return; s.jugadores.delete(d.id);
        if (!s.jugadores.size) { salas.delete(s.cod); return; }
        todos(s, { t: "sale", id: d.id }); if (s.host === d.id) { s.host = s.jugadores.keys().next().value as number; todos(s, { t: "host", id: s.host }); }
      },
    },
  });
  return srv;
}
if (import.meta.main) {
  arranca(); console.log(`Spk3d en red — puerto ${PUERTO}`);
  console.log("Si el móvil no llega: permite el puerto en el cortafuegos de Windows (ver README, «Cortafuegos»).");
  for (const l of Object.values(networkInterfaces())) for (const a of l || []) if (a.family === "IPv4" && !a.internal) console.log(`  http://${a.address}:${PUERTO}${existsSync(join(RAIZ, "index.html")) && existsSync(join(RAIZ, "assets")) ? "/" : "/juegos/carreras/"}`);
}
