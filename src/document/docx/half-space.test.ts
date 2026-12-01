import { describe, expect, it } from "vitest"
import { wordToEditor } from "@/document/docx/project"
import { readWordXml } from "@/document/docx/wml-read"

// Word's "Balance SBCS characters and DBCS characters": in a paragraph whose Latin text may break inside a word,
// spaces are half an em wide, but not in Korean runs (measured in Word with test documents).
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'

function html({ balance = true, wordWrap = true, lang = "en-GB" } = {}) {
  const settingsXml =
    `<w:settings ${W}><w:compat>${balance ? "<w:balanceSingleByteDoubleByteWidth/>" : ""}` +
    '<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>' +
    "</w:compat></w:settings>"
  const pPr = wordWrap ? '<w:pPr><w:wordWrap w:val="0"/></w:pPr>' : ""
  const body =
    `<w:p>${pPr}<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>` +
    `<w:lang w:val="en-US" w:eastAsia="${lang}"/></w:rPr><w:t>( ) 800 EUR</w:t></w:r></w:p>`
  const doc = readWordXml({ documentXml: `<w:document ${W}><w:body>${body}</w:body></w:document>`, settingsXml })
  return wordToEditor(doc).html
}

describe("Word's Balance SBCS and DBCS characters", () => {
  it("draws a run's spaces half an em wide where Latin text may break inside a word", () => {
    // Calibri's space is 0.2261 em: it gains the rest of half an em.
    expect(html()).toContain('data-half-space="0.2739"')
  })

  it("leaves Korean runs their font's spaces", () => {
    expect(html({ lang: "ko-KR" })).not.toContain("data-half-space")
  })

  it("needs both the setting and w:wordWrap off", () => {
    expect(html({ balance: false })).not.toContain("data-half-space")
    expect(html({ wordWrap: false })).not.toContain("data-half-space")
  })
})
