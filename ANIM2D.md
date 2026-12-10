# Anim2D — animaciones 2D vectoriales (Spk3d / SporkZero)

Reproductor sin dependencias (Canvas 2D): capas, pivotes, keyframes con curvas, cámara con paralaje, texto y sonido.
Ver una escena: `anim2d.html?escena=escenas2d/moto.json` (servida con `bun servidor.ts` o abierta en spkui).

```js
import { Anim2D } from "./src/anim2d.js";
const a = await Anim2D.carga(canvas, "escenas2d/moto.json");   // o new Anim2D(canvas, objetoEscena)
a.autoAjusta();   // ajusta el canvas a la pantalla (nítido en móvil)
a.play();         // a.pause() · a.seek(segundos) · a.velocidad = 2 · a.alAvanzar = (t) => …
```

## Escena (JSON)
```json
{ "nombre": "…", "ancho": 540, "alto": 1200, "duracion": 7, "bucle": true, "fondo": "#f6a94d",
  "camara": { "x": 0, "y": 0, "zoom": 1, "osc": [ … ] },
  "nodos":  [ …capas, de atrás hacia delante… ],
  "pistas": [ …animaciones… ],
  "sonidos": [ { "t": 0, "sinte": "motor", "bucle": true, "dur": 7, "vol": 0.3, "fundido": 1 },
               { "t": 1.5, "src": "boing.mp3", "vol": 0.8 } ] }
```
El lienzo lógico es `ancho × alto` (se escala a la pantalla). `bucle: false` para que pare al final.

## Nodos
Todo nodo tiene su **pivote en (0,0) de su propio sistema** y se coloca con `x`, `y`; hereda posición, giro y escala de su padre (como un hueso).

| Campo | Qué hace |
|---|---|
| `id` | nombre para animarlo (opcional si no tiene pista) |
| `tipo` | `grupo` (por defecto), `rect`, `elipse`, `circulo`, `path`, `texto` |
| `x`, `y` | posición del pivote respecto al padre |
| `rot` | giro en grados · `esc`, `escX`, `escY` escala |
| `alfa` | 0–1 · `vis` 0/1 (mostrar/ocultar de golpe) |
| `par` | (solo capas de primer nivel) paralaje: `0` pegado a la pantalla, `1` se mueve con la cámara; entre medias = capa lejana |
| `o` | desplazamiento `[ox, oy]` de la forma respecto al pivote |
| `hijos` | nodos hijos |
| `osc` | oscilaciones: `[{ "prop": "y", "amp": 3, "per": 0.7, "fase": 0, "onda": "seno"\|"cuadrada" }]` (se suman) |

Formas: `rect {w,h,r}` (esquina superior izquierda en `o`, `r` = redondeo) · `elipse {rx,ry}` y `circulo {r}` (centro en `o`) ·
`path {d}` (datos de trazado **SVG**: se pueden pegar paths de Inkscape/Figma) · `texto {texto,tam,peso,fuente,align,interlineado}` (usa `\n` para varias líneas).

Aspecto: `color` ("#rrggbb" o "rgba(…)") · `grad` · `borde {color, ancho, cap, union}`.
Degradados: `{"tipo":"lineal","de":[x,y],"a":[x,y],"paradas":[[0,"#…"],[1,"#…"]]}` o `{"tipo":"radial","c":[x,y],"r":R,"paradas":[…]}` (coordenadas del propio nodo).

## Pistas (keyframes)
```json
{ "nodo": "heroe", "prop": "esc", "claves": [[0, 0.55, "sale"], [1.6, 1]], "bucle": false, "fase": 0 }
```
- `claves`: `[tiempo, valor, curva]`. La curva de una clave se usa en el tramo que **empieza** en ella.
- Curvas: `lineal`, `suave`, `entra` (arranca despacio), `sale` (frena), `atras` (se pasa y vuelve), `rebote`, `elastico`, `paso` (mantiene el valor hasta la siguiente clave).
- `bucle: true`: la pista se repite sola con el periodo de su última clave (ruedas, líneas de velocidad…). `fase` desfasa en segundos.
- Propiedades animables: `x y rot esc escX escY alfa vis`. El id `"camara"` anima `x y zoom` de la cámara.
- Una pista sustituye el valor base y las `osc` se suman encima.

## Sonido
Los sonidos de la escena (`sonidos`) los reproduce un mezclador WebAudio (`src/anim2d_audio.js`) sincronizado con la animación: al pausar callan, al volver a empezar el bucle se reinician y siguen desde el instante correcto.

| Campo | Qué hace |
|---|---|
| `t` | instante de inicio (s) |
| `sinte` | sonido **sintetizado** (no necesita archivos): `motor`, `viento` (de bucle), `whoosh`, `boing`, `ding`, `pop`, `click` |
| `src` | o bien un archivo de audio (ruta relativa a la escena, URL o `data:`) |
| `vol` | 0–1 · `fundido`: entrada y salida suaves (s) |
| `dur` | cuánto suena. Sin `dur`: lo que dure el sonido, o hasta el final de la escena si es de `bucle` |
| `bucle` | se repite hasta que acaba |
| `nombre` | etiqueta que muestra el editor |

