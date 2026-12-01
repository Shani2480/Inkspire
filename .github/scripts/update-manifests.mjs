// Writes the two files Inkspire's updaters read from the newest GitHub release (docs/release.md, "Updates"):
//   latest.json          for the desktop (Tauri's updater): each system's installer and its minisign signature,
//                        made with the updater key (TAURI_SIGNING_PRIVATE_KEY) while the installers were built;
//   latest-android.json  for Android (AndroidUpdater.kt): the signed .apk, its size and SHA-256.
// The notes are the version's own (.github/scripts/release-notes.mjs), as What's New shows them.
//   node .github/scripts/update-manifests.mjs <tag> <folder with the release's files> <notes.md> <output folder>
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"

export const REPO = "Shani2480/Inkspire"

/** Which installer each system's updater takes, by file name. One macOS app serves Apple Silicon and Intel. */
const DESKTOP = [
  { keys: ["linux-x86_64"], match: (name) => name.endsWith(".AppImage") },
  { keys: ["windows-x86_64"], match: (name) => name.endsWith("-setup.exe") },
  { keys: ["darwin-aarch64", "darwin-x86_64"], match: (name) => name.endsWith(".app.tar.gz") },
]

/**
 * The manifests from the release's files: `files` maps each file name to its bytes (the signatures and the .apk).
 * Throws when a system's signed installer is missing, so a release never leaves some systems behind unnoticed.
 */
export function updateManifests({ tag, notes, date, files }) {
  const version = tag.replace(/^v/, "")
  const url = (name) => `https://github.com/${REPO}/releases/download/${tag}/${encodeURIComponent(name)}`
  const names = Object.keys(files)
  const platforms = {}
  // The installers themselves needn't be downloaded: each signature is named after its installer.
  const signed = names.filter((n) => n.endsWith(".sig")).map((n) => n.slice(0, -4))
  for (const { keys, match } of DESKTOP) {
    const name = signed.find((n) => match(n))
    if (!name)
      throw new Error(`No signed installer for ${keys.join(", ")}: was TAURI_SIGNING_PRIVATE_KEY set for every build?`)
    const sig = files[`${name}.sig`]
    for (const key of keys) platforms[key] = { signature: sig.toString().trim(), url: url(name) }
  }
  const desktop = { version, notes, pub_date: date, platforms }
  const apkName = names.find((n) => n.endsWith("_android.apk"))
  const android = apkName
    ? {
        version,
        notes,
        pub_date: date,
        url: url(apkName),
        size: files[apkName].length,
        sha256: createHash("sha256").update(files[apkName]).digest("hex"),
      }
    : null
  return { desktop, android }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [tag, folder, notesFile, out] = process.argv.slice(2)
  if (!out) {
    console.error("node .github/scripts/update-manifests.mjs <tag> <folder> <notes.md> <output folder>")
    process.exit(1)
  }
  const files = Object.fromEntries(readdirSync(folder).map((name) => [name, readFileSync(path.join(folder, name))]))
  const notes = readFileSync(notesFile, "utf8")
    .replace(/^## .*\n+/, "")
    .trim()
  const { desktop, android } = updateManifests({ tag, notes, date: new Date().toISOString(), files })
  writeFileSync(path.join(out, "latest.json"), JSON.stringify(desktop, null, 2))
  console.log(`latest.json: ${Object.keys(desktop.platforms).join(", ")}`)
  if (android) {
    writeFileSync(path.join(out, "latest-android.json"), JSON.stringify(android, null, 2))
    console.log(`latest-android.json: ${android.url}`)
  } else {
    console.log("No signed .apk in the release: no latest-android.json (Android keeps the version it has).")
  }
}
