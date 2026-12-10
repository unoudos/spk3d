// Generado por spk (#@spk3d). Script de Spk3d: no lo edites a mano.
const SB_WEB = typeof document !== 'undefined';
const SB_FS = (!SB_WEB && typeof require !== 'undefined') ? require('fs') : null;
const SB_MIN = -(2n ** 63n), SB_MAX = 2n ** 63n - 1n;
class SbError extends Error { constructor(msg, noLine) { super(msg); this.noLine = !!noLine; } }
class SbExit { constructor(code) { this.code = code; } }
let sb_line = 0;
const sb_lineNames = new Map();
const sb_at = l => sb_lineNames.get(l) ?? ('línea ' + l);
let sb_buf = [], sb_buflen = 0;
function sb_flush() { if (SB_FS && sb_buf.length) { const t = sb_buf.join(''); sb_buf = []; sb_buflen = 0; let b = Buffer.from(t, 'utf8'), o = 0; while (o < b.length) { try { o += SB_FS.writeSync(1, b, o); } catch (e) { if (e.code !== 'EAGAIN') throw e; } } } }
function sb_errln(t) { if (SB_WEB) { const e = document.getElementById('spork-console'); if (e) e.append(document.createTextNode(t + '\n')); console.error(t); } else { sb_flush(); try { SB_FS.writeSync(2, t + '\n'); } catch (e) {} } }
function sb_fmt(f) {
  if (Number.isNaN(f)) return 'NaN';
  if (!Number.isFinite(f)) return f > 0 ? 'inf' : '-inf';
  const r = Number(f.toPrecision(15));
  if (Number.isInteger(r) && Math.abs(r) < 1e15) return (Object.is(r, -0) ? '-0' : String(r)) + '.0';
  let s = String(r);
  if (/e/i.test(s)) s = r.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 });
  return s;
}
function sb_show(v, top) {
  switch (typeof v) {
    case 'bigint': return v.toString();
    case 'number': return sb_fmt(v);
    case 'boolean': return String(v);
    case 'string': return top ? v : '"' + v + '"';
    case 'function': return '<fn>';
    case 'undefined': return '';
  }
  if (v === null) return '';
  if (Array.isArray(v)) return '[' + v.map(x => sb_show(x)).join(', ') + ']';
  if (v instanceof Map) return '{' + [...v].map(([k, x]) => sb_show(k) + ': ' + sb_show(x)).join(', ') + '}';
  if (v.sbShow) return v.sbShow();
  return String(v);
}
const sb_str = v => sb_show(v, true);
function sb_js(x) { return typeof x === 'bigint' ? Number(x) : x; }
function sb_eq(a, b) {
  const ta = typeof a, tb = typeof b;
  if (ta !== 'object' || tb !== 'object' || a === null || b === null) { if (ta !== tb && (ta === 'bigint' || ta === 'number') && (tb === 'bigint' || tb === 'number')) return Number(a) === Number(b); return a === b; }
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => sb_eq(x, b[i]));
  if (a instanceof Map) { if (!(b instanceof Map) || a.size !== b.size) return false; for (const [k, v] of a) { if (!b.has(k) || !sb_eq(v, b.get(k))) return false; } return true; }
  if (a.sbFields) { if (a.constructor !== b.constructor) return false; const fa = a.sbFields(), fb = b.sbFields(); return fa.every((p, i) => sb_eq(p[1], fb[i][1])); }
  return a === b;
}
function sb_ck(r) { if (r > SB_MAX || r < SB_MIN) throw new SbError('desbordamiento de int'); return r; }
function sb_add(a, b) { return typeof a === 'bigint' && typeof b === 'bigint' ? sb_ck(a + b) : typeof a === 'string' ? a + b : Number(a) + Number(b); }
let sb_args = [];
function sb_done(code) { sb_flush(); if (code !== 0 && !SB_WEB) process.exit(code); }
function sb_fail(e) {
  if (e instanceof SbExit) return e.code;
  if (e instanceof SbError) { sb_flush(); sb_errln('Error de ejecución: ' + (e.noLine || !sb_line ? '' : sb_at(sb_line) + ': ') + e.message); return 1; }
  if (e instanceof RangeError && /call stack/i.test(e.message)) { sb_flush(); sb_errln('Error de ejecución: desbordamiento de pila'); return 1; }
  throw e;
}
function sb_run(body) {
  let r;
  try { r = body(); } catch (e) { return sb_done(sb_fail(e)); }
  if (r && typeof r.then === 'function') r.then(() => sb_done(0), e => sb_done(sb_fail(e))); else sb_done(0);
}

async function lambda_1() {
  (await decir(sb_js("¡Hola mundo!")));
}
async function lambda_2() {
  (await decir(sb_js("Soy un robot. ¡Coge la moneda!"), sb_js("Robot")));
  if (tiene(sb_js("moneda"))) {
    (await decir(sb_js("¡Qué bien, ya tienes una moneda!"), sb_js("Robot")));
  }
  const n = BigInt(cuenta(sb_js("moneda")));
  (v[sb_js("charlas")] = sb_js(sb_add(BigInt(v[sb_js("charlas")] || 0), 1n)));
  const r = BigInt(await elegir(sb_js("¿Seguro?"), sb_js(["sí", "no"])));
  if (sb_eq(r, 0n)) {
    aviso(sb_js(sb_add(sb_add(sb_add("charla ", sb_str(BigInt(v[sb_js("charlas")] || 0))), " con "), sb_str(n))));
  }
}
function lambda_3() {
  dar(sb_js("moneda"));
  aviso(sb_js("¡Has cogido una moneda!"));
}
function sb_top() {
  alEmpezar(sb_js(lambda_1));
  alHablar(sb_js("robot"), sb_js(lambda_2));
  alRecoger(sb_js("moneda"), sb_js(lambda_3));
}
sb_args = [];
sb_run(async () => { sb_top(); });
