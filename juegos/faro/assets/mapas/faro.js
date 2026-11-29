// El faro: coge la llave de la playa, entra, encuentra el aceite y enciende la lámpara de la torre.
alEmpezar(async () => {
  if (!v.visto) { v.visto = 1; await decir("La tormenta ha apagado el faro. Alguien tiene que encenderlo.", "Narrador"); }
});

alHablar("marinero", async () => {
  if (v.fin) { await decir("¡El faro brilla otra vez! Gracias, grumete.", "Marinero"); return; }
  if (!tiene("llave")) {
    await decir("La llave del faro se me cayó entre las rocas, al fondo de la playa.", "Marinero");
  } else if (!tiene("aceite")) {
    await decir("Dentro hay aceite para la lámpara, en el suelo del vestíbulo.", "Marinero");
  } else {
    await decir("Sube a la torre y enciende la lámpara.", "Marinero");
  }
});

alRecoger("llave", () => { dar("llave"); aviso("Has encontrado la llave del faro."); sonido("recoger"); });
alRecoger("aceite", () => { dar("aceite"); aviso("Aceite para la lámpara."); sonido("recoger"); });

alEntrar("p1", () => { if (tiene("llave")) { abrir("puerta1"); } else aviso("Cerrada con llave."); });
alEntrar("p2", () => { abrir("puerta2"); });

alEntrar("lampara", async () => {
  if (v.fin) return;
  if (!tiene("aceite")) { aviso("La lámpara no tiene aceite."); return; }
  quitar("aceite");
  v.fin = 1;
  sonido3d("ding", 450, 1350, 120);
  sonidoAmbiente("viento", 0.08);
  await decir("La lámpara se enciende y el mar vuelve a verse. ¡Lo has conseguido!", "Narrador");
});
