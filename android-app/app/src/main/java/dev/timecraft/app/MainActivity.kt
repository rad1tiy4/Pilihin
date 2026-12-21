package dev.timecraft.app

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.launch
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    companion object {
        private const val APP_URL = "https://pilihin.raditiaradtia853.workers.dev"
        private const val OFFLINE_URL = "file:///android_asset/offline.html"
        private const val GOOGLE_WEB_CLIENT_ID =
            "779612426772-nkjmsg5omn8nue1djol1tep2trs1kn54.apps.googleusercontent.com"
        private const val MIN_SPLASH_MS = 1850L
        private const val MAX_SPLASH_MS = 6000L
    }

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private var splashView: TimeCraftSplashView? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var appPainted = false
    private var minSplashDone = false
    private var splashDismissed = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, true)

        rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#14333D"))
        }

        // Hanya SATU WebView (bukan dua!) agar startup dingin jauh lebih cepat & hemat RAM.
        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#14333D"))
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
            }
        }
        rootContainer.addView(webView)

        // Native GPU Canvas Splash berbasis simbol resmi Jam Pasir Waktu (0ms, tanpa WebView kedua!)
        val showSplash = savedInstanceState == null
        if (showSplash) {
            splashView = TimeCraftSplashView(this).apply {
                layoutParams = FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
            }
            rootContainer.addView(splashView)
        } else {
            splashDismissed = true
        }

        setContentView(rootContainer)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            view.updatePadding(
                left = bars.left,
                top = bars.top,
                right = bars.right,
                bottom = bars.bottom
            )
            insets
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString TimeCraftApp/1.3"
        }

        webView.addJavascriptInterface(NativeBridge(), "TimeCraftNative")
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url ?: return false
                val raw = uri.toString()
                return when (RustBridge.routeFor(raw)) {
                    "in_app" -> false
                    "auth_deep_link" -> {
                        handleAuthDeepLink(raw)
                        true
                    }
                    else -> {
                        openExternally(uri)
                        true
                    }
                }
            }

            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                if (url == OFFLINE_URL) {
                    markAppPainted()
                } else if (!appPainted) {
                    // Pastikan dashboard/login benar-benar ter-render (bukan teks loading) sebelum iris membuka
                    pollDomReady(view, 0)
                }
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                if (request.isForMainFrame && view.url != OFFLINE_URL) {
                    view.loadUrl(OFFLINE_URL)
                    markAppPainted()
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack() && webView.url != OFFLINE_URL) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (showSplash) {
            mainHandler.postDelayed({
                minSplashDone = true
                tryDismissSplash()
            }, MIN_SPLASH_MS)

            mainHandler.postDelayed({
                if (!splashDismissed) {
                    appPainted = true
                    minSplashDone = true
                    tryDismissSplash()
                }
            }, MAX_SPLASH_MS)
        }

        val incomingCallback = extractAuthCallbackUrl(intent)
        if (incomingCallback != null) {
            webView.loadUrl(incomingCallback)
        } else if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(APP_URL)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val callbackUrl = extractAuthCallbackUrl(intent)
        if (callbackUrl != null) {
            webView.loadUrl(callbackUrl)
        }
    }

    private fun extractAuthCallbackUrl(intent: Intent?): String? {
        val raw = intent?.dataString ?: return null
        return RustBridge.webCallbackFromDeepLink(raw)
    }

    private fun handleAuthDeepLink(raw: String) {
        val webCallback = RustBridge.webCallbackFromDeepLink(raw) ?: return
        runOnUiThread {
            webView.loadUrl(webCallback)
        }
    }

    private fun pollDomReady(view: WebView, attempt: Int) {
        if (appPainted || splashDismissed) return
        if (attempt >= 12) {
            markAppPainted()
            return
        }
        view.evaluateJavascript(
            "(function(){return !!document.querySelector('main.sheet, main.signin, .access .sheet, .offline-card');})()"
        ) { result ->
            if (result == "true") {
                markAppPainted()
            } else {
                mainHandler.postDelayed({ pollDomReady(view, attempt + 1) }, 220L)
            }
        }
    }

    private fun markAppPainted() {
        if (!appPainted) {
            appPainted = true
            tryDismissSplash()
        }
    }

    private fun tryDismissSplash() {
        if (splashDismissed || !appPainted || !minSplashDone) return
        val overlay = splashView ?: return
        splashDismissed = true
        // Gunakan transisi circular iris solid (bukan alpha fade) agar tidak ada teks bocor
        overlay.startIrisExit {
            rootContainer.removeView(overlay)
            splashView = null
        }
    }

    /**
     * Memunculkan pemilih akun Google native Android (Credential Manager)
     * langsung di atas aplikasi TimeCraft — pengguna tidak keluar ke browser.
     */
    private fun launchNativeGoogleAccountPicker() {
        lifecycleScope.launch {
            val (rawNonce, hashedNonce) = RustBridge.noncePair()
            val googleOption = GetSignInWithGoogleOption.Builder(GOOGLE_WEB_CLIENT_ID)
                .setNonce(hashedNonce)
                .build()

            val request = GetCredentialRequest.Builder()
                .addCredentialOption(googleOption)
                .build()

            val credentialManager = CredentialManager.create(this@MainActivity)
            try {
                val result = credentialManager.getCredential(
                    context = this@MainActivity,
                    request = request
                )
                val credential = result.credential
                if (
                    credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val tokenCredential = GoogleIdTokenCredential.createFrom(credential.data)
                    deliverGoogleToken(tokenCredential.idToken, rawNonce)
                } else {
                    deliverGoogleError("invalid_credential", "Kredensial Google tidak dikenali.")
                }
            } catch (_: GetCredentialCancellationException) {
                deliverGoogleError("cancelled", "Login Google dibatalkan.")
            } catch (err: GetCredentialException) {
                deliverGoogleFallback(err.message ?: "unavailable")
            } catch (err: Exception) {
                deliverGoogleError("unknown", err.message ?: "Gagal memilih akun Google.")
            }
        }
    }

    private fun deliverGoogleToken(idToken: String, rawNonce: String) {
        val qToken = JSONObject.quote(idToken)
        val qNonce = JSONObject.quote(rawNonce)
        runOnUiThread {
            webView.evaluateJavascript(
                "window.__onTimeCraftGoogleToken && window.__onTimeCraftGoogleToken($qToken, $qNonce);",
                null
            )
        }
    }

    private fun deliverGoogleError(code: String, message: String) {
        val qCode = JSONObject.quote(code)
        val qMsg = JSONObject.quote(message)
        runOnUiThread {
            webView.evaluateJavascript(
                "window.__onTimeCraftGoogleError && window.__onTimeCraftGoogleError($qCode, $qMsg);",
                null
            )
        }
    }

    private fun deliverGoogleFallback(reason: String) {
        val qReason = JSONObject.quote(reason)
        runOnUiThread {
            webView.evaluateJavascript(
                "window.__onTimeCraftGoogleFallback && window.__onTimeCraftGoogleFallback($qReason);",
                null
            )
        }
    }

    private inner class NativeBridge {
        @JavascriptInterface
        fun isNativeApp(): Boolean = true

        @JavascriptInterface
        fun onAppReady() {
            runOnUiThread { markAppPainted() }
        }

        @JavascriptInterface
        fun signInWithGoogle() {
            runOnUiThread { launchNativeGoogleAccountPicker() }
        }

        @JavascriptInterface
        fun openAuthTab(url: String) {
            val uri = runCatching { Uri.parse(url) }.getOrNull() ?: return
            if (uri.scheme.equals("https", ignoreCase = true)) {
                runOnUiThread { openExternally(uri) }
            }
        }
    }

    private fun openExternally(uri: Uri) {
        try {
            val customTabs = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabs.launchUrl(this, uri)
        } catch (_: Exception) {
            // Ignore if no browser is available on the device
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        splashView?.stopAnimation()
        splashView = null
        super.onDestroy()
    }
}
