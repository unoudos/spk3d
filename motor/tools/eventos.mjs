// Eventos del editor: «cuando pase esto → haz esto» sin escribir código. Genera JavaScript de Spk3d (ver SCRIPTS.md) y lo deja entre dos marcas dentro del script del mapa.
// By @uno_u_dos · https://github.com/unoudos
export const INI = "// ▼▼ EVENTOS DEL EDITOR (se escriben solos: cámbialos en el panel ⚡ Eventos) ▼▼", FIN = "// ▲▲ FIN DE LOS EVENTOS DEL EDITOR ▲▲";
export const CUANDO = { hablar: "Hablo con un personaje", entrar: "Entro en una zona", recoger: "Toco una cosa", empezar: "Empieza el mapa" };
export const ACCIONES = {
  decir: { n: "Decir (cuadro de diálogo)", campos: [["texto", "Texto", "texto"], ["quien", "Quién lo dice (opcional)", "texto"]] },
  aviso: { n: "Mensaje corto en pantalla", campos: [["texto", "Texto", "texto"]] },
  dar: { n: "Dar objeto al inventario", campos: [["obj", "Objeto (ej. llave)", "texto"], ["n", "Cantidad", "num"]] },
  quitar: { n: "Quitar objeto del inventario", campos: [["obj", "Objeto", "texto"], ["n", "Cantidad", "num"]] },
  abrir: { n: "Abrir una puerta (sala)", campos: [["sala", "Id de la sala", "sala"]] },
  cerrar: { n: "Cerrar una puerta (sala)", campos: [["sala", "Id de la sala", "sala"]] },
  quitarCosa: { n: "Hacer desaparecer una cosa", campos: [["id", "Id de la cosa", "cosa"]] },
  ir: { n: "Ir a otro mapa", campos: [["mapa", "Nombre del mapa", "texto"], ["x", "x (opcional)", "num"], ["y", "y (opcional)", "num"]] },
  sonido: { n: "Reproducir sonido", campos: [["nombre", "Sonido", "sonido"]] },
  esperar: { n: "Esperar unos segundos", campos: [["seg", "Segundos", "num"]] },
  poner: { n: "Llevar al jugador a un punto", campos: [["x", "x", "num"], ["y", "y", "num"]] },
  curar: { n: "Curar al jugador", campos: [["n", "Cuánto", "num"]] },
};
export const SONIDOS = ["recoger", "puerta", "golpe", "salto", "explosion", "pad", "vacio", "muerte"];
const q = (s) => JSON.stringify(String(s ?? "")), num = (v, d) => (v === "" || v === undefined || v === null || Number.isNaN(+v) ? d : +v);
export function accion(a) {
  switch (a.a) {
    case "decir": return a.quien ? `await decir(${q(a.texto)}, ${q(a.quien)});` : `await decir(${q(a.texto)});`;
    case "aviso": return `aviso(${q(a.texto)});`;
    case "dar": return `dar(${q(a.obj)}, ${num(a.n, 1)});`;
    case "quitar": return `quitar(${q(a.obj)}, ${num(a.n, 1)});`;
    case "abrir": return `abrir(${q(a.sala)});`;
    case "cerrar": return `cerrar(${q(a.sala)});`;
    case "quitarCosa": return `quitarCosa(${q(a.id)});`;
    case "ir": return a.x !== undefined && a.x !== "" && a.y !== undefined && a.y !== "" ? `ir(${q(a.mapa)}, ${num(a.x, 0)}, ${num(a.y, 0)});` : `ir(${q(a.mapa)});`;
    case "sonido": return `sonido(${q(a.nombre || "recoger")});`;
    case "esperar": return `await esperar(${num(a.seg, 1)});`;
    case "poner": return `poner(${num(a.x, 0)}, ${num(a.y, 0)});`;
    case "curar": return `curar(${num(a.n, 10)});`;
    default: return `// acción desconocida: ${String(a.a).replace(/\W/g, "")}`;
  }
}
const sangra = (l, n) => l.map((x) => "  ".repeat(n) + x);
export function regla(r) {
  const cu = r.cuando || {}, f = { hablar: "alHablar", entrar: "alEntrar", recoger: "alRecoger" }[cu.t];
  const cab = cu.t === "empezar" ? "alEmpezar(async () => {" : f ? `${f}(${q(cu.id)}, async () => {` : null; if (!cab) return `// evento no válido`;
  const h = (r.hacer || []).map(accion), s = (r.sino || []).map(accion), L = [cab];
  if (r.si && r.si.tiene) { L.push(`  if (tiene(${q(r.si.tiene)})) {`, ...sangra(h, 2), s.length ? "  } else {" : "  }"); if (s.length) L.push(...sangra(s, 2), "  }"); }
  else L.push(...sangra(h, 1));
  L.push("});"); return L.join("\n");
}
export const genera = (lista) => (lista && lista.length ? [INI, ...lista.map(regla), FIN].join("\n\n").replace(`${INI}\n\n`, INI + "\n") + "\n" : "");
const RX = new RegExp(`\\n*${INI.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${FIN.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n*`);
export const quitaBloque = (script) => (script || "").replace(RX, "\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");
export const ponBloque = (script, lista) => { const base = quitaBloque(script).replace(/\s+$/, ""), g = genera(lista); return g ? (base ? base + "\n\n" : "") + g : base ? base + "\n" : ""; };
