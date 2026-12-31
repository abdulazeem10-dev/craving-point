package expo.modules.btprinter

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.io.ByteArrayOutputStream
import java.util.UUID

// Classic Bluetooth (SPP) printing for thermal receipt printers.
// Lists the printers already paired in phone Settings (like the printer list behind Ctrl+P on Windows)
// and writes raw ESC/POS bytes to the chosen one. AsyncFunctions run off the main thread.
class BtPrinterModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val adapter: BluetoothAdapter?
    get() = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter

  // One open connection is kept so back-to-back bills print fast; it is reopened if it dropped.
  private var socket: BluetoothSocket? = null
  private var socketAddress: String? = null
  private val lock = Any()

  override fun definition() = ModuleDefinition {
    Name("AlfarooqBtPrinter")

    Function("isSupported") { adapter != null }

    Function("isEnabled") { adapter?.isEnabled == true }

    AsyncFunction("printFormattedBill") { address: String, layout: String, dots: Int, wifi: Boolean ->
      val data = BillRaster.render(layout, dots)
      if (wifi) printNetwork(address, data) else printBytes(address, data)
    }
    AsyncFunction("getPairedPrinters") {
      val bt = requireReady()
      bonded(bt).map { d ->
        mapOf(
          "name" to (d.name ?: d.address),
          "address" to d.address,
          "isPrinter" to looksLikePrinter(d)
        )
      }.sortedWith(compareByDescending<Map<String, Any>> { it["isPrinter"] as Boolean }.thenBy { (it["name"] as String).lowercase() })
    }

    AsyncFunction("print") { address: String, data: ByteArray ->
      printBytes(address, data)
    }

    AsyncFunction("printWatermarkedBill") { address: String, title: String, lines: List<String>, logo: ByteArray, width: Int ->
      printBytes(address, renderWatermarkedBill(title, lines, logo, width))
    }

    AsyncFunction("printNetwork") { address: String, data: ByteArray ->
      printNetwork(address, data)
    }
    AsyncFunction("printNetworkWatermarkedBill") { address: String, title: String, lines: List<String>, logo: ByteArray, width: Int ->
      printNetwork(address, renderWatermarkedBill(title, lines, logo, width))
    }

    AsyncFunction("disconnect") {
      synchronized(lock) { closeSocket() }
      true
    }

    OnDestroy {
      synchronized(lock) { closeSocket() }
    }
  }

  private fun printNetwork(address: String, data: ByteArray): Boolean {
    val parts = address.split(".").map { it.toIntOrNull() ?: -1 }
    require(parts.size == 4 && parts.all { it in 0..255 } &&
      (parts[0] == 10 || parts[0] == 192 && parts[1] == 168 || parts[0] == 172 && parts[1] in 16..31)) {
      "Enter a private local IPv4 printer address."
    }
    try {
      java.net.Socket().use { socket ->
        socket.connect(java.net.InetSocketAddress(address, 9100), 7000)
        socket.soTimeout = 7000
        socket.getOutputStream().apply { write(data); flush() }
      }
    } catch (e: IOException) {
      throw PrinterException("ERR_NETWORK_PRINT", "Could not reach the printer on port 9100. Check its IP and Wi-Fi connection.", e)
    }
    return true
  }

  private fun printBytes(address: String, data: ByteArray): Boolean {
    val bt = requireReady()
    synchronized(lock) {
      try {
        write(bt, address, data)
      } catch (first: IOException) {
        closeSocket()
        try {
          write(bt, address, data)
        } catch (e: IOException) {
          closeSocket()
          throw PrinterException("ERR_PRINT", "Could not print. Check the printer is on and near the phone. (${e.message})", e)
        }
      }
    }
    return true
  }

  // ESC/POS cannot layer text over an image. Render the slip first and send its
  // monochrome raster, using ordered dithering for the 20% watermark.
  private fun renderWatermarkedBill(title: String, lines: List<String>, logo: ByteArray, width: Int): ByteArray {
    require(width == 384 || width == 576)
    require(logo.size == 256 * 192 / 8)
    val lineHeight = 24
    val headerHeight = 42
    val height = headerHeight + lines.size * lineHeight + 12
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawColor(Color.WHITE)
    val mark = Bitmap.createBitmap(256, 192, Bitmap.Config.ARGB_8888)
    val markPixels = IntArray(256 * 192) { i ->
      val ink = (logo[i / 8].toInt() and (0x80 shr (i % 8))) != 0
      if (ink) Color.argb(51, 0, 0, 0) else Color.TRANSPARENT
    }
    mark.setPixels(markPixels, 0, 256, 0, 0, 256, 192)
    val markWidth = width * 4 / 5
    val markHeight = markWidth * 192 / 256
    val totalLine = lines.indexOfFirst { it.startsWith("TOTAL") }
    val centerY = if (totalLine >= 0) headerHeight + totalLine * lineHeight else height / 2
    val top = (centerY - markHeight / 2).coerceIn(0, (height - markHeight).coerceAtLeast(0))
    canvas.drawBitmap(mark, null, Rect((width - markWidth) / 2, top, (width + markWidth) / 2, top + markHeight), Paint(Paint.FILTER_BITMAP_FLAG))
    mark.recycle()

    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.BLACK
      typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
      textSize = 30f
      textAlign = Paint.Align.CENTER
    }
    val titleWidth = paint.measureText(title)
    if (titleWidth > width - 8) paint.textSize *= (width - 8) / titleWidth
    canvas.drawText(title, width / 2f, 30f, paint)
    paint.textAlign = Paint.Align.LEFT
    paint.textSize = 19f
    lines.forEachIndexed { index, line ->
      paint.typeface = Typeface.create(Typeface.MONOSPACE, if (line.startsWith("TOTAL")) Typeface.BOLD else Typeface.NORMAL)
      val textWidth = paint.measureText(line)
      paint.textScaleX = if (textWidth > width - 8) (width - 8) / textWidth else 1f
      canvas.drawText(line, 4f, (headerHeight + index * lineHeight + 19).toFloat(), paint)
      paint.textScaleX = 1f
    }

    val dither = intArrayOf(0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)
    val output = ByteArrayOutputStream()
    output.write(byteArrayOf(0x1b, 0x40, 0x1b, 0x61, 0))
    val bytesPerRow = width / 8
    val row = IntArray(width)
    for (start in 0 until height step 192) {
      val rows = minOf(192, height - start)
      output.write(byteArrayOf(0x1d, 0x76, 0x30, 0, bytesPerRow.toByte(), 0, rows.toByte(), 0))
      for (y in start until start + rows) {
        bitmap.getPixels(row, 0, width, 0, y, width, 1)
        for (x in 0 until width step 8) {
          var packed = 0
          for (bit in 0 until 8) {
            val dark = 255 - Color.red(row[x + bit])
            if (dark > (dither[(y % 4) * 4 + (x + bit) % 4] * 16 + 8)) packed = packed or (0x80 shr bit)
          }
          output.write(packed)
        }
      }
    }
    bitmap.recycle()
    output.write(byteArrayOf(0x1b, 0x64, 4, 0x1d, 0x56, 0x42, 0))
    return output.toByteArray()
  }

  private fun requireReady(): BluetoothAdapter {
    val bt = adapter ?: throw PrinterException("ERR_NO_BLUETOOTH", "This phone has no Bluetooth.", null)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
    ) {
      throw PrinterException("ERR_PERMISSION", "Allow Nearby devices (Bluetooth) for this app to print.", null)
    }
    if (!bt.isEnabled) throw PrinterException("ERR_BLUETOOTH_OFF", "Bluetooth is off. Turn it on to print.", null)
    return bt
  }

  @SuppressLint("MissingPermission")
  private fun bonded(bt: BluetoothAdapter): List<BluetoothDevice> = bt.bondedDevices?.toList() ?: emptyList()

  @SuppressLint("MissingPermission")
  private fun looksLikePrinter(d: BluetoothDevice): Boolean {
    val major = d.bluetoothClass?.majorDeviceClass
    if (major == BluetoothClass.Device.Major.IMAGING) return true
    val name = (d.name ?: "").lowercase()
    return listOf("print", "pos", "thermal", "rpp", "mtp", "xp-", "pt-", "bt-", "58", "80", "receipt", "epson", "tvs", "rongta", "goojprt", "zjiang", "sunmi")
      .any { name.contains(it) }
  }

  @SuppressLint("MissingPermission")
  private fun write(bt: BluetoothAdapter, address: String, data: ByteArray) {
    var s = socket
    if (s == null || !s.isConnected || socketAddress != address) {
      closeSocket()
      val device = try {
        bt.getRemoteDevice(address)
      } catch (e: IllegalArgumentException) {
        throw PrinterException("ERR_ADDRESS", "Unknown printer address $address", e)
      }
      try { bt.cancelDiscovery() } catch (_: Exception) {}
      s = try {
        device.createRfcommSocketToServiceRecord(SPP).also { it.connect() }
      } catch (e: IOException) {
        // many cheap printers only accept the insecure channel
        device.createInsecureRfcommSocketToServiceRecord(SPP).also { it.connect() }
      }
      socket = s
      socketAddress = address
    }
    val out = s!!.outputStream
    // small chunks: some printers drop bytes when a big buffer arrives at once
    var i = 0
    while (i < data.size) {
      val n = minOf(512, data.size - i)
      out.write(data, i, n)
      out.flush()
      i += n
      if (i < data.size) Thread.sleep(15)
    }
  }

  private fun closeSocket() {
    try { socket?.close() } catch (_: Exception) {}
    socket = null
    socketAddress = null
  }

  companion object {
    private val SPP: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
  }
}

class PrinterException(code: String, message: String, cause: Throwable?) : CodedException(code, message, cause)
