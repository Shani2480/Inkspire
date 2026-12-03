import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
const PICTURE = path.join(AUTHORED, "f13_inline_image.docx")

/** LibreOffice's captioned figure: a frame (a wps text box) holding the picture in line and its caption. */
function frame(relId: string) {
  const picture =
    '<w:drawing><wp:inline><wp:extent cx="1905000" cy="952500"/><wp:docPr id="31" name="Image1"/><a:graphic>' +
    '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr>' +
    '<pic:cNvPr id="31" name="Image1"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill>' +
    `<a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm>` +
    '<a:off x="0" y="0"/><a:ext cx="1905000" cy="952500"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic>' +
    "</a:graphicData></a:graphic></wp:inline></w:drawing>"
  return (
    `<w:p ${NAMESPACES.trim()}><w:r><w:t>Text the figure stands beside.</w:t></w:r>` +
    '<w:r><mc:AlternateContent><mc:Choice Requires="wps">' +
    '<w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="0" simplePos="0" relativeHeight="2" ' +
    'behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/>' +
    '<wp:positionH relativeFrom="column"><wp:align>right</wp:align></wp:positionH>' +
    '<wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>' +
    '<wp:extent cx="1905000" cy="1238250"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' +
    '<wp:wrapSquare wrapText="left"/><wp:docPr id="30" name="Frame1"/><a:graphic><a:graphicData ' +
    'uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr txBox="1"/>' +
    '<wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1905000" cy="1238250"/></a:xfrm><a:prstGeom prst="rect"/>' +
    '</wps:spPr><wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>' +
    `<w:r>${picture}</w:r><w:r><w:t>Figure 1: A caption</w:t></w:r></w:p></w:txbxContent></wps:txbx>` +
    '<wps:bodyPr lIns="0" tIns="0" rIns="0" bIns="0"/></wps:wsp></a:graphicData></a:graphic></wp:anchor>' +
    "</w:drawing></mc:Choice><mc:Fallback/></mc:AlternateContent></w:r></w:p>"
  )
}

