import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
/** An index as LibreOffice writes it: the \e switch's tab is a w:tab between the instruction's runs. */
const INDEX =
  '<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> INDEX \\e "</w:instrText>' +
  '</w:r><w:r><w:tab/></w:r><w:r><w:instrText xml:space="preserve">" \\c "1" </w:instrText></w:r>' +
  '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>Apple</w:t></w:r><w:r><w:tab/><w:t>3</w:t></w:r></w:p>' +
  '<w:p><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withIndex() {
  const pkg = await openPackage(new Uint8Array(readFileSync(path.join(AUTHORED, "f01_runs.docx"))), "f01.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${INDEX}`))
  return writePackage(pkg)
}

describe("An index from LibreOffice", () => {
  it("keeps the tab of its \\e switch: page numbers at the right, laid out row by row", async () => {
    const opened = await openDocxBytes(await withIndex(), "index.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    let instruction = ""
    editor.state.doc.descendants((node) => {
      if (node.type.name === "documentIndex") {
        instruction = String(node.attrs.instruction)
      }
    })
    expect(instruction).toBe('INDEX \\e "\t" \\c "1"')
    const dom = editor.view.dom.querySelector<HTMLElement>(".document-index")!
    expect(dom.classList.contains("is-inline")).toBe(false)
    // Split between pages as a table of contents is (pages.ts), not moved whole past the page's foot.
    expect(dom.hasAttribute("data-page-rows")).toBe(true)
  })
})
