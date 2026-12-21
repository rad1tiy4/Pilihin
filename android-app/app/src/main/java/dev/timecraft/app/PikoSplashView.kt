package dev.timecraft.app

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.SystemClock
import android.view.View
import java.util.Calendar

/**
 * Splash screen 100% native GPU Canvas (0ms, TANPA WebView kedua!) yang digerakkan
 * langsung oleh mesin fisika Rust (`RustBridge.splashFrame`) pada 60-120fps.
 * Menampilkan Piko tampak depan muncul mengintip, melompat datang, melambai ceria,
 * dan menyapa pengguna sesuai waktu setempat.
 */
class PikoSplashView(context: Context) : View(context) {

    private val startTimeMs = SystemClock.uptimeMillis()
    private val frame = FloatArray(10)
    private val density = resources.displayMetrics.density
    private val greetingText = RustBridge.greeting(Calendar.getInstance().get(Calendar.HOUR_OF_DAY))
    private var running = true

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val orbTealPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val orbPeachPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val bubblePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = Color.parseColor("#F5FCFC")
        setShadowLayer(12f * density, 0f, 6f * density, Color.argb(68, 8, 32, 38))
    }
    private val bubbleTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#164751")
        textSize = 15.5f * density
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        textAlign = Paint.Align.CENTER
    }
    private val brandTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = 24f * density
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        letterSpacing = -0.03f
        textAlign = Paint.Align.LEFT
    }
    private val ledgePaint = Paint(Paint.ANTI_ALIAS_FLAG)

    private val rect = RectF()
    private val path = Path()
    private val faceGradColors = intArrayOf(Color.parseColor("#E2F7C9"), Color.parseColor("#9CD387"))
    private val shellGradColors = intArrayOf(Color.parseColor("#9AE2CB"), Color.parseColor("#5AAEA0"))
    private var faceShader: LinearGradient? = null
    private var shellShader: LinearGradient? = null

    init {
        setLayerType(LAYER_TYPE_HARDWARE, null)
    }

    fun stopAnimation() {
        running = false
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (w <= 0 || h <= 0) return

        bgPaint.shader = LinearGradient(
            0f, 0f, w * 0.65f, h.toFloat(),
            intArrayOf(
                Color.parseColor("#1B606C"),
                Color.parseColor("#16444E"),
                Color.parseColor("#102D36")
            ),
            floatArrayOf(0f, 0.54f, 1f),
            Shader.TileMode.CLAMP
        )

        orbTealPaint.shader = RadialGradient(
            w * 0.16f, h * 0.14f, w * 0.62f,
            intArrayOf(Color.argb(82, 120, 226, 224), Color.TRANSPARENT),
            floatArrayOf(0f, 1f),
            Shader.TileMode.CLAMP
        )

        orbPeachPaint.shader = RadialGradient(
            w * 0.86f, h * 0.84f, w * 0.58f,
            intArrayOf(Color.argb(78, 255, 203, 171), Color.TRANSPARENT),
            floatArrayOf(0f, 1f),
            Shader.TileMode.CLAMP
        )

        val dp = density
        faceShader = LinearGradient(0f, -52f * dp, 0f, 44f * dp, faceGradColors, null, Shader.TileMode.CLAMP)
        shellShader = LinearGradient(-64f * dp, 8f * dp, 64f * dp, 96f * dp, shellGradColors, null, Shader.TileMode.CLAMP)
        ledgePaint.shader = LinearGradient(
            -110f * dp, 0f, 110f * dp, 0f,
            intArrayOf(Color.TRANSPARENT, Color.argb(155, 255, 255, 255), Color.TRANSPARENT),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP
        )
    }

    override fun onDraw(canvas: Canvas) {
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return

        val elapsed = SystemClock.uptimeMillis() - startTimeMs
        RustBridge.splashFrame(elapsed, frame)

        val yNorm = frame[0]
        val scaleX = frame[1]
        val scaleY = frame[2]
        val headTilt = frame[3]
        val waveAngle = frame[4]
        val eyeHappy = frame[5]
        val bubbleScale = frame[6]
        val leafSway = frame[7]
        val brandAlpha = (frame[8].coerceIn(0f, 1f) * 255f).toInt()
        val sparkleAlpha = (frame[9].coerceIn(0f, 1f) * 255f).toInt()

        val dp = density
        val cx = w * 0.5f
        val ledgeY = h * 0.53f

        // 1. Latar Liquid Glass gradasi + orb lembut (zero blur GPU cost)
        canvas.drawRect(0f, 0f, w, h, bgPaint)
        canvas.drawRect(0f, 0f, w, h, orbTealPaint)
        canvas.drawRect(0f, 0f, w, h, orbPeachPaint)

        // 2. Balon sapaan kaca ("Halo! Sore! 👋") di kanan atas Piko
        if (bubbleScale > 0.02f) {
            canvas.save()
            val bubblePivotX = cx + 18f * dp
            val bubblePivotY = ledgeY - 144f * dp
            canvas.translate(bubblePivotX, bubblePivotY)
            canvas.scale(bubbleScale, bubbleScale)

            val textW = bubbleTextPaint.measureText(greetingText)
            val bw = textW + 32f * dp
            val bh = 38f * dp
            rect.set(0f, -bh, bw, 0f)
            canvas.drawRoundRect(rect, 18f * dp, 18f * dp, bubblePaint)

            // Ekor kecil balon sapaan menunjuk ke Piko
            path.reset()
            path.moveTo(10f * dp, -2f * dp)
            path.lineTo(2f * dp, 8f * dp)
            path.lineTo(22f * dp, -2f * dp)
            path.close()
            canvas.drawPath(path, bubblePaint)

            val fm = bubbleTextPaint.fontMetrics
            val textY = -bh * 0.5f - (fm.ascent + fm.descent) * 0.5f
            canvas.drawText(greetingText, bw * 0.5f, textY, bubbleTextPaint)
            canvas.restore()
        }

        // 3. Area Piko (di-clip tepat di garis kaca bawah supaya benar-benar tampak mengintip lalu melompat naik!)
        canvas.save()
        canvas.clipRect(cx - 160f * dp, ledgeY - 210f * dp, cx + 160f * dp, ledgeY)

        // Sparkles kecil saat melompat datang
        if (sparkleAlpha > 6) {
            drawStar(canvas, cx - 86f * dp, ledgeY - 134f * dp, 8f * dp, Color.argb(sparkleAlpha, 255, 237, 184))
            drawStar(canvas, cx + 92f * dp, ledgeY - 122f * dp, 6.5f * dp, Color.argb(sparkleAlpha, 255, 255, 255))
            fillPaint.shader = null
            fillPaint.color = Color.argb(sparkleAlpha, 255, 203, 171)
            canvas.drawCircle(cx - 72f * dp, ledgeY - 76f * dp, 4f * dp, fillPaint)
        }

        // Posisi badan Piko dikendalikan fisika Rust
        val pikoBaseY = ledgeY - 10f * dp + yNorm * 165f * dp
        canvas.translate(cx, pikoBaseY)
        canvas.scale(scaleX, scaleY)

        val ink = Color.parseColor("#244248")

        // 3a. Cangkang bahu pastel tampak depan
        fillPaint.shader = shellShader
        rect.set(-66f * dp, -68f * dp, 66f * dp, 30f * dp)
        canvas.drawRoundRect(rect, 46f * dp, 46f * dp, fillPaint)
        strokePaint.color = ink
        strokePaint.strokeWidth = 3.6f * dp
        canvas.drawRoundRect(rect, 46f * dp, 46f * dp, strokePaint)

        // Mini kalender di dada Piko
        fillPaint.shader = null
        fillPaint.color = Color.parseColor("#FFF9E7")
        rect.set(-22f * dp, -34f * dp, 22f * dp, 4f * dp)
        canvas.drawRoundRect(rect, 9f * dp, 9f * dp, fillPaint)
        fillPaint.color = Color.parseColor("#F28C70")
        rect.set(-22f * dp, -34f * dp, 22f * dp, -21f * dp)
        canvas.drawRoundRect(rect, 9f * dp, 9f * dp, fillPaint)
        strokePaint.color = Color.parseColor("#315E62")
        strokePaint.strokeWidth = 2.6f * dp
        rect.set(-22f * dp, -34f * dp, 22f * dp, 4f * dp)
        canvas.drawRoundRect(rect, 9f * dp, 9f * dp, strokePaint)
        fillPaint.color = Color.parseColor("#A2D6B5")
        rect.set(-14f * dp, -15f * dp, -3f * dp, -7f * dp)
        canvas.drawRoundRect(rect, 3f * dp, 3f * dp, fillPaint)
        fillPaint.color = Color.parseColor("#F6C56E")
        rect.set(3f * dp, -15f * dp, 14f * dp, -7f * dp)
        canvas.drawRoundRect(rect, 3f * dp, 3f * dp, fillPaint)

        // Tangan kiri mungil bertumpu di tepi
        fillPaint.color = Color.parseColor("#A8DB92")
        rect.set(-72f * dp, -22f * dp, -42f * dp, 2f * dp)
        canvas.drawOval(rect, fillPaint)
        strokePaint.color = ink
        strokePaint.strokeWidth = 3.2f * dp
        canvas.drawOval(rect, strokePaint)

        // 3b. Tangan kanan terangkat tinggi melambai menyapa (pivot di bahu kanan)
        canvas.save()
        canvas.translate(52f * dp, -36f * dp)
        canvas.rotate(waveAngle)
        fillPaint.color = Color.parseColor("#B0E09A")
        rect.set(-10f * dp, -54f * dp, 22f * dp, 6f * dp)
        canvas.drawRoundRect(rect, 16f * dp, 16f * dp, fillPaint)
        strokePaint.color = ink
        strokePaint.strokeWidth = 3.2f * dp
        canvas.drawRoundRect(rect, 16f * dp, 16f * dp, strokePaint)
        canvas.restore()

        // 3c. Kepala bulat tampak depan (rotasi miring ceria dari Rust)
        canvas.save()
        canvas.translate(0f, -68f * dp)
        canvas.rotate(headTilt)

        // Antena daun kuning di puncak kepala
        canvas.save()
        canvas.translate(0f, -48f * dp)
        canvas.rotate(leafSway)
        strokePaint.color = Color.parseColor("#4D8873")
        strokePaint.strokeWidth = 3.8f * dp
        path.reset()
        path.moveTo(0f, 4f * dp)
        path.quadTo(2f * dp, -18f * dp, 16f * dp, -28f * dp)
        canvas.drawPath(path, strokePaint)
        fillPaint.shader = null
        fillPaint.color = Color.parseColor("#F5BE6B")
        canvas.save()
        canvas.translate(22f * dp, -32f * dp)
        canvas.rotate(-22f)
        rect.set(-12f * dp, -7f * dp, 12f * dp, 7f * dp)
        canvas.drawOval(rect, fillPaint)
        strokePaint.color = ink
        strokePaint.strokeWidth = 2.8f * dp
        canvas.drawOval(rect, strokePaint)
        canvas.restore()
        canvas.restore()

        // Bentuk wajah bulat chibi
        fillPaint.shader = faceShader
        rect.set(-58f * dp, -49f * dp, 58f * dp, 49f * dp)
        canvas.drawOval(rect, fillPaint)
        strokePaint.color = ink
        strokePaint.strokeWidth = 3.8f * dp
        canvas.drawOval(rect, strokePaint)

        // Pipi merona
        fillPaint.shader = null
        fillPaint.color = Color.argb(220, 240, 140, 121)
        rect.set(-44f * dp, 4f * dp, -26f * dp, 15f * dp)
        canvas.drawOval(rect, fillPaint)
        rect.set(26f * dp, 4f * dp, 44f * dp, 15f * dp)
        canvas.drawOval(rect, fillPaint)

        // Mata: transisi antara berbinar terbuka & mata tersenyum melengkung (^ ^)
        if (eyeHappy > 0.5f) {
            strokePaint.color = ink
            strokePaint.strokeWidth = 4f * dp
            rect.set(-31f * dp, -13f * dp, -13f * dp, 3f * dp)
            canvas.drawArc(rect, 195f, 150f, false, strokePaint)
            rect.set(13f * dp, -13f * dp, 31f * dp, 3f * dp)
            canvas.drawArc(rect, 195f, 150f, false, strokePaint)
        } else {
            fillPaint.color = ink
            rect.set(-29f * dp, -15f * dp, -15f * dp, 4f * dp)
            canvas.drawOval(rect, fillPaint)
            rect.set(15f * dp, -15f * dp, 29f * dp, 4f * dp)
            canvas.drawOval(rect, fillPaint)
            fillPaint.color = Color.parseColor("#FFFDF1")
            canvas.drawCircle(-24.5f * dp, -9f * dp, 2.7f * dp, fillPaint)
            canvas.drawCircle(19.5f * dp, -9f * dp, 2.7f * dp, fillPaint)
        }

        // Senyum ramah
        strokePaint.color = ink
        strokePaint.strokeWidth = 3.2f * dp
        rect.set(-11f * dp, 4f * dp, 11f * dp, 20f * dp)
        canvas.drawArc(rect, 18f, 144f, false, strokePaint)

        canvas.restore() // head
        canvas.restore() // clip stage

        // 4. Garis tepi kaca tempat Piko muncul
        canvas.save()
        canvas.translate(cx, ledgeY)
        rect.set(-112f * dp, -2.5f * dp, 112f * dp, 2.5f * dp)
        canvas.drawRoundRect(rect, 3f * dp, 3f * dp, ledgePaint)
        canvas.restore()

        // 5. Logo jam pasir & wordmark TimeCraft di bawah garis kaca
        if (brandAlpha > 4) {
            val brandY = ledgeY + 42f * dp
            val iconSize = 28f * dp
            val labelW = brandTextPaint.measureText("TimeCraft")
            val totalW = iconSize + 10f * dp + labelW
            val startX = cx - totalW * 0.5f

            // Ikon Jam Pasir TimeCraft
            canvas.save()
            canvas.translate(startX, brandY - iconSize * 0.5f)
            fillPaint.shader = null
            fillPaint.color = Color.argb(brandAlpha, 34, 108, 121)
            rect.set(0f, 0f, iconSize, iconSize)
            canvas.drawRoundRect(rect, 7.5f * dp, 7.5f * dp, fillPaint)

            // Segitiga atas putih
            fillPaint.color = Color.argb(brandAlpha, 255, 255, 255)
            path.reset()
            path.moveTo(7.5f * dp, 6.5f * dp)
            path.lineTo(20.5f * dp, 6.5f * dp)
            path.lineTo(14f * dp, 14.2f * dp)
            path.close()
            canvas.drawPath(path, fillPaint)

            // Segitiga bawah terracotta/peach
            fillPaint.color = Color.argb(brandAlpha, 255, 203, 171)
            path.reset()
            path.moveTo(14f * dp, 13.8f * dp)
            path.lineTo(20.5f * dp, 21.5f * dp)
            path.lineTo(7.5f * dp, 21.5f * dp)
            path.close()
            canvas.drawPath(path, fillPaint)
            canvas.restore()

            brandTextPaint.alpha = brandAlpha
            val bfm = brandTextPaint.fontMetrics
            val textBaseline = brandY - (bfm.ascent + bfm.descent) * 0.5f
            canvas.drawText("TimeCraft", startX + iconSize + 10f * dp, textBaseline, brandTextPaint)
        }

        if (running) {
            postInvalidateOnAnimation()
        }
    }

    private fun drawStar(canvas: Canvas, x: Float, y: Float, r: Float, color: Int) {
        fillPaint.shader = null
        fillPaint.color = color
        path.reset()
        path.moveTo(x, y - r)
        path.lineTo(x + r * 0.28f, y - r * 0.28f)
        path.lineTo(x + r, y)
        path.lineTo(x + r * 0.28f, y + r * 0.28f)
        path.lineTo(x, y + r)
        path.lineTo(x - r * 0.28f, y + r * 0.28f)
        path.lineTo(x - r, y)
        path.lineTo(x - r * 0.28f, y - r * 0.28f)
        path.close()
        canvas.drawPath(path, fillPaint)
    }
}
