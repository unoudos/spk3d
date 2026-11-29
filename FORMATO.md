# Formato de mapa v2 (Spk3d)

Un mapa es un JSON en `juegos/<juego>/assets/mapas/<nombre>.json`. Se juega con `juegos/<juego>/?mapa=<nombre>` (en carreras: `jugar.html?mapa=<nombre>`). `juegos/<juego>/juego.json` lista sus mapas y texturas propias.

```jsonc
{
  "formato": 2, "nombre": "isla", "titulo": "La isla",
  "mundo": { "fisica": "q3|clasica|plataformas", "vacio": "cae", "abismo": -500, "combate": true, "modo": "dm|equipos|ctf", "equipo": "rojo|azul", "vuelo": true, "gravedad": 800, "camara": "primera|tercera|cenital|isometrica" },
  "camara": { "yaw": 45 },                               // solo isométrica: giro de la vista en grados
  "camaras": [ { "x":1800, "y":500, "radio":260, "modo":"cenital" } ],   // cámara distinta por zona/fase
  "exterior": { "cielo": ["#cima","#horizonte"], "niebla": {"color":"#..","cerca":1100,"lejos":4300}, "agua":"#2c6fa8", "muro": true },
  "terreno": { "celdas":128, "celda":32, "x0":0, "y0":0, "ruido":{"semilla":7,"amplitud":120,"escala":700,"base":70},
               "isla":{"radio":2048,"borde":0.55,"fondo":-170}, "mar":-30, "agua":-6, "aplanar":[{"x":..,"y":..,"radio":..,"alto":..,"margen":..}] },
  "ambiente": { "sinte": "viento", "vol": 0.3 },            // sonido de fondo de todo el mapa (o una lista); "src": "sonidos/musica.mp3" para un archivo de assets/
  "sonidos": [ { "id":"radio", "sinte":"motor", "x":300, "y":120, "z":40, "radio":600, "vol":1 } ],   // fuentes en un punto: se oyen según dónde estés y hacia dónde mires; se apagan a "radio"
  "salas": [ { "id":"hall", "poligono":[[x,y],...], "suelo":60, "techo":240, "luz":230, "tex":{"suelo":"losas","pared":"ladrillo","techo":"piedra"},
               "abierta":false, "tinte":"#ff6a5a", "bordes":"libres", "puerta":{"rapida":true,"quedaAbierta":false,"manual":false}, "sobreTerreno":true } ],
  "inicio": { "x":2048, "y":1500, "yaw":0 },
  "objetos": [ {"tipo":"bot|vida|megasalud|armadura|arma|municion", "x":..,"y":.., "arma":"cohete","cantidad":10} ],
  "puntos": [ {"x":..,"y":..} ],                          // aparición del jugador y los bots
  "impulsos": [ {"x":..,"y":..,"radio":40,"v":[330,0,560]} ],    // trampolines (velocidad u/s)
  "batallas": { "slimes": { "enemigos": [ {"nombre":"Slime","icono":"🟢","hp":26,"atq":6,"def":1,"vel":7,"xp":12} ] } },   // combate por turnos
  "scripts": ["isla.js"],                                  // ver SCRIPTS.md
  "npcs": [ {"id":"marta","nombre":"Marta","x":..,"y":..,"color":"#d9467a","tipo":"humano|robot|perro|gato|fantasma|slime|mago","sombrero":"#c33","escala":1,"apariencia":{"piel":"#f2c9a0","pelo":"#4a2f1a","peloEstilo":"calvo|corto|largo|punk|coleta|gorro","camisa":"#3a6fd0","pantalon":"#2d3a63","zapatos":"#222","altura":1,"ancho":1,"cabeza":1,"ojosTipo":"normal|grandes|felices","boca":"sonrisa|neutral|o","barba":false,"gafas":false,"sombrero":""}} ],
  "cosas": /* cada una admite "forma": "blaster:nombre | survival:nombre | pueblo:nombre" (modelos CC0, ver modelos/) o gema|estrella|moneda|corazon|llave|cofre|botella|cartel|flor|arbol|roca|farol, "texto" (cartel), "escala", "fijo":true (decorado, no se recoge) */ [ {"id":"llave","x":..,"y":..,"color":"#ffd23a"} ],
  "zonas": [ {"id":"puertaCuarto","x":..,"y":..,"radio":90} ],
  "pasos": [ {"x":..,"y":..,"radio":60,"destino":"arena","efecto":"niebla|cueva|cascada","llegada":{"x":..,"y":..,"yaw":..}},
             {"x":..,"y":..,"radio":40,"mensaje":"texto","vuelve":true} ]
}
```

