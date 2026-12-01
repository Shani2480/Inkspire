/**
 * Inkspire keeping itself up to date (docs/release.md, "Updates"), as Cells does. The shell does the work and holds
 * the state for every window (`UpdatePort`): the desktop's Tauri updater (src-tauri/src/updates.rs) or Android's
 * MainActivity (AndroidUpdater.kt). This decides when: a while after start and then twice a day, only from the
 * window Inkspire started with, and only while File › Account › Update Options says updates are on. Where Inkspire
 * installs updates itself, a newer version is downloaded straight away (on Android only over Wi-Fi), and then waits
 * for Restart Now (or, on Linux and macOS, goes in as Inkspire quits). A .deb or a Flatpak is updated by the system:
 * there Inkspire only says that a newer version is out.
 */
import { isAndroid, isTauriRuntime } from "@/lib/platform"
import { create } from "zustand"

export type UpdateInstall = "windows" | "macos" | "appimage" | "android" | "deb" | "flatpak" | "dev"

export type UpdateState = {
  phase: "idle" | "checking" | "none" | "available" | "downloading" | "ready" | "installing" | "error"
  /** The newer version, from `available` on. */
  version?: string
  /** Its release notes. */
  notes?: string
  /** The download's size in bytes, when known. */
  size?: number
  received?: number
  error?: string
  /** When the last check finished (ms since 1970). */
  checkedAt?: number
}

export type UpdateInfo = {
  install: UpdateInstall
  /** Whether Inkspire installs updates itself here (false: the system does, or a development build). */
  selfUpdates: boolean
  /** The releases page, for updating by hand. */
  releasesUrl: string
}

export interface UpdatePort {
  info(): Promise<UpdateInfo>
  state(): Promise<UpdateState>
  /** Calls back whenever the state changes, in every window. Returns unsubscribe. */
  onState(callback: (state: UpdateState) => void): () => void
  /** Looks for a newer version; with `download`, fetches it straight away when one is found. */
  check(download: boolean): Promise<UpdateState>
  download(): Promise<void>
  /** Installs the downloaded update and starts the new version (Android: hands it to the system's installer). */
  install(): Promise<void>
  /** Whether a metered connection (mobile data) is in use: Android waits for Wi-Fi before downloading by itself. */
  metered?(): Promise<boolean>
}

export const RELEASES_URL = "https://github.com/Shani2480/Inkspire/releases/latest"

export type UpdatesView = {
  /** Null until the shell has said how Inkspire was installed (and in a browser). */
  info: UpdateInfo | null
  state: UpdateState
  /** File › Account › Update Options › Disable / Enable Updates. On by default. */
  auto: boolean
  /** The "ready" bar was closed for this version (it shows again after a restart). */
  hiddenFor: string | null
}

const AUTO_KEY = "aiword.updates.auto"
/** A check done this recently (by an earlier start) isn't repeated. */
const CHECKED_KEY = "aiword.updates.checked"

function readAuto() {
  try {
    return localStorage.getItem(AUTO_KEY) !== "off"
  } catch {
    return true
  }
}

export const useUpdates = create<UpdatesView>(() => ({
  info: null,
  state: { phase: "idle" },
  auto: readAuto(),
  hiddenFor: null,
}))

export function setAutoUpdate(auto: boolean) {
  useUpdates.setState({ auto })
  try {
    localStorage.setItem(AUTO_KEY, auto ? "on" : "off")
  } catch {
    // Kept for this session only.
  }
}

/** The first check waits for Inkspire to settle; then one every 12 hours while it runs. */
export const FIRST_CHECK_MS = 15_000
export const CHECK_EVERY_MS = 12 * 60 * 60 * 1000

let port: UpdatePort | null = null

function lastCheck(): number {
  try {
    return Number(localStorage.getItem(CHECKED_KEY)) || 0
  } catch {
    return 0
  }
}

function remember(at: number) {
  try {
    localStorage.setItem(CHECKED_KEY, String(at))
  } catch {
    // Only saves a check after the next start.
  }
}

/** Whether the next automatic check is due, `now` being the time. */
export function checkDue(now: number, last: number): boolean {
  return now - last >= CHECK_EVERY_MS || last > now
}

/**
 * Connects this window to the shell's update state, and (in the window that started Inkspire) runs the automatic
 * checks while they are on. Returns a stop function.
 */
