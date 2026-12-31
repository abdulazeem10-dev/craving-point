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
import android.os.Build
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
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

    AsyncFunction("printFormattedBill") { address: String, layout: String, dots: Int ->
      val data = BillRaster.render(layout, dots)
      printBytes(address, data)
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

    AsyncFunction("disconnect") {
      synchronized(lock) { closeSocket() }
      true
    }

    OnDestroy {
      synchronized(lock) { closeSocket() }
    }
  }

  private fun printBytes(address: String, data: ByteArray): Boolean {
    val bt = requireReady()
    synchronized(lock) {
      try {
        write(bt, address, data)
      } catch (first: IOException) {
        // the printer was switched off/on or went out of range since the last bill: reconnect once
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
