import {
  resolveParagraphProperties,
  resolveRunProperties,
  type Paragraph,
  type RunProperties,
  type WordDocument,
} from "@/document/docx/model"
import { defaultParagraphStyleId, fontOf, fontStack, themeFontsOf } from "@/document/docx/word-styles"

/**
 * Word's "Balance SBCS characters and DBCS characters" (w:compat/w:balanceSingleByteDoubleByteWidth): in a
 * paragraph whose Latin text may break inside a word (w:wordWrap off, an East Asian template's Normal), Word draws
 * every space half an em wide, as wide as half a double-byte character, whatever the font; a run whose East Asian
 * language is Korean keeps the font's own space (Korean puts spaces between words). Measured in Word in the VM,
 * 2026-11-26: Calibri 11 pt spaces 5.5 pt, Arial 9 pt 4.5 pt, Arial 18 pt 9 pt; Japanese, Chinese, English or no
 * language all half an em; the East Asian font makes no difference; with either setting off, the font's own space.
 * A form's table cells ("( ) 800 EUR") had their spaces 2 pt wider in Word than in the app.
 */
export function halfSpaceParagraph(doc: WordDocument, paragraph: Paragraph) {
  if (doc.settings.balanceSingleByteDoubleByteWidth !== true) {
    return false
  }
  const resolved = resolveParagraphProperties({
    styles: doc.styles,
    paragraphStyleId: paragraph.styleId ?? defaultParagraphStyleId(doc),
    direct: paragraph.pPr,
  })
  return resolved.wordWrap === false
}

/** What a run's spaces gain to be half an em wide, in em, or null for a run that keeps its font's spaces. */
export function halfSpaceOf(doc: WordDocument, paragraphStyleId: string | undefined, rPr: RunProperties) {
  const effective = resolveRunProperties({
    styles: doc.styles,
    paragraphStyleId: paragraphStyleId ?? defaultParagraphStyleId(doc),
    characterStyleId: rPr.rStyle,
    direct: rPr,
  })
  if (/^ko(-|$)/i.test(effective.lang?.eastAsia ?? "")) {
    return null
  }
  const gain = 0.5 - spaceWidth(fontOf(effective.rFonts, themeFontsOf(doc)))
  return gain > 0 ? Math.round(gain * 10000) / 10000 : null
}

/** A space's advance in common fonts and their stand-ins, in em (from the fonts' hmtx). */
const SPACES: Record<string, number> = {
  calibri: 0.2261,
  carlito: 0.2261,
  "calibri light": 0.2261,
  arial: 0.2778,
  "liberation sans": 0.2778,
  arimo: 0.2778,
  "times new roman": 0.25,
  "liberation serif": 0.25,
  tinos: 0.25,
  cambria: 0.2197,
  caladea: 0.2197,
}

const measured = new Map<string, number>()

/** A space's advance in the font the page draws for `face`, in em: known fonts from the table, others measured. */
export function spaceWidth(face: string | undefined) {
  const key = (face ?? "").toLowerCase()
  const known = SPACES[key]
  if (known !== undefined) {
    return known
  }
  const cached = measured.get(key)
  if (cached !== undefined) {
    return cached
  }
  const context =
    face && typeof document !== "undefined" && !/jsdom/i.test(globalThis.navigator?.userAgent ?? "")
      ? document.createElement("canvas").getContext("2d")
      : null
  if (!context) {
    return 0.25
  }
  context.font = `100px ${fontStack(face!)}`
  const width = context.measureText(" ").width / 100
  if (!(width > 0)) {
    return 0.25
  }
  // Measured before the page's fonts are in, it would be a fallback's space: kept only once they are.
  if (document.fonts?.status === "loaded") {
    measured.set(key, width)
  }
  return width
}
