import { readFileSync } from "node:fs"
import { Editor } from "@tiptap/core"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { formatPicture, dateFieldResult } from "@/document/field-date"
import { openDocxBytes, saveDocxBytes } from "@/document/docx/io"
import { blockFromProperties, propertiesFromBlock } from "@/document/docx/block-format"
import { openPackage } from "@/document/docx/opc"
import { documentStyleSheet, singleLine, wordAscent } from "@/document/docx/word-styles"
import { wordLines } from "@/document/docx/project"
import { decodeXml } from "@/document/docx/xml"
import { borderSidesStyle } from "@/document/paragraph-sides"
import { NOTE_MARK } from "@/document/note-numbering"
import { readWordXml } from "@/document/docx/wml-read"
import { createExtensions } from "@/editor/extensions"

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'

/** What the fixtures look like in Word itself (rendered in Word, 2026-11-14), and Inkspire drawing them so. */
const AUTHORED = path.resolve(process.cwd(), "tests/docx-fixtures/authored")
const CASES = path.resolve(process.cwd(), "tests/docx-fixtures/cases")

const open = (file: string) => openDocxBytes(new Uint8Array(readFileSync(file)), path.basename(file))

describe("list items with their own indent", () => {
  it("moves an item whose own left indent differs from its level's", async () => {
    const { view } = await open(path.join(AUTHORED, "f05_numbering.docx"))
    // Level 0 indents 720; the second and third items say 1080: 18 pt further in.
    expect(view.html.match(/<li[^>]*>/g)).toEqual(["<li>", '<li data-word-shift="18">', '<li data-word-shift="18">'])
  })

  it("draws the marker at the text's start when the item's first-line indent is 0", async () => {
    const { view } = await open(path.join(AUTHORED, "combined.docx"))
    const cell = /<td[^>]*>(.*?)<\/td>/.exec(view.html)![1]!
    // c11 keeps its level's hanging indent; c12 sets w:firstLine="0".
    expect(cell.match(/<li[^>]*>/g)).toEqual(["<li>", '<li data-word-own-hang="0">'])
  })
})

describe("footnotes and endnotes", () => {
  it("carries each note's text, with a mark for its number (the editor labels it), and each kind's separator", async () => {
    const { view } = await open(path.join(AUTHORED, "f08_footnote_endnote.docx"))
    expect(view.notes?.footnote["1"]).toContain('data-word-style="FootnoteText"')
    expect(view.notes?.footnote["1"]).toContain(`data-word-rstyle="FootnoteReference">${NOTE_MARK}<`)
    expect(view.notes?.endnote["1"]).toContain(`data-word-rstyle="EndnoteReference">${NOTE_MARK}<`)
    expect(view.notes?.separator.footnote).toContain("word-note-separator")
  })

  it("carries each kind's continuation separator, a rule across the text for the pages notes go on to", async () => {
    const { view } = await open(path.join(AUTHORED, "f08_footnote_endnote.docx"))
    expect(view.notes?.continuation?.endnote).toContain("word-note-separator-wide")
    expect(view.notes?.continuation?.footnote).toContain("word-note-separator-wide")
  })

  it("gives the separator's paragraph one of Word's lines, as the editor draws a paragraph's spacing", async () => {
    // Word's separator paragraph says line 240 (single): one line of the font, not one font size.
    const { view } = await open(path.join(AUTHORED, "f08_footnote_endnote.docx"))
    expect(view.notes?.separator.endnote).toMatch(
      /<p data-word-lead="" style="[^"]*line-height: calc\(var\(--word-single-line, 1\) \* 1\)/,
    )
    expect(wordLines('<p style="line-height: 1.5; margin-bottom: 0pt">x</p><p style="line-height: 18pt">y</p>')).toBe(
      '<p data-word-lead="" style="line-height: calc(var(--word-single-line, 1) * 1.5); margin-bottom: 0pt">x</p><p style="line-height: 18pt">y</p>',
    )
  })

  it("draws a superscript character style raised and smaller", async () => {
    const { word } = await open(path.join(AUTHORED, "f08_footnote_endnote.docx"))
    expect(documentStyleSheet(word)).toMatch(/\[data-word-rstyle="FootnoteReference"\] \{[^}]*vertical-align: super/)
  })
})

