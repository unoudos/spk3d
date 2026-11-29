// Mini aventura de la isla, escrita solo con la API de scripts (ver SCRIPTS.md).
// Marta te pide la llave de la casa; la llave está al principio del muelle. Con ella se abre el cuarto y dentro hay un premio.

alHablar("marta", async () => {
  if (v.premio) {
    await decir("¡Gracias otra vez! Cuidado con los bots de la isla.");
  } else if (tiene("llave")) {
    await decir("¡Esa es la llave! Abre la puerta del fondo de la casa.");
  } else if (v.encargo) {
    await decir("La llave sigue en el muelle, al sur de la isla.");
  } else {
    await decir("¡Hola! He perdido la llave del cuarto de mi casa.");
    const r = await elegir("¿Me ayudas a buscarla?", ["Claro", "Ahora no"]);
    if (r === 0) {
      v.encargo = true;
      await decir("Gracias. Creo que se me cayó al principio del muelle, al sur.");
    } else {
      await decir("Vuelve si cambias de idea.");
    }
  }
});

alEntrar("puertaCuarto", () => {
  if (tiene("llave")) {
    abrir("puerta1");
  } else {
    aviso("La puerta está cerrada con llave");
  }
});

alRecoger("llave", () => {
  dar("llave");
  aviso("Has encontrado la llave. Vuelve con Marta.");
});

alRecoger("cofre", async () => {
  if (v.premio) return;
  v.premio = true;
  darArma("cohete", 10);
  curar(50);
  await decir("¡Dentro del cofre había un lanzacohetes!", "");
});

alMatar(() => {
  v.bajas = (v.bajas || 0) + 1;
  if (v.bajas == 1) aviso("Primera baja. ¡Sigue así!");
});

// Combate por turnos (estilo JRPG): al pisar el claro de los slimes empieza una batalla.
alEntrar("slimes", async () => {
  if (v.slimesVencidos) return;
  await decir("¡Unos slimes te cierran el paso!", "");
  const r = await batalla("slimes");
  if (r == "victoria") {
    v.slimesVencidos = true;
    dar("pocion", 2);
    await decir("Los slimes dejaron dos pociones.", "");
  } else if (r == "derrota") {
    descansar();
    poner(2048, 1500);
  }
});

// ─ Los 40 globos de la isla (vienen de la primera isla, la de fly): se revientan al tocarlos, algunos hay que alcanzarlos volando (E).
// Los que ya reventaste se guardan en v.globos y no vuelven a salir.
const TOTAL_GLOBOS = 40;
v.globos = v.globos || [];
const azarFijo = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };   // siempre el mismo reparto

alEmpezar(() => {
  let puestos = 0;
  for (let i = 0; i < 5000 && puestos < TOTAL_GLOBOS; i++) {
    const x = 2048 + (azarFijo(i, 21) - 0.5) * 3400, y = 2048 + (azarFijo(i, 33) - 0.5) * 3400, s = suelo(x, y);
    if (s == null || s < 12) continue;                                   // solo en tierra, no en el mar
    const id = "globo" + puestos++;
    if (v.globos.includes(id)) continue;
    aparecer(id, x, y, "hsl(" + Math.floor(azarFijo(i, 5) * 360) + ",80%,55%)", "globo", 40 + azarFijo(i, 77) * 110);
  }
});

for (let n = 0; n < TOTAL_GLOBOS; n++) {
  alRecoger("globo" + n, () => {
    const id = "globo" + n;
    if (!v.globos.includes(id)) v.globos.push(id);
    sonido("recoger");
    aviso(v.globos.length >= TOTAL_GLOBOS ? "¡Isla limpia! Los 40 globos" : "Globos: " + v.globos.length + "/" + TOTAL_GLOBOS);
  });
}
