// MainActivity.kt — plantilla para `#@kt-and` con ventana: Kotlin controla el WebView, el programa (sbMain) corre en un hilo.
// Añade al proyecto Android: este fichero + el .kt generado. assets/ del proyecto se sirve en https://appassets.androidplatform.net/assets/
// (dependencia gradle: androidx.webkit:webkit para WebViewAssetLoader).
package app.spork

import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.ActivityInfo
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

private const val SPORK_SEND = "window.spork=window.spork||{send:function(n,d){SporkBridge.web(String(n),JSON.stringify(d===undefined?null:d))}};"

class MainActivity : Activity() {
    private lateinit var wv: WebView

    // Puente JS -> Kotlin: el estado (clics, textos, teclas, ratón) vive en SbUi
    inner class SporkBridge {
        @JavascriptInterface fun key(k: String, d: Int) = SbUi.onKey(k, d == 1)
        @JavascriptInterface fun mouse(x: Double, y: Double) = SbUi.onMouse(x, y)
        @JavascriptInterface fun input(id: Int, t: String) = SbUi.onInput(id.toLong(), t)
        @JavascriptInterface fun click(id: Int) = SbUi.onClick(id.toLong())
        @JavascriptInterface fun ready() = SbUi.onReady()
        @JavascriptInterface fun web(n: String, d: String) = SbUi.onWeb(n, d)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        wv = WebView(this)
        wv.settings.javaScriptEnabled = true
        wv.settings.domStorageEnabled = true
        wv.settings.mediaPlaybackRequiresUserGesture = false
        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? = loader.shouldInterceptRequest(r.url)
            // `window.spork.send(nombre, datos)` para las páginas de ui.web, antes de que corran sus scripts en lo posible
            override fun onPageStarted(v: WebView, url: String, icon: android.graphics.Bitmap?) {
                if (SbUi.webMode) v.evaluateJavascript(SPORK_SEND, null)
            }
            override fun onPageFinished(v: WebView, url: String) {
                // solo la de assets/: la ventana vacía del principio puede terminar de cargar después
                if (SbUi.webMode && url.startsWith(SbUi.assetBase)) { v.evaluateJavascript(SPORK_SEND, null); SbUi.onWebLoaded() }
            }
        }
        wv.addJavascriptInterface(SporkBridge(), "SporkBridge")
        SbUi.exec = { js -> runOnUiThread { wv.evaluateJavascript(js, null) } }
        SbUi.webFile = { p -> try { applicationContext.assets.open(p) } catch (e: java.io.IOException) { null } }
        SbUi.webOpener = { path, w, h -> runOnUiThread { openPage(path, w > h) } }
        sb_hook = { t -> Log.i("spork", t.trimEnd('\n')) }
        // Android 15 dibuja bajo las barras del sistema: se deja el margen para que no tapen el juego
        wv.setBackgroundColor(0xFF000000.toInt())
        wv.setOnApplyWindowInsetsListener { v, ins ->
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                val i = ins.getInsets(android.view.WindowInsets.Type.systemBars() or android.view.WindowInsets.Type.displayCutout())
                v.setPadding(i.left, i.top, i.right, i.bottom)
            }
            ins
        }
        setContentView(wv)
        wv.loadDataWithBaseURL("https://appassets.androidplatform.net/", SbUi.page(), "text/html", "utf-8", null)
        Thread { sbMain() }.start()
    }

    // una página propia (un juego, por ejemplo): pantalla completa, sin apagarse y apaisada si es más ancha que alta
    private fun openPage(path: String, landscape: Boolean) {
        requestedOrientation = if (landscape) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        fullScreen()
        // la página se sirve como https desde el APK: sin esto no puede abrir `ws://` contra un PC de la wifi
        wv.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        wv.requestFocus()                                  // para que lleguen el teclado y el mando
        wv.loadUrl(SbUi.assetBase + android.net.Uri.encode(path, "/"))
    }

    @Suppress("DEPRECATION")
    private fun fullScreen() {
        wv.setOnApplyWindowInsetsListener(null)
        wv.setPadding(0, 0, 0, 0)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        if (android.os.Build.VERSION.SDK_INT >= 28)
            window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
    }
    override fun onWindowFocusChanged(focus: Boolean) { super.onWindowFocusChanged(focus); if (focus && SbUi.webMode) fullScreen() }

    override fun onPause() { SbUi.paused = true; wv.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); wv.onResume(); SbUi.paused = false }

    override fun onBackPressed() { if (wv.canGoBack()) wv.goBack() else super.onBackPressed() }
}
