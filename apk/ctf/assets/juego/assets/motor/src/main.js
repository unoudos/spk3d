// Bucle principal: carga mapas, junta entrada + física + combate + render, y cambia de zona por "pasos" con efecto y precarga.
import { ASSETS } from "./rutas.js";
import { Mundo } from "./mundo.js";
import { nuevoJugador, paso, velocidad } from "./fisica.js";
import { Combate, ARMAS, ORDEN, LIMITE_FRAGS } from "./combate.js";
import { Vista } from "./render.js";
import { Entrada } from "./entrada.js";
import { Sonido } from "./sonido.js";
import { Sonido3D } from "./sonido3d.js";
import { Juego } from "./juego.js";
import { luchar } from "./batalla_ui.js";
import { Carrera, OBJETOS } from "./carrera.js";
import { Red } from "./red.js";
import { PartidaCtf } from "./red_ctf.js";
import { punteria } from "./camara.js";

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
const BASE = ASSETS, CFG = window.SPK3D || {};                         // todo el juego vive en su carpeta assets/ (mapas, scripts, tex, modelos y una copia del motor)
const vista = new Vista($("c"), BASE), ent = new Entrada($("c")), son = new Sonido(), s3 = new Sonido3D(son); globalThis.__spk = { son, s3, get j() { return j; }, get juego() { return juego; }, get mundo() { return mundo; }, get estado() { return estadoJuego; }, get partida() { return partida; }, get c() { return c; } };   // __spk: para depurar y probar desde la consola o un test
let yaw = 0, pitch = 0, aimYaw = 0, previo = performance.now();
const cache = new Map();                                              // url → Promise<mapa json> (precarga)
const COPA = ["circuito", "circuito2", "circuito3", "circuito4"], PTS = [10, 8, 6, 5, 4, 3];   // copa: los circuitos van uno tras otro y se suman puntos por posición
let copa = {}, copaDado = false;
let luchando = false, juego = null, dlgAbierto = null, mundo, mapa, j, c, estado = null, cr = null, red = null, iaOn = true, sala = Q.get("sala"), jugadoresSala = [], partida = null, anfitrion = 0, tEnvio = 0, errRed = "", fuPrev = false, fovCr = 0, cargando = false, nombreMapa = "", toast = 0, podTxt = "", pasoActivo = null, ultimoPaso = 0, empezado = false;

// ─ estado del juego (variables e inventario): persiste entre mapas y sesiones
const CLAVE = "spk3d_nuevo_estado"; let estadoJuego = {}; try { if (!Q.get("borrar")) estadoJuego = JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) {}
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estadoJuego)); } catch (e) {} };
setInterval(() => { if (juego && juego.sucio) { juego.sucio = false; guarda(); } }, 2000);
// ─ diálogos: la API de scripts los pide y esperan a que el jugador avance
// Si la página pierde el foco (al salir un cartel, por ejemplo) Chrome deja de enviar el giroscopio hasta que se toca la pantalla: se recupera solo.
$("c").tabIndex = -1; $("dialogo").tabIndex = -1;
function recuperaFoco() { try { window.focus(); const d = $("dialogo"); (d.style.display !== "none" ? d : $("c")).focus({ preventScroll: true }); ent.reiniciaGiro(); } catch (e) {} }
addEventListener("blur", () => setTimeout(recuperaFoco, 60)); document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(recuperaFoco, 60); });
let tuvoBloqueo = false;   // el ratón estaba capturado cuando salió el cartel → se vuelve a capturar al cerrarlo
function cierraCartel() { dlgAbierto = null; caja.style.display = "none"; ent.reiniciaGiro(); try { window.focus(); $("c").focus({ preventScroll: true }); if (tuvoBloqueo && ent.bloquea && !document.pointerLockElement) { const p = $("c").requestPointerLock && $("c").requestPointerLock(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} tuvoBloqueo = false; }
const caja = $("dialogo"), avanza = () => { if (dlgAbierto && !dlgAbierto.opciones) { const r = dlgAbierto.res; cierraCartel(); r(); } };
caja.addEventListener("click", avanza);
function muestra(texto, quien, opciones) {
  return new Promise((res) => {
    if (document.pointerLockElement) { tuvoBloqueo = true; document.exitPointerLock(); } $("dq").textContent = quien || ""; $("dt").textContent = texto; const box = $("dop"); box.innerHTML = ""; let h = $("dh"); if (!h) { h = document.createElement("div"); h.id = "dh"; h.style.cssText = "text-align:right;font-size:14px;color:#8cc8ff;opacity:.85;margin-top:6px"; caja.appendChild(h); } h.textContent = opciones ? `1-${Math.min(opciones.length, 4)} · elegir` : "E · salir"; h.style.display = "block"; caja.style.display = "block"; recuperaFoco();
    if (opciones) { dlgAbierto = { opciones: true, res }; opciones.forEach((o, i) => { const b = document.createElement("button"); b.textContent = `${i + 1}. ${o}`; b.className = "s"; b.onclick = (ev) => { ev.stopPropagation(); fin(i); }; box.appendChild(b); }); dlgAbierto.fin = fin; }
    else dlgAbierto = { res };
    function fin(i) { cierraCartel(); res(i); }
  });
}
const host = { get mundo() { return mundo; }, get j() { return j; }, get c() { return c; }, decir: (t, q) => muestra(t, q), elegir: (p, o, q) => muestra(p, q, o), aviso: (t) => aviso(t), susto: (n) => evento("dano", { n }), animar: (q, clip, ts) => vista.animar(q, clip, ts), sonido: (k) => son.suena(k), sonido3d: (n, x, y, z, v) => s3.suena(n, x, y, z, v), sonidoAmbiente: (n, v) => s3.ambiente(n, v), irA: (m, x, y, ef) => irA({ destino: m, efecto: ef, llegada: x === undefined ? undefined : { x, y, yaw: 0 } }), error: (m) => aviso("⚠ " + m),
  batalla: async (id) => { const def = typeof id === "string" ? (mapa.batallas || {})[id] : id; if (!def) throw new Error(`no existe la batalla "${id}" en este mapa`); luchando = true; try { const r = await luchar(def, estadoJuego.grupo, estadoJuego.inv, son); juego.sucio = true; return r.estado; } finally { luchando = false; } } };
const mapaUrl = (n) => new URL(n.endsWith(".json") ? n : `mapas/${n}.json`, BASE).href;
const pide = (n) => { if (n === "_editor") return Promise.resolve(JSON.parse(localStorage.getItem("spk3d_mapa_editor") || "{}")); const u = mapaUrl(n); if (!cache.has(u)) cache.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(`no se pudo cargar ${u}`); return r.json(); })); return cache.get(u); };
let toastA = 0; const VOZ = !/voz=0/.test(location.search);
const anuncio = (t) => { const e = $("anuncio"); e.textContent = t; e.style.opacity = 1; toastA = 1.8;
  if (VOZ && window.speechSynthesis) { try { const u = new SpeechSynthesisUtterance(t.replace("!", "")); u.lang = "en-US"; u.rate = 1.05; u.pitch = 0.6; u.volume = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e2) {} } };
