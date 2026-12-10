# Manual de Spk3d — de "Hola mundo" a tu primer juego

*Pensado para empezar desde cero. Si sabes lo que es una variable y una función, vas sobrado.*
*By @uno_u_dos · https://github.com/unoudos*

Un juego en Spk3d son **dos ficheros** en la carpeta `assets/mapas/` de tu juego (`juegos/<tujuego>/assets/mapas/`; para crear tu juego: `bun motor/tools/nuevo_juego.mjs mijuego "Mi juego"`):

| Fichero | Qué es | Qué pones |
|---|---|---|
| `mapa.json` | **El mundo**: salas, personajes, objetos, zonas | Datos (dónde está cada cosa) |
| `mapa.js` | **Las reglas**: qué pasa cuando haces algo | Código sencillo |

El mapa dice *qué hay y dónde*; el script dice *qué pasa cuando*.

---

## 1. Hola mundo (5 minutos)

Ya tienes uno hecho: `juegos/hola/assets/mapas/hola.json` y `.../hola.js`.

**Cómo verlo**
- En el PC: arranca el servidor (`bun servidor.ts`) y abre `http://localhost:8080/juegos/hola/`
- En el móvil: lo mismo con la IP del PC, o ábrelo desde spkui.
- Pulsa **Jugar**. Sale la caja "¡Hola mundo!". Haz clic (o toca) para cerrarla.

El script entero es esto (`juegos/hola/assets/mapas/hola.js`):

```js
alEmpezar(async () => {
  await decir("¡Hola mundo!");
});
```

Se lee así: *"Cuando empiece el mapa, di '¡Hola mundo!'"*.

- `alEmpezar(...)` = **el evento** (cuándo).
- `decir("...")` = **la acción** (qué).
- `async` / `await` = "espera a que el jugador termine de leer antes de seguir". Cuando uses `decir`, `elegir` o `esperar`, pon `await` delante y `async` en la función que lo contiene. **Siempre así y no te líes.**

**Pruébalo tú:** cambia el texto, guarda y recarga la página (F5). Ya has programado.

---

## 2. Tu primer mapa (`hola.json`)

```json
{
 "formato": 2, "nombre": "hola", "titulo": "Hola mundo",
 "mundo": { "fisica": "q3", "camara": "primera" },
 "salas": [
  { "id": "sala", "poligono": [[0,0],[800,0],[800,800],[0,800]],
    "suelo": 0, "techo": 240, "luz": 230,
    "tex": { "suelo": "losas", "pared": "ladrillo", "techo": "piedra" } }
 ],
 "inicio": { "x": 400, "y": 150, "yaw": 0 },
 "scripts": ["hola.js"],
 "npcs":  [{ "id": "robot", "nombre": "Robot", "x": 400, "y": 600, "color": "#4fd0ff" }],
 "cosas": [{ "id": "moneda", "x": 200, "y": 400, "color": "#ffd23a" }]
}
```

Cómo pensar el mundo:

- **Es un plano visto desde arriba.** `x` va a la derecha, `y` va hacia delante. La altura (`z`) la dan `suelo` y `techo`.
- **Una sala = un polígono** (lista de esquinas). Aquí un cuadrado de 800 × 800. Spk3d levanta las paredes solo.
- **Medidas:** el jugador mide 56 de alto; **1 metro ≈ 31 unidades**. Un escalón es 24. Una sala de 800 son unos 26 m.
- **Salas pegadas por un lado = pasillo abierto.** Si el suelo cambia hasta 24, es un escalón; si cambia más, es una pared.
- `inicio` = dónde apareces. `yaw` = hacia dónde miras (0 = hacia `y` creciente; 3,14 = al revés).
- `luz`: 0 oscuro … 255 claro. `tex`: nombres de `motor/tex/*.jpg` (se copian a `assets/tex/` de tu juego con `sincroniza.mjs`) (losas, ladrillo, piedra, hormigon, metal, cesped, asfalto…).
- `npcs` = personajes con los que hablas. `cosas` = objetos que se recogen del suelo.

