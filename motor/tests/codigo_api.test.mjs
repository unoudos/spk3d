// node tests/codigo_api.test.mjs — archivos de texto del juego para la pantalla de código del editor (listar, leer, guardar, límites)
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crearApi } from "../tools/api_editor.mjs";
import { fsNode } from "../tools/fs_node.mjs";
let ok = true; const chk = (n, c, v) => { console.log((c ? "OK  " : "FALLA ") + n + (v !== undefined ? "  → " + v : "")); if (!c) ok = false; };
const R = mkdtempSync(join(tmpdir(), "spk3d-api-")), w = (r, t) => { mkdirSync(join(R, r, ".."), { recursive: true }); writeFileSync(join(R, r), t); };
for (const t of ["cesped", "ladrillo", "losas", "piedra"]) w(`motor/tex/${t}.jpg`, "x");
w("motor/src/main.js", "//"); w("motor/vendor/t.js", "//"); w("motor/creditos.html", "c"); w("motor/creditos.json", "{}"); w("motor/plantilla/jugar.html", "<script>/*CONFIG*/{}</script>");
w("motor/modelos/kenney_blocky/a.glb", "x"); w("motor/modelos/quaternius_ual/u.glb", "x");
w("juegos/hola/assets/mapas/hola.json", '{"nombre":"hola"}'); w("juegos/hola/assets/mapas/hola.js", "//"); w("juegos/hola/juego.json", '{"titulo":"Hola","mapas":["hola"]}'); w("juegos/lista.json", '["hola"]'); w("index.html", "/*JUEGOS*/[]/*FIN*/");
const api = crearApi({ fs: fsNode(R) }), H = { "x-spk3d": "1" };
const L = (ruta, o = {}, host = "localhost:8081") => api(new Request(`http://${host}${ruta}`, { ...o, headers: { ...(o.headers || {}) } }));
const con = (ruta, o = {}, host) => L(ruta, { ...o, headers: { ...H, ...(o.headers || {}) } }, host);
// archivos de texto del juego (pantalla de código)
{ await con("/api/proyecto", { method: "POST", body: JSON.stringify({ id: "cod" }) }); w("juegos/cod/index.html", "<h1>hola</h1>"); w("juegos/cod/assets/extra/util.js", "//u");
  const lr = await con("/api/proyecto/cod/ficheros"), lis = await lr.json(); if (!Array.isArray(lis)) console.log("DEBUG", lr.status, JSON.stringify(lis));
  chk("lista los archivos de texto del juego", lis.includes("index.html") && lis.includes("juego.json") && lis.includes("assets/mapas/cod.json") && lis.includes("assets/extra/util.js"), lis.length + " archivos");
  chk("no lista el motor ni las texturas", !lis.some((f) => f.startsWith("assets/motor") || f.startsWith("assets/vendor") || f.startsWith("assets/tex")));
  chk("lee un archivo con subcarpetas", (await (await con("/api/proyecto/cod/f/assets/extra/util.js")).text()) === "//u");
  const pu = await con("/api/proyecto/cod/f/index.html", { method: "PUT", body: "<h1>nuevo</h1>" }); chk("guarda index.html", pu.status === 200 && readFileSync(join(R, "juegos/cod/index.html"), "utf8") === "<h1>nuevo</h1>");
  chk("crea un archivo nuevo en una carpeta nueva", (await con("/api/proyecto/cod/f/assets/lib/nuevo.js", { method: "PUT", body: "x=1" })).status === 200 && existsSync(join(R, "juegos/cod/assets/lib/nuevo.js")));
  chk("un mapa por esta vía sigue anotándose en juego.json", (await con("/api/proyecto/cod/f/assets/mapas/viaf.json", { method: "PUT", body: '{"nombre":"viaf","salas":[]}' })).status === 200 && JSON.parse(readFileSync(join(R, "juegos/cod/juego.json"), "utf8")).mapas.includes("viaf"));
  chk("el motor es de solo lectura (400)", (await con("/api/proyecto/cod/f/assets/motor/src/main.js", { method: "PUT", body: "//x" })).status === 400 && readFileSync(join(R, "juegos/cod/assets/motor/src/main.js"), "utf8") !== "//x");
  chk("no deja salir de la carpeta del juego", (await con("/api/proyecto/cod/f/..%2F..%2Fjuegos%2Fhola%2Fjuego.json")).status === 400);
  chk("extensiones peligrosas (.ts, .mjs, .exe) rechazadas", (await con("/api/proyecto/cod/f/servidor.ts", { method: "PUT", body: "x" })).status === 400 && (await con("/api/proyecto/cod/f/a.mjs", { method: "PUT", body: "x" })).status === 400 && (await con("/api/proyecto/cod/f/a.exe", { method: "PUT", body: "x" })).status === 400);
  chk("JSON roto → 400", (await con("/api/proyecto/cod/f/datos.json", { method: "PUT", body: "{no" })).status === 400);
  chk("otro proyecto inexistente → 400/404", [400, 404].includes((await con("/api/proyecto/nada/ficheros")).status)); }
rmSync(R, { recursive: true, force: true });
console.log(ok ? "TODO OK" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
