package com.aiword.app

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.net.ConnectivityManager
import android.os.Build
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Inkspire updating itself on Android, without a store (docs/release.md, "Updates"); after Galzone's updater.
 * `latest-android.json` on the newest GitHub release names the version, its notes, the signed `.apk` and its SHA-256.
 * The `.apk` is downloaded into Inkspire' own folder, checked against that SHA-256, and handed to Android's
 * PackageInstaller, which installs it only if it is signed with the same key as the Inkspire already installed. The first
 * time, Android asks to allow installing from Inkspire; from Android 12 on later updates may go through without asking.
 *
 * `window.InkspireUpdater` (src/lib/android-updates.ts); each change of state goes to `window.__inkspireUpdate`.
 */
class AndroidUpdater(private val context: Context, private val webView: WebView) {
  private val work = Executors.newSingleThreadExecutor()
  private val dir get() = File(context.filesDir, "updates")
  @Volatile private var state = JSONObject().put("phase", "idle")
  /** What the last check found: the `.apk`'s address, SHA-256 and size. */
  @Volatile private var found: JSONObject? = null

  @JavascriptInterface fun state(): String = state.toString()

  /** True on mobile data and other metered connections (Inkspire then waits for Wi-Fi before downloading by itself). */
  @JavascriptInterface
  fun metered(): Boolean =
    context.getSystemService(ConnectivityManager::class.java)?.isActiveNetworkMetered ?: true

  @JavascriptInterface
  fun check(download: Boolean) {
    work.execute {
      val phase = state.optString("phase")
      if (phase == "downloading" || phase == "installing" || (phase == "ready" && readyApk() != null)) {
        publish(state)
        return@execute
      }
      publish(JSONObject().put("phase", "checking"))
      try {
        val latest = JSONObject(fetchText(MANIFEST))
        val version = latest.getString("version")
        if (!newer(version, BuildConfig.VERSION_NAME)) {
          found = null
          clear()
          publish(JSONObject().put("phase", "none").put("checkedAt", System.currentTimeMillis()))
          return@execute
        }
        found = latest
        val available = JSONObject()
          .put("phase", "available")
          .put("version", version)
          .put("notes", latest.optString("notes"))
          .put("size", latest.optLong("size"))
          .put("checkedAt", System.currentTimeMillis())
        // Something downloaded before (and still there) need not be fetched again.
        if (readyApk()?.name == apkName(version)) return@execute publish(available.put("phase", "ready"))
        publish(available)
        if (download) fetchApk()
      } catch (_: NotPublished) {
        // No release has an Android update yet (or this one's is still being built): nothing newer to get.
        found = null
        publish(JSONObject().put("phase", "none").put("checkedAt", System.currentTimeMillis()))
      } catch (error: Exception) {
        publish(failure("Inkspire couldn't reach GitHub to look for updates. Check the internet connection.", error))
      }
    }
  }

  @JavascriptInterface fun download() = work.execute { fetchApk() }

  /** Hands the downloaded `.apk` to Android. Inkspire closes while it is installed. */
  @JavascriptInterface
  fun install() {
    work.execute {
      val apk = readyApk() ?: return@execute publish(JSONObject().put("phase", "error").put("error", "Download the update first."))
      val ready = state
      publish(JSONObject(ready.toString()).put("phase", "installing"))
      try {
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
          setAppPackageName(context.packageName)
          setSize(apk.length())
          if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = installer.createSession(params)
        installer.openSession(id).use { session ->
          session.openWrite("inkspire.apk", 0, apk.length()).use { out ->
            apk.inputStream().use { it.copyTo(out) }
            session.fsync(out)
          }
          listen(ready)
          val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
          val result = Intent(ACTION).setPackage(context.packageName)
          session.commit(PendingIntent.getBroadcast(context, id, result, flags).intentSender)
        }
      } catch (error: Exception) {
        publish(failure("The update couldn't be started", error))
      }
    }
  }

