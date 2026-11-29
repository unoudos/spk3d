// Pantalla del combate por turnos (HTML). luchar(def, grupo, inv, son) → Promise<{ estado, xp }>
import { Batalla, HABILIDADES, OBJETOS } from "./batalla.js";

const CSS = `#bt{position:fixed;inset:0;z-index:25;background:linear-gradient(#14213d,#1d3557 55%,#101826);color:#fff;font:600 16px system-ui,sans-serif;user-select:none}
#bt .en{position:absolute;left:0;right:0;top:14%;display:flex;gap:34px;justify-content:center}
#bt .e{text-align:center;cursor:pointer;transition:opacity .6s,transform .15s}#bt .e .i{font-size:76px;line-height:1}#bt .e.muerto{opacity:0;pointer-events:none}#bt .e.sac{transform:translateX(8px)}
#bt .bar{height:7px;background:#0007;border-radius:4px;overflow:hidden;margin-top:4px}#bt .bar i{display:block;height:100%;background:#4cd964}#bt .bar.mp i{background:#4fa3ff}#bt .bar.at i{background:#ffd23a}
#bt .pt{position:absolute;right:14px;bottom:14px;width:min(330px,46vw);background:#0b1220e8;border:2px solid #4fa3ff;border-radius:10px;padding:8px 12px}
#bt .pt div.h{margin:6px 0}#bt .pt .l{display:flex;justify-content:space-between;font-size:14px}
#bt .mn{position:absolute;left:14px;bottom:14px;width:min(300px,46vw);background:#0b1220e8;border:2px solid #4fa3ff;border-radius:10px;padding:8px}
#bt .mn button{display:block;width:100%;margin:4px 0;text-align:left;font:600 16px system-ui;background:#1e2d4a;color:#fff;border:0;border-radius:6px;padding:8px 10px;cursor:pointer}#bt .mn button:hover{background:#2f4a7a}#bt .mn button:disabled{opacity:.4}#bt .mn small{opacity:.7}
#bt .lg{position:absolute;left:50%;top:3%;transform:translateX(-50%);text-align:center;font-size:17px;min-height:70px;text-shadow:0 2px 4px #000;width:90%}
#bt .num{position:absolute;font:800 30px system-ui;text-shadow:0 2px 4px #000;pointer-events:none;animation:sube 1s forwards}@keyframes sube{to{transform:translateY(-50px);opacity:0}}
#bt .fin{position:absolute;inset:0;background:#000a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-size:30px}#bt .fin button{font:700 18px system-ui;padding:10px 28px;border-radius:10px;border:0;background:#4fa3ff;color:#001;cursor:pointer}`;
let estiloPuesto = false;