export function startUpdates(from: UpdatePort | null | undefined, { primary }: { primary: boolean }): () => void {
  if (!from) {
    return () => undefined
  }
  port = from
  let stopped = false
  const stopState = from.onState((state) => useUpdates.setState({ state }))
  void from.info().then((info) => {
    if (!stopped) {
      useUpdates.setState({ info })
    }
  })
  void from.state().then(
    (state) => {
      if (!stopped) {
        useUpdates.setState({ state })
      }
    },
    () => undefined,
  )
  let timer: ReturnType<typeof setTimeout> | undefined
  const tick = async () => {
    if (stopped) {
      return
    }
    const info = await from.info()
    const now = Date.now()
    if (info.install !== "dev" && useUpdates.getState().auto && checkDue(now, lastCheck())) {
      remember(now)
      const download = info.selfUpdates && !(await (from.metered?.() ?? Promise.resolve(false)).catch(() => true))
      await from.check(download).catch(() => undefined)
    }
    if (!stopped) {
      timer = setTimeout(() => void tick(), CHECK_EVERY_MS)
    }
  }
  if (primary) {
    timer = setTimeout(() => void tick(), FIRST_CHECK_MS)
  }
  return () => {
    stopped = true
    clearTimeout(timer)
    stopState()
    if (port === from) {
      port = null
    }
  }
}

/** Update Options › Update Now: looks now, and downloads what it finds where Inkspire installs it itself. */
export async function checkNow(): Promise<void> {
  if (!port) {
    return
  }
  const info = await port.info()
  remember(Date.now())
  await port.check(info.selfUpdates).catch(() => undefined)
}

export async function downloadNow(): Promise<void> {
  await port?.download().catch(() => undefined)
}

/** Installs the downloaded update: the caller has made sure no work is left unsaved. */
export async function installNow(): Promise<void> {
  await port?.install()
}

export function hideReadyBar(version: string | undefined) {
  useUpdates.setState({ hiddenFor: version ?? null })
}

/** The download's progress in words ("12.4 of 61.0 MB"). */
export function progressText(state: UpdateState): string {
  const mb = (bytes: number) => (bytes / 1_000_000).toFixed(1)
  if (!state.size) {
    return state.received ? `${mb(state.received)} MB` : ""
  }
  return `${mb(state.received ?? 0)} of ${mb(state.size)} MB`
}

