# Spk3d — motor nuevo

Motor 3D ligero hecho con Three.js (copia local, sin CDN: funciona sin conexión y en TV). Convierte mapas 2D en 3D mezclando **salas** (interiores, arenas, plataformas) y **terreno** (isla, exterior) con las mismas mecánicas en ambos: movimiento estilo Quake 3, vuelo opcional, combate con armas, objetos y bots, modo plataformas 3D, combate por turnos estilo JRPG, scripts para programar el juego y cámaras primera / tercera / cenital / isométrica.

By **@uno_u_dos** · https://github.com/unoudos

## Estructura: cada juego es un proyecto independiente
```
index.html            ← portada: elige juego (lee juegos/lista.json)
servidor.ts           ← bun servidor.ts: sirve todo + red
motor/                ← el motor «maestro» y su librería de recursos: src/, vendor/ (three), tex/, modelos/ (CC0), editor, personaje, tools/, tests/
juegos/
  lista.json          ← juegos de la portada
  <juego>/            ← una carpeta = un juego completo (como un proyecto de Unity):
    index.html        ← página del juego (copia de motor/plantilla/jugar.html con su configuración)
    juego.json        ← título, descripción, mapa inicial, mapas, "tex"/"modelos" extra, "red": true si usa servidor
    servidor.ts       ← (solo si "red": true) servidor de salas del propio juego
    assets/
      motor/          ← copia del motor (src + vendor) que usa ESTE juego
      mapas/          ← mapas .json y scripts .js
      tex/ modelos/   ← solo las texturas y modelos que el juego usa (más los tuyos)
```
- Copiar la carpeta `juegos/<juego>/` basta para llevárselo: abrirlo con spkui, meterlo en un `.wsk`, compilarlo a Kotlin, subirlo a un hosting… Nada se lee de fuera de esa carpeta.
- **Juego nuevo:** `bun motor/tools/nuevo_juego.mjs mijuego "Mi juego"` crea `juegos/mijuego/` completo a partir de «Hola mundo».
- **Actualizar el motor de un juego:** `bun motor/tools/sincroniza.mjs mijuego` (o `todos`) vuelve a copiar el motor y los recursos que el juego usa (detecta texturas y modelos en sus mapas; añade a mano en `juego.json` lo que no se detecte). Nunca borra tus ficheros de `assets/`.
- **Copia lista para llevar:** `bun motor/tools/exporta.mjs carreras salida/`.
- Si un juego cambia de motor (mejoras) los demás no se tocan hasta que los sincronices: así no se rompen.

## Origen
Spk3d empezó como un motor de mapas tipo **WAD** (estilo Doom) que se fue mejorando con **Three.js**; el **mundo abierto** (terreno) llegó después. Esta carpeta (`nuevo/`) es el motor rehecho desde cero con formato de mapa propio, y es la parte que se publica.

## Personajes
`motor/personaje.html` crea un muñeco animado estilo Mii (anda, corre, salta, se agacha, cae): altura, anchura, colores, peinado, cara, barba, gafas, sombrero y plantillas. «Usar en el juego» lo guarda como tu jugador; un NPC con `"apariencia": {…}` usa el mismo formato (ver `FORMATO.md`).

## Animaciones 2D
`motor/anim2d.html?escena=escenas2d/moto.json` reproduce animaciones 2D vectoriales (capas, pivotes tipo hueso, keyframes con curvas, cámara con paralaje, sonido) con `motor/src/anim2d.js`, sin dependencias. Se editan visualmente con `motor/editor2d.html` (capas, claves, línea de tiempo, importar SVG). Formato en `ANIM2D.md`. Sirve para intros, cinemáticas y, más adelante, juegos 2D de SporkZero.

## Armas, utensilios y tiendas
Las armas se ven en primera persona y como objetos del suelo (modelos del Blaster Kit). Un objeto de mapa puede usar un modelo con `"forma": "kit:nombre"` (`blaster:blaster-p`, `survival:tool-axe`, `pueblo:stall-red`…). Los scripts tienen `tienda(vendedor, artículos)` para vender con monedas; ejemplo en `mapas/camino.js`.

## Soldados
`creaFigura({ modelo: "soldado", color })` crea un maniquí esquelético con animaciones de combate (andar, correr, saltar, agacharse, disparar, golpe, rodar, morir). Los bots lo usan, teñido del color de su equipo.

## Equipos y captura de la bandera
Mapa `ctf`: rojo contra azul con bots, banderas, bases y reaparición por equipo. Se activa con `mundo.modo` (ver FORMATO.md).

## Editor de mapas
Abre `motor/editor.html` por HTTP: dibuja salas (rectángulo o polígono), terreno, inicio, objetos, NPC, zonas, pasos entre mapas, trampolines y cámaras por zona; escribe el script y las batallas en el panel; **▶ Probar** lanza el mapa en `jugar.html`; Guardar/Cargar JSON.

