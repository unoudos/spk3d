package app.spork

// Generado por `spk kt`. No lo edites a mano.
// ---- runtime de spk para Kotlin (lo añade `spk kt`; no lo edites en el archivo generado) ----
import kotlin.math.*

class SbError(msg: String, val noLine: Boolean = false) : Exception(msg)
var sb_line = 0
interface SbStruct { fun sbShow(): String; fun sbCopy(): SbStruct; fun sbFields(): List<Pair<String, Any?>> }
class SbExit(val code: Int) : Throwable()

val sb_out = java.io.PrintStream(java.io.BufferedOutputStream(java.io.FileOutputStream(java.io.FileDescriptor.out), 1 shl 16), false, "UTF-8")
val sb_err = java.io.PrintStream(java.io.FileOutputStream(java.io.FileDescriptor.err), true, "UTF-8")
/** Salida alternativa (Android: logcat o un TextView). Si está asignada, print y los errores van aquí en vez de a la consola. */
var sb_hook: ((String) -> Unit)? = null
fun sb_errln(t: String) { val h = sb_hook; if (h != null) h(t + "\n") else sb_err.println(t) }
fun sb_flush() { sb_out.flush() }
fun sb_unsupported(what: String): Nothing = throw SbError("'$what' no está disponible en el destino Kotlin")

fun sb_fmt(f: Double): String {
    if (f.isNaN()) return "NaN"
    if (f.isInfinite()) return if (f > 0) "inf" else "-inf"
    val r = java.math.BigDecimal(f).round(java.math.MathContext(15, java.math.RoundingMode.HALF_EVEN)).toDouble()
    if (r == Math.rint(r) && abs(r) < 1e15) return (if (r == 0.0 && 1.0 / r < 0) "-0" else r.toLong().toString()) + ".0"
    return java.math.BigDecimal(java.lang.Double.toString(r)).toPlainString()
}
fun sb_show(v: Any?, top: Boolean = false): String = when (v) {
    null -> ""
    is Long -> v.toString()
    is Double -> sb_fmt(v)
    is Boolean -> v.toString()
    is String -> if (top) v else "\"" + v + "\""
    is List<*> -> v.joinToString(", ", "[", "]") { sb_show(it) }
    is Map<*, *> -> v.entries.joinToString(", ", "{", "}") { sb_show(it.key) + ": " + sb_show(it.value) }
    is SbJ -> sb_jtext(v)
    is SbStruct -> v.sbShow()
    is Function<*> -> "<fn>"
    else -> v.toString()
}
fun sb_str(v: Any?): String = sb_show(v, true)
fun sb_print(vararg a: Any?) { val t = a.joinToString(" ") { sb_show(it, true) }; val h = sb_hook; if (h != null) h(t + "\n") else { sb_out.print(t); sb_out.print('\n') } }

@Suppress("UNCHECKED_CAST")
fun <T> sb_cp(x: T): T = when (x) {
    is SbStruct -> x.sbCopy() as T
    is List<*> -> { val n = ArrayList<Any?>(x.size); for (e in x) n.add(sb_cp(e)); n as T }
    is Map<*, *> -> { val n = LinkedHashMap<Any?, Any?>(); for ((k, v) in x) n[k] = sb_cp(v); n as T }
    else -> x
}

fun sb_add(a: Long, b: Long): Long { val r = a + b; if (((a xor r) and (b xor r)) < 0) throw SbError("desbordamiento de int"); return r }
fun sb_add(a: Double, b: Double): Double = a + b
fun sb_add(a: String, b: String): String = a + b
fun sb_sub(a: Long, b: Long): Long { val r = a - b; if (((a xor b) and (a xor r)) < 0) throw SbError("desbordamiento de int"); return r }
fun sb_sub(a: Double, b: Double): Double = a - b
fun sb_mul(a: Long, b: Long): Long { try { return Math.multiplyExact(a, b) } catch (e: ArithmeticException) { throw SbError("desbordamiento de int") } }
fun sb_mul(a: Double, b: Double): Double = a * b
fun sb_div(a: Long, b: Long): Long { if (b == 0L) throw SbError("división por cero"); if (a == Long.MIN_VALUE && b == -1L) throw SbError("desbordamiento de int"); return a / b }
fun sb_div(a: Double, b: Double): Double = a / b
fun sb_rem(a: Long, b: Long): Long { if (b == 0L) throw SbError("división por cero"); if (b == -1L) { if (a == Long.MIN_VALUE) throw SbError("desbordamiento de int"); return 0L }; return a % b }
fun sb_neg(a: Long): Long { if (a == Long.MIN_VALUE) throw SbError("desbordamiento de int", true); return -a }
fun sb_neg(a: Double): Double = -a

fun sb_len(s: String): Long = s.codePointCount(0, s.length).toLong()
fun sb_len(a: List<*>): Long = a.size.toLong()
fun sb_len(m: Map<*, *>): Long = m.size.toLong()

fun <T> sb_idx(a: List<T>, i: Long): T { if (i < 0 || i >= a.size) throw SbError("índice $i fuera de rango (len ${a.size})"); return a[i.toInt()] }
@Suppress("UNCHECKED_CAST")
fun <K, V> sb_idx(m: Map<K, V>, k: K): V { val v = m[k]; if (v == null && !m.containsKey(k)) throw SbError("la clave ${sb_show(k)} no existe en el diccionario"); return v as V }
fun sb_idx(s: String, i: Long): String {
    val n = s.codePointCount(0, s.length)
    if (i < 0 || i >= n) throw SbError("índice $i fuera de rango (len $n)")
    val a = s.offsetByCodePoints(0, i.toInt()); return s.substring(a, s.offsetByCodePoints(a, 1))
}
fun <T> sb_set(a: MutableList<T>, i: Long, v: T) { if (i < 0 || i >= a.size) throw SbError("índice $i fuera de rango (len ${a.size})"); a[i.toInt()] = v }
fun <K, V> sb_set(m: MutableMap<K, V>, k: K, v: V) { m[k] = v }

fun <T> sb_iter(a: List<T>): List<T> = ArrayList(a)
fun <K, V> sb_iter(m: Map<K, V>): List<K> = ArrayList(m.keys)
fun sb_iter(s: String): List<String> { val r = ArrayList<String>(); var i = 0; while (i < s.length) { val j = s.offsetByCodePoints(i, 1); r.add(s.substring(i, j)); i = j }; return r }

fun <T> sb_push(a: List<T>, x: T): MutableList<T> { val n = ArrayList<T>(a.size + 1); n.addAll(a); n.add(x); return n }
fun <K, V> sb_has(m: Map<K, V>, k: K): Boolean = m.containsKey(k)
fun <K, V> sb_keys(m: Map<K, V>): MutableList<K> = ArrayList(m.keys)
fun <K, V> sb_values(m: Map<K, V>): MutableList<V> = ArrayList(m.values)
fun <K, V> sb_remove(m: Map<K, V>, k: K): MutableMap<K, V> { val n = LinkedHashMap(m); n.remove(k); return n }
fun <K, V> sb_get(m: Map<K, V>, k: K, d: V): V = if (m.containsKey(k)) m[k] as V else d

fun sb_substr(s: String, st: Long, n: Long): String {
    val total = s.codePointCount(0, s.length).toLong()
    val a = min(max(st, 0L), total); val e = min(a + max(n, 0L), total)
    val i0 = s.offsetByCodePoints(0, a.toInt()); return s.substring(i0, s.offsetByCodePoints(i0, (e - a).toInt()))
}
fun sb_upper(s: String) = s.uppercase()
fun sb_lower(s: String) = s.lowercase()
fun sb_trim(s: String) = s.trim()
fun sb_find(s: String, sub: String): Long { val i = s.indexOf(sub); return if (i < 0) -1L else s.codePointCount(0, i).toLong() }
fun sb_contains(s: String, sub: String) = s.contains(sub)
fun sb_starts_with(s: String, p: String) = s.startsWith(p)
fun sb_ends_with(s: String, p: String) = s.endsWith(p)
fun sb_replace(s: String, f: String, t: String) = if (f.isEmpty()) s else s.replace(f, t)
fun sb_split(s: String, sep: String): MutableList<String> = if (sep.isEmpty()) ArrayList(sb_iter(s)) else ArrayList(s.split(sep))
fun sb_join(a: List<String>, sep: String): String = a.joinToString(sep)
fun sb_repeat(s: String, n: Long): String {
    if (n < 0) throw SbError("repeat: el número de veces no puede ser negativo")
    if (s.toByteArray().size.toLong() * n > 1_000_000_000L) throw SbError("repeat: resultado demasiado grande")
    return s.repeat(n.toInt())
}
fun sb_chr(n: Long): String { if (n < 0 || n > 0x10FFFF || (n in 0xD800..0xDFFF)) throw SbError("chr: $n no es un carácter Unicode válido"); return String(Character.toChars(n.toInt())) }
fun sb_ord(s: String): Long { if (s.isEmpty()) throw SbError("ord: el string está vacío"); return s.codePointAt(0).toLong() }

fun sb_int(x: Long): Long = x
fun sb_int(x: Double): Long = x.toLong()
fun sb_int(x: Boolean): Long = if (x) 1L else 0L
fun sb_int(x: String): Long = x.trim().toLongOrNull() ?: throw SbError("'$x' no es un int")
fun sb_float(x: Long): Double = x.toDouble()
fun sb_float(x: Double): Double = x
fun sb_float(x: Boolean): Double = if (x) 1.0 else 0.0
fun sb_float(x: String): Double = x.trim().toDoubleOrNull() ?: throw SbError("'$x' no es un float")
fun sb_sqrt(x: Double): Double = sqrt(x)
fun sb_abs(x: Long): Long = abs(x)
fun sb_abs(x: Double): Double = abs(x)
fun sb_n(x: Long): Double = x.toDouble()
fun sb_n(x: Double): Double = x

val sb_rng = java.util.Random()
fun sb_random(n: Long): Long = if (n <= 0L) 0L else (sb_rng.nextDouble() * n).toLong()
fun sb_input(p: String = ""): String { sb_out.print(p); sb_out.flush(); return readLine() ?: "" }
fun sb_exit(code: Long): Nothing { throw SbExit(code.toInt()) }

fun sb_run(body: () -> Unit) {
    var code = 0
    val t = Thread(null, {
        try { body() }
        catch (e: SbExit) { code = e.code }
        catch (e: SbError) { sb_flush(); sb_errln("Error de ejecución: " + (if (e.noLine) "" else sb_at(sb_line) + ": ") + e.message); code = 1 }
        catch (e: StackOverflowError) { sb_flush(); sb_errln("Error de ejecución: desbordamiento de pila"); code = 1 }
    }, "sb", 256L * 1024 * 1024)
    t.start(); t.join(); sb_flush()
    if (code != 0) System.exit(code)
}

// ---- funciones nativas (módulos) ----
fun nat_err_fail(m: String): Nothing = throw SbError(m)
fun nat_math_sqrt(x: Double) = sqrt(x); fun nat_math_abs(x: Double) = abs(x)
fun nat_math_sin(x: Double) = sin(x); fun nat_math_cos(x: Double) = cos(x); fun nat_math_tan(x: Double) = tan(x)
fun nat_math_asin(x: Double) = asin(x); fun nat_math_acos(x: Double) = acos(x); fun nat_math_atan(x: Double) = atan(x)
fun nat_math_sinh(x: Double) = sinh(x); fun nat_math_cosh(x: Double) = cosh(x); fun nat_math_tanh(x: Double) = tanh(x)
fun nat_math_exp(x: Double) = exp(x); fun nat_math_log(x: Double) = ln(x); fun nat_math_log2(x: Double) = log2(x); fun nat_math_log10(x: Double) = log10(x)
fun nat_math_floor(x: Double) = floor(x); fun nat_math_ceil(x: Double) = ceil(x)
fun nat_math_round(x: Double) = if (x.isNaN() || x.isInfinite()) x else (if (x < 0) -floor(-x + 0.5) else floor(x + 0.5))
fun nat_math_trunc(x: Double) = truncate(x); fun nat_math_cbrt(x: Double) = cbrt(x)
fun nat_math_pow(x: Double, y: Double) = x.pow(y); fun nat_math_atan2(y: Double, x: Double) = atan2(y, x)
fun nat_math_min(a: Double, b: Double) = min(a, b); fun nat_math_max(a: Double, b: Double) = max(a, b); fun nat_math_hypot(a: Double, b: Double) = hypot(a, b)

fun sb_pad(s: String, w: Long, c: String, left: Boolean, center: Boolean): String {
    val n = sb_len(s); val pad = w - n; if (pad <= 0 || c.isEmpty()) return s
    val fill = { k: Long -> val cp = c.codePointAt(0); val sbd = StringBuilder(); for (i in 0 until k) sbd.appendCodePoint(cp); sbd.toString() }
    return if (center) fill(pad / 2) + s + fill(pad - pad / 2) else if (left) fill(pad) + s else s + fill(pad)
}
fun nat_text_pad_left(s: String, w: Long, c: String) = sb_pad(s, w, c, true, false)
fun nat_text_pad_right(s: String, w: Long, c: String) = sb_pad(s, w, c, false, false)
fun nat_text_center(s: String, w: Long, c: String) = sb_pad(s, w, c, false, true)
fun nat_text_trim_left(s: String) = s.trimStart(); fun nat_text_trim_right(s: String) = s.trimEnd()
fun nat_text_reverse(s: String): String = sb_iter(s).reversed().joinToString("")
fun nat_text_count(s: String, sub: String): Long { if (sub.isEmpty()) return 0L; var c = 0L; var i = s.indexOf(sub); while (i >= 0) { c++; i = s.indexOf(sub, i + sub.length) }; return c }
fun nat_text_index_of(s: String, sub: String, from: Long): Long {
    val start = s.offsetByCodePoints(0, min(max(from, 0L), sb_len(s)).toInt())
    val i = s.indexOf(sub, start); return if (i < 0) -1L else s.codePointCount(0, i).toLong()
}
fun nat_text_last_index_of(s: String, sub: String): Long { val i = s.lastIndexOf(sub); return if (i < 0) -1L else s.codePointCount(0, i).toLong() }
fun nat_text_lines(s: String): MutableList<String> = ArrayList(s.lines().let { if (it.isNotEmpty() && it.last().isEmpty()) it.dropLast(1) else it }.map { it.removeSuffix("\r") })
fun nat_text_words(s: String): MutableList<String> = ArrayList(s.trim().split(Regex("\\s+")).filter { it.isNotEmpty() })
fun nat_text_capitalize(s: String): String = if (s.isEmpty()) s else sb_iter(s).let { it[0].uppercase() + it.drop(1).joinToString("").lowercase() }
fun nat_text_title(s: String): String = s.split(" ").joinToString(" ") { nat_text_capitalize(it) }
fun nat_text_is_int(s: String) = s.trim().toLongOrNull() != null
fun nat_text_is_float(s: String) = s.trim().toDoubleOrNull()?.let { it.isFinite() } ?: false
fun nat_text_is_blank(s: String) = s.trim().isEmpty()
fun nat_text_is_alpha(s: String) = s.isNotEmpty() && s.all { it.isLetter() }
fun nat_text_is_digit(s: String) = s.isNotEmpty() && s.all { it in '0'..'9' }
fun nat_text_left(s: String, n: Long): String = sb_substr(s, 0, n)
fun nat_text_right(s: String, n: Long): String { val l = sb_len(s); return sb_substr(s, max(l - max(n, 0L), 0L), l) }
fun nat_text_strip_prefix(s: String, p: String) = s.removePrefix(p)
fun nat_text_strip_suffix(s: String, p: String) = s.removeSuffix(p)
fun nat_text_replace_first(s: String, f: String, t: String) = if (f.isEmpty()) s else s.replaceFirst(f, t)
fun nat_text_fixed(x: Double, d: Long): String = java.math.BigDecimal(x).setScale(min(max(d, 0L), 30L).toInt(), java.math.RoundingMode.HALF_EVEN).toPlainString()
fun nat_text_hex(n: Long): String = java.lang.Long.toHexString(n)
fun nat_text_bin(n: Long): String = java.lang.Long.toBinaryString(n)
fun nat_text_from_hex(s: String): Long = s.trim().removePrefix("0x").toLongOrNull(16) ?: throw SbError("'$s' no es un número hexadecimal")
fun nat_text_from_bin(s: String): Long = s.trim().removePrefix("0b").toLongOrNull(2) ?: throw SbError("'$s' no es un número binario")
fun nat_text_format(f: String, args: List<String>): String {
    val sbd = StringBuilder(); var i = 0; var k = 0
    while (i < f.length) {
        val c = f[i]
        if (c == '{' && i + 1 < f.length && f[i + 1] == '{') { sbd.append('{'); i += 2 }
        else if (c == '}' && i + 1 < f.length && f[i + 1] == '}') { sbd.append('}'); i += 2 }
        else if (c == '{' && i + 1 < f.length && f[i + 1] == '}') { if (k >= args.size) throw SbError("text.format: faltan argumentos para los {}"); sbd.append(args[k++]); i += 2 }
        else { sbd.append(c); i++ }
    }
    return sbd.toString()
}

fun nat_os_platform(): String { val n = System.getProperty("os.name").lowercase(); return if (n.contains("win")) "windows" else if (n.contains("mac")) "macos" else "linux" }
fun nat_os_cwd(): String = System.getProperty("user.dir")
val sb_env = HashMap<String, String>()
fun nat_os_env(n: String): String = sb_env[n] ?: System.getenv(n) ?: ""
fun nat_os_has_env(n: String): Boolean = sb_env.containsKey(n) || System.getenv(n) != null
fun nat_os_exit(c: Long): Nothing = sb_exit(c)
val sb_args = ArrayList<String>()
fun nat_os_args(): MutableList<String> = ArrayList(sb_args)

fun nat_time_millis(): Long = System.currentTimeMillis()
fun nat_time_now(): Double = System.currentTimeMillis() / 1000.0
fun nat_time_clock(): Double = System.nanoTime() / 1e9
fun nat_time_sleep(s: Double) { sb_flush(); Thread.sleep((s * 1000).toLong()) }

fun nat_fs_exists(p: String): Boolean = java.io.File(p).exists()
fun nat_fs_is_dir(p: String): Boolean = java.io.File(p).isDirectory

fun <K, V> sb_dict(vararg p: Pair<K, V>): MutableMap<K, V> { val m = LinkedHashMap<K, V>(); for ((k, v) in p) m[k] = v; return m }

// ---- time (resto) ----
fun sb_stamp(t: Double): java.time.Instant { if (!t.isFinite()) throw SbError("fecha no válida"); val s = Math.floor(t); return java.time.Instant.ofEpochSecond(s.toLong(), ((t - s) * 1e9).toLong()) }
fun sb_parts(d: java.time.ZonedDateTime): MutableList<Long> = mutableListOf(d.year.toLong(), d.monthValue.toLong(), d.dayOfMonth.toLong(), d.hour.toLong(), d.minute.toLong(), d.second.toLong(), d.dayOfWeek.value.toLong())
fun nat_time_local(t: Double) = sb_parts(sb_stamp(t).atZone(java.time.ZoneId.systemDefault()))
fun nat_time_utc(t: Double) = sb_parts(sb_stamp(t).atZone(java.time.ZoneOffset.UTC))
fun sb_strftime(d: java.time.ZonedDateTime, f: String): String {
    val o = StringBuilder(); var i = 0
    val en = java.util.Locale.ENGLISH
    while (i < f.length) {
        val c = f[i]
        if (c != '%') { o.append(c); i++; continue }
        i++; if (i >= f.length) throw SbError("formato de fecha no válido: '$f'")
        when (f[i]) {
            'Y' -> o.append(d.year); 'y' -> o.append("%02d".format(d.year % 100)); 'm' -> o.append("%02d".format(d.monthValue))
            'd' -> o.append("%02d".format(d.dayOfMonth)); 'e' -> o.append("%2d".format(d.dayOfMonth)); 'H' -> o.append("%02d".format(d.hour))
            'M' -> o.append("%02d".format(d.minute)); 'S' -> o.append("%02d".format(d.second)); 'j' -> o.append("%03d".format(d.dayOfYear))
            'I' -> o.append("%02d".format(if (d.hour % 12 == 0) 12 else d.hour % 12)); 'p' -> o.append(if (d.hour < 12) "AM" else "PM")
            'a' -> o.append(d.dayOfWeek.getDisplayName(java.time.format.TextStyle.SHORT, en)); 'A' -> o.append(d.dayOfWeek.getDisplayName(java.time.format.TextStyle.FULL, en))
            'b' -> o.append(d.month.getDisplayName(java.time.format.TextStyle.SHORT, en)); 'B' -> o.append(d.month.getDisplayName(java.time.format.TextStyle.FULL, en))
            'F' -> o.append("%04d-%02d-%02d".format(d.year, d.monthValue, d.dayOfMonth)); 'T' -> o.append("%02d:%02d:%02d".format(d.hour, d.minute, d.second))
            'u' -> o.append(d.dayOfWeek.value); '%' -> o.append('%')
            else -> throw SbError("formato de fecha no válido: '$f'")
        }
        i++
    }
    return o.toString()
}
fun nat_time_format(t: Double, f: String) = sb_strftime(sb_stamp(t).atZone(java.time.ZoneId.systemDefault()), f)
fun nat_time_format_utc(t: Double, f: String) = sb_strftime(sb_stamp(t).atZone(java.time.ZoneOffset.UTC), f)
fun sb_make(y: Long, mo: Long, d: Long, h: Long, mi: Long, s: Long, z: java.time.ZoneId): Double {
    try { return java.time.ZonedDateTime.of(java.time.LocalDateTime.of(y.toInt(), mo.toInt(), d.toInt(), h.toInt(), mi.toInt(), s.toInt()), z).toEpochSecond().toDouble() }
    catch (e: java.time.DateTimeException) { throw SbError("fecha u hora no válida") }
}
fun nat_time_make(y: Long, mo: Long, d: Long, h: Long, mi: Long, s: Long) = sb_make(y, mo, d, h, mi, s, java.time.ZoneId.systemDefault())
fun nat_time_make_utc(y: Long, mo: Long, d: Long, h: Long, mi: Long, s: Long) = sb_make(y, mo, d, h, mi, s, java.time.ZoneOffset.UTC)

// ---- re ----
fun sb_rxmsg(m: String): String = when {
    m.startsWith("Unclosed group") -> "unclosed group"
    m.startsWith("Unclosed character class") -> "unclosed character class"
    m.startsWith("Unmatched closing") -> "unopened group"
    m.startsWith("Dangling meta") -> "repetition operator missing expression"
    m.startsWith("Illegal repetition") -> "repetition operator missing expression"
    else -> m.lowercase()
}
fun sb_rx(p: String): Regex = try { Regex(p) } catch (e: Exception) { throw SbError("expresión regular no válida '" + p + "': error: " + sb_rxmsg((e.message ?: "").lines().first())) }
fun nat_re_is_match(p: String, s: String): Boolean = sb_rx(p).containsMatchIn(s)
fun nat_re_pos(p: String, s: String): Long { val m = sb_rx(p).find(s) ?: return -1L; return s.codePointCount(0, m.range.first).toLong() }
fun nat_re_find(p: String, s: String): String = sb_rx(p).find(s)?.value ?: ""
fun nat_re_groups(p: String, s: String): MutableList<String> { val m = sb_rx(p).find(s) ?: return mutableListOf(); return m.groups.map { it?.value ?: "" }.toMutableList() }
fun nat_re_find_all(p: String, s: String): MutableList<String> = sb_rx(p).findAll(s).map { it.value }.toMutableList()
fun sb_rrepl(r: String): String = r.replace("\\", "\\\\")
fun nat_re_replace(p: String, s: String, r: String): String = sb_rx(p).replace(s, r)
fun nat_re_replace_first(p: String, s: String, r: String): String = sb_rx(p).replaceFirst(s, r)
fun nat_re_split(p: String, s: String): MutableList<String> = sb_rx(p).split(s).toMutableList()
fun nat_re_escape(s: String): String { val o = StringBuilder(); for (c in s) { if ("\\.+*?()|[]{}^$#&-~ ".indexOf(c) >= 0) o.append('\\'); o.append(c) }; return o.toString() }

// ---- text / os / net (resto) ----
fun nat_text_base64(s: String): String = java.util.Base64.getEncoder().encodeToString(s.toByteArray(Charsets.UTF_8))
fun nat_text_from_base64(s: String): String = try { String(java.util.Base64.getDecoder().decode(s.trim()), Charsets.UTF_8) } catch (e: Exception) { throw SbError("base64 no válido") }
fun nat_net_encode(s: String): String { val o = StringBuilder(); for (b in s.toByteArray(Charsets.UTF_8)) { val c = b.toInt() and 0xff; if (c.toChar().isLetterOrDigit() && c < 128 || "-_.~".indexOf(c.toChar()) >= 0) o.append(c.toChar()) else o.append("%%%02X".format(c)) }; return o.toString() }
fun nat_os_set_env(n: String, v: String) { if (n.isEmpty() || n.contains('=') || n.contains('\u0000') || v.contains('\u0000')) throw SbError("nombre de variable no válido"); sb_env[n] = v }
fun nat_os_run(c: String): Long { sb_flush(); val w = System.getProperty("os.name").lowercase().contains("win"); val pb = ProcessBuilder(if (w) listOf("cmd", "/c", c) else listOf("sh", "-c", c)).inheritIO(); pb.environment().putAll(sb_env); return pb.start().waitFor().toLong() }
fun nat_os_output(c: String): String { val w = System.getProperty("os.name").lowercase().contains("win"); val pb = ProcessBuilder(if (w) listOf("cmd", "/c", c) else listOf("sh", "-c", c)); pb.environment().putAll(sb_env); pb.redirectError(ProcessBuilder.Redirect.INHERIT); val p = pb.start(); p.outputStream.close(); val t = p.inputStream.readBytes().toString(Charsets.UTF_8); p.waitFor(); return t }

