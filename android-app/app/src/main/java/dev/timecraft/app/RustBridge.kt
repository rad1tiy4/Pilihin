package dev.timecraft.app

import java.security.MessageDigest
import java.security.SecureRandom

/**
 * Jembatan JNI ke library native Rust (`libtimecraft_core.so`).
 * Menangani pembuatan nonce kriptografis + SHA-256, klasifikasi URL,
 * dan validasi deep link OAuth dengan performa native dan alokasi minimal.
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
}