## Probar
Servir la carpeta por HTTP (los módulos ES no funcionan con `file://`):
```
python3 -m http.server 8000      # y abrir http://localhost:8000/
```
Controles: WASD, ratón, clic = disparar, espacio = saltar (mantén para autosalto), 1-5 o rueda = arma, E = hablar/usar, F = volar (mapas con vuelo; espacio sube). Móvil: palancas táctiles; giroscopio opcional (sin probar en dispositivo real). Mando: ejes y gatillos.

## Estructura
- `motor/src/mundo.js` — capa de preguntas (suelo, techo, bloqueo, rayo, sala). `motor/src/terreno.js`, `motor/src/fisica.js`, `motor/src/combate.js`: lógica pura, sin DOM ni Three.js.
- `motor/src/juego.js` — capa de scripts (eventos, inventario, diálogos): ver `SCRIPTS.md`.
- `motor/src/batalla.js` + `motor/src/batalla_ui.js` — combate por turnos (lógica pura + pantalla).
- `motor/src/render.js`, `motor/src/entrada.js`, `motor/src/sonido.js`, `motor/src/main.js` — navegador.
- `juegos/<juego>/assets/mapas/*.json` — formato en `FORMATO.md`. `motor/tools/gen_mapas.mjs` genera los demos en la carpeta de cada juego.
- Pruebas: `node motor/tests/nucleo.test.mjs`, `node motor/tests/combate.test.mjs`, `node motor/tests/mapas.test.mjs`, `node motor/tests/juego.test.mjs`, `node motor/tests/plataformas.test.mjs`, `node motor/tests/batalla.test.mjs`.

## Limitaciones conocidas
Bots solo locales (sin servidor autoritativo todavía); los bots no saltan; sin arma en pantalla (viewmodel); sin salas apiladas; giroscopio sin probar en móvil real; el sonido es sintetizado.

## Créditos
Ver `motor/creditos.html` / `motor/creditos.json`: Three.js (MIT), **Blocky Characters, Blaster Kit, Survival Kit, Fantasy Town Kit y Car Kit de Kenney (CC0)**, **Universal Animation Library de Quaternius (CC0)**, **Oldschool AFPS weapons de Drummyfish (CC0)**, texturas de **ambientCG (CC0)** en `modelos/` (licencia incluida en cada carpeta), texturas y sonidos propios. Todo recurso de terceros debe llevar autor, licencia y URL.


## Carreras (prototipo)
`juegos/carreras/` (copa de 4 circuitos): óvalo de asfalto, 3 vueltas, 5 rivales con IA. Controles: palanca izquierda / WASD = acelerar y girar, Espacio (SALTA) = freno de mano (derrape), OBJETO / F = usar el objeto de las cajas (turbo, plátano, misil), E (USAR) = recolocar el coche (o repetir al terminar). Física en `motor/src/fisica.js` (`pasoCoche`), reglas en `motor/src/carrera.js`, mapa en `tools/gen_mapas.mjs`. Formato en `FORMATO.md`.

### Carrera en red (WebSocket / TCP)
1. En el PC: `bun servidor.ts` (puerto 8080; sirve los ficheros del juego y reenvía mensajes entre jugadores; imprime la dirección para la wifi).
2. En cada móvil/PC de la misma red: `http://IP-DEL-PC:8080/juegos/carreras/` → nombre + código de sala. El primero en entrar es el anfitrión (★) y pulsa "Empezar carrera"; hasta 6 jugadores; con la casilla "Completar con rivales de IA" (activada por defecto) los huecos libres de la parrilla se rellenan con coches de IA que lleva el anfitrión.
3. Cada dispositivo mueve su coche y envía su estado 20 veces por segundo; los demás lo ven interpolado. Las cajas, los plátanos y los misiles se sincronizan por eventos. Los choques entre coches los resuelve cada uno sobre el suyo.
4. Tests: `bun motor/tests/red.test.mjs` (servidor) y `node motor/tests/carrera.test.mjs` (incluye dos clientes conectados entre sí).

## Aprender a programarlo
`MANUAL.md` — manual paso a paso desde "Hola mundo" (con ejercicios). Ejemplo: `juegos/hola/` (`assets/mapas/hola.json` + `assets/mapas/hola.js`). Referencias: `SCRIPTS.md` y `FORMATO.md`.

### Cortafuegos de Windows (si el móvil no conecta)
Windows bloquea por defecto las conexiones entrantes a Bun. Abre PowerShell **como administrador** y ejecuta una vez:
```
netsh advfirewall firewall add rule name="Spk3d 8080" dir=in action=allow protocol=TCP localport=8080 profile=private
```
Quítala cuando quieras con `netsh advfirewall firewall delete rule name="Spk3d 8080"`. Tu red wifi debe estar marcada como **privada** (Configuración → Red e Internet → Wi-Fi → propiedades de la red). Si usas otro puerto (`bun servidor.ts 9000`), cambia `localport`.

