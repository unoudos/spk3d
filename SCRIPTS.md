# Programar un juego en Spk3d

Un mapa puede llevar scripts: `"scripts": ["isla.js"]` en el JSON (el fichero va en `assets/mapas/` de tu juego). Hoy son JavaScript sencillo; la idea es que más adelante sean Spork con las mismas funciones. Si un script falla, el juego muestra el error arriba (⚠) y sigue.

## Lo que pasa → qué hacer
Primero dices **cuándo** (un evento) y dentro **qué** pasa:

```js
alHablar("marta", async () => {          // al pulsar E junto al personaje "marta"
  await decir("¡Hola!");
  const r = await elegir("¿Me ayudas?", ["Claro", "No"]);
  if (r == 0) dar("moneda", 5);
});
alEntrar("puertaCuarto", () => { if (tiene("llave")) abrir("puerta1"); });
```
Las funciones que esperan (`decir`, `elegir`, `esperar`) se usan con `await`, y la función de dentro lleva `async`.

## Eventos
| Función | Cuándo |
|---|---|
| `alEmpezar(fn)` | al cargar el mapa |
| `alEntrar("zona", fn)` / `alSalir("zona", fn)` | el jugador entra/sale de una zona del mapa |
| `alHablar("npc", fn)` | pulsa E (o USAR) junto a un personaje |
| `alRecoger("cosa", fn)` | toca un objeto del suelo. Sin `alRecoger` se guarda solo en el inventario; con él, llama tú a `dar("cosa")` |
| `alMatar(fn)` | el jugador abate a un bot |
| `cada(segundos, fn)` | repetido en el tiempo |

## Acciones
| Función | Qué hace |
|---|---|
| `decir("texto")`, `decir("texto", "Quién")` | cuadro de diálogo (no quita el ratón ni para al jugador; se cierra solo, o antes con E; el script sigue al cerrarse) |
| `elegir("pregunta", ["a","b"])` | devuelve 0, 1… según lo elegido |
| `aviso("texto")` | mensaje corto en pantalla |
| `dar("objeto", n)`, `quitar("objeto", n)`, `tiene("objeto", n)`, `cuenta("objeto")` | inventario |
| `v.nombre = valor` | variables que se guardan solas (misiones, contadores…) |
| `abrir("sala")`, `cerrar("sala")` | puertas (salas con `"puerta": {"manual": true}` solo las abren los scripts) |
| `ir("mapa", x, y)` | cambia de mapa con efecto; `poner(x, y)` teletransporta |
| `aparecer("id", x, y, "#color", "forma", alto)`, `quitarCosa("id")` | objetos que se recogen; `forma`: gema, estrella, moneda, corazon, llave, globo… y `alto` los sube del suelo (hay que volar para los altos) |
| `suelo(x, y)` | altura del terreno en ese punto (`null` si no hay suelo) |
| `npc("id")` | datos de un personaje (`x`, `y`, `nombre`) |
| `jugador.x`, `.y`, `.z`, `.hp`, `.armadura` | lee al jugador |
| `curar(n)`, `darArma("cohete", municion)` | combate |
| `esperar(seg)`, `azar(n)`, `sonido("recoger")` | utilidades |
| `sonido3d("id" o "ding", x, y, z)` | un sonido en un punto del mapa (una fuente de `"sonidos"` o un sintetizador: motor, viento, whoosh, boing, ding, pop, click) |
| `sonidoAmbiente("viento", 0.3)` · `sonidoAmbiente(null)` | cambia o quita el sonido de fondo con un fundido |
| `await batalla("id")` | combate por turnos; devuelve `"victoria"`, `"derrota"` o `"huida"` |
| `grupo` | lista de personajes del grupo (`grupo.push({...})` para añadir uno) |
| `descansar()` | recupera vida y MP de todo el grupo |

## Cada fotograma, mover y física
| Función | Qué hace |
|---|---|
| `alFotograma((dt) => …)` | en cada fotograma; `dt` en segundos. No corre mientras hay un diálogo |
| `mover("id", x, y, alto)` | mueve un objeto; deja de recogerse al tocarlo |
| `cajaFisica("id", x, y, lado, "#color", alto)` · `bolaFisica("id", x, y, radio, "#color", alto)` | caja o bola que cae, rueda y choca; el jugador la empuja |
| `empujar("id", vx, vy, vz)` | le da velocidad (unidades por segundo) |
| `cosaX("id")`, `cosaY("id")`, `cosaAlto("id")` · `jugadorX()`, `jugadorY()`, `jugadorZ()` | posiciones |

La física usa cannon-es y choca con los suelos (escalones, rampas y ascensores), los techos, el terreno, las paredes (con sus ventanas y puertas) y los muebles. Lo que se cae del mapa vuelve a su sitio. Límite: con objetos muy rápidos puede haber un pequeño hundimiento al chocar. Con `"combate": true` en el mapa, las balas y las explosiones los mueven.


```json
"npcs":  [{ "id": "marta", "nombre": "Marta", "x": 2000, "y": 1800, "color": "#d9467a", "dijo": "texto si no hay script" }],
"cosas": [{ "id": "llave", "x": 2048, "y": 680, "color": "#ffd23a" }],
"zonas": [{ "id": "puertaCuarto", "x": 2050, "y": 2110, "radio": 90 }]
```
El inventario y las variables viajan entre mapas y se guardan en el navegador. Para empezar de cero: `juegos/isla/?borrar=1`.

## Combate por turnos
En el mapa se definen las batallas y en el script se lanzan con `await batalla("slimes")`:
```json
"batallas": { "slimes": { "fondo": "linear-gradient(#27406b,#0f1d16)",
  "enemigos": [ { "nombre": "Slime", "icono": "🟢", "hp": 26, "atq": 6, "def": 1, "vel": 7, "xp": 12 } ] } }
```
```js
alEntrar("claro", async () => {
  const r = await batalla("slimes");
  if (r == "victoria") dar("pocion", 2);
});
```
Cada personaje tiene una barra de tiempo; cuando se llena elige: atacar, magia (fuego, rayo, golpe, curar), objeto (poción, éter) o huir. Mientras eliges, el tiempo se detiene. La experiencia sube de nivel. Un personaje del grupo es `{ nombre, nivel, xp, hp, hpMax, mp, mpMax, atq, magia, def, vel, hab: ["fuego","curar"] }`.

## Modos de juego
En `"mundo"` del mapa: `"fisica": "q3"` (rápida, estilo Quake), `"clasica"` o `"plataformas"` (salto doble, triple salto, pisotón con C, `"vacio": "cae"` para huecos). La cámara: `"camara": "primera" | "tercera" | "cenital" | "isometrica"`.

Ejemplos completos: `juegos/isla/assets/mapas/isla.js` (Marta, la llave, la puerta, el cofre y los slimes) y `juegos/plataformas/assets/mapas/plataformas.js`.

## Tienda
```js
alHablar("tendero", async () => {
  await tienda("Tendero", [
    { id: "hacha", nombre: "Hacha", precio: 3 },          // se guarda en el inventario
    { id: "p", nombre: "Pócima", precio: 2, cura: 50 },   // cura vida al comprar
    { id: "e", nombre: "Escopeta", precio: 5, arma: "escopeta", municion: 20 },
  ]);                                                     // las monedas son el objeto "moneda"
});
```
