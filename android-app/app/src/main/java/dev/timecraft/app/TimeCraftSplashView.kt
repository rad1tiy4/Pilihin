package dev.timecraft.app

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Region
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.os.SystemClock
import android.view.View
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.sin

/**
 * Splash screen editorial berbasis identitas resmi TimeCraft ("Jam Pasir Waktu")
 * yang dirender 100% di GPU Canvas native (0ms, tanpa WebView tambahan):
 *
 * 1. Empat blok jadwal acak mengambang di dalam dial presisi 12-tick.
 * 2. Corong atas jam pasir masuk; keempat blok tersedot masuk ke leher jam pasir
 *    dan mengalir sebagai butiran pasir peach ke ruang bawah yang terisi naik.
 * 3. Ring presisi 360° mengunci sempurna, lalu simbol meluncur ke kiri membuka
 *    wordmark "TimeCraft" + garis bawah terracotta + tanggal ringkas.
 * 4. Saat aplikasi di belakang sudah benar-benar ter-render, latar membuka lewat
 *    transisi circular iris dengan ring peach tipis (tanpa alpha ghosting).
 */
class TimeCraftSplashView(context: Context) : View(context) {

    private data class TileSpec(
        val startX: Float,
        val startY: Float,
        val w: Float,
        val h: Float,
        val tiltDeg: Float,
        val color: Int,
        val delay: Float
    )

    private val startMs = SystemClock.uptimeMillis()
    private val density = resources.displayMetrics.density
    private var running = true
    private var exitStartMs = -1L
    private var onExitDone: (() -> Unit)? = null

    private val dateStamp: String = try {
        SimpleDateFormat("EEE · dd MMM", Locale.forLanguageTag("id-ID"))
            .format(Date())
            .uppercase(Locale.forLanguageTag("id-ID"))
            .replace(".", "")
    } catch (_: Exception) {
        "TIMECRAFT"
    }