const aviso = (t) => { const e = $("aviso"); e.textContent = t; e.style.opacity = 1; toast = 2.2; };

function evento(t, d) {
  if (t === "sfx") { let v = 1, p = 0; if (d.x !== undefined) { const dx = d.x - j.x, dy = d.y - j.y, L = Math.hypot(dx, dy); v = Math.max(0.08, 1 - L / 2200); const rx = Math.cos(j.yaw), ry = Math.sin(j.yaw); p = L ? Math.max(-1, Math.min(1, (dx * rx + dy * ry) / L)) : 0; } son.suena(d.k, v, p); }
  else if (t === "choque") son.suena("aterrizar");
  else if (t === "sonido") son.suena(d);
  else if (t === "aviso") aviso(d);
  else if (t === "anuncio") anuncio(d);
  else if (t === "baja") juego && juego.matar();
  else if (t === "dano") { const f = $("dano"); f.style.opacity = Math.min(0.7, 0.2 + d.n / 100); setTimeout(() => (f.style.opacity = 0), 160); }
  else vista.fx(t, d);
}

const COCHES = ["race", "race-future", "hatchback-sports", "sedan-sports", "taxi", "police"];
const cocheElegido = () => { const q = Q.get("coche") || localStorage.getItem("spk3d_coche"); return COCHES.includes(q) ? q : "race"; };   // el coche se elige en carreras.html
function siguiente() {                                              // el siguiente circuito de la copa; tras el último se anuncia al campeón y se empieza de nuevo
  const ci = COPA.indexOf(nombreMapa); if (ci < 0) return { mapa: nombreMapa, aviso: "" };
  if (ci < COPA.length - 1) return { mapa: COPA[ci + 1], aviso: `Circuito ${ci + 2}/${COPA.length}` };
  const t = Object.entries(copa).sort((a, b) => b[1] - a[1]); copa = {}; return { mapa: COPA[0], aviso: t.length ? `🏆 Campeón de la copa: ${t[0][0]} (${t[0][1]} pts)` : "" };
}
async function cargarMapa(nombre, llegada, previo) {
  copaDado = false;
  cargando = true; const m = await pide(nombre); mapa = m; nombreMapa = nombre;
  mundo = new Mundo(m); const ini = llegada || m.inicio || { x: 0, y: 0, yaw: 0 };
  j = nuevoJugador(ini.x, ini.y, 0, ini.yaw || 0); j.z = mundo.suelo(ini.x, ini.y) ?? 0; j.suelo = true; if (camaraBase() === "fija") yaw = j.yaw;
  if (Q.has('x')) { j.x = +Q.get('x'); j.y = +Q.get('y'); j.yaw = +(Q.get('yaw') || 0); j.z = mundo.suelo(j.x, j.y) ?? 0; yaw = j.yaw; pitch = +(Q.get('pitch') || 0); }   // depuración: ?x=&y=&yaw=&pitch=
  c = new Combate(mundo, j, evento); if (mundo.cfg.combate) c.cargar(m.objetos || [], m.puntos || [], { modo: m.mundo?.modo, equipo: m.mundo?.equipo, banderas: m.banderas, ruta: m.ruta }); else c.puntos = [{ x: ini.x, y: ini.y }];
  if (previo) c.importar(previo);
  juego = new Juego(host, estadoJuego); estadoJuego = juego.e; juego.cargarMapa(m);
  for (const s of m.scripts || []) { try { const r = await fetch(new URL(`mapas/${s}`, BASE).href); if (!r.ok) throw new Error("no se encuentra " + s); juego.ejecuta(await r.text(), s); } catch (e) { aviso("⚠ " + e.message); } }
  if (m.script) { try { juego.ejecuta(m.script, "script del mapa"); } catch (e) { aviso("⚠ " + e.message); } }
  s3.carga(m, BASE);                                                    // música/ambiente y fuentes de sonido del mapa (si hay)
  { let at = $("atrib"); if (!at) { at = document.createElement("div"); at.id = "atrib"; at.style.cssText = "position:fixed;right:6px;bottom:3px;z-index:3;font:10px system-ui;color:rgba(255,255,255,.75);text-shadow:0 0 3px #000;pointer-events:none"; document.body.appendChild(at); } at.textContent = m.atribucion || ""; }
  vista.cargar(mundo, m); vista.setFov(m.fov || 90); cr = null; if (m.carrera && !sala) { cr = new Carrera(mundo, j, m.carrera, evento); if (Q.get("ia")) { cr.coches[0].ia = true; const f = +Q.get("ia"); if (f > 1) { const q = cr.coches[0].j, R = m.carrera.ruta, i = Math.min(R.length - 2, Math.floor(R.length * (f - 1))); q.x = R[i][0]; q.y = R[i][1]; q.yaw = Math.atan2(-(R[i + 1][0] - R[i][0]), R[i + 1][1] - R[i][1]); cr.coches[0].wp = i; const Np = m.carrera.puntos.length, sg = Math.min(Np - 1, Math.max(1, Math.ceil(i / (R.length - 1) * (Np - 1)))); Object.assign(cr.coches[0], { sig: sg, vueltas: 0, ultCp: sg - 1 }); q.z = mundo.suelo(q.x, q.y) ?? 0; } } /* ?ia=1: el coche lo lleva la IA (demos y pruebas); ?ia=1.5 lo coloca al 50 % del recorrido */ const mi = cr.coches[0], q = cocheElegido(), otro = cr.coches.find((x) => x !== mi && x.modelo === q); if (otro) otro.modelo = mi.modelo; mi.modelo = q; vista.hazCarrera(cr); yaw = j.yaw; } pasoActivo = null; ultimoPaso = performance.now();
  $("zona").textContent = m.titulo || m.nombre || nombre; $("combatehud").style.display = mundo.cfg.combate ? "block" : "none";
  for (const p of m.pasos || []) if (p.destino) pide(p.destino).catch(() => {});        // precarga barata del JSON; las texturas ya están en caché
  cargando = false; juego.empezar(); window.__spk3d = { vista, ent, get yaw() { return yaw; }, get dlg() { return dlgAbierto; }, mundo, juego, get j() { return j; }, get c() { return c; }, get cr() { return cr; }, ent, mapa };
}