- **Unidades**: estilo Quake (jugador 56 de alto, ojos a 41, escalón 24). `x,y` son el plano; `z` es la altura. `yaw 0` mira hacia `+y`.
- **Salas**: polígonos (cualquier orden de vértices). Las aristas compartidas con otra sala forman un paso; si la diferencia de suelo es > 24 o falta altura libre, se bloquea. Si la sala está dentro del terreno, el terreno se aplana bajo ella (`sobreTerreno:false` lo evita).
- **Sala `abierta`**: sin techo; `techo` es la altura de las paredes. **`bordes:"libres"`**: las aristas sin vecino quedan abiertas (porches, muelles, plataformas).
- **Sala en rampa** (`"rampa": {"de":[x,y], "a":[x,y], "z0":0, "z1":100}`): el suelo es un plano inclinado que vale `z0` en el punto `de` y `z1` en `a` (fuera del tramo se queda en z0 / z1). Sirve para cuestas, colinas, rampas de salto y plataformas inclinadas. Entre salas, un escalón hacia arriba bloquea y hacia abajo es un cantil (en carreras, un **salto**).

- **Puertas**: sala delgada con `puerta`; se abre al acercarse y vuelve a cerrarse (salvo `quedaAbierta`).
- **Terreno**: se bloquea el mar profundo (`mar`), pendientes mayores de 45° y saltos mayores de 24. `exterior.muro` pinta el cielo en el borde del mundo (guiño a El Show de Truman).
- **Pasos**: cambian de mapa en la misma página con efecto, conservando vida, armas y frags. Los destinos se precargan.
- **Cámaras**: la de la zona (`camaras`) manda sobre la del mapa. En cenital/isométrica el movimiento es relativo a la pantalla y se apunta con el ratón o la palanca derecha; los techos se ocultan.
- Texturas: nombre de `motor/tex/<nombre>.jpg` (se copia a `assets/tex/` del juego; lo detecta `sincroniza.mjs` o se declara en `"tex"` de `juego.json`) (cesped, ladrillo, losas, piedra). Cada textura de terceros va en `creditos.json` con autor, licencia y URL.


