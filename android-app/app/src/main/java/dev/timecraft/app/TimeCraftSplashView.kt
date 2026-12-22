package dev.timecraft.app

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.animation.LinearInterpolator
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.animation.doOnEnd
import kotlin.math.roundToInt

// The same 36 × 29 pixel frames used in the web and Windows splash.
private class PikoSprite(context: Context) : View(context) {
    private val sheet = BitmapFactory.decodeResource(resources, R.drawable.piko)
    private val source = Rect(0, 0, 36, 29)
    private val destination = Rect()
    private val pixels = Paint().apply { isFilterBitmap = false }
    val frameCount = sheet.width / source.width()

    fun showFrame(index: Int) {
        val left = index.coerceIn(0, frameCount - 1) * source.width()
        if (left == source.left) return
        source.offsetTo(left, 0)
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        destination.set(0, 0, width, height)
        canvas.drawBitmap(sheet, source, destination, pixels)
    }
}

/** Sapaan Piko dari aset lokal, tetap tampil saat jaringan belum siap. */
class TimeCraftSplashView(context: Context) : LinearLayout(context) {
    private val density = resources.displayMetrics.density
    private val glow = GradientDrawable().apply {
        gradientType = GradientDrawable.RADIAL_GRADIENT
        colors = intArrayOf(Color.rgb(32, 87, 100), context.getColor(R.color.status_bar_bg))
    }
    private val motionEnabled = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        ValueAnimator.areAnimatorsEnabled()
    } else {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f
    }
    private var greeting: ValueAnimator? = null
    private val mascot = PikoSprite(context).apply {
        if (!motionEnabled) showFrame(frameCount - 1)
    }
    private val wordmark = TextView(context).apply {
        setText(R.string.app_name)
        setTextColor(Color.WHITE)
        typeface = Typeface.DEFAULT_BOLD
        textSize = 26f
        letterSpacing = -0.03f
        includeFontPadding = false
    }

    init {
        orientation = VERTICAL
        gravity = Gravity.CENTER
        background = glow
        isClickable = true
        addView(mascot, LayoutParams(0, 0))
        addView(wordmark, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT))
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val width = MeasureSpec.getSize(widthMeasureSpec)
        val height = MeasureSpec.getSize(heightMeasureSpec)
        val availableHeight = (height * 0.92f - wordmark.lineHeight).coerceAtLeast(0f)
        val size = minOf(330f * density, width * 0.92f, availableHeight * 360f / 290f)
        mascot.layoutParams.width = size.roundToInt()
        mascot.layoutParams.height = (size * 290f / 360f).roundToInt()
        super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        glow.gradientRadius = minOf(w, h).coerceAtLeast(1) * 0.72f
    }

    fun playGreeting(onFinished: () -> Unit) {
        if (!motionEnabled) return onFinished()
        greeting = ValueAnimator.ofInt(0, mascot.frameCount).apply {
            duration = mascot.frameCount * 85L
            interpolator = LinearInterpolator()
            addUpdateListener { mascot.showFrame(it.animatedValue as Int) }
            doOnEnd { onFinished() }
            start()
        }
    }

    fun dismiss(onFinished: () -> Unit) {
        if (!motionEnabled) return onFinished()
        animate().alpha(0f).setDuration(180L).withEndAction { onFinished() }.start()
    }

    fun stopAnimation() {
        animate().cancel()
        greeting?.removeAllListeners()
        greeting?.cancel()
        greeting = null
    }

    override fun onDetachedFromWindow() {
        stopAnimation()
        super.onDetachedFromWindow()
    }
}
