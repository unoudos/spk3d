// ═══ PLATAFORMAS — plantilla ═══
// Salta de plataforma en plataforma, coge las 6 monedas y llega a la estrella. Si te caes al vacío, vuelves al principio.
// Teclas: ESPACIO = saltar (en el aire, otra vez = salto doble; al caer, hasta 3 saltos seguidos) · C = pisotón.
//
// Este archivo es el «script» del mapa (lo que empieza por // es un comentario, el juego lo ignora).
// · Contar monedas lo hacemos a mano aquí abajo.
// · Lo de la estrella (el final del nivel) está hecho con ⚡ Eventos: ábrelos en el panel de la derecha del editor.
//
// PRUEBA ESTO (retos fáciles):
//   · Cambia el mensaje de bienvenida.  · Cambia el 6 por otro número si añades o quitas monedas.
//   · Pon más plataformas en el mapa (herramienta rectángulo) cada vez más altas, y más monedas.
//   · Abre ⚙ Mapa → Física y prueba «q3» para ver cómo cambia el movimiento.

v.monedas = 0;                                           // v.monedas es una caja donde guardamos cuántas llevas

alEmpezar(() => aviso("Llega a la estrella · C = pisotón"));

alRecoger("moneda", () => {                              // se ejecuta cada vez que tocas una moneda
  v.monedas = v.monedas + 1;                             // sumamos 1
  sonido("recoger");
  aviso("Monedas: " + v.monedas + " / 6");
});

// ▼▼ EVENTOS DEL EDITOR (se escriben solos: cámbialos en el panel ⚡ Eventos) ▼▼
alRecoger("estrella", async () => {
  sonido("recoger");
  await decir("¡Nivel completo! ¡Lo has conseguido!");
  poner(150, 150);
});

// ▲▲ FIN DE LOS EVENTOS DEL EDITOR ▲▲