// ---- fs ----
fun sb_ioerr(what: String, p: String, e: Exception): SbError {
    val why = when (e) { is java.io.FileNotFoundException, is java.nio.file.NoSuchFileException -> if ((e.message ?: "").contains("denied", true) || (e.message ?: "").contains("Permission", true)) "permiso denegado" else "no existe"
        is java.nio.file.AccessDeniedException -> "permiso denegado"; is java.nio.file.FileAlreadyExistsException -> "ya existe"; else -> e.message ?: "error" }
    return SbError("no puedo $what '$p': $why")
}
fun sb_rd(p: String): ByteArray { try { return java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(p)) } catch (e: Exception) { throw sb_ioerr("leer", p, e) } }
fun nat_fs_read(p: String): String = String(sb_rd(p), Charsets.UTF_8)
fun nat_fs_lines(p: String): MutableList<String> = nat_fs_read(p).lines().toMutableList().also { if (it.isNotEmpty() && it.last().isEmpty()) it.removeAt(it.size - 1) }
fun nat_fs_write(p: String, t: String) { try { java.nio.file.Files.write(java.nio.file.Paths.get(p), t.toByteArray(Charsets.UTF_8)) } catch (e: Exception) { throw sb_ioerr("escribir", p, e) } }
fun nat_fs_append(p: String, t: String) { try { java.nio.file.Files.write(java.nio.file.Paths.get(p), t.toByteArray(Charsets.UTF_8), java.nio.file.StandardOpenOption.CREATE, java.nio.file.StandardOpenOption.APPEND) } catch (e: Exception) { throw sb_ioerr("escribir", p, e) } }
fun nat_fs_size(p: String): Long { try { return java.nio.file.Files.size(java.nio.file.Paths.get(p)) } catch (e: Exception) { throw sb_ioerr("leer", p, e) } }
fun nat_fs_remove(p: String) { try { java.nio.file.Files.delete(java.nio.file.Paths.get(p)) } catch (e: Exception) { throw sb_ioerr("borrar", p, e) } }
fun nat_fs_mkdir(p: String) { try { java.nio.file.Files.createDirectories(java.nio.file.Paths.get(p)) } catch (e: Exception) { throw sb_ioerr("crear la carpeta", p, e) } }
fun nat_fs_list(p: String): MutableList<String> { try { java.nio.file.Files.list(java.nio.file.Paths.get(p)).use { st -> return st.map { it.fileName.toString() }.sorted().toList().toMutableList() } } catch (e: Exception) { throw sb_ioerr("listar", p, e) } }
fun nat_os_chdir(p: String) { if (!java.io.File(p).isDirectory) throw SbError("no puedo entrar en '$p': no existe"); System.setProperty("user.dir", java.io.File(p).absolutePath) }
val sb_lineNames = HashMap<Int, String>()
fun sb_at(l: Int): String = sb_lineNames[l] ?: "línea $l"

// ---- json ----
class SbJ(val v: Any?) {
    override fun equals(other: Any?) = other is SbJ && other.v == v
    override fun hashCode() = v.hashCode()
    fun kind(): String = when (v) { null -> "null"; is Boolean -> "bool"; is Long, is Double -> "number"; is String -> "string"; is List<*> -> "array"; else -> "object" }
}
@Suppress("UNCHECKED_CAST") fun sb_jmap(j: SbJ) = j.v as Map<String, SbJ>
@Suppress("UNCHECKED_CAST") fun sb_jlist(j: SbJ) = j.v as List<SbJ>
class SbJP(val s: String) {
    var i = 0; var depth = 0
    fun err(m: String): Nothing {
        var line = 1; var col = 1; var k = 0
        while (k < i && k < s.length) { if (s[k] == '\n') { line++; col = 1 } else col++; k++ }
        throw SbError("JSON no válido (texto: línea $line, columna $col): $m")
    }
    fun ws() { while (i < s.length && (s[i] == ' ' || s[i] == '\t' || s[i] == '\n' || s[i] == '\r')) i++ }
    fun lit(w: String, v: Any?): SbJ { if (s.startsWith(w, i)) { i += w.length; return SbJ(v) }; err("valor no reconocido") }
    fun value(): SbJ {
        ws(); if (i >= s.length) err("el texto termina antes de tiempo")
        when (s[i]) {
            'n' -> return lit("null", null); 't' -> return lit("true", true); 'f' -> return lit("false", false)
            '"' -> return SbJ(str())
            '[' -> {
                if (++depth > 512) err("demasiado anidado"); i++
                val v = ArrayList<SbJ>(); ws()
                if (i < s.length && s[i] == ']') { i++; depth--; return SbJ(v) }
                while (true) { v.add(value()); ws(); if (i < s.length && s[i] == ',') i++ else if (i < s.length && s[i] == ']') { i++; break } else err("se esperaba ',' o ']'") }
                depth--; return SbJ(v)
            }
            '{' -> {
                if (++depth > 512) err("demasiado anidado"); i++
                val o = LinkedHashMap<String, SbJ>(); ws()
                if (i < s.length && s[i] == '}') { i++; depth--; return SbJ(o) }
                while (true) {
                    ws(); if (i >= s.length || s[i] != '"') err("se esperaba el nombre de una clave entre comillas")
                    val k = str(); ws(); if (i >= s.length || s[i] != ':') err("se esperaba ':'"); i++
                    o[k] = value(); ws()
                    if (i < s.length && s[i] == ',') i++ else if (i < s.length && s[i] == '}') { i++; break } else err("se esperaba ',' o '}'")
                }
                depth--; return SbJ(o)
            }
            else -> if (s[i] == '-' || s[i] in '0'..'9') return num() else err("valor no reconocido")
        }
    }
    fun num(): SbJ {
        val st = i; var fl = false
        if (s[i] == '-') i++
        while (i < s.length) { val c = s[i]; if (c in '0'..'9') {} else if (c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') fl = true else break; i++ }
        val t = s.substring(st, i)
        if (!fl) { t.toLongOrNull()?.let { return SbJ(it) } }
        val d = t.toDoubleOrNull(); if (d != null && d.isFinite()) return SbJ(d)
        i = st; err("número no válido")
    }
    fun hex4(): Int { if (i + 4 > s.length) err("secuencia \\u incompleta"); val n = s.substring(i, i + 4).toIntOrNull(16) ?: err("secuencia \\u no válida"); i += 4; return n }
    fun str(): String {
        i++; val o = StringBuilder()
        while (true) {
            if (i >= s.length) err("texto sin cerrar (falta '\"')")
            val c = s[i++]
            if (c == '"') break
            if (c == '\\') {
                if (i >= s.length) err("texto sin cerrar")
                when (val e = s[i++]) {
                    '"' -> o.append('"'); '\\' -> o.append('\\'); '/' -> o.append('/'); 'b' -> o.append('\b'); 'f' -> o.append('\u000c')
                    'n' -> o.append('\n'); 'r' -> o.append('\r'); 't' -> o.append('\t')
                    'u' -> o.append(hex4().toChar())
                    else -> { i--; err("escape no válido en el texto") }
                }
            } else if (c < ' ') { i--; err("carácter de control sin escapar en el texto") } else o.append(c)
        }
        return o.toString()
    }
}
fun sb_jesc(s: String, o: StringBuilder) {
    o.append('"')
    for (c in s) when (c) { '"' -> o.append("\\\""); '\\' -> o.append("\\\\"); '\n' -> o.append("\\n"); '\r' -> o.append("\\r"); '\t' -> o.append("\\t"); '\b' -> o.append("\\b"); '\u000c' -> o.append("\\f")
        else -> if (c < ' ') o.append("\\u%04x".format(c.code)) else o.append(c) }
    o.append('"')
}
fun sb_jw(j: SbJ, pretty: Boolean, ind: Int, o: StringBuilder) {
    fun nl(n: Int) { if (pretty) { o.append('\n'); repeat(n) { o.append("  ") } } }
    when (val v = j.v) {
        null -> o.append("null"); is Boolean -> o.append(v.toString()); is Long -> o.append(v.toString())
        is Double -> o.append(if (v == Math.floor(v) && Math.abs(v) < 1e15) "%.1f".format(v) else java.math.BigDecimal(java.lang.Double.toString(v)).toPlainString().let { if (v.toString().contains('E')) v.toString() else it })
        is String -> sb_jesc(v, o)
        is List<*> -> if (v.isEmpty()) o.append("[]") else { o.append('['); var f = true; for (x in v) { if (!f) o.append(','); f = false; nl(ind + 1); sb_jw(x as SbJ, pretty, ind + 1, o) }; nl(ind); o.append(']') }
        is Map<*, *> -> if (v.isEmpty()) o.append("{}") else { o.append('{'); var f = true; for ((k, x) in v) { if (!f) o.append(','); f = false; nl(ind + 1); sb_jesc(k as String, o); o.append(':'); if (pretty) o.append(' '); sb_jw(x as SbJ, pretty, ind + 1, o) }; nl(ind); o.append('}') }
    }
}
fun sb_jtext(j: SbJ, pretty: Boolean = false): String { val o = StringBuilder(); sb_jw(j, pretty, 0, o); return o.toString() }
fun sb_jof(v: Any?): SbJ = when (v) {
    null, Unit -> SbJ(null); is Long -> SbJ(v); is Boolean -> SbJ(v); is String -> SbJ(v)
    is Double -> { if (!v.isFinite()) throw SbError("json: NaN e infinito no existen en JSON"); SbJ(v) }
    is SbJ -> v
    is List<*> -> SbJ(v.map { sb_jof(it) })
    is Map<*, *> -> { val o = LinkedHashMap<String, SbJ>(); for ((k, x) in v) o[when (k) { is String -> k; is Long -> k.toString(); else -> throw SbError("json: clave no válida") }] = sb_jof(x); SbJ(o) }
    is SbStruct -> { val o = LinkedHashMap<String, SbJ>(); for ((k, x) in v.sbFields()) o[k] = sb_jof(x); SbJ(o) }
    else -> throw SbError("json: una función no se puede convertir")
}
fun sb_idx(j: SbJ, k: Any?): SbJ {
    val v = j.v
    if (v is Map<*, *> && k is String) return sb_jmap(j)[k] ?: throw SbError("la clave \"$k\" no existe en el objeto JSON")
    if (v is List<*> && k is Long) { if (k < 0 || k >= v.size) throw SbError("índice $k fuera de rango (len ${v.size})"); return v[k.toInt()] as SbJ }
    throw SbError("un ${j.kind()} JSON no se puede indexar con un " + (if (k is String) "texto" else "número"))
}
fun sb_iter(j: SbJ): List<SbJ> = when (j.v) { is List<*> -> sb_jlist(j).toList(); is Map<*, *> -> sb_jmap(j).values.toList(); else -> throw SbError("no se puede recorrer un ${j.kind()} JSON") }
fun sb_len(j: SbJ): Long = nat_json_len(j)
fun nat_json_parse(t: String): SbJ { val p = SbJP(t); val v = p.value(); p.ws(); if (p.i < t.length) p.err("hay texto después del valor"); return v }
fun nat_json_encode(x: Any?): String = sb_jtext(sb_jof(x))
fun nat_json_pretty(x: Any?): String = sb_jtext(sb_jof(x), true)
fun nat_json_of(x: Any?): SbJ = sb_jof(x)
fun nat_json_kind(j: SbJ): String = j.kind()
fun nat_json_len(j: SbJ): Long = when (val v = j.v) { is List<*> -> v.size.toLong(); is Map<*, *> -> v.size.toLong(); is String -> v.codePointCount(0, v.length).toLong(); else -> throw SbError("json.len: un ${j.kind()} no tiene longitud") }
fun nat_json_keys(j: SbJ): MutableList<String> = if (j.v is Map<*, *>) ArrayList(sb_jmap(j).keys) else throw SbError("json.keys: se esperaba un object y es un ${j.kind()}")
fun nat_json_items(j: SbJ): MutableList<SbJ> = when (j.v) { is List<*> -> ArrayList(sb_jlist(j)); is Map<*, *> -> ArrayList(sb_jmap(j).values); else -> throw SbError("json.items: se esperaba un array u object y es un ${j.kind()}") }
fun nat_json_has(j: SbJ, k: String): Boolean = j.v is Map<*, *> && sb_jmap(j).containsKey(k)
fun nat_json_get(j: SbJ, k: String): SbJ = if (j.v is Map<*, *>) (sb_jmap(j)[k] ?: SbJ(null)) else SbJ(null)
fun nat_json_to_str(j: SbJ): String = if (j.v is String) j.v else sb_jtext(j)
fun nat_json_to_int(j: SbJ): Long = when (val v = j.v) { is Long -> v; is Double -> if (v == Math.floor(v) && Math.abs(v) < 9.2e18) v.toLong() else throw SbError("json.to_int: no es un entero (tiene decimales)"); else -> throw SbError("json.to_int: no es un entero (es un ${j.kind()})") }
fun nat_json_to_float(j: SbJ): Double = when (val v = j.v) { is Long -> v.toDouble(); is Double -> v; else -> throw SbError("json.to_float: no es un número (es un ${j.kind()})") }
fun nat_json_to_bool(j: SbJ): Boolean = (j.v as? Boolean) ?: throw SbError("json.to_bool: no es un bool (es un ${j.kind()})")
fun nat_json_set(j: SbJ, k: String, x: SbJ): SbJ { val o = when (j.v) { is Map<*, *> -> LinkedHashMap(sb_jmap(j)); null -> LinkedHashMap(); else -> throw SbError("json.set: se esperaba un object y es un ${j.kind()}") }; o[k] = x; return SbJ(o) }
fun nat_json_push(j: SbJ, x: SbJ): SbJ { val a = when (j.v) { is List<*> -> ArrayList(sb_jlist(j)); null -> ArrayList(); else -> throw SbError("json.push: se esperaba un array y es un ${j.kind()}") }; a.add(x); return SbJ(a) }
fun nat_json_read(p: String): SbJ { val t = String(sb_rd(p), Charsets.UTF_8); try { return nat_json_parse(t) } catch (e: SbError) { throw SbError("$p: ${e.message}") } }
fun nat_json_write(p: String, x: Any?) { try { java.nio.file.Files.write(java.nio.file.Paths.get(p), (sb_jtext(sb_jof(x), true) + "\n").toByteArray(Charsets.UTF_8)) } catch (e: Exception) { throw SbError("no puedo escribir '$p': ${e.message}") } }

// ---- xml: cada elemento es {"name", "attrs", "text", "children"} ----
class SbXP(val s: String) {
    var i = 0; var depth = 0
    fun err(m: String): Nothing {
        var line = 1; var col = 1; var k = 0
        while (k < i && k < s.length) { if (s[k] == '\n') { line++; col = 1 } else if (!Character.isLowSurrogate(s[k])) col++; k++ }
        throw SbError("XML no válido (texto: línea $line, columna $col): $m")
    }
    fun starts(w: String) = s.startsWith(w, i)
    fun end() = i >= s.length
    fun cur(): Char = if (i < s.length) s[i] else '\u0000'
    fun ws() { while (i < s.length && (s[i] == ' ' || s[i] == '\t' || s[i] == '\n' || s[i] == '\r' || s[i] == '\u000c')) i++ }
    fun skipTo(e: String, what: String) { val p = s.indexOf(e, i); if (p < 0) err("$what sin cerrar"); i = p + e.length }
    private fun isName(c: Char) = c.code >= 128 || c.isLetterOrDigit() || c == '_' || c == ':' || c == '-' || c == '.'
    fun name(): String { val st = i; while (i < s.length && isName(s[i])) i++; if (st == i) err("se esperaba un nombre"); return s.substring(st, i) }
    fun entities(t: String): String {
        if (t.indexOf('&') < 0) return t
        val o = StringBuilder(); var from = 0
        while (true) {
            val p = t.indexOf('&', from); if (p < 0) break
            o.append(t, from, p)
            val q = t.indexOf(';', p + 1); if (q < 0) err("'&' sin ';' (usa &amp;)")
            val ent = t.substring(p + 1, q)
            when (ent) {
                "lt" -> o.append('<'); "gt" -> o.append('>'); "amp" -> o.append('&'); "quot" -> o.append('"'); "apos" -> o.append('\'')
                else -> {
                    if (!ent.startsWith("#")) err("entidad desconocida '&$ent;'")
                    val n = if (ent.startsWith("#x") || ent.startsWith("#X")) ent.substring(2).toIntOrNull(16) else ent.substring(1).toIntOrNull()
                    if (n != null && n in 0..0x10FFFF && n !in 0xD800..0xDFFF) o.appendCodePoint(n) else o.append('�')
                }
            }
            from = q + 1
        }
        o.append(t, from, t.length)
        return o.toString()
    }
    private fun make(name: String, attrs: LinkedHashMap<String, SbJ>, text: String, kids: List<SbJ>): SbJ {
        val o = LinkedHashMap<String, SbJ>()
        o["name"] = SbJ(name); o["attrs"] = SbJ(attrs); o["text"] = SbJ(text); o["children"] = SbJ(kids)
        return SbJ(o)
    }
    fun element(): SbJ {
        if (++depth > 512) err("demasiado anidado")
        i++
        val name = name()
        val attrs = LinkedHashMap<String, SbJ>()
        while (true) {
            ws()
            if (end()) err("etiqueta sin cerrar")
            if (cur() == '/') { if (!starts("/>")) err("se esperaba '>' tras '/'"); i += 2; depth--; return make(name, attrs, "", ArrayList()) }
            if (cur() == '>') { i++; break }
            val k = name(); ws()
            if (cur() != '=') err("se esperaba '=' después del atributo")
            i++; ws()
            val q = cur(); if (q != '"' && q != '\'') err("el valor del atributo va entre comillas")
            i++; val st = i
            while (!end() && s[i] != q) i++
            if (end()) err("atributo sin cerrar")
            val v = entities(s.substring(st, i)); i++
            if (attrs.containsKey(k)) err("atributo '$k' repetido")
            attrs[k] = SbJ(v)
        }
        val text = StringBuilder(); val kids = ArrayList<SbJ>()
        while (true) {
            if (end()) err("falta cerrar <$name>")
            if (starts("</")) {
                i += 2; val close = name(); ws()
                if (cur() != '>') err("se esperaba '>'")
                i++
                if (close != name) err("</$close> no coincide con <$name>")
                break
            } else if (starts("<!--")) { i += 4; skipTo("-->", "comentario") }
            else if (starts("<![CDATA[")) { i += 9; val st = i; skipTo("]]>", "CDATA"); text.append(s, st, i - 3) }
            else if (starts("<?")) { i += 2; skipTo("?>", "instrucción") }
            else if (cur() == '<') kids.add(element())
            else { val st = i; while (!end() && s[i] != '<') i++; text.append(entities(s.substring(st, i))) }
        }
        depth--
        return make(name, attrs, text.toString().trim(), kids)
    }
}
fun nat_xml_parse(t: String): SbJ {
    val p = SbXP(t)
    if (t.startsWith("﻿")) p.i = 1
    while (true) {
        p.ws()
        if (p.starts("<?")) { p.i += 2; p.skipTo("?>", "instrucción") }
        else if (p.starts("<!--")) { p.i += 4; p.skipTo("-->", "comentario") }
        else if (p.starts("<!")) {
            var depth = 0
            while (!p.end()) { val c = p.cur(); if (c == '[') depth++ else if (c == ']') depth-- else if (c == '>' && depth <= 0) break; p.i++ }
            if (p.end()) p.err("DOCTYPE sin cerrar")
            p.i++
        } else break
    }
    if (p.cur() != '<') p.err("se esperaba un elemento raíz '<...>'")
    val root = p.element()
    while (true) { p.ws(); if (p.starts("<!--")) { p.i += 4; p.skipTo("-->", "comentario") } else if (p.starts("<?")) { p.i += 2; p.skipTo("?>", "instrucción") } else break }
    if (!p.end()) p.err("hay texto después del elemento raíz")
    return root
}
fun nat_xml_read(p: String): SbJ { val t = String(sb_rd(p), Charsets.UTF_8); try { return nat_xml_parse(t) } catch (e: SbError) { throw SbError("$p: ${e.message}") } }
fun sb_xesc(s: String, attr: Boolean): String { val r = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"); return if (attr) r.replace("\"", "&quot;") else r }
fun sb_xw(v: SbJ, pretty: Boolean, ind: Int, o: StringBuilder) {
    val name = nat_json_get(v, "name").v as? String ?: throw SbError("xml.encode: cada elemento necesita un \"name\" de texto")
    fun pad(n: Int) { if (pretty) repeat(n) { o.append("  ") } }
    fun nl() { if (pretty) o.append('\n') }
    pad(ind); o.append('<').append(name)
    val at = nat_json_get(v, "attrs")
    if (at.v is Map<*, *>) for ((k, x) in sb_jmap(at)) o.append(' ').append(k).append("=\"").append(sb_xesc(nat_json_to_str(x), true)).append('"')
    val text = nat_json_get(v, "text").v as? String ?: ""
    val ch = nat_json_get(v, "children")
    val kids = if (ch.v is List<*>) sb_jlist(ch) else emptyList()
    if (text.isEmpty() && kids.isEmpty()) { o.append("/>"); nl(); return }
    o.append('>')
    if (kids.isEmpty()) o.append(sb_xesc(text, false))
    else {
        nl()
        if (text.isNotEmpty()) { pad(ind + 1); o.append(sb_xesc(text, false)); nl() }
        for (k in kids) sb_xw(k, pretty, ind + 1, o)
        pad(ind)
    }
    o.append("</").append(name).append('>'); nl()
}
fun nat_xml_encode(j: SbJ): String { val o = StringBuilder(); sb_xw(j, false, 0, o); return o.toString() }
fun nat_xml_pretty(j: SbJ): String { val o = StringBuilder(); sb_xw(j, true, 0, o); return o.toString() }
fun nat_xml_write(p: String, j: SbJ) { try { java.nio.file.Files.write(java.nio.file.Paths.get(p), ("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" + nat_xml_pretty(j)).toByteArray(Charsets.UTF_8)) } catch (e: Exception) { throw SbError("no puedo escribir '$p': ${e.message}") } }

// ---- net: HTTP ----
var sb_net_timeout = 30L
fun nat_net_timeout(n: Long) { sb_net_timeout = Math.max(1L, n) }
fun sb_http(url: String, method: String, headers: Map<String, String>, body: String?): java.net.HttpURLConnection {
    try {
        if (!url.startsWith("http://") && !url.startsWith("https://")) throw java.net.MalformedURLException()
        val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
        c.requestMethod = method; c.connectTimeout = (sb_net_timeout * 1000).toInt(); c.readTimeout = (sb_net_timeout * 1000).toInt()
        c.setRequestProperty("User-Agent", "spk/0.1")
        for ((k, v) in headers) c.setRequestProperty(k, v)
        if (body != null) { c.doOutput = true; c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) } }
        c.responseCode
        return c
    } catch (e: java.net.MalformedURLException) { throw SbError("no puedo acceder a '$url': dirección no válida (usa http:// o https://)")
    } catch (e: java.net.UnknownHostException) { throw SbError("no puedo acceder a '$url': no encuentro el servidor (¿hay conexión?)")
    } catch (e: java.net.SocketTimeoutException) { throw SbError("no puedo acceder a '$url': tiempo de espera agotado")
    } catch (e: java.net.ConnectException) { throw SbError("no puedo acceder a '$url': no puedo conectar")
    } catch (e: java.io.IOException) { throw SbError("no puedo acceder a '$url': ${e.message}") }
}
fun sb_http_ok(url: String, c: java.net.HttpURLConnection): java.net.HttpURLConnection { if (c.responseCode >= 400) throw SbError("'$url' respondió con error HTTP ${c.responseCode}"); return c }
fun nat_net_get(u: String): String = String(sb_http_ok(u, sb_http(u, "GET", mapOf(), null)).inputStream.readBytes(), Charsets.UTF_8)
fun nat_net_get_h(u: String, h: String): String {
    val i = h.indexOf(':'); if (i < 0) throw SbError("net.get_h: la cabecera debe ser 'Nombre: valor'")
    return String(sb_http_ok(u, sb_http(u, "GET", mapOf(h.substring(0, i).trim() to h.substring(i + 1).trim()), null)).inputStream.readBytes(), Charsets.UTF_8)
}
fun nat_net_post(u: String, body: String, ct: String): String = String(sb_http_ok(u, sb_http(u, "POST", mapOf("Content-Type" to (if (ct.isEmpty()) "text/plain; charset=utf-8" else ct)), body)).inputStream.readBytes(), Charsets.UTF_8)
fun nat_net_status(u: String): Long = sb_http(u, "GET", mapOf(), null).responseCode.toLong()
fun nat_net_download(u: String, p: String): Long { val b = sb_http_ok(u, sb_http(u, "GET", mapOf(), null)).inputStream.readBytes(); try { java.nio.file.Files.write(java.nio.file.Paths.get(p), b) } catch (e: Exception) { throw sb_ioerr("escribir", p, e) }; return b.size.toLong() }

