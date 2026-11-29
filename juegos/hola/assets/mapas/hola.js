// Mi primer juego en Spk3d. Cada línea dice "cuando pase esto → haz esto". Ver MANUAL.md.

alEmpezar(async () => {
  await decir("¡Hola mundo!");              // sale una caja de diálogo; se cierra pulsando
});

alHablar("robot", async () => {             // al acercarte al robot y pulsar E
  await decir("Soy un robot. ¡Coge la moneda!", "Robot");
  if (tiene("moneda")) await decir("¡Qué bien, ya tienes una moneda!", "Robot");
});

alRecoger("moneda", () => {                 // al tocar la moneda del suelo
  dar("moneda");
  aviso("¡Has cogido una moneda!");
});
