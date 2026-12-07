import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor, type JSONContent } from "@tiptap/core"
import type { Node as ProseNode } from "@tiptap/pm/model"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { restoreObjects } from "@/document/object-pictures"
import { createExtensions } from "@/editor/extensions"
import { withTextBoxParagraphs } from "@/editor/objects"

const NUMBERED = path.resolve(process.cwd(), "tests/docx-fixtures/authored/f05_numbering.docx")

const GREY = '<w:rPr><w:color w:val="808080"/></w:rPr>'

/** A letter's instructions box: a spaced title over a numbered list, its numbers in the grey of their text. */
const BOX =
  '<w:p xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><w:r><w:drawing>' +
  '<wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="251659264" ' +
  'behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/>' +
  '<wp:positionH relativeFrom="column"><wp:posOffset>0</wp:posOffset></wp:positionH>' +
  '<wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>' +
  '<wp:extent cx="3810000" cy="1905000"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>' +
  '<wp:docPr id="7" name="Text Box 7"/><a:graphic><a:graphicData ' +
  'uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr txBox="1"/>' +
  '<wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="3810000" cy="1905000"/></a:xfrm><a:prstGeom prst="rect">' +
  "<a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:txbx><w:txbxContent>" +
  '<w:p><w:pPr><w:spacing w:before="400" w:after="120"/></w:pPr><w:r><w:t>Box title</w:t></w:r></w:p>' +
  `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>${GREY}</w:pPr>` +
  `<w:r>${GREY}<w:t>First step</w:t></w:r></w:p>` +
  `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>${GREY}</w:pPr>` +
  `<w:r>${GREY}<w:t>Second step</w:t></w:r></w:p>` +
  '</w:txbxContent></wps:txbx><wps:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" ' +
  'anchor="t"><a:noAutofit/></wps:bodyPr></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p>'

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withBox() {
  const pkg = await openPackage(new Uint8Array(readFileSync(NUMBERED)), "f05.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${BOX}`))
  return writePackage(pkg)
}

function editorFor(html: string) {
  const editor = new Editor({
    extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
    content: html,
  })
  editors.push(editor)
  return editor
}

function textBox(editor: Editor) {
  let found: { node: ProseNode; pos: number } | null = null
  editor.state.doc.descendants((node, pos) => {
    if (!found && node.type.name === "textBox") {
      found = { node, pos }
    }
    return !found
  })
  return found as { node: ProseNode; pos: number } | null
}

/** The document as saving gives it to the writer: the text box the picture carrying it (`documentWithObjectPictures`). */
function asSaved(editor: Editor): JSONContent {
  const content = [] as JSONContent[]
  editor.state.doc.forEach((node) => {
    if (node.type.name !== "textBox") {
      content.push(node.toJSON() as JSONContent)
      return
    }
    const width = Number(node.attrs.width)
    const height = Number(node.attrs.height) || 40
    const json = JSON.stringify({ ...node.toJSON(), shown: [width, height] })
    const object = btoa(String.fromCharCode(...new TextEncoder().encode(json)))
    const layout = Object.fromEntries(
      ["wrap", "x", "y", "dy", "anchoring", "relative", "page", "z", "docxKey", "rotate"].map((key) => [
        key,
        node.attrs[key],
      ]),
    )
    content.push({
      type: "image",
      attrs: { ...layout, src: "data:image/png;base64,AA==", width, height, objectNode: object },
    })
  })
  return { type: "doc", content }
}

async function boxXml(editor: Editor, opened: Awaited<ReturnType<typeof openDocxBytes>>) {
  const saved = await saveDocxBytes({
    json: asSaved(editor),
    chrome: opened.view.chrome,
    props: opened.view.props,
    word: opened.word,
    unchanged: false,
    fileName: "box.docx",
  })
  const xml = decodeXml(findPart(await openPackage(saved.bytes, "box.docx"), "/word/document.xml")!.data)
  return /<w:txbxContent>[\s\S]*?<\/w:txbxContent>/.exec(xml)?.[0] ?? ""
}

describe("a Word text box's paragraphs", () => {
  it("open as paragraphs and a list, each with its own spacing, the numbers in their text's colour", async () => {
    const opened = await openDocxBytes(await withBox(), "box.docx")
    const editor = editorFor(opened.view.html)
    restoreObjects(editor)
    const box = textBox(editor)!.node
    // Not resized to fit its text (a:noAutofit): it keeps its height, as Word draws it.
    expect(box.attrs).toMatchObject({ fixedHeight: true, height: 200 })
    expect(box.childCount).toBe(2)
    expect(box.child(0).type.name).toBe("paragraph")
    expect(box.child(0).attrs).toMatchObject({ spaceBefore: 20, spaceAfter: 6 })
    const list = box.child(1)
    expect(list.type.name).toBe("orderedList")
    expect(list.childCount).toBe(2)
    expect(list.child(0).attrs.wordMark).toBe("#808080||")
    expect(list.textContent).toBe("First stepSecond step")
    // Drawn with Word's numbers.
    const items = editor.view.dom.querySelectorAll<HTMLElement>(".text-box li[data-word-marker]")
    expect([...items].map((item) => item.dataset.wordText)).toEqual(["1.", "2."])
    expect(items[0]!.style.getPropertyValue("--word-mark-color")).toBe("#808080")
  })

  it("are saved as Word wrote them while unchanged, and with their spacing and numbering once edited", async () => {
    const opened = await openDocxBytes(await withBox(), "box.docx")
    const editor = editorFor(opened.view.html)
    restoreObjects(editor)
    expect(await boxXml(editor, opened)).toContain(
      '<w:p><w:pPr><w:spacing w:before="400" w:after="120"/></w:pPr><w:r><w:t>Box title</w:t></w:r></w:p>',
    )
    const { pos } = textBox(editor)!
    editor.view.dispatch(editor.state.tr.insertText("New ", pos + 2))
    const written = await boxXml(editor, opened)
    expect(written).toContain("New Box title")
    expect(written).toContain('w:before="400"')
    expect(written).toContain('w:after="120"')
    expect(written.match(/<w:numId w:val="1"\/>/g)).toHaveLength(2)
    expect(written).toContain("Second step")
  })

  it("reads a box of an earlier version, one run of text with line breaks, as a paragraph per line", () => {
    const json = withTextBoxParagraphs({
      type: "doc",
      content: [
        {
          type: "textBox",
          content: [{ type: "text", text: "one" }, { type: "hardBreak" }, { type: "text", text: "two" }],
        },
        { type: "textBox" },
      ],
    })
    expect(json.content).toEqual([
      {
        type: "textBox",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "one" }] },
          { type: "paragraph", content: [{ type: "text", text: "two" }] },
        ],
      },
      { type: "textBox", content: [{ type: "paragraph" }] },
    ])
  })
})