async function irA(p) {                                               // cambio de zona con efecto; se conserva el estado del jugador
  if (cargando) return; cargando = true; son.suena("paso"); const fx = $("fx"); fx.className = p.efecto || "niebla"; fx.style.opacity = 1;
  await new Promise((r) => setTimeout(r, 700)); const previo = c.exportar();
  try { await cargarMapa(p.destino, p.llegada, previo); } catch (e) { aviso("No se puede entrar: " + e.message); }
  cargando = false; fx.style.opacity = 0;
}

// ─ botón (y tecla V) para cambiar entre primera y tercera persona; se recuerda
let camPref = null; try { if (!Q.get("camara")) camPref = localStorage.getItem("spk3d_camara"); } catch (e) {}
let alHombro = false;                                     // en mapas de cámaras fijas, la V pasa a verlo al hombro
const camaraBase = () => (mundo.cfg.camara === "coche" ? null : Q.get("camara")) || mundo.cfg.camara || "primera";
function camaraFija() {                                   // la cámara de la sala donde está el jugador (en una puerta se mantiene la anterior)
  const i = mundo.salaEn(j.x, j.y), id = i >= 0 ? mundo.salas[i].id : null, c2 = (mapa.camaras || []).find((q) => q.modo === "fija" && q.sala === id);
  if (c2) vista.fija = c2; else if (!(mapa.camaras || []).includes(vista.fija)) vista.fija = (mapa.camaras || []).find((q) => q.modo === "fija") || null;
  return vista.fija;
}
const bCam = document.createElement("button"); bCam.style.cssText = "position:fixed;left:10px;top:82px;z-index:5;display:none;height:38px;padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.55);color:#fff;font:600 14px system-ui"; document.body.appendChild(bCam);
function cambiaCamara() { if (!mundo) return; if (camaraBase() === "fija") { alHombro = !alHombro; bCam.blur(); return; } const m = camaraEn(); if (m !== "primera" && m !== "tercera") return; camPref = m === "primera" ? "tercera" : "primera"; try { localStorage.setItem("spk3d_camara", camPref); } catch (e) {} bCam.blur(); }
bCam.onclick = cambiaCamara; addEventListener("keydown", (e) => { if (e.code === "KeyV" && !e.repeat) cambiaCamara(); });
function rotuloCamara(m) { const on = empezado && !cr && !partida?.mirando && (m === "primera" || m === "tercera" || m === "fija"), t = m === "primera" ? "👁 1ª persona" : m === "fija" ? "🎥 Cámara fija" : "🧍 3ª persona"; bCam.style.display = on ? "block" : "none"; if (on && bCam.textContent !== t) bCam.textContent = t; }

function camaraEn() {
  if (camaraBase() === "fija") return !alHombro && camaraFija() ? "fija" : "tercera";
  for (const z of mapa.camaras || []) if (z.radio && Math.hypot(j.x - z.x, j.y - z.y) < z.radio) return z.modo;
  const base = (mundo.cfg.camara === "coche" ? null : Q.get("camara")) || mundo.cfg.camara || "primera";
  if (camPref && (base === "primera" || base === "tercera")) return camPref;      // elegida con el botón o la V
  return base;   /* en carreras la cámara es siempre la del coche: forzar "tercera" dibujaba además el muñeco a pie */
}