  /** The installer's answers: Android asking first, or why it refused. On success Inkspire is replaced (and closed). */
  private fun listen(ready: JSONObject) {
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(c: Context, intent: Intent) {
        when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
          PackageInstaller.STATUS_PENDING_USER_ACTION -> {
            @Suppress("DEPRECATION")
            val ask = intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
            context.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            return
          }
          PackageInstaller.STATUS_SUCCESS -> {}
          PackageInstaller.STATUS_FAILURE_ABORTED -> publish(ready)
          PackageInstaller.STATUS_FAILURE_CONFLICT, PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> {
            clear()
            publish(JSONObject().put("phase", "error").put("error", "Android refused the update: it is signed differently from the Inkspire you have. Install it from the releases page instead."))
          }
          else -> publish(JSONObject(ready.toString()).put("phase", "error").put("error", "The update didn't install: " + (intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "unknown error")))
        }
        try { context.unregisterReceiver(this) } catch (_: IllegalArgumentException) {}
      }
    }
    ContextCompat.registerReceiver(context, receiver, IntentFilter(ACTION), ContextCompat.RECEIVER_NOT_EXPORTED)
  }

  private fun fetchApk() {
    val latest = found ?: return publish(JSONObject().put("phase", "error").put("error", "Look for updates first."))
    val version = latest.getString("version")
    val base = JSONObject().put("version", version).put("notes", latest.optString("notes"))
    clear()
    dir.mkdirs()
    val part = File(dir, "${apkName(version)}.part")
    try {
      val digest = MessageDigest.getInstance("SHA-256")
      val conn = open(latest.getString("url"))
      val total = conn.contentLengthLong.takeIf { it > 0 } ?: latest.optLong("size")
      var received = 0L
      var shown = 0L
      conn.inputStream.use { input ->
        part.outputStream().use { out ->
          val buffer = ByteArray(64 * 1024)
          while (true) {
            val n = input.read(buffer)
            if (n < 0) break
            out.write(buffer, 0, n)
            digest.update(buffer, 0, n)
            received += n
            if (received - shown > 512 * 1024 || shown == 0L) {
              shown = received
              publish(JSONObject(base.toString()).put("phase", "downloading").put("received", received).put("size", total))
            }
          }
        }
      }
      val sum = digest.digest().joinToString("") { "%02x".format(it) }
      if (!sum.equals(latest.getString("sha256"), ignoreCase = true)) {
        part.delete()
        return publish(JSONObject(base.toString()).put("phase", "error").put("error", "The download was damaged (its checksum didn't match). Try again."))
      }
      // The .apk must be Inkspire, and newer than this one.
      val info = context.packageManager.getPackageArchiveInfo(part.path, 0)
      if (info == null || info.packageName != context.packageName || PackageInfoCompat.getLongVersionCode(info) <= BuildConfig.VERSION_CODE) {
        part.delete()
        return publish(JSONObject(base.toString()).put("phase", "error").put("error", "The download isn't a newer Inkspire."))
      }
      val apk = File(dir, apkName(version))
      part.renameTo(apk)
      publish(JSONObject(base.toString()).put("phase", "ready").put("size", apk.length()).put("received", apk.length()))
    } catch (error: Exception) {
      part.delete()
      publish(JSONObject(base.toString()).put("phase", "error").put("error", "The download stopped. Try again when you're online."))
    }
  }

  private fun readyApk(): File? = dir.listFiles { f -> f.name.endsWith(".apk") }?.firstOrNull()

  private fun clear() {
    dir.listFiles()?.forEach { it.delete() }
  }

  private fun apkName(version: String) = "Inkspire-$version.apk"

  private fun failure(message: String, error: Exception) =
    JSONObject().put("phase", "error").put("error", message + if (message.endsWith(".")) "" else ": ${error.message ?: error.javaClass.simpleName}")

  private fun publish(next: JSONObject) {
    state = next
    val text = JSONObject.quote(next.toString())
    webView.post { webView.evaluateJavascript("window.__inkspireUpdate && window.__inkspireUpdate($text)", null) }
  }

  /** GitHub has no such file: the newest release came without it. */
  private class NotPublished : Exception("Not published.")

  private fun open(address: String): HttpURLConnection {
    var url = URL(address)
    // GitHub sends release files from another host; follow its redirects (HTTPS only).
    repeat(5) {
      val conn = url.openConnection() as HttpURLConnection
      conn.instanceFollowRedirects = false
      conn.connectTimeout = 20_000
      conn.readTimeout = 30_000
      conn.setRequestProperty("User-Agent", "Inkspire-Android")
      val code = conn.responseCode
      if (code in 300..399) {
        val next = URL(url, conn.getHeaderField("Location"))
        conn.disconnect()
        if (next.protocol != "https") throw IllegalStateException("Refused a redirect away from HTTPS.")
        url = next
      } else if (code in 200..299) {
        return conn
      } else {
        conn.disconnect()
        if (code == 404) throw NotPublished()
        throw IllegalStateException("GitHub answered $code.")
      }
    }
    throw IllegalStateException("Too many redirects.")
  }

  private fun fetchText(address: String): String = open(address).let { conn ->
    conn.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }.also { conn.disconnect() }
  }

  companion object {
    private const val MANIFEST = "https://github.com/Shani2480/Inkspire/releases/latest/download/latest-android.json"
    private const val ACTION = "com.aiword.app.UPDATE_STATUS"

    /** Whether version `a` (1.2.3) is newer than `b`. */
    fun newer(a: String, b: String): Boolean {
      val x = a.split('.', '-').map { it.toIntOrNull() ?: 0 }
      val y = b.split('.', '-').map { it.toIntOrNull() ?: 0 }
      for (i in 0 until maxOf(x.size, y.size)) {
        val p = x.getOrElse(i) { 0 }
        val q = y.getOrElse(i) { 0 }
        if (p != q) return p > q
      }
      return false
    }
  }
}
