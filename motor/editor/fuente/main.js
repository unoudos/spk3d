// Editor de código de Spk3d (CodeMirror 6): JavaScript o Spork, colores, errores por línea y autocompletado con la API de SCRIPTS.md.
// Se empaqueta en un solo archivo (codigo.js) para que el editor funcione abriendo el HTML sin servidor ni internet. By @uno_u_dos
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo } from '@codemirror/commands';
import { StreamLanguage, HighlightStyle, syntaxHighlighting, indentOnInput, bracketMatching, syntaxTree } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap, autocompletion, completionKeymap, snippetCompletion } from '@codemirror/autocomplete';
import { setDiagnostics } from '@codemirror/lint';
import { javascript } from '@codemirror/lang-javascript';
import { tags as t } from '@lezer/highlight';

// ── Spork (mismo resaltado que el editor de spkui-android)
const KW = new Set('def class struct if else elif return and or not while case when otherwise for in pass begin rescue ensure do then foreach unless until break next continue loop yield import from as async await is try except finally global fn new let mut'.split(' '));
const ATOM = new Set('true false True False nil None null'.split(' '));
const BUILTIN = new Set('print input int float str len range sqrt sin cos tan abs min max round floor ceil PI E rand sleep push pop map filter reduce join split keys values'.split(' '));
const spork = StreamLanguage.define({
  startState: () => ({ afterDef: false }),
  token(stream, state) {
    if (stream.eatSpace()) return null;
    if (stream.match('#') && !stream.match('{', false)) { stream.skipToEnd(); return 'comment'; }
    const q = stream.peek();
    if (q === '"' || q === "'") { stream.next(); let esc = false, c; while ((c = stream.next()) != null) { if (c === q && !esc) break; esc = !esc && c === '\\' && q === '"'; } return 'string'; }
    if (stream.match(/^0x[0-9a-fA-F_]+|^\d[\d_]*(\.\d+)?([eE][+-]?\d+)?/)) return 'number';
    if (stream.match(/^[A-Za-z_À-￿][\wÀ-￿]*[?!]?/)) {
      const w = stream.current();
      if (state.afterDef) { state.afterDef = false; return 'def'; }
      if (w === 'def' || w === 'fn' || w === 'class' || w === 'struct') { state.afterDef = true; return 'keyword'; }
      if (KW.has(w)) return 'keyword'; if (ATOM.has(w)) return 'atom'; if (BUILTIN.has(w)) return 'variableName.standard'; return 'variableName';
    }
    if (stream.match(/^(\*\*|\/\/|==|!=|>=|<=|&&|\|\||[-+*\/%]=|[-+*\/%<>=!&|^~?:.])/)) return 'operator';
    stream.next(); return null;
  },
  languageData: { commentTokens: { line: '#' }, closeBrackets: { brackets: ['(', '[', '{', '"', "'"] } },
});

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: '#c678dd', fontWeight: 'bold' }, { tag: t.comment, color: '#7f848e', fontStyle: 'italic' },
  { tag: t.string, color: '#98c379' }, { tag: t.number, color: '#d19a66' }, { tag: t.atom, color: '#d19a66' }, { tag: t.bool, color: '#d19a66' },
  { tag: t.definition(t.variableName), color: '#e5c07b' }, { tag: t.function(t.variableName), color: '#61afef' },
  { tag: t.standard(t.variableName), color: '#56b6c2' }, { tag: t.operator, color: '#abb2bf' }, { tag: t.propertyName, color: '#e06c75' },
]);
const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: '#1e2127', color: '#d7dae0', fontSize: '14px' },
  '.cm-scroller': { fontFamily: 'ui-monospace, Menlo, Consolas, monospace', lineHeight: '1.45', overflow: 'auto' },
  '.cm-content': { caretColor: '#fff', padding: '6px 0' }, '.cm-gutters': { backgroundColor: '#1e2127', color: '#5c6370', border: 'none' },
  '.cm-activeLine': { backgroundColor: '#2c313a55' }, '.cm-activeLineGutter': { backgroundColor: '#2c313a', color: '#abb2bf' },
  '&.cm-focused': { outline: 'none' }, '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: '#3e4451' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy #ff6b6b', textUnderlineOffset: '3px' },
  '.cm-diagnostic-error': { borderLeft: '3px solid #ff6b6b', padding: '2px 6px' },
  '.cm-tooltip': { backgroundColor: '#2b2f38', border: '1px solid #3e4451', color: '#d7dae0' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#3e4451', color: '#fff' },
  '.cm-completionDetail': { color: '#8b93a1', fontStyle: 'normal', marginLeft: '8px' },
}, { dark: true });

