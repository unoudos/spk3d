# APK de Carreras y Captura la bandera

Antes: compila spk (`rapido.cmd` en spork-basic) y conecta el móvil por USB con la depuración activada.

```
cd C:\00\spork\spk3d\apk\carreras
spk run carreras.sb

cd ..\ctf
spk run ctf.sb
```

## Jugar en red con un móvil de servidor (sin PC)

1. Todos en la misma wifi (o conectados al punto de acceso del móvil).
2. En el móvil con la app: "Jugar en red" y "Crear partida". Ahí aparece la dirección, `http://IP:8080`.
3. Los demás abren esa dirección en el navegador (no instalan nada), o la escriben en "Servidor" en su app.
4. Mismo código de sala. En la bandera hay además "Solo mirar".

La app del móvil servidor tiene que seguir abierta y en pantalla. Mientras lo está, cualquiera en esa wifi puede conectarse.
No abras las dos apps a la vez: usan el mismo puerto (8080).

## Jugar en red con el PC de servidor

1. `cd C:\00\spork\spk3d` y `bun servidor.ts` (muestra la IP).
2. La primera vez, permite el puerto 8080 en el cortafuegos (`firewall.txt`, como administrador).
3. Carreras: `http://IP-DEL-PC:8080/juegos/carreras/` · Bandera: `http://IP-DEL-PC:8080/juegos/ctf/`
   En las apps: servidor `IP-DEL-PC:8080`.

## Cómo funciona la bandera en red

Cada persona que entra ocupa el sitio de un bot (se reparten entre rojo y azul) y al irse vuelve el bot: se puede entrar a media partida.
Hay 6 sitios. El primero en entrar lleva la partida; si se va o cambia de aplicación, pasa a otro.
En el navegador por `http://` no funciona el giroscopio (los navegadores solo lo dan con `https`): palancas táctiles, teclado y ratón.
