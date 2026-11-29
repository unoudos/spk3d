// Dónde están los recursos (tex/, modelos/, mapas/). En un juego (página con window.SPK3D) están en su carpeta assets/ (el juego es independiente);
// en las herramientas del motor (editor, personaje, tests) están en la librería motor/.
const cfg = globalThis.window && globalThis.window.SPK3D;
export const ASSETS = cfg ? new URL(cfg.assets || "assets/", globalThis.location.href).href : new URL("../", import.meta.url).href;