// ── Autocompletado con la API de scripts (SCRIPTS.md). Los eventos se insertan con su esqueleto listo para rellenar.
const S = (label, tpl, detail) => snippetCompletion(tpl, { label, detail, type: 'function', boost: 2 });
const F = (label, detail) => ({ label, detail, type: 'function' });
export const API = [
  S('alEmpezar', 'alEmpezar(() => {\n\t${}\n});', 'al cargar el mapa'),
  S('alEntrar', 'alEntrar("${zona}", () => {\n\t${}\n});', 'el jugador entra en una zona'),
  S('alSalir', 'alSalir("${zona}", () => {\n\t${}\n});', 'el jugador sale de una zona'),
  S('alHablar', 'alHablar("${personaje}", async () => {\n\tawait decir("${¡Hola!}");\n});', 'pulsa E junto a un personaje'),
  S('alRecoger', 'alRecoger("${objeto}", () => {\n\t${}\n});', 'toca un objeto del suelo'),
  S('alMatar', 'alMatar(() => {\n\t${}\n});', 'abates a un bot'),
  S('cada', 'cada(${5}, () => {\n\t${}\n});', 'repetir cada N segundos'),
  F('decir', 'decir("texto", "Quién")  (con await)'), F('elegir', 'elegir("pregunta", ["a","b"]) → 0, 1…  (con await)'), F('aviso', 'aviso("texto") mensaje corto'),
  F('dar', 'dar("objeto", n)'), F('quitar', 'quitar("objeto", n)'), F('tiene', 'tiene("objeto", n) → sí/no'), F('cuenta', 'cuenta("objeto") → cuántos'),
  F('abrir', 'abrir("sala")'), F('cerrar', 'cerrar("sala")'), F('ir', 'ir("mapa", x, y)'), F('poner', 'poner(x, y) teletransporta'),
  F('aparecer', 'aparecer("id", x, y, "#color", "forma", alto)'), F('quitarCosa', 'quitarCosa("id")'), F('suelo', 'suelo(x, y) → altura del terreno'), F('npc', 'npc("id") → x, y, nombre'),
  F('curar', 'curar(n)'), F('darArma', 'darArma("cohete", municion)'), F('batalla', 'batalla("id") → victoria, derrota, huida  (con await)'),
  F('tienda', 'tienda("Tendero", [{id, nombre, precio}])  (con await)'), F('descansar', 'descansar() recupera al grupo'),
  F('esperar', 'esperar(segundos)  (con await)'), F('azar', 'azar(n) → número al azar'), F('sonido', 'sonido("recoger")'),
  { label: 'v', detail: 'variables que se guardan solas: v.nombre = valor', type: 'variable' }, { label: 'jugador', detail: 'jugador.x .y .z .hp .armadura', type: 'variable' }, { label: 'grupo', detail: 'personajes del grupo', type: 'variable' },
];
function apiSource(ctx) {
  const w = ctx.matchBefore(/[\wÀ-￿]+/);
  if (!w && !ctx.explicit) return null;
  if (w && ctx.state.sliceDoc(Math.max(0, w.from - 1), w.from) === '.') return null;        // después de un punto no es de la API
  return { from: w ? w.from : ctx.pos, options: API, validFor: /^[\wÀ-￿]*$/ };
}

// Revisión de sintaxis en vivo (solo JS): el propio analizador marca dónde no cuadra algo, y se subraya esa línea.
function erroresJS(state) {
  const out = [], vistas = new Set();
  syntaxTree(state).iterate({ enter(n) {
    if (!n.type.isError || out.length >= 5) return;
    const l = state.doc.lineAt(Math.min(n.from, state.doc.length)); if (vistas.has(l.number)) return; vistas.add(l.number);
    out.push({ line: l.number, message: 'Aquí algo no cuadra (¿falta cerrar un paréntesis, llave o comilla?)' });
  } });
  return out;
}

/** Crea el editor. opts: { parent, doc, lang: "js" | "spork", api: true, onChange(text) } */
export function crea({ parent, doc = '', lang = 'js', api = true, onChange = () => {} }) {
  const idioma = new Compartment();
  const langExt = (l) => (l === 'spork' ? spork : javascript());
  let lengua = lang, tRev = 0;
  const revisa = () => { if (lengua === 'js') api_.setErrors(erroresJS(view.state)); else api_.setErrors([]); };
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        lineNumbers(), highlightActiveLine(), highlightActiveLineGutter(), drawSelection(), history(), indentOnInput(), bracketMatching(), closeBrackets(),
        autocompletion({ override: api ? [apiSource] : undefined, activateOnTyping: true }),
        keymap.of([...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        idioma.of(langExt(lang)), syntaxHighlighting(highlight), theme, EditorView.lineWrapping,
        EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) { onChange(view.state.doc.toString()); clearTimeout(tRev); tRev = setTimeout(revisa, 500); } }),
      ],
    }),
  });
  const api_ = {
    view,
    text: () => view.state.doc.toString(),
    set(s) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: s } }); },
    setLang(l) { lengua = l; view.dispatch({ effects: idioma.reconfigure(langExt(l)) }); setTimeout(revisa, 50); },
    insert(s) { const r = view.state.selection.main; view.dispatch({ changes: { from: r.from, to: r.to, insert: s }, selection: { anchor: r.from + s.length }, scrollIntoView: true }); view.focus(); },
    gotoLine(n) { const l = view.state.doc.line(Math.max(1, Math.min(n, view.state.doc.lines))); view.dispatch({ selection: { anchor: l.from }, scrollIntoView: true }); view.focus(); },
    /** errs: [{line, message}] ; [] las borra */
    setErrors(errs) {
      const d = view.state.doc;
      view.dispatch(setDiagnostics(view.state, errs.filter((e) => e.line >= 1 && e.line <= d.lines).map((e) => { const l = d.line(e.line); return { from: l.from, to: Math.max(l.to, Math.min(l.from + 1, d.length)), severity: 'error', message: e.message }; })));
    },
    undo() { undo(view); view.focus(); }, redo() { redo(view); view.focus(); }, focus() { view.focus(); }, destruye() { clearTimeout(tRev); view.destroy(); },
  };
  setTimeout(revisa, 50);
  return api_;
}
globalThis.SpkCodigo = { crea, API };