- **Los navegadores no dejan sonar hasta que el usuario toca la pantalla.** `anim2d.html` ya lo gestiona (el primer toque desbloquea el audio); en tu propia página llama a `anim.desbloqueaAudio()` dentro de un clic. Sin ese gesto la animación se ve pero no suena.
- Los sonidos sintetizados se generan al abrir la escena: no hay que descargar nada, no hay derechos de terceros y los de bucle empalman sin «clic».
- `anim.audio.ajusta({ silenciado: true, volumen: 0.5 })` silencia o baja el volumen general.
- Si el audio es un archivo, guárdalo junto a la escena y pon su ruta en `src` (o incrústalo desde el editor con 📁; engorda el JSON).
- Con `{ sonido: false }` al crear `Anim2D`, la escena no suena.

## Editor visual (`motor/editor2d.html`)
Abre `editor2d.html` (también acepta `?escena=ruta.json`). Se guarda solo en el navegador (autoguardado local) y **Guardar** descarga el JSON.

- **Lienzo:** pulsa una forma para elegirla (contorno azul + cruz del pivote) y arrástrala. Si ya hay un grupo elegido, arrastrar cualquiera de sus partes mueve el grupo entero. Flechas = 1 px (Mayús = 10).
- **Lista de capas:** delante arriba. 👁 oculta, 🔒 bloquea (no se elige con el ratón). Botones: adelante/atrás, meter en la capa de atrás, sacar del grupo, seleccionar el padre, duplicar, borrar. «Cámara» y «Escena» (nombre, tamaño, duración, bucle, fondo) están arriba de la lista.
- **Propiedades:** X, Y, giro, escalas, opacidad y visible, con **◆** para animar: pone una clave en el instante actual. Si la propiedad ya tiene pista, cambiar el valor en otro instante crea la clave sola (y arrastrar en el lienzo, también). Además: forma, color, degradado (lineal/radial con paradas), borde y oscilaciones.
- **Línea de tiempo:** una pista por propiedad animada. Pulsa o arrastra la regla para moverte; arrastra los rombos para cambiar el instante; a la derecha, valor, curva hacia la siguiente clave, bucle y fase.
- **Sonidos:** el botón **🔊 Sonido** añade uno en el instante actual (los sintetizados o un archivo de audio). Cada sonido es un bloque verde con su forma de onda en la línea de tiempo: arrástralo para moverlo y arrastra su borde derecho para cambiar la duración. Al pulsarlo, a la derecha puedes cambiar origen, instante, duración, volumen, fundido y bucle, y **▶ Probar**. El botón 🔊 de la barra inferior silencia el editor (no se guarda en la escena).
- **⇪ SVG:** importa un SVG como grupo (path, rect, circle, ellipse, polygon, polyline, line, g con translate/scale/rotate). Se ignoran texto, degradados SVG (queda un gris), máscaras y matrices complejas; el editor avisa.
- **Atajos:** Espacio reproduce · Supr borra la clave o la capa elegida · Ctrl+Z / Ctrl+Y deshacer / rehacer (100 pasos).
- Un nodo con `"bloqueado": true` no se elige con el ratón en el editor (el reproductor lo ignora).

## Trucos usados en `escenas2d/moto.json`
- **Hablar:** la boca es un grupo con una pista `escY` a golpes (valores aleatorios cada 0,13 s, curva `suave`).
- **Parpadear:** pista `escY` del ojo que baja a 0,06 y vuelve en 0,1 s.
- **Velocidad:** franjas del suelo con pista de bucle: `y` y `escY` crecen con curva `entra` (perspectiva) y `alfa` entra y sale.
- **Profundidad:** capas con `par` distinto + `osc` de cámara.

By @uno_u_dos · https://github.com/unoudos

## Dentro del editor de Spk3d

`motor/editor.html` tiene ahora pestañas arriba: **🗺 Mapa** y **🎞 Animación 2D**. La segunda carga `editor2d.html` (solo la primera vez que se abre) sin salir del editor; `editor.html#2d` abre directamente esa pestaña. By @uno_u_dos · https://github.com/unoudos

### Escenas dentro de un proyecto

Con el servidor del editor (`bun editor.ts`) la pestaña 2D muestra **💾 Al proyecto** y **📂 Del proyecto**: guardan/abren `juegos/<proyecto>/assets/escenas2d/<nombre>.json` y ejecutan la sincronización, que copia `anim2d.js` y `anim2d_audio.js` a `assets/motor/src/`. El juego queda independiente: `Anim2D.carga(lienzo, "escenas2d/<nombre>.json")`. By @uno_u_dos · https://github.com/unoudos
