import { confirmCloseDocument } from "@/document/commands"
import { openExternal, useHelp } from "@/document/help"
import { hasOtherWindows, isLaunchWindow } from "@/document/windows"
import { isAndroid } from "@/lib/platform"
import {
  checkNow,
  downloadNow,
  hideReadyBar,
  installNow,
  progressText,
  setAutoUpdate,
  startUpdates,
  statusText,
  updatePort,
  useUpdates,
} from "@/lib/updates"
import { ChevronDown, RefreshCw, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

/** Connects this window to the updater; the window Inkspire started with also runs the automatic checks. */
export function useUpdatesStart() {
  useEffect(() => startUpdates(updatePort(), { primary: isLaunchWindow() }), [])
}

/**
 * Restart Now: asks about unsaved work as closing does, then installs the downloaded update and starts the new
 * version (Android closes Inkspire while its installer runs). Other windows must be closed first, since only this
 * window's document can be asked about. Resolves with a message to show, or null.
 */
export async function restartToUpdate(): Promise<string | null> {
  if (await hasOtherWindows().catch(() => false)) {
    return "Close your other Inkspire windows first, then choose Restart Now."
  }
  if (!(await confirmCloseDocument())) {
    return null
  }
  try {
    await installNow()
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

const restartLabel = isAndroid ? "Install Now" : "Restart Now"

/**
 * Word's message bar, for an update that has been downloaded: "Inkspire 1.3.0 is ready", Restart Now, and a close
 * button that hides it until the next start. On Linux and macOS it goes in by itself when Inkspire closes.
 */
export function UpdateBar() {
  const state = useUpdates((s) => s.state)
  const info = useUpdates((s) => s.info)
  const hiddenFor = useUpdates((s) => s.hiddenFor)
  const [message, setMessage] = useState<string | null>(null)
  if (state.phase !== "ready" || hiddenFor === state.version) {
    return null
  }
  const onQuit = info?.install === "appimage" || info?.install === "macos"
  return (
    <div className="document-message-bar" role="status">
      <span className="document-message-bar-icon">
        <RefreshCw className="size-4" strokeWidth={1.75} />
      </span>
      <strong>UPDATE READY</strong>
      <span className="document-message-bar-text">
        {message ??
          `Inkspire ${state.version} has been downloaded.${onQuit ? " It's installed when you close Inkspire, or now:" : ""}`}
      </span>
      <button
        type="button"
        className="document-message-bar-action"
        onClick={() => void restartToUpdate().then(setMessage)}
      >
        {restartLabel}
      </button>
      <button
        type="button"
        className="document-message-bar-action"
        onClick={() => useHelp.getState().openHelp("whats-new")}
      >
        What&rsquo;s New
      </button>
      <span className="flex-1" />
      <button
        type="button"
        className="document-message-bar-close"
        aria-label="Close"
        title="Close"
        onClick={() => hideReadyBar(state.version)}
      >
        <X className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  )
}

/**
 * File › Account › Inkspire Updates, as Word's "Office Updates": where updates stand, and Update Options (Update Now,
 * Disable or Enable Updates, View Updates). A downloaded update offers Restart Now; one found on mobile data offers
 * Download. The new version's notes show below.
 */
export function AccountUpdates() {
  const info = useUpdates((s) => s.info)
  const state = useUpdates((s) => s.state)
  const auto = useUpdates((s) => s.auto)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) {
      return
    }
    const away = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", away)
    document.addEventListener("keydown", escape, true)
    return () => {
      document.removeEventListener("pointerdown", away)
      document.removeEventListener("keydown", escape, true)
    }
  }, [open])
  if (!info) {
    return null
  }
  const busy = state.phase === "checking" || state.phase === "downloading" || state.phase === "installing"
  const dev = info.install === "dev"
  const choose = (action: () => void) => {
    setOpen(false)
    setMessage(null)
    action()
  }
  return (
    <section className="backstage-card account-updates" aria-label="Inkspire Updates">
      <RefreshCw
        size={36}
        strokeWidth={1.5}
        className={`account-updates-icon${busy ? " is-spinning" : ""}`}
        aria-hidden
      />
      <div className="account-updates-body">
        <h2 className="backstage-card-title">Inkspire Updates</h2>
        <p className="backstage-muted" role="status">
          {message ?? statusText(info, state, auto)}
        </p>
        {state.phase === "downloading" && state.size ? (
          <progress className="account-updates-progress" max={state.size} value={state.received ?? 0}>
            {progressText(state)}
          </progress>
        ) : null}
        <div className="account-updates-actions">
          {state.phase === "ready" ? (
            <button
              type="button"
              className="backstage-primary-btn"
              onClick={() => void restartToUpdate().then(setMessage)}
            >
              {restartLabel}
            </button>
          ) : null}
          {state.phase === "available" && info.selfUpdates ? (
            <button type="button" className="backstage-primary-btn" onClick={() => void downloadNow()}>
              Download{state.size ? ` (${Math.round(state.size / 1_000_000)} MB)` : ""}
            </button>
          ) : null}
          <div className="account-updates-menu" ref={menuRef}>
            <button
              type="button"
              className="backstage-secondary-btn"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              Update Options <ChevronDown size={14} aria-hidden />
            </button>
            {open ? (
              <div className="account-updates-list" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  disabled={dev || busy}
                  onClick={() => choose(() => void checkNow())}
                >
                  <strong>Update Now</strong>
                  <span>Look for updates{info.selfUpdates ? " and download them" : ""}</span>
                </button>
                {info.selfUpdates ? (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={dev}
                    onClick={() => choose(() => setAutoUpdate(!auto))}
                  >
                    <strong>{auto ? "Disable Updates" : "Enable Updates"}</strong>
                    <span>
                      {auto
                        ? "Don't look for updates by yourself"
                        : isAndroid
                          ? "Look for updates and download them over Wi-Fi"
                          : "Look for updates and download them by yourself"}
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => choose(() => void openExternal(info.releasesUrl).catch(() => undefined))}
                >
                  <strong>View Updates</strong>
                  <span>Every version and its installers, on GitHub</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
        {state.notes && (state.phase === "available" || state.phase === "ready" || state.phase === "downloading") ? (
          <details className="account-updates-notes">
            <summary>What&rsquo;s new in Inkspire {state.version}</summary>
            <p>{state.notes}</p>
          </details>
        ) : null}
      </div>
    </section>
  )
}