describe("a paragraph box whose sides differ", () => {
  it("keeps each side's own line: a red single top over a blue double bottom", async () => {
    const { view, word } = await open(path.join(AUTHORED, "f23_paragraph_box.docx"))
    expect(view.html).toContain('data-border-sides="top:single,12,C00000;bottom:double,18,0070C0"')
    expect(borderSidesStyle("top:single,12,C00000;bottom:double,18,0070C0")).toEqual([
      "--para-top: 2px solid #c00000",
      "--para-line-top: 2px",
      // Word draws each line of a double at the border's width, with a gap between.
      "--para-bottom: 9px double #0070c0",
      "--para-line-bottom: 9px",
    ])
    const paragraph = word.blocks.find((block) => block.kind === "paragraph" && block.pPr.borders?.bottom)
    const pPr = paragraph?.kind === "paragraph" ? paragraph.pPr : {}
    // An edit elsewhere in the paragraph (its alignment) keeps both sides as Word wrote them.
    const edited = { ...blockFromProperties(pPr), textAlign: "center" }
    expect(propertiesFromBlock(edited, pPr).borders).toEqual(pPr.borders)
  })
})

describe("styles drawn as Word draws them", () => {
  it("draws a style's own font over the theme font it inherits", async () => {
    const { word } = await open(path.join(AUTHORED, "f19_styles_custom.docx"))
    expect(documentStyleSheet(word)).toMatch(/p\[data-word-style="ProbeParaStyle"\] \{ font-family: 'Courier New'/)
  })

  it("draws line numbers in the Line Number style", async () => {
    const { word } = await open(path.join(AUTHORED, "f23_paragraph_box.docx"))
    expect(documentStyleSheet(word)).toMatch(/\.page-editor \.line-number \{ font-family: [^;]+; font-size: \d+pt/)
  })

  it("uses Word's own defaults where the file has none", async () => {
    // No styles part: the theme's body font (Aptos) at 12 pt, 8 pt after, line 278/240, as Word saves such a file.
    const none = documentStyleSheet((await open(path.join(CASES, "r06_missing_styles_part.docx"))).word)
    expect(none).toMatch(/^:root \.page-editor \{ font-family: 'Aptos'[^;]*; font-size: 12pt/)
    expect(none).toMatch(/:root \.page-editor p, :root \.page-editor li > p \{ margin-top: 0pt; margin-bottom: 8pt/)
    // A styles part without w:pPrDefault keeps its own run defaults and takes Word's paragraph spacing.
    const noParagraph = await open(path.join(CASES, "w03_space_handling.docx"))
    expect(noParagraph.word.styles.docDefaults.pPr).toEqual({})
    expect(documentStyleSheet(noParagraph.word)).toMatch(/li > p \{ margin-top: 0pt; margin-bottom: 8pt/)
  })
})

describe("content controls", () => {
  it("shows a control's content with its runs' styles (Placeholder Text)", async () => {
    const { view } = await open(path.join(AUTHORED, "f16_content_control.docx"))
    const shown = [...view.html.matchAll(/data-shown="([^"]*)"/g)].map((match) => match[1]!.replace(/&quot;/g, '"'))
    expect(shown[1]).toContain('data-word-rstyle="PlaceholderText"')
  })
})

describe("DATE and TIME fields", () => {
  const now = new Date(2026, 10, 14, 15, 7, 9)

  it("show the moment the document opens, as Word updates them", () => {
    expect(dateFieldResult(' DATE \\@ "d MMMM yyyy" ', now, "en-US")).toBe("14 November 2026")
    expect(dateFieldResult(' TIME \\@ "HH:mm" ', now, "en-US")).toBe("15:07")
    expect(dateFieldResult(" DATE  \\* MERGEFORMAT ", now, "en-US")).toBe("11/14/2026")
    expect(dateFieldResult(" CREATEDATE ", now)).toBeNull()
    expect(formatPicture(now, "dddd, MMM d 'at' h:mm am/pm", "en-US")).toBe("Saturday, Nov 14 at 3:07 pm")
  })

  it("opens a DATE field with today's date", async () => {
    const { view } = await open(path.join(AUTHORED, "f12_fields_toc.docx"))
    expect(view.html).toContain(`data-text="${new Date().toLocaleDateString()}"`)
  })
})

describe("values Word does not allow", () => {
  it("are left out on save, so Word opens the file", async () => {
    const opened = await open(path.join(CASES, "x12_bad_attr_value.docx"))
    const saved = await saveDocxBytes({
      json: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "MARKER-A" }] }] },
      chrome: opened.view.chrome,
      props: opened.view.props,
      word: opened.word,
      unchanged: true,
      fileName: "x12.docx",
    })
    const pkg = await openPackage(saved.bytes, "x12.docx")
    const xml = decodeXml(pkg.parts.find((part) => part.name === "/word/document.xml")!.data)
    expect(xml).toContain("MARKER-A")
    expect(xml).not.toContain('w:val="abc"')
    expect(xml).not.toContain('w:val="sideways"')
  })
})

describe("a picture alone in a list item", () => {
  it("opens with a blank line in the picture paragraph's style, which carries the bullet", async () => {
    const { view } = await open(path.join(AUTHORED, "combined.docx"))
    expect(view.html).toMatch(/<li[^>]*><p data-word-style="ListParagraph"><\/p><span [^>]*><img /)
  })
})

