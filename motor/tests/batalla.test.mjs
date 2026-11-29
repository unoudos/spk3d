// node tests/batalla.test.mjs — combate por turnos (ATB): orden, daño, magia, objetos, huida, derrota, nivel
import { Batalla, grupoInicial, HABILIDADES } from "../src/batalla.js";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const semilla = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const slime = (o = {}) => ({ id: "slime", nombre: "Slime", hp: 24, atq: 5, def: 1, vel: 7, xp: 12, ...o });
const juega = (b, ia, max = 6000) => { let n = 0; while (b.estado === "luchando" && n++ < max) { b.tick(0.1); const h = b.turno; if (h) ia(b, h); } return n; };
// 1) un héroe gana a dos slimes atacando
let g = grupoInicial(), b = new Batalla({ enemigos: [slime(), slime()] }, g, {}, semilla(3)); juega(b, (b) => b.ordena({ tipo: "atacar", objetivo: 0 }));
chk("ganar atacando a dos slimes", b.estado === "victoria" && b.xpGanada === 24, `${b.estado} xp=${b.xpGanada}`);
chk("sube de nivel con la experiencia (20 XP al nivel 1)", g[0].nivel === 2 && g[0].hpMax === 70, `nivel ${g[0].nivel}`);
// 2) el tiempo se detiene mientras un héroe espera orden
g = grupoInicial(); b = new Batalla({ enemigos: [slime()] }, g, {}, semilla(5)); let t = 0; while (!b.turno && t++ < 500) b.tick(0.1); const hp0 = g[0].hp; for (let i = 0; i < 50; i++) b.tick(0.1);
chk("modo espera: si el héroe debe elegir, nadie se mueve", b.turno === g[0] && g[0].hp === hp0);
// 3) magia gasta MP y no se puede sin MP
g = grupoInicial(); b = new Batalla({ enemigos: [slime({ hp: 200 })] }, g, {}, semilla(7)); while (!b.turno) b.tick(0.1); const mp0 = g[0].mp;
chk("fuego gasta 4 MP", b.ordena({ tipo: "habilidad", hab: "fuego", objetivo: 0 }) && g[0].mp === mp0 - HABILIDADES.fuego.mp);
g[0].mp = 0; while (!b.turno) b.tick(0.1); chk("sin MP no lanza magia", b.ordena({ tipo: "habilidad", hab: "fuego", objetivo: 0 }) === false);
// 4) curar y objetos
g[0].hp = 20; g[0].mp = 12; b.ordena({ tipo: "habilidad", hab: "curar", objetivo: 0 }); chk("curar sube la vida", g[0].hp > 20, g[0].hp);
g = grupoInicial(); const inv = { pocion: 1 }; b = new Batalla({ enemigos: [slime({ hp: 200, atq: 0 })] }, g, inv, semilla(9)); while (!b.turno) b.tick(0.1); g[0].hp = 10; b.ordena({ tipo: "objeto", obj: "pocion", objetivo: 0 });
chk("la poción cura 40 y se gasta", g[0].hp === 50 && !inv.pocion, `hp=${g[0].hp}`);
// 5) derrota
g = grupoInicial(); b = new Batalla({ enemigos: [slime({ atq: 40, vel: 20, hp: 999 })] }, g, {}, semilla(11)); juega(b, (b) => b.ordena({ tipo: "atacar", objetivo: 0 }));
chk("derrota cuando cae todo el grupo", b.estado === "derrota" && g[0].hp === 0);
// 6) huir
g = grupoInicial(); b = new Batalla({ enemigos: [slime({ hp: 999 })] }, g, {}, semilla(13)); juega(b, (b) => b.ordena({ tipo: "huir" })); chk("huir termina con 'huida'", b.estado === "huida");
// 7) dos héroes: turnos por velocidad
g = [...grupoInicial(), { nombre: "Mago", nivel: 1, xp: 0, hp: 40, hpMax: 40, mp: 30, mpMax: 30, atq: 6, magia: 18, def: 2, vel: 14, hab: ["fuego", "rayo", "curar"] }];
b = new Batalla({ enemigos: [slime({ hp: 60 }), slime({ hp: 60 })] }, g, {}, semilla(17)); const orden = []; juega(b, (b, h) => { orden.push(h.nombre); b.ordena(h.nombre === "Mago" ? { tipo: "habilidad", hab: "rayo", objetivo: 0 } : { tipo: "atacar", objetivo: 0 }); });
chk("el más rápido actúa más a menudo", b.estado === "victoria" && orden.filter((n) => n === "Mago").length >= orden.filter((n) => n === "Héroe").length, `${orden.filter((n) => n === "Mago").length} vs ${orden.filter((n) => n === "Héroe").length}`);
console.log(ok ? "\nTODO OK" : "\nHAY FALLOS"); process.exit(ok ? 0 : 1);
