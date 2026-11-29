// node tests/combate.test.mjs
import { Mundo } from "../src/mundo.js";
import { nuevoJugador } from "../src/fisica.js";
import { Combate, ARMAS } from "../src/combate.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const mk = (objs = [], seed = 1) => {
  const m = new Mundo({ nombre: "t", mundo: { fisica: "q3" }, salas: [{ id: "a", poligono: rect(0, 0, 2000, 1000), suelo: 0, techo: 640 }] });
  const j = nuevoJugador(200, 500, 0); j.suelo = true; const evs = []; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = new Combate(m, j, (t, d) => evs.push([t, d]), rnd); c.inmune = 0; c.cargar(objs, [{ x: 200, y: 500 }, { x: 1800, y: 500 }]); return { m, j, c, evs };
};
const H = { dx: 1, dy: 0, dz: 0 };
// ametralladora mata a un bot parado
let { c, j } = mk([{ tipo: "bot", x: 600, y: 500 }]); c.bots[0].cool = 99; let t = 0, n = 0;
while (c.bots[0].muerto <= 0 && n < 400) { c.disparar(t, H); t += 0.11; n++; c.bots[0].cool = 99; }
chk("ametralladora abate a un bot", c.bots[0].muerto > 0 && c.frags === 1, n + " disparos");
// railgun atraviesa dos
({ c, j } = mk([{ tipo: "bot", x: 500, y: 500 }, { tipo: "bot", x: 800, y: 500 }])); c.tiene.railgun = true; c.mun.railgun = 5; c.arma = "railgun"; c.bots.forEach((b) => (b.cool = 99));
c.disparar(1, H); chk("railgun daña a los dos bots en línea", c.bots.every((b) => b.hp <= 0), c.bots.map((b) => b.hp));
// el muro corta el disparo
({ c, j } = mk([{ tipo: "bot", x: 600, y: 500 }])); c.disparar(1, { dx: -1, dy: 0, dz: 0 }); chk("disparar a la pared no daña al bot", c.bots[0].hp === 100);
// cohete al suelo: salto con cohete
({ c, j } = mk()); c.tiene.cohete = true; c.mun.cohete = 5; c.arma = "cohete"; c.disparar(1, { dx: 0, dy: 0, dz: -1 });
for (let i = 0; i < 20; i++) c.actualizar(1 / 60);
chk("rocket jump: velocidad vertical alta y daño propio", j.vz > 300 && c.hp < 100 && c.hp > 30, `vz=${j.vz.toFixed(0)} hp=${c.hp}`);
// objetos
({ c, j } = mk([{ tipo: "vida", x: 200, y: 500 }, { tipo: "armadura", x: 200, y: 500 }, { tipo: "arma", arma: "cohete", x: 200, y: 500 }])); c.hp = 50; c.actualizar(0.016);
chk("recoge vida/armadura/arma", c.hp === 75 && c.armadura === 50 && c.tiene.cohete && c.arma === "cohete", `hp=${c.hp} ar=${c.armadura}`);
c.actualizar(0.016); chk("el objeto desaparece y reaparece", c.items.every((i) => !i.vivo)); for (let i = 0; i < 60 * 41; i++) c.actualizar(1 / 60); chk("reaparecen tras el tiempo", c.items.some((i) => i.vivo));
// armadura absorbe 2/3
({ c } = mk()); c.armadura = 100; c.daña(30); chk("armadura absorbe 2/3", c.armadura === 80 && c.hp === 90, `ar=${c.armadura} hp=${c.hp}`);
// muerte y reaparición
({ c, j } = mk()); c.daña(150); chk("morir", c.muerto > 0); for (let i = 0; i < 120; i++) c.actualizar(1 / 60); chk("reaparece con 100 de vida", c.muerto <= 0 && c.hp === 100);
// bots atacan al jugador
({ c, j } = mk([{ tipo: "bot", x: 900, y: 500 }], 7)); let danio = false; for (let i = 0; i < 60 * 20; i++) { c.actualizar(1 / 60); if (c.hp < 100 || c.muertes) { danio = true; break; } }
chk("el bot ve y ataca al jugador", danio);
// victoria a 10 frags
({ c } = mk([{ tipo: "bot", x: 600, y: 500 }])); c.frags = 9; c.dañaBot(c.bots[0], 999, 1, 0, 0); chk("10 frags reinicia la partida", c.frags === 0 && c.muertes === 0);