export function luchar(def, grupo, inv, son) {
  if (!estiloPuesto) { const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); estiloPuesto = true; }
  document.exitPointerLock && document.exitPointerLock();
  return new Promise((resolve) => {
    const raiz = document.createElement("div"); raiz.id = "bt"; if (def.fondo) raiz.style.background = def.fondo; document.body.appendChild(raiz);
    raiz.innerHTML = `<div class="lg"></div><div class="en"></div><div class="mn"></div><div class="pt"></div>`;
    const $ = (c) => raiz.querySelector(c), lg = $(".lg"), en = $(".en"), mn = $(".mn"), pt = $(".pt"); let pedir = null, menu = "raiz", hecho = false;
    const sfx = (k) => son && son.suena(k);
    const num = (el, txt, col) => { const r = el.getBoundingClientRect(), n = document.createElement("div"); n.className = "num"; n.textContent = txt; n.style.color = col; n.style.left = r.left + r.width / 2 - 14 + "px"; n.style.top = r.top + "px"; raiz.appendChild(n); setTimeout(() => n.remove(), 1000); };
    const B = new Batalla(def, grupo, inv, Math.random, (t, d) => {
      const li = [...B.log].slice(-3); lg.innerHTML = li.map((x) => `<div>${x}</div>`).join("");
      if (!d || !d.tipo) return; const el = d.objetivo && (d.objetivo.idx !== undefined ? en.children[d.objetivo.idx] : pt.querySelectorAll("div.h")[grupo.indexOf(d.objetivo)]);
      if (d.tipo === "dano" && el) { num(el, "-" + d.n, "#ff6b6b"); el.classList.add("sac"); setTimeout(() => el.classList.remove("sac"), 150); sfx("golpe"); }
      if (d.tipo === "cura" && el) { num(el, "+" + d.n, "#6bff95"); sfx("recoger"); }
      if (d.tipo === "cae") { if (d.objetivo.idx !== undefined) en.children[d.objetivo.idx].classList.add("muerto"); sfx("muerte"); }
      if (d.tipo === "nivel") sfx("pad");
    });
    B.enemigos.forEach((e) => { const d = document.createElement("div"); d.className = "e"; d.innerHTML = `<div class="i">${e.icono || "👾"}</div><div>${e.nombre}</div><div class="bar"><i></i></div>`; d.onclick = () => { if (pedir && pedir.tipo === "enemigo" && e.vivo) { const f = pedir.cb; pedir = null; f(e.idx); } }; en.appendChild(d); });
    const ord = (o) => { pedir = null; menu = "raiz"; B.ordena(o); };
    const pideEnemigo = (cb) => { pedir = { tipo: "enemigo", cb }; const v = B.enemigos.filter((e) => e.vivo); if (v.length === 1) { pedir = null; cb(v[0].idx); } else lg.innerHTML = "<div>Elige un enemigo (clic)</div>"; };
    const boton = (txt, fn, off) => { const b = document.createElement("button"); b.innerHTML = txt; b.disabled = !!off; b.onclick = fn; mn.appendChild(b); };
    const aliados = (cb) => { mn.innerHTML = "<small>¿A quién?</small>"; grupo.forEach((h, i) => boton(`${i + 1}. ${h.nombre} <small>${h.hp}/${h.hpMax}</small>`, () => cb(i), h.hp <= 0)); boton("← Volver", () => { menu = "raiz"; });
    };
    function dibujaMenu() {
      const h = B.turno; mn.innerHTML = ""; if (!h || pedir) { if (!h) mn.innerHTML = "<small>…</small>"; return; }
      if (menu === "raiz") { mn.innerHTML = `<small>${h.nombre}</small>`; boton("1. Atacar", () => pideEnemigo((i) => ord({ tipo: "atacar", objetivo: i }))); boton("2. Magia ▸", () => { menu = "hab"; }, !h.hab.length); boton("3. Objeto ▸", () => { menu = "obj"; }, !Object.keys(inv).some((k) => OBJETOS[k])); boton("4. Huir", () => ord({ tipo: "huir" })); }
      else if (menu === "hab") { mn.innerHTML = "<small>Magia</small>"; h.hab.forEach((k, n) => { const s = HABILIDADES[k]; boton(`${n + 1}. ${s.nombre} <small>${s.mp} MP</small>`, () => { if (s.objetivo === "aliado") aliados((i) => ord({ tipo: "habilidad", hab: k, objetivo: i })); else pideEnemigo((i) => ord({ tipo: "habilidad", hab: k, objetivo: i })); }, h.mp < s.mp); }); boton("← Volver", () => { menu = "raiz"; }); }
      else if (menu === "obj") { mn.innerHTML = "<small>Objetos</small>"; Object.keys(inv).filter((k) => OBJETOS[k]).forEach((k, n) => boton(`${n + 1}. ${OBJETOS[k].nombre} <small>x${inv[k]}</small>`, () => aliados((i) => ord({ tipo: "objeto", obj: k, objetivo: i })))); boton("← Volver", () => { menu = "raiz"; }); }
    }
    let ultimo = performance.now(), clave = "";
    function bucle(ahora) {
      if (hecho) return; const dt = Math.min(0.1, (ahora - ultimo) / 1000); ultimo = ahora; B.tick(dt);
      B.enemigos.forEach((e, i) => { en.children[i].querySelector(".bar i").style.width = (100 * e.hp / e.hpMax) + "%"; });
      pt.innerHTML = grupo.map((h) => `<div class="h"><div class="l"><span>${h.nombre} Nv${h.nivel}</span><span>${h.hp}/${h.hpMax} · ${h.mp} MP</span></div><div class="bar"><i style="width:${100 * h.hp / h.hpMax}%"></i></div><div class="bar mp"><i style="width:${100 * h.mp / h.mpMax}%"></i></div><div class="bar at"><i style="width:${h.atb}%"></i></div></div>`).join("");
      const k = (B.turno ? B.turno.nombre : "-") + menu + (pedir ? "p" : "") + Object.keys(inv).length + (B.turno ? B.turno.mp + "," + B.turno.hp : ""); if (k !== clave) { clave = k; dibujaMenu(); }
      if (B.estado !== "luchando") return fin();
      requestAnimationFrame(bucle);
    }
    function fin() {
      hecho = true; removeEventListener("keydown", tecla); const msj = { victoria: "¡Victoria!", derrota: "Derrota", huida: "Has huido" }[B.estado], f = document.createElement("div"); f.className = "fin";
      f.innerHTML = `<div>${msj}</div>${B.estado === "victoria" ? `<div style="font-size:18px">${B.xpGanada} XP</div>` : ""}<button>Continuar</button>`; raiz.appendChild(f);
      const sal = () => { raiz.remove(); for (const h of grupo) if (h.hp <= 0) h.hp = 1; resolve({ estado: B.estado, xp: B.xpGanada }); };
      f.querySelector("button").onclick = sal; addEventListener("keydown", function k(e) { if (e.code === "Enter" || e.code === "Space" || e.code === "KeyE") { removeEventListener("keydown", k); sal(); } });
    }
    const tecla = (e) => { if (hecho || !/^Digit[1-9]$/.test(e.code)) return; const n = +e.code[5] - 1, bs = [...mn.querySelectorAll("button")]; if (bs[n] && !bs[n].disabled) bs[n].click(); e.stopPropagation(); };
    addEventListener("keydown", tecla, true); sfx("paso"); requestAnimationFrame(bucle);
  });
}