// ---- net: sockets TCP con manejador entero ----
class SbConn(val sock: java.net.Socket?, val server: java.net.ServerSocket?) {
    val buf = java.io.ByteArrayOutputStream(); var pos = 0; var eof = false
    val pending = ArrayList<java.net.Socket>()
    fun avail() = buf.size() - pos
}
val sb_conns = HashMap<Long, SbConn>(); var sb_next = 1L
fun sb_addc(c: SbConn): Long { val id = sb_next++; sb_conns[id] = c; return id }
fun sb_conn(h: Long): SbConn = sb_conns[h] ?: throw SbError("la conexión $h no existe o ya está cerrada")
fun sb_ioe(what: String, e: Exception): SbError {
    val why = when (e) {
        is java.net.SocketTimeoutException -> "tiempo de espera agotado"
        is java.net.ConnectException -> "conexión rechazada (¿está el servidor en marcha?)"
        is java.net.BindException -> "el puerto ya está en uso"
        is java.net.SocketException -> if ((e.message ?: "").contains("reset", true) || (e.message ?: "").contains("closed", true) || (e.message ?: "").contains("pipe", true) || (e.message ?: "").contains("abort", true)) "la conexión se ha cerrado" else (e.message ?: "error")
        else -> e.message ?: "error" }
    return SbError("$what: $why")
}
fun nat_net_connect(host: String, port: Long): Long {
    val addr = "$host:$port"
    val ips = try { java.net.InetAddress.getAllByName(host) } catch (e: Exception) { throw SbError("no encuentro '$host': ${e.message}") }
    var last: Exception? = null
    for (ip in ips) { try { val s = java.net.Socket(); s.connect(java.net.InetSocketAddress(ip, port.toInt()), 10000); s.tcpNoDelay = true; return sb_addc(SbConn(s, null)) } catch (e: Exception) { last = e } }
    throw sb_ioe("no puedo conectar con $addr", last ?: java.io.IOException("no existe"))
}
fun nat_net_listen(port: Long): Long {
    if (port < 0 || port > 65535) throw SbError("puerto $port no válido (0 a 65535)")
    try { return sb_addc(SbConn(null, java.net.ServerSocket(port.toInt()))) } catch (e: Exception) { throw sb_ioe("no puedo escuchar en el puerto $port", e) }
}
fun nat_net_accept(h: Long): Long {
    val c = sb_conn(h); val sv = c.server ?: throw SbError("accept necesita un servidor creado con net.listen")
    if (c.pending.isNotEmpty()) { val s = c.pending.removeAt(c.pending.size - 1); s.tcpNoDelay = true; return sb_addc(SbConn(s, null)) }
    try { sb_flush(); val s = sv.accept(); s.tcpNoDelay = true; return sb_addc(SbConn(s, null)) } catch (e: Exception) { throw sb_ioe("accept", e) }
}
fun sb_fill(c: SbConn, max: Int): Boolean {   // lee algo del socket al buffer; false si eof
    val s = c.sock ?: throw SbError("no se puede leer de un servidor: usa accept")
    val tmp = ByteArray(Math.max(max, 1))
    val n = try { s.getInputStream().read(tmp) } catch (e: Exception) { throw sb_ioe("error leyendo", e) }
    if (n < 0) { c.eof = true; return false }
    c.buf.write(tmp, 0, n); return true
}
fun sb_take(c: SbConn, n: Int): ByteArray { val all = c.buf.toByteArray(); val k = Math.min(n, all.size - c.pos); val r = all.copyOfRange(c.pos, c.pos + k); c.pos += k; if (c.pos == all.size) { c.buf.reset(); c.pos = 0 }; return r }
fun sb_raw(c: SbConn, max: Long): ByteArray { val m = Math.min(Math.max(max, 1L), 1L shl 24).toInt(); if (c.avail() == 0) { if (!sb_fill(c, m)) return ByteArray(0) }; return sb_take(c, m) }
fun nat_net_recv(h: Long, max: Long): String = String(sb_raw(sb_conn(h), max), Charsets.UTF_8)
fun nat_net_recv_bytes(h: Long, max: Long): MutableList<Long> = sb_raw(sb_conn(h), max).map { (it.toInt() and 0xff).toLong() }.toMutableList()
fun nat_net_recv_line(h: Long): String {
    val c = sb_conn(h)
    while (true) {
        val all = c.buf.toByteArray(); var p = -1
        for (i in c.pos until all.size) if (all[i] == '\n'.code.toByte()) { p = i; break }
        if (p >= 0) { var line = all.copyOfRange(c.pos, p); c.pos = p + 1; if (c.pos == all.size) { c.buf.reset(); c.pos = 0 }; if (line.isNotEmpty() && line.last() == '\r'.code.toByte()) line = line.copyOf(line.size - 1); return String(line, Charsets.UTF_8) }
        if (!sb_fill(c, 4096)) { return String(sb_take(c, Int.MAX_VALUE), Charsets.UTF_8) }
    }
}
fun sb_send(h: Long, d: ByteArray) { val c = sb_conn(h); val s = c.sock ?: throw SbError("no se puede enviar por un servidor: usa accept"); try { s.getOutputStream().write(d); s.getOutputStream().flush() } catch (e: Exception) { throw sb_ioe("error enviando", e) } }
fun nat_net_send(h: Long, t: String) { sb_send(h, t.toByteArray(Charsets.UTF_8)) }
fun nat_net_send_bytes(h: Long, b: List<Long>) { sb_send(h, ByteArray(b.size) { i -> val v = b[i]; if (v < 0 || v > 255) throw SbError("los bytes deben ser int entre 0 y 255"); v.toByte() }) }
fun nat_net_eof(h: Long): Boolean { val c = sb_conn(h); return c.eof && c.avail() == 0 }
fun nat_net_timeout_conn(h: Long, ms: Long) { val c = sb_conn(h); val s = c.sock ?: throw SbError("un servidor (listen) no admite timeout; usa uno en la conexión"); s.soTimeout = if (ms <= 0) 0 else ms.toInt() }
fun nat_net_close(h: Long) { val c = sb_conns.remove(h) ?: return; try { c.sock?.close(); c.server?.close(); c.pending.forEach { it.close() } } catch (e: Exception) {} }
fun nat_net_port(h: Long): Long { val c = sb_conn(h); return (c.server?.localPort ?: c.sock?.localPort ?: 0).toLong() }
fun nat_net_peer(h: Long): String { val c = sb_conn(h); val s = c.sock ?: throw SbError("peer necesita una conexión"); return (s.remoteSocketAddress as java.net.InetSocketAddress).let { it.address.hostAddress + ":" + it.port } }
fun nat_net_ready(h: Long, ms: Long): Boolean {
    val c = sb_conn(h); val end = System.currentTimeMillis() + Math.max(ms, 0L)
    while (true) {
        if (c.avail() > 0 || c.eof || c.pending.isNotEmpty()) return true
        if (c.server != null) { val old = c.server.soTimeout; try { c.server.soTimeout = 2; c.pending.add(c.server.accept()); return true } catch (e: java.net.SocketTimeoutException) {} finally { c.server.soTimeout = old } }
        else { val s = c.sock!!; if (s.getInputStream().available() > 0) return true
            val old = s.soTimeout; try { s.soTimeout = 2; val b = s.getInputStream().read(); if (b < 0) { c.eof = true; return true }; c.buf.write(b); return true } catch (e: java.net.SocketTimeoutException) {} finally { s.soTimeout = old } }
        if (System.currentTimeMillis() >= end) return false
    }
}
// ---- Ventana en Android: el programa corre en Kotlin y controla un WebView (como el Spork antiguo) ----
// La Activity (MainActivity.kt) crea el WebView, instala SporkBridge y asigna SbUi.exec; aquí no hay nada de android.*
object SbUi {
    val clicked: MutableSet<Long> = java.util.concurrent.ConcurrentHashMap.newKeySet()
    val texts = java.util.concurrent.ConcurrentHashMap<Long, String>()
    val keys: MutableSet<String> = java.util.concurrent.ConcurrentHashMap.newKeySet()
    @Volatile var mx = 0L
    @Volatile var my = 0L
    @Volatile var paused = false
    @Volatile var exec: ((String) -> Unit)? = null
    private val ready = java.util.concurrent.CountDownLatch(1)
    private val buf = StringBuilder()
    private var nid = 1L
    private val stack = ArrayList<Long>()
    private var timer: Thread? = null
    fun onReady() { ready.countDown() }
    fun onKey(k: String, down: Boolean) { if (down) keys.add(k) else keys.remove(k) }
    fun onMouse(x: Double, y: Double) { mx = x.toLong(); my = y.toLong() }
    fun onInput(id: Long, t: String) { texts[id] = t }
    fun onClick(id: Long) { clicked.add(id) }

    // ---- página propia (ui.web): la abre la Activity; `spork.send` llega a `onWeb` ----
    @Volatile var webOpener: ((String, Long, Long) -> Unit)? = null
    @Volatile var webFile: ((String) -> java.io.InputStream?)? = null     // lee un fichero empaquetado (lo pone la Activity); para ui.web_serve
    @Volatile var webMode = false
    private var webLoaded = false
    private val webPending = mutableListOf<String>()      // ui.js antes de que la página haya cargado
    val webMsgs = java.util.concurrent.ConcurrentLinkedQueue<String>()
    fun onWeb(n: String, d: String) { if (webMsgs.size < 10000) webMsgs.add("{\"d\":$d,\"n\":${sb_jq(n)}}") }
    @Synchronized fun webStart() { webMode = true; webLoaded = false; webPending.clear() }
    @Synchronized fun webJs(code: String) { if (webLoaded) exec?.invoke(code) else webPending.add(code) }
    @Synchronized fun onWebLoaded() { webLoaded = true; for (c in webPending) exec?.invoke(c); webPending.clear() }
    fun page(): String = String(java.util.Base64.getDecoder().decode(sb_page_b64()), Charsets.UTF_8)
    // los dibujos salen por fotogramas completos: el temporizador solo manda lo ya "confirmado" (sbui_wait marca el final del fotograma),
    // así nunca se ve un clear sin el resto. Si el programa se queda quieto 50 ms se manda todo lo pendiente.
    private var committed = 0
    private var lastJs = 0L
    @Volatile var opener: ((String, Long, Long) -> Unit)? = null   // escritorio: abre la ventana (spkui) en un proceso aparte
    @Volatile var assetBase = "https://appassets.androidplatform.net/assets/"
    @Synchronized fun js(s: String) { buf.append(s).append(';'); lastJs = System.nanoTime(); if (buf.length > 60000) { committed = buf.length; flushNow() } }
    @Synchronized fun commit() { committed = buf.length }
    @Synchronized fun flushNow() {
        if (committed == 0 && buf.isNotEmpty() && System.nanoTime() - lastJs > 50_000_000L) committed = buf.length
        if (committed == 0) return
        ready.await()
        val s = buf.substring(0, committed); buf.delete(0, committed); committed = 0
        exec?.invoke(s)
    }
    fun start() {
        if (timer != null) return
        opener?.invoke("spk", 800L, 600L)
        timer = Thread { while (true) { try { Thread.sleep(8); flushNow() } catch (e: Exception) { } } }.also { it.isDaemon = true; it.start() }
    }
    @Synchronized fun newId(): Long = nid++
    @Synchronized fun push(id: Long) { stack.add(id) }
    @Synchronized fun pop() { if (stack.isEmpty()) throw SbError("ui.end(): no hay ningún contenedor abierto"); stack.removeAt(stack.size - 1) }
    fun create(tag: String, x: Long, y: Long, w: Long, h: Long, text: String): Long {
        start()
        val id = newId()
        when (tag) {
            "checkbox" -> texts[id] = "0"
            "select" -> texts[id] = text.split("|")[0]
            "slider" -> texts[id] = text.split("|").getOrElse(2) { "0" }
            "input", "textarea" -> texts[id] = text
        }
        js("sbui.create(${sb_jq(tag)},$x,$y,$w,$h,${sb_jq(text)},$id)")
        return id
    }
}
fun sb_jq(s: String): String {
    val b = StringBuilder("\"")
    for (c in s) when {
        c == '"' -> b.append("\\\""); c == '\\' -> b.append("\\\\"); c == '\n' -> b.append("\\n"); c == '\r' -> b.append("\\r")
        c == '\u2028' -> b.append("\\u2028"); c == '\u2029' -> b.append("\\u2029"); c == '<' -> b.append("\\u003c")
        c.code < 32 -> b.append(String.format("\\u%04x", c.code)); else -> b.append(c)
    }
    return b.append('"').toString()
}
fun sbui_ui_web(path: String, title: String, w: Long, h: Long) {
    val p = path.replace('\\', '/').removePrefix("./")
    val low = p.lowercase()
    if (!p.startsWith("assets/") || p.contains("..")) throw SbError("ui.web: en Android la página tiene que estar en la carpeta assets/ del programa (recibido '$path')")
    if (!low.endsWith(".html") && !low.endsWith(".htm")) throw SbError("ui.web: en Android solo se abren páginas .html (recibido '$path')")
    val open = SbUi.webOpener ?: throw SbError("ui.web: esta MainActivity.kt es antigua; bórrala y vuelve a generar con `spk run`")
    SbUi.webStart()
    open(p, w, h)
}
fun sbui_ui_js(code: String) { SbUi.webJs(code) }
fun sbui_ui_web_next(): String = SbUi.webMsgs.poll() ?: ""
fun sbui_window(t: String, w: Long, h: Long) { SbUi.opener?.invoke(t, w, h); SbUi.start(); SbUi.js("sbui.window(${sb_jq(t)},$w,$h)") }
private var sb_paceNext = -1L
private val sb_isAndroid = System.getProperty("java.vm.name") == "Dalvik"
fun sbui_wait(ms: Long) {
    SbUi.start(); SbUi.commit(); SbUi.flushNow()
    while (SbUi.paused) Thread.sleep(100)   // app en segundo plano: el programa se detiene aquí
    // ritmo con objetivos absolutos (sueño + espera corta): Thread.sleep se redondea a ~15 ms en Windows y da tirones
    // wait(16) = un fotograma a 60 Hz (16,667 ms), no 16 ms: con 16 se adelanta 1 fotograma cada ~25 y se nota un micro-tirón
    val step = when (ms) { 16L -> 16_666_667L; 33L -> 33_333_333L; else -> maxOf(0L, ms) * 1_000_000L }
    val now = System.nanoTime()
    val target = if (sb_paceNext >= 0 && now < sb_paceNext + step * 4) sb_paceNext + step else now + step
    while (true) {
        val left = target - System.nanoTime()
        if (left <= 0) break
        // en Android parkNanos es preciso: girar con yield() ocuparía un núcleo entero y ahoga el emulador
        if (sb_isAndroid) java.util.concurrent.locks.LockSupport.parkNanos(left)
        else if (left > 20_000_000L) Thread.sleep((left - 18_000_000L) / 1_000_000L) else Thread.yield()
    }
    sb_paceNext = target
}
fun sbui_draw_clear(c: String) { SbUi.start(); SbUi.js("sbui.clear(${sb_jq(c)})") }
fun sbui_draw_text(x: Long, y: Long, t: String, c: String) { SbUi.js("sbui.text($x,$y,${sb_jq(t)},${sb_jq(c)})") }
fun sbui_draw_text_size(x: Long, y: Long, t: String, s: Long, c: String) { SbUi.js("sbui.text($x,$y,${sb_jq(t)},${sb_jq(c)},$s)") }
fun sbui_draw_text_center(y: Long, t: String, s: Long, c: String) { SbUi.js("sbui.textCenter($y,${sb_jq(t)},$s,${sb_jq(c)})") }
fun sbui_ui_font(n: String) { SbUi.js("sbui.font(${sb_jq(n)})") }
fun sbui_draw_stack(gap: Long) { SbUi.js("sbui.stack($gap)") }
fun sbui_draw_stack_text(t: String, s: Long, c: String) { SbUi.js("sbui.stackText(${sb_jq(t)},$s,${sb_jq(c)})") }
fun sbui_draw_stack_image(p: String, w: Long, h: Long) { SbUi.js("sbui.stackImage(${sb_jq(sb_asset_url(p))},$w,$h)") }
fun sbui_draw_stack_space(h: Long) { SbUi.js("sbui.stackSpace($h)") }
fun sbui_draw_stack_ui(id: Long) { SbUi.js("sbui.stackUi($id)") }
fun sbui_draw_stack_end() { SbUi.js("sbui.stackEnd()") }
fun sbui_draw_circle(x: Long, y: Long, r: Long, c: String) { SbUi.js("sbui.circle($x,$y,$r,${sb_jq(c)})") }
fun sbui_draw_rect(x: Long, y: Long, w: Long, h: Long, c: String) { SbUi.js("sbui.rect($x,$y,$w,$h,${sb_jq(c)})") }
fun sbui_draw_line(a: Long, b: Long, c2: Long, d: Long, c: String) { SbUi.js("sbui.line($a,$b,$c2,$d,${sb_jq(c)})") }
fun sbui_draw_shape(k: Long, x: Long, y: Long, w: Long, h: Long, f: String, s: String, g: Long) { SbUi.js("sbui.shape($k,$x,$y,$w,$h,${sb_jq(f)},${sb_jq(s)},$g)") }
fun sbui_ui_media(p: String, x: Long, y: Long, w: Long, h: Long) { SbUi.js(if (p.isEmpty()) "sbui.media('')" else "sbui.media(${sb_jq(sb_asset_url(p))},${sb_jq(p)},$x,$y,$w,$h)") }
fun sb_asset_url(p: String): String = if (p.startsWith("http") || p.startsWith("data:") || p.startsWith("file:")) p else SbUi.assetBase + p.removePrefix("./")
fun sbui_draw_image(p: String, x: Long, y: Long) { SbUi.js("sbui.image(${sb_jq(sb_asset_url(p))},$x,$y)") }
fun sbui_draw_sprite(p: String, sx: Long, sy: Long, sw: Long, sh: Long, x: Long, y: Long, w: Long, h: Long) { SbUi.js("sbui.sprite(${sb_jq(sb_asset_url(p))},$sx,$sy,$sw,$sh,$x,$y,$w,$h)") }
fun sbui_draw_sprite_ex(p: String, sx: Long, sy: Long, sw: Long, sh: Long, x: Long, y: Long, w: Long, h: Long, a: Long, f: Long) { SbUi.js("sbui.spriteEx(${sb_jq(sb_asset_url(p))},$sx,$sy,$sw,$sh,$x,$y,$w,$h,$a,$f)") }
fun sbui_play_tone(hz: Long, ms: Long) { SbUi.js("sbui.tone($hz,$ms)") }
fun sbui_draw_image_size(p: String, x: Long, y: Long, w: Long, h: Long) { SbUi.js("sbui.image(${sb_jq(sb_asset_url(p))},$x,$y,$w,$h)") }
fun sbui_ui_button(x: Long, y: Long, w: Long, h: Long, t: String): Long = SbUi.create("button", x, y, w, h, t)
fun sbui_ui_textbox(x: Long, y: Long, w: Long, h: Long): Long = SbUi.create("input", x, y, w, h, "")
fun sbui_ui_textarea(x: Long, y: Long, w: Long, h: Long): Long = SbUi.create("textarea", x, y, w, h, "")
fun sbui_ui_label(x: Long, y: Long, w: Long, h: Long, t: String): Long = SbUi.create("label", x, y, w, h, t)
fun sbui_ui_checkbox(x: Long, y: Long, w: Long, h: Long, t: String): Long = SbUi.create("checkbox", x, y, w, h, t)
fun sbui_ui_select(x: Long, y: Long, w: Long, h: Long, o: String): Long = SbUi.create("select", x, y, w, h, o)
fun sbui_ui_slider(x: Long, y: Long, w: Long, h: Long, mn: Long, mx: Long, v: Long): Long = SbUi.create("slider", x, y, w, h, "$mn|$mx|$v").also { sb_ranges[it] = mn to mx }
fun sbui_ui_box(kind: Long, gap: Long, cols: Long): Long {
    SbUi.start()
    val id = SbUi.newId()
    SbUi.js("sbui.box(${if (kind == 0L) "0n" else if (kind == 1L) "1n" else "2n"},${maxOf(gap, 0L)},${maxOf(cols, 1L)},$id)")
    SbUi.push(id); return id
}
fun sbui_ui_end() { SbUi.pop(); SbUi.js("sbui.end()") }
fun sbui_ui_set_text(id: Long, t: String) { SbUi.texts[id] = t; SbUi.js("sbui.setText($id,${sb_jq(t)})") }
private val sb_ranges = java.util.concurrent.ConcurrentHashMap<Long, Pair<Long, Long>>()
fun sbui_ui_set(id: Long, prop: String, v: String) {
    // lo que cambia el programa no vuelve como evento: se apunta aquí para poder leerlo enseguida
    when (prop.lowercase()) {
        "checked" -> SbUi.texts[id] = if (v == "true" || v == "1" || v == "True") "1" else "0"
        "value" -> { val r = sb_ranges[id]; val n = v.trim().toDoubleOrNull(); SbUi.texts[id] = if (r != null && n != null) n.toLong().coerceIn(r.first, maxOf(r.first, r.second)).toString() else v }
    }
    SbUi.js("sbui.set($id,${sb_jq(prop)},${sb_jq(v)})")
}
fun sbui_ui_get_text(id: Long): String = SbUi.texts[id] ?: ""
fun sbui_ui_clicked(id: Long): Boolean = SbUi.clicked.remove(id)
fun sbui_ui_checked(id: Long): Boolean = SbUi.texts[id] == "1"
fun sbui_ui_value(id: Long): Long = (SbUi.texts[id] ?: "").trim().toLongOrNull() ?: 0L
fun sbui_ui_theme(n: String) { SbUi.js("sbui.theme(${sb_jq(n)})") }
fun sbui_key_down(k: String): Boolean = SbUi.keys.contains(k)
fun sbui_mouse_x(): Long = SbUi.mx
fun sbui_mouse_y(): Long = SbUi.my
fun sbui_play_sound(p: String) { SbUi.js("sbui.play(${sb_jq(sb_asset_url(p))},false)") }
fun sbui_play_sound_loop(p: String) { SbUi.js("sbui.play(${sb_jq(sb_asset_url(p))},true,1)") }
fun sbui_play_sound_loop_volume(p: String, v: Long) { SbUi.js("sbui.play(${sb_jq(sb_asset_url(p))},true,${v / 100.0})") }
fun sbui_stop_sound() { SbUi.js("sbui.stop()") }

// ── ui.web_serve: el propio móvil es el servidor (HTTP + WebSocket) de la página para la wifi ──
// Sirve los ficheros de una carpeta de assets y reenvía mensajes entre los jugadores de una sala.
// El protocolo es el mismo que el de servidor.ts de Spk3d: la página no nota la diferencia.
object SbServidor {
    private class Cliente(val s: java.net.Socket) {
        var id = 0; var sala = ""; var nombre = ""; var coche = ""
        val cola = java.util.concurrent.LinkedBlockingQueue<ByteArray>(400)     // si un móvil va lento, se le descartan mensajes sin frenar a los demás
        fun envia(o: org.json.JSONObject) { cola.offer(trama(1, o.toString().toByteArray())) }
    }
    private class Sala(val cod: String, val max: Int) { val jugadores = LinkedHashMap<Int, Cliente>(); var host = 0; var empezada = false }
    private val salas = HashMap<String, Sala>()
    private var siguiente = 1
    private var puertoAbierto = 0

    fun arranca(carpeta: String, puerto: Int): String {
        if (puertoAbierto == 0) {
            val srv = try { java.net.ServerSocket(puerto) } catch (e: Exception) { System.err.println("ui.web_serve: no puedo abrir el puerto $puerto (${e.message})"); return "" }
            puertoAbierto = puerto
            val base = carpeta.trim('/')
            kotlin.concurrent.thread(isDaemon = true) { while (true) { val s = try { srv.accept() } catch (e: Exception) { break }; kotlin.concurrent.thread(isDaemon = true) { atiende(s, base) } } }
        }
        return "${ip()}:$puertoAbierto"
    }

    private fun ip(): String {
        val redes = java.net.NetworkInterface.getNetworkInterfaces().toList().filter { it.isUp && !it.isLoopback }
            .sortedBy { if (it.name.startsWith("wlan") || it.name.startsWith("ap") || it.name.startsWith("swlan")) 0 else 1 }
        for (r in redes) for (a in r.inetAddresses) if (a is java.net.Inet4Address && a.isSiteLocalAddress) return a.hostAddress ?: continue
        return "127.0.0.1"
    }

    private fun linea(i: java.io.InputStream): String {
        val b = StringBuilder()
        while (true) { val c = i.read(); if (c < 0 || c == '\n'.code) break; if (c != '\r'.code) b.append(c.toChar()); if (b.length > 8000) break }
        return b.toString()
    }

