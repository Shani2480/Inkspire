import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { decodeXml } from "@/document/docx/xml"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
/** A chapter heading numbered as a list, as a LibreOffice tutorial's "1 Introduction" is. */
const HEADING =
  '<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>' +
  "<w:r><w:t>Chapter one</w:t></w:r></w:p>"

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

async function withHeading() {
  const pkg = await openPackage(new Uint8Array(readFileSync(path.join(AUTHORED, "f05_numbering.docx"))), "f05.docx")
  const part = findPart(pkg, pkg.mainPartName)!
  part.data = new TextEncoder().encode(decodeXml(part.data).replace("<w:body>", `<w:body>${HEADING}`))
  return writePackage(pkg)
}

function editorOf(html: string) {
  const editor = new Editor({
    extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
    content: html,
  })
  editors.push(editor)
  return editor
}

describe("a numbered Word heading", () => {
  it("opens as the text of its numbered item, not pushed out of the list", async () => {
    const opened = await openDocxBytes(await withHeading(), "heading.docx")
    const json = editorOf(opened.view.html).getJSON()
    const list = json.content?.[0]
    expect(list?.type).toBe("orderedList")
    const item = list?.content?.[0]?.content?.[0]
    expect(item?.type).toBe("paragraph")
    expect(item?.attrs?.wordStyle).toBe("Heading1")
    expect(item?.content?.[0]?.text).toBe("Chapter one")
  })

  it("is saved in its Heading 1 style with its numbering", async () => {
    const opened = await openDocxBytes(await withHeading(), "heading.docx")
    const editor = editorOf(opened.view.html)
    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "heading.docx",
    })
    const pkg = await openPackage(saved.bytes, "heading.docx")
    const xml = decodeXml(findPart(pkg, pkg.mainPartName)!.data)
    const paragraph = /<w:p\b(?:(?!<\/w:p>).)*Chapter one/s.exec(xml)?.[0] ?? ""
    expect(paragraph).toContain('<w:pStyle w:val="Heading1"/>')
    expect(paragraph).toMatch(/<w:numId w:val="\d+"\/>/)
    expect(paragraph).not.toContain('<w:numId w:val="0"/>')
    expect(paragraph).not.toContain("<w:outlineLvl")
  })

  it("counts on at every level across headings with text between them", async () => {
    // Chapter numbering as a manual has it: 1, 2, 2.1, 2.1.1 … each heading a list of its own between body text.
    const level = (ilvl: number, text: string) =>
      `<w:lvl w:ilvl="${ilvl}"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="${text}"/></w:lvl>`
    const numbering =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ' +
      'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0">' +
      `${level(0, "%1")}${level(1, "%1.%2")}${level(2, "%1.%2.%3")}</w:abstractNum>` +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'
    const heading = (ilvl: number, text: string) =>
      `<w:p><w:pPr><w:pStyle w:val="Heading${ilvl + 1}"/><w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="1"/>` +
      `</w:numPr></w:pPr><w:r><w:t>${text}</w:t></w:r></w:p><w:p><w:r><w:t>Body.</w:t></w:r></w:p>`
    const body = [
      heading(0, "One"),
      heading(0, "Two"),
      heading(1, "Two one"),
      heading(2, "First"),
      heading(2, "Second"),
      heading(2, "Third"),
    ].join("")
    const pkg = await openPackage(new Uint8Array(readFileSync(path.join(AUTHORED, "f05_numbering.docx"))), "f05.docx")
    const main = findPart(pkg, pkg.mainPartName)!
    main.data = new TextEncoder().encode(decodeXml(main.data).replace("<w:body>", `<w:body>${body}`))
    findPart(pkg, "/word/numbering.xml")!.data = new TextEncoder().encode(numbering)
    const opened = await openDocxBytes(await writePackage(pkg), "chapters.docx")
    const editor = editorOf(opened.view.html)
    const markers = [...editor.view.dom.querySelectorAll<HTMLElement>("li[data-word-text]")].map(
      (item) => `${item.dataset.wordText} ${item.textContent}`,
    )
    expect(markers.slice(0, 6)).toEqual(["1 One", "2 Two", "2.1 Two one", "2.1.1 First", "2.1.2 Second", "2.1.3 Third"])
  })
})