// ───── equipos y captura de la bandera ─────
const mkCtf = (objs, banderas, modo = "ctf", seed = 3) => {
  const m = new Mundo({ nombre: "t", mundo: { fisica: "q3" }, salas: [{ id: "a", poligono: rect(0, 0, 2400, 1200), suelo: 0, techo: 640 }] });
  const j = nuevoJugador(2200, 600, 0); j.suelo = true; const evs = []; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = new Combate(m, j, (t, d) => evs.push([t, d]), rnd); c.inmune = 0; c.cargar(objs, [], { modo, equipo: "azul", banderas }); return { m, j, c, evs };
};
const B = [{ eq: "rojo", x: 150, y: 600 }, { eq: "azul", x: 2250, y: 600 }];
{ const { c, j } = mkCtf([{ tipo: "bot", eq: "rojo", x: 700, y: 600 }, { tipo: "bot", eq: "azul", x: 700, y: 700 }], B);
  chk("los bots tienen equipo y el jugador es azul", c.bots[0].eq === "rojo" && c.bots[1].eq === "azul" && c.eqP === "azul");
  c.bots[0].cool = 99; c.bots[1].cool = 99; j.x = 400; j.y = 600; c.disparar(1, { dx: 1, dy: 0, dz: 0 }); c.bots[1].hp = 100;
  chk("el fuego amigo no daña al compañero de equipo", c.bots[1].hp === 100); }
{ const { c, j } = mkCtf([], B);
  j.x = 150; j.y = 600; c.actualizar(0.016); chk("el jugador azul coge la bandera roja", c.banderas[0].estado === "llevada" && c.lleva("p") === c.banderas[0]);
  j.x = 2250; j.y = 600; c.actualizar(0.016); chk("captura al llegar a su base con la bandera enemiga", c.score.azul === 1 && c.banderas[0].estado === "base" && !c.lleva("p"), JSON.stringify(c.score));
  j.x = 150; j.y = 600; c.actualizar(0.016); c.daña(999, null); chk("al morir suelta la bandera", c.banderas[0].estado === "suelta");
  c.muerto = 0; c.reaparece(); c.inmune = 0; for (let i = 0; i < 60 * 21; i++) c.actualizar(1 / 60); chk("la bandera suelta vuelve sola a su base", c.banderas[0].estado === "base"); }
{ const { c, j } = mkCtf([], B);
  c.banderas[1].estado = "suelta"; c.banderas[1].x = 1000; c.banderas[1].y = 600; j.x = 1000; j.y = 600; c.actualizar(0.016); chk("tocar tu bandera caída la devuelve a la base", c.banderas[1].estado === "base"); }
{ const { c, j } = mkCtf([{ tipo: "bot", eq: "rojo", x: 1000, y: 600 }], B); c.banderas[0].estado = "base";
  const b = c.bots[0]; b.x = 2250; b.y = 600; c.actualizar(0.016); chk("un bot rojo coge la bandera azul", c.banderas[1].porta === b);
  c.dañaBot(b, 999, 1, 0, 0, "p"); chk("el bot abatido suelta la bandera", c.banderas[1].estado === "suelta"); }
{ const { c, j } = mkCtf([{ tipo: "bot", eq: "rojo", x: 300, y: 600 }, { tipo: "bot", eq: "rojo", x: 300, y: 700 }, { tipo: "bot", eq: "azul", x: 2100, y: 600 }, { tipo: "bot", eq: "azul", x: 2100, y: 700 }], B);
  let capt = 0; for (let i = 0; i < 60 * 240 && c.score.rojo + c.score.azul === 0; i++) { c.hp = 100; c.actualizar(1 / 60); } chk("en 4 minutos de partida alguien captura", c.score.rojo + c.score.azul > 0 || c.banderas.some((f) => f.estado !== "base"), JSON.stringify(c.score) + " " + c.banderas.map((f) => f.estado)); }
{ const { c } = mkCtf([{ tipo: "bot", eq: "rojo", x: 700, y: 600 }, { tipo: "bot", eq: "azul", x: 800, y: 600 }], [], "equipos");
  c.dañaBot(c.bots[0], 999, 1, 0, 0, "p"); chk("modo equipos: la baja suma al equipo del jugador", c.score.azul === 1); c.score.azul = 14; c.dañaBot(c.bots[0], 999, 1, 0, 0, "p"); c.bots[0].muerto = 0; c.bots[0].hp = 100; c.dañaBot(c.bots[0], 999, 1, 0, 0, "p"); chk("modo equipos: 15 bajas ganan y reinician", c.score.azul === 0); }