// ?debug=1 → panel con el estado del giroscopio y del cartel (para diagnosticar en el móvil)
let dbg = null, dbgT = 0;
function depura(ahora) {
  if (!Q.get("debug") || ahora - dbgT < 250) return; dbgT = ahora;
  if (!dbg) { dbg = document.createElement("pre"); dbg.style.cssText = "position:fixed;left:6px;top:60px;z-index:40;margin:0;padding:6px 8px;background:rgba(0,0,0,.7);color:#7CFC9A;font:12px monospace;pointer-events:none;border-radius:6px"; document.body.appendChild(dbg); }
  dbg.textContent = `giro: ${ent.gyro ? "ON" : "off"}  eventos: ${ent.gyroDatos || 0}\núltimo evento: ${ent.gyroT ? Math.round(ahora - ent.gyroT) + " ms" : "—"}  reenganches: ${ent.gyroN || 0}\ncartel: ${dlgAbierto ? "ABIERTO" : "no"}  hablando: ${juego && juego.hablando ? "sí" : "no"}\nyaw: ${yaw.toFixed(2)}  pantalla completa: ${document.fullscreenElement ? "sí" : "no"}  foco: ${document.hasFocus() ? "sí" : "NO"}`;
}
function frame(ahora) {
  depura(ahora);
  requestAnimationFrame(frame); let dt = Math.min(0.05, (ahora - previo) / 1000); previo = ahora; if (!mundo || cargando || luchando) { return; }
  const I = ent.lee(), modo = camaraEn(); vista.modo = modo; rotuloCamara(modo); const vivo = c.muerto <= 0, directa = modo === "primera" || modo === "tercera";
  if (!empezado) { vista.actualiza(0, j, c); vista.dibuja(); return; }
  if (partida && (!partida.listo || partida.mirando)) { partida.espera(dt, I); vista.actualiza(dt, j, c); vista.dibuja(); hud(dt); return; }
  // ─ mirada / movimiento según la cámara
  let f = 0, s = 0, inpYaw;
  if (modo === "coche") { f = I.my; s = I.mx; inpYaw = yaw = j.yaw; pitch = 0; }                      // coche: izquierda = volante + acelerador; salto = freno de mano; usar = recolocar
  else if (modo === "fija") { const gira = Math.max(-1, Math.min(1, I.mx + (ent.k.has("ArrowRight") ? 1 : 0) - (ent.k.has("ArrowLeft") ? 1 : 0))); yaw -= gira * 2.6 * dt + I.dx; inpYaw = aimYaw = yaw; pitch = 0; f = I.my < 0 ? I.my * 0.65 : I.my; s = 0; }   // controles de tanque: ← → giran, ↑ ↓ avanzan
  else if (directa) { yaw -= I.dx; pitch = Math.max(-1.45, Math.min(1.45, pitch - I.dy)); if ((ent.tactil || ent.gyro) && vivo && mundo.cfg.combate) { const r = c.ayuda(yaw, pitch, dt, I.fuego); yaw = r.yaw; pitch = r.pitch; } aimYaw = yaw; inpYaw = yaw; f = I.my; s = I.mx; }
  else {
    const ya = modo === "isometrica" ? vista.yawIso() : 0;       // "arriba" en pantalla = dirección de la vista sobre el suelo
    const ax = modo === "isometrica" ? -Math.sin(ya) : 0, ay = modo === "isometrica" ? -Math.cos(ya) : 1, rx = modo === "isometrica" ? -Math.cos(ya) : 1, ry = modo === "isometrica" ? Math.sin(ya) : 0;
    const wx = ax * I.my + rx * I.mx, wy = ay * I.my + ry * I.mx;
    if (I.stick.on && Math.hypot(I.stick.x, I.stick.y) > 0.2) { const sl = Math.hypot(I.stick.x, I.stick.y), sx = I.stick.x / sl, sy = -I.stick.y / sl; /* pantalla → mundo */ const gx = ax * sy + rx * sx, gy = ay * sy + ry * sx; aimYaw = Math.atan2(-gx, gy); }
    else { const pt = vista.apunta(I.ptr.x, I.ptr.y, j.z + 28); if (pt) { const dx = pt.x - j.x, dy = pt.y - j.y; if (Math.hypot(dx, dy) > 20) aimYaw = Math.atan2(-dx, dy); } else if (wx || wy) aimYaw = Math.atan2(-wx, wy); }
    inpYaw = aimYaw; pitch = 0; f = wx * -Math.sin(inpYaw) + wy * Math.cos(inpYaw); s = wx * Math.cos(inpYaw) + wy * Math.sin(inpYaw);
  }
  const hablando = !!dlgAbierto || (juego && juego.hablando); if (!vivo || hablando) { f = s = 0; }
  if (!dlgAbierto && I.tecla !== null && ORDEN[I.tecla]) c.elige(ORDEN[I.tecla]); if (I.arma) c.cicla(I.arma > 0 ? 1 : -1);
  if (dlgAbierto) { if (I.usa || I.pulso) { if (dlgAbierto.opciones) {} else avanza(); } if (dlgAbierto && dlgAbierto.opciones && I.tecla !== null && I.tecla < 4) dlgAbierto.fin(I.tecla); I.fuego = false; I.pulso = false; I.salto = false; I.tecla = null; }
  else if (I.usa && cr) { if (cr.estado === "fin") { const sig = siguiente(); if (!red) { aviso(sig.aviso); cargarMapa(sig.mapa); } else if (red.yo === anfitrion) { aviso(sig.aviso); red.envia({ t: "lobby", mapa: sig.mapa }); } else aviso("Espera al anfitrión para otra carrera"); } else cr.reaparece(cr.jugador); }
  else if (I.usa && juego && juego.cercano(j)) juego.hablar(j);
  if (I.vuela && mundo.cfg.vuelo) { j.vuela = !j.vuela; j.suelo = false; }
  if (cr && red) { tEnvio -= dt; if (tEnvio <= 0) { tEnvio = 0.05; red.envia({ t: "est", ...cr.paquete() }); if (red.yo === anfitrion && cr.hayIA()) red.envia({ t: "ia", cs: cr.paqueteIA() }); } }
  if (cr) { const fu = !!I.fuego || ent.k.has("KeyF"); cr.actualiza(dt, { f, s, salto: I.salto && !hablando, velMul: 1, item: fu && !fuPrev }); fuPrev = fu; } else paso(j, mundo, { f, s, yaw: inpYaw, pitch, salto: I.salto && vivo && !hablando && !mundo.cfg.sinSalto, pulso: I.pulso && vivo && !hablando && !mundo.cfg.sinSalto, pison: I.baja, subir: I.sube, esq: I.esq, velMul: (c.pod.velocidad > 0 ? 1.4 : 1) * (mundo.cfg.velMul || 1), cuerpo: modo === "tercera", apunta: !!I.fuego }, dt, (k, v) => { if (k === "salto" || k === "salto2") son.suena("salto"); else if (k === "esquiva") { son.suena("salto"); vista.esquiva?.(); } else if (k === "aterrizar" && v > 300) son.suena("aterrizar"); });
  j.agacha = !!I.baja && j.suelo;
  s3.actualiza(j, yaw);
  if (mundo.actualizar(dt, [j])) son.suena("puerta"); juego.actualizar(dt, j, !!dlgAbierto);
  for (const d of mundo.puertas) if (!d.puerta.manual && d.estado === "cerrada" && j.x > d.minx - 90 && j.x < d.maxx + 90 && j.y > d.miny - 90 && j.y < d.maxy + 90 && Math.abs(j.z - d.suelo) < 80) { mundo.abrir(d.id); son.suena("puerta"); }
  if (j.tTele > 0) j.tTele -= dt;
  { const t = mundo.tele(j, mapa.teletransportes); if (t) { if (t.a.yaw !== undefined) yaw = t.a.yaw; son.suena("pad"); vista.fx("explosion", { x: t.x, y: t.y, z: (mundo.suelo(t.x, t.y) ?? 0) + 30, tam: 0.3 }); vista.fx("explosion", { x: t.a.x, y: t.a.y, z: j.z + 30, tam: 0.3 }); } }
  for (const p of mapa.impulsos || []) if (j.suelo && Math.hypot(j.x - p.x, j.y - p.y) < p.radio) { j.vx = p.v[0]; j.vy = p.v[1]; j.vz = p.v[2]; j.suelo = false; son.suena("pad"); }
  if (mundo.cfg.combate) {
    if (I.fuego && vivo) { const cp = Math.cos(pitch), a = modo === "tercera" ? punteria(mundo, j, c.ojo(), inpYaw, pitch, c.bots) : { dx: -Math.sin(inpYaw) * cp, dy: Math.cos(inpYaw) * cp, dz: Math.sin(pitch) }; c.disparar(c.t, a); }
    if (partida && !partida.soyHost) partida.clientePaso(dt); else c.actualizar(dt);
    if (partida) partida.envia(dt, yaw);
  } else c.t += dt;
  // ─ pasos entre zonas
  if (performance.now() - ultimoPaso > 1500) for (const p of mapa.pasos || []) if (Math.hypot(j.x - p.x, j.y - p.y) < p.radio && Math.abs(j.z - (p.z ?? j.z)) < 200) {
    if (p.destino) irA(p); else { aviso(p.mensaje || ""); const b = mapa.inicio; if (p.vuelve && b) { j.x = b.x; j.y = b.y; j.z = mundo.suelo(b.x, b.y) ?? 0; j.vx = j.vy = j.vz = 0; } ultimoPaso = performance.now(); }
    break;
  }
  if (j.z < mundo.cfg.abismo) { j.x = (mapa.inicio || { x: 0 }).x; j.y = (mapa.inicio || { y: 0 }).y; j.z = mundo.suelo(j.x, j.y) ?? 0; j.vx = j.vy = j.vz = 0; }
  vista.actualiza(dt, j, c, null, juego); vista.dibuja(); hud(dt);
}

