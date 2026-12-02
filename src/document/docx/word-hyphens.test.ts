import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
/** A run with a tab and Word's non-breaking and optional hyphens, as a LibreOffice manual's attribute lists have. */
const HYPHENS =
  "<w:p><w:r><w:t>label</w:t></w:r><w:r><w:tab/><w:t>the x</w:t><w:noBreakHyphen/><w:t>axis, re</w:t>" +
  "<w:softHyphen/><w:t>made</w:t></w:r></w:p>"

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withHyphens() {
  const pkg = await openPackage(new Uint8Array(readFileSync(path.join(AUTHORED, "f01_runs.docx"))), "f01.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${HYPHENS}`))
  return writePackage(pkg)
}

describe("Word's hyphen characters", () => {
  it("open as text, so the run keeps its tab and can be edited", async () => {
    const opened = await openDocxBytes(await withHyphens(), "hyphens.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    expect(editor.state.doc.firstChild!.textContent).toContain("the x‑axis, re­made")
    // Not kept as an uneditable piece of markup (it ignored its tab and could not be measured line by line).
    expect(opened.view.html).not.toContain("data-word-inline")
  })

  it("save as Word's elements", async () => {
    const opened = await openDocxBytes(await withHyphens(), "hyphens.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "hyphens.docx",
    })
    const pkg = await openPackage(saved.bytes, "hyphens.docx")
    const xml = decodeXml(findPart(pkg, pkg.mainPartName)!.data)
    expect(xml).toMatch(/<w:t>the x<\/w:t><w:noBreakHyphen\/><w:t>axis, re<\/w:t><w:softHyphen\/><w:t>made<\/w:t>/)
    expect(xml).not.toMatch(/[‑­]/)
  })
})