## Copa de 4 circuitos
`circuito` (Óvalo), `circuito2` (Trébol), `circuito3` (Riñón), `circuito4` (Gran Premio). Al terminar, **E / USAR** pasa al siguiente circuito; se suman puntos por posición (10-8-6-5-4-3) y tras el cuarto se anuncia al campeón y vuelve a empezar. En red, el anfitrión elige el paso (mensaje `lobby{mapa}`). Se generan con `bun tools/gen_mapas.mjs` (función `pista()`: curva cerrada por armónicos, validada para que no se pegue a sí misma).

## Elegir coche
En `juegos/carreras/index.html` hay 6 coches (Kenney Car Kit, CC0); la elección se guarda en `localStorage` (`spk3d_coche`) o se fuerza con `jugar.html?mapa=circuito&coche=taxi`. En red cada jugador envía su modelo en `hola{coche}` y todos lo ven.

## Circuitos reales con OpenStreetMap
`bun motor/tools/osm_circuito.mjs "Circuit de Barcelona-Catalunya"` (necesita internet, en tu PC) busca el circuito en OpenStreetMap, une sus tramos (`highway=raceway`, sin la calle de boxes), los proyecta a metros y genera un mapa de carreras en `juegos/carreras/assets/mapas/osm_<nombre>.json` con asfalto, piano y hierba (el ancho de hierba se adapta a la curva más cerrada). Se juega con `jugar.html?mapa=osm_<nombre>`.
- Opciones: `--bbox sur,oeste,norte,este` (zona exacta) · `--archivo datos.json` (Overpass ya descargado) · `--escala 31` (unidades por metro; 31 = tamaño real, pon 15–20 para vueltas más cortas) · `--vueltas 2` · `--ancho 16` (metros) · `--invertir` (sentido contrario) · `--id` · `--juego`.
- **Licencia:** los datos son © colaboradores de OpenStreetMap, **ODbL**. El mapa generado lleva `"atribucion"` y el juego la muestra abajo a la derecha: hay que conservarla. Si compartes el mapa generado (que es una base de datos derivada) debe seguir con ODbL. Ver `motor/creditos.html`.
- Probado con un circuito sintético en formato Overpass (`motor/tests/osm_fixture.json`, `node motor/tests/osm.test.mjs`); no con el servidor real (desde mi entorno no hay acceso).

## Editor de proyectos (`bun editor.ts`)
`bun editor.ts` abre el editor en http://localhost:8081/motor/editor.html. Con el servidor activo aparecen **＋ Proyecto** (crea `juegos/<nombre>/` con su página, mapa, script y copia propia del motor) y **💾 Guardar en proyecto** (escribe el mapa y su `<mapa>.js` en `assets/mapas/` y pone al día texturas y modelos). **▶ Probar** usa lo que ves aunque no hayas guardado. Sin servidor el editor sigue trabajando con un mapa suelto (Cargar/Guardar JSON).
Por defecto solo atiende a este PC; `bun editor.ts 8081 --red` lo abre a la red local (tablet): úsalo solo en una wifi de confianza. La lógica está en `motor/tools/proyecto.mjs` (independiente de dónde estén los archivos) y `fs_node.mjs`; el script de código es CodeMirror (`motor/editor/`).

## Texturas

Pestaña **🎨 Texturas** del editor (`motor/texturas.html`, también `editor.html#tex`): genera ladrillo, losas, piedra, madera, césped, arena, metal, asfalto y ruido **sin costuras**; pincel que repite por los bordes, ajustes, importar una foto y «Hacer sin costuras», y mapa normal automático. Con el servidor (`bun editor.ts`) guarda en `juegos/<proyecto>/assets/tex/<nombre>.jpg` (+ `<nombre>_n.jpg`); no deja pisar los nombres de las texturas del motor. By @uno_u_dos · https://github.com/unoudos

## Sonido del mapa

Pestaña **🔊 Sonido** (`motor/sonidos.html`, `editor.html#son`): ambiente/música de fondo y fuentes de sonido colocadas en el plano del mapa (se oyen en estéreo según dónde estés y hacia dónde mires, y se apagan a su radio). Se guardan en el mapa como `"ambiente"` y `"sonidos"` (ver FORMATO.md); el motor es `motor/src/sonido3d.js`, que reutiliza el mezclador del Anim2D. Desde scripts: `sonido3d(...)` y `sonidoAmbiente(...)`. By @uno_u_dos · https://github.com/unoudos

## Para hacer juegos rápido (y con IA)

`IA.md` es el camino corto. `node motor/tools/valida.mjs <juego>` (o `todos`) revisa mapas, scripts, texturas y sonidos y dice qué está mal antes de abrir el juego. La página del juego expone `window.__spk` para probarlo desde un test. By @uno_u_dos · https://github.com/unoudos

