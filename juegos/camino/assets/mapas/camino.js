// El camino: paseo tranquilo. Cada parada te da un mensaje positivo de una forma distinta
// (cartel, viento, botella, un viajero, el cielo, huellas, grafiti). No se puede perder.
const mensajes = ["cartel", "viento", "botella", "viajero", "cielo", "huellas", "grafiti", "mago", "fantasma", "lia", "fontanero", "kai"];
const marca = (id) => { v["h_" + id] = 1; };
const hallados = () => mensajes.filter((m) => v["h_" + m]).length;
for (const m of mensajes) v["h_" + m] = 0;

alEmpezar(() => aviso("Camina hacia delante. El camino te habla."));

alEntrar("cartel", async () => {
  marca("cartel"); sonido("recoger");
  await decir("Un cartel de madera, algo torcido, dice:\n«Hoy es un buen día para empezar.»", "");
});

alEntrar("viento", async () => {
  marca("viento");
  await decir("El viento trae una voz, muy bajita:\n«Lo estás haciendo mejor de lo que crees.»", "");
});

alRecoger("botella", async () => {
  marca("botella"); sonido("recoger");
  await decir("Una botella con una nota dentro:\n«Los errores no cuentan. Cuentan las ganas de volver a probar.»", "");
});

alHablar("viajero", async () => {
  marca("viajero");
  await decir("¡Hola! Llevo años caminando este camino.", "Viajero");
  const r = await elegir("¿Te gusta lo que llevas aprendido?", ["Todavía poco", "Bastante", "Quiero más"]);
  if (r == 0) await decir("Poco es mucho si ayer no sabías nada. Sigue.", "Viajero");
  else if (r == 1) await decir("¡Se nota! Y lo mejor es que aún no has visto lo que viene.", "Viajero");
  else await decir("Esa curiosidad es tu mejor herramienta. Cuídala.", "Viajero");
});

alEntrar("cielo", async () => {
  marca("cielo");
  aviso("☁ Hay letras de nubes en el cielo");
  await esperar(1.2);
  await decir("Las nubes forman letras:\n«ERES CAPAZ DE MÁS DE LO QUE PIENSAS»", "");
});

alEntrar("huellas", async () => {
  marca("huellas");
  for (const t of ["Hay huellas en el suelo, en la misma dirección que tú…", "…alguien pasó por aquí antes y también dudó.", "No estás solo. Todos empezamos sin saber."]) { aviso(t); await esperar(2); }
});

alEntrar("grafiti", async () => {
  marca("grafiti"); sonido("recoger");
  await decir("En un muro de piedra, con pintura amarilla:\n«Un paso pequeño sigue siendo un paso.»", "");
});

alEntrar("cumbre", async () => {
  const n = hallados();
  await decir("Llegas a lo alto. Hay mucho cielo y todo se ve pequeño desde aquí.", "");
  await decir(n + " de " + mensajes.length + " mensajes encontrados." + (n < mensajes.length ? " Siempre puedes volver a buscar el resto." : " ¡Los encontraste todos!"), "");
  await decir("Y el último mensaje es tuyo:\n«Lo has hecho tú.»", "");
});

alHablar("mago", async () => {
  marca("mago");
  await decir("Los hechizos salen mal las primeras cien veces. Yo ya voy por la ciento una.", "Mago");
  await decir("Equivocarse es parte del truco. Tú también lo estás consiguiendo.", "Mago");
});

alHablar("fantasma", async () => {
  marca("fantasma");
  await decir("Buuu... ¿Te he asustado? No pasa nada, yo también me asusto de mí.", "Fantasma");
  await decir("Lo que cuenta es que sigues andando. Eso da más miedo que yo.", "Fantasma");
});

alHablar("lia", async () => {
  marca("lia");
  await decir("¡Hola! Me gusta cómo caminas: sin prisa y sin parar.", "Lía");
  await decir("Y si te cansas, también vale sentarse a mirar el paisaje.", "Lía");
});

alHablar("fontanero", async () => {
  marca("fontanero");
  await decir("¡Mamma mia, qué buen salto el tuyo! Prueba la tecla de saltar, que se te da bien.", "Mario-no");
  await decir("Cada vez que te caes, te levantas. Eso es lo que cuenta.", "Mario-no");
});

alHablar("kai", async () => {
  marca("kai");
  await decir("¡Eh! Hoy te toca descansar un poco y sentirte orgulloso de lo que has hecho.", "Kai");
});

// Puesto del camino: gasta las monedas que vas encontrando.
alHablar("tendero", async () => {
  await decir("¡Bienvenido a mi puesto! Aquí no hay precios malos, solo regalos con nombre.", "Tendero");
  await tienda("Tendero", [{ id: "hacha", nombre: "Hacha de leñador", precio: 3 }, { id: "farol", nombre: "Farol", precio: 2 }, { id: "ramo", nombre: "Ramo de flores", precio: 1 }]);
  await decir("Vuelve cuando quieras. Y guarda alguna moneda para el camino.", "Tendero");
});
