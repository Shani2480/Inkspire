import { Editor } from "@tiptap/core"
import { afterEach, describe, expect, it } from "vitest"
import { chromeOnPage } from "@/document/chrome-html"
import { fieldInstructionOf } from "@/document/docx/inlines"
import { createExtensions } from "@/editor/extensions"
import { chromeStyleRefs, NO_STYLE_TEXT, pageStyleRefs, styleRefKey, styleRefOf } from "@/editor/style-ref"

const editors: Editor[] = []
afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy())
})

function doc(html: string) {
  const editor = new Editor({
    extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
    content: html,
  })
  editors.push(editor)
  return editor.state.doc
}

/** The position each paragraph whose text starts with `text` is at. */
function at(node: ReturnType<typeof doc>, text: string) {
  let found = -1
  node.descendants((child, pos) => {
    if (found < 0 && child.isTextblock && child.textContent.startsWith(text)) {
      found = pos
    }
    return !child.isTextblock
  })
  return found
}

describe("STYLEREF in a header", () => {
  it("reads its style and \\l from the field, a complex field's instruction runs joined", () => {
    const payload = [
      { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "begin" }] },
      { kind: "run", rPr: {}, content: [{ kind: "instrText", text: " STYLEREF  1 " }] },
      { kind: "run", rPr: {}, content: [{ kind: "instrText", text: "\\l \\* MERGEFORMAT " }] },
    ]
    expect(styleRefOf(fieldInstructionOf(payload))).toEqual({ style: "1", last: true })
    expect(styleRefOf(' STYLEREF "Heading 2" ')).toEqual({ style: "Heading 2", last: false })
    expect(styleRefOf(" PAGE ")).toBeNull()
  })

  it("shows each page's own heading: its first on the page, else the last above, else the first below", () => {
    const node = doc(
      '<p>Cover</p><p data-word-style="Heading1">One</p><p>a</p><p data-word-style="Heading1">Two</p>' +
        '<p>b</p><p data-word-style="Heading1">Three</p><p>c</p>',
    )
    // Page 1 the cover and One, page 2 "a" alone, page 3 Two to Three, page 4 "c".
    const breaks = [at(node, "a"), at(node, "Two"), at(node, "c")]
    const pages = pageStyleRefs(node, breaks, 4, ["1", "l:heading 1"])
    expect(pages.map((page) => page["1"])).toEqual(["One", "One", "Two", "Three"])
    // \l: the page's last one.
    expect(pages.map((page) => page["l:heading 1"])).toEqual(["One", "One", "Three", "Three"])
    expect(pageStyleRefs(node, breaks, 1, ["Heading 5"])[0]!["Heading 5"]).toBe(NO_STYLE_TEXT)
  })

  it("leaves out index entries, which Word hides", () => {
    const node = doc(
      '<p data-word-style="Heading3">Element &lt;<span data-word-field="" data-instr="XE &quot;draw:x&quot;" ' +
        'data-result="draw:x">draw:x</span>&gt;</p>',
    )
    expect(pageStyleRefs(node, [], 1, ["3"])[0]!["3"]).toBe("Element <>")
  })

  it("is drawn on each page with that page's text", () => {
    const key = styleRefKey({ style: "1", last: false })
    const html =
      `<p><span data-word-inline="" data-role="field" data-style-ref="${key}"><span class="field-value">12</span>` +
      `</span> <span data-page-field="page">1</span></p>`
    expect(chromeStyleRefs([html])).toEqual(["1"])
    // The header's editor keeps the mark, which the copy on each page is drawn from.
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: `<p><span data-word-inline="" data-role="field" data-payload="[]" data-text="12" data-style-ref="${key}">12</span></p>`,
    })
    editors.push(editor)
    expect(editor.getHTML()).toContain(`data-style-ref="${key}"`)
    expect(editor.view.dom.querySelector(`[data-style-ref="${key}"]`)).not.toBeNull()
    expect(chromeOnPage(html, "7", 9, { "1": "Basic <Parts>" })).toBe(
      `<p><span data-word-inline="" data-role="field" data-style-ref="${key}"><span class="field-value">` +
        'Basic &lt;Parts&gt;</span></span> <span data-page-field="page">7</span></p>',
    )
  })
})
