# Releases

A release is made by pushing a tag (`git tag v1.3.0 && git push origin v1.3.0`) or by running the Release workflow
by hand with the tag. `.github/workflows/release.yml` builds every installer, attaches it to a draft release, and
publishes the release when every build is done. The release page's text is `.github/release-notes.md`.

## Updates

Installed copies update themselves from the GitHub releases, as Cells does; Inkspire is in no store. The release job
writes two files next to the installers, and copies read them from the newest release
(`releases/latest/download/…`), so only a published release reaches anyone.

| Install                                 | How it updates                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Windows setup, macOS app, AppImage      | Itself (`src-tauri/src/updates.rs`, Tauri's updater, `latest.json`)             |
| Android                                 | Itself (`AndroidUpdater.kt`, `latest-android.json`, Android's PackageInstaller) |
| `.deb`                                  | The system's package manager; Inkspire only says a newer version is out         |
| Flatpak                                 | Its software centre; Inkspire only says a newer version is out                  |
| Development build (`npm run tauri dev`) | Never                                                                           |

- **When:** 15 s after Inkspire starts and then every 12 hours (not again within 12 hours of the last check), from
  the window Inkspire started with, while File › Account › Update Options › Enable Updates is on (default; stored as
  `aiword.updates.auto`). A newer version is downloaded straight away; Android waits for Wi-Fi (Account offers
  Download on mobile data). Update Now checks at once.
- **Installing:** a message bar under the ribbon says the update is ready. Restart Now asks about unsaved work as
  closing does, then installs and starts the new version (with other Inkspire windows open it asks to close them
  first). On Linux and macOS an update not installed by then goes in when Inkspire quits. Windows runs the setup in
  passive mode. Android hands the `.apk` to its installer, which asks to allow installs from Inkspire the first time;
  Inkspire closes while it installs and is opened again by hand. After the update What's New opens once, as after
  any update.
- **Trust:** the desktop installers are signed with the updater key (minisign) and checked against the public key in
  `tauri.conf.json` before anything is installed. The `.apk` is checked against the SHA-256 in `latest-android.json`,
  must be `com.aiword.app` with a higher version code, and Android installs it only if it is signed with the same key
  as the copy installed.

**The updater key.** Its private half is kept outside the repository (`~/.tauri/inkspire.key`, with its password in
`inkspire.key.password`); the release job reads it from the secrets `TAURI_SIGNING_PRIVATE_KEY` (the key file's text)
and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Without them the installers are built unsigned for updates and the release
gets no `latest.json` (a warning says so), so installed copies stay on their version. Losing the key means copies can
no longer update themselves: a new key needs a release that is installed by hand. Back the key up.

`.github/scripts/updater-flag.sh` turns on the signed update files (`bundle.createUpdaterArtifacts`) only when the key is
there, so local builds need no key. `.github/scripts/update-manifests.mjs` writes the two files (tested with
`node --test .github/scripts/*.test.mjs`), with the notes from `.github/scripts/release-notes.mjs` (the app's own What's New text). The
first version with the updater (1.3.0) has to be installed by hand; every later one arrives by itself.

To try it in the browser dev build: `npm run dev`, then open the app with `?updates=demo`, which fakes a newer version
(`demoUpdates` in `src/lib/updates.ts`).