**Pruébalo tú:** haz la sala más grande (`1600`), cambia las texturas, mueve el robot. Para ver tus números sobre el mapa usa `motor/editor.html` (editor visual).

---

## 3. Las reglas: eventos y acciones

Siempre es: **`cuándo(…, () => { qué })`**

### Cuándo (eventos)

| Evento | Se dispara |
|---|---|
| `alEmpezar(fn)` | al cargar el mapa |
| `alHablar("robot", fn)` | pulsas **E** (o USAR) junto al personaje |
| `alRecoger("moneda", fn)` | tocas un objeto del suelo |
| `alEntrar("zona", fn)` / `alSalir("zona", fn)` | entras/sales de una **zona** del mapa |
| `alMatar(fn)` | abates a un enemigo |
| `cada(5, fn)` | cada 5 segundos |

Una **zona** es un círculo invisible que defines en el mapa:
`"zonas": [{ "id": "puerta", "x": 400, "y": 700, "radio": 90 }]`

### Qué (acciones)

| Acción | Para qué |
|---|---|
| `await decir("Hola")` | caja de diálogo. `decir("Hola", "Robot")` pone el nombre |
| `const r = await elegir("¿Sí?", ["Sí","No"])` | menú; `r` vale 0 o 1 |
| `aviso("texto")` | mensaje corto |
| `dar("llave")`, `dar("moneda", 5)` | te da objetos |
| `quitar("moneda", 2)` | te los quita (devuelve `false` si no tienes) |
| `tiene("llave")`, `cuenta("moneda")` | preguntar el inventario |
| `v.mision = 1` | **variable que se guarda sola** (entre mapas y al cerrar) |
| `abrir("puerta1")`, `cerrar("puerta1")` | puertas |
| `ir("otro_mapa", x, y)` | te lleva a otro mapa |
| `poner(x, y)` | te teletransporta |
| `aparecer("id", x, y, "#color")` / `quitarCosa("id")` | crea/borra un objeto |
| `curar(50)`, `darArma("cohete", 10)` | combate |
| `await esperar(2)` | espera 2 segundos |
| `azar(6)` | número al azar de 0 a 5 |
| `sonido("recoger")` | un sonido |
| `jugador.x`, `jugador.y`, `jugador.hp` | leer datos del jugador |

Hay más (tienda, combate por turnos…): mira `SCRIPTS.md`.

---

## 4. Ejercicios (en este orden)

**Ejercicio 1 — El robot recuerda.** Que el robot cuente cuántas veces has hablado con él.
```js
alHablar("robot", async () => {
  v.veces = (v.veces || 0) + 1;
  await decir("Ya hemos hablado " + v.veces + " veces.", "Robot");
});
```

**Ejercicio 2 — Una pregunta.**
```js
alHablar("robot", async () => {
  const r = await elegir("¿Quieres una moneda?", ["Sí", "No"]);
  if (r === 0) dar("moneda");
  else await decir("Tú te lo pierdes.", "Robot");
});
```

**Ejercicio 3 — Llave y puerta.** En el mapa añade una puerta en la pared de arriba, un cuarto detrás y una zona delante de la puerta (dentro de `"salas"`, `"zonas"`):
```json
"salas": [
  { "id": "sala", "poligono": [[0,0],[800,0],[800,800],[0,800]], "suelo": 0, "techo": 240, "luz": 230, "tex": { "suelo": "losas", "pared": "ladrillo", "techo": "piedra" } },
  { "id": "puerta1", "poligono": [[350,800],[450,800],[450,820],[350,820]], "suelo": 0, "techo": 200, "puerta": { "manual": true }, "tex": { "pared": "piedra" } },
  { "id": "cuarto", "poligono": [[0,820],[800,820],[800,1200],[0,1200]], "suelo": 0, "techo": 240, "luz": 200, "tex": { "suelo": "losas", "pared": "ladrillo", "techo": "piedra" } }
],
"zonas": [{ "id": "puerta", "x": 400, "y": 720, "radio": 90 }]
```
```js
alEntrar("puerta", () => {
  if (tiene("llave")) abrir("puerta1");
  else aviso("Está cerrada. Falta una llave.");
});
```
(Una puerta es una sala finita entre dos salas. Con `"manual": true` solo se abre desde el script. La llave puede ser otra `cosa` con `"id": "llave"`.)

