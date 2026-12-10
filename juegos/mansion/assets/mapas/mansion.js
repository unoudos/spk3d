// La casa Aldana — terror de cámaras fijas hecho con Spk3d. Historia original.
// By @uno_u_dos · https://github.com/unoudos
//
// ← → giras, ↑ ↓ avanzas, E usas, V cambia entre cámara fija y al hombro.

// cada partida empieza de cero (también al volver a empezar tras ser atrapado)
for (const cosa of ["llave del despacho", "llave de casa"]) if (cuenta(cosa)) quitar(cosa, cuenta(cosa));
v.golpes = 0; v.despierto = false; v.fin = false; v.visto = {};

const unaVez = (clave) => { if (v.visto[clave]) return false; v.visto[clave] = true; return true; };

alEmpezar(async () => {
  sonidoAmbiente("viento", 0.25);
  await esperar(0.8);
  sonido("puerta");
  await decir("La puerta se cierra de golpe a tu espalda. Alguien ha echado la llave.", "");
  await decir("La señora Aldana te escribió hace una semana: «Venga pronto. Benito ya no duerme».", "");
});

alRecoger("nota1", async () => {
  animar("jugador", "PickUp_Table", 0.8);
  sonido("recoger");
  await decir("«Si lee esto, no haga ruido. Guardé la llave del despacho en la biblioteca, entre las cosas de mi marido. En el despacho está la de la calle.»", "Nota de la señora Aldana");
  aparecer("llave del despacho", -215, 640, "#d8b050", "llave", 14);
});

alRecoger("llave del despacho", async () => {
  animar("jugador", "PickUp_Table", 0.8);
  dar("llave del despacho");
  await decir("Una llavecita de latón. Detrás de los libros algo ha crujido… o ha sido el viento.", "");
});

alEntrar("zdespacho", async () => {
  if (v.visto.despacho) return;
  if (!tiene("llave del despacho")) { aviso("Cerrado. La cerradura es pequeña, de latón."); return; }
  v.visto.despacho = true; abrir("pdespacho"); aviso("La llave gira. El despacho se abre.");
});

alEntrar("zescritorio", async () => {
  if (!unaVez("escritorio")) return;
  await decir("«Benito bajó a la capilla y no ha vuelto a ser él. No se le puede hacer daño. Solo se puede correr.»", "Diario de don Aldana");
  dar("llave de casa");
  await decir("En el cajón está la llave de la puerta principal.", "");
  despierta();
});

async function despierta() {
  if (v.despierto) return; v.despierto = true;
  sonido("muerte");
  abrir("pcapilla");
  crearNpc({ id: "benito", nombre: " ", x: 300, y: 1230, yaw: 3.1416, apariencia: { modelo: "humano", arma: "ninguna", mujer: false, semilla: 5, escala: 1.12, peso: 0.3, color: "#1b1b20", pantalon: "#121216", mangas: "larga", zapatos: "botas", pelo: "desgreñado", pcolor: "#8d8d90", piel: "#aab8a4", ojos: "#dfe8d0", anim: { anda: "Walk_Formal_Loop", corre: "Walk_Formal_Loop" } } });
  perseguir("benito", { vel: 108, espera: 2.5, alTocar: atrapado });
  await decir("Al fondo del pasillo se abre la capilla. Algo viene hacia aquí. ¡Corre a la puerta!", "");
}

async function atrapado() {
  if (v.fin) return;
  v.golpes++; susto(45); sonido("golpe");
  animar("benito", "Punch_Cross"); animar("jugador", v.golpes < 3 ? "Hit_Chest" : "Death01", v.golpes < 3 ? 0.8 : 1.4);
  if (v.golpes < 3) { aviso(v.golpes === 1 ? "¡Te ha alcanzado! Corre." : "No aguantarás otra."); return; }
  v.fin = true; dejarDePerseguir(); sonido("muerte");
  await decir("Las manos frías de Benito se cierran. La linterna rueda por el suelo y se apaga.", "");
  ir("mansion");
}

alEntrar("zcamabaul", () => { if (unaVez("baul")) aviso("Un baúl con ropa vieja. Huele a cera."); });

alEntrar("salida", async () => {
  if (v.fin) return;
  if (!tiene("llave de casa")) { if (v.visto.puerta !== true) { v.visto.puerta = true; aviso("La puerta está cerrada con llave."); } return; }
  v.fin = true; dejarDePerseguir(); abrir("porton"); sonido("puerta");
  await decir("La llave entra. El aire de la noche. No miras atrás.", "");
  await decir("Desde una ventana del segundo piso, alguien con una vela te despide con la mano.", "FIN");
  const otra = await elegir("¿Volver a entrar en la casa?", ["Sí, otra vez", "Ni loco"]);
  if (otra === 0) ir("mansion");
});
