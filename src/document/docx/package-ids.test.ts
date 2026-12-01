import { readFileSync } from "node:fs"
import path from "node:path"
import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { findPart, openPackage, writePackage } from "@/document/docx/opc"
import { readDocument } from "@/document/docx/wml-read"
import { writeDocument } from "@/document/docx/wml-write"
import { decodeXml } from "@/document/docx/xml"
import { readZip } from "@/document/docx/zip"
import { createExtensions } from "@/editor/extensions"

const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
const PICTURE = path.join(AUTHORED, "f13_inline_image.docx")

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

describe("ids and files in a saved package", () => {
  it("writes a picture file once when two relationships point at it", async () => {
    // LibreOffice points two ids at a picture it uses twice; each id is kept, the file written once.
    const doc = readDocument(await openPackage(new Uint8Array(readFileSync(PICTURE)), "f13.docx"))
    const picture = doc.media![0]!
    doc.media!.push({ ...picture, relId: "rId900" })
    const bytes = await writePackage(writeDocument(doc))
    const names = (await readZip(bytes)).map((entry) => entry.normalizedName)
    expect(names.filter((name) => name === picture.name.slice(1))).toHaveLength(1)
    const rels = (await openPackage(bytes, "f13.docx")).relationships.find(
      (group) => group.source === "/word/document.xml",
    )!
    expect(rels.items.filter((item) => item.partName === picture.name).map((item) => item.id)).toEqual(
      expect.arrayContaining([picture.relId, "rId900"]),
    )
  })

  it("gives a picture the save makes an id and a drawing number the file does not use yet", async () => {
    // A file whose ids run past the ones the save counts from (a tutorial had 448 relationships and 462 drawings).
    const pkg = await openPackage(new Uint8Array(readFileSync(PICTURE)), "f13.docx")
    const main = findPart(pkg, pkg.mainPartName)!
    const rels = pkg.relationships.find((group) => group.source === pkg.mainPartName)!
    const relId = rels.items.find((item) => item.partName?.includes("/media/"))!.id
    for (const item of rels.items) {
      if (item.id === relId) {
        item.id = "rId21"
      }
    }
    main.data = new TextEncoder().encode(
      decodeXml(main.data)
        .replaceAll(`r:embed="${relId}"`, 'r:embed="rId21"')
        .replace(/<wp:docPr id="\d+"/, '<wp:docPr id="2"'),
    )
    const opened = await openDocxBytes(await writePackage(pkg), "ids.docx")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: opened.view.html,
    })
    editors.push(editor)
    // A second copy of the picture, made in the editor: a new part for the save.
    const image = editor.getJSON().content!.flatMap((node) => (node.type === "image" ? [node] : []))[0]
    expect(image).toBeTruthy()
    editor.commands.insertContentAt(editor.state.doc.content.size, {
      ...image,
      attrs: { ...image!.attrs, docxKey: null },
    })
    const saved = await saveDocxBytes({
      json: editor.getJSON(),
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: false,
      fileName: "ids.docx",
    })
    const again = await openPackage(saved.bytes, "ids.docx")
    const xml = decodeXml(findPart(again, again.mainPartName)!.data)
    const drawingIds = [...xml.matchAll(/<wp:docPr id="(\d+)"/g)].map((match) => match[1])
    expect(drawingIds.length).toBeGreaterThanOrEqual(2)
    expect(new Set(drawingIds).size).toBe(drawingIds.length)
  })
})