**Ejercicio 4 — Premio por 3 monedas.**
```js
alRecoger("moneda", () => {
  dar("moneda");
  if (cuenta("moneda") >= 3) decir("¡Las tres! Has ganado.");
});
```
(Añade tres `cosas` con `"id": "moneda"` en distintos sitios.)

**Ejercicio 5 — Enemigos.** En el mapa: `"mundo": { "fisica": "q3", "combate": true }` y
`"objetos": [{ "tipo": "bot", "x": 600, "y": 600 }, { "tipo": "arma", "arma": "cohete", "x": 300, "y": 300 }]`. Ya puedes disparar (clic / botón FUEGO).

**Ejercicio 6 — Reto.** Haz que `cada(10, …)` aparezca una moneda nueva en un sitio al azar:
`aparecer("moneda", azar(700) + 50, azar(700) + 50, "#ffd23a")`.

---

## 5. Otros tipos de juego (solo cambia `"mundo"`)

| Quieres… | En el mapa |
|---|---|
| Shooter rápido (estilo Quake / UT) | `"fisica": "q3", "combate": true` |
| Plataformas (salto doble y triple) | `"fisica": "plataformas"` (ver `juegos/plataformas/assets/mapas/plataformas.json`) |
| Isométrico (RPG, estrategia) | `"camara": "isometrica"` (ver `juegos/isla/assets/mapas/fase_iso.json`) |
| Coches de carreras | `"fisica": "coche", "camara": "coche"` + bloque `"carrera"` (ver `juegos/carreras/assets/mapas/circuito.json` y `FORMATO.md`) |
| Combate por turnos (tipo Final Fantasy) | `await batalla("id")` desde el script (ver `SCRIPTS.md`) |

Cámaras: `"primera"`, `"tercera"`, `"cenital"`, `"isometrica"`. Para probar otra sin tocar el mapa: `?camara=tercera` al final de la dirección.

---

## 6. Cuando algo no funciona

- **Sale un ⚠ arriba** con el error: léelo, casi siempre dice la línea y el nombre mal escrito. El juego sigue funcionando.
- **No pasa nada al pulsar E:** estás lejos del personaje o el `id` del script no coincide con el del mapa (`"robot"` ≠ `"Robot"`). Las mayúsculas importan.
- **Me caigo al vacío / no puedo pasar:** mira que las salas se toquen por un lado entero y que `suelo` no cambie más de 24.
- **Los cambios no se ven:** recarga con F5. Para empezar el inventario y las variables de cero: añade `&borrar=1` a la dirección.
- **Pantalla en negro:** el nombre del mapa de `?mapa=` debe ser el del fichero sin `.json`.

---

## 7. Mapa de ficheros

| Fichero | Para qué |
|---|---|
| `juegos/<juego>/?mapa=NOMBRE` | abre un mapa de ese juego |
| `index.html` | menú con todas las demos |
| `juegos/carreras/` | carrera sola o en red |
| `motor/editor.html` | editor visual de mapas |
| `motor/personaje.html` | creador de personajes |
| `juegos/` | un proyecto por juego (`index.html`, `juego.json`, `assets/`) |
| `SCRIPTS.md` | referencia completa de scripts |
| `FORMATO.md` | referencia completa del formato de mapa |
| `creditos.html` | recursos de terceros con su licencia |

**Regla de oro de los recursos:** si usas una textura, sonido o modelo que no es tuyo, anota autor, licencia y dirección en `creditos.json`, y que sea de licencia libre (CC0). Si dudas, no lo uses.

¡A programar!
