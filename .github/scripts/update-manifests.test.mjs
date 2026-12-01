// node --test .github/scripts/*.test.mjs
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { updateManifests } from "./update-manifests.mjs"

const files = {
  "Inkspire_1.2.0_amd64.AppImage": Buffer.from("appimage"),
  "Inkspire_1.2.0_amd64.AppImage.sig": Buffer.from("sig-linux\n"),
  "Inkspire_1.2.0_amd64.deb": Buffer.from("deb"),
  "Inkspire_1.2.0_x64-setup.exe": Buffer.from("exe"),
  "Inkspire_1.2.0_x64-setup.exe.sig": Buffer.from("sig-windows"),
  "Inkspire.app.tar.gz": Buffer.from("mac"),
  "Inkspire.app.tar.gz.sig": Buffer.from("sig-mac"),
  "Inkspire_1.2.0_android.apk": Buffer.from("apk-bytes"),
}

test("every system's installer, signature and the Android .apk's checksum", () => {
  const { desktop, android } = updateManifests({
    tag: "v1.2.0",
    notes: "- Faster",
    date: "2026-12-01T00:00:00Z",
    files,
  })
  assert.equal(desktop.version, "1.2.0")
  assert.deepEqual(Object.keys(desktop.platforms).sort(), [
    "darwin-aarch64",
    "darwin-x86_64",
    "linux-x86_64",
    "windows-x86_64",
  ])
  assert.deepEqual(desktop.platforms["linux-x86_64"], {
    signature: "sig-linux",
    url: "https://github.com/Shani2480/Inkspire/releases/download/v1.2.0/Inkspire_1.2.0_amd64.AppImage",
  })
  assert.equal(desktop.platforms["darwin-x86_64"].url, desktop.platforms["darwin-aarch64"].url)
  assert.equal(android.size, 9)
  assert.equal(android.sha256, createHash("sha256").update("apk-bytes").digest("hex"))
  assert.match(android.url, /Inkspire_1\.2\.0_android\.apk$/)
})

test("refuses a release with an unsigned installer, and leaves Android out without an .apk", () => {
  const { "Inkspire_1.2.0_x64-setup.exe.sig": _, ...unsigned } = files
  assert.throws(() => updateManifests({ tag: "v1.2.0", notes: "", date: "", files: unsigned }), /windows-x86_64/)
  const { "Inkspire_1.2.0_android.apk": __, ...noApk } = files
  assert.equal(updateManifests({ tag: "v1.2.0", notes: "", date: "", files: noApk }).android, null)
})
