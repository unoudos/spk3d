// node tests/plantilla.test.mjs — la plantilla «aventura» se puede crear y se puede ganar jugándola (llave → puerta → cofre)
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, dirname } from "node:path";
import { Mundo } from "../src/mundo.js"; import { nuevoJugador } from "../src/fisica.js"; import { Combate } from "../src/combate.js"; import { Juego } from "../src/juego.js";
import { nuevoProyecto } from "../tools/proyecto.mjs"; import { fsNode } from "../tools/fs_node.mjs";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const P = (f) => new URL("../plantillas/aventura/" + f, import.meta.url);
// 1) crear proyecto desde la plantilla (raíz de mentira con lo mínimo)
const R = mkdtempSync(join(tmpdir(), "spk3d-pl-")), w = (r, t) => { mkdirSync(dirname(join(R, r)), { recursive: true }); writeFileSync(join(R, r), t); };
for (const f of ["motor/src/main.js", "motor/vendor/three.module.js", "motor/tex/cesped.jpg", "motor/tex/ladrillo.jpg", "motor/tex/losas.jpg", "motor/tex/piedra.jpg", "motor/creditos.html", "motor/modelos/kenney_blocky/a.glb", "motor/modelos/quaternius_ual/ual.glb"]) w(f, "x");
w("motor/creditos.json", "{}"); w("motor/plantilla/jugar.html", "<script>window.SPK3D=/*CONFIG*/{};</script>"); w("juegos/hola/assets/mapas/hola.json", JSON.stringify({ nombre: "hola", salas: [] })); w("juegos/hola/assets/mapas/hola.js", "//"); w("juegos/hola/juego.json", '{"titulo":"H","mapas":["hola"]}'); w("juegos/lista.json", '["hola"]'); w("index.html", "<b>/*JUEGOS*/[]/*FIN*/</b>");
w("motor/plantillas/aventura/mapa.json", readFileSync(P("mapa.json"), "utf8")); w("motor/plantillas/aventura/mapa.js", readFileSync(P("mapa.js"), "utf8"));
await nuevoProyecto(fsNode(R), "miaventura", "Mi aventura", "aventura");
const mj = JSON.parse(readFileSync(join(R, "juegos/miaventura/assets/mapas/miaventura.json"), "utf8"));
chk("crea el proyecto con mapa y script de la plantilla", mj.nombre === "miaventura" && mj.scripts[0] === "miaventura.js" && /alHablar\("marta"/.test(readFileSync(join(R, "juegos/miaventura/assets/mapas/miaventura.js"), "utf8")) && mj.eventos.length === 3);
let malo = false; try { await nuevoProyecto(fsNode(R), "otro", "x", "../hack"); } catch { malo = true; } chk("rechaza plantillas raras", malo);
// 2) jugar la aventura
const mapa = JSON.parse(readFileSync(P("mapa.json"), "utf8")), src = readFileSync(P("mapa.js"), "utf8");
const m = new Mundo(mapa), j = nuevoJugador(500, 120, 0); j.suelo = true, j.z = 0; const c = new Combate(m, j, () => {});
const dichos = [], avisos = [], errores = []; let elec = 0;
const host = { mundo: m, j, c, decir: async (t, q) => { dichos.push((q || "") + ": " + t); }, elegir: async () => elec, aviso: (t) => avisos.push(t), irA() {}, sonido() {}, error: (e) => errores.push(String(e)) };
const J = new Juego(host); J.cargarMapa(mapa); J.ejecuta(src); J.empezar();
const tic = () => new Promise((r) => setTimeout(r, 10)), ve = async (x, y) => { j.x = x; j.y = y; J.actualizar(0.016, j); await tic(); };
chk("el script no da errores", errores.length === 0, errores.join(";"));
j.x = 270; j.y = 330; await J.hablar(j); chk("Marta pide ayuda y recuerda el encargo", dichos.some((d) => d.includes("perdido la llave")) && J.e.vars.encargo === true, JSON.stringify(dichos));
await ve(500, 665); const p1 = m.salas.find((s) => s.id === "puerta1"); chk("sin llave la puerta sigue cerrada y avisa", p1.estado !== "abriendo" && avisos.some((a) => /cerrada/.test(a)), JSON.stringify(avisos));
await ve(800, 560); chk("coger la llave la guarda", J.e.inv.llave === 1, JSON.stringify(J.e.inv));
await ve(0, 0); await ve(500, 665); chk("con la llave la puerta se abre", p1.estado === "abriendo");
await ve(500, 900); chk("el cofre da la victoria", dichos.some((d) => d.includes("Has ganado")), dichos.slice(-1)[0]);
chk("sin errores en toda la partida", errores.length === 0, errores.join(";"));
// 3) plataformas: coger las monedas y la estrella termina el nivel
{ const mp = JSON.parse(readFileSync(new URL("../plantillas/plataformas/mapa.json", import.meta.url), "utf8")), sj = readFileSync(new URL("../plantillas/plataformas/mapa.js", import.meta.url), "utf8");
  const m2 = new Mundo(mp), j2 = nuevoJugador(150, 150, 0); j2.suelo = true; const c2 = new Combate(m2, j2, () => {}), dd = [], av = [], er = [];
  const J2 = new Juego({ mundo: m2, j: j2, c: c2, decir: async (t) => { dd.push(t); }, elegir: async () => 0, aviso: (t) => av.push(t), irA() {}, sonido() {}, error: (e) => er.push(String(e)) }); J2.cargarMapa(mp); J2.ejecuta(sj); J2.empezar();
  for (const o of mp.cosas) { j2.x = o.x; j2.y = o.y; j2.z = (m2.suelo(o.x, o.y) ?? 0); J2.actualizar(0.016, j2); await tic(); }
  chk("plataformas: cuenta las 6 monedas", av.filter((a) => /^Monedas: /.test(a)).length === 6 && av.includes("Monedas: 6 / 6"), av.join("|"));
  chk("plataformas: la estrella termina el nivel y vuelve al inicio", dd.some((d) => /Nivel completo/.test(d)) && er.length === 0, er.join(";") + dd.join("|")); }
console.log(ok ? "TODO OK" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
