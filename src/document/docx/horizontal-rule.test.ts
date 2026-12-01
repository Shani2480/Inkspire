import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
/** Word's Horizontal Line (Borders > Horizontal Line), as a CV template has it under its name. */
const RULE =
  '<w:p><w:r><w:pict><v:rect id="_x0000_i1025" style="width:468pt;height:1.5pt" o:hralign="center" o:hrstd="t" ' +
  'o:hrnoshade="t" o:hr="t" fillcolor="black [3213]" stroked="f"/></w:pict></w:r></w:p>'

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withRule() {
  const pkg = await openPackage(new Uint8Array(readFileSync(path.join(AUTHORED, "f01_runs.docx"))), "f01.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${RULE}`))
  return writePackage(pkg)
}

describe("a VML horizontal line from Word", () => {
  it("opens drawn at its width, height and colour", async () => {
    const opened = await openDocxBytes(await withRule(), "rule.docx")
    const attribute = /data-rule="([^"]+)"/.exec(opened.view.html)?.[1]
    expect(attribute).toBeTruthy()
    const rule = JSON.parse(attribute!.replace(/&quot;/g, '"'))
    expect(rule).toEqual({ heightPt: 1.5, shaded: false, widthPt: 468, color: "black" })
  })

  it("is saved as Word wrote it", async () => {
    const opened = await openDocxBytes(await withRule(), "rule.docx")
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
      fileName: "rule.docx",
    })
    const pkg = await openPackage(saved.bytes, "rule.docx")
    const xml = decodeXml(findPart(pkg, pkg.mainPartName)!.data)
    expect(xml).toContain('o:hr="t"')
    expect(xml).toContain("width:468pt;height:1.5pt")
  })
})