describe("a list line with Symbol's bullet", () => {
  it("is taller by how far the bullet's font rises above the text's (measured in Word, 2026-11-17)", () => {
    // Word: Aptos 12 pt at 278/240 lines, 16.96 pt apart without a bullet and 17.76 with Symbol's.
    expect(singleLine("Aptos") * 12 * (278 / 240)).toBeCloseTo(16.96, 1)
    const lift = (wordAscent("Symbol")! - wordAscent("Aptos")!) * 12
    expect(singleLine("Aptos") * 12 * (278 / 240) + lift).toBeCloseTo(17.76, 1)
    // Wingdings' and Courier New's bullets rise less than the text: no change, as in Word.
    expect(wordAscent("Courier New")!).toBeLessThan(wordAscent("Aptos")!)
  })

  it("index.css lifts the first line by the marker's rise", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8")
    expect(css).toContain("--word-marker-lift: max(")
    expect(css).toContain("var(--word-marker-ascent,")
  })
})

describe("contextual spacing in a table", () => {
  it("compares a cell's paragraphs with the cells beside them, and keeps the space at a row's ends", async () => {
    // Measured in Word (2026-11-17): combined's last row is 26 pt (a line and List Paragraph's 8 pt after), as the
    // last cell's paragraph is followed by the row's end mark; within a row the cells' paragraphs are compared.
    const { word } = await open(path.join(AUTHORED, "combined.docx"))
    const css = documentStyleSheet(word!)
    const list = 'p[data-word-style="ListParagraph"]'
    expect(css).toContain(`:is(td, th):has(+ :is(td, th) > ${list}:first-child) > ${list}:last-child`)
    expect(css).toContain(`:is(td, th):has(> ${list}:last-child) + :is(td, th) > ${list}:first-child`)
    // No longer dropped at every cell's foot.
    expect(css).not.toMatch(/ :is\(td, th\) > p\[data-word-style="ListParagraph"\]:last-child[,{ ]/)
  })
})

describe("exact and at-least line spacing", () => {
  it("keeps an exact line whatever its runs' size, and an at-least line at least the text's own (Word, 2026-11-17)", async () => {
    const { ruleLineHeight } = await import("@/document/line-lead")
    // Exact 18 pt: 18 pt apart even with a 20 pt word, runs do not stretch the line.
    const offGrid = (rules: string[]) => rules.filter((rule) => !rule.startsWith("--word-grid"))
    expect(offGrid(ruleLineHeight("exact", 18))).toEqual([
      "line-height: 18pt",
      "--word-run-line: 0",
      // A paragraph mixing sizes keeps the exact line as its strut, its runs not shifted.
      "--word-lines: 1",
      "--word-mixed-strut: 18pt",
    ])
    // At least 12 pt under Aptos 12 pt: Word's lines are 14.64 pt (the font's single line), not 12.
    expect(ruleLineHeight("atLeast", 12)[0]).toBe("line-height: max(12pt, calc(var(--word-single-line, 1.17) * 1em))")
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8")
    expect(css).toContain("line-height: var(--word-run-line);")
  })

  it("places runs of different sizes under a multiple as Word does (Word, 2026-11-19)", async () => {
    const { multipleLineVars } = await import("@/document/line-lead")
    const { leadOf } = await import("@/editor/word-lead")
    // Word: the tallest run's single line times the multiple, the baseline where a single line has it, the extra all
    // below. Each run's box is its own line, lowered by its extra above; the paragraph's own strut is none.
    expect(multipleLineVars(2).filter((rule) => !rule.startsWith("--word-grid"))).toEqual([
      "--word-lines: 2",
      "--word-mixed-strut: 0",
    ])
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8")
    expect(css).toContain("line-height: var(--word-mixed-strut, 0) !important;")
    expect(css).toContain("--lead-shift: calc((1 - var(--word-lines, 1)) * var(--word-single-line, 1.17) * 0.5em);")
    // The style sheet and the editor's own spacing both say how many lines.
    const doc = readWordXml({
      documentXml: `<w:document ${W}><w:body><w:p><w:r><w:t>x</w:t></w:r></w:p></w:body></w:document>`,
      stylesXml: `<w:styles ${W}><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:line="480" w:lineRule="auto"/></w:pPr></w:style></w:styles>`,
    })
    expect(documentStyleSheet(doc)).toContain("--word-lines: 2")
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content: '<p style="line-height: 1.5">Small <span style="font-size: 20pt">big</span><br>next</p>',
    })
    const paragraph = editor.view.dom.querySelector("p")!
    expect(paragraph.getAttribute("style")).toContain("--word-lines: 1.5")
    expect(leadOf(editor.state.doc.firstChild!)).toEqual({ tall: true, mixed: true })
    expect(paragraph.hasAttribute("data-word-mixed")).toBe(true)
    expect([...paragraph.querySelectorAll(".word-lead-run")].map((run) => run.textContent)).toEqual([
      "Small ",
      "big",
      "",
      "next",
    ])
    editor.destroy()
  })

  it("makes a line holding a taller font as tall as that font's line (Word, 2026-11-19)", async () => {
    const { leadOf } = await import("@/editor/word-lead")
    // Word: a Segoe UI word (single line 1.33 em) in Calibri text (1.22) makes its line 14.76 pt apart from the line
    // above, not 13.43: the paragraph's runs are placed one by one, each with its font's single line.
    const editor = new Editor({
      extensions: createExtensions().filter((extension) => extension.name !== "spellcheck"),
      content:
        '<p>Above<br>Text <span style="font-family: \'Segoe UI\'">Other</span> text</p><p><span style="font-family: Arial">All Arial</span></p>',
    })
    const [mixed, plain] = [...editor.view.dom.querySelectorAll("p")]
    expect(leadOf(editor.state.doc.firstChild!)).toEqual({ tall: true, mixed: true })
    expect(mixed!.hasAttribute("data-word-mixed")).toBe(true)
    const other = [...mixed!.querySelectorAll<HTMLElement>(".word-lead-run")].find((run) => run.textContent === "Other")
    // Segoe UI's 1.33, and what the browser loses laying a line out (`drawnLine`).
    expect(other?.style.getPropertyValue("--word-single-line")).toBe("1.332")
    // One font throughout: the paragraph takes it on, its runs are not split.
    expect(leadOf(editor.state.doc.child(1))).toMatchObject({ tall: false, family: "Arial" })
    expect(plain!.hasAttribute("data-word-mixed")).toBe(false)
    editor.destroy()
  })
})