function hud(dt) {
  { const n = juego && !dlgAbierto && juego.cercano(j); const u = $("usar"); u.style.display = n ? "block" : "none"; if (n) u.textContent = "E · hablar con " + (n.nombre || n.id); }
  if (toast > 0) { toast -= dt; if (toast <= 0) $("aviso").style.opacity = 0; }
  if (toastA > 0) { toastA -= dt; if (toastA <= 0) $("anuncio").style.opacity = 0; }
  { const p = [c.pod.daño > 0 ? `<span style="color:#ff9a3a">⚡ DAÑO x2 ${Math.ceil(c.pod.daño)}</span>` : "", c.pod.velocidad > 0 ? `<span style="color:#4ae6ff">» VELOCIDAD ${Math.ceil(c.pod.velocidad)}</span>` : ""].filter(Boolean).join("  "); if (p !== podTxt) { podTxt = p; $("poderes").innerHTML = p; } }
  { const mc = $("minicir"); if (mc) mc.style.display = cr ? "block" : "none"; }
  if (cr) { if (!hudCarrera.ok) { hudCarrera.ok = 1; for (const b of [ent.bA, ent.bE]) b && (b.style.display = "none"); if (ent.bF) ent.bF.textContent = "OBJETO"; } hudCarrera(); return; }
  if (!mundo.cfg.combate) { $("vel").textContent = Math.round(velocidad(j)) + " u/s"; return; }
  $("hp").textContent = Math.max(0, Math.ceil(c.hp)); $("hp").style.color = c.hp > 100 ? "#6cf" : c.hp > 30 ? "#fff" : "#f55"; $("ar").textContent = Math.ceil(c.armadura);
  const W = ARMAS[c.arma]; $("arma").textContent = W.n; $("mun").textContent = c.mun[c.arma]; $("frags").innerHTML = c.modo === "dm" ? `${c.frags}/${LIMITE_FRAGS}` : `<span style="color:#ff7070">ROJO ${c.score.rojo}</span> – <span style="color:#7aa8ff">${c.score.azul} AZUL</span>` + (c.lleva("p") ? `<br><span style="color:#ffd23a">🚩 Llevas la bandera</span>` : ""); $("vel").textContent = Math.round(velocidad(j)) + " u/s";
  $("muerto").style.display = c.muerto > 0 ? "flex" : "none"; $("xh").style.display = vista.modo === "primera" || vista.modo === "tercera" ? "block" : "none";
  $("lista").innerHTML = ORDEN.map((k, i) => `<div class="sl ${c.tiene[k] ? "t" : ""} ${k === c.arma ? "on" : ""}"><b>${i + 1} ${ARMAS[k].n.slice(0, 7).toUpperCase()}</b><i>${c.tiene[k] ? c.mun[k] : "–"}</i></div>`).join("");
  $("icos").innerHTML = `<div><small>✚</small>${Math.max(0, Math.ceil(c.hp))}</div><div><small>◈</small>${Math.ceil(c.armadura)}</div>`;
}