## Equipos y captura de la bandera
- `mundo.modo`: `"dm"` (por defecto, todos contra todos, 10 frags), `"equipos"` (rojo/azul, gana el equipo con 15 bajas) o `"ctf"` (captura la bandera, gana quien llegue a 3 capturas). `mundo.equipo` es el equipo del jugador (por defecto `"azul"`).
- Los objetos `bot` aceptan `"eq": "rojo"|"azul"`. En cada equipo, el primer bot defiende su bandera y los demás atacan. Sin `eq`, se reparten alternando.
- `banderas`: `[{ "eq": "rojo", "x": 150, "y": 600 }, { "eq": "azul", "x": 2250, "y": 600 }]`. Las bandas de cada equipo son también su zona de reaparición.
- Reglas: tocar la bandera enemiga la coge; al morir se suelta; tocar la propia la devuelve; si nadie la toca vuelve sola a los 20 s; llegar a tu base con la enemiga es una captura. No hay fuego amigo.
- `ruta`: `[{x,y}, ...]` puntos por los que andan los bots en CTF para rodear paredes y subir escaleras. Se unen automáticamente los que se ven entre sí; pon uno en la cima de cada escalera y en cada esquina. Sin `ruta`, los bots van en línea recta.
- `mundo.dobleSalto` / `mundo.esquiva` (por defecto `true` en física `q3`): segundo salto en el aire (Espacio) y esquiva lateral con doble toque de W/A/S/D (enfriamiento 0,9 s). Ponlos a `false` para desactivarlos.
- Objeto `{ "tipo": "poder", "poder": "daño"|"velocidad", x, y }`: potenciador de 25 s (daño ×2, velocidad ×1,4), reaparece a los 60 s y se pierde al morir.
- Anunciador: texto grande y voz (síntesis del navegador, en inglés) para First Blood, Headshot, Double/Multi/Ultra/Monster Kill, rachas (Killing Spree… Godlike) y eventos de bandera. Desactiva la voz con `?voz=0` en la URL.
- Sala con `"ascensor": { "alto": 96, "vel": 100, "pausa": 3, "modo": "pisa"|"ciclo" }`: su `suelo` es la posición baja y sube hasta `alto`. En `"pisa"` arranca cuando alguien se sube y baja a los `pausa` s sin nadie encima; en `"ciclo"` sube y baja sola. Debe tocar por un lado la zona baja y por otro la alta. Los bots todavía no lo usan.
- `teletransportes`: `[{ "x", "y", "radio", "a": { "x", "y", "yaw" } }]`. Pisarlos mueve al jugador a `a` (a la altura del suelo de allí; `yaw` opcional orienta la mirada). Para ir y volver, define uno en cada extremo. Enfriamiento 1,2 s. Los bots no los usan. Los `impulsos` (trampolines) y los teletransportes se dibujan solos (verde y violeta).


## Coches y carreras
- `mundo`: `{ "fisica": "coche", "combate": false, "camara": "coche" }`. Física arcade (`pasoCoche`): el coche tiene su rumbo, el agarre quita la velocidad lateral (con freno de mano derrapa) y los muros rebotan. Cámara de persecución.
- `carrera`: `{ "vueltas": 3, "puntos": [{x,y,r}], "ruta": [[x,y]…], "parrilla": [{x,y,yaw}…], "jugador": 3, "rivales": 5, "modelos": ["race","taxi",…] }`. `puntos[0]` es la meta; hay que pasar por todos en orden (r = radio, mayor que el ancho de la pista). `ruta` es la línea ideal en bucle que siguen los rivales. `modelos` son nombres de `modelos/kenney_coches/*.glb` (`coches:<nombre>`).
- `exterior.suelo`: textura (de `tex/`) para un suelo infinito alrededor del circuito (p. ej. `"cesped"`).
- Los circuitos se pueden hacer con salas-trapecio unidas por sus lados (ver `circuito` en `motor/tools/gen_mapas.mjs`); los bordes sin sala vecina son muros.
- Superficie por el prefijo del `id` de la sala: `h…` = hierba (velocidad máx. ×0,5, poco agarre), `k…` = piano/bordillo (frena de golpe), cualquier otro = asfalto. El borde exterior de las salas es el muro. Todas las salas deben llevar el mismo `techo`, y si una sala se parte en dos, la vecina necesita el vértice intermedio para que las aristas coincidan.
- `carrera.cajas`: `[{x,y}]` cajas de objetos (reaparecen a los 6 s). Objetos: turbo (2,2 s), plátano (se suelta detrás; el que lo pisa derrapa) y misil teledirigido al coche de delante. Los que van detrás tocan mejores. Botón OBJETO / tecla F / clic.
- Sentido contrario: se avisa en pantalla si vas contra la pista; los puntos de control solo cuentan en orden.

