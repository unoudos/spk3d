# Editor de código (CodeMirror 6)

`codigo.js` es un solo archivo ya empaquetado (sin internet, sin servidor): lo carga `editor.html` con `<script src="editor/codigo.js">`.
Expone `SpkCodigo.crea({ parent, doc, lang: "js" | "spork", api: true, onChange(texto) })` y devuelve `text()`, `set()`, `setLang()`, `insert()`, `gotoLine()`, `setErrors([{line, message}])`, `undo()`, `redo()`, `destruye()`.
Incluye resaltado, errores subrayados en vivo (JS) y autocompletado con la API de `SCRIPTS.md` (los eventos se insertan con su esqueleto).

Para regenerarlo desde `fuente/main.js`:

    npm i esbuild @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/autocomplete @codemirror/lint @codemirror/lang-javascript @lezer/highlight
    npx esbuild fuente/main.js --bundle --minify --format=iife --target=es2019 --outfile=codigo.js

Mismo modo Spork y mismo contrato que el editor de spkui-android (`tools/editor/main.js`). By @uno_u_dos
