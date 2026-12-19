// Generado por spk (#@spk3d). Script de Spk3d: no lo edites a mano.
const SB_WEB = typeof document !== 'undefined';
const SB_FS = (!SB_WEB && typeof require !== 'undefined') ? require('fs') : null;
const SB_MIN = -(2n ** 63n), SB_MAX = 2n ** 63n - 1n;
class SbError extends Error { constructor(msg, noLine) { super(msg); this.noLine = !!noLine; } }
class SbExit { constructor(code) { this.code = code; } }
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
function sb_sub(a, b) { return typeof a === 'bigint' && typeof b === 'bigint' ? sb_ck(a - b) : Number(a) - Number(b); }
function sb_rem(a, b) { if (typeof a === 'bigint' && typeof b === 'bigint') { if (b === 0n) throw new SbError('división por cero'); if (b === -1n && a === SB_MIN) throw new SbError('desbordamiento de int'); return a % b; } return Number(a) % Number(b); }
const sb_cps = s => Array.from(s);
let sb_bs = '', sb_bb = true;
const sb_bmp = s => s === sb_bs ? sb_bb : (sb_bs = s, sb_bb = !/[\ud800-\udfff]/.test(s));
function sb_idx(b, i) {
if (typeof i === 'number' && i >= 0 && i < b.length && Array.isArray(b)) return b[i];
if (Array.isArray(b)) { if (i < 0n || i >= BigInt(b.length)) throw new SbError('índice ' + i + ' fuera de rango (len ' + b.length + ')'); return b[Number(i)]; }
if (typeof b === 'string') { if (sb_bmp(b)) { if (i < 0n || i >= BigInt(b.length)) throw new SbError('índice ' + i + ' fuera de rango (len ' + b.length + ')'); return b[Number(i)]; } const c = sb_cps(b); if (i < 0n || i >= BigInt(c.length)) throw new SbError('índice ' + i + ' fuera de rango (len ' + c.length + ')'); return c[Number(i)]; }
if (b instanceof Map) { if (!b.has(i)) throw new SbError('la clave ' + sb_show(i) + ' no existe en el diccionario'); return b.get(i); }
throw new SbError('no se puede indexar');
}
function sb_float(x) {
if (typeof x === 'number') return x; if (typeof x === 'bigint') return Number(x); if (typeof x === 'boolean') return x ? 1 : 0;
const t = x.trim(); if (t === '' || !/^[+-]?(\d+\.?\d*([eE][+-]?\d+)?|\.\d+([eE][+-]?\d+)?|inf|nan|infinity)$/i.test(t)) throw new SbError("'" + x + "' no es un float"); return Number(t);
}
let sb_args = [];
function sb_done(code) { sb_flush(); if (code !== 0 && !SB_WEB) process.exit(code); }
function sb_frames(st) { const r = []; for (const l of String(st).split('\n')) { const m = /([^\s()@]+):(\d+):\d+\)?\s*$/.exec(l); if (m) r.push([m[1], +m[2]]); } return r; }
function sb_lineOf(e) {
if (e && e.sbLine) return e.sbLine;
try {
const p = sb_frames(sb_p0)[0]; if (!p) return 0;
for (const [f, n] of sb_frames(e.stack)) {
if (f !== p[0] || n < p[1]) continue;
const rel = n - p[1]; let l = 0;
for (let i = 0; i < sb_map.length && sb_map[i] <= rel; i += 2) l = sb_map[i + 1];
return l;
}
} catch (_) {}
return 0;
}
let sb_ln = 0;
function sb_fail(e) {
if (e instanceof SbExit) return e.code;
if (e instanceof SbError) { sb_flush(); sb_errln('Error de ejecución: ' + (e.noLine || !(sb_ln = sb_lineOf(e)) ? '' : sb_at(sb_ln) + ': ') + e.message); return 1; }
if (e instanceof RangeError && /call stack/i.test(e.message)) { sb_flush(); sb_errln('Error de ejecución: desbordamiento de pila'); return 1; }
throw e;
}
function sb_run(body) {
let r;
try { r = body(); } catch (e) { return sb_done(sb_fail(e)); }
if (r && typeof r.then === 'function') r.then(() => sb_done(0), e => sb_done(sb_fail(e))); else sb_done(0);
}

const sb_p0=new Error().stack;
const sb_map=[2,0,4,5,7,8,10,11,11,12,12,13,17,19,18,20,19,21,20,22,23,27,24,28,25,29,26,30,29,35,31,37,35,39,36,40,37,41,41,3,42,18,43,25,44,34];
let colores = [];
function nombre(i) {
return sb_add("caja", sb_str(i));
}
function monta() {
let n = 0n;
for (let fila = 0n, sb_e1 = 4n; fila < sb_e1; fila++) {
for (let col = 0, sb_e2 = Number(sb_sub(4n, fila)); col < sb_e2; col++) {
const x = ((340.0 + (sb_float(col) * 41.0)) + (sb_float(fila) * 20.0));
cajaFisica(sb_js(nombre(n)), sb_js(x), sb_js(520.0), sb_js(40.0), sb_js(sb_idx(colores, sb_rem(fila, 3n))), sb_js((sb_float(fila) * 40.0)));
n = sb_add(n, 1n);
}
}
}
function lambda_1() {
(v[sb_js("tiradas")] = sb_js(0n));
(v[sb_js("avisado")] = sb_js(0n));
monta();
aviso(sb_js("Tira las cajas"));
}
function lambda_2() {
const id = sb_add("bola", sb_str(BigInt(v[sb_js("tiradas")] || 0)));
(v[sb_js("tiradas")] = sb_js(sb_add(BigInt(v[sb_js("tiradas")] || 0), 1n)));
bolaFisica(sb_js(id), sb_js(jugadorX()), sb_js((jugadorY() + 50.0)), sb_js(18.0), sb_js("#ffffff"), sb_js(60.0));
empujar(sb_js(id), sb_js(((400.0 - jugadorX()) * 2.0)), sb_js(900.0), sb_js(150.0));
}
function lambda_3(dt) {
let caidas = 0n;
for (let i = 4n, sb_e3 = 10n; i < sb_e3; i++) {
if ((cosaAlto(sb_js(nombre(i))) < 30.0)) {
caidas = sb_add(caidas, 1n);
}
}
if ((sb_eq(caidas, 6n) && sb_eq(BigInt(v[sb_js("avisado")] || 0), 0n))) {
(v[sb_js("avisado")] = sb_js(1n));
aviso(sb_js("¡Pila derribada!"));
}
}
function sb_top() {
colores = ["#ff4d5a", "#ffb02e", "#3fd0ff"];
alEmpezar(sb_js(lambda_1));
alHablar(sb_js("robot"), sb_js(lambda_2));
alFotograma(sb_js(lambda_3));
}
sb_args = [];
sb_run(async () => { sb_top(); });