// bots sobre el mapa real «ctf»: un atacante rojo solo cruza la fortaleza hasta la bandera azul
{ const { readFileSync } = await import("node:fs"); const mp = JSON.parse(readFileSync(new URL("../../juegos/ctf/assets/mapas/ctf.json", import.meta.url)));
  const m = new Mundo(mp), j = nuevoJugador(2950, 700, 0); j.z = m.suelo(2950, 700); j.suelo = true; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = new Combate(m, j, () => {}, rnd); c.inmune = 0; c.cargar([{ tipo: "bot", eq: "rojo", x: 330, y: 700 }, { tipo: "bot", eq: "rojo", x: 250, y: 520 }], [], { modo: "ctf", equipo: "azul", banderas: mp.banderas, ruta: mp.ruta }); c.bots[0].rol = "ataca"; c.bots[1].rol = "ataca";
  let t = 0, cogida = -1; for (let i = 0; i < 60 * 90 && cogida < 0; i++) { c.hp = 100; j.x = 2950; j.y = 1300; j.z = m.suelo(j.x, j.y) ?? 0; c.actualizar(1 / 60); t += 1 / 60; if (c.banderas[1].estado === "llevada" || c.score.rojo) cogida = t; }
  chk("un bot rojo cruza la fortaleza y coge la bandera azul", cogida > 0, cogida > 0 ? cogida.toFixed(1) + " s" : c.bots.map((b) => `${b.x | 0},${b.y | 0}`).join(" ")); }


// ───── anunciador y potenciadores ─────
{ const { c, j, evs } = mkCtf([{ tipo: "bot", eq: "rojo", x: 700, y: 600 }, { tipo: "bot", eq: "rojo", x: 700, y: 650 }, { tipo: "poder", poder: "daño", x: 2200, y: 600 }], B, "ctf");
  const anun = () => evs.filter((e) => e[0] === "anuncio").map((e) => e[1]);
  c.dañaBot(c.bots[0], 999, 1, 0, 0, "p"); chk("anuncia First Blood", anun().includes("First Blood"), anun().join());
  c.dañaBot(c.bots[1], 999, 1, 0, 0, "p"); chk("dos bajas seguidas: Double Kill", anun().includes("Double Kill"), anun().join());
  j.x = 2200; j.y = 600; c.actualizar(0.016); chk("el potenciador daña el doble", c.pod.daño > 0 && c.items.find((i) => i.tipo === "poder").vivo === false);
  c.bots[0].muerto = 0; c.bots[0].hp = 100; c.dañaBot(c.bots[0], 30, 1, 0, 0, "p"); chk("con Damage Amplifier 30 → 60 de daño", c.bots[0].hp === 40, c.bots[0].hp);
  c.daña(999, null); chk("al morir pierdes el potenciador y la racha", c.pod.daño === 0 && c.racha === 0); }

// ───── ayuda de puntería ─────
{ const { c, j } = mkCtf([{ tipo: "bot", eq: "rojo", x: 1700, y: 600 }], B); j.x = 2200; j.y = 600; j.z = 0;
  const dirYaw = Math.atan2(-(1700 - 2200), 0), r0 = c.ayuda(dirYaw + 0.1, 0, 0.016, true), r1 = c.ayuda(dirYaw + 0.5, 0, 0.016, true);
  chk("la ayuda acerca la mirada al enemigo cercano al punto de mira", Math.abs(r0.yaw - dirYaw) < 0.1 && r0.yaw !== dirYaw + 0.1, `${(dirYaw + 0.1).toFixed(3)} → ${r0.yaw.toFixed(3)}`);
  chk("no actúa si el enemigo está lejos del punto de mira", r1.yaw === dirYaw + 0.5 && r1.pitch === 0);
  c.bots[0].eq = "azul"; chk("no apunta a compañeros de equipo", c.ayuda(dirYaw + 0.1, 0, 0.016, true).yaw === dirYaw + 0.1); }
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
