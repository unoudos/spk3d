// ═══ LA CASA DE MARTA — plantilla de aventura ═══
// Marta ha perdido la llave de su cuarto. Búscala en el patio, vuelve con ella y abre la puerta: dentro hay un tesoro.
//
// Este archivo es el «script» del mapa. Cada bloque dice «cuando pase ESTO → haz AQUELLO».
// Lo que empieza por // es un comentario (el juego lo ignora, es para ti).
//
// ① Abajo, entre las marcas ▼▼ y ▲▲, está el código de los ⚡ EVENTOS del panel de la derecha:
//    llave, puerta y cofre. No lo edites aquí: cámbialo en el panel y se reescribe solo.
// ② Lo de Marta lo hemos escrito a mano, porque usa una pregunta y recuerda cosas (v.encargo).
//
// PRUEBA ESTO (retos fáciles):
//   · Cambia lo que dice Marta.  · Pon otra cosa en el mapa (🧰 Catálogo) y haz un evento al cogerla.
//   · Añade monedas y cuenta cuántas llevas (mira el Tutorial 🎓, lección 3).

alHablar("marta", async () => {
  if (tiene("llave")) {
    await decir("¡Esa es la llave! Abre la puerta del fondo y coge el tesoro.", "Marta");
  } else if (v.encargo) {
    await decir("La llave sigue en el patio, hacia la derecha.", "Marta");
  } else {
    await decir("¡Hola! He perdido la llave de mi cuarto.", "Marta");
    const r = await elegir("¿Me ayudas a buscarla?", ["Claro", "Ahora no"]);       // r vale 0 si pulsas la primera opción, 1 la segunda
    if (r === 0) {
      v.encargo = true;                                                             // v.algo se guarda con la partida: así Marta se acuerda
      await decir("¡Gracias! Creo que se me cayó en el patio, a la derecha.", "Marta");
    } else {
      await decir("Vuelve si cambias de idea.", "Marta");
    }
  }
});

// ▼▼ EVENTOS DEL EDITOR (se escriben solos: cámbialos en el panel ⚡ Eventos) ▼▼
alRecoger("llave", async () => {
  dar("llave", 1);
  quitarCosa("llave");
  sonido("recoger");
  aviso("Has encontrado la llave. ¡Vuelve con Marta!");
});

alEntrar("puertaCuarto", async () => {
  if (tiene("llave")) {
    abrir("puerta1");
    sonido("puerta");
  } else {
    aviso("La puerta está cerrada con llave");
  }
});

alRecoger("cofre", async () => {
  sonido("recoger");
  await decir("¡Has encontrado el tesoro! ¡Has ganado!", "Narrador");
});

// ▲▲ FIN DE LOS EVENTOS DEL EDITOR ▲▲
