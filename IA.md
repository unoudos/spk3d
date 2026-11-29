# Hacer un juego con Spk3d (guía para IAs y para ir rápido)

*By @uno_u_dos · https://github.com/unoudos*

Un juego = una carpeta `juegos/<id>/` con `assets/mapas/<mapa>.json` (el mundo) y `<mapa>.js` (las reglas). Detalle en `FORMATO.md` y `SCRIPTS.md`; aquí, solo el camino corto.

## Flujo (siempre igual)
1. `node motor/tools/nuevo_juego.mjs <id> "Título"` — crea el juego (con `bun` igual).
2. Escribe `assets/mapas/<id>.json` y `<id>.js`.
3. **`node motor/tools/valida.mjs <id>`** — te dice, antes de abrir nada: sala sin polígono, `inicio` fuera de toda sala, ids de script que no existen en el mapa (`alHablar("Marinero")` ≠ `"marinero"`), puertas inexistentes, texturas o sonidos que no están, mapas de `ir()` que no existen. Arréglalo hasta que salga ✔.
4. `node motor/tools/sincroniza.mjs <id>` (o guardar desde el editor) — copia motor, texturas y modelos usados al juego.
5. Abre `juegos/<id>/index.html` (servidor: `bun editor.ts` → `http://localhost:8081/juegos/<id>/`). Añade `?borrar=1` para empezar de cero.

## Receta mínima (3 salas, llave, puerta, NPC)
- Salas: rectángulos pegados por un lado. Una **puerta** es una sala fina entre dos salas con `"puerta": {"manual": true}`; se abre con `abrir("id_sala")`.
- Medidas: jugador 56 de alto, 1 m ≈ 31 unidades, escalón 24. `inicio` dentro de una sala. Techo ≥ suelo + 100.
- Objetos: `npcs` (se habla con E), `cosas` (se recogen; `forma`: llave, botella, farol, moneda, gema…), `zonas` (círculos invisibles: `alEntrar`).
- Sonido: `"ambiente": {"sinte":"viento","vol":0.25}` (fondo) y `"sonidos": [{"id":"x","sinte":"motor","x":..,"y":..,"radio":400}]` (en un punto). Sintetizadores: motor, viento, whoosh, boing, ding, pop, click.
- Audio propio: en la pestaña 🔊 Sonido, «archivo…» y **📂 Subir…** (mp3/wav/ogg, hasta ~10 MB) lo copia a `assets/sonidos/`; en el mapa queda como `"src": "sonidos/<nombre>.mp3"`. Por API: `PUT /api/proyecto/<id>/sonido/<nombre.mp3>` con el archivo en base64 (cabecera `X-Spk3d: 1`).
- Ejemplo completo y probado de principio a fin: `juegos/faro/` (≈70 líneas de mapa, 35 de script).

## Probar sin mirar la pantalla
La página del juego expone `window.__spk` (`j` jugador, `juego`, `mundo`, `estado`, `s3` sonido). Un test puede teletransportar al jugador (`__spk.j.x = …; __spk.j.y = …`), pulsar E (evento `keydown` con `code: "KeyE"`) y comprobar `__spk.estado.inv` (inventario) y `__spk.estado.v` (variables). Los errores de script salen en el texto `⚠ …` del elemento `#aviso`.

## Trampas habituales
- Los ids distinguen mayúsculas. Varias `cosas` pueden compartir id (cinco `moneda`).
- Una `cosa` sin `alRecoger` se guarda sola en el inventario. Si escribes `alRecoger("id", fn)`, **tú** llamas a `dar("id")` dentro (y `dar` ya muestra «+ objeto» y suena).
- Un mapa cambiado en el editor y a la vez editado a mano: abre el mapa otra vez antes de guardar.
- Las texturas propias (pestaña 🎨) no pueden llamarse como las del motor (`cesped`, `ladrillo`…).
