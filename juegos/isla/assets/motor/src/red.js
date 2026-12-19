// Cliente de red (WebSocket por TCP) hacia servidor.ts. Solo envía y recibe JSON; no sabe nada del juego.
export class Red {
  constructor(sala, nombre, alMensaje, alCerrar, srv, coche = "", extra = {}) {
    const url = (srv ? "ws://" + srv : (location.protocol === "https:" ? "wss://" : "ws://") + location.host) + "/ws";
    this.url = url; this.nunca = true; this.ws = new WebSocket(url); this.abierta = false; this.yo = 0;
    this.ws.onopen = () => { this.abierta = true; this.nunca = false; this.envia({ t: "hola", sala, nombre, coche, ...extra }); };
    this.ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === "bienvenida") this.yo = m.id; alMensaje(m); };
    this.ws.onclose = () => { this.abierta = false; alCerrar(); }; this.ws.onerror = () => {};
  }
  envia(m) { if (this.abierta && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  cierra() { try { this.ws.close(); } catch {} }
}
