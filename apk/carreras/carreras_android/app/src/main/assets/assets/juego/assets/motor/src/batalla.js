// Combate por turnos con barra de tiempo (ATB) al estilo de los JRPG clásicos. Lógica pura, sin DOM: se prueba en node.
export const HABILIDADES = {
  fuego: { nombre: "Fuego", mp: 4, tipo: "magia", mult: 1.8, objetivo: "enemigo" },
  rayo: { nombre: "Rayo", mp: 7, tipo: "magia", mult: 2.6, objetivo: "enemigo" },
  golpe: { nombre: "Golpe fuerte", mp: 3, tipo: "fisica", mult: 1.7, objetivo: "enemigo" },
  curar: { nombre: "Curar", mp: 5, tipo: "cura", mult: 2.4, objetivo: "aliado" },
};
export const OBJETOS = { pocion: { nombre: "Poción", cura: 40 }, eter: { nombre: "Éter", mp: 10 } };
export const grupoInicial = () => [{ nombre: "Héroe", nivel: 1, xp: 0, hp: 60, hpMax: 60, mp: 12, mpMax: 12, atq: 12, magia: 10, def: 4, vel: 10, hab: ["fuego", "curar"] }];

export class Batalla {
  // def: { enemigos: [{id, nombre, hp, atq, def, vel, xp, color}] }; grupo: miembros del grupo (se modifican: hp, mp, xp); inv: inventario {objeto: n}
  constructor(def, grupo, inv = {}, rnd = Math.random, ev = () => {}) {
    this.rnd = rnd; this.ev = ev; this.inv = inv; this.def = def; this.estado = "luchando"; this.log = []; this.xpGanada = 0; this.cola = [];
    this.heroes = grupo; this.enemigos = def.enemigos.map((e, i) => ({ ...e, idx: i, hpMax: e.hp, atb: rnd() * 40, vivo: true, def: e.def || 0, vel: e.vel || 8 }));
    for (const h of this.heroes) { h.atb = rnd() * 40 + 10; h.listo = false; h.def = h.def || 0; }
  }
  vivos(l) { return l.filter((x) => (x.vivo === undefined ? x.hp > 0 : x.vivo)); }
  dice(t, d) { this.log.push(t); this.ev(t, d); }
  get turno() { return this.heroes.find((h) => h.hp > 0 && h.listo) || null; }               // el héroe que debe elegir ahora
  // avanza el tiempo; si un héroe está listo el tiempo se detiene (modo "espera") hasta que se le dé una orden
  tick(dt) {
    if (this.estado !== "luchando" || this.turno) return;
    for (const h of this.heroes) if (h.hp > 0 && !h.listo) { h.atb += h.vel * 6 * dt; if (h.atb >= 100) { h.atb = 100; h.listo = true; } }
    for (const e of this.enemigos) if (e.vivo) { e.atb += e.vel * 6 * dt; if (e.atb >= 100) { e.atb = 0; this.enemigo(e); if (this.estado !== "luchando") return; } }
  }
  daño(atq, def, mult = 1) { const base = atq * mult * (0.85 + this.rnd() * 0.3) - def * 0.5; const crit = this.rnd() < 1 / 16; return { n: Math.max(1, Math.round(base * (crit ? 2 : 1))), crit }; }
  enemigo(e) {
    const objs = this.vivos(this.heroes); if (!objs.length) return; const h = objs[Math.floor(this.rnd() * objs.length)], d = this.daño(e.atq, h.def);
    h.hp = Math.max(0, h.hp - d.n); this.dice(`${e.nombre} golpea a ${h.nombre}: -${d.n}${d.crit ? " ¡crítico!" : ""}`, { tipo: "dano", objetivo: h, n: d.n });
    if (h.hp <= 0) { h.listo = false; this.dice(`${h.nombre} cae`, { tipo: "cae", objetivo: h }); }
    if (!this.vivos(this.heroes).length) { this.estado = "derrota"; this.dice("Has sido derrotado", { tipo: "fin" }); }
  }
  // orden de un héroe: { tipo: "atacar" | "habilidad" | "objeto" | "huir", hab, obj, objetivo (índice de enemigo o de héroe) }
  ordena(o) {
    const h = this.turno; if (!h || this.estado !== "luchando") return false; const en = (i) => { const v = this.vivos(this.enemigos); return this.enemigos[i] && this.enemigos[i].vivo ? this.enemigos[i] : v[0]; };
    if (o.tipo === "atacar") { const e = en(o.objetivo), d = this.daño(h.atq, e.def); this.golpea(h, e, d.n, d.crit, "ataca a"); }
    else if (o.tipo === "habilidad") {
      const s = HABILIDADES[o.hab]; if (!s || !h.hab.includes(o.hab) || h.mp < s.mp) { this.dice("No hay MP suficiente"); return false; } h.mp -= s.mp;
      if (s.tipo === "cura") { const a = this.heroes[o.objetivo] && this.heroes[o.objetivo].hp > 0 ? this.heroes[o.objetivo] : h, n = Math.round(h.magia * s.mult); a.hp = Math.min(a.hpMax, a.hp + n); this.dice(`${h.nombre} usa ${s.nombre} en ${a.nombre}: +${n}`, { tipo: "cura", objetivo: a, n }); }
      else { const e = en(o.objetivo), d = this.daño(s.tipo === "magia" ? h.magia : h.atq, s.tipo === "magia" ? 0 : e.def, s.mult); this.golpea(h, e, d.n, d.crit, `usa ${s.nombre} sobre`); }
    } else if (o.tipo === "objeto") {
      const ob = OBJETOS[o.obj]; if (!ob || (this.inv[o.obj] || 0) < 1) { this.dice("No tienes ese objeto"); return false; } this.inv[o.obj]--; if (!this.inv[o.obj]) delete this.inv[o.obj];
      const a = this.heroes[o.objetivo] && this.heroes[o.objetivo].hp > 0 ? this.heroes[o.objetivo] : h; if (ob.cura) a.hp = Math.min(a.hpMax, a.hp + ob.cura); if (ob.mp) a.mp = Math.min(a.mpMax, a.mp + ob.mp); this.dice(`${h.nombre} usa ${ob.nombre} en ${a.nombre}`, { tipo: "objeto", objetivo: a });
    } else if (o.tipo === "huir") {
      if (this.rnd() < 0.6) { this.estado = "huida"; this.dice("¡Escapas!", { tipo: "fin" }); } else this.dice("No puedes escapar", {});
    } else return false;
    h.atb = 0; h.listo = false; return true;
  }
  golpea(h, e, n, crit, verbo) {
    e.hp = Math.max(0, e.hp - n); this.dice(`${h.nombre} ${verbo} ${e.nombre}: -${n}${crit ? " ¡crítico!" : ""}`, { tipo: "dano", objetivo: e, n });
    if (e.hp <= 0) { e.vivo = false; this.xpGanada += e.xp || 0; this.dice(`${e.nombre} derrotado`, { tipo: "cae", objetivo: e }); if (!this.vivos(this.enemigos).length) this.gana(); }
  }
  gana() {
    this.estado = "victoria"; const subidas = []; this.dice(`¡Victoria! +${this.xpGanada} XP`, { tipo: "fin" });
    for (const h of this.heroes) { if (h.hp <= 0) continue; h.xp = (h.xp || 0) + this.xpGanada; while (h.xp >= h.nivel * 20) { h.xp -= h.nivel * 20; h.nivel++; h.hpMax += 10; h.mpMax += 3; h.atq += 2; h.magia += 2; h.def += 1; h.hp = h.hpMax; h.mp = h.mpMax; subidas.push(h); this.dice(`${h.nombre} sube al nivel ${h.nivel}`, { tipo: "nivel", objetivo: h }); } }
  }
}
