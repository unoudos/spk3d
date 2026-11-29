// ¡Bienvenido! Este es TU juego. Sigue el tutorial (botón 🎓) y ve añadiendo líneas aquí.
// Todo lo que empieza por // es un comentario: el juego lo ignora, es solo para ti.

alEmpezar(async () => {
  await decir("¡Hola! Pulsa E cerca del robot para hablar con él.");
});

alHablar("robot", async () => {
  await decir("Soy un robot. Cámbiame las palabras.", "Robot");
});
