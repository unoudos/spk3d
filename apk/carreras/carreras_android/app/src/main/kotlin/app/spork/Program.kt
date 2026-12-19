package app.spork

// Generado por `spk kt`. No lo edites a mano. El runtime está en SbRuntime.kt.
import kotlin.math.*

// ---- programa ----
var estilo__relleno: String = ""
var estilo__borde: String = ""
var estilo__grosor: Long = 0L
var estilo__pila: String = ""
fun sb_top() {
    sb_line = 1000004
    estilo__relleno = "rgb(255,255,255)"
    sb_line = 1000005
    estilo__borde = "rgb(0,0,0)"
    sb_line = 1000006
    estilo__grosor = 1L
    sb_line = 1000007
    estilo__pila = ""
    sb_line = 7
    sbui_ui_web("assets/juego/index.html", "Carreras", 800L, 450L)
    sb_line = 8
    val dir = sbui_ui_web_serve("assets/juego", 8080L)
    sb_line = 9
    if ((dir != "")) {
        sb_line = 10
        sbui_ui_js(sb_add(sb_add("window.spkServidor = '", dir), "'"))
    }
    sb_line = 13
    while (true) {
        sb_line = 14
        sbui_ui_web_next()
        sb_line = 15
        sbui_wait(200L)
    }
}
val sb_lineNames_init = run {
    sb_lineNames[1000004] = "línea 4 de estilo.sb"
    sb_lineNames[1000005] = "línea 5 de estilo.sb"
    sb_lineNames[1000006] = "línea 6 de estilo.sb"
    sb_lineNames[1000007] = "línea 7 de estilo.sb"
}
fun sbMain(args: Array<String> = arrayOf()) {
    sb_args.addAll(args)
    sb_run { sb_top() }
}
