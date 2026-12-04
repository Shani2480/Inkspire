import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { chromeHasContent } from "@/document/chrome-html"
import { openDocxBytes } from "@/document/docx/io"

const FIXTURE = path.resolve(process.cwd(), "tests/docx-fixtures/authored/f07_header_footer.docx")

describe("a header of one empty paragraph", () => {
  it("is kept: it shows nothing but takes its line, as Word lays out a page under it", async () => {
    const opened = await openDocxBytes(new Uint8Array(readFileSync(FIXTURE)), "f07.docx")
    const chrome = opened.view.chrome
    // The even pages' header is one empty Header paragraph.
    expect(chrome.evenHeader).toMatch(/<p\b/)
    expect(chromeHasContent(chrome.evenHeader ?? "")).toBe(false)
    // A header with words is read as before.
    expect(chrome.header).toContain("HEADER-TEXT")
  })
})