function hudCarrera() {
  let e = $("carrera"); if (!e) { e = document.createElement("div"); e.id = "carrera"; e.style.cssText = "position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:5;font:700 clamp(14px,3.2vmin,22px) system-ui;color:#fff;text-shadow:0 0 6px #000,0 0 3px #000;text-align:center;pointer-events:none;white-space:nowrap"; document.body.appendChild(e); }
  const i = cr.info(), kmh = `<div style="font-size:1.8em;color:${i.turbo ? "#ffb347" : "#6cf"}">${i.kmh}<small style="font-size:.5em"> km/h</small></div>`, ob = i.item ? `<div style="font-size:1.1em;color:#ffe066">${OBJETOS[i.item].e} ${OBJETOS[i.item].n} <small style="opacity:.8">(OBJETO / F)</small></div>` : "", av = i.sup === "hierba" || i.sup === "piano" ? `<div style="color:#9f9">${i.sup === "hierba" ? "HIERBA: vuelve a la pista" : ""}</div>` : "";
  if (i.estado === "fin" && !copaDado && COPA.includes(nombreMapa)) { copaDado = true; for (const q of cr.clasificacion()) copa[q.nombre] = (copa[q.nombre] || 0) + (PTS[q.pos - 1] || 1); }
  const ci = COPA.indexOf(nombreMapa), ultimo = ci === COPA.length - 1;
  const tab = () => `<table style="margin:8px auto;font-size:.8em;border-collapse:collapse;background:rgba(0,0,0,.45);border-radius:8px">` + cr.clasificacion().map((q) => `<tr style="${q.tuyo ? "color:#ffd23a" : ""}"><td style="padding:2px 10px">${q.pos}º</td><td style="padding:2px 10px;text-align:left">${q.nombre}</td><td style="padding:2px 10px">${q.termino ? cr.formato(q.termino) : "en carrera…"}</td>${ci >= 0 ? `<td style="padding:2px 10px;opacity:.85">${copa[q.nombre] || 0} pts</td>` : ""}</tr>`).join("") + "</table>";
  e.innerHTML = i.estado === "fin" ? `<div style="font-size:2.2em;color:${i.pos === 1 ? "#ffd23a" : "#fff"}">${i.pos === 1 ? "🏆 ¡HAS GANADO!" : "¡META! Puesto " + i.pos + "/" + i.total}</div><div>Tiempo ${cr.formato(cr.jugador.termino)}${i.abierto ? "" : ` · mejor vuelta ${cr.formato(i.mejor)}`}</div>${tab()}<div style="font-size:.8em;opacity:.8">${ci >= 0 ? `Circuito ${ci + 1}/${COPA.length} · ` : ""}Pulsa E / USAR para ${ci < 0 ? "repetir" : ultimo ? "ver al campeón y empezar otra copa" : "ir al siguiente circuito"}</div>` : (i.abierto ? `PUESTO ${i.pos}/${i.total} · ${cr.formato(i.t)}<div style="margin:3px auto;width:min(46vw,320px);height:7px;border-radius:4px;background:rgba(0,0,0,.5);overflow:hidden"><div style="width:${Math.round(i.progreso * 100)}%;height:100%;background:linear-gradient(90deg,#6cf,#ffd23a)"></div></div><small style="font-size:.6em;opacity:.9">META a ${i.faltaKm.toFixed(1)} km</small>` : `VUELTA ${i.vuelta}/${i.vueltas} · PUESTO ${i.pos}/${i.total} · ${cr.formato(i.t)}`) + `${kmh}${ob}${av}` + (i.contra ? `<div style="font-size:1.6em;color:#ff4040">⚠ SENTIDO CONTRARIO ⚠</div>` : "");
  const fv = (mapa.fov || 90) + (i.turbo ? 16 : 0); if (fv !== fovCr) { fovCr = fv; vista.setFov(fv); }
  $("vel").style.display = "none"; miniCircuito();
}

