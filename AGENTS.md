# Spk3d — para agentes que trabajan en esta carpeta

- **Hacer un juego nuevo:** sigue [llms.txt](llms.txt). Escribe el mapa y el script, compruébalos con
  `bun motor/tools/revisa.mjs mapa.json script.js` y, sin errores, `bun motor/tools/importa.mjs juego.txt`.
  No toques `motor/` para hacer un juego.
- Runtime: Bun. Servidor y editor: `bun editor.ts` (http://localhost:8081/motor/editor.html).
- Cada juego en `juegos/<nombre>/` es independiente, con su copia del motor en `assets/`.
- Recursos de terceros: solo CC0, y créditos con autor y licencia.
