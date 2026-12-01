import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  CHECK_EVERY_MS,
  FIRST_CHECK_MS,
  type UpdateInfo,
  type UpdatePort,
  type UpdateState,
  checkDue,
  progressText,
  startUpdates,
  statusText,
  useUpdates,
} from "@/lib/updates"

const closing = vi.hoisted(() => ({ ok: true, otherWindows: false }))

vi.mock("@/document/commands", () => ({ confirmCloseDocument: vi.fn(async () => closing.ok) }))
vi.mock("@/document/windows", () => ({
  hasOtherWindows: vi.fn(async () => closing.otherWindows),
  isLaunchWindow: () => true,
}))

const { confirmCloseDocument } = await import("@/document/commands")
const { AccountUpdates, UpdateBar } = await import("./updates")

function fakePort(info: Partial<UpdateInfo> = {}, metered = false) {
  let listener: ((s: UpdateState) => void) | null = null
  const emit = (state: UpdateState) => listener?.(state)
  const port: UpdatePort = {
    info: async () => ({
      install: "appimage",
      selfUpdates: true,
      releasesUrl: "https://example.test/releases",
      ...info,
    }),
    state: async () => ({ phase: "idle" }),
    onState(callback) {
      listener = callback
      return () => (listener = null)
    },
    check: vi.fn(async (download: boolean) => {
      const state: UpdateState = { phase: download ? "ready" : "available", version: "9.9.9", notes: "- Faster" }
      emit(state)
      return state
    }),
    download: vi.fn(async () => undefined),
    install: vi.fn(async () => undefined),
    metered: async () => metered,
  }
  return { port, emit }
}

const flush = () => act(async () => await Promise.resolve())

describe("when Inkspire looks for updates", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    useUpdates.setState({ info: null, state: { phase: "idle" }, hiddenFor: null, auto: true })
  })
  afterEach(() => vi.useRealTimers())

  it("checks a while after start, downloads what it finds, then twice a day", async () => {
    const { port } = fakePort()
    const stop = startUpdates(port, { primary: true })
    await vi.advanceTimersByTimeAsync(FIRST_CHECK_MS)
    expect(port.check).toHaveBeenCalledWith(true)
    expect(useUpdates.getState().state).toMatchObject({ phase: "ready", version: "9.9.9" })
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS)
    expect(port.check).toHaveBeenCalledTimes(2)
    stop()
  })

  it("doesn't repeat a check an earlier start made recently", async () => {
    localStorage.setItem("aiword.updates.checked", String(Date.now() - 60_000))
    const { port } = fakePort()
    const stop = startUpdates(port, { primary: true })
    await vi.advanceTimersByTimeAsync(FIRST_CHECK_MS)
    expect(port.check).not.toHaveBeenCalled()
    stop()
  })

  it("leaves it to the other windows, a development build, and the person who turned updates off", async () => {
    for (const [info, primary, auto] of [
      [{}, false, true],
      [{ install: "dev", selfUpdates: false }, true, true],
      [{}, true, false],
    ] as const) {
      useUpdates.setState({ auto })
      const { port } = fakePort(info)
      const stop = startUpdates(port, { primary })
      await vi.advanceTimersByTimeAsync(FIRST_CHECK_MS)
      expect(port.check).not.toHaveBeenCalled()
      stop()
    }
  })

  it("only says a newer version is out where the system updates Inkspire, and waits for Wi-Fi on Android", async () => {
    const deb = fakePort({ install: "deb", selfUpdates: false })
    let stop = startUpdates(deb.port, { primary: true })
    await vi.advanceTimersByTimeAsync(FIRST_CHECK_MS)
    expect(deb.port.check).toHaveBeenCalledWith(false)
    stop()
    localStorage.clear()
    const phone = fakePort({ install: "android" }, true)
    stop = startUpdates(phone.port, { primary: true })
    await vi.advanceTimersByTimeAsync(FIRST_CHECK_MS)
    expect(phone.port.check).toHaveBeenCalledWith(false)
    stop()
  })

  it("is due after 12 hours, or when the clock went back", () => {
    expect(checkDue(CHECK_EVERY_MS, 0)).toBe(true)
    expect(checkDue(1000, 0)).toBe(false)
    expect(checkDue(0, 5000)).toBe(true)
  })
})