// Minicircuito arriba a la derecha: la ruta del circuito y un punto por coche (el tuyo, en amarillo y más grande)
function miniCircuito() {
  const D = devicePixelRatio || 1, T = Math.max(110, Math.min(220, Math.round(Math.min(innerWidth, innerHeight) * 0.3)));
  let c = $("minicir"); if (!c) { c = document.createElement("canvas"); c.id = "minicir"; c.style.cssText = "position:fixed;inset:auto;top:10px;right:10px;z-index:5;pointer-events:none;background:rgba(10,14,24,.45);border-radius:10px"; document.body.appendChild(c); }
  if (c.dataset.t !== String(T)) { c.dataset.t = T; c.width = c.height = Math.round(T * D); c.style.width = c.style.height = T + "px"; }
  const R = cr.d.ruta; if (!R || !R.length) return;
  const m = cr._mini || (cr._mini = R.reduce((b, p) => ({ x0: Math.min(b.x0, p[0]), x1: Math.max(b.x1, p[0]), y0: Math.min(b.y0, p[1]), y1: Math.max(b.y1, p[1]) }), { x0: 1e18, x1: -1e18, y0: 1e18, y1: -1e18 }));
  const pad = 12, k = (T - 2 * pad) / Math.max(m.x1 - m.x0, m.y1 - m.y0, 1), ox = pad + ((T - 2 * pad) - (m.x1 - m.x0) * k) / 2, oy = pad + ((T - 2 * pad) - (m.y1 - m.y0) * k) / 2;
  const X = (x) => ox + (x - m.x0) * k, Y = (y) => oy + (m.y1 - y) * k, g = c.getContext("2d");
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, T, T); g.lineJoin = g.lineCap = "round";
  const traza = () => { g.beginPath(); R.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); if (!cr.d.abierto) g.closePath(); };
  g.strokeStyle = "#000b"; g.lineWidth = 9; traza(); g.stroke(); g.strokeStyle = "#cfd6ea"; g.lineWidth = 5; traza(); g.stroke();
  g.fillStyle = "#fff"; g.fillRect(X(R[0][0]) - 3, Y(R[0][1]) - 3, 6, 6);   // meta
  const col = ["#ff5c5c", "#5cc8ff", "#7dff7d", "#ff9a3c", "#d48cff", "#ffffff"], punto = (q, color, r) => { g.fillStyle = color; g.strokeStyle = "#000"; g.lineWidth = 1.5; g.beginPath(); g.arc(X(q.j.x), Y(q.j.y), r, 0, 7); g.fill(); g.stroke(); };
  cr.coches.forEach((q, i) => { if (i === 0 || (q.fuera && !q.termino)) return; g.globalAlpha = q.termino ? 0.55 : 1; punto(q, col[(i - 1) % col.length], 4); }); g.globalAlpha = 1;
  punto(cr.coches[0], "#ffd23a", 5.5);
}

