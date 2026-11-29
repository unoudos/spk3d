// Nivel de plataformas: recoge monedas y llega a la estrella. Salto doble, triple salto (3 saltos seguidos al caer) y pisotón (tecla C).
v.monedas = 0;

alEmpezar(() => aviso("Llega a la estrella · C = pisotón"));

alRecoger("moneda", () => {
  v.monedas++;
  sonido("recoger");
  aviso("Monedas: " + v.monedas + " / 6");
});

alRecoger("estrella", async () => {
  await decir("¡Nivel completo! Monedas: " + v.monedas + " de 6.", "");
  v.monedas = 0;
  poner(150, 150);
});