    private val bgBasePaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val bgVignettePaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val tickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeJoin = Paint.Join.ROUND
        strokeCap = Paint.Cap.ROUND
    }
    private val wordmarkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        typeface = Typeface.create("sans-serif", Typeface.BOLD)
        letterSpacing = -0.04f
        textAlign = Paint.Align.LEFT
    }
    private val datePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(150, 224, 240, 242)
        typeface = Typeface.create(Typeface.MONOSPACE, Typeface.NORMAL)
        letterSpacing = 0.14f
        textAlign = Paint.Align.LEFT
    }

    // Exact official TimeCraft hourglass paths (256x256 symbol viewBox)
    private val topFunnelBase = Path()
    private val bottomChamberBase = Path()
    private val workPath = Path()
    private val pathMatrix = Matrix()
    private val irisPath = Path()
    private val arcRect = RectF()
    private val tileRect = RectF()
    private val clipRect = RectF()

    private val tiles = arrayOf(
        TileSpec(-76f, -56f, 34f, 10f, -18f, Color.parseColor("#7ECBB9"), 0.00f),
        TileSpec(72f, -48f, 28f, 9f, 16f, Color.parseColor("#F0F7F7"), 0.05f),
        TileSpec(-68f, 44f, 24f, 9f, 22f, Color.parseColor("#FFCBAB"), 0.09f),
        TileSpec(74f, 48f, 32f, 10f, -14f, Color.parseColor("#3B8E9C"), 0.12f)
    )

    private val colDeepNight = Color.parseColor("#112B33")
    private val colPeach = Color.parseColor("#FFCBAB")
    private val colTerracotta = Color.parseColor("#D97746")

    init {
        setLayerType(LAYER_TYPE_HARDWARE, null)
        buildOfficialSymbolPaths()
    }

    private fun buildOfficialSymbolPaths() {
        // Corong atas resmi (outer chevron + inner cutout via EVEN_ODD)
        topFunnelBase.reset()
        topFunnelBase.fillType = Path.FillType.EVEN_ODD
        addRoundedTriangleDown(topFunnelBase, 49.9f, 21f, 206.1f, 116f, 12f)
        addRoundedTriangleDown(topFunnelBase, 93.7f, 44.8f, 162.3f, 86.5f, 4f)

        // Blok bawah resmi (solid triangle pointing up)
        bottomChamberBase.reset()
        addRoundedTriangleUp(bottomChamberBase, 49.9f, 140f, 206.1f, 235f, 12f)
    }

    private fun addRoundedTriangleDown(
        target: Path,
        left: Float,
        top: Float,
        right: Float,
        bottom: Float,
        r: Float
    ) {
        val midX = (left + right) * 0.5f
        val d = r * 0.707f
        target.moveTo(left + r, top)
        target.lineTo(right - r, top)
        target.quadTo(right, top, right - d * 0.25f, top + r * 0.9f)
        target.lineTo(midX + d, bottom - d * 1.15f)
        target.quadTo(midX, bottom, midX - d, bottom - d * 1.15f)
        target.lineTo(left + d * 0.25f, top + r * 0.9f)
        target.quadTo(left, top, left + r, top)
        target.close()
    }

    private fun addRoundedTriangleUp(
        target: Path,
        left: Float,
        top: Float,
        right: Float,
        bottom: Float,
        r: Float
    ) {
        val midX = (left + right) * 0.5f
        val d = r * 0.707f
        target.moveTo(midX - d, top + d * 1.15f)
        target.quadTo(midX, top, midX + d, top + d * 1.15f)
        target.lineTo(right - d * 0.25f, bottom - r * 0.9f)
        target.quadTo(right, bottom, right - r, bottom)
        target.lineTo(left + r, bottom)
        target.quadTo(left, bottom, left + d * 0.25f, bottom - r * 0.9f)
        target.close()
    }

    fun startIrisExit(onComplete: () -> Unit) {
        if (exitStartMs >= 0L) return
        exitStartMs = SystemClock.uptimeMillis()
        onExitDone = onComplete
        postInvalidateOnAnimation()
    }

    fun stopAnimation() {
        running = false
        onExitDone = null
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (w <= 0 || h <= 0) return

        bgBasePaint.color = colDeepNight
        bgVignettePaint.shader = RadialGradient(
            w * 0.5f,
            h * 0.48f,
            max(w, h) * 0.62f,
            intArrayOf(
                Color.parseColor("#183E4A"),
                colDeepNight,
                Color.parseColor("#0C2026")
            ),
            floatArrayOf(0f, 0.58f, 1f),
            Shader.TileMode.CLAMP
        )
    }

    override fun onDraw(canvas: Canvas) {
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return

        val now = SystemClock.uptimeMillis()
        val t = (now - startMs).coerceAtLeast(0L) / 1000f
        val dp = density
        val cx = w * 0.5f
        val cy = h * 0.48f

        var exitP = 0f
        if (exitStartMs >= 0L) {
            exitP = ((now - exitStartMs).coerceAtLeast(0L) / 380f).coerceIn(0f, 1f)
            if (exitP >= 1f) {
                running = false
                val cb = onExitDone
                onExitDone = null
                cb?.invoke()
                return
            }
        }

        val exitEase = easeInOutCubic(exitP)
        val maxIrisRadius = hypot(w, h) * 0.58f
        val irisRadius = maxIrisRadius * exitEase

        // Clip keluar lingkaran iris di tengah agar halaman yang sudah jadi langsung tersingkap
        val saveOuter = canvas.save()
        if (exitP > 0f && irisRadius > 0.5f) {
            irisPath.reset()
            irisPath.addCircle(cx, cy, irisRadius, Path.Direction.CW)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                canvas.clipOutPath(irisPath)
            } else {
                @Suppress("DEPRECATION")
                canvas.clipPath(irisPath, Region.Op.DIFFERENCE)
            }
        }

        // 1. Matte Deep Night canvas (no blurry AI orbs, no emoji, no stars)
        canvas.drawRect(0f, 0f, w, h, bgBasePaint)
        canvas.drawRect(0f, 0f, w, h, bgVignettePaint)

        // Content fades out cleanly in first 36% of exit so nothing collides with the iris edge
        val contentFade = (1f - (exitP / 0.36f).coerceIn(0f, 1f))
        val contentAlpha = (contentFade * 255f).toInt()

        if (contentAlpha > 2) {
            // 2. Dial presisi 12-tick & ring sapu 360°
            val dialFadeIn = easeOutCubic(t / 0.40f)
            val dialFadeOut = 1f - easeInOutCubic((t - 1.12f) / 0.28f)
            val dialVis = (dialFadeIn * dialFadeOut * contentFade).coerceIn(0f, 1f)

            if (dialVis > 0.01f) {
                val dialR = 92f * dp
                tickPaint.strokeWidth = 1.6f * dp
                for (i in 0 until 12) {
                    val threshold = i * 0.025f
                    val tickIn = easeOutCubic((t - threshold) / 0.16f)
                    if (tickIn <= 0.01f) continue
                    val angle = Math.toRadians((i * 30 - 90).toDouble())
                    val isCardinal = i % 3 == 0
                    val len = (if (isCardinal) 10f else 5.5f) * dp
                    val alpha = ((if (isCardinal) 125 else 68) * dialVis * tickIn).toInt()
                    tickPaint.color = Color.argb(alpha, 159, 225, 223)
                    val x1 = cx + cos(angle).toFloat() * (dialR - len)
                    val y1 = cy + sin(angle).toFloat() * (dialR - len)
                    val x2 = cx + cos(angle).toFloat() * dialR
                    val y2 = cy + sin(angle).toFloat() * dialR
                    canvas.drawLine(x1, y1, x2, y2, tickPaint)
                }

                // Ring sweep progress searah jarum jam
                val sweepP = easeOutCubic((t - 0.30f) / 0.84f)
                if (sweepP > 0.005f) {
                    val arcR = 78f * dp
                    arcRect.set(cx - arcR, cy - arcR, cx + arcR, cy + arcR)
                    ringPaint.strokeWidth = 1.8f * dp
                    ringPaint.color = Color.argb((195 * dialVis).toInt(), 255, 203, 171)
                    canvas.drawArc(arcRect, -90f, 360f * sweepP, false, ringPaint)
                }
            }

            // 3. Empat blok jadwal acak yang tersedot & lurus ke dalam leher jam pasir
            for (tile in tiles) {
                val enter = easeOutBack((t - tile.delay) / 0.28f, 1.35f)
                val pour = easeInOutCubic((t - (0.30f + tile.delay * 0.6f)) / 0.34f)
                if (enter <= 0.01f || pour >= 1f) continue

                val driftY = sin((t + tile.delay * 8f) * 3.1f) * 3f * (1f - pour)
                val x = cx + lerp(tile.startX * dp, 0f, pour)
                val y = cy + lerp((tile.startY + driftY) * dp, -18f * dp, pour)
                val rot = lerp(tile.tiltDeg, 0f, pour)
                val s = enter * (1f - 0.72f * pour)
                val alpha = (contentFade * (1f - smoothStep(0.72f, 1f, pour)) * 240f).toInt()
                if (alpha <= 2) continue

                canvas.save()
                canvas.translate(x, y)
                canvas.rotate(rot)
                canvas.scale(s, s)
                fillPaint.color = Color.argb(
                    alpha,
                    Color.red(tile.color),
                    Color.green(tile.color),
                    Color.blue(tile.color)
                )
                val hw = tile.w * dp * 0.5f
                val hh = tile.h * dp * 0.5f
                tileRect.set(-hw, -hh, hw, hh)
                canvas.drawRoundRect(tileRect, hh, hh, fillPaint)
                canvas.restore()
            }

            // 4. Transisi simbol Jam Pasir dari tengah ke lockup horizontal di kiri
            val lockupP = easeOutExpo((t - 1.12f) / 0.46f)
            val wordText = "TimeCraft"
            wordmarkPaint.textSize = 31f * dp
            val wordW = wordmarkPaint.measureText(wordText)
            val finalIconSize = 38f * dp
            val iconWordGap = 11f * dp
            val totalLockupW = finalIconSize + iconWordGap + wordW

            val heroIconSize = 86f * dp
            val iconSize = lerp(heroIconSize, finalIconSize, lockupP)
            val settlePop = if (t in 1.00f..1.24f) {
                val p = (t - 1.00f) / 0.24f
                1f + 0.085f * sin(p * PI.toFloat()) * (1f - p * 0.35f)
            } else 1f
            val finalIconCx = cx - totalLockupW * 0.5f + finalIconSize * 0.5f
            val iconCx = lerp(cx, finalIconCx, lockupP)
            val iconCy = cy
            val scale = (iconSize * settlePop) / 256f

            // Shockwave ring presisi tepat saat jam pasir terisi penuh
            if (t in 1.02f..1.52f) {
                val rp = (t - 1.02f) / 0.50f
                val rr = lerp(38f * dp, 96f * dp, easeOutCubic(rp))
                ringPaint.strokeWidth = 1.6f * dp * (1f - rp * 0.6f)
                ringPaint.color = Color.argb(((1f - rp) * 140f * contentFade).toInt(), 255, 203, 171)
                canvas.drawCircle(cx, cy, rr, ringPaint)
            }

            // Aliran pasir peach turun lurus melalui leher jam pasir
            val streamIn = easeOutCubic((t - 0.50f) / 0.14f)
            val streamOut = 1f - easeOutCubic((t - 0.98f) / 0.14f)
            val streamVis = (streamIn * streamOut * (1f - lockupP)).coerceIn(0f, 1f)
            if (streamVis > 0.02f) {
                val topY = cy - 6f * dp
                val botY = cy + 32f * dp
                tickPaint.strokeWidth = 2.4f * dp
                tickPaint.color = Color.argb((streamVis * 225f).toInt(), 255, 203, 171)
                canvas.drawLine(cx, topY, cx, lerp(topY, botY, streamIn), tickPaint)

                // Butiran jatuh presisi di sumbu tengah
                fillPaint.color = Color.argb((streamVis * 255f).toInt(), 255, 232, 214)
                for (g in 0..2) {
                    val phase = ((t - 0.50f) * 3.8f + g * 0.33f) % 1f
                    if (phase >= 0f) {
                        val gy = lerp(topY + 2f * dp, botY, phase)
                        canvas.drawCircle(cx, gy, (1.8f + g * 0.2f) * dp, fillPaint)
                    }
                }
            }

            // Simbol Jam Pasir Waktu resmi (transform matrix akurat)
            val topDrop = (1f - easeOutExpo((t - 0.20f) / 0.38f)) * (-26f * dp)
            val topAlpha = (easeOutCubic((t - 0.18f) / 0.22f) * contentFade * 255f).toInt()
            val fillRise = easeOutCubic((t - 0.56f) / 0.50f)
            val botOutlineAlpha = (easeOutCubic((t - 0.24f) / 0.22f) * (1f - fillRise * 0.65f) * contentFade * 76f).toInt()

            pathMatrix.reset()
            pathMatrix.postTranslate(-128f, -128f)
            pathMatrix.postScale(scale, scale)
            pathMatrix.postTranslate(iconCx, iconCy + topDrop)
            topFunnelBase.transform(pathMatrix, workPath)
            if (topAlpha > 2) {
                fillPaint.color = Color.argb(topAlpha, 255, 255, 255)
                canvas.drawPath(workPath, fillPaint)
            }

            pathMatrix.reset()
            pathMatrix.postTranslate(-128f, -128f)
            pathMatrix.postScale(scale, scale)
            pathMatrix.postTranslate(iconCx, iconCy)
            bottomChamberBase.transform(pathMatrix, workPath)

            // Wireframe halus menunggu terisi
            if (botOutlineAlpha > 2) {
                strokePaint.strokeWidth = 1.6f * dp
                strokePaint.color = Color.argb(botOutlineAlpha, 255, 203, 171)
                canvas.drawPath(workPath, strokePaint)
            }

            // Blok bawah terisi dari dasar ke puncak (liquid sand fill)
            if (fillRise > 0.005f) {
                val halfIcon = 128f * scale
                val baseBottom = iconCy + 110f * scale
                val baseTop = iconCy + 10f * scale
                val currentTop = lerp(baseBottom, baseTop, fillRise)

                canvas.save()
                clipRect.set(iconCx - halfIcon, currentTop, iconCx + halfIcon, baseBottom + 8f * dp)
                canvas.clipRect(clipRect)
                fillPaint.color = Color.argb(contentAlpha, 255, 203, 171)
                canvas.drawPath(workPath, fillPaint)

                // Aksen garis permukaan terracotta tipis saat pasir naik
                if (fillRise < 0.98f) {
                    fillPaint.color = Color.argb((contentFade * 210f).toInt(), 217, 119, 70)
                    canvas.drawRect(iconCx - halfIcon, currentTop, iconCx + halfIcon, currentTop + 2.2f * dp, fillPaint)
                }
                canvas.restore()
            }

            // 5. Wordmark "TimeCraft" muncul murni dari balik mask vertikal (tanpa blur)
            val wordP = easeOutExpo((t - 1.22f) / 0.42f)
            if (wordP > 0.01f) {
                val textX = finalIconCx + finalIconSize * 0.5f + iconWordGap
                val fm = wordmarkPaint.fontMetrics
                val baseline = cy - (fm.ascent + fm.descent) * 0.5f - 2f * dp

                canvas.save()
                canvas.clipRect(textX - 2f * dp, cy - 30f * dp, textX + wordW + 10f * dp, cy + 30f * dp)
                wordmarkPaint.alpha = (wordP * contentFade * 255f).toInt()
                canvas.drawText(wordText, textX - (1f - wordP) * 20f * dp, baseline, wordmarkPaint)
                canvas.restore()

                // Garis bawah terracotta presisi kiri-ke-kanan
                val lineP = easeOutCubic((t - 1.30f) / 0.34f)
                if (lineP > 0.01f) {
                    val lineY = cy + 17f * dp
                    tickPaint.strokeWidth = 1.8f * dp
                    tickPaint.color = Color.argb((contentFade * 205f).toInt(), 255, 203, 171)
                    canvas.drawLine(textX, lineY, textX + wordW * lineP, lineY, tickPaint)
                }

                // Tanggal ringkas monospace di bawah lockup (pengganti teks AI slop)
                val metaP = easeOutCubic((t - 1.36f) / 0.32f)
                if (metaP > 0.01f) {
                    datePaint.textSize = 10.5f * dp
                    datePaint.alpha = (metaP * contentFade * 155f).toInt()
                    canvas.drawText(dateStamp, textX, cy + 33f * dp, datePaint)
                }
            }
        }

        // Subtle mint hairline around the iris opening edge when revealing the dashboard
        canvas.restoreToCount(saveOuter)
        if (exitP > 0f && irisRadius > 1f) {
            ringPaint.strokeWidth = 2.4f * dp * (1f - exitP * 0.5f)
            ringPaint.color = Color.argb(((1f - exitP) * 210f).toInt(), 255, 203, 171)
            canvas.drawCircle(cx, cy, irisRadius, ringPaint)
        }

        if (running) {
            postInvalidateOnAnimation()
        }
    }

    private fun lerp(a: Float, b: Float, t: Float): Float = a + (b - a) * t

    private fun smoothStep(edge0: Float, edge1: Float, x: Float): Float {
        val t = ((x - edge0) / (edge1 - edge0)).coerceIn(0f, 1f)
        return t * t * (3f - 2f * t)
    }

    private fun easeOutCubic(x: Float): Float {
        val u = 1f - x.coerceIn(0f, 1f)
        return 1f - u * u * u
    }

    private fun easeInOutCubic(x: Float): Float {
        val t = x.coerceIn(0f, 1f)
        return if (t < 0.5f) 4f * t * t * t else 1f - (-2f * t + 2f) * (-2f * t + 2f) * (-2f * t + 2f) * 0.5f
    }

    private fun easeOutExpo(x: Float): Float {
        val t = x.coerceIn(0f, 1f)
        return if (t >= 1f) 1f else 1f - Math.pow(2.0, (-10.0 * t)).toFloat()
    }

    private fun easeOutBack(x: Float, overshoot: Float): Float {
        val t = x.coerceIn(0f, 1f) - 1f
        return 1f + (overshoot + 1f) * t * t * t + overshoot * t * t
    }
}