// ─ carrera en red: sala de espera y mensajes
function lobbyUI() {
  let e = $("lobby"); if (!e) { e = document.createElement("div"); e.id = "lobby"; e.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;background:rgba(10,16,28,.88);color:#fff;font:16px system-ui;padding:16px 22px;border-radius:14px;text-align:center;min-width:240px"; document.body.appendChild(e); }
  if (cr || !sala || !empezado) { e.style.display = "none"; return; }
  const soy = red && red.abierta && red.yo === anfitrion; e.style.display = "block";
  e.innerHTML = `<div style="font-size:1.2em;font-weight:700">Sala ${sala.toUpperCase()}</div><div style="opacity:.8;font-size:.8em;margin-bottom:6px;max-width:300px;color:${errRed ? "#ffb0a0" : "#fff"}">${errRed || (red && red.abierta ? "Conectado" : "Conectando…")}</div>` + jugadoresSala.map((q) => `<div style="${q.id === red?.yo ? "color:#ffd23a" : ""}">${q.id === anfitrion ? "★ " : ""}${q.nombre}</div>`).join("") + (soy ? `<label style="display:block;margin-top:8px;font-size:.85em"><input type="checkbox" id="lobIA" ${iaOn ? "checked" : ""}> Completar con rivales de IA</label><button id="lobEmp" style="margin-top:10px;font:inherit;padding:8px 18px;border-radius:8px;border:0;background:#2b8cff;color:#fff">Empezar carrera (${jugadoresSala.length})</button>` : (red && red.abierta ? `<div style="margin-top:10px;opacity:.8">Esperando al anfitrión…</div>` : ""));
  const b = $("lobEmp"); const ck = $("lobIA"); if (ck) ck.onchange = () => (iaOn = ck.checked);
  if (b) b.onclick = () => red.envia({ t: "empieza", ias: iaOn ? Math.max(0, mapa.carrera.parrilla.length - jugadoresSala.length) : 0 });
}
function empiezaRed(orden, ias = 0) {
  const nombres = {}, coches = {}; for (const q of jugadoresSala) { nombres[q.id] = q.nombre; if (q.coche) coches[q.id] = q.coche; }
  cr = new Carrera(mundo, j, mapa.carrera, evento, Math.random, { yo: red.yo, orden, nombres, coches, ias, soyHost: red.yo === anfitrion }); cr.emite = (e) => red.envia({ t: "ev", ...e }); vista.hazCarrera(cr); yaw = j.yaw; lobbyUI();
}
function conectaRed() {
  red = new Red(sala, Q.get("nombre") || "Jugador " + Math.floor(Math.random() * 90 + 10), (m) => {
    if (m.t === "bienvenida") { jugadoresSala = m.jugadores; anfitrion = m.host; }
    else if (m.t === "entra") jugadoresSala.push({ id: m.id, nombre: m.nombre, coche: m.coche });
    else if (m.t === "sale") { jugadoresSala = jugadoresSala.filter((q) => q.id !== m.id); if (cr) { cr.quita(m.id); aviso("Un jugador se ha ido"); } }
    else if (m.t === "host") { anfitrion = m.id; if (cr && red.yo === m.id) { cr.asumeIA(); aviso("Ahora eres el anfitrión"); } }
    else if (m.t === "error") errRed = m.msg;
    else if (m.t === "empieza") { if (!cr) empiezaRed(m.orden, m.ias || 0); }
    else if (m.t === "ia") cr && cr.recibeIA(m.cs);
    else if (m.t === "lobby") { jugadoresSala = m.jugadores || jugadoresSala; if (cr) { cr = null; cargarMapa(m.mapa || nombreMapa); } }
    else if (m.t === "est") cr && cr.recibeEstado(m.de, m);
    else if (m.t === "ev") cr && cr.recibeEvento(m.de, m);
    lobbyUI();
  }, () => { errRed = red.nunca ? "No se puede conectar con " + red.url + " · ¿está en marcha «bun servidor.ts»? ¿misma wifi? ¿el cortafuegos de Windows deja pasar a Bun (puerto 8080)?" : "Se perdió la conexión con el servidor"; if (cr) aviso("Se perdió la conexión"); lobbyUI(); }, Q.get("srv"), cocheElegido());
  setInterval(lobbyUI, 700);
}

async function arranca() {
  const n = Q.get("mapa") || CFG.inicio || "isla"; try { await cargarMapa(n); } catch (e) { $("inicio").querySelector("h1").textContent = "Error: " + e.message; return; }
  $("boton").disabled = false; $("boton").textContent = sala ? "Entrar en la sala " + sala.toUpperCase() : "Jugar"; requestAnimationFrame(frame); if (sala && !enCtf()) conectaRed();
  if (Q.get("auto") === "1") empieza();
}
const enCtf = () => mapa?.mundo?.modo === "ctf";
function conectaCtf() {
  partida = new PartidaCtf({ get j() { return j; }, get c() { return c; }, get mapa() { return mapa; }, get mundo() { return mundo; }, vista, ent, evento, aviso, anuncio, son,
    nuevoCombate() { c = new Combate(mundo, j, evento); c.cargar(mapa.objetos || [], mapa.puntos || [], { modo: "ctf", equipo: mundo.cfg.equipo, banderas: mapa.banderas, ruta: mapa.ruta }); return c; },
    mira(a) { yaw = a; pitch = 0; } }, { sala, nombre: Q.get("nombre"), srv: Q.get("srv"), mirar: Q.get("mirar") === "1" });
}
function empieza() { if (empezado) return; empezado = true; if (sala && enCtf()) conectaCtf(); const tact = matchMedia("(pointer:coarse)").matches; if (tact) ent.pantallaCompleta(); son.inicia(); s3.carga(); $("inicio").style.display = "none"; if (vista.modo === "primera" || vista.modo === "tercera") !tact && $("c").requestPointerLock && $("c").requestPointerLock(); }
$("boton").onclick = empieza; $("giro").onclick = async () => {
  if (ent.gyro) { ent.desactivaGiro(); $("giro").textContent = "Activar giroscopio (móvil)"; return; }                // segundo toque: lo apaga
  ent.pantallaCompleta(); const ok = await ent.activaGiro(); $("giro").textContent = ok ? "Giroscopio activado (toca para desactivar)" : "Giroscopio no disponible";
  if (ok) setTimeout(() => { if (!ent.gyroDatos) $("giro").textContent = "Sin datos del giroscopio: en Chrome, Ajustes del sitio → Sensores de movimiento → Permitir"; }, 1700); };
document.addEventListener("pointerlockchange", () => { if (empezado && !document.pointerLockElement && (vista.modo === "primera" || vista.modo === "tercera")) { /* pausa suave: se retoma al hacer clic */ } });
arranca();

{ const b = document.getElementById("pc"); if (b && matchMedia("(pointer:coarse)").matches) { b.style.display = "block"; b.onclick = () => ent.pantallaCompleta(); document.addEventListener("fullscreenchange", () => { b.style.display = document.fullscreenElement ? "none" : "block"; }); } }

addEventListener("pcfallo", (e) => { let d = document.getElementById("diag"); if (!d) { d = document.createElement("div"); d.id = "diag"; d.style.cssText = "position:fixed;left:10px;bottom:70px;z-index:9;font:12px system-ui;color:#fc8;background:rgba(0,0,0,.6);padding:3px 8px;border-radius:4px;pointer-events:none"; document.body.appendChild(d); } d.textContent = e.detail; d.style.display = "block"; clearTimeout(d.t); d.t = setTimeout(() => { d.style.display = "none"; }, 6000); });