describe("the document grid (Word, 2026-11-26)", () => {
  const gridDoc = (grid: string, compat = "") =>
    readWordXml({
      documentXml: `<w:document ${W}><w:body><w:p><w:r><w:t>x</w:t></w:r></w:p><w:sectPr>${grid}</w:sectPr></w:body></w:document>`,
      settingsXml: `<w:settings ${W}><w:compat>${compat}</w:compat></w:settings>`,
    })

  it("sets lines on a line grid: the pitch times the multiple, or the text's line rounded up to whole pitches", async () => {
    const { multipleLineVars, ruleLineHeight } = await import("@/document/line-lead")
    // Measured on an 18 pt grid: 8-14 pt Arial under 1.16 lines 20.88 pt apart, 16-28 pt two pitches (36 pt), at
    // least 15 pt one pitch, exact 10 pt 10 pt.
    expect(multipleLineVars(1.16)).toContain(
      "--word-grid-line: max(calc(var(--word-grid, 0pt) * 1.16), round(up, calc(var(--word-single-line, 1.17) * 1em), var(--word-grid, 1pt)))",
    )
    expect(ruleLineHeight("exact", 10)).toContain("--word-grid-line: 10pt")
    expect(ruleLineHeight("atLeast", 15)).toContain(
      "--word-grid-line: max(15pt, round(up, calc(var(--word-single-line, 1.17) * 1em), var(--word-grid, 1pt)))",
    )
    const css = documentStyleSheet(gridDoc('<w:docGrid w:type="lines" w:linePitch="360"/>'))
    expect(css).toContain("--word-grid: 18pt")
    expect(css).toContain("line-height: var(--word-grid-line) !important")
    // Table text only on the grid with adjustLineHeightInTable.
    expect(css).toContain(":not(td *, th *)")
    expect(
      documentStyleSheet(gridDoc('<w:docGrid w:type="lines" w:linePitch="360"/>', "<w:adjustLineHeightInTable/>")),
    ).not.toContain(":not(td *, th *)")
  })

  it("leaves a paragraph off the grid by its own or its style's snapToGrid", () => {
    const doc = readWordXml({
      documentXml: `<w:document ${W}><w:body><w:p><w:r><w:t>x</w:t></w:r></w:p><w:sectPr><w:docGrid w:type="lines" w:linePitch="360"/></w:sectPr></w:body></w:document>`,
      stylesXml: `<w:styles ${W}><w:style w:type="paragraph" w:styleId="Free"><w:name w:val="Free"/><w:pPr><w:snapToGrid w:val="0"/></w:pPr></w:style></w:styles>`,
    })
    const css = documentStyleSheet(doc)
    expect(css).toContain('[data-snap-to-grid="0"]')
    expect(css).toContain('[data-word-style="Free"]:not([data-snap-to-grid="1"])')
  })

  it("leaves lines alone without a line grid", () => {
    expect(documentStyleSheet(gridDoc('<w:docGrid w:linePitch="360"/>'))).not.toContain("--word-grid:")
  })
})
