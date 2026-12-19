// Capa de juego: eventos, estado guardado, inventario, diálogos y objetos. Sin DOM ni Three.js (se prueba en node).
// Los scripts de un mapa (JS por ahora; Spork después) reciben la API de api() como funciones globales.
import { grupoInicial } from "./batalla.js";
import { persigue } from "./persigue.js";
import { Rigidos } from "./rigidos.js";
export class Juego {
  // host: { mundo, j, c (combate), decir(texto, quien)→Promise, elegir(pregunta, opciones)→Promise<indice>, aviso(t), irA(mapa, x, y, efecto), sonido(k), error(msg) }
  constructor(host, estado) {
    this.h = host; this.e = estado || {}; this.e.vars ||= {}; this.e.inv ||= {}; this.e.grupo ||= grupoInicial();
    this.man = { empezar: [], entrar: {}, salir: {}, hablar: {}, recoger: {}, matar: [], fotograma: [] }; this.rig = null; this.timers = []; this.npcs = []; this.cosas = []; this.zonas = []; this.dentro = new Set();
    this.ver = 0; this.hablando = false; this.dlg = Promise.resolve(); this.quien = ""; this.sucio = false; this.t = 0;
  }
  cargarMapa(mapa) {
    const m = this.h.mundo, z = (o) => ({ ...o, z: o.z ?? m.suelo(o.x, o.y) ?? 0 });
    this.npcs = (mapa.npcs || []).map(z); this.cosas = (mapa.cosas || []).map(z); this.zonas = (mapa.zonas || []).map((o) => ({ ...o })); this.ver++;
  }
  error(e, donde) { const msg = `${donde ? donde + ": " : ""}${e && e.message ? e.message : e}`; console.error("[script]", e); this.h.error && this.h.error(msg); }
  api() {
    const J = this, h = this.h, e = this.e, dialogo = (f) => (J.dlg = J.dlg.then(f, f));
    const reg = (tabla) => (id, fn) => { (tabla[id] ||= []).push(fn); };
    const api = {
      // ─ hablar y avisar
      decir: (texto, quien) => dialogo(() => h.decir(String(texto), quien ?? J.quien)),
      elegir: (pregunta, opciones) => dialogo(() => h.elegir(String(pregunta), opciones, J.quien)),
      aviso: (t) => h.aviso(String(t)),
      sonido: (k) => h.sonido(k), sonido3d: (n, x, y, z, v) => h.sonido3d && h.sonido3d(n, x, y, z, v), sonidoAmbiente: (n, v) => h.sonidoAmbiente && h.sonidoAmbiente(n, v),
      esperar: (seg) => new Promise((r) => setTimeout(r, seg * 1000)),
      azar: (n) => Math.floor(Math.random() * n),
      // ─ variables (se guardan solas) e inventario
      v: e.vars,
      dar: (obj, n = 1) => { e.inv[obj] = (e.inv[obj] || 0) + n; J.sucio = true; h.aviso(`+ ${obj}${n > 1 ? " x" + n : ""}`); h.sonido("recoger"); },
      quitar: (obj, n = 1) => { if ((e.inv[obj] || 0) < n) return false; e.inv[obj] -= n; if (e.inv[obj] <= 0) delete e.inv[obj]; J.sucio = true; return true; },
      tiene: (obj, n = 1) => (e.inv[obj] || 0) >= n,
      cuenta: (obj) => e.inv[obj] || 0,
      // ─ tienda: tienda("Vendedor", [{ id, nombre, precio, arma?, cura? }], "moneda")
      tienda: async (vendedor, articulos, moneda = "moneda") => {
        const dec = (t) => dialogo(() => h.decir(String(t), vendedor));
        for (;;) {
          const r = await dialogo(() => h.elegir(`Tienes ${e.inv[moneda] || 0} ${moneda}(s). ¿Qué quieres?`, [...articulos.map((a) => `${a.nombre} — ${a.precio}`), "Nada, gracias"], vendedor));
          if (r === undefined || r < 0 || r >= articulos.length) return;
          const a = articulos[r];
          if ((e.inv[moneda] || 0) < a.precio) { await dec("Te faltan monedas para eso."); continue; }
          e.inv[moneda] -= a.precio; if (e.inv[moneda] <= 0) delete e.inv[moneda]; J.sucio = true;
          if (a.arma) { const c = h.c; c.tiene[a.arma] = true; c.mun[a.arma] = (c.mun[a.arma] || 0) + (a.municion || 20); c.elige(a.arma); }
          else if (a.cura) h.c.hp = Math.min(200, h.c.hp + a.cura);
          else e.inv[a.id] = (e.inv[a.id] || 0) + 1;
          h.sonido("recoger"); await dec(`¡Gracias por la compra! (${a.nombre})`);
        }
      },
      // ─ mundo
      abrir: (id) => { const s = h.mundo.salas.find((q) => q.id === id); if (s && s.puerta) { s.estado = "abriendo"; h.sonido("puerta"); } },
      cerrar: (id) => { const s = h.mundo.salas.find((q) => q.id === id); if (s && s.puerta && (s.estado === "abierta" || s.estado === "abriendo")) s.estado = "cerrando"; },
      ir: (mapa, x, y, efecto) => h.irA(mapa, x, y, efecto),
      poner: (x, y) => { const j = h.j, m = h.mundo; j.x = x; j.y = y; j.z = m.suelo(x, y) ?? j.z; j.vx = j.vy = j.vz = 0; },
      aparecer: (id, x, y, color = "#ffd23a", forma = "gema", alto = 0) => { J.cosas.push({ id, x, y, color, forma, z: (h.mundo.suelo(x, y) ?? 0) + alto }); J.ver++; },
      suelo: (x, y) => h.mundo.suelo(x, y),
      quitarCosa: (id) => { J.cosas = J.cosas.filter((c) => c.id !== id); J.ver++; },
      npc: (id) => J.npcs.find((n) => n.id === id) || null,
      // ─ personajes que se crean, se quitan y persiguen (el motor mueve a quien persigue)
      crearNpc: (def) => { J.npcs = J.npcs.filter((n) => n.id !== def.id); J.npcs.push({ ...def, z: h.mundo.suelo(def.x, def.y) ?? 0 }); J.ver++; },
      quitarNpc: (id) => { J.npcs = J.npcs.filter((n) => n.id !== id); if (J.perse && J.perse.id === id) J.perse = null; J.ver++; },
      perseguir: (id, op = {}) => { const n = J.npcs.find((q) => q.id === id); if (!n) return; n.movil = true; J.perse = { id, vel: op.vel ?? 100, radio: op.radio ?? 34, pausa: op.pausa ?? 2.5, alTocar: op.alTocar, espera: op.espera ?? 0, t: 0, meta: null }; J.ver++; },
      dejarDePerseguir: () => { J.perse = null; },
      susto: (n = 40) => h.susto && h.susto(n),
      animar: (quien, clip, ritmo = 1) => h.animar && h.animar(quien, clip, ritmo),     // animar("jugador", "PickUp_Table")
      // ─ mover objetos a mano y física (cajas y bolas que caen y se empujan)
      mover: (id, x, y, alto = 0) => { for (const c of J.cosas) if (c.id === id) { c.x = x; c.y = y; c.z = (h.mundo.suelo(x, y) ?? 0) + alto; c.fijo = c.movil = true; } },
      cajaFisica: (id, x, y, lado = 40, color = "#c9985a", alto = 0) => J.cuerpo({ id, x, y, lado, color, forma: "caja" }, lado / 2 + alto),
      bolaFisica: (id, x, y, radio = 20, color = "#e8e8f0", alto = 0) => J.cuerpo({ id, x, y, radio, color, forma: "bola" }, radio + alto),
      empujar: (id, vx, vy, vz = 0) => { if (J.rig) for (const c of J.cosas) if (c.id === id && c.fis) J.rig.empuja(c, vx, vy, vz); },
      cosaX: (id) => J.cosas.find((c) => c.id === id)?.x ?? 0,
      cosaY: (id) => J.cosas.find((c) => c.id === id)?.y ?? 0,
      cosaAlto: (id) => { const c = J.cosas.find((q) => q.id === id); return c ? c.z - (h.mundo.suelo(c.x, c.y) ?? 0) : 0; },
      jugadorX: () => h.j.x, jugadorY: () => h.j.y, jugadorZ: () => h.j.z,
      // ─ jugador y combate
      jugador: new Proxy({}, { get: (_, k) => (k === "hp" ? h.c.hp : k === "armadura" ? h.c.armadura : h.j[k]) }),
      curar: (n) => { h.c.hp = Math.min(200, h.c.hp + n); },
      darArma: (arma, municion = 20) => { const c = h.c; c.tiene[arma] = true; c.mun[arma] = (c.mun[arma] || 0) + municion; c.elige(arma); h.aviso(`Arma: ${arma}`); },
      // ─ combate por turnos
      batalla: (id) => h.batalla(id),
      grupo: e.grupo,
      descansar: () => { for (const m of e.grupo) { m.hp = m.hpMax; m.mp = m.mpMax; } J.sucio = true; h.aviso("Grupo descansado"); },
      // ─ eventos: lo que reacciona a lo que pasa
      alEmpezar: (fn) => J.man.empezar.push(fn),
      alEntrar: reg(J.man.entrar), alSalir: reg(J.man.salir), alHablar: reg(J.man.hablar), alRecoger: reg(J.man.recoger),
      alMatar: (fn) => J.man.matar.push(fn),
      cada: (seg, fn) => J.timers.push({ seg, t: 0, fn }),
      alFotograma: (fn) => J.man.fotograma.push({ fn, ocupado: false }),
    };
    return api;
  }
  cuerpo(c, sobre) {
    const suelo = this.h.mundo.suelo(c.x, c.y) ?? 0, cosa = { ...c, z: suelo + sobre, fijo: true, movil: true, fis: true };
    this.rig ||= new Rigidos(suelo, this.h.mundo); this.rig.crea(cosa); this.cosas.push(cosa); this.ver++;
  }
  ejecuta(codigo, nombre = "script") {
    const api = this.api();
    try { new Function(...Object.keys(api), '"use strict";\n' + codigo)(...Object.values(api)); } catch (e) { this.error(e, nombre); }
  }
  async lanza(fn, ...a) { try { await fn(...a); } catch (e) { this.error(e); } }
  dispara(lista, ...a) { for (const fn of lista || []) this.lanza(fn, ...a); }
  empezar() { this.dispara(this.man.empezar); }
  matar() { this.dispara(this.man.matar); }
  cercano(j, r = 110) { let mejor = null, bd = r; for (const n of this.npcs) { if (n.movil) continue; const d = Math.hypot(n.x - j.x, n.y - j.y); if (d < bd && Math.abs(n.z - j.z) < 100) { bd = d; mejor = n; } } return mejor; }
  async hablar(j) {
    const n = this.cercano(j); if (!n || this.hablando) return false; this.hablando = true; this.quien = n.nombre || n.id;
    try { const hs = this.man.hablar[n.id]; if (hs && hs.length) for (const fn of hs) await fn(); else await this.api().decir(n.dijo || "…"); } catch (e) { this.error(e, "alHablar " + n.id); }
    this.hablando = false; this.quien = ""; return true;
  }
  actualizar(dt, j, pausa = false) {
    this.t += dt;
    if (!pausa && !this.hablando) persigue(this, dt, j);
    for (const z of this.zonas) {
      const dentro = Math.hypot(j.x - z.x, j.y - z.y) < z.radio, k = z.id;
      if (dentro && !this.dentro.has(k)) { this.dentro.add(k); this.dispara(this.man.entrar[k]); }
      else if (!dentro && this.dentro.has(k)) { this.dentro.delete(k); this.dispara(this.man.salir[k]); }
    }
    if (!pausa && !this.hablando) for (const f of this.man.fotograma) if (!f.ocupado) { f.ocupado = true; this.lanza(f.fn, dt).then(() => (f.ocupado = false)); }
    if (this.rig && !pausa) this.rig.paso(dt, this.cosas, j);
    for (const t of this.timers) { t.t += dt; if (t.t >= t.seg) { t.t -= t.seg; this.lanza(t.fn); } }
    for (const c of [...this.cosas]) if (!c.fijo && Math.hypot(j.x - c.x, j.y - c.y) < 40 && Math.abs(j.z - c.z) < 100) {
      this.cosas = this.cosas.filter((q) => q !== c); this.ver++; const hs = this.man.recoger[c.id];
      if (hs && hs.length) this.dispara(hs); else { this.api().dar(c.id); }
    }
  }
  guardable() { return this.e; }
}