/** One line for File › Account about where updates stand. */
export function statusText(info: UpdateInfo | null, state: UpdateState, auto: boolean): string {
  if (!info) {
    return ""
  }
  if (info.install === "dev") {
    return "This is a development build of Inkspire; it doesn't update itself."
  }
  const system =
    info.install === "deb"
      ? "Your system's package manager updates this copy of Inkspire."
      : info.install === "flatpak"
        ? "Your software centre updates this copy of Inkspire (Flatpak)."
        : ""
  switch (state.phase) {
    case "checking":
      return "Looking for updates…"
    case "none":
      return "You're up to date."
    case "available":
      return system ? `Inkspire ${state.version} is out. ${system}` : `Inkspire ${state.version} is available.`
    case "downloading":
      return `Downloading Inkspire ${state.version}… ${progressText(state)}`
    case "ready":
      return `Inkspire ${state.version} is ready to install.`
    case "installing":
      return `Installing Inkspire ${state.version}…`
    case "error":
      return state.error ?? "Looking for updates didn't work."
    default:
      return system || (auto ? "Updates are downloaded and installed automatically." : "Updates are turned off.")
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The shells
// ---------------------------------------------------------------------------------------------------------------

/** Updates on the desktop (src-tauri/src/updates.rs): one state in the shell, heard by every window. */
function tauriUpdates(): UpdatePort {
  const invoke = async <T>(command: string, args?: Record<string, unknown>) =>
    (await import("@tauri-apps/api/core")).invoke<T>(command, args)
  const failure = (error: unknown): never => {
    throw error instanceof Error ? error : new Error(String(error))
  }
  return {
    info: () =>
      invoke<UpdateInfo>("update_info").catch((): UpdateInfo => ({
        install: "dev",
        selfUpdates: false,
        releasesUrl: RELEASES_URL,
      })),
    state: () => invoke<UpdateState>("update_state"),
    onState(callback) {
      let disposed = false
      let unlisten: (() => void) | undefined
      void import("@tauri-apps/api/event")
        .then(({ listen }) => listen<UpdateState>("update-state", (event) => callback(event.payload)))
        .then((fn) => {
          unlisten = fn
          if (disposed) {
            fn()
          }
        })
      return () => {
        disposed = true
        unlisten?.()
      }
    },
    check: (download) => invoke<UpdateState>("update_check", { download }).catch(failure),
    download: () => invoke<void>("update_download").catch(failure),
    install: () => invoke<void>("update_install").catch(failure),
  }
}

/**
 * Updates on Android, through MainActivity's `window.InkspireUpdater` (AndroidUpdater.kt): the signed `.apk` from the
 * newest GitHub release, checked and handed to Android's installer. Every change of state comes back to
 * `window.__inkspireUpdate` as JSON.
 */
type AndroidBridge = {
  state(): string
  check(download: boolean): void
  download(): void
  install(): void
  metered(): boolean
}

type AndroidHost = { InkspireUpdater?: AndroidBridge; __inkspireUpdate?: (json: string) => void }

function parseState(json: string): UpdateState {
  try {
    return JSON.parse(json) as UpdateState
  } catch {
    return { phase: "idle" }
  }
}

/** The port, or null where the bridge isn't there (an older Android build). */
export function androidUpdates(): UpdatePort | null {
  const host = globalThis as unknown as AndroidHost
  const bridge = host.InkspireUpdater
  if (!bridge) {
    return null
  }
  const listeners = new Set<(state: UpdateState) => void>()
  host.__inkspireUpdate = (json) => {
    const state = parseState(json)
    for (const listener of listeners) {
      listener(state)
    }
  }
  /** Resolves with the next state that isn't a step on the way (checking, downloading). */
  const settled = () =>
    new Promise<UpdateState>((resolve) => {
      const done = (state: UpdateState) => {
        if (state.phase === "checking" || state.phase === "downloading") {
          return
        }
        listeners.delete(done)
        resolve(state)
      }
      listeners.add(done)
    })
  return {
    info: async () => ({ install: "android", selfUpdates: true, releasesUrl: RELEASES_URL }),
    state: async () => parseState(bridge.state()),
    onState(callback) {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    check(download) {
      const next = settled()
      bridge.check(download)
      return next
    },
    async download() {
      const next = settled()
      bridge.download()
      await next
    },
    async install() {
      bridge.install()
    },
    metered: async () => bridge.metered(),
  }
}

/**
 * A stand-in for the shell's updater in the browser dev build (`?updates=demo`), so the update screens can be tried
 * and pictured: a made-up newer version, downloaded in a few seconds.
 */
export function demoUpdates(): UpdatePort {
  let state: UpdateState = { phase: "idle" }
  const listeners = new Set<(s: UpdateState) => void>()
  const set = (next: UpdateState) => {
    state = next
    for (const listener of listeners) {
      listener(state)
    }
  }
  const found = { version: "1.3.0", notes: "- Inkspire updates itself.\n- Justified lines stretch as Word's do." }
  const download = async () => {
    const size = 48_200_000
    for (let received = 0; received < size; received += 4_820_000) {
      set({ ...found, phase: "downloading", size, received })
      await new Promise((resolve) => setTimeout(resolve, 120))
    }
    set({ ...found, phase: "ready", size, received: size })
  }
  return {
    info: async () => ({ install: "appimage", selfUpdates: true, releasesUrl: RELEASES_URL }),
    state: async () => state,
    onState(callback) {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    async check(alsoDownload) {
      set({ phase: "checking" })
      await new Promise((resolve) => setTimeout(resolve, 400))
      set({ ...found, phase: "available", checkedAt: Date.now() })
      if (alsoDownload) {
        await download()
      }
      return state
    },
    download,
    async install() {
      set({ ...state, phase: "installing" })
    },
  }
}

/** This copy's updater: the desktop shell, Android's, the demo (dev build, `?updates=demo`), or none (a browser). */
export function updatePort(): UpdatePort | null {
  if (import.meta.env.DEV && typeof location !== "undefined" && /[?&]updates=demo\b/.test(location.search)) {
    return demoUpdates()
  }
  if (isAndroid) {
    return androidUpdates()
  }
  return isTauriRuntime() ? tauriUpdates() : null
}
