package expo.modules.btprinter

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import kotlin.math.ceil

internal object BillRaster {
  fun render(layout: String, dots: Int): ByteArray {
    require(dots == 384 || dots == 576)
    val bill = JSONObject(layout)
    val scale = dots / bill.getInt("width").toFloat()
    val height = ceil(bill.getInt("height") * scale).toInt()
    require(height in 1..60000) { "Bill is too long for the printer." }
    val marks = bill.getJSONArray("marks")
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK }
    val fonts = listOf(500, 700, 900).associateWith { weight ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) Typeface.create(Typeface.SANS_SERIF, weight, false)
      else if (weight >= 700) Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
      else Typeface.SANS_SERIF
    }
    val bytesPerRow = dots / 8
    val row = IntArray(dots)
    val output = ByteArrayOutputStream()
    output.write(byteArrayOf(0x1b, 0x40, 0x1b, 0x61, 0))
    for (start in 0 until height step 192) {
      val rows = minOf(192, height - start)
      val bitmap = Bitmap.createBitmap(dots, rows, Bitmap.Config.ARGB_8888)
      try {
        val canvas = Canvas(bitmap)
        canvas.drawColor(Color.WHITE)
        canvas.translate(0f, -start.toFloat())
        canvas.scale(scale, scale)
        for (i in 0 until marks.length()) {
          val mark = marks.getJSONObject(i)
          val x = mark.getDouble("x").toFloat()
          val y = mark.getDouble("y").toFloat()
          if (mark.has("text")) {
            paint.textSize = mark.getDouble("size").toFloat()
            paint.typeface = fonts.getValue(mark.getInt("weight"))
            paint.alpha = if (mark.has("opacity")) (mark.getDouble("opacity").coerceIn(0.0, 1.0) * 255).toInt() else 255
            paint.textAlign = when (mark.getString("anchor")) {
              "middle" -> Paint.Align.CENTER
              "end" -> Paint.Align.RIGHT
              else -> Paint.Align.LEFT
            }
            if ((y + paint.descent()) * scale >= start && (y + paint.ascent()) * scale < start + rows) {
              canvas.drawText(mark.getString("text"), x, y, paint)
            }
            paint.alpha = 255
          } else {
            val bottom = y + mark.getDouble("height").toFloat()
            if (bottom * scale >= start && y * scale < start + rows) {
              canvas.drawRect(x, y, x + mark.getDouble("width").toFloat(), bottom, paint)
            }
          }
        }
        output.write(byteArrayOf(0x1d, 0x76, 0x30, 0, bytesPerRow.toByte(), 0, rows.toByte(), 0))
        for (y in 0 until rows) {
          bitmap.getPixels(row, 0, dots, 0, y, dots, 1)
          for (x in 0 until dots step 8) {
            var packed = 0
            for (bit in 0 until 8) {
              val gray = Color.red(row[x + bit])
              val watermarkDot = gray in 190..248 && (x + bit + (start + y) * 3) % 6 == 0
              if (gray < 160 || watermarkDot) packed = packed or (0x80 shr bit)
            }
            output.write(packed)
          }
        }
      } finally {
        bitmap.recycle()
      }
    }
    output.write(byteArrayOf(0x1b, 0x64, 4, 0x1d, 0x56, 0x42, 0))
    return output.toByteArray()
  }
}
