// JSON legible y corto para mapas (ver editor.html). By @uno_u_dos · https://github.com/unoudos
export // JSON legible y corto: las listas de números y los objetos pequeños en una línea (un polígono ocupa 1 línea, no 10)
function bonito(o, n = 0) { const p = " ".repeat(n), plano = (v) => v === null || typeof v !== "object", corto = (v) => JSON.stringify(v).length <= 100;
  if (Array.isArray(o)) { if (o.every(plano) || (o.every(Array.isArray) && corto(o) && o.every((x) => x.every(plano)))) return JSON.stringify(o); return "[\n" + o.map((x) => p + " " + bonito(x, n + 1)).join(",\n") + "\n" + p + "]"; }
  if (o && typeof o === "object") { const v = Object.values(o); if (corto(o) && v.every((x) => plano(x) || (Array.isArray(x) && x.every(plano)))) return JSON.stringify(o); return "{\n" + Object.entries(o).map(([k, x]) => p + " " + JSON.stringify(k) + ": " + bonito(x, n + 1)).join(",\n") + "\n" + p + "}"; }
  return JSON.stringify(o); }