describe("what the Account page says", () => {
  const app: UpdateInfo = { install: "windows", selfUpdates: true, releasesUrl: "" }
  it("in words", () => {
    expect(statusText(app, { phase: "none" }, true)).toBe("You're up to date.")
    expect(statusText(app, { phase: "idle" }, true)).toMatch(/automatically/)
    expect(statusText(app, { phase: "idle" }, false)).toBe("Updates are turned off.")
    expect(
      statusText({ ...app, install: "deb", selfUpdates: false }, { phase: "available", version: "1.2.0" }, true),
    ).toBe("Inkspire 1.2.0 is out. Your system's package manager updates this copy of Inkspire.")
    expect(statusText({ ...app, install: "dev" }, { phase: "idle" }, true)).toMatch(/development build/)
    expect(progressText({ phase: "downloading", received: 12_400_000, size: 61_000_000 })).toBe("12.4 of 61.0 MB")
  })
})

describe("an update that's ready", () => {
  let stopState: () => void = () => undefined
  let port: UpdatePort
  beforeEach(async () => {
    closing.ok = true
    closing.otherWindows = false
    vi.mocked(confirmCloseDocument).mockClear()
    port = fakePort().port
    stopState = startUpdates(port, { primary: false })
    await flush()
    useUpdates.setState({
      info: { install: "appimage", selfUpdates: true, releasesUrl: "" },
      state: { phase: "ready", version: "9.9.9", notes: "- Faster" },
      hiddenFor: null,
      auto: true,
    })
  })
  afterEach(() => {
    stopState()
    cleanup()
  })

  it("shows in the message bar, asks about unsaved work, then restarts into it", async () => {
    render(<UpdateBar />)
    expect(screen.getByRole("status").textContent).toMatch(
      /Inkspire 9\.9\.9 has been downloaded\. It's installed when you close/,
    )
    fireEvent.click(screen.getByRole("button", { name: "Restart Now" }))
    await flush()
    expect(confirmCloseDocument).toHaveBeenCalled()
    expect(port.install).toHaveBeenCalled()
  })

  it("isn't installed when the person cancels, or while other windows are open", async () => {
    closing.ok = false
    const { unmount } = render(<UpdateBar />)
    fireEvent.click(screen.getByRole("button", { name: "Restart Now" }))
    await flush()
    expect(port.install).not.toHaveBeenCalled()
    unmount()
    closing.ok = true
    closing.otherWindows = true
    vi.mocked(confirmCloseDocument).mockClear()
    render(<UpdateBar />)
    fireEvent.click(screen.getByRole("button", { name: "Restart Now" }))
    await flush()
    expect(screen.getByRole("status").textContent).toMatch(/Close your other Inkspire windows first/)
    expect(confirmCloseDocument).not.toHaveBeenCalled()
    expect(port.install).not.toHaveBeenCalled()
  })

  it("hides from the bar until the next start when closed", () => {
    render(<UpdateBar />)
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("status")).toBeNull()
  })

  it("File › Account offers Restart Now, the new version's notes and Update Options", () => {
    render(<AccountUpdates />)
    expect(screen.getByRole("status").textContent).toBe("Inkspire 9.9.9 is ready to install.")
    expect(screen.getByRole("button", { name: "Restart Now" })).toBeTruthy()
    expect(screen.getByText("What’s new in Inkspire 9.9.9")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Update Options/ }))
    const items = screen.getAllByRole("menuitem").map((item) => item.querySelector("strong")?.textContent)
    expect(items).toEqual(["Update Now", "Disable Updates", "View Updates"])
    fireEvent.click(screen.getByRole("menuitem", { name: /Disable Updates/ }))
    expect(useUpdates.getState().auto).toBe(false)
    expect(localStorage.getItem("aiword.updates.auto")).toBe("off")
  })
})