### Saltos y colinas en circuitos
`construyePista({..., perfil})`: `perfil(k, N, a, b)` devuelve `[z0, z1]` para la estación `k` (de `a` a `b`, puntos `[x,y]`) o `null` si es llana; todas las salas de la estación comparten plano. Si el `z1` de una estación es mayor que el `z0` de la siguiente, hay un salto. Úsalo en rectas. Ejemplo: `motor/tools/gen_saltos.mjs` → `circuito5.json`.
El coche despega solo cuando el suelo cae más rápido que la gravedad; en el aire no hay motor ni agarre, gira poco, el morro sigue la trayectoria (`j.cab`) y al tocar suelo lanza el evento `aterriza`. Por red viaja `z`, `ab` (en el aire) y `cb` (cabeceo).

### Recorridos de punta a punta (rally)
`construyePista({..., abierto: true, curvaMin, sector})` hace un recorrido con salida y meta distintas (`carrera.abierto: true`, una sola vuelta): el punto 0 es la salida, el último la meta; hay un tramo recto antes y después (`extremo`). `curvaMin` redondea las curvas (radio mínimo). `sector(k, N, a, b)` → `{t, k, h}` cambia textura/tinte del asfalto, piano y hierba por estación (carretera → desierto → ciudad). Ejemplo: `motor/tools/gen_rally.mjs` → `circuito6.json`. Al llegar a la meta la IA frena y no reaparece.

Cielo y niebla por tramo: `carrera.ambiente: [{t, cielo:[arriba, horizonte], niebla, cerca, lejos}]` (t = progreso 0..1 de la carrera del jugador; se mezcla entre claves). Se pasa a `construyePista({ambiente})`.
Objetos de carrera: `banana` (un uso, hace girar) y `aceite` (mancha de ~105 u de radio, dura 25 s, no se gasta; quien la pisa casi no tiene agarre lateral y acelera la mitad).

Decorado de recorrido: `carrera.decor = [[tipo, x, y, rumbo, escala, semilla]]` con tipos propios dibujados por código (`src/decor.js`, sin modelos externos): `cactus`, `roca`, `arbusto`, `arbol`, `farola`, `edificio`. `construyePista({decor})` los reparte fuera de la hierba: `decor(k, N, a, b)` → `[{tipo, cada, dmin, dmax, esc:[min,max]}]`. Son solo visuales (están detrás del borde de la pista). Para usar un kit CC0 (p. ej. Kenney) bastaría cambiar cada tipo de `decor.js` por su glTF.

Horizonte en capas (parallax): en `exterior` o en cada clave de `ambiente`: `"horizonte": "montanas" | "colinas" | "dunas" | "ciudad"` y `"nubes": true`. Son anillos pintados alrededor de la cámara que giran a distinto ritmo según lo que avanzas (las montañas lejanas menos que las colinas o la ciudad) y las nubes derivan solas; se tiñen con el color de la niebla.

## Red (carrera)
Mensajes JSON por WebSocket en `/ws`: cliente→servidor `hola{sala,nombre,coche}`, `est{…}` (estado del coche), `ev{k:"caja|banana|bhit|misil|mhit",…}`, `empieza{ias}`, `lobby` (solo anfitrión), `ia{cs:[…]}` (estado de los coches de IA, lo envía el anfitrión); servidor→cliente `bienvenida`, `entra`, `sale`, `host`, `empieza{orden,ias}`, `lobby`, `error`, y los `est`/`ev` ajenos con `de` (id del emisor). `orden` decide el hueco de cada jugador en la parrilla; `ias` = cuántos coches de IA (`ia1…`) añade el anfitrión. Si el anfitrión se va, el nuevo anfitrión los recoge donde estaban. Parámetros de la página: `?sala=CODIGO&nombre=Ana&srv=ip:puerto`.
- `atribucion`: texto de créditos que se muestra abajo a la derecha mientras se juega el mapa (p. ej. datos de OpenStreetMap).