    private fun atiende(s: java.net.Socket, base: String) {
        try {
            s.soTimeout = 15000
            val e = java.io.BufferedInputStream(s.getInputStream()); val o = s.getOutputStream()
            val pide = linea(e).split(' ')
            if (pide.size < 2 || pide[0] != "GET") return
            val cab = HashMap<String, String>()
            while (cab.size < 100) { val l = linea(e); if (l.isEmpty()) break; val p = l.indexOf(':'); if (p > 0) cab[l.substring(0, p).trim().lowercase()] = l.substring(p + 1).trim() }
            var ruta = java.net.URLDecoder.decode(pide[1].substringBefore('?').replace("+", "%2B"), "UTF-8")
            if (ruta == "/ws") { val k = cab["sec-websocket-key"] ?: return; charla(s, e, o, k); return }
            if (ruta.endsWith("/")) ruta += "index.html"
            val datos = if (ruta.split('/').any { it == ".." } || '\\' in ruta) null else SbUi.webFile?.invoke(base + ruta)
            if (datos == null) { o.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray()); return }
            o.write("HTTP/1.1 200 OK\r\nContent-Type: ${tipo(ruta)}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n".toByteArray())
            datos.use { it.copyTo(o, 65536) }; o.flush()
        } catch (x: Exception) {
        } finally { try { s.close() } catch (x: Exception) {} }
    }

    private fun tipo(r: String) = when (r.substringAfterLast('.').lowercase()) {
        "html", "htm" -> "text/html; charset=utf-8"; "js", "mjs" -> "text/javascript; charset=utf-8"; "css" -> "text/css; charset=utf-8"
        "json" -> "application/json; charset=utf-8"; "png" -> "image/png"; "jpg", "jpeg" -> "image/jpeg"; "svg" -> "image/svg+xml"; "gif" -> "image/gif"; "webp" -> "image/webp"
        "mp3" -> "audio/mpeg"; "ogg" -> "audio/ogg"; "wav" -> "audio/wav"; "wasm" -> "application/wasm"; "glb" -> "model/gltf-binary"; "gltf" -> "model/gltf+json"; "txt" -> "text/plain; charset=utf-8"
        else -> "application/octet-stream"
    }

    private fun trama(op: Int, d: ByteArray): ByteArray {
        val b = java.io.ByteArrayOutputStream(d.size + 10); b.write(0x80 or op)
        if (d.size < 126) b.write(d.size) else if (d.size < 65536) { b.write(126); b.write(d.size shr 8); b.write(d.size and 255) }
        else { b.write(127); val l = d.size.toLong(); for (i in 7 downTo 0) b.write(((l shr (8 * i)) and 255).toInt()) }
        b.write(d); return b.toByteArray()
    }

    private fun charla(s: java.net.Socket, e: java.io.InputStream, o: java.io.OutputStream, clave: String) {
        val acepta = java.util.Base64.getEncoder().encodeToString(java.security.MessageDigest.getInstance("SHA-1").digest((clave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").toByteArray()))
        o.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: $acepta\r\n\r\n".toByteArray()); o.flush()
        s.soTimeout = 0; s.tcpNoDelay = true
        val c = Cliente(s)
        val escribe = kotlin.concurrent.thread(isDaemon = true) { try { while (true) { o.write(c.cola.take()); o.flush() } } catch (x: Exception) {} }
        val junta = java.io.ByteArrayOutputStream()
        fun byte(): Int { val x = e.read(); if (x < 0) throw java.io.EOFException(); return x }
        try {
            while (true) {
                val b0 = byte(); val b1 = byte(); var n = (b1 and 127).toLong()
                if (n == 126L) n = ((byte() shl 8) or byte()).toLong() else if (n == 127L) { n = 0; for (i in 0 until 8) n = (n shl 8) or byte().toLong() }
                if (n < 0 || n + junta.size() > 262144) break
                val masc = if (b1 and 128 != 0) IntArray(4) { byte() } else null
                val d = ByteArray(n.toInt()); var p = 0
                while (p < d.size) { val r = e.read(d, p, d.size - p); if (r < 0) throw java.io.EOFException(); p += r }
                if (masc != null) for (i in d.indices) d[i] = (d[i].toInt() xor masc[i and 3]).toByte()
                val op = b0 and 15
                if (op == 8) break
                if (op == 9) { c.cola.offer(trama(10, d)); continue }
                if (op > 2) continue
                junta.write(d)
                if (b0 and 128 != 0) { val txt = String(junta.toByteArray(), Charsets.UTF_8); junta.reset(); try { mensaje(c, org.json.JSONObject(txt)) } catch (x: org.json.JSONException) {} }
            }
        } catch (x: Exception) {
        } finally { fuera(c); escribe.interrupt() }
    }

    private fun obj(vararg p: Pair<String, Any?>) = org.json.JSONObject().also { for ((k, v) in p) it.put(k, v) }
    private fun lista(s: Sala) = org.json.JSONArray().also { a -> for ((id, c) in s.jugadores) a.put(obj("id" to id, "nombre" to c.nombre, "coche" to c.coche)) }
    private fun todos(s: Sala, m: org.json.JSONObject, menos: Int = -1) { for ((id, c) in s.jugadores) if (id != menos) c.envia(m) }
    private fun candidato(s: Sala, menos: Int = -1) = s.jugadores.entries.firstOrNull { it.key != menos && it.value.coche != "mirar" }?.key ?: 0     // quien mira no puede ser anfitrión

    @Synchronized private fun mensaje(c: Cliente, m: org.json.JSONObject) {
        val t = m.optString("t")
        if (t == "hola") {
            if (c.sala.isNotEmpty()) return
            val cod = m.optString("sala").trim().uppercase().take(12).ifEmpty { "SALA" }
            val s = salas.getOrPut(cod) { Sala(cod, m.optInt("max", 6).coerceIn(2, 12)) }
            if (s.empezada) return c.envia(obj("t" to "error", "msg" to "La carrera de esta sala ya ha empezado"))
            if (s.jugadores.size >= s.max) return c.envia(obj("t" to "error", "msg" to "Sala llena (máx. ${s.max})"))
            c.id = siguiente++; c.sala = cod; c.nombre = m.optString("nombre").ifEmpty { "Jugador" }.take(14)
            c.coche = m.optString("coche").takeIf { it.matches(Regex("[a-z0-9-]{1,24}")) } ?: ""
            s.jugadores[c.id] = c
            val nuevo = s.host == 0 && c.coche != "mirar"; if (nuevo) s.host = c.id
            c.envia(obj("t" to "bienvenida", "id" to c.id, "host" to s.host, "sala" to cod, "jugadores" to lista(s)))
            todos(s, obj("t" to "entra", "id" to c.id, "nombre" to c.nombre, "coche" to c.coche), c.id)
            if (nuevo) todos(s, obj("t" to "host", "id" to s.host), c.id)
            return
        }
        val s = salas[c.sala] ?: return
        when {
            t == "empieza" && c.id == s.host && !s.empezada -> {
                s.empezada = true
                val orden = org.json.JSONArray().also { a -> for (id in s.jugadores.keys) a.put(id) }
                todos(s, obj("t" to "empieza", "orden" to orden, "ias" to m.optInt("ias").coerceIn(0, 6)))
            }
            t == "lobby" && c.id == s.host -> {
                s.empezada = false
                val r = obj("t" to "lobby", "jugadores" to lista(s))
                m.optString("mapa").takeIf { it.matches(Regex("[a-z0-9_]{1,24}")) }?.let { r.put("mapa", it) }
                todos(s, r)
            }
            t == "cede" && c.id == s.host -> { val otro = candidato(s, c.id); if (otro != 0) { s.host = otro; todos(s, obj("t" to "host", "id" to otro)) } }
            t == "est" || t == "ev" || t == "ia" -> todos(s, m.put("de", c.id), c.id)
        }
    }

    @Synchronized private fun fuera(c: Cliente) {
        val s = salas[c.sala] ?: return
        if (s.jugadores.remove(c.id) == null) return
        if (s.jugadores.isEmpty()) { salas.remove(s.cod); return }
        todos(s, obj("t" to "sale", "id" to c.id))
        if (s.host == c.id) { s.host = candidato(s); todos(s, obj("t" to "host", "id" to s.host)) }
    }
}

fun sbui_ui_web_serve(folder: String, port: Long): String = SbServidor.arranca(folder, port.toInt())
fun sb_page_b64(): String = listOf(
    "PCFkb2N0eXBlIGh0bWw+CjxodG1sIGRhdGEtdGhlbWU9ImRhcmsiPjxoZWFkPjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij48bWV0YSBuYW1lPSJ2aWV3cG9ydCIgY29udGVudD0id2lkdGg9ZGV2aWNlLXdpZHRoLGluaXRpYWwtc2NhbGU9MSI+PHRpdGxlPnNwb3JrPC90aXRsZT4KPHN0eWxlPmh0bWwsYm9keXttYXJnaW46MDtwYWRkaW5nOjA7d2lkdGg6MTAwJTtoZWlnaHQ6MTAwJTtvdmVyZmxvdzpoaWRkZW47Zm9udC1mYW1pbHk6c3lzdGVtLXVpLHNhbnMtc2VyaWZ9OnJvb3R7LS1iZzojMTIxMjEyOy0tZmc6I2VlZTstLXNmOiMxZTFlMWU7LS1wcjojNjc1MEE0fVtkYXRhLXRoZW1lPWxpZ2h0XXstLWJnOiNmYWZhZmE7LS1mZzojMjIyOy0tc2Y6I2ZmZjstLXByOiM2NzUwQTR9Ym9keXtiYWNrZ3JvdW5kOnZhcigtLWJnKTtjb2xvcjp2YXIoLS1mZyl9I3Nwb3JrLWNvbnNvbGV7bWFyZ2luOjA7cGFkZGluZzoxMnB4O2ZvbnQ6MTRweC8xLjQ1IHVpLW1vbm9zcGFjZSxDb25zb2xhcyxtb25vc3BhY2U7d2hpdGUtc3BhY2U6cHJlLXdyYXA7d29yZC1icmVhazpicmVhay13b3JkO2hlaWdodDoxMDAlO2JveC1zaXppbmc6Ym9yZGVyLWJveDtvdmVyZmxvdzphdXRvO2JhY2tncm91bmQ6IzEwMTQxODtjb2xvcjojZTZlNmU2fSNzcGstY2FudmFze3RvdWNoLWFjdGlvbjpub25lO3Bvc2l0aW9uOmFic29sdXRlO2xlZnQ6MDt0b3A6MDt6LWluZGV4OjE7ZGlzcGxheTpibG9ja30jc3BrLXVpLWxheWVye3Bvc2l0aW9uOmFic29sdXRlO2xlZnQ6MDt0b3A6MDt3aWR0aDoxMDAlO2hlaWdodDoxMDAlO3otaW5kZXg6MTA7cG9pbnRlci1ldmVudHM6bm9uZX0uc3BrLWN0cmx7cG9zaXRpb246YWJzb2x1dGU7cG9pbnRlci1ldmVudHM6YXV0bztib3gtc2l6aW5nOmJvcmRlci1ib3h9LnNway1idG57YmFja2dyb3VuZDp2YXIoLS1wcik7Y29sb3I6I2ZmZjtib3JkZXI6MDtib3JkZXItcmFkaXVzOjk5cHg7Zm9udC13ZWlnaHQ6NjAwO2N1cnNvcjpwb2ludGVyO3BhZGRpbmc6NnB4IDE2cHg7Zm9udC1zaXplOjE0cHh9LnNway1pbnB1dHtiYWNrZ3JvdW5kOnZhcigtLXNmKTtjb2xvcjp2YXIoLS1mZyk7Ym9yZGVyOjFweCBzb2xpZCAjODg4O2JvcmRlci1yYWRpdXM6OHB4O3BhZGRpbmc6NnB4IDEycHg7Zm9udDppbmhlcml0O2ZvbnQtc2l6ZToxNHB4O291dGxpbmU6bm9uZX0uc3BrLWxhYmVse2NvbG9yOnZhcigtLWZnKTtmb250LXdlaWdodDo1MDA7Zm9udC1zaXplOjE0cHg7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjt1c2VyLXNlbGVjdDpub25lfXNlbGVjdHtiYWNrZ3JvdW5kOnZhcigtLXNmKTtjb2xvcjp2YXIoLS1mZyk7Ym9yZGVyOjFweCBzb2xpZCAjODg4O2JvcmRlci1yYWRpdXM6OHB4O3BhZGRpbmc6NnB4fTwvc3R5bGU+PC9oZWFkPgo8Ym9keT48Y2FudmFzIGlkPSJzcGstY2FudmFzIiB3aWR0aD0iODAwIiBoZWlnaHQ9IjUwMCI+PC9jYW52YXM+PGRpdiBpZD0ic3BrLXVpLWxheWVyIj48L2Rpdj4KPHNjcmlwdD4KLy8gLS0tLSBVSSBwYXJhIGVsIG5hdmVnYWRvciAobG8gYcOxYWRlIGBzcGsgaHRtbGAgY3VhbmRvIGVsIHByb2dyYW1hIHVzYSB2ZW50YW5hLCBkaWJ1am8gbyB3aWRnZXRzKSAtLS0tCi8vIE1pc21vIGNvbXBvcnRhbWllbnRvIHF1ZSBsYSB2ZW50YW5hIG5hdGl2YTogbGllbnpvICsgY2FwYSBkZSBjb250cm9sZXM7IHVpX2NsaWNrZWQgLyB1aV9nZXRfdGV4dCAvIHVpX3ZhbHVlIGxlZW4gZWwgZXN0YWRvLgovLyBgLy9Ac2kgZ3J1cG9gIOKApiBgLy9AZmluYCAoc2llbXByZSBzYW5ncmFkb3MpOiBgc3BrIGh0bWxgIHF1aXRhIGxvcyBncnVwb3MgcXVlIGVsIHByb2dyYW1hIG5vIHVzYSAodmVyIGB1aV9wYXJ0c2AgZW4gZW1pdF90cy5ycykuCmNvbnN0IHNidWkgPSAoKCkgPT4gewogIGNvbnN0IF9fc2JhID0gdHlwZW9mIHNiX2Fzc2V0ID09PSAnZnVuY3Rpb24nID8gc2JfYXNzZXQgOiAodSA9PiB1KTsgICAvLyBlbiBsYSB2ZW50YW5hIGRlIGBzcGsgcnVuYCBubyBlc3TDoSBydW50aW1lLmpzOiBsYSBydXRhIHNlIHVzYSB0YWwgY3VhbAogIGNvbnN0IEJSID0gdHlwZW9mIFNwb3JrQnJpZGdlICE9PSAndW5kZWZpbmVkJyA/IFNwb3JrQnJpZGdlIDogbnVsbDsgICAvLyBlbiBBbmRyb2lkLCBLb3RsaW4gcmVjaWJlIGxvcyBldmVudG9zIHkgZ3VhcmRhIGVsIGVzdGFkbwogIGNvbnN0IFMgPSB7IGlkOiAxLCBsYXlvdXQ6IFtdLCBjbGlja2VkOiBuZXcgU2V0KCksIHRleHRzOiBuZXcgTWFwKCksIGtleXM6IG5ldyBTZXQoKSwgbXg6IDAsIG15OiAwLCB0aGVtZTogJ2RhcmsnLCBjbW9kZTogZmFsc2UsIGN4OiAwLCBjeTogMCwgZGlydHk6IGZhbHNlLCBiZzI6IG51bGwsIGtleTogJycgfTsKICBsZXQgcmMgPSBudWxsLCBsZm9udCA9ICcnOyAgIC8vIHJjOiByZWN0w6FuZ3VsbyBkZWwgbGllbnpvIGVuIGNhY2jDqSAoZ2V0Qm91bmRpbmdDbGllbnRSZWN0IGZ1ZXJ6YSBsYXlvdXQgZW4gY2FkYSBtb3ZpbWllbnRvKTsgbGZvbnQ6IMO6bHRpbWEgZnVlbnRlIHB1ZXN0YQogIGNvbnN0IHJlY3QgPSAoKSA9PiByYyB8fCAocmMgPSBjdi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKSk7CiAgY29uc3QgY3YgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BrLWNhbnZhcycpLCBsYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcGstdWktbGF5ZXInKTsKICBsZXQgY3R4ID0gY3YuZ2V0Q29udGV4dCgnMmQnKSwgc3ZnID0gbnVsbDsgICAvLyBzdmc6IG1vZG8gdmVjdG9yaWFsIChgd2luZG93KC4uLiwgc3ZnKWApCiAgLy8gdGFtYcOxbyBxdWUgdmUgZWwgcHJvZ3JhbWE7IGVsIGxpZW56byBwdWVkZSB0ZW5lciBTLnJlcyB2ZWNlcyBtw6FzIHDDrXhlbGVzIHBhcmEgcXVlIGFsIGFncmFuZGFyIG5vIHNlIHZlYSBib3Jyb3NvCiAgY29uc3QgTFcgPSAoKSA9PiBTLmZpeGVkID8gUy5maXhlZC53IDogY3Yud2lkdGgsIExIID0gKCkgPT4gUy5maXhlZCA/IFMuZml4ZWQuaCA6IGN2LmhlaWdodDsKICBsZXQgb3BzID0gbnVsbCwgcmVwbGF5ID0gKCkgPT4gZmFsc2U7ICAgLy8gZGlidWpvcyBkZXNkZSBlbCDDumx0aW1vIHVpLmNsZWFyLCBwYXJhIHJlcGV0aXJsb3MgYWwgY2FtYmlhciBkZSByZXNvbHVjacOzbgogIGNvbnN0IHNoYXJwID0gayA9PiB7CiAgICBpZiAoc3ZnKSByZXR1cm47CiAgICBjb25zdCBmID0gUy5maXhlZCwgcmVzID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oNCwgTWF0aC5mbG9vcihNYXRoLnNxcnQoMTZlNiAvIChmLncgKiBmLmgpKSksIE1hdGguY2VpbChrICogKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEpIC0gMC4wMSkpKTsKICAgIGlmIChyZXMgPT09IFMucmVzKSByZXR1cm47CiAgICBjb25zdCBvbGQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTsgb2xkLndpZHRoID0gY3Yud2lkdGg7IG9sZC5oZWlnaHQgPSBjdi5oZWlnaHQ7IG9sZC5nZXRDb250ZXh0KCcyZCcpLmRyYXdJbWFnZShjdiwgMCwgMCk7CiAgICBjdi53aWR0aCA9IGYudyAqIHJlczsgY3YuaGVpZ2h0ID0gZi5oICogcmVzOyBjdHguc2V0VHJhbnNmb3JtKHJlcywgMCwgMCwgcmVzLCAwLCAwKTsgUy5yZXMgPSByZXM7IGxmb250ID0gJyc7CiAgICBpZiAoIXJlcGxheSgpKSBjdHguZHJhd0ltYWdlKG9sZCwgMCwgMCwgZi53LCBmLmgpOwogIH07CiAgY29uc3QgcmVzaXplID0gKCkgPT4geyBpZiAoUy5maXhlZCkgcmV0dXJuIGNlbnRlcigpOyBjb25zdCB3ID0gTWF0aC5tYXgoMSwgaW5uZXJXaWR0aCksIGggPSBNYXRoLm1heCgxLCBpbm5lckhlaWdodCk7IGlmIChjdi53aWR0aCA9PT0gdyAmJiBjdi5oZWlnaHQgPT09IGgpIHJldHVybjsKICAgIGNvbnN0IG9sZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpOyBvbGQud2lkdGggPSBjdi53aWR0aDsgb2xkLmhlaWdodCA9IGN2LmhlaWdodDsgb2xkLmdldENvbnRleHQoJzJkJykuZHJhd0ltYWdlKGN2LCAwLCAwKTsKICAgIGN2LndpZHRoID0gdzsgY3YuaGVpZ2h0ID0gaDsgbGZvbnQgPSAnJzsgcmMgPSBudWxsOwogICAgaWYgKHN2ZykgeyBzdmcuc2V0QXR0cmlidXRlKCd3aWR0aCcsIHcpOyBzdmcuc2V0QXR0cmlidXRlKCdoZWlnaHQnLCBoKTsgfSBlbHNlIGN0eC5kcmF3SW1hZ2Uob2xkLCAwLCAwKTsgfTsKICAvLyBjb24gdWlfd2luZG93KHQsIHcsIGgpIGVsIGxpZW56byB0aWVuZSBlc2UgdGFtYcOxbyBmaWpvIHkgcXVlZGEgY2VudHJhZG8gZW4gbGEgcMOhZ2luYSAoY29tbyBsYSB2ZW50YW5hIG5hdGl2YSkKICAvLyBzaSBsYSBwYW50YWxsYSBlcyBtw6FzIHBlcXVlw7FhIHF1ZSBlbCBsaWVuem8gKG3Ds3ZpbCksIHNlIHJlZHVjZSBwYXJhIHF1ZSBxdWVwYSBlbnRlcm87IGVuIGxhIHZlbnRhbmEgZGUgc3BrdWksIGFkZW3DoXMsCiAgLy8gY3JlY2UgYWwgZXN0aXJhcmxhIChzaW4gZGVmb3JtYXIpLiBFbiB1biBuYXZlZ2Fkb3Igbm9ybWFsIG5vIHNlIGFncmFuZGEgKGsg4omkIDEpCiAgLy8gRW4gZWwgV2ViVmlldyBkZSBBbmRyb2lkIGVsIHZpZXdwb3J0ICJjcmVjZSIgaGFzdGEgZWwgYW5jaG8gZGVsIGxpZW56byAoaW5uZXJXaWR0aCA9IDgwMCksIGFzw60gcXVlIHNlIGxpbWl0YSBjb24gc2NyZWVuLndpZHRoL2hlaWdodAogIGNvbnN0IGNlbnRlciA9ICgpID0+IHsgcmMgPSBudWxsOyBjb25zdCBmID0gUy5maXhlZDsgaWYgKCFmKSByZXR1cm47IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5zdHlsZS5vdmVyZmxvdyA9ICdoaWRkZW4nOyBkb2N1bWVudC5ib2R5LnN0eWxlLm92ZXJmbG93ID0gJ2hpZGRlbic7CiAgICBjb25zdCBXID0gTWF0aC5taW4oaW5uZXJXaWR0aCwgc2NyZWVuLndpZHRoIHx8IGlubmVyV2lkdGgpLCBIID0gTWF0aC5taW4oaW5uZXJIZWlnaHQsIHNjcmVlbi5oZWlnaHQgfHwgaW5uZXJIZWlnaHQpOwogICAgY29uc3QgayA9IFMuayA9IE1hdGgubWluKHR5cGVvZiB3aW5kb3cuc3BrdWlfZW1pdCA9PT0gJ2Z1bmN0aW9uJyB8fCB3aW5kb3cuU0JfTkFUSVZFID8gSW5maW5pdHkgOiAxLCBXIC8gZi53LCBIIC8gZi5oKSB8fCAxOwogICAgY29uc3QgbCA9IE1hdGgubWF4KDAsIChXIC0gZi53ICogaykgLyAyKSArICdweCcsIHQgPSBNYXRoLm1heCgwLCAoSCAtIGYuaCAqIGspIC8gMikgKyAncHgnOwogICAgZm9yIChjb25zdCBlbCBvZiBzdmcgPyBbY3YsIGxheWVyLCBzdmddIDogW2N2LCBsYXllcl0pIHsgZWwuc3R5bGUubGVmdCA9IGw7IGVsLnN0eWxlLnRvcCA9IHQ7IGVsLnN0eWxlLndpZHRoID0gZi53ICsgJ3B4JzsgZWwuc3R5bGUuaGVpZ2h0ID0gZi5oICsgJ3B4JzsgZWwuc3R5bGUudHJhbnNmb3JtT3JpZ2luID0gJzAgMCc7IGVsLnN0eWxlLnRyYW5zZm9ybSA9IGsgIT09IDEgPyAnc2NhbGUoJyArIGsgKyAnKScgOiAnJzsgfQogICAgLy8gZWwgU1ZHIHNlIGFncmFuZGEgY29uIHZpZXdCb3ggKG5vIGNvbiB0cmFuc2Zvcm0pIHBhcmEgcXVlIHNlIHZlYSBuw610aWRvIGVuIGN1YWxxdWllciBXZWJWaWV3CiAgICBpZiAoc3ZnKSB7IHN2Zy5zZXRBdHRyaWJ1dGUoJ3ZpZXdCb3gnLCAnMCAwICcgKyBmLncgKyAnICcgKyBmLmgpOyBzdmcuc2V0QXR0cmlidXRlKCd3aWR0aCcsIGYudyAqIGspOyBzdmcuc2V0QXR0cmlidXRlKCdoZWlnaHQnLCBmLmggKiBrKTsgc3ZnLnN0eWxlLndpZHRoID0gZi53ICogayArICdweCc7IHN2Zy5zdHlsZS5oZWlnaHQgPSBmLmggKiBrICsgJ3B4Jzsgc3ZnLnN0eWxlLnRyYW5zZm9ybSA9ICcnOyB9CiAgICBwbGFjZUxheWVyKCk7IHNoYXJwKGspOyB9OwogIC8vIGNvbiBgY2VudGVyYCBsb3MgY29udHJvbGVzIHNlIGRlc3BsYXphbiBlbiBibG9xdWUganVudG8gY29uIGxvIGRpYnVqYWRvCiAgLy8gZWwgY29sb3IgZGUgdWkuY2xlYXIgY3VicmUgdGFtYmnDqW4gbG8gcXVlIHNvYnJhIGFscmVkZWRvciBkZSBsYSB2ZW50YW5hCiAgY29uc3QgbWFyZ2lucyA9IGMgPT4geyBTLmJnID0gYzsgZm9yIChjb25zdCBlIG9mIFtkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQsIGRvY3VtZW50LmJvZHldKSBlLnN0eWxlLnNldFByb3BlcnR5KCdiYWNrZ3JvdW5kJywgYywgJ2ltcG9ydGFudCcpOyB9",
    "OwogIGNvbnN0IHBsYWNlTGF5ZXIgPSAoKSA9PiB7IGNvbnN0IGsgPSBTLmZpeGVkID8gUy5rIHx8IDEgOiAxOyBsYXllci5zdHlsZS50cmFuc2Zvcm0gPSAoayAhPT0gMSA/ICdzY2FsZSgnICsgayArICcpICcgOiAnJykgKyAoUy5jeCB8fCBTLmN5ID8gJ3RyYW5zbGF0ZSgnICsgUy5jeCArICdweCwnICsgUy5jeSArICdweCknIDogJycpOyB9OwogIC8vIGNvbiB1aS5yb3cvY29sL2dyaWQgbWFuZGEgZWwgZGlzZcOxbyBhdXRvbcOhdGljbzogbGEgcMOhZ2luYSBvY3VwYSBsYSB2ZW50YW5hIGVuIHZleiBkZSB0ZW5lciB0YW1hw7FvIGZpam8KICBjb25zdCBmbHVpZCA9ICgpID0+ICEhbGF5ZXIucXVlcnlTZWxlY3RvcignOnNjb3BlID4gW2lkXj0iYm94XyJdJyk7CiAgY29uc3QgdW5maXggPSAoKSA9PiB7CiAgICBpZiAoIVMuZml4ZWQpIHJldHVybjsKICAgIFMuZml4ZWQgPSBudWxsOyBTLmsgPSAxOyBTLnJlcyA9IDE7IHJjID0gbnVsbDsgbGZvbnQgPSAnJzsKICAgIGZvciAoY29uc3QgZWwgb2Ygc3ZnID8gW2N2LCBsYXllciwgc3ZnXSA6IFtjdiwgbGF5ZXJdKSB7IGVsLnN0eWxlLmxlZnQgPSBlbC5zdHlsZS50b3AgPSAnMCc7IGVsLnN0eWxlLndpZHRoID0gZWwuc3R5bGUuaGVpZ2h0ID0gZWwuc3R5bGUudHJhbnNmb3JtID0gJyc7IH0KICAgIGxheWVyLnN0eWxlLndpZHRoID0gbGF5ZXIuc3R5bGUuaGVpZ2h0ID0gJzEwMCUnOwogICAgaWYgKHN2Zykgc3ZnLnJlbW92ZUF0dHJpYnV0ZSgndmlld0JveCcpOwogICAgaWYgKCFzdmcpIGN0eC5zZXRUcmFuc2Zvcm0oMSwgMCwgMCwgMSwgMCwgMCk7CiAgICByZXNpemUoKTsgcmVwbGF5KCk7CiAgfTsKICByZXNpemUoKTsgYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgcmVzaXplKTsgYWRkRXZlbnRMaXN0ZW5lcignc2Nyb2xsJywgKCkgPT4geyByYyA9IG51bGw7IH0sIHRydWUpOwogIGNvbnN0IEtFWU1BUCA9IHsgQXJyb3dMZWZ0OiAnbGVmdCcsIEFycm93UmlnaHQ6ICdyaWdodCcsIEFycm93VXA6ICd1cCcsIEFycm93RG93bjogJ2Rvd24nLCAnICc6ICdzcGFjZScgfTsKICBjb25zdCB0eXBpbmcgPSBlID0+IGUudGFyZ2V0ICYmIChlLnRhcmdldC50YWdOYW1lID09PSAnSU5QVVQnIHx8IGUudGFyZ2V0LnRhZ05hbWUgPT09ICdURVhUQVJFQScgfHwgZS50YXJnZXQudGFnTmFtZSA9PT0gJ1NFTEVDVCcpOwogIGFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBlID0+IHsgaWYgKHR5cGluZyhlKSB8fCBlLnJlcGVhdCkgcmV0dXJuOyB7IGNvbnN0IGsgPSBLRVlNQVBbZS5rZXldIHx8IGUua2V5LnRvTG93ZXJDYXNlKCk7IGlmIChCUikgQlIua2V5KGssIDEpOyBlbHNlIFMua2V5cy5hZGQoayk7IH0gaWYgKGUua2V5LnN0YXJ0c1dpdGgoJ0Fycm93JykgfHwgZS5rZXkgPT09ICcgJykgZS5wcmV2ZW50RGVmYXVsdCgpOyB9LCB0cnVlKTsKICBhZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIGUgPT4geyBpZiAodHlwaW5nKGUpKSByZXR1cm47IHsgY29uc3QgayA9IEtFWU1BUFtlLmtleV0gfHwgZS5rZXkudG9Mb3dlckNhc2UoKTsgaWYgKEJSKSBCUi5rZXkoaywgMCk7IGVsc2UgUy5rZXlzLmRlbGV0ZShrKTsgfSB9LCB0cnVlKTsKICAvLyByYXTDs24geSB0w6FjdGlsOiBsYSB0ZWNsYSBgbW91c2VgIGVzdMOhIHB1bHNhZGEgbWllbnRyYXMgaGF5YSB1biBkZWRvIG8gdW4gYm90w7NuIGFwcmV0YWRvIChrZXlfZG93bigibW91c2UiKSkKICBjb25zdCBwb3MgPSBlID0+IHsgY29uc3QgciA9IHJlY3QoKTsgUy5teCA9IChlLmNsaWVudFggLSByLmxlZnQpIC8gKFMuayB8fCAxKSAtIFMuY3g7IFMubXkgPSAoZS5jbGllbnRZIC0gci50b3ApIC8gKFMuayB8fCAxKSAtIFMuY3k7IGlmIChCUikgQlIubW91c2UoUy5teCwgUy5teSk7IH07CiAgY29uc3Qgb25DdHJsID0gZSA9PiBlLnRhcmdldCAmJiBlLnRhcmdldC5jbG9zZXN0ICYmIGUudGFyZ2V0LmNsb3Nlc3QoJy5zcGstY3RybCcpOwogIGFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgcG9zLCB0cnVlKTsKICBhZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIGUgPT4geyBpZiAob25DdHJsKGUpKSByZXR1cm47IHBvcyhlKTsgaWYgKEJSKSBCUi5rZXkoJ21vdXNlJywgMSk7IGVsc2UgUy5rZXlzLmFkZCgnbW91c2UnKTsgfSwgdHJ1ZSk7CiAgY29uc3QgdXAgPSAoKSA9PiB7IGlmIChCUikgQlIua2V5KCdtb3VzZScsIDApOyBlbHNlIFMua2V5cy5kZWxldGUoJ21vdXNlJyk7IH07CiAgYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdXAsIHRydWUpOyBhZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdXAsIHRydWUpOwogIC8vQHNpIHdpZGdldHMKICBjb25zdCBwdXQgPSAoaWQsIHYpID0+IHsgaWYgKEJSKSBCUi5pbnB1dChpZCwgU3RyaW5nKHYpKTsgZWxzZSBTLnRleHRzLnNldChpZCwgU3RyaW5nKHYpKTsgfTsKICBjb25zdCBib3ggPSAoaWQsIHRhZywgdGV4dCwgcGFyZW50KSA9PiB7CiAgICBjb25zdCBwID0gKHRleHQgfHwgJzh8MScpLnNwbGl0KCd8JyksIGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7CiAgICBpZiAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JveF8nICsgaWQpKSByZXR1cm47CiAgICBlbC5pZCA9ICdib3hfJyArIGlkOyBlbC5zdHlsZS5jc3NUZXh0ID0gJ2JveC1zaXppbmc6Ym9yZGVyLWJveDtwb2ludGVyLWV2ZW50czpub25lO21pbi13aWR0aDowO21pbi1oZWlnaHQ6MDtnYXA6JyArIHBbMF0gKyAncHg7JzsKICAgIGlmICh0YWcgPT09ICdncmlkJykgeyBlbC5zdHlsZS5kaXNwbGF5ID0gJ2dyaWQnOyBlbC5zdHlsZS5ncmlkVGVtcGxhdGVDb2x1bW5zID0gJ3JlcGVhdCgnICsgcFsxXSArICcsIG1pbm1heCgwLCAxZnIpKSc7IGVsLnN0eWxlLmFsaWduSXRlbXMgPSAnY2VudGVyJzsgfQogICAgZWxzZSB7IGVsLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7IGVsLnN0eWxlLmZsZXhEaXJlY3Rpb24gPSB0YWcgPT09ICdjb2wnID8gJ2NvbHVtbicgOiAncm93JzsgZWwuc3R5bGUuYWxpZ25JdGVtcyA9IHRhZyA9PT0gJ2NvbCcgPyAnc3RyZXRjaCcgOiAnY2VudGVyJzsgfQogICAgaWYgKHBhcmVudCkgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JveF8nICsgcGFyZW50KS5hcHBlbmRDaGlsZChlbCk7CiAgICBlbHNlIHsgZWwuc3R5bGUucG9zaXRpb24gPSAnYWJzb2x1dGUnOyBlbC5zdHlsZS5sZWZ0ID0gJzAnOyBlbC5zdHlsZS50b3AgPSAnMCc7IGVsLnN0eWxlLndpZHRoID0gJzEwMCUnOyBlbC5zdHlsZS5oZWlnaHQgPSAnMTAwJSc7IGVsLnN0eWxlLnBhZGRpbmcgPSAnOHB4JzsgbGF5ZXIuYXBwZW5kQ2hpbGQoZWwpOyB1bmZpeCgpOyB9CiAgfTsKICBjb25zdCBwbGFjZSA9IChlbCwgeCwgeSwgdywgaCwgcGFyZW50LCBncm93KSA9PiB7CiAgICBpZiAoIXBhcmVudCkgeyBlbC5zdHlsZS5sZWZ0ID0geCArICdweCc7IGVsLnN0eWxlLnRvcCA9IHkgKyAncHgnOyBlbC5zdHlsZS53aWR0aCA9IHcgKyAncHgnOyBlbC5zdHlsZS5oZWlnaHQgPSBoICsgJ3B4JzsgcmV0dXJuOyB9CiAgICBlbC5zdHlsZS5wb3NpdGlvbiA9ICdyZWxhdGl2ZSc7IGVsLnN0eWxlLndpZHRoID0gdyA+IDAgPyB3ICsgJ3B4JyA6ICcnOyBlbC5zdHlsZS5oZWlnaHQgPSBoID4gMCA/IGggKyAncHgnIDogJyc7CiAgICBpZiAoZ3JvdyAmJiAhKHcgPiAwKSkgeyBlbC5zdHlsZS5mbGV4ID0gJzEgMSBhdXRvJzsgZWwuc3R5bGUubWluV2lkdGggPSAnMCc7IH0KICB9OwogIGNvbnN0IGFkZCA9IChpZCwgdGFnLCB4LCB5LCB3LCBoLCB0ZXh0LCBwYXJlbnQpID0+IHsKICAgIGlmICh0YWcgPT09ICdyb3cnIHx8IHRhZyA9PT0gJ2NvbCcgfHwgdGFnID09PSAnZ3JpZCcpIHJldHVybiBib3goaWQsIHRhZywgdGV4dCwgcGFyZW50KTsKICAgIGNvbnN0IGhvc3QgPSBwYXJlbnQgPyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm94XycgKyBwYXJlbnQpIDogbGF5ZXI7CiAgICBjb25zdCBvbGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybF8nICsgaWQpOwogICAgaWYgKG9sZCkgeyBjb25zdCBiID0gb2xkLnBhcmVudEVsZW1lbnQgJiYgb2xkLnBhcmVudEVsZW1lbnQudGFnTmFtZSA9PT0gJ0xBQkVMJyA/IG9sZC5wYXJlbnRFbGVtZW50IDogb2xkOyBwbGFjZShiLCB4LCB5LCB3LCBoLCBwYXJlbnQsIHRhZyA9PT0gJ2lucHV0JyB8fCB0YWcgPT09ICd0ZXh0YXJlYScgfHwgdGFnID09PSAnc2VsZWN0JyB8fCB0YWcgPT09ICdzbGlkZXInKTsgcmV0dXJuOyB9CiAgICBpZiAodGFnID09PSAnY2hlY2tib3gnIHx8IHRhZyA9PT0gJ3NlbGVjdCcgfHwgdGFnID09PSAnc2xpZGVyJykgewogICAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGFiZWwnKTsgd3JhcC5jbGFzc05hbWUgPSAnc3BrLWxhYmVsIHNway1jdHJsJzsgd3JhcC5zdHlsZS5nYXAgPSAnOHB4JzsgbGV0IGVsOwogICAgICBpZiAodGFnID09PSAnY2hlY2tib3gnKSB7IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW5wdXQnKTsgZWwudHlwZSA9ICdjaGVja2JveCc7IGNvbnN0IHNwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpOyBzcC50ZXh0Q29udGVudCA9IHRleHQ7IHdyYXAuYXBwZW5kKGVsLCBzcCk7IGVsLm9uY2hhbmdlID0gKCkgPT4gcHV0KGlkLCBlbC5jaGVja2VkID8gJzEnIDogJzAnKTsgfQogICAgICBlbHNlIGlmICh0YWcgPT09ICdzZWxlY3QnKSB7IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc2VsZWN0Jyk7IGVsLmNsYXNzTmFtZSA9ICdzei1zZWxlY3QnOyBlbC5zdHlsZS5jc3NUZXh0ID0gd2luZG93LlNCX05BVElWRSA/ICd3aWR0aDoxMDAlO2JhY2tncm91bmQ6IzFlMWUxZTtjb2xvcjojZWVlO2JvcmRlcjoxcHggc29saWQgIzQ0NDtib3JkZXItcmFkaXVzOjhweDtwYWRkaW5nOjZweCcgOiAnd2lkdGg6MTAwJSc7IHRleHQuc3BsaXQoJ3wnKS5mb3JFYWNoKG8gPT4geyBjb25zdCBvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ29wdGlvbicpOyBvcC52YWx1ZSA9IG87IG9wLnRleHRDb250ZW50ID0gbzsgZWwuYXBwZW5kQ2hpbGQob3ApOyB9KTsgd3JhcC5hcHBlbmRDaGlsZChlbCk7IGVsLm9uY2hhbmdlID0gKCkgPT4gcHV0KGlkLCBlbC52YWx1ZSk7IH0KICAgICAgZWxzZSB7IGNvbnN0IHAgPSB0ZXh0LnNwbGl0KCd8Jyk7IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW5wdXQnKTsgZWwudHlwZSA9ICdyYW5nZSc7IGVsLm1pbiA9IHBbMF07IGVsLm1heCA9IHBbMV07IGVsLnZhbHVlID0gcFsyXTsgZWwuc3R5bGUud2lkdGggPSAnMTAwJSc7IHdyYXAuYXBwZW5kQ2hpbGQoZWwpOyBlbC5vbmlucHV0ID0gKCkgPT4gcHV0KGlkLCBlbC52YWx1ZSk7IH0KICAgICAgZWwuaWQgPSAnY3RybF8nICsgaWQ7IGhvc3QuYXBwZW5kQ2hpbGQod3JhcCk7IHBsYWNlKHdyYXAsIHgsIHksIHcsIGgsIHBhcmVudCwgdGFnICE9PSAnY2hlY2tib3gnKTsgcmV0dXJuOwogICAgfQogICAgbGV0IGVsOwogICAgaWYgKHRhZyA9PT0gJ2J1dHRvbicpIHsgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTsgZWwuY2xhc3NOYW1lID0gJ3N6LWJ0biBzei1idG4tZmlsbGVkIHNway1idG4gc3BrLWN0cmwnOyBlbC5vbmNsaWNrID0gKCkgPT4geyBpZiAoQlIpIEJSLmNsaWNrKGlkKTsgZWxzZSBTLmNsaWNrZWQuYWRkKGlkKTsgfTsgfQogICAgZWxzZSBpZiAodGFnID09PSAnaW5wdXQnKSB7IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW5wdXQnKTsgZWwuY2xhc3NOYW1lID0gJ3N6LWlucHV0IHNway1pbnB1dCBzcGstY3RybCc7IGVsLm9uaW5wdXQgPSAoKSA9PiBwdXQoaWQsIGVsLnZhbHVlKTsgfQogICAgZWxzZSBpZiAodGFnID09PSAndGV4dGFyZWEnKSB7IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGV4dGFyZWEnKTsgZWwuY2xhc3NOYW1lID0gJ3N6LXRleHRhcmVhIHNway1pbnB1dCBzcGstY3RybCc7IGVsLm9uaW5wdXQgPSAoKSA9PiBwdXQoaWQsIGVsLnZhbHVlKTsgfQogICAgZWxzZSB7IGVsID0gZG9jdW1lbnQuY3Jl",
    "YXRlRWxlbWVudCgnZGl2Jyk7IGVsLmNsYXNzTmFtZSA9ICdzcGstbGFiZWwgc3BrLWN0cmwnOyB9CiAgICBlbC5pZCA9ICdjdHJsXycgKyBpZDsgaG9zdC5hcHBlbmRDaGlsZChlbCk7IHBsYWNlKGVsLCB4LCB5LCB3LCBoLCBwYXJlbnQsIHRhZyA9PT0gJ2lucHV0JyB8fCB0YWcgPT09ICd0ZXh0YXJlYScpOwogICAgaWYgKHRhZyA9PT0gJ2lucHV0JyB8fCB0YWcgPT09ICd0ZXh0YXJlYScpIGVsLnZhbHVlID0gdGV4dCB8fCAnJzsgZWxzZSBlbC5pbm5lclRleHQgPSB0ZXh0IHx8ICcnOwogIH07CiAgLy9AZmluCiAgLy9Ac2kgcHJvcHMKICAvLyBjw6FtYXJhIHkgbWljcsOzZm9ubyAodWkuY2FtZXJhIC8gdWkubWljKTogdW5hIGV0aXF1ZXRhIHBhc2EgYSBzZXIgdmlzb3IgbyBtZWRpZG9yIGRlIG5pdmVsCiAgY29uc3QgYXYgPSAoaWQsIGVsLCBraW5kLCB2KSA9PiB7CiAgICBpZiAoZWwuX19zdG9wKSB7IGVsLl9fc3RvcCgpOyBlbC5fX3N0b3AgPSBudWxsOyB9CiAgICBlbC50ZXh0Q29udGVudCA9ICcnOyBwdXQoaWQsICcwJyk7ICAgLy8gdWkudmFsdWUoaWQpOiBjw6FtYXJhIDAvMSwgbWljcsOzZm9ubyAwLi4xMDAKICAgIGlmICghdikgcmV0dXJuOwogICAgbGV0IG9mZiA9IGZhbHNlLCBzdHJlYW0gPSBudWxsLCB0aW1lciA9IDAsIGFjID0gbnVsbCwgd2FrZSA9IG51bGw7CiAgICBlbC5fX3N0b3AgPSAoKSA9PiB7IG9mZiA9IHRydWU7IGNsZWFySW50ZXJ2YWwodGltZXIpOyBpZiAoc3RyZWFtKSBzdHJlYW0uZ2V0VHJhY2tzKCkuZm9yRWFjaCh0ID0+IHQuc3RvcCgpKTsgaWYgKGFjKSBhYy5jbG9zZSgpLmNhdGNoKCgpID0+IHt9KTsgaWYgKHdha2UpIHJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgd2FrZSwgdHJ1ZSk7IH07CiAgICBjb25zdCBmYWlsID0gZSA9PiB7IGlmICghb2ZmKSBlbC50ZXh0Q29udGVudCA9IChraW5kID09PSAnY2FtZXJhJyA/ICdTaW4gY8OhbWFyYTogJyA6ICdTaW4gbWljcsOzZm9ubzogJykgKyAoKGUgJiYgZS5tZXNzYWdlKSB8fCBlKTsgfTsKICAgIGNvbnN0IG1kID0gbmF2aWdhdG9yLm1lZGlhRGV2aWNlczsKICAgIGlmICghbWQgfHwgIW1kLmdldFVzZXJNZWRpYSkgcmV0dXJuIGZhaWwoJ2xhIHDDoWdpbmEgdGllbmUgcXVlIHNlciBodHRwcywgbG9jYWxob3N0IG8gbGEgdmVudGFuYSBkZSBzcGsnKTsKICAgIG1kLmdldFVzZXJNZWRpYShraW5kID09PSAnY2FtZXJhJyA/IHsgdmlkZW86IHsgZmFjaW5nTW9kZTogdiB9IH0gOiB7IGF1ZGlvOiB0cnVlIH0pLnRoZW4ocyA9PiB7CiAgICAgIGlmIChvZmYpIHsgcy5nZXRUcmFja3MoKS5mb3JFYWNoKHQgPT4gdC5zdG9wKCkpOyByZXR1cm47IH0KICAgICAgc3RyZWFtID0gczsKICAgICAgaWYgKGtpbmQgPT09ICdjYW1lcmEnKSB7CiAgICAgICAgY29uc3QgdmlkZW8gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd2aWRlbycpOyB2aWRlby5hdXRvcGxheSA9IHRydWU7IHZpZGVvLm11dGVkID0gdHJ1ZTsgdmlkZW8ucGxheXNJbmxpbmUgPSB0cnVlOwogICAgICAgIHZpZGVvLnN0eWxlLmNzc1RleHQgPSAnd2lkdGg6MTAwJTtoZWlnaHQ6MTAwJTtvYmplY3QtZml0OmNvbnRhaW47YmFja2dyb3VuZDojMDAwJzsKICAgICAgICB2aWRlby5zcmNPYmplY3QgPSBzOyBlbC5hcHBlbmRDaGlsZCh2aWRlbyk7IHZpZGVvLnBsYXkoKS5jYXRjaCgoKSA9PiB7fSk7IHB1dChpZCwgJzEnKTsgcmV0dXJuOwogICAgICB9CiAgICAgIGNvbnN0IHRyYWNrID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2JyksIGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpOwogICAgICB0cmFjay5zdHlsZS5jc3NUZXh0ID0gJ3dpZHRoOjEwMCU7aGVpZ2h0OjEwMCU7bWluLWhlaWdodDo4cHg7YmFja2dyb3VuZDojODg4NDtib3JkZXItcmFkaXVzOjZweDtvdmVyZmxvdzpoaWRkZW4nOwogICAgICBiYXIuc3R5bGUuY3NzVGV4dCA9ICd3aWR0aDowO2hlaWdodDoxMDAlO2JhY2tncm91bmQ6IzNmYmY2Zic7IHRyYWNrLmFwcGVuZENoaWxkKGJhcik7IGVsLmFwcGVuZENoaWxkKHRyYWNrKTsKICAgICAgY29uc3QgQUMgPSB3aW5kb3cuQXVkaW9Db250ZXh0IHx8IHdpbmRvdy53ZWJraXRBdWRpb0NvbnRleHQ7IGFjID0gbmV3IEFDKCk7CiAgICAgIGNvbnN0IGFuID0gYWMuY3JlYXRlQW5hbHlzZXIoKTsgYW4uZmZ0U2l6ZSA9IDEwMjQ7IGFjLmNyZWF0ZU1lZGlhU3RyZWFtU291cmNlKHMpLmNvbm5lY3QoYW4pOwogICAgICB3YWtlID0gKCkgPT4geyBpZiAoYWMuc3RhdGUgPT09ICdzdXNwZW5kZWQnKSBhYy5yZXN1bWUoKTsgfTsgd2FrZSgpOyBhZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHdha2UsIHRydWUpOyAgIC8vIGVsIG5hdmVnYWRvciBwdWVkZSBwZWRpciB1biB0b3F1ZQogICAgICBjb25zdCBkYXRhID0gbmV3IFVpbnQ4QXJyYXkoYW4uZmZ0U2l6ZSk7IGxldCBsYXN0ID0gMDsKICAgICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB7CiAgICAgICAgYW4uZ2V0Qnl0ZVRpbWVEb21haW5EYXRhKGRhdGEpOyBsZXQgc3VtID0gMDsgZm9yIChjb25zdCBkIG9mIGRhdGEpIHN1bSArPSAoZCAtIDEyOCkgKiAoZCAtIDEyOCk7CiAgICAgICAgY29uc3QgbGV2ZWwgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoTWF0aC5zcXJ0KHN1bSAvIGRhdGEubGVuZ3RoKSAvIDEyOCAqIDMwMCkpOwogICAgICAgIGJhci5zdHlsZS53aWR0aCA9IGxldmVsICsgJyUnOyBpZiAobGV2ZWwgIT09IGxhc3QpIHsgbGFzdCA9IGxldmVsOyBwdXQoaWQsIFN0cmluZyhsZXZlbCkpOyB9CiAgICAgIH0sIDgwKTsKICAgIH0pLmNhdGNoKGZhaWwpOwogIH07CiAgLy9AZmluCiAgLy9Ac2kgd2lkZ2V0cwogIGNvbnN0IGNyZWF0ZSA9ICh0YWcsIHgsIHksIHcsIGgsIHRleHQsIGZpZCkgPT4gewogICAgY29uc3QgaWQgPSBmaWQgIT09IHVuZGVmaW5lZCA/IE51bWJlcihmaWQpIDogUy5pZCsrOwogICAgY29uc3QgaW5pdCA9IHRhZyA9PT0gJ2NoZWNrYm94JyA/ICcwJyA6IHRhZyA9PT0gJ3NlbGVjdCcgPyB0ZXh0LnNwbGl0KCd8JylbMF0gOiB0YWcgPT09ICdzbGlkZXInID8gKHRleHQuc3BsaXQoJ3wnKVsyXSA/PyAnMCcpIDogKHRhZyA9PT0gJ2lucHV0JyB8fCB0YWcgPT09ICd0ZXh0YXJlYScpID8gdGV4dCA6IG51bGw7CiAgICBpZiAoaW5pdCAhPT0gbnVsbCkgUy50ZXh0cy5zZXQoaWQsIGluaXQpOwogICAgYWRkKGlkLCB0YWcsIE51bWJlcih4KSwgTnVtYmVyKHkpLCBOdW1iZXIodyksIE51bWJlcihoKSwgdGV4dCwgUy5sYXlvdXQubGVuZ3RoID8gUy5sYXlvdXRbUy5sYXlvdXQubGVuZ3RoIC0gMV0gOiAwKTsKICAgIHJldHVybiBCaWdJbnQoaWQpOwogIH07CiAgLy9AZmluCiAgLy9Ac2kgaW1hZ2VzCiAgY29uc3QgaW1ncyA9IG5ldyBNYXAoKSwgaW1nID0gdSA9PiB7CiAgICBjb25zdCBrZXkgPSB0eXBlb2YgU0JfRklMRVMgIT09ICd1bmRlZmluZWQnICYmIFNCX0ZJTEVTLmdldCh1KSB8fCBfX3NiYSh1KTsgICAvLyBsbyBiYWphZG8gY29uIG5ldC5kb3dubG9hZCBlc3TDoSBlbiBtZW1vcmlhCiAgICBsZXQgaSA9IGltZ3MuZ2V0KGtleSk7CiAgICBpZiAoIWkpIHsKICAgICAgLy8gc2kgbm8gZXN0w6EganVudG8gYSBsYSBww6FnaW5hLCBzZSBwcnVlYmEgZW4gYXNzZXRzL2ltZy8geSBlbiBpbWcvCiAgICAgIGkgPSBuZXcgSW1hZ2UoKTsgY29uc3QgYWx0ID0ga2V5ICE9PSB1IHx8IC9eKD86W2Etel0rOnxcL3xhc3NldHNcL3xpbWdcLykvaS50ZXN0KHUpID8gW10gOiBbJ2Fzc2V0cy9pbWcvJyArIHUsICdpbWcvJyArIHVdOwogICAgICBpLm9uZXJyb3IgPSAoKSA9PiB7IGNvbnN0IG4gPSBhbHQuc2hpZnQoKTsgaWYgKG4pIGkuc3JjID0gbjsgfTsKICAgICAgaS5hZGRFdmVudExpc3RlbmVyKCdsb2FkJywgKCkgPT4geyBTLmRpcnR5ID0gdHJ1ZTsgfSk7CiAgICAgIGkuc3JjID0ga2V5OyBpbWdzLnNldChrZXksIGkpOwogICAgfQogICAgcmV0dXJuIGk7CiAgfTsKICAvL0BmaW4KICAvL0BzaSBzb3VuZAogIGxldCBhdWRpbyA9IG51bGwsIGFjdHggPSBudWxsOwogIC8vQGZpbgogIC8vIHVpLmZvbnQ6IGZhbWlsaWEgcGFyYSBlbCB0ZXh0byBkaWJ1amFkbyAoc2kgbm8gZXhpc3RlLCBtb25vZXNwYWNpYWRhKSB5IHBhcmEgbG9zIGNvbnRyb2xlcwogIGxldCBmYW1pbHkgPSAnJywgU1QgPSBudWxsOwogIGNvbnN0IGZvbnRPZiA9IChzaXplLCBuYW1lKSA9PiBzaXplICsgJ3B4ICcgKyAobmFtZSA/ICciJyArIG5hbWUgKyAnIiwgJyA6ICcnKSArICdtb25vc3BhY2UnOwogIGNvbnN0IHNldEZvbnQgPSBmID0+IHsgaWYgKGYgIT09IGxmb250KSBjdHguZm9udCA9IGxmb250ID0gZjsgfTsKICAvL0BzaSBzdGFjawogIC8vIGNvbHVtbmEgYXV0b23DoXRpY2EgKHVpLnN0YWNrKTogc2UgYXB1bnRhbiBsb3MgZWxlbWVudG9zIHkgYWwgY2VycmFyIHNlIG1pZGVuIHkgc2UgY2VudHJhbgogIGNvbnN0IGxheW91dFN0YWNrID0gKCkgPT4gewogICAgY29uc3QgZ2FwID0gU1QuZ2FwLCBXID0gTFcoKSwgSCA9IExIKCksIG1heFcgPSBNYXRoLm1heCg0MCwgVyAtIDE2KSwgcm93cyA9IFtdOwogICAgZm9yIChjb25zdCBtIG9mIFNULml0ZW1zKSB7CiAgICAgIGlmIChtWzBdID09PSAndGV4dCcpIHsKICAgICAgICBjb25zdCBbLCB0LCBzaXplLCBjLCBuYW1lXSA9IG07IHNldEZvbnQoZm9udE9mKHNpemUsIG5hbWUpKTsKICAgICAgICBjb25zdCBsaW5lcyA9IFsnJ107ICAgLy8gc2kgbm8gY2FiZSwgc2UgcGFydGUgcG9yIHBhbGFicmFzCiAgICAgICAgZm9yIChjb25zdCB3b3JkIG9mIHQuc3BsaXQoJyAnKSkgeyBjb25zdCBjdXIgPSBsaW5lc1tsaW5lcy5sZW5ndGggLSAxXSwgbmV4dCA9IGN1ciA/IGN1ciArICcgJyArIHdvcmQgOiB3b3JkOyBpZiAoY3VyICYmIGN0eC5tZWFzdXJlVGV4dChuZXh0KS53aWR0aCA+IG1heFcpIGxpbmVzLnB1c2god29yZCk7IGVsc2UgbGluZXNbbGluZXMubGVuZ3RoIC0gMV0gPSBuZXh0OyB9CiAgICAgICAgY29uc3QgbGggPSBNYXRoLnJvdW5kKHNpemUgKiAxLjMpOwogICAgICAgIHJvd3MucHVzaCh7IGg6IGxoICogbGluZXMubGVuZ3RoLCBkcmF3OiB5ID0+IHsgY3R4LmZpbGxTdHlsZSA9IGM7IHNldEZvbnQoZm9udE9mKHNpemUsIG5hbWUpKTsgbGluZXMuZm9yRWFjaCgobCwgaSkgPT4gY3R4LmZpbGxUZXh0KGwsIE1hdGgucm91bmQoKFcgLSBjdHgubWVhc3VyZVRleHQobCkud2lkdGgpIC8gMiAtIFMuY3gpLCB5ICsgaSAqIGxoICsgc2l6ZSAtIFMuY3kpKTsgfSB9KTsKICAgICAgfSBlbHNlIGlmIChtWzBdID09PSAnaW1hZ2UnKSB7ICAgLy8gbGFzIGltw6FnZW5lcyBzZWd1aWRhcyBjb21wYXJ0ZW4gZmlsYQogICAgICAgIGxldCByb3cgPSByb3dzW3Jvd3MubGVuZ3RoIC0gMV07CiAgICAgICAgaWYgKCFyb3cgfHwgIXJvdy5pbWdzIHx8IHJvdy53ICsgZ2FwICsgbVsyXSA+IG1heFcpIHsgcm93ID0geyBoOiAwLCB3OiAtZ2FwLCBpbWdzOiBbXSB9OyByb3dzLnB1c2gocm93KTsgfQogICAgICAgIHJvdy5pbWdzLnB1c2gobSk7IHJvdy53ICs9IGdhcCArIG1bMl07IHJvdy5oID0gTWF0aC5tYXgocm93LmgsIG1bM10pOwogICAgICB9IGVsc2UgaWYgKG1bMF0gPT09ICdzcGFjZScpIHJvd3MucHVzaCh7IGg6IG1bMV0sIGRyYXc6ICgpID0+IHt9IH0pOwogICAgICBlbHNlIHsKICAgICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdHJsXycgKyBtWzFdKTsgaWYgKCFlbCkgY29udGludWU7CiAgICAgICAgY29uc3QgYiA9IGVsLnBhcmVudEVsZW1lbnQgJiYgZWwucGFyZW50RWxlbWVudC50YWdOYW1lID09PSAnTEFCRUwnID8gZWwucGFyZW50RWxlbWVudCA6IGVsOwogICAgICAgIGIuZGF0YXNldC5zdGFjayA9ICcxJzsKICAgICAgICByb3dzLnB1c2goeyBoOiBiLm9mZnNldEhlaWdodCwgZHJhdzogeSA9PiB7IGIuc3R5bGUucG9zaXRpb24gPSAnYWJzb2x1dGUnOyBiLnN0eWxlLmxlZnQgPSBNYXRoLnJvdW5kKChXIC0gYi5vZmZzZXRXaWR0aCkgLyAyIC0gUy5jeCkgKyAncHgnOyBiLnN0eWxlLnRv",
    "cCA9IE1hdGgucm91bmQoeSAtIFMuY3kpICsgJ3B4JzsgfSB9KTsKICAgICAgfQogICAgfQogICAgbGV0IHkgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKChIIC0gcm93cy5yZWR1Y2UoKHMsIHIpID0+IHMgKyByLmgsIDApIC0gZ2FwICogTWF0aC5tYXgoMCwgcm93cy5sZW5ndGggLSAxKSkgLyAyKSk7CiAgICBmb3IgKGNvbnN0IHIgb2Ygcm93cykgewogICAgICBpZiAoci5pbWdzKSB7CiAgICAgICAgbGV0IHggPSBNYXRoLnJvdW5kKChXIC0gci53KSAvIDIgLSBTLmN4KTsKICAgICAgICBmb3IgKGNvbnN0IFssIHUsIHcsIGhdIG9mIHIuaW1ncykgeyBjb25zdCBpID0gaW1nKHUpLCBweCA9IHgsIHB5ID0geSArIE1hdGgucm91bmQoKHIuaCAtIGgpIC8gMikgLSBTLmN5LCBkID0gKCkgPT4geyBpZiAoaS5uYXR1cmFsV2lkdGgpIGN0eC5kcmF3SW1hZ2UoaSwgcHgsIHB5LCB3LCBoKTsgfTsgaWYgKGkuY29tcGxldGUpIGQoKTsgZWxzZSBpLmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWQnLCBkLCB7IG9uY2U6IHRydWUgfSk7IHggKz0gdyArIGdhcDsgfQogICAgICB9IGVsc2Ugci5kcmF3KHkpOwogICAgICB5ICs9IHIuaCArIGdhcDsKICAgIH0KICAgIFNUID0gbnVsbDsKICB9OwogIC8vQGZpbgogIC8vQHNpIHZpc3RhCiAgLy8gbW9kbyBTVkc6IHVuIMKrY3R4wrsgY29uIGxhcyBtaXNtYXMgZnVuY2lvbmVzIGRlbCBsaWVuem8gcXVlIGRpYnVqYSBlbGVtZW50b3MgdmVjdG9yaWFsZXMuIFRyYXMgdWkuY2xlYXIgc2UKICAvLyByZXV0aWxpemFuIGxvcyBkZWwgZm90b2dyYW1hIGFudGVyaW9yIChzaW4gcGFycGFkZW8pIHkgbG9zIHF1ZSBzb2JyZW4gc2UgcXVpdGFuIGFudGVzIGRlIHBpbnRhcgogIGNvbnN0IHN2Z0NvbnRleHQgPSBlbCA9PiB7CiAgICBjb25zdCBOUyA9ICdodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZycsIG1lYXN1cmUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKS5nZXRDb250ZXh0KCcyZCcpOwogICAgbGV0IGF0ID0gMCwgcGVuZGluZyA9IGZhbHNlLCB0ZiA9ICcnLCBwYXRoID0gbnVsbDsKICAgIGNvbnN0IHNhdmVkID0gW107CiAgICBjb25zdCBzd2VlcCA9ICgpID0+IHsgcGVuZGluZyA9IGZhbHNlOyB3aGlsZSAoZWwuY2hpbGROb2Rlcy5sZW5ndGggPiBhdCkgZWwubGFzdENoaWxkLnJlbW92ZSgpOyB9OwogICAgY29uc3Qgc2V0ID0gKG4sIGF0dHJzKSA9PiB7IGZvciAoY29uc3QgayBpbiBhdHRycykgeyBjb25zdCB2ID0gU3RyaW5nKGF0dHJzW2tdKTsgaWYgKG4uZ2V0QXR0cmlidXRlKGspICE9PSB2KSBuLnNldEF0dHJpYnV0ZShrLCB2KTsgfSByZXR1cm4gbjsgfTsKICAgIGNvbnN0IG5vZGUgPSAodGFnLCBhdHRycykgPT4gewogICAgICBpZiAoYXQgPj0gMjAwMDApIHsgZWwuZmlyc3RDaGlsZC5yZW1vdmUoKTsgYXQtLTsgfSAgIC8vIHNpbiB1aS5jbGVhciBubyBzZSBhY3VtdWxhIHNpbiBsw61taXRlCiAgICAgIGxldCBuID0gZWwuY2hpbGROb2Rlc1thdF07CiAgICAgIGlmICghbiB8fCBuLmxvY2FsTmFtZSAhPT0gdGFnKSB7IGNvbnN0IG0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50TlMoTlMsIHRhZyk7IGlmIChuKSBlbC5yZXBsYWNlQ2hpbGQobSwgbik7IGVsc2UgZWwuYXBwZW5kQ2hpbGQobSk7IG4gPSBtOyB9CiAgICAgIGF0Kys7CiAgICAgIHJldHVybiBzZXQobiwgYXR0cnMpOwogICAgfTsKICAgIGNvbnN0IG9wYXF1ZSA9IGMgPT4gIS9eKHJnYmF8aHNsYXx0cmFuc3BhcmVudCl8XiMoWzAtOWEtZl17NH18WzAtOWEtZl17OH0pJC9pLnRlc3QoU3RyaW5nKGMpLnRyaW0oKSk7CiAgICBjb25zdCBib3ggPSAoeCwgeSwgdywgaCkgPT4gKHsgeDogTWF0aC5taW4oeCwgeCArIHcpLCB5OiBNYXRoLm1pbih5LCB5ICsgaCksIHdpZHRoOiBNYXRoLmFicyh3KSwgaGVpZ2h0OiBNYXRoLmFicyhoKSB9KTsKICAgIHJldHVybiB7CiAgICAgIGZpbGxTdHlsZTogJyMwMDAnLCBzdHJva2VTdHlsZTogJyMwMDAnLCBmb250OiAnMTBweCBtb25vc3BhY2UnLAogICAgICBjbGVhclJlY3QoKSB7IGF0ID0gMDsgaWYgKCFwZW5kaW5nKSB7IHBlbmRpbmcgPSB0cnVlOyByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoc3dlZXApOyB9IH0sCiAgICAgIGZpbGxSZWN0KHgsIHksIHcsIGgpIHsKICAgICAgICBpZiAoIXRmICYmIHggPD0gMCAmJiB5IDw9IDAgJiYgeCArIHcgPj0gTFcoKSAmJiB5ICsgaCA+PSBMSCgpICYmIG9wYXF1ZSh0aGlzLmZpbGxTdHlsZSkpIHsgYXQgPSAwOyBpZiAoIXBlbmRpbmcpIHsgcGVuZGluZyA9IHRydWU7IHJlcXVlc3RBbmltYXRpb25GcmFtZShzd2VlcCk7IH0gfQogICAgICAgIG5vZGUoJ3JlY3QnLCB7IC4uLmJveCh4LCB5LCB3LCBoKSwgZmlsbDogdGhpcy5maWxsU3R5bGUsIHRyYW5zZm9ybTogdGYgfSk7CiAgICAgIH0sCiAgICAgIGJlZ2luUGF0aCgpIHsgcGF0aCA9IHsgZDogJycsIGFyYzogbnVsbCB9OyB9LAogICAgICBhcmMoeCwgeSwgcikgeyBwYXRoLmFyYyA9IFt4LCB5LCByXTsgfSwKICAgICAgbW92ZVRvKHgsIHkpIHsgcGF0aC5kICs9ICdNJyArIHggKyAnICcgKyB5OyB9LAogICAgICBsaW5lVG8oeCwgeSkgeyBwYXRoLmQgKz0gJ0wnICsgeCArICcgJyArIHk7IH0sCiAgICAgIGZpbGwoKSB7IGlmIChwYXRoICYmIHBhdGguYXJjKSBub2RlKCdjaXJjbGUnLCB7IGN4OiBwYXRoLmFyY1swXSwgY3k6IHBhdGguYXJjWzFdLCByOiBNYXRoLm1heCgwLCBwYXRoLmFyY1syXSksIGZpbGw6IHRoaXMuZmlsbFN0eWxlLCB0cmFuc2Zvcm06IHRmIH0pOyB9LAogICAgICBzdHJva2UoKSB7IGlmIChwYXRoKSBub2RlKCdwYXRoJywgeyBkOiBwYXRoLmQsIHN0cm9rZTogdGhpcy5zdHJva2VTdHlsZSwgJ3N0cm9rZS13aWR0aCc6IDEsIGZpbGw6ICdub25lJywgdHJhbnNmb3JtOiB0ZiB9KTsgfSwKICAgICAgZmlsbFRleHQodCwgeCwgeSkgewogICAgICAgIGNvbnN0IG4gPSBub2RlKCd0ZXh0JywgeyB4LCB5LCBmaWxsOiB0aGlzLmZpbGxTdHlsZSwgdHJhbnNmb3JtOiB0Ziwgc3R5bGU6ICd3aGl0ZS1zcGFjZTpwcmU7Zm9udDonICsgdGhpcy5mb250IH0pOwogICAgICAgIGlmIChuLnRleHRDb250ZW50ICE9PSBTdHJpbmcodCkpIG4udGV4dENvbnRlbnQgPSB0OwogICAgICB9LAogICAgICBtZWFzdXJlVGV4dCh0KSB7IG1lYXN1cmUuZm9udCA9IHRoaXMuZm9udDsgcmV0dXJuIG1lYXN1cmUubWVhc3VyZVRleHQodCk7IH0sCiAgICAgIGRyYXdJbWFnZShpLCAuLi5hKSB7CiAgICAgICAgaWYgKCFpLm5hdHVyYWxXaWR0aCkgcmV0dXJuOwogICAgICAgIGlmIChhLmxlbmd0aCA8IDgpIHsKICAgICAgICAgIGNvbnN0IFt4LCB5LCB3ID0gaS5uYXR1cmFsV2lkdGgsIGggPSBpLm5hdHVyYWxIZWlnaHRdID0gYTsKICAgICAgICAgIG5vZGUoJ2ltYWdlJywgeyBocmVmOiBpLnNyYywgLi4uYm94KHgsIHksIHcsIGgpLCBwcmVzZXJ2ZUFzcGVjdFJhdGlvOiAnbm9uZScsIHRyYW5zZm9ybTogdGYgfSk7CiAgICAgICAgfSBlbHNlIHsgICAvLyB0cm96byBkZSB1bmEgaG9qYSBkZSBzcHJpdGVzOiB1biA8c3ZnPiBpbnRlcmlvciBxdWUgcmVjb3J0YQogICAgICAgICAgY29uc3QgW3N4LCBzeSwgc3csIHNoLCB4LCB5LCB3LCBoXSA9IGEsIGcgPSBub2RlKCdnJywgeyB0cmFuc2Zvcm06IHRmIH0pOwogICAgICAgICAgY29uc3QgcyA9IGcuZmlyc3RDaGlsZCB8fCBnLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhOUywgJ3N2ZycpKTsKICAgICAgICAgIHNldChzLCB7IC4uLmJveCh4LCB5LCB3LCBoKSwgdmlld0JveDogW3N4LCBzeSwgc3csIHNoXS5qb2luKCcgJyksIHByZXNlcnZlQXNwZWN0UmF0aW86ICdub25lJyB9KTsKICAgICAgICAgIGNvbnN0IG0gPSBzLmZpcnN0Q2hpbGQgfHwgcy5hcHBlbmRDaGlsZChkb2N1bWVudC5jcmVhdGVFbGVtZW50TlMoTlMsICdpbWFnZScpKTsKICAgICAgICAgIHNldChtLCB7IGhyZWY6IGkuc3JjLCB3aWR0aDogaS5uYXR1cmFsV2lkdGgsIGhlaWdodDogaS5uYXR1cmFsSGVpZ2h0IH0pOwogICAgICAgIH0KICAgICAgfSwKICAgICAgc2hhcGUoaywgeCwgeSwgdywgaCwgZmlsbCwgc3Ryb2tlLCBnKSB7CiAgICAgICAgY29uc3QgYSA9IHsgZmlsbCwgc3Ryb2tlLCAnc3Ryb2tlLXdpZHRoJzogZywgdHJhbnNmb3JtOiB0ZiB9OwogICAgICAgIGlmIChrID09PSAwKSBub2RlKCdyZWN0JywgeyAuLi5ib3goeCwgeSwgdywgaCksIC4uLmEgfSk7CiAgICAgICAgZWxzZSBpZiAoayA9PT0gMSkgbm9kZSgnZWxsaXBzZScsIHsgY3g6IHgsIGN5OiB5LCByeDogTWF0aC5hYnModykgLyAyLCByeTogTWF0aC5hYnMoaCkgLyAyLCAuLi5hIH0pOwogICAgICAgIGVsc2Ugbm9kZSgnbGluZScsIHsgeDE6IHgsIHkxOiB5LCB4MjogdywgeTI6IGgsICdzdHJva2UtbGluZWNhcCc6ICdyb3VuZCcsIC4uLmEgfSk7CiAgICAgIH0sCiAgICAgIHNhdmUoKSB7IHNhdmVkLnB1c2godGYpOyB9LCByZXN0b3JlKCkgeyB0ZiA9IHNhdmVkLnBvcCgpID8/ICcnOyB9LAogICAgICB0cmFuc2xhdGUoeCwgeSkgeyB0ZiArPSAndHJhbnNsYXRlKCcgKyB4ICsgJyAnICsgeSArICcpJzsgfSwKICAgICAgcm90YXRlKHIpIHsgdGYgKz0gJ3JvdGF0ZSgnICsgciAqIDE4MCAvIE1hdGguUEkgKyAnKSc7IH0sCiAgICAgIHNjYWxlKHgsIHkpIHsgdGYgKz0gJ3NjYWxlKCcgKyB4ICsgJyAnICsgeSArICcpJzsgfSwKICAgIH07CiAgfTsKICBjb25zdCB0b1N2ZyA9ICgpID0+IHsKICAgIGlmIChzdmcpIHJldHVybjsKICAgIHN2ZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUygnaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnLCAnc3ZnJyk7CiAgICBzdmcuaWQgPSAnc3BrLXN2Zyc7CiAgICBzdmcuc2V0QXR0cmlidXRlKCd3aWR0aCcsIExXKCkpOyBzdmcuc2V0QXR0cmlidXRlKCdoZWlnaHQnLCBMSCgpKTsKICAgIHN2Zy5zdHlsZS5jc3NUZXh0ID0gJ3Bvc2l0aW9uOmFic29sdXRlO2xlZnQ6MDt0b3A6MDt6LWluZGV4OjE7ZGlzcGxheTpibG9jaztvdmVyZmxvdzpoaWRkZW47dG91Y2gtYWN0aW9uOm5vbmU7dXNlci1zZWxlY3Q6bm9uZSc7CiAgICBjdi5hZnRlcihzdmcpOyBjdi5zdHlsZS52aXNpYmlsaXR5ID0gJ2hpZGRlbic7CiAgICBjdHggPSBzdmdDb250ZXh0KHN2Zyk7IGxmb250ID0gJyc7IGlmICghUy5jbW9kZSkgb3BzID0gbnVsbDsgZWxzZSBTLmRpcnR5ID0gdHJ1ZTsKICAgIGlmIChTLmZpeGVkKSBjZW50ZXIoKTsKICB9OwogIC8vQGZpbgogIGlmIChCUikgc2V0VGltZW91dCgoKSA9PiBCUi5yZWFkeSgpLCAwKTsKICBjb25zdCBhcGkgPSB7CiAgICBTLAogICAgLy9Ac2kgd2lkZ2V0cwogICAgY3JlYXRlLCBhZGQsCiAgICAvL0BmaW4KICAgIHdpbmRvdyh0LCB3LCBoKSB7IGRvY3VtZW50LnRpdGxlID0gdDsgdyA9IE51bWJlcih3KTsgaCA9IE51bWJlcihoKTsgaWYgKHcgPiAwICYmIGggPiAwICYmICFmbHVpZCgpKSB7IFMuZml4ZWQgPSB7IHcsIGggfTsgY3Yud2lkdGggPSB3OyBjdi5oZWlnaHQgPSBoOyBTLnJlcyA9IDE7IG9wcyA9IFtdOyBsZm9udCA9ICcnOyBpZiAoc3ZnKSB7IHN2Zy5zZXRBdHRyaWJ1dGUoJ3dpZHRoJywgdyk7IHN2Zy5zZXRBdHRyaWJ1dGUoJ2hlaWdodCcsIGgpOyB9IGNlbnRlcigpOyB9IH0sCiAgICB3YWl0OiBtcyA9PiBuZXcgUHJvbWlzZShyID0+IHNldFRpbWVvdXQociwgTWF0aC5tYXgoMCwgTnVtYmVyKG1zKSkpKSwKICAgIC8vIGNvbiB2ZW50YW5hIGRlIHRhbWHDsW8gZmlqbywgZWwgY29sb3IgZGUgdWkuY2xlYXIgY3VicmUgdGFtYmnDqW4gbG8gcXVlIHNvYnJlIGFscmVkZWRvcgogICAgY2xlYXIoYykgeyBTVCA9IG51bGw7IGN0eC5maWxsU3R5bGUgPSBjOyBjdHguZmlsbFJlY3QoMCwgMCwgTFcoKSwgTEgoKSk7IGlmIChTLmZpeGVkICYmIFMuYmcgIT09IGMpIG1hcmdpbnMoYyk7IH0sCiAgICByZWN0KHgsIHksIHcsIGgsIGMpIHsgY3R4LmZpbGxTdHlsZSA9IGM7IGN0eC5maWxsUmVjdChOdW1iZXIoeCksIE51bWJlcih5KSwgTnVtYmVyKHcpLCBOdW1iZXIoaCkpOyB9LAogICAgY2lyY2xlKHgsIHksIHIsIGMpIHsgY3R4",
    "LmZpbGxTdHlsZSA9IGM7IGN0eC5iZWdpblBhdGgoKTsgY3R4LmFyYyhOdW1iZXIoeCksIE51bWJlcih5KSwgTnVtYmVyKHIpLCAwLCA2LjI4MzIpOyBjdHguZmlsbCgpOyB9LAogICAgbGluZSh4MSwgeTEsIHgyLCB5MiwgYykgeyBjdHguc3Ryb2tlU3R5bGUgPSBjOyBjdHguYmVnaW5QYXRoKCk7IGN0eC5tb3ZlVG8oTnVtYmVyKHgxKSwgTnVtYmVyKHkxKSk7IGN0eC5saW5lVG8oTnVtYmVyKHgyKSwgTnVtYmVyKHkyKSk7IGN0eC5zdHJva2UoKTsgfSwKICAgIC8vIGZpZ3VyYSBjb24gZXN0aWxvIChtw7NkdWxvcyBkcmF3IHkgdWkpOiAwID0gcmVjdMOhbmd1bG8sIDEgPSBlbGlwc2UgKGNlbnRybywgYW5jaG8sIGFsdG8pLCAyID0gbMOtbmVhOyAiIiA9IHNpbiByZWxsZW5vIC8gc2luIGJvcmRlCiAgICBzaGFwZShrLCB4LCB5LCB3LCBoLCBmLCBzLCBnKSB7CiAgICAgIGsgPSBOdW1iZXIoayk7IHggPSBOdW1iZXIoeCk7IHkgPSBOdW1iZXIoeSk7IHcgPSBOdW1iZXIodyk7IGggPSBOdW1iZXIoaCk7IGcgPSBOdW1iZXIoZyk7CiAgICAgIGNvbnN0IGZpbGwgPSBrICE9PSAyICYmIGYsIHN0cm9rZSA9IHMgJiYgZyA+IDA7CiAgICAgIGlmIChzdmcpIHJldHVybiBjdHguc2hhcGUoaywgeCwgeSwgdywgaCwgZmlsbCB8fCAnbm9uZScsIHN0cm9rZSA/IHMgOiAnbm9uZScsIGcpOwogICAgICBjdHguYmVnaW5QYXRoKCk7CiAgICAgIGlmIChrID09PSAwKSBjdHgucmVjdCh4LCB5LCB3LCBoKTsKICAgICAgZWxzZSBpZiAoayA9PT0gMSkgY3R4LmVsbGlwc2UoeCwgeSwgTWF0aC5hYnModykgLyAyLCBNYXRoLmFicyhoKSAvIDIsIDAsIDAsIDYuMjgzMik7CiAgICAgIGVsc2UgeyBjdHgubW92ZVRvKHgsIHkpOyBjdHgubGluZVRvKHcsIGgpOyB9CiAgICAgIGlmIChmaWxsKSB7IGN0eC5maWxsU3R5bGUgPSBmOyBjdHguZmlsbCgpOyB9CiAgICAgIGlmIChzdHJva2UpIHsgY3R4LnN0cm9rZVN0eWxlID0gczsgY3R4LmxpbmVXaWR0aCA9IGc7IGlmIChrID09PSAyKSBjdHgubGluZUNhcCA9ICdyb3VuZCc7IGN0eC5zdHJva2UoKTsgY3R4LmxpbmVXaWR0aCA9IDE7IGN0eC5saW5lQ2FwID0gJ2J1dHQnOyB9CiAgICB9LAogICAgLy9Ac2kgbWVkaWEKICAgIC8vIGZvdG8sIG3DunNpY2EgbyB2w61kZW8gKHVpLm9wZW4gLyB1aS5tZWRpYSkuIENvbiBhbmNobyBvIGFsdG8gMCBvY3VwYSBsYSB2ZW50YW5hOyBgbmFtZWAgZGEgZWwgdGlwbzsgdXJsICcnIGxvcyBxdWl0YQogICAgbWVkaWEodXJsLCBuYW1lLCB4LCB5LCB3LCBoKSB7CiAgICAgIGlmICghdXJsKSB7IGZvciAoY29uc3QgZSBvZiBsYXllci5xdWVyeVNlbGVjdG9yQWxsKCcuc3BrLW1lZGlhJykpIGUucmVtb3ZlKCk7IHJldHVybjsgfQogICAgICB4ID0gTnVtYmVyKHgpOyB5ID0gTnVtYmVyKHkpOyB3ID0gTnVtYmVyKHcpOyBoID0gTnVtYmVyKGgpOwogICAgICBjb25zdCBmdWxsID0gISh3ID4gMCAmJiBoID4gMCksIHBvcyA9IGZ1bGwgPyAnZnVsbCcgOiBbeCwgeSwgdywgaF0uam9pbignLCcpOwogICAgICBjb25zdCBvbGQgPSBsYXllci5xdWVyeVNlbGVjdG9yKCcuc3BrLW1lZGlhW2RhdGEtcG9zPSInICsgcG9zICsgJyJdJyk7CiAgICAgIGlmIChvbGQpIHsgaWYgKG9sZC5kYXRhc2V0LnVybCA9PT0gdXJsKSByZXR1cm47IG9sZC5yZW1vdmUoKTsgfQogICAgICBjb25zdCBleHQgPSBTdHJpbmcobmFtZSB8fCB1cmwpLnNwbGl0KC9bPyNdLylbMF0uc3BsaXQoJy4nKS5wb3AoKS50b0xvd2VyQ2FzZSgpOwogICAgICBjb25zdCB0YWcgPSAvXihwbmd8anBlP2d8Z2lmfHdlYnB8Ym1wfHN2ZykkLy50ZXN0KGV4dCkgPyAnaW1nJyA6IC9eKG1wNHxtNHZ8d2VibXxvZ3Z8bW92fG1rdikkLy50ZXN0KGV4dCkgPyAndmlkZW8nIDogJ2F1ZGlvJzsKICAgICAgY29uc3QgYm94ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2JyksIG0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KHRhZyk7CiAgICAgIGJveC5jbGFzc05hbWUgPSAnc3BrLW1lZGlhIHNway1jdHJsJzsgYm94LmRhdGFzZXQucG9zID0gcG9zOyBib3guZGF0YXNldC51cmwgPSB1cmw7CiAgICAgIGJveC5zdHlsZS5jc3NUZXh0ID0gJ3Bvc2l0aW9uOmFic29sdXRlO2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50ZXI7Z2FwOjEycHg7b3ZlcmZsb3c6aGlkZGVuOycKICAgICAgICArIChmdWxsID8gJ2xlZnQ6MDt0b3A6MDt3aWR0aDoxMDAlO2hlaWdodDoxMDAlO2JhY2tncm91bmQ6IzAwMDtjb2xvcjojZWVlJyA6ICdsZWZ0OicgKyB4ICsgJ3B4O3RvcDonICsgeSArICdweDt3aWR0aDonICsgdyArICdweDtoZWlnaHQ6JyArIGggKyAncHgnICsgKHRhZyA9PT0gJ2F1ZGlvJyA/ICc7YmFja2dyb3VuZDojMjIyO2NvbG9yOiNlZWU7Ym9yZGVyLXJhZGl1czo4cHgnIDogJycpKTsKICAgICAgaWYgKHRhZyA9PT0gJ2F1ZGlvJykgewogICAgICAgIGNvbnN0IHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTsgdC50ZXh0Q29udGVudCA9IFN0cmluZyhuYW1lIHx8IHVybCkuc3BsaXQoJy8nKS5wb3AoKTsgYm94LmFwcGVuZENoaWxkKHQpOwogICAgICAgIG0uc3R5bGUud2lkdGggPSAnOTAlJzsKICAgICAgfSBlbHNlIG0uc3R5bGUuY3NzVGV4dCA9ICd3aWR0aDoxMDAlO2hlaWdodDoxMDAlO29iamVjdC1maXQ6Y29udGFpbjttaW4taGVpZ2h0OjAnOwogICAgICBpZiAodGFnICE9PSAnaW1nJykgeyBtLmNvbnRyb2xzID0gdHJ1ZTsgbS5hdXRvcGxheSA9IHRydWU7IH0KICAgICAgbS5vbmVycm9yID0gKCkgPT4geyBib3gudGV4dENvbnRlbnQgPSAnTm8gcHVlZG8gYWJyaXIgJyArIChuYW1lIHx8IHVybCkgKyAnIChmb3JtYXRvIG8gY8OzZGVjIG5vIGFkbWl0aWRvKSc7IH07CiAgICAgIG0uc3JjID0gX19zYmEodXJsKTsgYm94LmFwcGVuZENoaWxkKG0pOyBsYXllci5hcHBlbmRDaGlsZChib3gpOwogICAgfSwKICAgIC8vQGZpbgogICAgdGV4dCh4LCB5LCB0LCBjLCBzaXplLCBmYW0pIHsgY3R4LmZpbGxTdHlsZSA9IGM7IHNldEZvbnQoZm9udE9mKHNpemUgPz8gMTYsIGZhbSA/PyBmYW1pbHkpKTsgY3R4LmZpbGxUZXh0KHQsIE51bWJlcih4KSwgTnVtYmVyKHkpKTsgfSwKICAgIHRleHRDZW50ZXIoeSwgdCwgc2l6ZSwgYywgZmFtKSB7IGN0eC5maWxsU3R5bGUgPSBjOyBzZXRGb250KGZvbnRPZihOdW1iZXIoc2l6ZSksIGZhbSA/PyBmYW1pbHkpKTsgY3R4LmZpbGxUZXh0KHQsIE1hdGgucm91bmQoKExXKCkgLSBjdHgubWVhc3VyZVRleHQodCkud2lkdGgpIC8gMiAtIFMuY3gpLCBOdW1iZXIoeSkpOyB9LAogICAgZm9udChuKSB7CiAgICAgIGZhbWlseSA9IFN0cmluZyhuKS5yZXBsYWNlKC9bXlxwe0x9XHB7Tn0gXy1dL2d1LCAnJyk7CiAgICAgIGxldCBzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcGstZm9udCcpOwogICAgICBpZiAoIXN0KSB7IHN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3R5bGUnKTsgc3QuaWQgPSAnc3BrLWZvbnQnOyBkb2N1bWVudC5oZWFkLmFwcGVuZENoaWxkKHN0KTsgfQogICAgICBjb25zdCBjc3MgPSBmYW1pbHkgPyAnI3Nway11aS1sYXllciAuc3BrLWN0cmx7Zm9udC1mYW1pbHk6IicgKyBmYW1pbHkgKyAnIixzeXN0ZW0tdWksc2Fucy1zZXJpZiAhaW1wb3J0YW50fScgOiAnJzsKICAgICAgaWYgKHN0LnRleHRDb250ZW50ICE9PSBjc3MpIHN0LnRleHRDb250ZW50ID0gY3NzOwogICAgfSwKICAgIC8vQHNpIHN0YWNrCiAgICBzdGFjayhnYXApIHsgU1QgPSB7IGdhcDogTnVtYmVyKGdhcCksIGl0ZW1zOiBbXSB9OyB9LAogICAgc3RhY2tUZXh0KHQsIHNpemUsIGMsIGZhbSkgeyBpZiAoU1QpIFNULml0ZW1zLnB1c2goWyd0ZXh0JywgU3RyaW5nKHQpLCBOdW1iZXIoc2l6ZSksIGMsIGZhbSA/PyBmYW1pbHldKTsgfSwKICAgIHN0YWNrSW1hZ2UodSwgdywgaCkgeyBpZiAoU1QpIFNULml0ZW1zLnB1c2goWydpbWFnZScsIHUsIE51bWJlcih3KSwgTnVtYmVyKGgpXSk7IH0sCiAgICBzdGFja1NwYWNlKGgpIHsgaWYgKFNUKSBTVC5pdGVtcy5wdXNoKFsnc3BhY2UnLCBOdW1iZXIoaCldKTsgfSwKICAgIHN0YWNrVWkoaWQpIHsgaWYgKFNUKSBTVC5pdGVtcy5wdXNoKFsndWknLCBOdW1iZXIoaWQpXSk7IH0sCiAgICBzdGFja0VuZCgpIHsgaWYgKFNUKSBsYXlvdXRTdGFjaygpOyB9LAogICAgLy9AZmluCiAgICAvL0BzaSBpbWFnZXMKICAgIHNwcml0ZSh1LCBzeCwgc3ksIHN3LCBzaCwgeCwgeSwgdywgaCkgeyBjb25zdCBpID0gaW1nKHUpLCBmID0gKCkgPT4geyBpZiAoaS5uYXR1cmFsV2lkdGgpIGN0eC5kcmF3SW1hZ2UoaSwgTnVtYmVyKHN4KSwgTnVtYmVyKHN5KSwgTnVtYmVyKHN3KSwgTnVtYmVyKHNoKSwgTnVtYmVyKHgpLCBOdW1iZXIoeSksIE51bWJlcih3KSwgTnVtYmVyKGgpKTsgfTsgaWYgKGkuY29tcGxldGUpIGYoKTsgZWxzZSBpLmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWQnLCBmLCB7IG9uY2U6IHRydWUgfSk7IH0sCiAgICBzcHJpdGVFeCh1LCBzeCwgc3ksIHN3LCBzaCwgeCwgeSwgdywgaCwgYSwgZikgeyBjb25zdCBpID0gaW1nKHUpLCBmbCA9IE51bWJlcihmKSwgZCA9ICgpID0+IHsgaWYgKCFpLm5hdHVyYWxXaWR0aCkgcmV0dXJuOyBjdHguc2F2ZSgpOyBjdHgudHJhbnNsYXRlKE51bWJlcih4KSArIE51bWJlcih3KSAvIDIsIE51bWJlcih5KSArIE51bWJlcihoKSAvIDIpOyBjdHgucm90YXRlKE51bWJlcihhKSAqIE1hdGguUEkgLyAxODApOyBjdHguc2NhbGUoZmwgJiAxID8gLTEgOiAxLCBmbCAmIDIgPyAtMSA6IDEpOyBjdHguZHJhd0ltYWdlKGksIE51bWJlcihzeCksIE51bWJlcihzeSksIE51bWJlcihzdyksIE51bWJlcihzaCksIC1OdW1iZXIodykgLyAyLCAtTnVtYmVyKGgpIC8gMiwgTnVtYmVyKHcpLCBOdW1iZXIoaCkpOyBjdHgucmVzdG9yZSgpOyB9OyBpZiAoaS5jb21wbGV0ZSkgZCgpOyBlbHNlIGkuYWRkRXZlbnRMaXN0ZW5lcignbG9hZCcsIGQsIHsgb25jZTogdHJ1ZSB9KTsgfSwKICAgIC8vQGZpbgogICAgLy9Ac2kgc291bmQKICAgIHRvbmUoaHosIG1zKSB7IHRyeSB7IGNvbnN0IEFDID0gd2luZG93LkF1ZGlvQ29udGV4dCB8fCB3aW5kb3cud2Via2l0QXVkaW9Db250ZXh0OyBhY3R4ID0gYWN0eCB8fCBuZXcgQUMoKTsgY29uc3QgbyA9IGFjdHguY3JlYXRlT3NjaWxsYXRvcigpLCBnID0gYWN0eC5jcmVhdGVHYWluKCk7IG8udHlwZSA9ICdzcXVhcmUnOyBvLmZyZXF1ZW5jeS52YWx1ZSA9IE51bWJlcihoeik7IGcuZ2Fpbi52YWx1ZSA9IDAuMDg7IG8uY29ubmVjdChnKTsgZy5jb25uZWN0KGFjdHguZGVzdGluYXRpb24pOyBvLnN0YXJ0KCk7IG8uc3RvcChhY3R4LmN1cnJlbnRUaW1lICsgTWF0aC5tYXgoMSwgTnVtYmVyKG1zKSkgLyAxMDAwKTsgfSBjYXRjaCAoZSkgeyBjb25zb2xlLmVycm9yKGUpOyB9IH0sCiAgICAvL0BmaW4KICAgIC8vQHNpIGltYWdlcwogICAgaW1hZ2UodSwgeCwgeSwgdywgaCkgeyBjb25zdCBpID0gaW1nKHUpLCBmID0gKCkgPT4geyBpZiAoaS5uYXR1cmFsV2lkdGgpIHcgPT09IHVuZGVmaW5lZCA/IGN0eC5kcmF3SW1hZ2UoaSwgTnVtYmVyKHgpLCBOdW1iZXIoeSkpIDogY3R4LmRyYXdJbWFnZShpLCBOdW1iZXIoeCksIE51bWJlcih5KSwgTnVtYmVyKHcpLCBOdW1iZXIoaCkpOyB9OyBpZiAoaS5jb21wbGV0ZSkgZigpOyBlbHNlIGkuYWRkRXZlbnRMaXN0ZW5lcignbG9hZCcsIGYsIHsgb25jZTogdHJ1ZSB9KTsgfSwKICAgIC8vQGZpbgogICAgLy9Ac2kgd2lkZ2V0cwogICAgYm94KGtpbmQsIGdhcCwgY29scywgZmlkKSB7IGNvbnN0IHRhZyA9IGtpbmQgPT09IDBuID8gJ3JvdycgOiBraW5kID09PSAxbiA/ICdjb2wnIDogJ2dyaWQnOyBjb25zdCBpZCA9IE51bWJlcihjcmVhdGUodGFnLCAwLCAwLCAwLCAwLCBNYXRoLm1heChOdW1iZXIoZ2FwKSwgMCkgKyAnfCcgKyBNYXRoLm1heChOdW1iZXIoY29scyksIDEpLCBmaWQpKTsgUy5sYXlvdXQucHVzaChpZCk7IHJldHVybiBCaWdJbnQoaWQpOyB9LAogICAgZW5kKCkgeyBp",
    "ZiAoIVMubGF5b3V0LnBvcCgpKSB0aHJvdyBuZXcgU2JFcnJvcigndWkuZW5kKCk6IG5vIGhheSBuaW5nw7puIGNvbnRlbmVkb3IgYWJpZXJ0bycpOyB9LAogICAgc2V0VGV4dChpZCwgdCkgeyBpZiAoIUJSKSBTLnRleHRzLnNldChOdW1iZXIoaWQpLCB0KTsgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybF8nICsgaWQpOyBpZiAoIWVsKSByZXR1cm47IGlmIChlbC50YWdOYW1lID09PSAnSU5QVVQnIHx8IGVsLnRhZ05hbWUgPT09ICdURVhUQVJFQScgfHwgZWwudGFnTmFtZSA9PT0gJ1NFTEVDVCcpIGVsLnZhbHVlID0gdDsgZWxzZSBlbC5pbm5lclRleHQgPSB0OyB9LAogICAgLy9AZmluCiAgICAvL0BzaSBwcm9wcwogICAgc2V0KGlkLCBwcm9wLCB2KSB7IGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmxfJyArIGlkKTsgaWYgKCFlbCkgcmV0dXJuOyBjb25zdCBib3ggPSBlbC5wYXJlbnRFbGVtZW50ICYmIGVsLnBhcmVudEVsZW1lbnQudGFnTmFtZSA9PT0gJ0xBQkVMJyA/IGVsLnBhcmVudEVsZW1lbnQgOiBlbDsgY29uc3Qgb24gPSB2ID09PSAndHJ1ZScgfHwgdiA9PT0gJzEnIHx8IHYgPT09ICdUcnVlJywgcHggPSB4ID0+IHYgKyAncHgnOyBzd2l0Y2ggKFN0cmluZyhwcm9wKS50b0xvd2VyQ2FzZSgpKSB7IGNhc2UgJ2NhbWVyYSc6IGF2KE51bWJlcihpZCksIGVsLCAnY2FtZXJhJywgdik7IGJyZWFrOyBjYXNlICdtaWMnOiBhdihOdW1iZXIoaWQpLCBlbCwgJ21pYycsIHYpOyBicmVhazsgY2FzZSAnZW5hYmxlZCc6IGVsLmRpc2FibGVkID0gIW9uOyBlbC5zdHlsZS5vcGFjaXR5ID0gb24gPyAnJyA6ICcwLjUnOyBlbC5zdHlsZS5wb2ludGVyRXZlbnRzID0gb24gPyAnJyA6ICdub25lJzsgYnJlYWs7IGNhc2UgJ3Zpc2libGUnOiBib3guc3R5bGUuZGlzcGxheSA9IG9uID8gJycgOiAnbm9uZSc7IGJyZWFrOyBjYXNlICdsZWZ0JzogYm94LnN0eWxlLmxlZnQgPSBweCgpOyBicmVhazsgY2FzZSAndG9wJzogYm94LnN0eWxlLnRvcCA9IHB4KCk7IGJyZWFrOyBjYXNlICd3aWR0aCc6IGJveC5zdHlsZS53aWR0aCA9IHB4KCk7IGJyZWFrOyBjYXNlICdoZWlnaHQnOiBib3guc3R5bGUuaGVpZ2h0ID0gcHgoKTsgYnJlYWs7IGNhc2UgJ2JhY2tjb2xvcic6IGJveC5zdHlsZS5zZXRQcm9wZXJ0eSgnYmFja2dyb3VuZCcsIHYsICdpbXBvcnRhbnQnKTsgYnJlYWs7IGNhc2UgJ2ZvcmVjb2xvcic6IGJveC5zdHlsZS5zZXRQcm9wZXJ0eSgnY29sb3InLCB2LCAnaW1wb3J0YW50Jyk7IGJyZWFrOyBjYXNlICdmb250c2l6ZSc6IGJveC5zdHlsZS5mb250U2l6ZSA9IHB4KCk7IGJyZWFrOyBjYXNlICdib2xkJzogYm94LnN0eWxlLmZvbnRXZWlnaHQgPSBvbiA/ICc3MDAnIDogJyc7IGJyZWFrOyBjYXNlICdncm91cCc6IGVsLm5hbWUgPSAnc3BrLWctJyArIHY7IGJyZWFrOyBjYXNlICdraW5kJzogaWYgKHYgPT09ICdyYWRpbycpIHsgZWwudHlwZSA9ICdyYWRpbyc7IGVsLm5hbWUgPSBlbC5uYW1lICYmIGVsLm5hbWUgIT09ICdzcGstcmFkaW9zJyA/IGVsLm5hbWUgOiAnc3BrLXJhZGlvcyc7IGlmICghZWwuX19yZCkgeyBlbC5fX3JkID0gMTsgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4geyBpZiAoIWVsLmNoZWNrZWQpIHJldHVybjsgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnaW5wdXRbdHlwZT1yYWRpb10nKS5mb3JFYWNoKG8gPT4geyBpZiAoby5uYW1lICE9PSBlbC5uYW1lKSByZXR1cm47IGlmIChvICE9PSBlbCkgeyBvLmNoZWNrZWQgPSBmYWxzZTsgby5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgnY2hhbmdlJykpOyB9IH0pOyB9KTsgfSB9IGVsc2UgaWYgKHYgPT09ICdzd2l0Y2gnKSB7IGlmICghZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nway1zdy1jc3MnKSkgeyBjb25zdCBzdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3N0eWxlJyk7IHN0LmlkID0gJ3Nway1zdy1jc3MnOyBzdC50ZXh0Q29udGVudCA9ICcuc3BrLXN3aXRjaHthcHBlYXJhbmNlOm5vbmU7LXdlYmtpdC1hcHBlYXJhbmNlOm5vbmU7d2lkdGg6NDBweCFpbXBvcnRhbnQ7aGVpZ2h0OjIycHghaW1wb3J0YW50O2JvcmRlci1yYWRpdXM6MTFweDtiYWNrZ3JvdW5kOiM4YThmOTg7cG9zaXRpb246cmVsYXRpdmU7Y3Vyc29yOnBvaW50ZXI7dHJhbnNpdGlvbjpiYWNrZ3JvdW5kIC4xNXM7ZmxleDpub25lfS5zcGstc3dpdGNoOmNoZWNrZWR7YmFja2dyb3VuZDojNjc1MGE0fS5zcGstc3dpdGNoOjphZnRlcntjb250ZW50OiIiO3Bvc2l0aW9uOmFic29sdXRlO3RvcDoycHg7bGVmdDoycHg7d2lkdGg6MThweDtoZWlnaHQ6MThweDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOiNmZmY7dHJhbnNpdGlvbjpsZWZ0IC4xNXN9LnNway1zd2l0Y2g6Y2hlY2tlZDo6YWZ0ZXJ7bGVmdDoyMHB4fSc7IGRvY3VtZW50LmhlYWQuYXBwZW5kQ2hpbGQoc3QpOyB9IGVsLmNsYXNzTGlzdC5hZGQoJ3Nway1zd2l0Y2gnKTsgfSBlbHNlIGlmICh2ID09PSAnbnVtYmVyJykgZWwudHlwZSA9ICdudW1iZXInOyBicmVhazsgY2FzZSAnYWxpZ24nOiBib3guc3R5bGUuanVzdGlmeUNvbnRlbnQgPSB2OyBib3guc3R5bGUudGV4dEFsaWduID0gdjsgYnJlYWs7IGNhc2UgJ3ZhbHVlJzogZWwudmFsdWUgPSB2OyBpZiAoIUJSKSBTLnRleHRzLnNldChOdW1iZXIoaWQpLCBlbC52YWx1ZSk7IGJyZWFrOyBjYXNlICdjaGVja2VkJzogZWwuY2hlY2tlZCA9IG9uOyBpZiAoIUJSKSBTLnRleHRzLnNldChOdW1iZXIoaWQpLCBvbiA/ICcxJyA6ICcwJyk7IGJyZWFrOyB9IH0sCiAgICAvL0BmaW4KICAgIC8vQHNpIHdpZGdldHMKICAgIGdldFRleHQ6IGlkID0+IFMudGV4dHMuZ2V0KE51bWJlcihpZCkpID8/ICcnLAogICAgY2xpY2tlZChpZCkgeyBpZCA9IE51bWJlcihpZCk7IGNvbnN0IHIgPSBTLmNsaWNrZWQuaGFzKGlkKTsgUy5jbGlja2VkLmRlbGV0ZShpZCk7IHJldHVybiByOyB9LAogICAgY2hlY2tlZDogaWQgPT4gUy50ZXh0cy5nZXQoTnVtYmVyKGlkKSkgPT09ICcxJywKICAgIHZhbHVlKGlkKSB7IGNvbnN0IG4gPSBwYXJzZUludCgoUy50ZXh0cy5nZXQoTnVtYmVyKGlkKSkgPz8gJycpLnRyaW0oKSwgMTApOyByZXR1cm4gTnVtYmVyLmlzTmFOKG4pID8gMG4gOiBCaWdJbnQobik7IH0sCiAgICAvL0BmaW4KICAgIC8vQHNpIHRoZW1lCiAgICB0aGVtZShuKSB7IGlmICh0eXBlb2YgbiA9PT0gJ3N0cmluZycgJiYgKG4uc3RhcnRzV2l0aCgnYmc6JykgfHwgbi5zdGFydHNXaXRoKCdpbWFnZTonKSkpIHsgY29uc3QgYyA9IG4uc3RhcnRzV2l0aCgnYmc6JykgPyBuLnNsaWNlKDMpIDogJycsIGltID0gbi5zdGFydHNXaXRoKCdpbWFnZTonKSA/IF9fc2JhKG4uc2xpY2UoNikpIDogJyc7IGZvciAoY29uc3QgZSBvZiBbZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LCBkb2N1bWVudC5ib2R5XSkgeyBpZiAoYykgZS5zdHlsZS5zZXRQcm9wZXJ0eSgnYmFja2dyb3VuZC1jb2xvcicsIGMsICdpbXBvcnRhbnQnKTsgaWYgKGltKSB7IGUuc3R5bGUuc2V0UHJvcGVydHkoJ2JhY2tncm91bmQtaW1hZ2UnLCAndXJsKCInICsgaW0ucmVwbGFjZSgvXFwvZywgJy8nKS5yZXBsYWNlKC8iL2csICclMjInKSArICciKScsICdpbXBvcnRhbnQnKTsgZS5zdHlsZS5zZXRQcm9wZXJ0eSgnYmFja2dyb3VuZC1zaXplJywgJ2NvdmVyJywgJ2ltcG9ydGFudCcpOyBlLnN0eWxlLnNldFByb3BlcnR5KCdiYWNrZ3JvdW5kLXBvc2l0aW9uJywgJ2NlbnRlcicsICdpbXBvcnRhbnQnKTsgZS5zdHlsZS5zZXRQcm9wZXJ0eSgnYmFja2dyb3VuZC1yZXBlYXQnLCAnbm8tcmVwZWF0JywgJ2ltcG9ydGFudCcpOyB9IH0gcmV0dXJuOyB9IGlmIChuID09PSAnY2VudGVyJykgcmV0dXJuIGNlbnRlck1vZGUoKTsgaWYgKG4gPT09ICdzdmcnKSByZXR1cm4gdG9TdmcoKTsgUy50aGVtZSA9IG4gPT09ICdsaWdodCcgPyAnbGlnaHQnIDogJ2RhcmsnOyBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuc2V0QXR0cmlidXRlKCdkYXRhLXRoZW1lJywgUy50aGVtZSk7IH0sCiAgICAvL0BmaW4KICAgIGtleURvd246IGsgPT4gUy5rZXlzLmhhcyhrKSwKICAgIC8vQHNpIHNvdW5kCiAgICBwbGF5KHUsIGxvb3AsIHZvbCkgeyB0cnkgeyBpZiAobG9vcCAmJiBhdWRpbykgYXVkaW8ucGF1c2UoKTsgY29uc3QgYSA9IG5ldyBBdWRpbyhfX3NiYSh1KSk7IGEubG9vcCA9ICEhbG9vcDsgYS52b2x1bWUgPSB2b2wgPz8gMTsgYS5wbGF5KCk7IGlmIChsb29wKSBhdWRpbyA9IGE7IH0gY2F0Y2ggKGUpIHsgY29uc29sZS5lcnJvcihlKTsgfSB9LAogICAgc3RvcCgpIHsgaWYgKGF1ZGlvKSB7IGF1ZGlvLnBhdXNlKCk7IGF1ZGlvID0gbnVsbDsgfSB9LAogICAgLy9AZmluCiAgfTsKICAvLyBzZSBhcHVudGEgY2FkYSBkaWJ1am87IHVpLmNsZWFyIGVtcGllemEgbGEgbGlzdGEgZGUgbnVldm8gKGNvbiBsYSBmdWVudGUgcXVlIGhheWEgcHVlc3RhKQogIGNvbnN0IHJhdyA9IHt9OwogIGZvciAoY29uc3QgbiBvZiBbJ2NsZWFyJywgJ3JlY3QnLCAnY2lyY2xlJywgJ2xpbmUnLCAnc2hhcGUnLCAndGV4dCcsICd0ZXh0Q2VudGVyJywgJ2ZvbnQnLCAnc3RhY2snLCAnc3RhY2tUZXh0JywgJ3N0YWNrSW1hZ2UnLCAnc3RhY2tTcGFjZScsICdzdGFja1VpJywgJ3N0YWNrRW5kJywgJ3Nwcml0ZScsICdzcHJpdGVFeCcsICdpbWFnZSddKSB7CiAgICBjb25zdCBmID0gcmF3W25dID0gYXBpW25dOwogICAgYXBpW25dID0gKC4uLmEpID0+IHsKICAgICAgaWYgKFMuY21vZGUpIHsgICAvLyBjb24gYGNlbnRlcmAgc29sbyBzZSBhcHVudGE7IHNlIHBpbnRhIHRvZG8ganVudG8sIHlhIGNlbnRyYWRvLCBlbiBlbCBzaWd1aWVudGUgZm90b2dyYW1hCiAgICAgICAgaWYgKG4gPT09ICdjbGVhcicpIHsgUy5iZzIgPSBhWzBdOyBvcHMgPSBbWydmb250JywgW2ZhbWlseV1dXTsgaWYgKFMuZml4ZWQgJiYgUy5iZyAhPT0gYVswXSkgbWFyZ2lucyhhWzBdKTsgfQogICAgICAgIGVsc2UgeyBpZiAobiA9PT0gJ2ZvbnQnKSBmKC4uLmEpOyBvcHMucHVzaChbbiwgYV0pOyBpZiAob3BzLmxlbmd0aCA+IDUwMDApIG9wcy5zaGlmdCgpOyB9CiAgICAgICAgUy5kaXJ0eSA9IHRydWU7IHJldHVybjsKICAgICAgfQogICAgICBpZiAobiA9PT0gJ2NsZWFyJykgb3BzID0gc3ZnID8gbnVsbCA6IFtbJ2ZvbnQnLCBbZmFtaWx5XV1dOwogICAgICBpZiAob3BzKSB7IGlmIChvcHMubGVuZ3RoIDwgNTAwMCkgb3BzLnB1c2goW24sIGFdKTsgZWxzZSBvcHMgPSBudWxsOyB9ICAgLy8gc2luIHVpLmNsZWFyIG5vIHNlIGd1YXJkYSBzaW4gbMOtbWl0ZQogICAgICByZXR1cm4gZiguLi5hKTsKICAgIH07CiAgfQogIC8vQHNpIHZpc3RhCiAgY29uc3QgYm91bmRzID0gKCkgPT4gewogICAgbGV0IHgwID0gSW5maW5pdHksIHkwID0gSW5maW5pdHksIHgxID0gLUluZmluaXR5LCB5MSA9IC1JbmZpbml0eTsKICAgIGNvbnN0IGdyb3cgPSAoeCwgeSwgdywgaCkgPT4geyB4ID0gTnVtYmVyKHgpOyB5ID0gTnVtYmVyKHkpOyB4MCA9IE1hdGgubWluKHgwLCB4KTsgeTAgPSBNYXRoLm1pbih5MCwgeSk7IHgxID0gTWF0aC5tYXgoeDEsIHggKyBOdW1iZXIodykpOyB5MSA9IE1hdGgubWF4KHkxLCB5ICsgTnVtYmVyKGgpKTsgfTsKICAgIGZvciAoY29uc3QgW24sIGFdIG9mIG9wcykgewogICAgICBpZiAobiA9PT0gJ3JlY3QnKSBncm93KGFbMF0sIGFbMV0sIGFbMl0sIGFbM10pOwogICAgICBlbHNlIGlmIChuID09PSAnY2lyY2xlJykgZ3JvdyhOdW1iZXIoYVswXSkgLSBOdW1iZXIoYVsyXSksIE51bWJlcihhWzFdKSAtIE51bWJlcihhWzJdKSwgMiAqIE51bWJlcihhWzJdKSwgMiAqIE51bWJlcihhWzJdKSk7CiAgICAgIGVsc2UgaWYgKG4gPT09ICdzaGFwZScpIHsgY29uc3QgayA9IE51bWJlcihhWzBdKSwgeCA9IE51bWJlcihhWzFdKSwgeSA9IE51bWJlcihhWzJdKSwgdyA9IE51bWJlcihhWzNdKSwgaCA9IE51bWJlcihhWzRdKTsKICAgICAgICBpZiAoayA9PT0gMCkgZ3Jvdyh4LCB5LCB3LCBoKTsgZWxzZSBpZiAoayA9PT0gMSkgZ3Jvdyh4IC0g",
    "dyAvIDIsIHkgLSBoIC8gMiwgdywgaCk7IGVsc2UgZ3JvdyhNYXRoLm1pbih4LCB3KSwgTWF0aC5taW4oeSwgaCksIE1hdGguYWJzKHcgLSB4KSwgTWF0aC5hYnMoaCAtIHkpKTsgfQogICAgICBlbHNlIGlmIChuID09PSAnbGluZScpIGdyb3coTWF0aC5taW4oTnVtYmVyKGFbMF0pLCBOdW1iZXIoYVsyXSkpLCBNYXRoLm1pbihOdW1iZXIoYVsxXSksIE51bWJlcihhWzNdKSksIE1hdGguYWJzKE51bWJlcihhWzJdKSAtIE51bWJlcihhWzBdKSksIE1hdGguYWJzKE51bWJlcihhWzNdKSAtIE51bWJlcihhWzFdKSkpOwogICAgICBlbHNlIGlmIChuID09PSAndGV4dCcpIHsgY29uc3Qgc2l6ZSA9IE51bWJlcihhWzRdID8/IDE2KTsgY3R4LmZvbnQgPSBmb250T2Yoc2l6ZSwgYVs1XSA/PyBmYW1pbHkpOyBncm93KGFbMF0sIE51bWJlcihhWzFdKSAtIHNpemUsIGN0eC5tZWFzdXJlVGV4dChhWzJdKS53aWR0aCwgc2l6ZSAqIDEuMjUpOyB9CiAgICAgIGVsc2UgaWYgKG4gPT09ICd0ZXh0Q2VudGVyJykgeyB5MCA9IE1hdGgubWluKHkwLCBOdW1iZXIoYVswXSkgLSBOdW1iZXIoYVsyXSkpOyB5MSA9IE1hdGgubWF4KHkxLCBOdW1iZXIoYVswXSkgKyBOdW1iZXIoYVsyXSkgLyA0KTsgfSAgIC8vIHlhIHZhIGNlbnRyYWRvIGEgbG8gYW5jaG8KICAgICAgZWxzZSBpZiAobiA9PT0gJ2ltYWdlJykgeyBjb25zdCBpID0gaW1nKGFbMF0pOyBpZiAoYVszXSAhPT0gdW5kZWZpbmVkKSBncm93KGFbMV0sIGFbMl0sIGFbM10sIGFbNF0pOyBlbHNlIGlmIChpLm5hdHVyYWxXaWR0aCkgZ3JvdyhhWzFdLCBhWzJdLCBpLm5hdHVyYWxXaWR0aCwgaS5uYXR1cmFsSGVpZ2h0KTsgfQogICAgICBlbHNlIGlmIChuID09PSAnc3ByaXRlJyB8fCBuID09PSAnc3ByaXRlRXgnKSBncm93KGFbNV0sIGFbNl0sIGFbN10sIGFbOF0pOwogICAgfQogICAgZm9yIChjb25zdCBlIG9mIGxheWVyLnF1ZXJ5U2VsZWN0b3JBbGwoJzpzY29wZSA+IC5zcGstY3RybCcpKSBpZiAoZS5vZmZzZXRXaWR0aCAmJiAhZS5kYXRhc2V0LnN0YWNrKSBncm93KGUub2Zmc2V0TGVmdCwgZS5vZmZzZXRUb3AsIGUub2Zmc2V0V2lkdGgsIGUub2Zmc2V0SGVpZ2h0KTsKICAgIGxmb250ID0gJyc7CiAgICBpZiAoeTEgPCB5MCkgcmV0dXJuIG51bGw7CiAgICBpZiAoeDEgPCB4MCkgeyB4MCA9IDA7IHgxID0gTFcoKTsgfQogICAgcmV0dXJuIFt4MCwgeTAsIHgxIC0geDAsIHkxIC0geTBdOwogIH07CiAgY29uc3QgcmVuZGVyQ2VudGVyZWQgPSAoKSA9PiB7CiAgICBjb25zdCBXID0gTFcoKSwgSCA9IExIKCksIGIgPSBmbHVpZCgpID8gbnVsbCA6IGJvdW5kcygpOwogICAgY29uc3Qgc2hpZnQgPSAobG8sIHNpemUsIHJvb20pID0+IHNpemUgPD0gcm9vbSA/IE1hdGgucm91bmQoKHJvb20gLSBzaXplKSAvIDIgLSBsbykgOiAwOyAgIC8vIHNpIG5vIGNhYmUsIG5vIHNlIG11ZXZlCiAgICBjb25zdCBkeCA9IGIgPyBzaGlmdChiWzBdLCBiWzJdLCBXKSA6IDAsIGR5ID0gYiA/IHNoaWZ0KGJbMV0sIGJbM10sIEgpIDogMDsKICAgIGNvbnN0IGtleSA9IGR4ICsgJywnICsgZHkgKyAnLCcgKyBXICsgJywnICsgSDsKICAgIGlmICghUy5kaXJ0eSAmJiBrZXkgPT09IFMua2V5KSByZXR1cm47CiAgICBTLmRpcnR5ID0gZmFsc2U7IFMua2V5ID0ga2V5OyBTLmN4ID0gZHg7IFMuY3kgPSBkeTsKICAgIGlmIChTLmJnMikgeyBjdHguZmlsbFN0eWxlID0gUy5iZzI7IGN0eC5maWxsUmVjdCgwLCAwLCBXLCBIKTsgfSBlbHNlIGN0eC5jbGVhclJlY3QoMCwgMCwgVywgSCk7CiAgICBjdHguc2F2ZSgpOyBjdHgudHJhbnNsYXRlKGR4LCBkeSk7IGxmb250ID0gJyc7CiAgICBjb25zdCBzdCA9IFNULCBmYW0gPSBmYW1pbHk7IFNUID0gbnVsbDsKICAgIGZvciAoY29uc3QgW24sIGFdIG9mIG9wcykgcmF3W25dKC4uLmEpOwogICAgU1QgPSBzdDsgaWYgKGZhbWlseSAhPT0gZmFtKSByYXcuZm9udChmYW0pOwogICAgY3R4LnJlc3RvcmUoKTsgbGZvbnQgPSAnJzsKICAgIHBsYWNlTGF5ZXIoKTsKICB9OwogIGNvbnN0IGNlbnRlck1vZGUgPSAoKSA9PiB7CiAgICBpZiAoUy5jbW9kZSkgcmV0dXJuOwogICAgUy5jbW9kZSA9IHRydWU7IFMuZGlydHkgPSB0cnVlOyBvcHMgPSBvcHMgfHwgW107CiAgICBjb25zdCB0aWNrID0gKCkgPT4geyB0cnkgeyByZW5kZXJDZW50ZXJlZCgpOyB9IGNhdGNoIChlKSB7IGNvbnNvbGUuZXJyb3IoZSk7IH0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spOyB9OwogICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spOwogIH07CiAgLy9AZmluCiAgcmVwbGF5ID0gKCkgPT4gewogICAgaWYgKFMuY21vZGUpIHsgUy5kaXJ0eSA9IHRydWU7IHJldHVybiBmYWxzZTsgfQogICAgaWYgKCFvcHMpIHJldHVybiBmYWxzZTsKICAgIGNvbnN0IHN0ID0gU1QsIGZhbSA9IGZhbWlseTsKICAgIGZvciAoY29uc3QgW24sIGFdIG9mIG9wcykgcmF3W25dKC4uLmEpOwogICAgU1QgPSBzdDsgaWYgKGZhbWlseSAhPT0gZmFtKSByYXcuZm9udChmYW0pOwogICAgcmV0dXJuIHRydWU7CiAgfTsKICByZXR1cm4gYXBpOwp9KSgpOwovLyBidWlsdGlucyBkZWwgbGVuZ3VhamUgKGxhcyBsbGFtYSBlbCBjw7NkaWdvIGdlbmVyYWRvKQpjb25zdCB1aV93aW5kb3cgPSAodCwgdywgaCkgPT4gc2J1aS53aW5kb3codCwgdywgaCk7CnVpX3dhaXQgPSBtcyA9PiB7IHNiX2ZsdXNoKCk7IHJldHVybiBzYnVpLndhaXQobXMpOyB9Owpjb25zdCB1aV9kcmF3X2NsZWFyID0gYyA9PiBzYnVpLmNsZWFyKGMpLCB1aV9kcmF3X3RleHQgPSAoeCwgeSwgdCwgYykgPT4gc2J1aS50ZXh0KHgsIHksIHQsIGMpLCB1aV9kcmF3X3RleHRfc2l6ZSA9ICh4LCB5LCB0LCBzLCBjKSA9PiBzYnVpLnRleHQoeCwgeSwgdCwgYywgTnVtYmVyKHMpKTsKY29uc3QgdWlfZHJhd190ZXh0X2NlbnRlciA9ICh5LCB0LCBzLCBjKSA9PiBzYnVpLnRleHRDZW50ZXIoeSwgdCwgcywgYyksIHVpX3VpX2ZvbnQgPSBuID0+IHNidWkuZm9udChuKTsKY29uc3QgdWlfZHJhd19zdGFjayA9IGcgPT4gc2J1aS5zdGFjayhnKSwgdWlfZHJhd19zdGFja190ZXh0ID0gKHQsIHMsIGMpID0+IHNidWkuc3RhY2tUZXh0KHQsIHMsIGMpLCB1aV9kcmF3X3N0YWNrX2ltYWdlID0gKHAsIHcsIGgpID0+IHNidWkuc3RhY2tJbWFnZShwLCB3LCBoKTsKY29uc3QgdWlfZHJhd19zdGFja19zcGFjZSA9IGggPT4gc2J1aS5zdGFja1NwYWNlKGgpLCB1aV9kcmF3X3N0YWNrX3VpID0gaWQgPT4gc2J1aS5zdGFja1VpKGlkKSwgdWlfZHJhd19zdGFja19lbmQgPSAoKSA9PiBzYnVpLnN0YWNrRW5kKCk7CmNvbnN0IHVpX2RyYXdfY2lyY2xlID0gKHgsIHksIHIsIGMpID0+IHNidWkuY2lyY2xlKHgsIHksIHIsIGMpLCB1aV9kcmF3X3JlY3QgPSAoeCwgeSwgdywgaCwgYykgPT4gc2J1aS5yZWN0KHgsIHksIHcsIGgsIGMpLCB1aV9kcmF3X2xpbmUgPSAoYSwgYiwgYzIsIGQsIGMpID0+IHNidWkubGluZShhLCBiLCBjMiwgZCwgYyk7CmNvbnN0IHVpX2RyYXdfc2hhcGUgPSAoaywgeCwgeSwgdywgaCwgZiwgcywgZykgPT4gc2J1aS5zaGFwZShrLCB4LCB5LCB3LCBoLCBmLCBzLCBnKTsKY29uc3QgdWlfdWlfbWVkaWEgPSAocCwgeCwgeSwgdywgaCkgPT4gc2J1aS5tZWRpYShwLCBwLCB4LCB5LCB3LCBoKTsKY29uc3QgdWlfZHJhd19pbWFnZSA9IChwLCB4LCB5KSA9PiBzYnVpLmltYWdlKHAsIHgsIHkpLCB1aV9kcmF3X2ltYWdlX3NpemUgPSAocCwgeCwgeSwgdywgaCkgPT4gc2J1aS5pbWFnZShwLCB4LCB5LCB3LCBoKTsKY29uc3QgdWlfZHJhd19zcHJpdGVfZXggPSAocCwgc3gsIHN5LCBzdywgc2gsIHgsIHksIHcsIGgsIGEsIGYpID0+IHNidWkuc3ByaXRlRXgocCwgc3gsIHN5LCBzdywgc2gsIHgsIHksIHcsIGgsIGEsIGYpLCB1aV9wbGF5X3RvbmUgPSAoaHosIG1zKSA9PiBzYnVpLnRvbmUoaHosIG1zKTsKY29uc3QgdWlfZHJhd19zcHJpdGUgPSAocCwgc3gsIHN5LCBzdywgc2gsIHgsIHksIHcsIGgpID0+IHNidWkuc3ByaXRlKHAsIHN4LCBzeSwgc3csIHNoLCB4LCB5LCB3LCBoKTsKY29uc3QgdWlfdWlfYnV0dG9uID0gKHgsIHksIHcsIGgsIHQpID0+IHNidWkuY3JlYXRlKCdidXR0b24nLCB4LCB5LCB3LCBoLCB0KSwgdWlfdWlfdGV4dGJveCA9ICh4LCB5LCB3LCBoKSA9PiBzYnVpLmNyZWF0ZSgnaW5wdXQnLCB4LCB5LCB3LCBoLCAnJyksIHVpX3VpX3RleHRhcmVhID0gKHgsIHksIHcsIGgpID0+IHNidWkuY3JlYXRlKCd0ZXh0YXJlYScsIHgsIHksIHcsIGgsICcnKTsKY29uc3QgdWlfdWlfbGFiZWwgPSAoeCwgeSwgdywgaCwgdCkgPT4gc2J1aS5jcmVhdGUoJ2xhYmVsJywgeCwgeSwgdywgaCwgdCksIHVpX3VpX2NoZWNrYm94ID0gKHgsIHksIHcsIGgsIHQpID0+IHNidWkuY3JlYXRlKCdjaGVja2JveCcsIHgsIHksIHcsIGgsIHQpLCB1aV91aV9zZWxlY3QgPSAoeCwgeSwgdywgaCwgbykgPT4gc2J1aS5jcmVhdGUoJ3NlbGVjdCcsIHgsIHksIHcsIGgsIG8pOwpjb25zdCB1aV91aV9zbGlkZXIgPSAoeCwgeSwgdywgaCwgbW4sIG14LCB2KSA9PiBzYnVpLmNyZWF0ZSgnc2xpZGVyJywgeCwgeSwgdywgaCwgbW4gKyAnfCcgKyBteCArICd8JyArIHYpOwpjb25zdCB1aV91aV9ib3ggPSAoaywgZywgYykgPT4gc2J1aS5ib3goaywgZywgYyksIHVpX3VpX2VuZCA9ICgpID0+IHNidWkuZW5kKCk7CmNvbnN0IHVpX3VpX3NldF90ZXh0ID0gKGlkLCB0KSA9PiBzYnVpLnNldFRleHQoaWQsIHQpLCB1aV91aV9nZXRfdGV4dCA9IGlkID0+IHNidWkuZ2V0VGV4dChpZCksIHVpX3VpX3NldCA9IChpZCwgcCwgdikgPT4gc2J1aS5zZXQoaWQsIHAsIHYpLCB1aV91aV9jbGlja2VkID0gaWQgPT4gc2J1aS5jbGlja2VkKGlkKSwgdWlfdWlfY2hlY2tlZCA9IGlkID0+IHNidWkuY2hlY2tlZChpZCksIHVpX3VpX3ZhbHVlID0gaWQgPT4gc2J1aS52YWx1ZShpZCksIHVpX3VpX3RoZW1lID0gbiA9PiBzYnVpLnRoZW1lKG4pOwpjb25zdCB1aV9rZXlfZG93biA9IGsgPT4gc2J1aS5rZXlEb3duKGspLCB1aV9tb3VzZV94ID0gKCkgPT4gQmlnSW50KE1hdGgucm91bmQoc2J1aS5TLm14KSksIHVpX21vdXNlX3kgPSAoKSA9PiBCaWdJbnQoTWF0aC5yb3VuZChzYnVpLlMubXkpKTsKY29uc3QgdWlfcGxheV9zb3VuZCA9IHAgPT4gc2J1aS5wbGF5KHAsIGZhbHNlKSwgdWlfcGxheV9zb3VuZF9sb29wID0gcCA9PiBzYnVpLnBsYXkocCwgdHJ1ZSwgMSksIHVpX3BsYXlfc291bmRfbG9vcF92b2x1bWUgPSAocCwgdikgPT4gc2J1aS5wbGF5KHAsIHRydWUsIE51bWJlcih2KSAvIDEwMCksIHVpX3N0b3Bfc291bmQgPSAoKSA9PiBzYnVpLnN0b3AoKTsKbmF0X3RpbWVfc2xlZXAgPSBtcyA9PiB7IHNiX2ZsdXNoKCk7IHJldHVybiBzYnVpLndhaXQoTnVtYmVyKG1zKSAqIDEwMDApOyB9OwoKPC9zY3JpcHQ+PC9ib2R5PjwvaHRtbD4K",
).joinToString("")