/** A frame in line with the text holding two pictures side by side over their caption (a manual's Figure 8). */
function inlineFrame(relId: string) {
  const picture = (id: number) =>
    `<w:drawing><wp:inline><wp:extent cx="952500" cy="952500"/><wp:docPr id="${id}" name="Image${id}"/><a:graphic>` +
    '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr>' +
    `<pic:cNvPr id="${id}" name="Image${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill>` +
    `<a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm>` +
    '<a:off x="0" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic>' +
    "</a:graphicData></a:graphic></wp:inline></w:drawing>"
  return (
    `<w:p ${NAMESPACES.trim()}><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
    '<wp:extent cx="2857500" cy="1238250"/><wp:docPr id="40" name="Frame2"/><a:graphic><a:graphicData ' +
    'uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr txBox="1"/>' +
    '<wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2857500" cy="1238250"/></a:xfrm><a:prstGeom prst="rect"/>' +
    `</wps:spPr><wps:txbx><w:txbxContent><w:p><w:r>${picture(41)}</w:r><w:r><w:tab/></w:r><w:r>${picture(42)}` +
    "</w:r></w:p><w:p><w:r><w:t>Figure 2: Two shapes</w:t></w:r></w:p></w:txbxContent></wps:txbx>" +
    '<wps:bodyPr lIns="0" tIns="0" rIns="0" bIns="0"/></wps:wsp></a:graphicData></a:graphic></wp:inline>' +
    "</w:drawing></w:r></w:p>"
  )
}

const NAMESPACES =
  'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" ' +
  'xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

/** A section break whose section has 2 cm side margins, narrower than the body's last section's 1 inch. */
const NARROW_SECTION =
  '<w:p><w:pPr><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1134" w:bottom="1440" ' +
  'w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:pPr></w:p>'

async function withFrame(section = "") {
  const pkg = await openPackage(new Uint8Array(readFileSync(PICTURE)), "f13.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  const xml = decodeXml(part.data)
  const relId = /r:embed="([^"]+)"/.exec(xml)![1]!
  part.data = new TextEncoder().encode(xml.replace("<w:body>", `<w:body>${frame(relId)}${section}`))
  return writePackage(pkg)
}

describe("a captioned figure from LibreOffice (a frame of a picture and its caption)", () => {
  it("opens as the picture with its caption under it, the frame's height shared between them", async () => {
    const opened = await openDocxBytes(await withFrame(), "figure.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    let image: { attrs: Record<string, unknown> } | null = null
    editor.state.doc.descendants((node) => {
      if (node.type.name === "image" && node.attrs.caption) {
        image = node
      }
    })
    expect(image).not.toBeNull()
    const attrs = image!.attrs
    expect(String(attrs.caption)).toContain("Figure 1: A caption")
    // The picture is 100 px of the frame's 130.
    expect(attrs.captionAt).toBe(100)
    expect(attrs.height).toBe(130)
    const caption = editor.view.dom.querySelector(".image-caption")
    expect(caption?.textContent).toBe("Figure 1: A caption")
  })

  it("is saved as the frame it was, caption and all", async () => {
    const opened = await openDocxBytes(await withFrame(), "figure.docx")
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
      fileName: "figure.docx",
    })
    const pkg = await openPackage(saved.bytes, "figure.docx")
    const xml = decodeXml(findPart(pkg, pkg.mainPartName)!.data)
    expect(xml).toContain("<w:txbxContent>")
    expect(xml).toContain("Figure 1: A caption")
  })
})

describe("a frame in line with the text holding two pictures and a caption", () => {
  it("is drawn whole: both pictures and the caption in the frame, no stretched picture of its own", async () => {
    const pkg = await openPackage(new Uint8Array(readFileSync(PICTURE)), "f13.docx")
    const part = findPart(pkg, pkg.mainPartName)!
    const xml = decodeXml(part.data)
    const relId = /r:embed="([^"]+)"/.exec(xml)![1]!
    part.data = new TextEncoder().encode(xml.replace("<w:body>", `<w:body>${inlineFrame(relId)}`))
    const opened = await openDocxBytes(await writePackage(pkg), "frame.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    let attrs: Record<string, unknown> | null = null
    editor.state.doc.descendants((node) => {
      if (node.type.name === "image" && node.attrs.caption) {
        attrs = node.attrs
      }
    })
    expect(attrs).not.toBeNull()
    expect(attrs!.captionAt).toBe(0)
    const frame = editor.view.dom.querySelector<HTMLElement>(".image-caption.is-whole-frame")!
    expect(frame.querySelectorAll("img")).toHaveLength(2)
    expect(frame.textContent).toContain("Figure 2: Two shapes")
    const own = frame.parentElement!.querySelector<HTMLElement>(":scope > img")!
    expect(own.style.visibility).toBe("hidden")
    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "frame.docx",
    })
    const out = decodeXml(findPart(await openPackage(saved.bytes, "frame.docx"), pkg.mainPartName)!.data)
    expect(out.match(/name="Image4[12]"/g)?.length).toBeGreaterThanOrEqual(2)
    expect(out).toContain("Figure 2: Two shapes")
  })
})

describe("a figure aligned in a section that is not the last", () => {
  it("is placed on its own section's page and saved as aligned", async () => {
    const opened = await openDocxBytes(await withFrame(NARROW_SECTION), "figure.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    let x: unknown = null
    editor.state.doc.descendants((node) => {
      if (node.type.name === "image" && node.attrs.caption) {
        x = node.attrs.x
      }
    })
    // At the right of its section's 642.5px column, not of the last section's 601.7px one (a manual's figures).
    expect(Math.abs(Number(x) - 442.5)).toBeLessThanOrEqual(1)
    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "figure.docx",
    })
    const pkg = await openPackage(saved.bytes, "figure.docx")
    const xml = decodeXml(findPart(pkg, pkg.mainPartName)!.data)
    expect(xml).toContain('<wp:positionH relativeFrom="column"><wp:align>right</wp:align></wp:positionH>')
  })
})
