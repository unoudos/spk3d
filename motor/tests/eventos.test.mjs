import { genera, ponBloque, quitaBloque, regla } from "../tools/eventos.mjs"; import assert from "node:assert";
const L = [{ cuando: { t: "hablar", id: "marta" }, hacer: [{ a: "decir", texto: 'Hola "amigo"', quien: "Marta" }, { a: "dar", obj: "llave", n: 1 }] },
  { cuando: { t: "entrar", id: "puerta" }, si: { tiene: "llave" }, hacer: [{ a: "abrir", sala: "s2" }, { a: "sonido", nombre: "puerta" }], sino: [{ a: "aviso", texto: "Cerrada" }] }, { cuando: { t: "empezar" }, hacer: [{ a: "ir", mapa: "x", x: "", y: "" }] }];
const g = genera(L); console.log(g);
new Function("alHablar", "alEntrar", "alEmpezar", "decir", "dar", "tiene", "abrir", "sonido", "aviso", "ir", g)(() => {}, () => {}, () => {}, 0, 0, 0, 0, 0, 0, 0);   // ¿es JS válido?
const s0 = "// mío\nalRecoger('a', () => {});\n", s1 = ponBloque(s0, L), s2 = ponBloque(s1, L.slice(0, 1));
assert(s1.startsWith(s0.trim())); assert(s1.includes("alEntrar(\"puerta\"")); assert(!s2.includes("alEntrar")); assert(s2.includes("alHablar")); assert.equal(ponBloque(s2, []).trim(), s0.trim()); assert.equal(quitaBloque(s1).trim(), s0.trim());
assert.equal(ponBloque("", []), ""); assert(regla({ cuando: { t: "xx" } }).includes("no válido")); console.log("TODO OK");
