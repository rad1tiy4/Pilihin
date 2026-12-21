package dev.timecraft.app

import java.security.MessageDigest
import java.security.SecureRandom
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sin

/**
 * Jembatan JNI ke library native Rust (`libtimecraft_core.so`).
 * Menangani mesin fisika animasi splash 60-120fps tanpa alokasi heap,
 * pembuatan nonce kriptografis + SHA-256, klasifikasi URL, dan deep-link OAuth.
 */
object RustBridge {
    private val loaded: Boolean = try {
        System.loadLibrary("timecraft_core")
        true
    } catch (_: UnsatisfiedLinkError) {
        false
    }

    @JvmStatic
    private external fun generateGoogleNoncePair(): String

    @JvmStatic
    private external fun classifyUrl(url: String): String

    @JvmStatic
    private external fun buildWebAuthCallback(deepLink: String): String

    @JvmStatic
    private external fun greetingForHour(hour: Int): String

    @JvmStatic
    private external fun computeSplashFrame(elapsedMs: Long, outBuffer: FloatArray)

    fun noncePair(): Pair<String, String> {
        if (loaded) {
            val pair = runCatching { generateGoogleNoncePair() }.getOrDefault("")
            val parts = pair.split('|')
            if (parts.size == 2 && parts[0].length == 64 && parts[1].length == 64) {
                return parts[0] to parts[1]
            }
        }
        val bytes = ByteArray(32)
        SecureRandom().nextBytes(bytes)
        val raw = bytes.joinToString("") { "%02x".format(it) }
        val hashed = MessageDigest.getInstance("SHA-256")
            .digest(raw.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }
        return raw to hashed
    }

    fun routeFor(url: String): String {
        if (loaded) {
            val res = runCatching { classifyUrl(url) }.getOrDefault("")
            if (res.isNotEmpty()) return res
        }
        return when {
            url.startsWith("file://") -> "in_app"
            url.startsWith("timecraft://auth/callback") -> "auth_deep_link"
            url.startsWith("https://pilihin.raditiaradtia853.workers.dev") -> "in_app"
            url.startsWith("https://lppiungjezhdlenrlket.supabase.co") -> "in_app"
            else -> "external"
        }
    }

    fun webCallbackFromDeepLink(deepLink: String): String? {
        if (loaded) {
            val res = runCatching { buildWebAuthCallback(deepLink) }.getOrDefault("")
            if (res.startsWith("https://")) return res
        }
        if (!deepLink.startsWith("timecraft://auth/callback")) return null
        val qIdx = deepLink.indexOf('?')
        if (qIdx == -1) return "https://pilihin.raditiaradtia853.workers.dev/auth/callback"
        val query = deepLink.substring(qIdx + 1).substringBefore('#')
        return if (query.isNotEmpty()) {
            "https://pilihin.raditiaradtia853.workers.dev/auth/callback?$query"
        } else {
            "https://pilihin.raditiaradtia853.workers.dev/auth/callback"
        }
    }

    fun greeting(hour: Int): String {
        if (loaded) {
            val res = runCatching { greetingForHour(hour) }.getOrDefault("")
            if (res.isNotEmpty()) return res
        }
        return when (hour) {
            in 4..10 -> "Halo! Pagi! 👋"
            in 11..14 -> "Hai! Siang! 👋"
            in 15..18 -> "Halo! Sore! 👋"
            else -> "Hai! Santai dulu! 👋"
        }
    }

    fun splashFrame(elapsedMs: Long, outBuffer: FloatArray) {
        if (loaded) {
            if (runCatching { computeSplashFrame(elapsedMs, outBuffer) }.isSuccess) {
                return
            }
        }
        // Fallback identik jika berjalan di emulator non-ARM
        val t = (elapsedMs.coerceAtLeast(0L)).toFloat() / 1000f
        fun easeOutCubic(x: Float): Float {
            val u = 1f - x.coerceIn(0f, 1f)
            return 1f - u * u * u
        }
        fun easeOutBack(x: Float, s: Float): Float {
            val u = x.coerceIn(0f, 1f) - 1f
            return 1f + (s + 1f) * u * u * u + s * u * u
        }
        val y: Float
        val sx: Float
        val sy: Float
        if (t < 0.28f) {
            val p = easeOutCubic(t / 0.28f)
            y = 1f - 0.62f * p
            sx = 0.94f + 0.08f * p
            sy = 1.06f - 0.08f * p
        } else if (t < 0.72f) {
            val p = (t - 0.28f) / 0.44f
            val hop = -0.11f * sin(p * PI.toFloat())
            y = 0.38f * (1f - easeOutBack(p, 1.45f)) + hop
            val stretch = sin(p * PI.toFloat())
            sx = 1f - 0.07f * stretch
            sy = 1f + 0.08f * stretch
        } else {
            val st = t - 0.72f
            val bounce = exp(-st * 6.5f) * sin(st * 14f)
            val breathe = sin(st * 3.2f) * 0.012f
            y = -abs(bounce) * 0.025f + breathe
            sx = 1f + bounce * 0.06f
            sy = 1f - bounce * 0.06f
        }
        outBuffer[0] = y
        outBuffer[1] = sx
        outBuffer[2] = sy
        outBuffer[3] = if (t < 0.32f) -7f * easeOutCubic(t / 0.32f) else 5.5f * sin((t - 0.32f) * 4.4f)
        outBuffer[4] = if (t < 0.38f) -22f else {
            val wt = t - 0.38f
            val r = easeOutCubic(wt / 0.16f)
            -22f * (1f - r) + (sin(wt * 14.5f) * 24f + 6f) * r
        }
        outBuffer[5] = if (t in 0.62f..1.32f) 1f else 0f
        outBuffer[6] = if (t < 0.46f) 0f else easeOutBack((t - 0.46f) / 0.36f, 1.9f).coerceAtLeast(0f)
        outBuffer[7] = sin(t * 6.8f - 0.4f) * 11f
        outBuffer[8] = easeOutCubic((t - 0.22f) / 0.36f)
        outBuffer[9] = if (t < 0.38f) 0f else easeOutCubic((t - 0.38f) / 0.24f)
    }
}
