import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const RUNS = path.resolve(process.cwd(), "tests/docx-fixtures/authored/f01_runs.docx")

/** A grey rectangle in line with the text over its figure title, as a thesis template draws its placeholders. */
const PARAGRAPH =
  '<w:p xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><w:r><w:drawing>' +
  '<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="5157216" cy="1005840"/>' +
  '<wp:docPr id="2" name="Rectangle 2"/><a:graphic><a:graphicData ' +
  'uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr/><wps:spPr>' +
  '<a:xfrm><a:off x="0" y="0"/><a:ext cx="5157216" cy="1005840"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/>' +
  '</a:prstGeom><a:solidFill><a:srgbClr val="A5A5A5"/></a:solidFill><a:ln w="12700"><a:solidFill>' +
  '<a:srgbClr val="535353"/></a:solidFill></a:ln></wps:spPr><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic>' +
  "</wp:inline></w:drawing></w:r><w:r><w:t>Figure 1. Figure Title.</w:t></w:r></w:p>"

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withShape() {
  const pkg = await openPackage(new Uint8Array(readFileSync(RUNS)), "f01.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${PARAGRAPH}`))
  return writePackage(pkg)
}

describe("a shape in line with a paragraph's text", () => {
  it("is drawn in its line with its own fill and outline, and saved as Word's shape", async () => {
    const opened = await openDocxBytes(await withShape(), "shape.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    const first = editor.state.doc.firstChild!
    expect(first.textContent).toBe("Figure 1. Figure Title.")
    const picture = first.firstChild!
    expect(picture.type.name).toBe("linePicture")
    expect([picture.attrs.width, picture.attrs.height]).toEqual([541, 106])
    const src = String(picture.attrs.src)
    const svg = src.startsWith("data:image/svg+xml;base64,")
      ? atob(src.slice(src.indexOf(",") + 1))
      : decodeURIComponent(src.slice(src.indexOf(",") + 1))
    expect(svg.toLowerCase()).toContain('fill="#a5a5a5"')
    expect(svg.toLowerCase()).toContain('stroke="#535353"')

    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "shape.docx",
    })
    const xml = decodeXml(findPart(await openPackage(saved.bytes, "shape.docx"), "/word/document.xml")!.data)
    const paragraph = xml.slice(xml.indexOf("<w:body>"), xml.indexOf("Figure 1. Figure Title."))
    expect(paragraph).toContain("<wps:wsp>")
    expect(paragraph).toContain("<wp:inline")
    expect(paragraph).toContain('<a:srgbClr val="A5A5A5"/>')
  })
})
