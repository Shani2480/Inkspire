import { excelObjectRelId, excelObjectXml, sheetWorkbook, sheetSizePx } from "@/document/docx/sheet-object"
import { styleRefKey, styleRefOf } from "@/editor/style-ref"
import { frameOfPreset, presetOfFrame } from "@/editor/picture-shape"
import { dateFieldResult } from "@/document/field-date"
import { isAppField, isMergeField, wordBookmarkName } from "@/document/field-instructions"
import { equationOmml, isOmml, ommlToTex } from "@/document/docx/omml"
import { equationToText } from "@/editor/equation-gallery"
import {
  CHART_CONTENT_TYPE,
  CHART_NS,
  CHART_RELATIONSHIP,
  PACKAGE_RELATIONSHIP,
  WORKBOOK_CONTENT_TYPE,
  chartRelId,
  chartSpaceXml,
  chartWorkbook,
  readChartSpace,
} from "@/document/docx/chart-xml"
import {
  CHARTEX_CONTENT_TYPE,
  CHARTEX_NS,
  CHARTEX_RELATIONSHIP,
  CHARTEX_REQUIRES,
  chartExData,
  chartExRequires,
  chartExXml,
  isChartEx,
  readChartEx,
} from "@/document/docx/chartex-xml"
import { MC_NS } from "@/document/docx/mce"
import { decodeXml, escapeXml } from "@/document/docx/xml"
import { WORD_HIGHLIGHTS, readWordShape, schemeColors, shapeLook, wordShapeMark } from "@/document/docx/shape-import"
import { wordShapeGraphic } from "@/document/docx/shape-write"
import { boxLink, readWordTextBox, textBoxMark, wordTextBoxGraphic } from "@/document/docx/word-text-box"
import { inlinesXml, looseParagraphsXml, usedRelIds } from "@/document/docx/wml-write"
import { diagramDataRelId, diagramDrawingRelId, renderDiagramDrawing } from "@/document/docx/smartart-import"
import {
  DIAGRAM_NS,
  DIAGRAM_PARTS,
  appLayoutOf,
  diagramColorsXml,
  diagramDataXml,
  diagramDrawingXml,
  diagramGraphic,
  diagramLayoutXml,
  diagramRelIds,
  diagramStyleXml,
  readDiagramData,
  type DiagramShape,
} from "@/document/docx/smartart-write"
import { readItems, writeItems } from "@/editor/smartart-model"
import { pointsMarkup, shapeMarkup, shapePictureSvg } from "@/editor/insert-blocks"
import { geometryPoints } from "@/editor/shape-adjust"
import { hasPictureFormat } from "@/editor/picture-format"
import { fontOf, fontStack, runOffTokens, themeFontsOf, type ThemeFonts } from "@/document/docx/word-styles"
import { halfSpaceOf } from "@/document/docx/half-space"
import { pictureLookHtml, readPictureLook } from "@/document/docx/picture-look"
import { runBoxOf, textBoxAttributes, textBoxOfRun, type TextBox } from "@/document/docx/text-box"
import { expandSpec } from "@/editor/chart-expand"
import { chartSpecOf, renderChart, serializeChartSpec, variantOf, type ChartSpec } from "@/editor/chart-spec"
import { DATE_PICTURES, dateFormat, formatDate } from "@/editor/formula"
import { wordModelPose, wordModelRot, type WordModelRot } from "@/editor/model-views"
import {
  INKSPIRE_OBJECT_NS,
  paragraphsIn,
  paragraphText,
  type Block,
  type Comment,
  type CommentEx,
  type CommentPart,
  type DrawingLayout,
  type Hyperlink,
  type Inline,
  type JcValue,
  type MediaPart,
  type Paragraph,
  type Revision,
  type Run,
  type RunContent,
  type RunProperties,
  type RunPropertyChange,
  type PreservedPackage,
  type SectionProps,
  type UnderlineValue,
  type WordDocument,
} from "@/document/docx/model"
import { underlineCss, underlineIdOfWord, wordColorOf, wordUnderlineOf } from "@/document/underlines"

const EMU_PER_PX = 914400 / 96

export type JsonMark = { type?: string; attrs?: Record<string, unknown> }
export type JsonNode = {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: JsonMark[]
  content?: JsonNode[]
}

// ---------------------------------------------------------------------------------------------------------------
// Word → editor
// ---------------------------------------------------------------------------------------------------------------

type CommentReply = { id: string; author: string; text: string; created: string }

/** A comment as the editor's comment mark holds it. Replies are Word comments whose parent is this one. */
export type CommentView = {
  author: string
  text: string
  created: string
  resolved: boolean
  replies: CommentReply[]
}

/** State carried through one document while it is turned into editor HTML. */
export type Projection = {
  doc: WordDocument
  comments: Map<number, CommentView>
  /** Reply comment ids; their own ranges duplicate the parent's and are not shown. */
  replies: Set<number>
  /** Main comments whose range is open at the current point, in document order. */
  open: Set<number>
  notes: { footnote: number; endnote: number }
  /** The number or mark each note reference drew, by note id: what its note's own w:footnoteRef shows. */
  noteLabels: { footnote: Map<number, string>; endnote: Map<number, string> }
  /** Notes whose reference is a custom mark (w:customMarkFollows), by kind. */
  noteCustom: { footnote: Set<number>; endnote: Set<number> }
  /** While a note's text is shown: the mark its w:footnoteRef / w:endnoteRef draws. */
  noteMark?: string
  theme: ThemeFonts
  /**
   * The number the next first-level item of each list takes, by its abstract numbering: Word counts every w:num of
   * one w:abstractNum as one list, across interruptions, until a w:num that restarts it (w:startOverride).
   */
  listNext: Map<string, number>
  /** The w:num instances shown so far: one with a w:startOverride restarts its list where it is first used. */
  listSeen: Set<number>
  /** The paragraph being shown has text of its own, so a shape in it stays in place (21.35). */
  textParagraph?: boolean
  /** The style of the paragraph being shown, for the toggles its runs turn off (`runOffTokens`). */
  paragraphStyleId?: string
  /** The paragraph being shown draws its spaces half an em wide (`halfSpaceParagraph`). */
  halfSpaces?: boolean
  /** The section the body block being shown is in, whose page a floating object is placed on (`floatingLayout`). */
  section?: SectionProps | null
}

export function projectionFor(doc: WordDocument): Projection {
  const { views, replies } = commentViews(doc.comments)
  return {
    doc,
    comments: views,
    replies,
    open: new Set(),
    notes: { footnote: 0, endnote: 0 },
    noteLabels: { footnote: new Map(), endnote: new Map() },
    noteCustom: { footnote: new Set(), endnote: new Set() },
    theme: themeFontsOf(doc),
    listNext: new Map(),
    listSeen: new Set(),
  }
}

/** Main comments with their replies, from comments.xml and the commentsExtended threading. */
export function commentViews(part: CommentPart | undefined) {
  const views = new Map<number, CommentView>()
  const replies = new Set<number>()
  if (!part) {
    return { views, replies }
  }
  const byParaId = new Map<string, Comment>()
  for (const item of part.items) {
    const paraId = lastParaId(item)
    if (paraId) {
      byParaId.set(paraId, item)
    }
  }
  const extended = new Map((part.extended ?? []).map((entry) => [entry.paraId, entry]))
  const parentOf = (item: Comment) => {
    const parentParaId = extended.get(lastParaId(item) ?? "")?.parentParaId
    return parentParaId ? byParaId.get(parentParaId) : undefined
  }
  for (const item of part.items) {
    if (parentOf(item)) {
      replies.add(item.id)
      continue
    }
    views.set(item.id, {
      author: item.author ?? "",
      text: commentText(item),
      created: item.date ?? "",
      resolved: extended.get(lastParaId(item) ?? "")?.done === true,
      replies: [],
    })
  }
  for (const item of part.items) {
    const parent = parentOf(item)
    const view = parent ? views.get(parent.id) : undefined
    view?.replies.push({
      id: String(item.id),
      author: item.author ?? "",
      text: commentText(item),
      created: item.date ?? "",
    })
  }
  return { views, replies }
}

function commentText(item: Comment) {
  return paragraphsIn(item.blocks)
    .map((paragraph) => paragraphText(paragraph))
    .join("\n")
}

function lastParaId(item: Comment) {
  const paragraphs = paragraphsIn(item.blocks)
  return paragraphs[paragraphs.length - 1]?.paraId
}

/** Editor HTML for a paragraph's inlines. Complex fields that start and end in the paragraph become one atom. */
export function inlinesHtml(inlines: Inline[], ctx: Projection): string {
  let html = ""
  for (let index = 0; index < inlines.length; index += 1) {
    const end = fieldEnd(inlines, index)
    if (end >= 0) {
      const field = inlines.slice(index, end + 1)
      html += wrapComments(fieldHtml(field), ctx)
      index = end
      continue
    }
    html += inlineHtml(inlines[index]!, ctx)
  }
  return html
}

/** Index of the run that closes a complex field begun at `start`, or -1. */
function fieldEnd(inlines: Inline[], start: number) {
  const first = inlines[start]
  if (first?.kind !== "run" || !first.content.some((item) => item.kind === "fldChar" && item.fieldType === "begin")) {
    return -1
  }
  let depth = 0
  for (let index = start; index < inlines.length; index += 1) {
    const inline = inlines[index]
    if (inline?.kind !== "run") {
      continue
    }
    for (const content of inline.content) {
      if (content.kind !== "fldChar") {
        continue
      }
      depth += content.fieldType === "begin" ? 1 : content.fieldType === "end" ? -1 : 0
      if (depth === 0) {
        return index
      }
    }
  }
  return -1
}

function inlineHtml(inline: Inline, ctx: Projection): string {
  switch (inline.kind) {
    case "run":
      return runHtml(inline, ctx)
    case "hyperlink": {
      const href = inline.target ?? (inline.anchor ? `#${inline.anchor}` : "")
      const title = inline.tooltip ? ` title="${escapeHtml(inline.tooltip)}"` : ""
      const attrs = href ? ` href="${escapeHtml(href)}"${title}` : ""
      return `<a${attrs}>${inlinesHtml(inline.inlines, ctx)}</a>`
    }
    case "ins":
    case "del":
      return revisionHtml(inline, ctx)
    case "simpleField":
      return wrapComments(fieldHtml([inline]), ctx)
    case "raw":
      return wrapComments(
        equationHtml(inline.xml) ?? citationHtml(inline) ?? atomHtml("raw", [inline], inline.text),
        ctx,
      )
    case "bookmarkStart":
    case "bookmarkEnd":
      return atomHtml("bookmark", [inline], "")
    case "commentRangeStart":
      if (!ctx.replies.has(inline.id) && ctx.comments.has(inline.id)) {
        ctx.open.add(inline.id)
      }
      return ""
    case "commentRangeEnd":
      ctx.open.delete(inline.id)
      return ""
  }
}

function revisionHtml(revision: Revision, ctx: Projection) {
  const kind = revision.kind === "ins" ? "data-insertion" : "data-deletion"
  const attrs = [
    kind,
    `data-id="${revision.id}"`,
    `data-author="${escapeHtml(revision.author ?? "")}"`,
    `data-time="${escapeHtml(revision.date ?? "")}"`,
  ]
  return `<span ${attrs.join(" ")}>${inlinesHtml(revision.inlines, ctx)}</span>`
}

function runHtml(run: Run, ctx: Projection) {
  if (run.content.some((item) => item.kind === "footnoteReference" || item.kind === "endnoteReference")) {
    const footnote = run.content.some((item) => item.kind === "footnoteReference")
    // A custom mark (w:customMarkFollows) is the run's text and takes no number; the editor numbers the rest
    // from the document's footnote and endnote options (`editor/note-labels.ts`).
    const custom = run.content.some(
      (item) => (item.kind === "footnoteReference" || item.kind === "endnoteReference") && item.customMarkFollows,
    )
    const text = run.content.map((item) => (item.kind === "text" ? item.text : "")).join("")
    const number = custom ? 0 : footnote ? ++ctx.notes.footnote : ++ctx.notes.endnote
    const label = custom ? text : footnote ? String(number) : romanNumeral(number)
    for (const item of run.content) {
      if (item.kind === "footnoteReference" || item.kind === "endnoteReference") {
        const kind = item.kind === "footnoteReference" ? "footnote" : "endnote"
        ctx.noteLabels[kind].set(item.id, label)
        if (custom) {
          ctx.noteCustom[kind].add(item.id)
        }
      }
    }
    return wrapComments(atomHtml("note", [run], label), ctx)
  }
  // A note's separator line (footnotes.xml), drawn as Word draws it: a short rule across the line.
  if (run.content.some((item) => item.kind === "separator" || item.kind === "continuationSeparator")) {
    const wide = run.content.some((item) => item.kind === "continuationSeparator")
    return `<span class="word-note-separator${wide ? " word-note-separator-wide" : ""}"></span>`
  }
  if (
    ctx.noteMark !== undefined &&
    run.content.some((item) => item.kind === "footnoteRef" || item.kind === "endnoteRef")
  ) {
    // The note's own number, in its run's formatting (the Footnote Reference style).
    const mark = ctx.noteMark
    run = {
      ...run,
      content: run.content.map((item) =>
        item.kind === "footnoteRef" || item.kind === "endnoteRef" ? { kind: "text" as const, text: mark } : item,
      ),
    }
  }
  const chart = chartPictureHtml(run, ctx)
  if (chart) {
    return wrapComments(withDocPr(chart, run), ctx)
  }
  const box = textBoxPictureHtml(run, ctx)
  if (box) {
    return wrapComments(withDocPr(box, run), ctx)
  }
  const shape = shapePictureHtml(run, ctx)
  if (shape) {
    return wrapComments(withDocPr(shape, run), ctx)
  }
  const diagram = diagramPictureHtml(run, ctx)
  if (diagram) {
    return wrapComments(withDocPr(diagram, run), ctx)
  }
  const model = modelPictureHtml(run, ctx)
  if (model) {
    return wrapComments(withDocPr(model, run), ctx)
  }
  const rule = run.content.find((item) => item.kind === "drawing" && item.rule)
  if (rule?.kind === "drawing" && rule.rule) {
    // Word's horizontal line: drawn as a bar of its size, saved as written.
    return wrapComments(atomHtml("raw", [run], "", { "data-rule": JSON.stringify(rule.rule) }), ctx)
  }
  if (run.content.some((item) => item.kind === "drawing" && !mediaFor(ctx.doc, item.relId))) {
    // Shapes and text boxes have no picture to show; keep them whole and show their text.
    const text = run.content.map((item) => (item.kind === "drawing" ? drawingText(item) : "")).join("")
    return wrapComments(atomHtml("raw", [run], text), ctx)
  }
  if (run.content.some((item) => item.kind === "raw")) {
    // Symbols, non-breaking hyphens, embedded objects: the run stays whole and shows its text.
    return wrapComments(atomHtml("raw", [run], visibleText([run])), ctx)
  }
  const inner = run.content.map((content) => runContentHtml(content, run, ctx)).join("")
  if (!inner) {
    // Field characters of a field that spans paragraphs (a TOC) and other content with nothing to show: keep the
    // run in place as an invisible atom so the field still opens and closes where it did.
    // Comment references are written again from the comment marks on save.
    if (run.content.every((item) => item.kind === "commentReference")) {
      return ""
    }
    const field = run.content.some((item) => item.kind === "fldChar" || item.kind === "instrText")
    return wrapComments(atomHtml(field ? "field" : "raw", [run], ""), ctx)
  }
  // Word keeps every space in w:t; HTML parsing would collapse runs of them unless told otherwise.
  const spaced = run.content.some((item) => "text" in item && /^ | $| {2}/.test(String(item.text)))
  const style = spaced ? ` style="white-space: pre-wrap"` : ""
  // The character style is shown by the document stylesheet (data-word-rstyle); saving keeps it from the source.
  const rstyle = run.rPr.rStyle ? ` data-word-rstyle="${escapeHtml(run.rPr.rStyle)}"` : ""
  // Bold or italic its paragraph or character style gives that the run turns off (index.css draws it).
  const offTokens = runOffTokens(ctx.doc, ctx.paragraphStyleId, run.rPr)
  const off = offTokens.length > 0 ? ` data-run-off="${offTokens.join(" ")}"` : ""
  const gain = ctx.halfSpaces ? halfSpaceOf(ctx.doc, ctx.paragraphStyleId, run.rPr) : null
  const half = gain === null ? "" : ` data-half-space="${gain}"`
  const anchored =
    run.key || spaced || rstyle || off || half
      ? `<span data-docx-run="${run.key ?? ""}"${rstyle}${off}${half}${style}>${inner}</span>`
      : inner
  return wrapComments(formatChangeHtml(anchored, run.rPr.rPrChange), ctx)
}

/** A tracked formatting change (w:rPrChange) as the editor's formatChange mark, keeping Word's markup for saving. */
function formatChangeHtml(inner: string, change: RunPropertyChange | undefined) {
  if (!change) {
    return inner
  }
  const attrs = [
    "data-format-change",
    `data-id="${change.id}"`,
    `data-author="${escapeHtml(change.author ?? "")}"`,
    `data-time="${escapeHtml(change.date ?? "")}"`,
    `data-before="${escapeHtml(JSON.stringify(savedMarksOf(change.rPr)))}"`,
    `data-source="${escapeHtml(JSON.stringify(change))}"`,
  ]
  return `<span ${attrs.join(" ")}>${inner}</span>`
}

/** Run properties as the editor's formatting marks (what a formatChange mark records), sorted by type. */
export function savedMarksOf(props: RunProperties): JsonMark[] {
  const marks: JsonMark[] = []
  const add = (type: string, attrs?: Record<string, unknown>) =>
    marks.push(attrs && Object.keys(attrs).length > 0 ? { type, attrs } : { type })
  if (props.b) {
    add("bold")
  }
  if (props.i) {
    add("italic")
  }
  if (props.u && props.u.value !== "none") {
    add("underline", underlineMarkAttrs(props.u))
  }
  if (props.strike || props.dstrike) {
    add("strike")
  }
  if (props.vertAlign === "subscript" || props.vertAlign === "superscript") {
    add(props.vertAlign)
  }
  const highlight = highlightHex(props)
  if (highlight) {
    add("highlight", { color: highlight })
  }
  const style: Record<string, unknown> = {}
  if (props.color && props.color !== "auto") {
    style.color = `#${props.color.toLowerCase()}`
  }
  if (props.rFonts?.ascii) {
    style.fontFamily = props.rFonts.ascii
  }
  if (props.sz) {
    style.fontSize = `${props.sz / 2}pt`
  }
  if (Object.keys(style).length > 0) {
    add("textStyle", style)
  }
  if (props.lang?.val || props.noProof) {
    add("proofing", { lang: props.lang?.val ?? null, noProof: props.noProof === true })
  }
  return marks.sort((left, right) => String(left.type).localeCompare(String(right.type)))
}

function runContentHtml(content: RunContent, run: Run, ctx: Projection) {
  switch (content.kind) {
    case "break":
      return content.breakType === "page" ? "" : wrapText("<br>", run.rPr, ctx.theme)
    case "tab":
      return wrapText(`<span data-tab="1"></span>`, run.rPr, ctx.theme)
    case "drawing": {
      const sheet = sheetOf(ctx.doc, content.xml)
      if (sheet) {
        // Word's embedded Excel worksheet: the editor's sheet, keeping the run to write back while unchanged.
        const grid = escapeHtml(JSON.stringify(sheet.grid))
        const kept =
          ` data-workbook="${encodeBase64(sheet.workbook)}" data-workbook-grid="${grid}"` +
          ` data-workbook-values="${escapeHtml(JSON.stringify(sheet.values))}"`
        return `<div data-sheet-block="" data-grid="${grid}" data-sheet-source="${grid}"${kept}${run.key ? ` data-docx="${escapeHtml(run.key)}"` : ""}></div>`
      }
      const media = mediaFor(ctx.doc, content.relId)
      if (!media) {
        return ""
      }
      const layout = content.layout
        ? floatingLayout(content.layout, content.cx, ctx.section ?? ctx.doc.section, content.cy)
        : null
      const theme = ctx.doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
      const look = readPictureLook(content.xml, theme ? decodeXml(theme.data) : null)
      const picture = imageHtml(
        media,
        content.cx,
        content.cy,
        content.description ?? content.name,
        run.key,
        layout,
        content.rot,
        content.object,
        content.crop,
        content.geometry,
        content,
        look,
      )
      return withDocPrOf(content.xml, content.boxCaption ? withCaption(picture, content.boxCaption, ctx) : picture)
    }
    case "text":
    case "delText":
      return wrapText(escapeHtml(content.text), run.rPr, ctx.theme)
    default:
      return ""
  }
}

/**
 * The name and visibility the Selection pane shows (wp:docPr name and hidden), on the object's element: Word's own
 * names ("Picture 3", "Text Box 5") stay as they are, and a hidden object stays hidden.
 */
function withDocPr(html: string, run: Run) {
  const drawing = run.content.find((item) => item.kind === "drawing")
  return drawing?.kind === "drawing" ? withDocPrOf(drawing.xml, html) : html
}

function withDocPrOf(xml: string, html: string) {
  const docPr = /<wp:docPr\b[^>]*>/.exec(xml)?.[0]
  if (!docPr || !html.startsWith("<img")) {
    return html
  }
  const name = /\sname="([^"]*)"/.exec(docPr)?.[1]
  const hidden = /\shidden="(1|true|on)"/.test(docPr)
  const attrs =
    (name ? ` data-object-name="${escapeHtml(unescapeXmlAttr(name))}"` : "") + (hidden ? ` data-hidden="1"` : "")
  return attrs ? `<img${attrs}${html.slice(4)}` : html
}

function unescapeXmlAttr(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
}

/** The object's name and visibility from the editor, on the drawing written for it (wp:docPr). */
export function patchDocPr(xml: string, name: string, hidden: boolean) {
  return xml.replace(/<wp:docPr\b([^>]*?)(\/?)>/, (_match, attrs: string, slash: string) => {
    let next = attrs.replace(/\shidden="[^"]*"/, "")
    if (name) {
      const value = ` name="${escapeXml(name)}"`
      next = /\sname="/.test(next) ? next.replace(/\sname="[^"]*"/, value) : `${next}${value}`
    }
    if (hidden) {
      next += ` hidden="1"`
    }
    return `<wp:docPr${next}${slash}>`
  })
}

function wrapComments(html: string, ctx: Projection) {
  if (!html) {
    return html
  }
  let wrapped = html
  for (const id of ctx.open) {
    const view = ctx.comments.get(id)
    if (!view) {
      continue
    }
    const attrs = [
      `data-comment-id="${id}"`,
      `data-author="${escapeHtml(view.author)}"`,
      `data-comment="${encodeURIComponent(view.text)}"`,
      `data-time="${escapeHtml(view.created)}"`,
      `data-resolved="${view.resolved ? "true" : "false"}"`,
      `data-replies="${encodeURIComponent(JSON.stringify(view.replies))}"`,
    ]
    wrapped = `<span ${attrs.join(" ")}>${wrapped}</span>`
  }
  return wrapped
}

/** A drawing's text, or a stand-in naming a chart or SmartArt graphic, which has no text of its own to show. */
function drawingText(drawing: Extract<RunContent, { kind: "drawing" }>) {
  if (drawing.text) {
    return drawing.text
  }
  if (drawing.xml.includes("drawingml/2006/chart") || drawing.xml.includes("drawing/2014/chartex")) {
    return `[${drawing.name || "Chart"}]`
  }
  if (drawing.xml.includes("drawingml/2006/diagram")) {
    return `[${drawing.name || "SmartArt"}]`
  }
  return ""
}

/** The chart part a drawing in the main document shows, from the parts kept whole on open. */
function chartPart(doc: WordDocument, drawing: Extract<RunContent, { kind: "drawing" }>) {
  return keptChartPart(doc.preserved, drawing)
}

/** The chart part a drawing in the document points at, as the package kept it. */
function keptChartPart(preserved: PreservedPackage | undefined, drawing: Extract<RunContent, { kind: "drawing" }>) {
  const relId = chartRelId(drawing.xml)
  if (!relId) {
    return null
  }
  const group = preserved?.relationships.find((item) => item.source === "/word/document.xml")
  const partName = group?.items.find((item) => item.id === relId)?.partName
  const part = partName ? preserved?.parts.find((item) => item.name === partName) : undefined
  return part ? decodeXml(part.data) : null
}

function decodeObjectJson(data: string | undefined): JsonNode | null {
  if (!data) {
    return null
  }
  try {
    const binary = atob(data)
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))) as JsonNode
  } catch {
    return null
  }
}

function encodeObjectJson(value: unknown) {
  return encodeBase64(new TextEncoder().encode(JSON.stringify(value)))
}

/** Whether two specs hold the same data: Word changed nothing a chart shows from its sheet. */
function sameChartData(left: ChartSpec, right: ChartSpec) {
  const shown = (spec: ChartSpec) =>
    JSON.stringify({
      categories: spec.categories.filter((_, index) => !spec.hiddenCategories.includes(index)),
      series: spec.series
        .filter((serie) => !serie.hidden)
        .map((serie) => [serie.name, serie.values.filter((_, index) => !spec.hiddenCategories.includes(index))]),
    })
  return shown(left) === shown(right)
}

/**
 * A Word chart, drawn from its chart part and shown as a picture carrying the chart object, which opens as an
 * editable chart (20.8). A chart this app saved keeps its own options while Word left its data as it was.
 */
function chartPictureHtml(run: Run, ctx: Projection) {
  const drawings = run.content.filter((item) => item.kind === "drawing")
  const drawing = drawings.length === 1 ? drawings[0] : undefined
  if (drawing?.kind !== "drawing" || mediaFor(ctx.doc, drawing.relId)) {
    return null
  }
  const xml = chartPart(ctx.doc, drawing)
  if (xml === null) {
    return null
  }
  // Histogram, Waterfall, Funnel, Box & Whisker, Treemap and Sunburst are Word's chartex charts.
  const themePart = ctx.doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
  const read = readChartSpace(xml, schemeColors(themePart ? decodeXml(themePart.data) : null)) ?? readChartEx(xml)
  const saved = decodeObjectJson(drawing.object)
  const savedChart = saved?.type === "figure" && saved.attrs?.kind === "chart" ? saved : null
  const own = savedChart ? chartSpecOf(savedChart.attrs ?? {}) : null
  const spec =
    // The app's own spec wins while Word left the data alone; Histogram, Waterfall and Funnel are written as the
    // chart they expand to (bins, running totals), so that is what is compared for them.
    own &&
    (!read ||
      sameChartData(own, read) ||
      sameChartData(expandSpec(own), read) ||
      // A Waterfall from before Set as total is saved with its total as a row of its own.
      (isChartEx(own) && sameChartData(chartExData(own), read)))
      ? own
      : read
        ? { ...read, ...(own ? { style: own.style, palette: own.palette } : {}) }
        : null
  if (!spec) {
    return null
  }
  const width = Math.max(1, Math.round((drawing.cx ?? 5486400) / EMU_PER_PX))
  const height = Math.max(1, Math.round((drawing.cy ?? 3200400) / EMU_PER_PX))
  const chart = serializeChartSpec(spec)
  const figure = {
    ...(savedChart ?? {}),
    type: "figure",
    attrs: {
      ...(savedChart?.attrs ?? {}),
      kind: "chart",
      variant: variantOf(spec),
      chart,
      wordChart: chart,
      width,
      height,
      alt: drawing.name && !/^Chart \d+$/.test(drawing.name) ? drawing.name : (savedChart?.attrs?.alt ?? ""),
    },
    shown: [width, height],
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${renderChart(spec, width, height)}</svg>`
  const picture: MediaPart = {
    relId: "",
    type: "",
    target: "",
    name: "",
    contentType: "image/svg+xml",
    data: new TextEncoder().encode(svg),
  }
  const layout = drawing.layout
    ? floatingLayout(drawing.layout, drawing.cx, ctx.section ?? ctx.doc.section, drawing.cy)
    : null
  return imageHtml(
    picture,
    drawing.cx,
    drawing.cy,
    drawing.description ?? drawing.name,
    run.key,
    layout,
    drawing.rot,
    encodeObjectJson(figure),
  )
}

/** The model part's relationship id in a 3-D model drawing (`am3d:model3d r:embed`). */
function modelRelId(xml: string) {
  return /<(?:\w+:)?model3d\b[^>]*\br:embed="([^"]+)"/.exec(xml)?.[1]
}

/** Word's turn of the model in a 3-D model drawing (`am3d:rot`), none turned when it has none. */
function modelRot(xml: string): WordModelRot {
  const element = /<(?:\w+:)?rot\b[^>]*\bax="[^>]*>/.exec(xml)?.[0] ?? ""
  const angle = (name: string) => Number(new RegExp(`\\b${name}="(-?\\d+)"`).exec(element)?.[1]) || 0
  return { ax: angle("ax"), ay: angle("ay"), az: angle("az") }
}

const modelUrls = new WeakMap<Uint8Array, string>()

/**
 * A 3-D model Word saved (21.38), opened as the app's own model: the `.glb` is the model, Word's fallback picture is
 * what shows until it loads. The `.glb` is handed to the viewer as a blob, not copied into the page, as models run
 * to tens of megabytes. Not turned, it goes back as Word's drawing and model part (`modelRun`).
 */
function modelPictureHtml(run: Run, ctx: Projection) {
  const drawings = run.content.filter((item) => item.kind === "drawing")
  const drawing = drawings.length === 1 ? drawings[0] : undefined
  if (drawing?.kind !== "drawing" || typeof URL.createObjectURL !== "function") {
    return null
  }
  const picture = mediaFor(ctx.doc, drawing.relId)
  const part = relatedPart(ctx.doc, "/word/document.xml", modelRelId(drawing.xml))
  if (!picture || !part) {
    return null
  }
  let url = modelUrls.get(part.data)
  if (!url) {
    url = URL.createObjectURL(new Blob([part.data.slice().buffer as ArrayBuffer], { type: "model/gltf-binary" }))
    modelUrls.set(part.data, url)
  }
  const width = Math.max(1, Math.round((drawing.cx ?? 0) / EMU_PER_PX))
  const height = Math.max(1, Math.round((drawing.cy ?? 0) / EMU_PER_PX))
  const alt = /<wp:docPr\b[^>]*\bdescr="([^"]*)"/.exec(drawing.xml)?.[1] ?? ""
  // Word's turn of the model, so the first view is Word's (`wordModelPose`).
  const pose = wordModelPose(modelRot(drawing.xml))
  const figure = {
    type: "threeDModel",
    attrs: {
      preset: "cube",
      src: url,
      snapshot: `data:${picture.contentType || "image/png"};base64,${encodeBase64(picture.data)}`,
      width,
      height,
      yaw: pose.yaw,
      pitch: pose.pitch,
      roll: pose.roll,
      alt: alt
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&"),
      wordModel: `${pose.yaw},${pose.pitch}`,
    },
    shown: [width, height],
  }
  const layout = drawing.layout
    ? floatingLayout(drawing.layout, drawing.cx, ctx.section ?? ctx.doc.section, drawing.cy)
    : null
  return imageHtml(
    picture,
    drawing.cx,
    drawing.cy,
    drawing.description ?? drawing.name,
    run.key,
    layout,
    drawing.rot,
    encodeObjectJson(figure),
  )
}

/** A part of the document the reader keeps whole, by the relationship id a drawing or another part gives. */
function relatedPart(doc: WordDocument, source: string, relId: string | undefined) {
  if (!relId) {
    return null
  }
  const group = doc.preserved?.relationships.find((item) => item.source === source)
  const partName = group?.items.find((item) => item.id === relId)?.partName
  return partName ? (doc.preserved?.parts.find((item) => item.name === partName) ?? null) : null
}

/**
 * A SmartArt graphic (21.36), shown from the drawing Word saved with it, as a picture the size of its frame. The
 * diagram's parts stay as written (`diagramRun`).
 */
function diagramPictureHtml(run: Run, ctx: Projection) {
  const drawings = run.content.filter((item) => item.kind === "drawing")
  const drawing = drawings.length === 1 ? drawings[0] : undefined
  if (drawing?.kind !== "drawing") {
    return null
  }
  const graphic = diagramGraphicObject(ctx.doc, drawing)
  // A diagram saved without a drawing still opens, as the app's graphic, when its data model can be read.
  const svg =
    diagramSvg(ctx.doc, drawing) ??
    (graphic
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawing.cx ?? 1} ${drawing.cy ?? 1}"></svg>`
      : null)
  if (!svg) {
    return null
  }
  const picture: MediaPart = {
    relId: "",
    type: "",
    target: "",
    name: "",
    contentType: "image/svg+xml",
    data: new TextEncoder().encode(svg),
  }
  const layout = drawing.layout
    ? floatingLayout(drawing.layout, drawing.cx, ctx.section ?? ctx.doc.section, drawing.cy)
    : null
  return imageHtml(
    picture,
    drawing.cx,
    drawing.cy,
    drawing.description ?? drawing.name,
    run.key,
    layout,
    drawing.rot,
    graphic ? encodeObjectJson(graphic) : undefined,
  )
}

/**
 * The app's SmartArt graphic a diagram opens as, so it can be edited: the app's own graphic kept with a diagram it
 * saved (with the text Word gave it, if Word changed it), or one made from Word's data model when its layout is one
 * the app has. Null keeps it a picture.
 */
function diagramGraphicObject(doc: WordDocument, drawing: Extract<RunContent, { kind: "drawing" }>) {
  const data = relatedPart(doc, "/word/document.xml", diagramDataRelId(drawing.xml))
  const read = data ? readDiagramData(decodeXml(data.data)) : null
  const saved = decodeObjectJson(drawing.object)
  const own = saved?.type === "smartArt" ? saved : null
  if (!read && !own) {
    return null
  }
  const items = read?.items ?? []
  if (own) {
    const before = readItems(own.attrs?.labels, own.attrs?.levels, own.attrs?.pictures, own.attrs?.looks)
    const same =
      !read ||
      (before.length === items.length &&
        before.every((item, index) => item.text === items[index]!.text && item.level === items[index]!.level))
    if (same) {
      return own
    }
    // Word changed the text: its items, keeping each shape's own look and picture where the count still matches.
    const kept = before.length === items.length ? items.map((item, index) => ({ ...before[index], ...item })) : items
    return { ...own, attrs: { ...own.attrs, ...writeItems(kept) } }
  }
  const layout = read ? appLayoutOf(read.layoutId) : null
  if (!read || !layout || items.length === 0) {
    return null
  }
  const theme = doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
  const scheme = schemeColors(theme ? decodeXml(theme.data) : null)
  const slot = /colors\/(?:colorful\d|accent(\d))/.exec(read.colorsId)?.[1] ?? "1"
  return {
    type: "smartArt",
    attrs: { layout, ...writeItems(items), accent: scheme.get(`accent${slot}`) ?? "#0f6cbd" },
  }
}

/** The SVG of a SmartArt drawing from the pre-rendered drawing part, or null when the file has none. */
export function diagramSvg(doc: WordDocument, drawing: Extract<RunContent, { kind: "drawing" }>) {
  if (mediaFor(doc, drawing.relId) || !drawing.xml.includes("drawingml/2006/diagram")) {
    return null
  }
  const data = relatedPart(doc, "/word/document.xml", diagramDataRelId(drawing.xml))
  if (!data) {
    return null
  }
  const shown = relatedPart(doc, "/word/document.xml", diagramDrawingRelId(decodeXml(data.data)))
  const theme = doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
  return shown
    ? renderDiagramDrawing(
        decodeXml(shown.data),
        theme ? decodeXml(theme.data) : null,
        drawing.cx ?? 5486400,
        drawing.cy ?? 3200400,
      )
    : null
}

/**
 * A shape Word drew (21.35), shown as the app's own shape: a picture carrying the shape object, which opens as an
 * editable shape with Word's preset, size, place, fill and outline. A shape the app has no preset for, or a text
 * box, stays whole and shows its text.
 */
function shapePictureHtml(run: Run, ctx: Projection) {
  const drawings = run.content.filter((item) => item.kind === "drawing")
  const drawing = drawings.length === 1 ? drawings[0] : undefined
  if (drawing?.kind !== "drawing" || mediaFor(ctx.doc, drawing.relId)) {
    return null
  }
  // A floating shape opens as a block before its paragraph and goes back to its place among the text on saving; one
  // in line with text is drawn there as a picture of the shape (`linePicture`, a thesis's grey placeholder boxes
  // over their figure titles) and saved as the drawing it was read from.
  const theme = ctx.doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
  const shape = readWordShape(drawing.xml, theme ? decodeXml(theme.data) : null)
  // A picture of a shape cannot show its words: a shape holding text in a line keeps showing its text.
  if (!shape || (ctx.textParagraph && !drawing.layout && shape.text.trim())) {
    return null
  }
  const width = Math.max(1, Math.round((drawing.cx ?? 0) / EMU_PER_PX))
  const height = Math.max(1, Math.round((drawing.cy ?? 0) / EMU_PER_PX))
  const figure = {
    type: "figure",
    attrs: {
      kind: "shape",
      variant: shape.variant,
      points: shape.points,
      geometry: shape.geometry,
      adjust: shape.adjust,
      fill: shape.fill === "none" ? "transparent" : shape.fill,
      stroke: shape.stroke === "none" ? "transparent" : shape.stroke,
      strokeWidth: shape.strokeWidth,
      text: shape.text,
      textColor: shape.textColor,
      textFont: shape.textFont,
      textSize: shape.textSize,
      textBold: shape.textBold,
      textItalic: shape.textItalic,
      textUnderline: shape.textUnderline,
      textHighlight: shape.textHighlight,
      textAlign: shape.textAlign,
      textOutline: shape.textOutline,
      textEffect: shape.textEffect,
      textFill: shape.textFill,
      strokeDash: shape.dash,
      fillGradient: shape.gradient,
      shadow: shape.shadow,
      glow: shape.glow,
      softEdge: shape.softEdge,
      reflection: shape.reflection,
      wordShape: wordShapeMark(shape),
      width,
      height,
      alt: drawing.name && !/^[A-Za-z ]+ \d+$/.test(drawing.name) ? drawing.name : "",
    },
    shown: [width, height],
  }
  const outline = shape.points || geometryPoints(figure.attrs, width, height)
  // In line with text it stays a picture, so the picture is the shape as Word draws it; a block opens as the shape.
  const drawn = ctx.textParagraph && !drawing.layout ? shapePictureSvg(figure.attrs, width, height) : null
  const svg =
    drawn ??
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${outline ? "0 0 100 100" : "0 0 80 56"}" width="${width}" height="${height}" ` +
      `preserveAspectRatio="none">${outline ? pointsMarkup(shape.variant, outline) : shapeMarkup(shape.variant)}</svg>`
  const picture: MediaPart = {
    relId: "",
    type: "",
    target: "",
    name: "",
    contentType: "image/svg+xml",
    data: new TextEncoder().encode(svg),
  }
  const layout = drawing.layout
    ? floatingLayout(drawing.layout, drawing.cx, ctx.section ?? ctx.doc.section, drawing.cy)
    : null
  return imageHtml(
    picture,
    drawing.cx,
    drawing.cy,
    drawing.description ?? drawing.name,
    run.key,
    layout,
    drawing.rot,
    encodeObjectJson(figure),
  )
}

/** The chains of linked boxes in a document: the ids its `wps:linkedTxbx` name. */
const linkedChains = new WeakMap<WordDocument, Set<number>>()
/** The chains whose first box has been shown, per projection: a chain has one first box. */
const shownChains = new WeakMap<Projection, Set<number>>()

function chainIdsOf(doc: WordDocument) {
  let ids = linkedChains.get(doc)
  if (!ids) {
    ids = new Set(
      [...JSON.stringify(doc.blocks).matchAll(/linkedTxbx\b[^>]*?\bid=\\"(\d+)\\"/g)].map((match) => Number(match[1])),
    )
    linkedChains.set(doc, ids)
  }
  return ids
}

const ALIGN_OF_JC: Record<string, string> = { center: "center", right: "right", end: "right", both: "justify" }

/** The body's blocks as editor HTML (`blocksToHtml`, given by the projection), for a text box's paragraphs. */
let boxBlocksHtml: ((blocks: Paragraph[], ctx: Projection) => string) | null = null

export function setBoxBlocksHtml(show: (blocks: Paragraph[], ctx: Projection) => string) {
  boxBlocksHtml = show
}

/**
 * A text box's paragraphs as the body's are shown: each with its own spacing, indent, style and list numbering. The
 * state of the paragraph the box sits in is kept around them.
 */
function boxParagraphsHtml(paragraphs: Paragraph[], ctx: Projection) {
  if (!boxBlocksHtml) {
    return paragraphs.map((paragraph) => `<p>${inlinesHtml(paragraph.inlines, ctx)}</p>`).join("")
  }
  const { textParagraph, paragraphStyleId, halfSpaces, section } = ctx
  try {
    return boxBlocksHtml(paragraphs, ctx)
  } finally {
    Object.assign(ctx, { textParagraph, paragraphStyleId, halfSpaces, section })
  }
}

/**
 * A Word text box, shown as the app's own: a picture carrying the text box, which opens as one with Word's text
 * (as HTML, read into the box when it is restored), formatting, size and place. A box later in a chain of linked
 * boxes opens empty, in its chain; the chain's text, in its first box, flows on into it.
 */
function textBoxPictureHtml(run: Run, ctx: Projection) {
  const drawings = run.content.filter((item) => item.kind === "drawing")
  const drawing = drawings.length === 1 ? drawings[0] : undefined
  if (drawing?.kind !== "drawing" || !drawing.boxParagraphs || mediaFor(ctx.doc, drawing.relId)) {
    return null
  }
  // A box in line with text would split its paragraph: the app's text boxes always float.
  if (ctx.textParagraph && !drawing.layout) {
    return null
  }
  const theme = ctx.doc.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
  const box = readWordTextBox(drawing.xml, theme ? decodeXml(theme.data) : null)
  if (!box) {
    return null
  }
  const shown = shownChains.get(ctx) ?? new Set<number>()
  shownChains.set(ctx, shown)
  const head = !box.linked && chainIdsOf(ctx.doc).has(box.txbxId) && !shown.has(box.txbxId)
  if (head) {
    shown.add(box.txbxId)
  }
  const link = box.linked ?? (head ? { id: box.txbxId, seq: 0 } : null)
  const paragraphs = drawing.boxParagraphs
  const html = box.linked ? "" : boxParagraphsHtml(paragraphs, ctx)
  const width = Math.max(1, Math.round((drawing.cx ?? 0) / EMU_PER_PX))
  const height = Math.max(1, Math.round((drawing.cy ?? 0) / EMU_PER_PX))
  const textBox = {
    type: "textBox",
    attrs: {
      ...box.attrs,
      width,
      // Resize shape to fit text: as high as the text, as the app's own boxes are by default.
      height: box.autoFit && !link ? 0 : height,
      fixedHeight: !box.autoFit && !link,
      // Each paragraph keeps its own alignment and indent.
      textAlign: null,
      indentLeft: 0,
      indentFirst: 0,
      linkId: link ? `word-${link.id}` : "",
      linkSeq: link?.seq ?? 0,
      alt: drawing.name && !/^[A-Za-z ]+ \d+$/.test(drawing.name) ? drawing.name : "",
    },
    html,
    fromWord: true,
    shown: [width, height],
  }
  const fill = /^#[0-9a-f]{6}$/i.test(String(box.attrs.fill)) ? String(box.attrs.fill) : "none"
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<rect width="100%" height="100%" fill="${fill}"/></svg>`
  const picture: MediaPart = {
    relId: "",
    type: "",
    target: "",
    name: "",
    contentType: "image/svg+xml",
    data: new TextEncoder().encode(svg),
  }
  const layout = drawing.layout
    ? floatingLayout(drawing.layout, drawing.cx, ctx.section ?? ctx.doc.section, drawing.cy)
    : null
  return imageHtml(
    picture,
    drawing.cx,
    drawing.cy,
    drawing.description ?? drawing.name,
    run.key,
    layout,
    drawing.rot,
    encodeObjectJson(textBox),
  )
}

/** A Word equation as the editor's equation: its LaTeX to edit, with Word's markup kept for saving it unchanged. */
function equationHtml(xml: string) {
  const read = isOmml(xml) ? ommlToTex(xml) : null
  if (!read || !read.tex) {
    return null
  }
  const tex = escapeHtml(read.tex)
  const display = read.display ? ' data-display="1"' : ""
  return `<span data-equation="" data-tex="${tex}"${display} data-omml="${escapeHtml(xml)}" data-omml-tex="${tex}"></span>`
}

/**
 * A field: SEQ, REF and PAGEREF become the editor's own field (captions and cross-references it can renumber),
 * keeping the markup they were read from; any other field is kept whole as an atom.
 */
function fieldHtml(field: Inline[]) {
  const nested = nestedFieldCode(field)
  const merge = isMergeField(nested)
  const instr = merge ? nested : fieldInstruction(field).replace(/\s+/g, " ").trim()
  if (!merge && !isAppField(instr)) {
    return atomHtml("field", field, fieldText(field))
  }
  const text = visibleText(field)
  const attrs = [
    "data-word-field",
    `data-instr="${escapeHtml(instr)}"`,
    `data-result="${escapeHtml(text)}"`,
    `data-source="${escapeHtml(JSON.stringify(field))}"`,
    `data-read="${escapeHtml(text)}"`,
    `data-read-instr="${escapeHtml(instr)}"`,
  ]
  return `<span ${attrs.join(" ")}>${escapeHtml(text)}</span>`
}

/**
 * Word's citation: a CITATION field in a citation content control. It becomes the editor's field (its result follows
 * the document's sources and style) and keeps the control as written, saved as read while unchanged.
 */
function citationHtml(inline: Extract<Inline, { kind: "raw" }>) {
  const xml = inline.xml
  const properties = /<(?:\w+:)?sdtPr\b[\s\S]*?<\/(?:\w+:)?sdtPr>/.exec(xml)?.[0] ?? ""
  if (!/^<(?:\w+:)?sdt\b/.test(xml) || !/<(?:\w+:)?citation\s*\/>/.test(properties)) {
    return null
  }
  const instr = [...xml.matchAll(/<(?:\w+:)?instrText\b[^>]*>([^<]*)<\/(?:\w+:)?instrText>/g)]
    .map((match) =>
      (match[1] ?? "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&"),
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
  if (!/^CITATION\b/i.test(instr)) {
    return null
  }
  const text = inline.text
  const attrs = [
    "data-word-field",
    `data-instr="${escapeHtml(instr)}"`,
    `data-result="${escapeHtml(text)}"`,
    `data-source="${escapeHtml(JSON.stringify([inline]))}"`,
    `data-read="${escapeHtml(text)}"`,
    `data-read-instr="${escapeHtml(instr)}"`,
  ]
  return `<span ${attrs.join(" ")}>${escapeHtml(text)}</span>`
}

function atomHtml(role: string, payload: unknown, text: string, extra: Record<string, string> = {}) {
  const tag = role === "note" ? "sup" : "span"
  const attrs = [
    "data-word-inline",
    `data-role="${role}"`,
    `data-payload="${escapeHtml(JSON.stringify(payload))}"`,
    `data-text="${escapeHtml(text)}"`,
    ...Object.entries(extra).map(([name, value]) => `${name}="${escapeHtml(value)}"`),
  ]
  const page = role === "field" ? pageFieldOf(payload) : ""
  if (page) {
    attrs.push(`data-page-field="${page}"`)
  }
  const ref = role === "field" ? styleRefOf(fieldInstructionOf(payload)) : null
  if (ref) {
    attrs.push(`data-style-ref="${escapeHtml(styleRefKey(ref))}"`)
  }
  return `<${tag} ${attrs.join(" ")}>${escapeHtml(text)}</${tag}>`
}

/** A field's instruction from its payload: a simple field's, or a complex field's instruction runs joined. */
export function fieldInstructionOf(payload: unknown) {
  let instr = ""
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit)
    } else if (value && typeof value === "object") {
      const item = value as { kind?: string; instr?: string; text?: string; content?: unknown; inlines?: unknown }
      if (item.kind === "simpleField" && typeof item.instr === "string") {
        instr += item.instr
        return
      }
      if (item.kind === "instrText" && typeof item.text === "string") {
        instr += item.text
      }
      visit(item.content)
    }
  }
  visit(payload)
  return instr
}

/** `page` or `pages` for a PAGE or NUMPAGES field (simple or complex), else nothing. */
function pageFieldOf(payload: unknown) {
  const match = /"(?:instr|text)":"\s*(NUMPAGES|PAGE)\b/.exec(JSON.stringify(payload))
  return match ? (match[1] === "PAGE" ? "page" : "pages") : ""
}

/** A block content control or display equation, kept whole. */
export function blockAtomHtml(block: Block, text: string, shown = "") {
  const attrs = [
    "data-word-block",
    `data-role="raw"`,
    `data-payload="${escapeHtml(JSON.stringify(block))}"`,
    `data-text="${escapeHtml(text)}"`,
    // The content drawn as the body's paragraphs are (`WordBlock`); the payload above is what is saved.
    ...(shown ? [`data-shown="${escapeHtml(shown)}"`] : []),
  ]
  return `<div ${attrs.join(" ")}>${text
    .split("\n")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("")}</div>`
}

/**
 * What a field shows: its result as last saved, except a DATE or TIME field, which Word updates whenever the document
 * opens (`field-date.ts`).
 */
function fieldText(inlines: Inline[]) {
  return dateFieldResult(fieldInstruction(inlines)) ?? visibleText(inlines)
}

/** A field's own instruction: a simple field's w:instr, or a complex field's w:instrText before its separator. */
/**
 * A field's whole code as Word shows it with Alt+F9: fields inside it in braces ({ MERGEFIELD City }), line breaks
 * (Word's w:cr in an Address Block's format) as new lines. Spaces are tidied but the lines are kept.
 */
function nestedFieldCode(inlines: Inline[]) {
  const first = inlines[0]
  if (first?.kind === "simpleField") {
    return first.instr.replace(/[ \t]+/g, " ").trim()
  }
  let depth = 0
  const inCode: boolean[] = []
  let text = ""
  for (const inline of inlines) {
    if (inline.kind !== "run") {
      continue
    }
    for (const content of inline.content) {
      if (content.kind === "fldChar") {
        if (content.fieldType === "begin") {
          depth += 1
          inCode[depth] = true
          if (depth > 1 && inCode[depth - 1]) {
            text += "{ "
          }
        } else if (content.fieldType === "separate") {
          inCode[depth] = false
        } else {
          if (depth > 1 && inCode[depth - 1]) {
            text += " }"
          }
          depth = Math.max(0, depth - 1)
        }
      } else if (depth > 0 && inCode.slice(1, depth + 1).every(Boolean)) {
        if (content.kind === "instrText") {
          text += content.text
        } else if (content.kind === "break") {
          text += "\n"
        }
      }
    }
  }
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " "))
    .join("\n")
    .trim()
}

function fieldInstruction(inlines: Inline[]) {
  const first = inlines[0]
  if (first?.kind === "simpleField") {
    return first.instr
  }
  let depth = 0
  let code = true
  let text = ""
  for (const inline of inlines) {
    if (inline.kind !== "run") {
      continue
    }
    for (const content of inline.content) {
      if (content.kind === "fldChar") {
        depth += content.fieldType === "begin" ? 1 : content.fieldType === "end" ? -1 : 0
        if (content.fieldType === "separate" && depth === 1) {
          code = false
        }
      } else if (content.kind === "instrText" && depth === 1 && code) {
        text += content.text
      }
    }
  }
  return text
}

/**
 * The runs of a field's code up to its separator: the begin mark, the code, and any field inside it (in braces) as a
 * field of its own, without a result, which Word works out on update. A new line is Word's w:cr.
 */
function complexFieldCode(instr: string): Inline[] {
  const runs: Inline[] = [{ kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "begin" }] }]
  let text = " "
  const flush = () => {
    if (text) {
      runs.push({ kind: "run", rPr: {}, content: [{ kind: "instrText", text }] })
      text = ""
    }
  }
  for (const char of instr) {
    if (char === "{") {
      flush()
      runs.push({ kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "begin" }] })
    } else if (char === "}") {
      flush()
      runs.push({ kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "end" }] })
    } else if (char === "\n") {
      flush()
      runs.push({ kind: "run", rPr: {}, content: [{ kind: "raw", xml: "<w:cr/>", text: "" }] })
    } else {
      text += char
    }
  }
  text += " "
  flush()
  return runs
}

/** Text a reader sees: field results without their codes, deleted text left out. */
export function visibleText(inlines: Inline[]) {
  let text = ""
  let depth = 0
  const inCode: boolean[] = []
  const visit = (inline: Inline) => {
    if (inline.kind === "run") {
      for (const content of inline.content) {
        if (content.kind === "fldChar") {
          if (content.fieldType === "begin") {
            depth += 1
            inCode[depth] = true
          } else if (content.fieldType === "separate") {
            inCode[depth] = false
          } else {
            depth = Math.max(0, depth - 1)
          }
        } else if (content.kind === "text" && !(depth > 0 && inCode[depth])) {
          text += content.text
        } else if (content.kind === "tab" && !(depth > 0 && inCode[depth])) {
          text += "\t"
        } else if (content.kind === "raw" && !(depth > 0 && inCode[depth])) {
          text += content.text
        }
      }
      return
    }
    if (inline.kind === "hyperlink" || inline.kind === "ins" || inline.kind === "simpleField") {
      inline.inlines.forEach(visit)
    } else if (inline.kind === "raw") {
      text += inline.text
    }
  }
  inlines.forEach(visit)
  return text
}

/** The embedded Excel worksheet a w:object holds, read into a grid when the file opened. */
export function sheetOf(doc: WordDocument, xml: string) {
  const relId = xml.startsWith("<w:object") ? excelObjectRelId(xml) : null
  return relId ? doc.sheets?.find((item) => item.relId === relId) : undefined
}

export function mediaFor(doc: WordDocument, relId: string | undefined) {
  return relId ? doc.media?.find((item) => item.relId === relId) : undefined
}

/** A floating picture as the editor places it: its wrap, and where it sits from its paragraph or the margins. */
export type FloatingLayout = {
  wrap: "square" | "tight" | "through" | "topBottom" | "behind" | "front"
  x: number
  dy: number
  relative: "paragraph" | "margin"
  z: number
  /** Layout > Text Wrapping: the sides text flows on, and the distances from text in pixels. */
  side?: "both" | "left" | "right" | "largest"
  dist?: { t: number; b: number; l: number; r: number }
  allowOverlap?: boolean
  locked?: boolean
  /** The alignment the place was set by, kept while the object is still there, and what x is measured from. */
  alignH?: string
  alignV?: string
  fromH?: "margin" | "page"
  /** Tight and Through: the wrap outline as "x,y x,y …" in Word's 21600 box, and whether it was edited. */
  wrapPoints?: string
  wrapEdited?: boolean
}

const SIDE_FROM_WORD: Record<string, NonNullable<FloatingLayout["side"]>> = {
  bothSides: "both",
  left: "left",
  right: "right",
  largest: "largest",
}

const SIDE_TO_WORD: Record<NonNullable<FloatingLayout["side"]>, string> = {
  both: "bothSides",
  left: "left",
  right: "right",
  largest: "largest",
}

/** The page's size and margins in pixels, from the section (Letter with 1" margins when it says nothing). */
function pageBox(section: SectionProps | null | undefined) {
  const pageWidth = (section?.pageWidth ?? 12240) * PX_PER_TWIP
  const pageHeight = (section?.pageHeight ?? 15840) * PX_PER_TWIP
  const marginLeft = (section?.marginLeft ?? 1440) * PX_PER_TWIP
  const marginTop = (section?.marginTop ?? 1440) * PX_PER_TWIP
  return {
    pageWidth,
    marginLeft,
    marginTop,
    contentWidth: pageWidth - marginLeft - (section?.marginRight ?? 1440) * PX_PER_TWIP,
    contentHeight: pageHeight - marginTop - (section?.marginBottom ?? 1440) * PX_PER_TWIP,
  }
}

/** x from the left margin of an object `width` wide aligned across the page or the margins. */
function alignedX(align: string, onPage: boolean, width: number, section: SectionProps | null | undefined) {
  const box = pageBox(section)
  const across = onPage ? box.pageWidth : box.contentWidth
  const x = align === "center" ? (across - width) / 2 : align === "right" || align === "outside" ? across - width : 0
  return onPage ? x - box.marginLeft : x
}

/** y from the top margin of an object `height` high aligned between the margins. */
function alignedY(align: string, height: number, section: SectionProps | null | undefined) {
  const box = pageBox(section)
  return align === "center"
    ? (box.contentHeight - height) / 2
    : align === "bottom" || align === "outside"
      ? box.contentHeight - height
      : 0
}

const PX_PER_TWIP = 1 / 15

/**
 * Word's anchor in the editor's terms. Across, the picture sits from the left margin; down, it moves with its
 * paragraph, offset from the paragraph's top, or from the top margin of the page the paragraph is on.
 */
export function floatingLayout(
  layout: DrawingLayout,
  cx: number | undefined,
  section: SectionProps | null | undefined,
  cy?: number,
): FloatingLayout {
  const width = (cx ?? 0) / EMU_PER_PX
  const height = (cy ?? 0) / EMU_PER_PX
  const box = pageBox(section)
  const onPage = layout.h.from === "page"
  let x = (layout.h.offset ?? 0) / EMU_PER_PX
  if (layout.h.align) {
    x = alignedX(layout.h.align, onPage, width, section)
  } else if (onPage) {
    x -= box.marginLeft
  }
  const fromParagraph = layout.v.from === "paragraph" || layout.v.from === "line"
  let dy = (layout.v.offset ?? 0) / EMU_PER_PX
  if (layout.v.align) {
    dy = layout.v.from === "margin" ? alignedY(layout.v.align, height, section) : 0
  } else if (layout.v.from === "page") {
    dy -= box.marginTop
  }
  const result: FloatingLayout = {
    wrap: layout.wrap === "none" ? (layout.behind ? "behind" : "front") : layout.wrap,
    x: Math.round(x),
    // From the page's top edge at the least: an object Word places above the top margin stays there.
    dy: Math.round(fromParagraph ? dy : Math.max(-box.marginTop, dy)),
    relative: fromParagraph ? "paragraph" : "margin",
    z: Math.max(1, Math.min(9999, layout.z ?? 1)),
  }
  if (layout.wrapText && SIDE_FROM_WORD[layout.wrapText]) {
    result.side = SIDE_FROM_WORD[layout.wrapText]
  }
  if (layout.dist) {
    const px = (emu: number) => Math.round(emu / EMU_PER_PX)
    result.dist = { t: px(layout.dist.t), b: px(layout.dist.b), l: px(layout.dist.l), r: px(layout.dist.r) }
  }
  if (layout.allowOverlap !== undefined) {
    result.allowOverlap = layout.allowOverlap
  }
  if (layout.locked !== undefined) {
    result.locked = layout.locked
  }
  if (layout.h.align && (layout.h.from === "margin" || layout.h.from === "page" || layout.h.from === "column")) {
    result.alignH = layout.h.align
  }
  if (layout.v.align && layout.v.from === "margin") {
    result.alignV = layout.v.align
  }
  if (onPage) {
    result.fromH = "page"
  }
  if (layout.polygon && (layout.wrap === "tight" || layout.wrap === "through")) {
    // Word closes the outline back to its start; the editor keeps each point once.
    const points = layout.polygon.points
    const [first, last] = [points[0]!, points[points.length - 1]!]
    const open = points.length > 3 && first[0] === last[0] && first[1] === last[1] ? points.slice(0, -1) : points
    result.wrapPoints = open.map(([px, py]) => `${px},${py}`).join(" ")
    result.wrapEdited = layout.polygon.edited
  }
  return result
}

function imageHtml(
  media: MediaPart,
  cx: number | undefined,
  cy: number | undefined,
  /** The alt text: Word's descr, else the picture's name. */
  name?: string,
  key?: string,
  layout?: FloatingLayout | null,
  rot?: number,
  object?: string,
  crop?: { l: number; t: number; r: number; b: number },
  geometry?: string,
  flip?: { flipH?: boolean; flipV?: boolean },
  /** The picture's formatting as Word wrote it (`readPictureLook`). */
  look: Record<string, string | number> = {},
) {
  const mime = media.contentType || "image/png"
  const kept = object && /^[A-Za-z0-9+/=]+$/.test(object) ? ` data-inkspire-object="${object}"` : ""
  const degrees = rotationDegrees(rot)
  const rotate = degrees ? ` data-rotate="${degrees}"` : ""
  const width = cx ? ` width="${Math.max(1, Math.round(cx / EMU_PER_PX))}"` : ""
  const height = cy ? ` height="${Math.max(1, Math.round(cy / EMU_PER_PX))}"` : ""
  const alt = name ? ` alt="${escapeHtml(name)}"` : ""
  const anchor = key ? ` data-docx="${key}"` : ""
  const floating = layout ? floatingHtml(layout) : ""
  const percent = (value: number) => Math.round(value / 10) / 100
  const cropped = crop
    ? (["l", "t", "r", "b"] as const)
        .filter((side) => crop[side])
        .map((side) => ` data-crop-${side}="${percent(crop[side])}"`)
        .join("")
    : ""
  const frame = frameOfPreset(geometry)
  const shaped = frame ? ` data-frame="${escapeHtml(frame)}"` : ""
  const flipped = `${flip?.flipH ? ' data-flip-h="1"' : ""}${flip?.flipV ? ' data-flip-v="1"' : ""}`
  return `<img src="data:${mime};base64,${encodeBase64(media.data)}"${width}${height}${alt}${anchor}${floating}${rotate}${cropped}${shaped}${flipped}${pictureLookHtml(look)}${kept}>`
}

/**
 * A captioned figure's picture (`boxCaption`): its caption as paragraphs in their Word styles, drawn under the
 * picture in the frame, and the picture's own height, the rest of the frame being the caption's.
 */
function withCaption(html: string, caption: { paragraphs: Paragraph[]; pictureCy: number }, ctx: Projection) {
  // The document's default tab stops, in px, for a tab between the frame's pictures (`paintCaption`).
  const step = ` data-tab-step="${Math.round(((ctx.doc.settings.defaultTabStop ?? 720) / 15) * 100) / 100}"`
  const paragraphs = caption.paragraphs
    .map((paragraph) => {
      const style = paragraph.styleId ? ` data-word-style="${escapeHtml(paragraph.styleId)}"` : ""
      const spacing = paragraph.pPr.spacing
      const css = [
        spacing?.before !== undefined ? `margin-top: ${spacing.before / 20}pt` : "",
        spacing?.after !== undefined ? `margin-bottom: ${spacing.after / 20}pt` : "",
        ALIGN_OF_JC[paragraph.pPr.jc ?? ""] ? `text-align: ${ALIGN_OF_JC[paragraph.pPr.jc ?? ""]}` : "",
      ].filter(Boolean)
      return `<p${style}${css.length > 0 ? ` style="${css.join("; ")}"` : ""}${step}>${inlinesHtml(paragraph.inlines, ctx)}</p>`
    })
    .join("")
  // No picture height: the paragraphs hold the frame's pictures and are drawn in its place (`paintCaption`).
  const at = caption.pictureCy ? Math.max(1, Math.round(caption.pictureCy / EMU_PER_PX)) : 0
  return html.replace(/>$/, ` data-caption="${escapeHtml(paragraphs)}" data-caption-at="${at}">`)
}

/** The data attributes the editor reads a floating object's layout from. */
function floatingHtml(layout: FloatingLayout) {
  let html =
    ` data-wrap="${layout.wrap}" data-anchoring="move" data-x="${layout.x}" data-dy="${layout.dy}"` +
    ` data-relative="${layout.relative}" data-z="${layout.z}"`
  if (layout.side && layout.side !== "both") {
    html += ` data-wrap-side="${layout.side}"`
  }
  if (layout.dist) {
    html +=
      ` data-dist-t="${layout.dist.t}" data-dist-b="${layout.dist.b}"` +
      ` data-dist-l="${layout.dist.l}" data-dist-r="${layout.dist.r}"`
  }
  if (layout.allowOverlap === false) {
    html += ` data-allow-overlap="0"`
  }
  if (layout.locked) {
    html += ` data-lock-anchor="1"`
  }
  if (layout.alignH) {
    html += ` data-align-h="${escapeHtml(layout.alignH)}"`
  }
  if (layout.alignV) {
    html += ` data-align-v="${escapeHtml(layout.alignV)}"`
  }
  if (layout.fromH === "page") {
    html += ` data-from-h="page"`
  }
  if (layout.wrapPoints) {
    html += ` data-wrap-points="${layout.wrapPoints}"${layout.wrapEdited ? ` data-wrap-edited="1"` : ""}`
  }
  return html
}

/** The editor's angle (degrees, -180 to 180) for Word's a:xfrm rot (60000ths of a degree, clockwise). */
export function rotationDegrees(rot: number | undefined) {
  if (!rot) {
    return 0
  }
  const degrees = Math.round(((((rot / 60000) % 360) + 360) % 360) * 100) / 100
  return degrees > 180 ? degrees - 360 : degrees
}

/** Word's a:xfrm rot for the editor's angle. */
export function rotationRot(degrees: number) {
  return Math.round((((degrees % 360) + 360) % 360) * 60000) % 21600000
}

function wrapText(text: string, props: RunProperties, theme: ThemeFonts) {
  let html = text
  if (props.b) {
    html = `<strong>${html}</strong>`
  }
  if (props.i) {
    html = `<em>${html}</em>`
  }
  if (props.u && props.u.value !== "none") {
    html = `<u${underlineAttributes(props.u)}>${html}</u>`
  }
  if (props.strike || props.dstrike) {
    html = `<s>${html}</s>`
  }
  if (props.vertAlign === "subscript") {
    html = `<sub>${html}</sub>`
  }
  if (props.vertAlign === "superscript") {
    html = `<sup>${html}</sup>`
  }
  const style = runStyle(props, theme)
  if (style) {
    html = `<span style="${style}">${html}</span>`
  }
  const highlight = highlightHex(props)
  if (highlight) {
    html = `<mark data-color="${highlight}" style="background-color: ${highlight}; color: inherit">${html}</mark>`
  }
  const box = textBoxOfRun(props)
  if (box) {
    const attributes = Object.entries(textBoxAttributes(box))
      .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
      .join(" ")
    html = `<span ${attributes}>${html}</span>`
  }
  // The run's language and "Do not check spelling or grammar", for the spell checker and the Language dialog.
  if (props.lang?.val || props.noProof) {
    const lang = props.lang?.val ? ` data-lang="${escapeHtml(props.lang.val)}"` : ""
    html = `<span data-proofing${lang}${props.noProof ? " data-no-proof" : ""}>${html}</span>`
  }
  return html
}

/** A run's w:highlight as the editor's highlight colour; none for "none" and for no highlight. */
function highlightHex(props: RunProperties) {
  return props.highlight && props.highlight !== "none" ? WORD_HIGHLIGHTS[props.highlight] : undefined
}

/** Word's highlight name for the editor's highlight colour, if it is one of Word's. */
function highlightName(hex: string): RunProperties["highlight"] | undefined {
  const value = hex.toLowerCase()
  return Object.keys(WORD_HIGHLIGHTS).find((name) => WORD_HIGHLIGHTS[name] === value) as
    RunProperties["highlight"] | undefined
}

function runStyle(props: RunProperties, theme: ThemeFonts) {
  const rules: string[] = []
  if (props.color && props.color !== "auto") {
    rules.push(`color: #${props.color}`)
  }
  const font = fontOf(props.rFonts, theme)
  if (font) {
    rules.push(`font-family: ${fontStack(font)}`)
  }
  if (props.sz) {
    rules.push(`font-size: ${props.sz / 2}pt`)
  }
  return rules.join("; ")
}

function romanNumeral(value: number) {
  const numerals: [number, string][] = [
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ]
  let rest = value
  let text = ""
  for (const [amount, symbol] of numerals) {
    while (rest >= amount) {
      text += symbol
      rest -= amount
    }
  }
  return text
}

// ---------------------------------------------------------------------------------------------------------------
// Editor → Word
// ---------------------------------------------------------------------------------------------------------------

const NO_THEME_FONTS: ThemeFonts = {
  majorLatin: "",
  minorLatin: "",
  majorEastAsia: "",
  minorEastAsia: "",
  majorBidi: "",
  minorBidi: "",
  colors: {},
}

/** Run properties the editor shows. Everything else on a run is carried from its source. */
type VisibleRun = {
  b: boolean
  i: boolean
  /** The underline type and colour, or "" for none. */
  u: string
  strike: boolean
  vertAlign: string
  color: string
  font: string
  sz: number
  /** The box and shading (Borders and Shading > Apply to Text), as the editor draws them. */
  box: string
  /** The highlight colour (hex), or "". */
  highlight: string
  /** The run's language (w:lang w:val), or "". */
  lang: string
  noProof: boolean
}

function visibleRun(props: RunProperties, theme: ThemeFonts): VisibleRun {
  return {
    b: props.b === true,
    i: props.i === true,
    u: props.u && props.u.value !== "none" ? `${props.u.value}|${props.u.color ?? ""}`.toUpperCase() : "",
    strike: props.strike === true || props.dstrike === true,
    vertAlign: props.vertAlign === "subscript" || props.vertAlign === "superscript" ? props.vertAlign : "",
    color: props.color && props.color !== "auto" ? props.color.toUpperCase() : "",
    font: fontOf(props.rFonts, theme) || "",
    sz: props.sz ?? 0,
    box: JSON.stringify(textBoxOfRun(props)),
    highlight: highlightHex(props) ?? "",
    lang: props.lang?.val ?? "",
    noProof: props.noProof === true,
  }
}

/**
 * Run properties for edited text: the source run's properties with only the visible ones the user changed
 * applied, so character styles, language, and tracked formatting changes survive.
 */
export function runPropertiesFromEdit(
  edited: RunProperties,
  source: RunProperties | undefined,
  theme: ThemeFonts = NO_THEME_FONTS,
): RunProperties {
  if (!source) {
    return edited
  }
  const base = structuredClone(source)
  const before = visibleRun(source, theme)
  const after = visibleRun(edited, theme)
  if (after.b !== before.b) {
    base.b = after.b || undefined
  }
  if (after.i !== before.i) {
    base.i = after.i || undefined
  }
  if (after.u !== before.u) {
    // The type and colour chosen; a colour Word had kept as a theme colour goes with a new one.
    base.u = after.u ? edited.u : source.u?.value === "none" ? source.u : undefined
  }
  if (after.strike !== before.strike) {
    base.strike = after.strike || undefined
    base.dstrike = undefined
  }
  if (after.vertAlign !== before.vertAlign) {
    base.vertAlign = (after.vertAlign || undefined) as RunProperties["vertAlign"]
  }
  if (after.color !== before.color) {
    base.color = after.color || undefined
    base.colorTheme = undefined
  }
  if (after.font !== before.font) {
    // A theme font overrides the explicit name in Word, so a chosen font replaces it.
    const fonts = {
      ...base.rFonts,
      ascii: after.font || undefined,
      hAnsi: after.font || undefined,
      asciiTheme: undefined,
      hAnsiTheme: undefined,
    }
    base.rFonts = Object.values(fonts).some((value) => value !== undefined) ? fonts : undefined
  }
  if (after.sz !== before.sz) {
    base.sz = after.sz || undefined
    base.szCs = after.sz || undefined
  }
  if (after.box !== before.box) {
    base.bdr = edited.bdr
    base.shd = edited.shd
  }
  if (after.highlight !== before.highlight) {
    base.highlight = edited.highlight
  }
  if (after.lang !== before.lang) {
    // The Language dialog sets the run's language; East Asian and complex script languages stay as they were.
    const lang = { ...base.lang, val: after.lang || undefined }
    base.lang = lang.val || lang.eastAsia || lang.bidi ? lang : undefined
  }
  if (after.noProof !== before.noProof) {
    base.noProof = after.noProof || undefined
  }
  return Object.fromEntries(Object.entries(base).filter(([, value]) => value !== undefined)) as RunProperties
}

type RevisionKey = { kind: "ins" | "del" | "rPr"; id: string; author: string; date: string }

/** One inline from the editor, with the annotations that decide how it is grouped. */
type Piece = { inline: Inline; link?: string; linkTitle?: string; revision?: RevisionKey; comments: string[] }

/** Comments found while saving, by editor id, in document order. */
export type EditorComment = CommentView

/** State shared by every paragraph while editor JSON is turned back into WordprocessingML. */
export type InlineBuild = {
  media: MediaPart[]
  picture: number
  runs: Map<string, Run>
  /** The source hyperlink around each run, by run anchor; an unchanged link keeps its relationship and history. */
  links: Map<string, Hyperlink>
  comments: Map<string, EditorComment>
  /** Comment ids on each saved inline, for placing commentRangeStart/End afterwards. */
  tags: Map<Inline, string[]>
  revisionIds: Map<string, number>
  nextRevision: number
  theme?: ThemeFonts
  /** The body's last section, for reading a floating picture's position the way it was opened. */
  section?: SectionProps | null
  /** The section each opened drawing sits in, where it is not the last (`drawingSection`). */
  drawingSections?: Map<object, SectionProps | null>
  /** Part names already in the package (lower case), so a new chart's parts take free ones. */
  usedParts?: Set<string>
  /** The parts the reader keeps whole (a 3-D model's `.glb`), to carry a model into the app's own picture. */
  preserved?: PreservedPackage
  /** The opened document, whose relationship ids a new part keeps clear of (`newRelId`). */
  source?: WordDocument | null
  /** The editor's bookmarks written so far: the next free id and the names used (each written once). */
  bookmarks?: { next: number; names: Set<string> }
  /** Footnotes and endnotes made in the editor, in order, with the ids their references were given. */
  notes?: EditorNote[]
  /** The next free note id of each kind (after the opened document's own). */
  nextNote?: { footnote: number; endnote: number }
  /** Content controls made while saving (citations, the bibliography): their w:id is unique in the document. */
  controlIds?: number
  /** A text box's blocks (paragraphs and lists) as Word's paragraphs, written as the body's are. */
  boxBlocks?: (nodes: JsonNode[]) => Paragraph[]
}

/** A note made in the editor: its reference's id in the body and its text, written to footnotes or endnotes.xml. */
export type EditorNote = { kind: "footnote" | "endnote"; id: number; text: string; mark?: string }

/** Word's date pictures for the automatic date and time the editor offers. */

export function inlinesFromEditor(nodes: JsonNode[], build: InlineBuild): Inline[] {
  const pieces: Piece[] = []
  // The editor's bookmarks (a mark over the text) as Word's start and end markers, ids unique in the document.
  const bookmarks = (build.bookmarks ??= { next: 900000, names: new Set<string>() })
  const open = new Map<string, number>()
  const closeBookmarks = (keep: Set<string>, link?: string) => {
    for (const [name, id] of [...open]) {
      if (!keep.has(name)) {
        pieces.push({ inline: { kind: "bookmarkEnd", id }, link, comments: [] })
        open.delete(name)
      }
    }
  }
  for (const node of nodes) {
    const marks = node.marks ?? []
    const annotations = annotationsOf(marks, build)
    const names = new Set(
      marks
        .filter((mark) => mark.type === "bookmark" && mark.attrs?.id)
        .map((mark) => wordBookmarkName(String(mark.attrs?.id))),
    )
    closeBookmarks(names, annotations.link)
    for (const name of names) {
      if (!open.has(name) && !bookmarks.names.has(name)) {
        const id = bookmarks.next
        bookmarks.next += 1
        bookmarks.names.add(name)
        open.set(name, id)
        pieces.push({ inline: { kind: "bookmarkStart", id, name }, link: annotations.link, comments: [] })
      }
    }
    if (node.type === "text") {
      pieces.push({ inline: textRun(node.text ?? "", marks, annotations.revision, build), ...annotations })
      continue
    }
    if (node.type === "hardBreak" || node.type === "docTab") {
      const content: RunContent =
        node.type === "docTab" ? { kind: "tab" } : { kind: "break", breakType: "textWrapping" }
      pieces.push({ inline: contentRun(content, marks, build), ...annotations })
      continue
    }
    if (node.type === "image" || node.type === "linePicture") {
      // A picture among the line's text is Word's in-line drawing, as a picture alone on its line is.
      const run = imageRun(node.type === "image" ? node : { ...node, type: "image" }, build)
      if (run) {
        pieces.push({ inline: run, ...annotations })
      }
      continue
    }
    if (node.type === "dateField") {
      // An automatic date goes back as Word's DATE field, with the date it shows as its result.
      const format = dateFormat(node.attrs?.format)
      pieces.push({
        inline: {
          kind: "simpleField",
          instr: ` DATE \\@ "${DATE_PICTURES[format]}" `,
          inlines: [textRun(formatDate(format), marks, annotations.revision, build)],
        },
        ...annotations,
      })
      continue
    }
    if (node.type === "wordField") {
      const instr = String(node.attrs?.instr ?? "").trim()
      const result = String(node.attrs?.result ?? "")
      const source = String(node.attrs?.source ?? "")
      if (source && instr === node.attrs?.readInstr && result === node.attrs?.readResult) {
        // Unchanged since it was read: Word's own markup, simple or complex, goes back as it was.
        for (const inline of payloadInlines(source)) {
          pieces.push({
            inline,
            link: annotations.link,
            linkTitle: annotations.linkTitle,
            comments: annotations.comments,
          })
        }
      } else if (/^CITATION\b/i.test(instr)) {
        // A citation goes in Word's citation content control, as Word inserts it, so Word offers Edit Citation.
        build.controlIds = (build.controlIds ?? 0) + 1
        const runs: Inline[] = [
          { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "begin" }] },
          { kind: "run", rPr: {}, content: [{ kind: "instrText", text: ` ${instr} ` }] },
          { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "separate" }] },
          textRun(result, marks, undefined, build),
          { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "end" }] },
        ]
        const xml =
          `<w:sdt><w:sdtPr><w:id w:val="${0x51a0000 + build.controlIds}"/><w:citation/></w:sdtPr>` +
          `<w:sdtContent>${inlinesXml(runs)}</w:sdtContent></w:sdt>`
        pieces.push({ inline: { kind: "raw", xml, text: result }, ...annotations })
      } else if (/[\n{}]/.test(instr)) {
        // Fields inside it ({ MERGEFIELD City } in an IF) or line breaks (an Address Block's format): a complex
        // field, as Word writes them; a simple field's instruction can hold neither.
        const runs = complexFieldCode(instr)
        runs.push(
          { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "separate" }] },
          textRun(result, marks, annotations.revision, build),
          { kind: "run", rPr: {}, content: [{ kind: "fldChar", fieldType: "end" }] },
        )
        for (const inline of runs) {
          pieces.push({ inline, ...annotations })
        }
      } else {
        pieces.push({
          inline: {
            kind: "simpleField",
            instr: ` ${instr} `,
            inlines: [textRun(result, marks, annotations.revision, build)],
          },
          ...annotations,
        })
      }
      continue
    }
    if (node.type === "note") {
      // A note made in the editor: Word's reference mark in the body, its text in the notes part.
      const kind = node.attrs?.kind === "endnote" ? "endnote" : "footnote"
      const next = (build.nextNote ??= { footnote: 1, endnote: 1 })
      const id = next[kind]
      next[kind] += 1
      const mark = String(node.attrs?.mark ?? "")
      ;(build.notes ??= []).push({ kind, id, text: String(node.attrs?.text ?? ""), ...(mark ? { mark } : {}) })
      const reference = kind === "endnote" ? "endnoteReference" : "footnoteReference"
      // A custom mark follows the reference in the same run (w:customMarkFollows), as Word writes it.
      const run = contentRun({ kind: reference, id, ...(mark ? { customMarkFollows: true } : {}) }, marks, build)
      if (mark) {
        run.content.push({ kind: "text", text: mark })
      }
      run.rPr.rStyle = kind === "endnote" ? "EndnoteReference" : "FootnoteReference"
      pieces.push({ inline: run, ...annotations })
      continue
    }
    if (node.type === "equation") {
      const text = equationToText(String(node.attrs?.tex ?? ""), "unicode")
      pieces.push({ inline: { kind: "raw", xml: equationOmml(node.attrs), text }, ...annotations })
      continue
    }
    if (node.type === "wordInline") {
      for (const inline of payloadInlines(node.attrs?.payload)) {
        // A field inside a link (a table of contents' page number) stays inside it.
        pieces.push({
          inline,
          link: annotations.link,
          linkTitle: annotations.linkTitle,
          comments: annotations.comments,
        })
      }
      continue
    }
    for (const inline of inlinesFromEditor(node.content ?? [], build)) {
      pieces.push({ inline, comments: [] })
    }
  }
  closeBookmarks(new Set())
  return groupLinks(pieces, build)
}

function annotationsOf(marks: JsonMark[], build: InlineBuild) {
  const link = marks.find((mark) => mark.type === "link")
  const href = typeof link?.attrs?.href === "string" ? link.attrs.href : undefined
  const title = typeof link?.attrs?.title === "string" && link.attrs.title ? link.attrs.title : undefined
  const tracked = marks.find((mark) => mark.type === "insertion" || mark.type === "deletion")
  const revision: RevisionKey | undefined = tracked
    ? {
        kind: tracked.type === "insertion" ? "ins" : "del",
        id: String(tracked.attrs?.id ?? ""),
        author: String(tracked.attrs?.author ?? ""),
        date: String(tracked.attrs?.time ?? ""),
      }
    : undefined
  const comments: string[] = []
  for (const mark of marks) {
    if (mark.type !== "comment") {
      continue
    }
    const id = String(mark.attrs?.id ?? "")
    if (!id) {
      continue
    }
    comments.push(id)
    if (!build.comments.has(id)) {
      build.comments.set(id, {
        author: String(mark.attrs?.author ?? ""),
        text: String(mark.attrs?.text ?? ""),
        created: String(mark.attrs?.created ?? ""),
        resolved: mark.attrs?.resolved === true,
        replies: parseReplies(mark.attrs?.replies),
      })
    }
  }
  return { link: href || undefined, linkTitle: href ? title : undefined, revision, comments }
}

function parseReplies(value: unknown): CommentReply[] {
  if (Array.isArray(value)) {
    return value as CommentReply[]
  }
  if (typeof value !== "string" || !value) {
    return []
  }
  for (const text of [value, safeDecode(value)]) {
    try {
      const parsed = JSON.parse(text) as unknown
      if (Array.isArray(parsed)) {
        return parsed.map((item: Partial<CommentReply>) => ({
          id: String(item.id ?? ""),
          author: String(item.author ?? ""),
          text: String(item.text ?? ""),
          created: String(item.created ?? ""),
        }))
      }
    } catch {
      // Try the next encoding.
    }
  }
  return []
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function payloadInlines(value: unknown): Inline[] {
  if (typeof value !== "string" || !value) {
    return []
  }
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? (parsed as Inline[]) : []
  } catch {
    return []
  }
}

export function payloadBlock(value: unknown): Block | null {
  if (typeof value !== "string" || !value) {
    return null
  }
  try {
    const parsed = JSON.parse(value) as Block
    return parsed && typeof parsed === "object" && "kind" in parsed ? parsed : null
  } catch {
    return null
  }
}

function textRun(text: string, marks: JsonMark[], revision: RevisionKey | undefined, build: InlineBuild): Run {
  const kind = revision?.kind === "del" ? "delText" : "text"
  return contentRun(text ? { kind, text } : null, marks, build)
}

/** A run whose properties come from its source run (data-docx-run) with the editor's visible changes applied. */
function contentRun(content: RunContent | null, marks: JsonMark[], build: InlineBuild): Run {
  const anchor = marks.find((mark) => mark.type === "docxRun")
  const key = typeof anchor?.attrs?.key === "string" ? anchor.attrs.key : undefined
  const origin = key ? build.runs.get(key) : undefined
  const edited = propsFromMarks(marks)
  if (!origin && marks.some((mark) => mark.type === "link")) {
    edited.rStyle = "Hyperlink"
  }
  const run: Run = {
    kind: "run",
    rPr: runPropertiesFromEdit(edited, origin?.rPr, build.theme),
    content: content ? [content] : [],
  }
  if (key) {
    run.key = key
  }
  // A tracked formatting change goes as w:rPrChange; one the editor accepted or rejected goes away.
  const format = marks.find((mark) => mark.type === "formatChange")
  if (format) {
    run.rPr.rPrChange = formatChangeOf(format, build)
  } else if (content?.kind === "text" || content?.kind === "delText") {
    delete run.rPr.rPrChange
  }
  return run
}

function formatChangeOf(mark: JsonMark, build: InlineBuild): RunPropertyChange {
  const before = readJsonArray(mark.attrs?.before) as JsonMark[]
  const author = String(mark.attrs?.author ?? "")
  const date = String(mark.attrs?.time ?? "")
  const id = revisionId({ kind: "rPr", id: String(mark.attrs?.id ?? ""), author, date }, build)
  try {
    // Read from Word and not changed since: Word's own properties, which may hold more than the editor shows.
    const source = JSON.parse(String(mark.attrs?.source || "null")) as RunPropertyChange | null
    if (source && JSON.stringify(savedMarksOf(source.rPr)) === JSON.stringify(before)) {
      return { ...source, id }
    }
  } catch {
    // Not from Word.
  }
  return { id, ...(author ? { author } : {}), ...(date ? { date } : {}), rPr: propsFromMarks(before) }
}

function readJsonArray(value: unknown): unknown[] {
  try {
    const parsed = JSON.parse(String(value || "[]")) as unknown
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Hyperlinks wrap revisions, the way Word nests a tracked change inside a link. */
function groupLinks(all: Piece[], build: InlineBuild): Inline[] {
  const pieces = mergeRunPieces(all)
  for (const piece of pieces) {
    if (piece.comments.length > 0) {
      build.tags.set(piece.inline, piece.comments)
    }
  }
  const out: Inline[] = []
  let index = 0
  while (index < pieces.length) {
    const link = pieces[index]!.link
    const title = pieces[index]!.linkTitle
    let end = index
    while (end < pieces.length && pieces[end]!.link === link && pieces[end]!.linkTitle === title) {
      end += 1
    }
    const grouped = groupRevisions(pieces.slice(index, end), build)
    if (link) {
      const fresh: Hyperlink = link.startsWith("#")
        ? { kind: "hyperlink", anchor: link.slice(1), inlines: grouped }
        : { kind: "hyperlink", target: link, inlines: grouped }
      if (title) {
        fresh.tooltip = title
      }
      const source = sourceLink(pieces.slice(index, end), build)
      const hyperlink: Hyperlink =
        source &&
        source.target === fresh.target &&
        source.anchor === fresh.anchor &&
        (source.tooltip ?? "") === (fresh.tooltip ?? "")
          ? { ...source, inlines: grouped }
          : fresh
      const tags = pieces.slice(index, end).flatMap((piece) => piece.comments)
      if (tags.length > 0) {
        build.tags.set(hyperlink, [...new Set(tags)])
      }
      out.push(hyperlink)
    } else {
      out.push(...grouped)
    }
    index = end
  }
  return out
}

function sourceLink(pieces: Piece[], build: InlineBuild) {
  for (const piece of pieces) {
    const key = piece.inline.kind === "run" ? piece.inline.key : undefined
    const link = key ? build.links.get(key) : undefined
    if (link) {
      return link
    }
  }
  return undefined
}

/**
 * The editor splits a run at every tab and break; pieces of one source run that kept the same properties and
 * annotations go back together, so an unedited run is written as Word wrote it.
 */
function mergeRunPieces(pieces: Piece[]): Piece[] {
  const out: Piece[] = []
  for (const piece of pieces) {
    const previous = out[out.length - 1]
    const left = previous?.inline
    const right = piece.inline
    if (
      previous &&
      left?.kind === "run" &&
      right.kind === "run" &&
      left.key &&
      left.key === right.key &&
      previous.link === piece.link &&
      sameRevisionKey(previous.revision, piece.revision) &&
      previous.comments.join() === piece.comments.join() &&
      JSON.stringify(left.rPr) === JSON.stringify(right.rPr)
    ) {
      out[out.length - 1] = { ...previous, inline: { ...left, content: [...left.content, ...right.content] } }
      continue
    }
    out.push(piece)
  }
  return out
}

function sameRevisionKey(left: RevisionKey | undefined, right: RevisionKey | undefined) {
  return left === right || (left !== undefined && right !== undefined && sameRevision(left, right))
}

function groupRevisions(pieces: Piece[], build: InlineBuild): Inline[] {
  const out: Inline[] = []
  let index = 0
  while (index < pieces.length) {
    const revision = pieces[index]!.revision
    if (!revision) {
      out.push(pieces[index]!.inline)
      index += 1
      continue
    }
    let end = index
    while (end < pieces.length && sameRevision(pieces[end]!.revision, revision)) {
      end += 1
    }
    const inlines = pieces.slice(index, end).map((piece) => piece.inline)
    const tracked: Revision = {
      kind: revision.kind === "del" ? "del" : "ins",
      id: revisionId(revision, build),
      ...(revision.author ? { author: revision.author } : {}),
      ...(revision.date ? { date: revision.date } : {}),
      inlines,
    }
    const tags = pieces.slice(index, end).flatMap((piece) => piece.comments)
    if (tags.length > 0) {
      build.tags.set(tracked, [...new Set(tags)])
    }
    out.push(tracked)
    index = end
  }
  return out
}

function sameRevision(left: RevisionKey | undefined, right: RevisionKey) {
  return left?.kind === right.kind && left.id === right.id && left.author === right.author
}

/** Word ids stay as they were; editor ids (uuids) get fresh numbers well clear of Word's. */
function revisionId(revision: RevisionKey, build: InlineBuild) {
  const key = `${revision.kind}:${revision.id}`
  const known = build.revisionIds.get(key)
  if (known !== undefined) {
    return known
  }
  const id = /^\d+$/.test(revision.id) ? Number(revision.id) : build.nextRevision++
  build.revisionIds.set(key, id)
  return id
}

export function propsFromMarks(marks: JsonMark[]): RunProperties {
  const props: RunProperties = {}
  if (marks.some((mark) => mark.type === "bold")) {
    props.b = true
  }
  if (marks.some((mark) => mark.type === "italic")) {
    props.i = true
  }
  const underline = marks.find((mark) => mark.type === "underline")
  if (underline) {
    props.u = underlineOfMark(underline.attrs)
  }
  if (marks.some((mark) => mark.type === "strike")) {
    props.strike = true
  }
  if (marks.some((mark) => mark.type === "subscript")) {
    props.vertAlign = "subscript"
  }
  if (marks.some((mark) => mark.type === "superscript")) {
    props.vertAlign = "superscript"
  }
  const box = marks.find((mark) => mark.type === "textBorder")
  if (box?.attrs) {
    Object.assign(props, runBoxOf(box.attrs as TextBox))
  }
  const highlight = marks.find((mark) => mark.type === "highlight")
  if (highlight) {
    // Word highlights in its own sixteen colours; the editor offers those (Text Highlight Color).
    const color = typeof highlight.attrs?.color === "string" ? highlight.attrs.color : "#ffff00"
    const hex = colorHex(color)
    const name = highlightName(hex ? `#${hex}` : color)
    if (name) {
      props.highlight = name
    } else if (hex && !props.shd) {
      // Any other colour is the run's shading, as Word keeps it.
      props.shd = { value: "clear", color: "auto", fill: hex }
    }
  }
  const style = marks.find((mark) => mark.type === "textStyle")
  const color = colorHex(style?.attrs?.color)
  if (color) {
    props.color = color
  }
  const font = fontName(style?.attrs?.fontFamily)
  if (font) {
    props.rFonts = { ascii: font, hAnsi: font }
  }
  const size = fontPoints(style?.attrs?.fontSize)
  if (size) {
    props.sz = Math.round(size * 2)
    props.szCs = props.sz
  }
  const proofing = marks.find((mark) => mark.type === "proofing")
  if (typeof proofing?.attrs?.lang === "string" && proofing.attrs.lang) {
    props.lang = { val: proofing.attrs.lang }
  }
  if (proofing?.attrs?.noProof === true) {
    props.noProof = true
  }
  return props
}

/**
 * A picture from the editor. While it is the picture and size the source run had, the source drawing goes back
 * as Word wrote it (position, wrapping, cropping, effects); otherwise it becomes a new inline picture.
 */
export function imageRun(node: JsonNode, build: InlineBuild, asPicture = false): Run | null {
  const run = describedRun(objectRun(node, build, asPicture), node)
  const name = typeof node.attrs?.objectName === "string" ? node.attrs.objectName.trim() : ""
  const hidden = node.attrs?.hidden === "1"
  if (
    !run ||
    (!name && !hidden && !run.content.some((item) => item.kind === "drawing" && /\shidden="/.test(item.xml)))
  ) {
    return run
  }
  return {
    ...run,
    content: run.content.map((item) =>
      item.kind === "drawing" ? { ...item, xml: patchDocPr(item.xml, name, hidden), ...(name ? { name } : {}) } : item,
    ),
  }
}

/**
 * The picture's alt text (Alt Text, the Format pane) as Word keeps it, wp:docPr descr. A picture opened from Word
 * reads its descr, else its name, as the alt text: unchanged, the drawing stays as written.
 */
function describedRun(run: Run | null, node: JsonNode): Run | null {
  if (!run) {
    return run
  }
  const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt.trim() : ""
  return {
    ...run,
    content: run.content.map((item) => {
      if (item.kind !== "drawing") {
        return item
      }
      const docPr = /<wp:docPr\b[^>]*>/.exec(item.xml)?.[0] ?? ""
      const read = (attr: string) => {
        const value = new RegExp(`\\s${attr}="([^"]*)"`).exec(docPr)?.[1]
        return value === undefined ? undefined : unescapeXmlAttr(value)
      }
      const descr = read("descr")
      if (alt === (descr ?? read("name") ?? "").trim() || (!alt && descr === undefined)) {
        return item
      }
      return { ...item, xml: patchDescr(item.xml, alt) }
    }),
  }
}

export function patchDescr(xml: string, descr: string) {
  return xml.replace(/<wp:docPr\b([^>]*?)(\/?)>/, (_match, attrs: string, slash: string) => {
    const rest = attrs.replace(/\sdescr="[^"]*"/, "")
    return `<wp:docPr${rest}${descr ? ` descr="${escapeXml(descr)}"` : ""}${slash}>`
  })
}

function objectRun(node: JsonNode, build: InlineBuild, asPicture: boolean): Run | null {
  const object = typeof node.attrs?.objectNode === "string" ? node.attrs.objectNode : ""
  const figure = object ? decodeObjectJson(object) : null
  if (figure?.type === "figure" && figure.attrs?.kind === "chart" && !asPicture) {
    // A Map is written as its picture, carrying the chart to open again: Word's own needs Bing's map data, which
    // only a map opened from Word has.
    const run = chartRun(node, figure, object, build)
    if (run) {
      return run
    }
  }
  if (figure?.type === "sheetBlock") {
    const sheet = sheetRun(node, figure, build)
    if (sheet) {
      return sheet
    }
  }
  if (figure?.type === "textBox") {
    const box = textBoxRun(node, figure, build)
    if (box) {
      return box
    }
  }
  if (figure?.type === "smartArt" && !asPicture) {
    const run = smartArtRun(node, figure, object, build)
    if (run) {
      return run
    }
  }
  const diagram = figure?.type === "smartArt" ? null : diagramRun(node, build)
  if (diagram) {
    return diagram
  }
  if (figure?.type === "threeDModel" && figure.attrs?.wordModel) {
    const kept = modelRun(node, figure, build)
    if (kept) {
      return kept
    }
    // Turned or resized in the app: the app's picture, carrying the model itself (the page holds only a blob URL).
    const part = modelPart(node, build)
    if (part && typeof figure.attrs.src === "string" && figure.attrs.src.startsWith("blob:")) {
      const own = {
        ...figure,
        attrs: { ...figure.attrs, src: `data:model/gltf-binary;base64,${encodeBase64(part)}`, wordModel: "" },
      }
      return imageRun({ ...node, attrs: { ...node.attrs, objectNode: encodeObjectJson(own) } }, build)
    }
  }
  const unchanged =
    figure?.type === "figure" && figure.attrs?.kind === "shape" ? wordShapeRun(node, figure, build) : null
  if (unchanged) {
    return unchanged
  }
  const native =
    figure?.type === "figure" && figure.attrs?.kind === "shape" ? nativeShapeRun(node, figure, build) : null
  if (native) {
    return native
  }
  const src = typeof node.attrs?.src === "string" ? node.attrs.src : ""
  const width = numberAttr(node.attrs?.width) ?? 320
  const height = numberAttr(node.attrs?.height) ?? 240
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  // Picture formatting made in the app (corrections, a frame, effects) is not in the source drawing: write it anew.
  // The shape Word gave the picture is in the source drawing; only a different one is the app's formatting.
  const ownFrame = drawing?.kind === "drawing" ? frameOfPreset(drawing.geometry) : ""
  const formatted: Record<string, unknown> = {
    ...node.attrs,
    frame: node.attrs?.frame === ownFrame ? "" : node.attrs?.frame,
  }
  // Likewise the formatting Word wrote (brightness, a border, a shadow…): only a change to it is the app's.
  if (drawing?.kind === "drawing") {
    const theme = build.preserved?.parts.find((item) => item.name.toLowerCase() === "/word/theme/theme1.xml")
    const look = readPictureLook(drawing.xml, theme ? decodeXml(theme.data) : null)
    for (const [name, value] of Object.entries(look)) {
      if (formatted[name] === value) {
        formatted[name] = typeof value === "number" ? 0 : ""
      }
    }
  }
  if (origin && drawing?.kind === "drawing" && !hasPictureFormat(formatted)) {
    const media = build.media.find((item) => item.relId === drawing.relId)
    const sameSize =
      Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width && Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height
    if (
      media &&
      sameSize &&
      sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) &&
      rotationDegrees(drawing.rot) === (numberAttr(node.attrs?.rotate) ?? 0) &&
      sameCrop(node.attrs ?? {}, drawing.crop) &&
      Boolean(drawing.flipH) === Boolean(node.attrs?.flipH) &&
      Boolean(drawing.flipV) === Boolean(node.attrs?.flipV) &&
      src === `data:${media.contentType || "image/png"};base64,${encodeBase64(media.data)}`
    ) {
      return structuredClone(origin)
    }
  }
  const decoded = decodeDataUrl(src)
  if (!decoded) {
    return null
  }
  const { relId, id } = addPicture(build, decoded)
  const cx = Math.round(width * EMU_PER_PX)
  const cy = Math.round(height * EMU_PER_PX)
  return {
    kind: "run",
    rPr: { noProof: true },
    content: [
      {
        kind: "drawing",
        xml: drawingXml(
          id,
          relId,
          cx,
          cy,
          editorLayout(node),
          rotationRot(numberAttr(node.attrs?.rotate) ?? 0),
          drawing ? drawingSection(build, drawing) : build.section,
          typeof node.attrs?.objectNode === "string" && node.attrs.objectNode ? node.attrs.objectNode : undefined,
          undefined,
          pictureDrawingFormat(node.attrs ?? {}),
        ),
        text: "",
        floating: editorLayout(node) !== null,
        relId,
        name: `Picture ${id}`,
        cx,
        cy,
      },
    ],
  }
}

/**
 * Insert > Table > Excel Spreadsheet as Word keeps it: a w:object with the sheet's picture, which Word shows, and the
 * workbook, which Excel opens on a double-click. One opened from Word and not changed is written as Word wrote it.
 */
function sheetRun(node: JsonNode, figure: JsonNode, build: InlineBuild): Run | null {
  const grid = typeof figure.attrs?.grid === "string" ? figure.attrs.grid : ""
  const key = typeof figure.attrs?.docxKey === "string" ? figure.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  if (origin && figure.attrs?.sheetSource === grid) {
    return structuredClone(origin)
  }
  const decoded = decodeDataUrl(typeof node.attrs?.src === "string" ? node.attrs.src : "")
  if (!decoded) {
    return null
  }
  let cells: string[][]
  try {
    cells = JSON.parse(grid) as string[][]
  } catch {
    return null
  }
  // The workbook Word or Cells wrote, while it still holds this grid; otherwise one made from the grid.
  const kept =
    typeof figure.attrs?.workbook === "string" && figure.attrs.workbookGrid === grid ? figure.attrs.workbook : ""
  const workbook = kept ? Uint8Array.from(atob(kept), (char) => char.charCodeAt(0)) : sheetWorkbook(cells)
  const { relId: imageRelId, id } = addPicture(build, decoded)
  const packageRelId = newRelId(build)
  const workbookName = freePartName(build, (index) => `/word/embeddings/Microsoft_Excel_Worksheet${index}.xlsx`)
  build.media.push({
    relId: packageRelId,
    type: PACKAGE_RELATIONSHIP,
    target: workbookName.slice("/word/".length),
    name: workbookName,
    contentType: WORKBOOK_CONTENT_TYPE,
    data: workbook,
  })
  const size = sheetSizePx(cells)
  const width = numberAttr(node.attrs?.width) ?? size.width
  const height = numberAttr(node.attrs?.height) ?? size.height
  return {
    kind: "run",
    rPr: {},
    content: [
      {
        kind: "drawing",
        xml: excelObjectXml({
          shapeId: 1025 + id,
          objectId: 1800000000 + id,
          widthPt: Math.round(width * 0.75 * 100) / 100,
          heightPt: Math.round(height * 0.75 * 100) / 100,
          imageRelId,
          packageRelId,
        }),
        text: "",
        floating: false,
        relId: imageRelId,
        cx: Math.round(width * EMU_PER_PX),
        cy: Math.round(height * EMU_PER_PX),
      },
    ],
  }
}

/**
 * A relationship id for a new part: past the ones the saved document keeps (its pictures, and the parts kept whole),
 * so a picture the save makes never takes an id the file already uses (a tutorial with 448 had clashes with a
 * picture and a header).
 */
const sourceRelIds = new WeakMap<WordDocument, Set<string>>()

function newRelId(build: InlineBuild) {
  let source = build.source ? sourceRelIds.get(build.source) : undefined
  if (build.source && !source) {
    source = usedRelIds(build.source)
    sourceRelIds.set(build.source, source)
  }
  const used = new Set(source)
  for (const item of build.media) {
    used.add(item.relId)
  }
  for (const group of build.preserved?.relationships ?? []) {
    for (const item of group.items) {
      used.add(item.id)
    }
  }
  let number = 20 + build.media.length
  while (used.has(`rId${number}`)) {
    number += 1
  }
  return `rId${number}`
}

/** A new picture part for the saved file, with the relationship that points to it. */
function addPicture(build: InlineBuild, decoded: NonNullable<ReturnType<typeof decodeDataUrl>>) {
  const relId = newRelId(build)
  const fileExtension = decoded.type === "jpg" ? "jpg" : decoded.type
  // The next free picture number: Word's own may skip some (image1 gone, image2 kept).
  const taken = (number: number) => {
    const name = `/word/media/image${number}.${fileExtension}`.toLowerCase()
    return build.usedParts?.has(name) || build.media.some((item) => item.name.toLowerCase() === name)
  }
  while (taken(build.picture)) {
    build.picture += 1
  }
  const id = build.picture
  build.picture += 1
  build.media.push({
    relId,
    type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image",
    target: `media/image${id}.${fileExtension}`,
    name: `/word/media/image${id}.${fileExtension}`,
    contentType: decoded.type === "jpg" ? "image/jpeg" : `image/${decoded.type}`,
    data: decoded.data,
  })
  return { relId, id }
}

/** The `.glb` of the 3-D model drawing a picture node was opened from, from the parts kept whole. */
function modelPart(node: JsonNode, build: InlineBuild) {
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const drawing = key ? build.runs.get(key)?.content.find((item) => item.kind === "drawing") : undefined
  if (drawing?.kind !== "drawing") {
    return null
  }
  const group = build.preserved?.relationships.find((item) => item.source === "/word/document.xml")
  const relId = modelRelId(drawing.xml)
  const partName = group?.items.find((item) => item.id === relId)?.partName
  return (partName ? build.preserved?.parts.find((item) => item.name === partName)?.data : undefined) ?? null
}

/**
 * A 3-D model from Word goes back as Word's own drawing and model part while it keeps its size and place. Turned in
 * the app, the drawing takes the new turn (`am3d:rot`) and the app's picture of it in place of Word's.
 */
function modelRun(node: JsonNode, figure: JsonNode, build: InlineBuild): Run | null {
  const attrs = figure.attrs ?? {}
  const turned = `${attrs.yaw},${attrs.pitch}` !== attrs.wordModel
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  if (!origin || drawing?.kind !== "drawing") {
    return null
  }
  const width = numberAttr(node.attrs?.width) ?? 0
  const height = numberAttr(node.attrs?.height) ?? 0
  const sameSize =
    Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width && Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height
  if (
    !sameSize ||
    !sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) ||
    rotationDegrees(drawing.rot) !== (numberAttr(node.attrs?.rotate) ?? 0)
  ) {
    return null
  }
  if (!turned) {
    return structuredClone(origin)
  }
  const shown = typeof node.attrs?.src === "string" && node.attrs.src.startsWith("data:") ? node.attrs.src : ""
  const picture = decodeDataUrl(shown || (typeof attrs.snapshot === "string" ? attrs.snapshot : ""))
  if (!picture || !/<(?:\w+:)?rot\b[^>]*\bax="/.test(drawing.xml)) {
    return null
  }
  const rot = wordModelRot({
    yaw: Number(attrs.yaw) || 0,
    pitch: Number(attrs.pitch) || 0,
    roll: Number(attrs.roll) || 0,
  })
  const { relId } = addPicture(build, picture)
  // Word's picture of the model (its raster and the fallback for older Word) becomes the app's picture of the turn.
  const xml = drawing.xml
    .replace(
      /(<(?:\w+:)?rot\b)(?=[^>]*\bax=")[^>]*?(\/?>)/,
      (_match, open: string, close: string) => `${open} ax="${rot.ax}" ay="${rot.ay}" az="${rot.az}"${close}`,
    )
    .split(`r:embed="${drawing.relId}"`)
    .join(`r:embed="${relId}"`)
  const run = structuredClone(origin)
  run.content[origin.content.indexOf(drawing)] = { ...drawing, xml, relId }
  return run
}

/** A SmartArt graphic shown as a picture goes back as Word's own drawing while it keeps its size and place. */
function diagramRun(node: JsonNode, build: InlineBuild): Run | null {
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  if (!origin || drawing?.kind !== "drawing" || !drawing.xml.includes("drawingml/2006/diagram")) {
    return null
  }
  const width = numberAttr(node.attrs?.width) ?? 0
  const height = numberAttr(node.attrs?.height) ?? 0
  const sameSize =
    Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width && Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height
  if (
    sameSize &&
    sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) &&
    rotationDegrees(drawing.rot) === (numberAttr(node.attrs?.rotate) ?? 0)
  ) {
    return structuredClone(origin)
  }
  return null
}

/** A part the package kept whole that the main document points at by `relId`. */
function keptDocumentPart(build: InlineBuild, relId: string | undefined) {
  const group = build.preserved?.relationships.find((item) => item.source === "/word/document.xml")
  const partName = relId ? group?.items.find((item) => item.id === relId)?.partName : undefined
  return partName ? (build.preserved?.parts.find((item) => item.name === partName) ?? null) : null
}

/**
 * A SmartArt graphic saved as Word's diagram (21.36), carrying the app's own graphic to open as itself again. One
 * opened from Word keeps Word's drawing and parts while its text, size and place are as they were; with its text
 * changed it gets a new data model and drawing but keeps Word's layout, quick style and colours.
 */
function smartArtRun(node: JsonNode, figure: JsonNode, object: string, build: InlineBuild): Run | null {
  const attrs = figure.attrs ?? {}
  const layout = typeof attrs.layout === "string" ? attrs.layout : "list"
  const items = readItems(attrs.labels, attrs.levels)
  const width = numberAttr(node.attrs?.width) ?? 320
  const height = numberAttr(node.attrs?.height) ?? 240
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  const source = drawing?.kind === "drawing" && drawing.xml.includes(DIAGRAM_NS) ? drawing : null
  const relIds = source ? diagramRelIds(source.xml) : null
  const sourceData = relIds ? keptDocumentPart(build, relIds.data) : null
  const read = sourceData ? readDiagramData(decodeXml(sourceData.data)) : null
  const sameItems =
    read !== null &&
    read.items.length === items.length &&
    read.items.every((item, index) => item.text === items[index]!.text && item.level === items[index]!.level)
  if (source && sameItems && appLayoutOf(read.layoutId) === layout && diagramRun(node, build)) {
    return structuredClone(origin!)
  }
  // Word's own layout, quick style and colours stay while the graphic keeps Word's layout.
  const keepWord = relIds !== null && read !== null && appLayoutOf(read.layoutId) === layout
  const kept = (relId: string | undefined) => (keepWord ? keptDocumentPart(build, relId)?.data : undefined)
  const shapes = Array.isArray((figure as { shapes?: unknown }).shapes)
    ? ((figure as { shapes: DiagramShape[] }).shapes ?? [])
    : []
  const add = (part: keyof typeof DIAGRAM_PARTS, data: Uint8Array) => {
    const kind = DIAGRAM_PARTS[part]
    const relId = newRelId(build)
    const name = freePartName(build, (index) => `/word/diagrams/${kind.file}${index}.xml`)
    build.media.push({
      relId,
      type: kind.type,
      target: name.slice("/word/".length),
      name,
      contentType: kind.contentType,
      data,
    })
    return relId
  }
  const encode = (xml: string) => new TextEncoder().encode(xml)
  const drawingRelId = shapes.length > 0 ? add("drawing", encode(diagramDrawingXml(shapes))) : undefined
  const ids = {
    data: add("data", encode(diagramDataXml(items, layout, drawingRelId, keepWord ? read!.layoutId : undefined))),
    layout: add("layout", kept(relIds?.layout) ?? encode(diagramLayoutXml(layout))),
    style: add("style", kept(relIds?.style) ?? encode(diagramStyleXml())),
    colors: add("colors", kept(relIds?.colors) ?? encode(diagramColorsXml())),
  }
  const id = build.picture
  build.picture += 1
  const cx = Math.round(width * EMU_PER_PX)
  const cy = Math.round(height * EMU_PER_PX)
  const name = typeof attrs.alt === "string" && attrs.alt ? attrs.alt : `Diagram ${id}`
  return {
    kind: "run",
    rPr: { noProof: true },
    content: [
      {
        kind: "drawing",
        xml: drawingXml(
          id,
          ids.data,
          cx,
          cy,
          editorLayout(node),
          rotationRot(numberAttr(node.attrs?.rotate) ?? 0),
          build.section,
          object,
          { graphic: diagramGraphic(ids), name },
        ),
        text: "",
        floating: editorLayout(node) !== null,
        relId: ids.data,
        name,
        cx,
        cy,
      },
    ],
  }
}

/** A shape opened from Word and not formatted since goes back as Word's own drawing, in its place and size. */
function wordShapeRun(node: JsonNode, figure: JsonNode, build: InlineBuild): Run | null {
  const attrs = figure.attrs ?? {}
  const now = shapeLook(attrs)
  const marked = typeof attrs.wordShape === "string" ? attrs.wordShape : ""
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  if (!origin || drawing?.kind !== "drawing" || !marked || unmarked(marked) !== unmarked(now)) {
    return null
  }
  const width = numberAttr(node.attrs?.width) ?? 0
  const height = numberAttr(node.attrs?.height) ?? 0
  const sameSize =
    Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width && Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height
  if (
    sameSize &&
    sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) &&
    rotationDegrees(drawing.rot) === (numberAttr(node.attrs?.rotate) ?? 0)
  ) {
    return structuredClone(origin)
  }
  return null
}

const JC_OF_ALIGN: Record<string, JcValue> = { center: "center", right: "right", justify: "both" }

/** A text box's text as Word's paragraphs: each line (a line break in the box) a paragraph, in the box's alignment. */
function textBoxParagraphs(content: JsonNode[], attrs: Record<string, unknown>, build: InlineBuild): Paragraph[] {
  const blocks = content.length > 0 && content.every((node) => !isInlineJson(node))
  if (blocks && build.boxBlocks) {
    return withBoxFormat(build.boxBlocks(content), attrs).map((paragraph) => ({
      ...paragraph,
      inlines: paragraph.inlines.flatMap(plainInline),
    }))
  }
  const lines: JsonNode[][] = [[]]
  for (const node of content) {
    if (node.type === "hardBreak") {
      lines.push([])
    } else {
      lines[lines.length - 1]!.push(node)
    }
  }
  const jc = JC_OF_ALIGN[String(attrs.textAlign ?? "")]
  const left = Math.round((Number(attrs.indentLeft) || 0) * 20)
  const first = Math.round((Number(attrs.indentFirst) || 0) * 20)
  const ind =
    left || first
      ? { ...(left ? { left } : {}), ...(first > 0 ? { firstLine: first } : first < 0 ? { hanging: -first } : {}) }
      : undefined
  return lines.map((line) => ({
    kind: "paragraph",
    pPr: { ...(jc ? { jc } : {}), ...(ind ? { ind } : {}) },
    markRPr: {},
    inlines: inlinesFromEditor(line, build).flatMap(plainInline),
  }))
}

const BOX_BLOCKS = new Set(["paragraph", "heading", "bulletList", "orderedList"])

function isInlineJson(node: JsonNode) {
  return !BOX_BLOCKS.has(String(node.type))
}

/** The box's own alignment and indent (Align Left … Justify on the box) for paragraphs without their own. */
function withBoxFormat(paragraphs: Paragraph[], attrs: Record<string, unknown>) {
  const jc = JC_OF_ALIGN[String(attrs.textAlign ?? "")]
  const left = Math.round((Number(attrs.indentLeft) || 0) * 20)
  const first = Math.round((Number(attrs.indentFirst) || 0) * 20)
  return paragraphs.map((paragraph) => {
    const pPr = { ...paragraph.pPr }
    if (jc && !pPr.jc) {
      pPr.jc = jc
    }
    if ((left || first) && !pPr.ind) {
      pPr.ind = {
        ...(left ? { left } : {}),
        ...(first > 0 ? { firstLine: first } : first < 0 ? { hanging: -first } : {}),
      }
    }
    return { ...paragraph, pPr }
  })
}

/**
 * What a text box's paragraph keeps of an inline: links and comment ranges need parts the drawing does not carry,
 * so a link keeps its text and a comment its text without its range.
 */
function plainInline(inline: Inline): Inline[] {
  if (inline.kind === "hyperlink") {
    return inline.inlines.flatMap(plainInline)
  }
  if (inline.kind === "commentRangeStart" || inline.kind === "commentRangeEnd") {
    return []
  }
  if (inline.kind === "run" && inline.content.some((item) => item.kind === "commentReference")) {
    return []
  }
  return [inline]
}

/**
 * A text box, as Word's own text box. One opened from Word and not changed since goes back as Word wrote it;
 * otherwise it is written anew, when Word draws it as the app does (see `wordTextBoxGraphic`).
 */
function textBoxRun(node: JsonNode, figure: JsonNode, build: InlineBuild): Run | null {
  const attrs: Record<string, unknown> = figure.attrs ?? {}
  const width = numberAttr(node.attrs?.width) ?? 0
  const height = numberAttr(node.attrs?.height) ?? 0
  if (width <= 0 || height <= 0) {
    return null
  }
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  if (origin && typeof (figure as { html?: unknown }).html === "string") {
    // Still the picture it opened as (the box was never shown): as Word wrote it.
    return structuredClone(origin)
  }
  if (origin && drawing?.kind === "drawing" && attrs.wordBox && attrs.wordBox === textBoxMark(figure)) {
    // A box as high as its text is measured in the app: only a size set in the app counts as a change.
    const sameSize =
      Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width &&
      (!numberAttr(attrs.height) || Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height)
    if (
      sameSize &&
      sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) &&
      rotationDegrees(drawing.rot) === (numberAttr(node.attrs?.rotate) ?? 0)
    ) {
      return structuredClone(origin)
    }
  }
  const cx = Math.round(width * EMU_PER_PX)
  const cy = Math.round(height * EMU_PER_PX)
  const link = boxLink(attrs, build)
  const paragraphs =
    link && link.seq > 0 ? "" : looseParagraphsXml(textBoxParagraphs(figure.content ?? [], attrs, build))
  const graphic = wordTextBoxGraphic(attrs, cx, cy, rotationRot(numberAttr(node.attrs?.rotate) ?? 0), paragraphs, link)
  if (!graphic) {
    return null
  }
  const id = build.picture
  build.picture += 1
  const alt = typeof attrs.alt === "string" ? attrs.alt : ""
  const name = alt || `Text Box ${id}`
  const layout = editorLayout(node)
  return {
    kind: "run",
    rPr: {},
    content: [
      {
        kind: "drawing",
        xml: drawingXml(id, "", cx, cy, layout, 0, build.section, undefined, { graphic, name }),
        text: "",
        floating: layout !== null,
        name,
        cx,
        cy,
      },
    ],
  }
}

/** A shape from the app, written as Word's own shape when Word draws it the same way (see `wordShapeGraphic`). */
function nativeShapeRun(node: JsonNode, figure: JsonNode, build: InlineBuild): Run | null {
  const attrs: Record<string, unknown> = figure.attrs ?? {}
  const width = numberAttr(node.attrs?.width) ?? 0
  const height = numberAttr(node.attrs?.height) ?? 0
  if (width <= 0 || height <= 0) {
    return null
  }
  const cx = Math.round(width * EMU_PER_PX)
  const cy = Math.round(height * EMU_PER_PX)
  const rot = rotationRot(numberAttr(node.attrs?.rotate) ?? 0)
  const graphic = wordShapeGraphic(attrs, cx, cy, rot)
  if (!graphic) {
    return null
  }
  const id = build.picture
  build.picture += 1
  const alt = typeof attrs.alt === "string" ? attrs.alt : ""
  const name = alt || `Shape ${id}`
  const layout = editorLayout(node)
  return {
    kind: "run",
    rPr: {},
    content: [
      {
        kind: "drawing",
        xml: drawingXml(id, "", cx, cy, layout, 0, build.section, undefined, { graphic, name }),
        text: "",
        floating: layout !== null,
        name,
        cx,
        cy,
      },
    ],
  }
}

/** The mark's values with the editor's "transparent" standing for Word's "none". */
function unmarked(value: string) {
  return value.replace(/"none"/g, '"transparent"')
}

/** A part name for a new chart's part that no part already in the package has. */
function freePartName(build: InlineBuild, make: (index: number) => string) {
  let index = 1
  const taken = (name: string) =>
    build.usedParts?.has(name.toLowerCase()) ||
    build.media.some((item) => item.name.toLowerCase() === name.toLowerCase())
  while (taken(make(index))) {
    index += 1
  }
  build.usedParts?.add(make(index).toLowerCase())
  return make(index)
}

/**
 * A chart saved as Word's chart (20.8): a drawing pointing at a chart part with the cached data, which points at
 * a workbook with the sheet. A chart opened from Word and not changed keeps Word's own drawing and parts.
 */
function chartRun(node: JsonNode, figure: JsonNode, object: string, build: InlineBuild): Run | null {
  const attrs = figure.attrs ?? {}
  const width = numberAttr(node.attrs?.width) ?? 576
  const height = numberAttr(node.attrs?.height) ?? 336
  const key = typeof node.attrs?.docxKey === "string" ? node.attrs.docxKey : undefined
  const origin = key ? build.runs.get(key) : undefined
  const drawing = origin?.content.find((item) => item.kind === "drawing")
  if (
    origin &&
    drawing?.kind === "drawing" &&
    chartRelId(drawing.xml) &&
    attrs.wordChart &&
    attrs.wordChart === attrs.chart
  ) {
    const sameSize =
      Math.round((drawing.cx ?? 0) / EMU_PER_PX) === width && Math.round((drawing.cy ?? 0) / EMU_PER_PX) === height
    if (
      sameSize &&
      sameLayout(node, drawing.layout, drawing.cx, drawingSection(build, drawing), drawing.cy) &&
      rotationDegrees(drawing.rot) === (numberAttr(node.attrs?.rotate) ?? 0)
    ) {
      return structuredClone(origin)
    }
  }
  const spec = chartSpecOf(attrs)
  if (spec.type === "map") {
    return wordMapRun(node, spec, object, drawing, build)
  }
  const relId = newRelId(build)
  const id = build.picture
  build.picture += 1
  const chartName = freePartName(build, (index) => `/word/charts/chart${index}.xml`)
  const workbookName = freePartName(build, (index) => `/word/embeddings/Microsoft_Excel_Worksheet${index}.xlsx`)
  build.media.push({
    relId,
    type: CHART_RELATIONSHIP,
    target: chartName.slice("/word/".length),
    name: chartName,
    contentType: CHART_CONTENT_TYPE,
    data: new TextEncoder().encode(chartSpaceXml(spec, "rId1")),
    related: [
      {
        relId: "rId1",
        type: PACKAGE_RELATIONSHIP,
        target: `../embeddings/${workbookName.split("/").pop()}`,
        name: workbookName,
        contentType: WORKBOOK_CONTENT_TYPE,
        data: chartWorkbook(spec),
      },
    ],
  })
  const cx = Math.round(width * EMU_PER_PX)
  const cy = Math.round(height * EMU_PER_PX)
  const graphic =
    `<a:graphicData uri="${CHART_NS}"><c:chart xmlns:c="${CHART_NS}" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="${relId}"/></a:graphicData>`
  const name = typeof attrs.alt === "string" && attrs.alt ? attrs.alt : `Chart ${id}`
  const drawingOf = (graphicData: string) =>
    drawingXml(
      id,
      relId,
      cx,
      cy,
      editorLayout(node),
      rotationRot(numberAttr(node.attrs?.rotate) ?? 0),
      build.section,
      object,
      { graphic: graphicData, name },
    )
  let xml = drawingOf(graphic)
  if (isChartEx(spec)) {
    // Word's own chart of this kind, with the ordinary chart drawn the same as the fallback for programs that do
    // not know it (and for Word before 2016).
    xml = chartExChoice(spec, build, drawingOf, xml)
  }
  return {
    kind: "run",
    rPr: { noProof: true },
    content: [
      {
        kind: "drawing",
        xml,
        text: "",
        floating: editorLayout(node) !== null,
        name,
        cx,
        cy,
      },
    ],
  }
}

/**
 * Word's chartex chart in an `mc:AlternateContent`: its part and workbook, the drawing pointing at it as the
 * choice, and `fallback` (a drawing) for programs that do not know it.
 */
function chartExChoice(
  spec: ChartSpec,
  build: InlineBuild,
  drawingOf: (graphicData: string) => string,
  fallback: string,
  geography?: string,
) {
  const exRelId = newRelId(build)
  const exName = freePartName(build, (index) => `/word/charts/chartEx${index}.xml`)
  const exWorkbook = freePartName(build, (index) => `/word/embeddings/Microsoft_Excel_Worksheet${index}.xlsx`)
  build.media.push({
    relId: exRelId,
    type: CHARTEX_RELATIONSHIP,
    target: exName.slice("/word/".length),
    name: exName,
    contentType: CHARTEX_CONTENT_TYPE,
    data: new TextEncoder().encode(chartExXml(spec, "rId1", geography)),
    related: [
      {
        relId: "rId1",
        type: PACKAGE_RELATIONSHIP,
        target: `../embeddings/${exWorkbook.split("/").pop()}`,
        name: exWorkbook,
        contentType: WORKBOOK_CONTENT_TYPE,
        data: chartWorkbook(chartExData(spec), { raw: true }),
      },
    ],
  })
  const requires = chartExRequires(spec)
  const exGraphic =
    `<a:graphicData uri="${CHARTEX_NS}"><cx:chart xmlns:cx="${CHARTEX_NS}" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="${exRelId}"/></a:graphicData>`
  return (
    `<mc:AlternateContent xmlns:mc="${MC_NS}"><mc:Choice xmlns:${requires}="${CHARTEX_REQUIRES[requires]}" Requires="${requires}">` +
    `${drawingOf(exGraphic)}</mc:Choice><mc:Fallback>${fallback}</mc:Fallback></mc:AlternateContent>`
  )
}

/** A region's name as compared: no case, accents or punctuation. */
function regionKey(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

/**
 * A Map opened from Word and changed in the app (values, colours, labels, projection, area) goes back as Word's own
 * Map while every region it shows is one Word had: the outlines are Bing's, kept in the part Word wrote
 * (`cx:geoCache`), which the app cannot make. The app's picture of it is the fallback. Otherwise null: the picture.
 */
function wordMapRun(
  node: JsonNode,
  spec: ChartSpec,
  object: string,
  drawing: RunContent | undefined,
  build: InlineBuild,
): Run | null {
  if (drawing?.kind !== "drawing") {
    return null
  }
  const xml = keptChartPart(build.preserved, drawing)
  const geography = xml ? /<cx:geography\b(?:[^>]*\/>|[^]*?<\/cx:geography>)/.exec(xml)?.[0] : undefined
  const before = xml ? readChartEx(xml) : null
  if (!geography || !geography.includes("<cx:geoCache") || before?.type !== "map") {
    return null
  }
  const known = new Set(before.categories.map(regionKey))
  if (!chartExData(spec).categories.every((name) => known.has(regionKey(name)))) {
    return null
  }
  const picture = imageRun(node, build, true)
  const fallback = picture?.content.find((item) => item.kind === "drawing")
  if (!picture || fallback?.kind !== "drawing") {
    return null
  }
  const id = build.picture
  build.picture += 1
  const name = typeof node.attrs?.alt === "string" && node.attrs.alt ? node.attrs.alt : `Map ${id}`
  const drawingOf = (graphic: string) =>
    drawingXml(
      id,
      "",
      fallback.cx ?? 0,
      fallback.cy ?? 0,
      editorLayout(node),
      rotationRot(numberAttr(node.attrs?.rotate) ?? 0),
      build.section,
      object,
      { graphic, name },
    )
  return {
    ...picture,
    content: [{ ...fallback, xml: chartExChoice(spec, build, drawingOf, fallback.xml, geography) }],
  }
}

/** The editor's floating picture: its wrap and place, or null for a picture in line with the text. */
function editorLayout(node: JsonNode) {
  const attrs = node.attrs ?? {}
  const wrap = typeof attrs.wrap === "string" ? attrs.wrap : "inline"
  if (wrap === "inline" || !["square", "tight", "through", "topBottom", "behind", "front"].includes(wrap)) {
    return null
  }
  const move = attrs.anchoring === "move"
  const layout: FloatingLayout = {
    wrap: wrap as FloatingLayout["wrap"],
    x: Math.round(numberAttr(attrs.x) ?? 0),
    dy: Math.round(move ? (numberAttr(attrs.dy) ?? 0) : (numberAttr(attrs.y) ?? 0)),
    relative: move && attrs.relative !== "margin" ? "paragraph" : "margin",
    z: Math.max(1, Math.round(numberAttr(attrs.z) ?? 1)),
  }
  const side = attrs.wrapSide
  if (side === "left" || side === "right" || side === "largest" || side === "both") {
    layout.side = side
  }
  const dist = [attrs.distT, attrs.distB, attrs.distL, attrs.distR].map((value) => numberAttr(value))
  if (dist.some((value) => value !== undefined)) {
    const fallback = layout.wrap === "square" ? 12 : layout.wrap === "tight" || layout.wrap === "through" ? 6 : 0
    layout.dist = { t: dist[0] ?? 0, b: dist[1] ?? 0, l: dist[2] ?? fallback, r: dist[3] ?? fallback }
  }
  if (attrs.allowOverlap === false) {
    layout.allowOverlap = false
  }
  if (attrs.lockAnchor === true) {
    layout.locked = true
  }
  if (typeof attrs.alignH === "string" && attrs.alignH) {
    layout.alignH = attrs.alignH
  }
  if (typeof attrs.alignV === "string" && attrs.alignV) {
    layout.alignV = attrs.alignV
  }
  if (attrs.fromH === "page") {
    layout.fromH = "page"
  }
  if (
    (layout.wrap === "tight" || layout.wrap === "through") &&
    typeof attrs.wrapPoints === "string" &&
    attrs.wrapPoints
  ) {
    layout.wrapPoints = attrs.wrapPoints
    layout.wrapEdited = attrs.wrapEdited === true
  }
  return layout
}

/** The section an opened drawing sits in, whose page placed it when it was opened. */
function drawingSection(build: InlineBuild, drawing: object) {
  return build.drawingSections?.get(drawing) ?? build.section
}

/** The section each body block is in: the next section break's, or the body's last section. */
export function blockSections(blocks: Block[], last: SectionProps | null): (SectionProps | null)[] {
  const sections: (SectionProps | null)[] = []
  let section = last
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const block = blocks[index]!
    if (block.kind === "paragraph" && block.sectionBreak) {
      section = block.sectionBreak
    }
    sections[index] = section
  }
  return sections
}

/** Whether the picture still has the wrap, place and wrapping options it was opened with. */
function sameLayout(
  node: JsonNode,
  layout: DrawingLayout | undefined,
  cx: number | undefined,
  section?: SectionProps | null,
  cy?: number,
) {
  const now = editorLayout(node)
  if (!layout || !now) {
    return !layout && !now
  }
  const was = floatingLayout(layout, cx, section, cy)
  const near = (a: number | undefined, b: number | undefined) => Math.abs((a ?? 0) - (b ?? 0)) <= 1
  const sameDist =
    !now.dist ||
    (near(now.dist.t, was.dist?.t) &&
      near(now.dist.b, was.dist?.b) &&
      near(now.dist.l, was.dist?.l) &&
      near(now.dist.r, was.dist?.r))
  return (
    now.wrap === was.wrap &&
    now.relative === was.relative &&
    near(now.x, was.x) &&
    near(now.dy, was.dy) &&
    (now.side ?? "both") === (was.side ?? "both") &&
    sameDist &&
    (now.allowOverlap ?? true) === (was.allowOverlap ?? true) &&
    (now.locked ?? false) === (was.locked ?? false) &&
    (now.alignH ?? "") === (was.alignH ?? "") &&
    (now.alignV ?? "") === (was.alignV ?? "") &&
    (now.wrapPoints ?? "") === (was.wrapPoints ?? "")
  )
}

function wrapXml(layout: FloatingLayout) {
  const sides = SIDE_TO_WORD[layout.side ?? "both"]
  switch (layout.wrap) {
    case "square":
      return `<wp:wrapSquare wrapText="${sides}"/>`
    case "tight":
      return `<wp:wrapTight wrapText="${sides}">${wrapPolygon(layout)}</wp:wrapTight>`
    case "through":
      return `<wp:wrapThrough wrapText="${sides}">${wrapPolygon(layout)}</wp:wrapThrough>`
    case "topBottom":
      return `<wp:wrapTopAndBottom/>`
    default:
      return `<wp:wrapNone/>`
  }
}

/**
 * The outline Tight and Through wrap around, in Word's 21600 box: the object's own (from Word or Edit Wrap Points),
 * closed back to its start as Word writes it, else the object's rectangle.
 */
function wrapPolygon(layout: FloatingLayout) {
  const points = (layout.wrapPoints ?? "")
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(",").map(Number))
    .filter((pair): pair is [number, number] => pair.length === 2 && pair.every(Number.isFinite))
    .map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number])
  if (points.length < 3) {
    return (
      `<wp:wrapPolygon edited="0"><wp:start x="0" y="0"/><wp:lineTo x="0" y="21600"/>` +
      `<wp:lineTo x="21600" y="21600"/><wp:lineTo x="21600" y="0"/><wp:lineTo x="0" y="0"/></wp:wrapPolygon>`
    )
  }
  const [first, last] = [points[0]!, points[points.length - 1]!]
  const closed = first[0] === last[0] && first[1] === last[1] ? points : [...points, first]
  const [start, ...rest] = closed
  return (
    `<wp:wrapPolygon edited="${layout.wrapEdited ? 1 : 0}"><wp:start x="${start![0]}" y="${start![1]}"/>` +
    rest.map(([x, y]) => `<wp:lineTo x="${x}" y="${y}"/>`).join("") +
    `</wp:wrapPolygon>`
  )
}

/** wp:anchor's opening, position and wrap for a floating picture, in the order the schema wants them. */
function anchorOpen(layout: FloatingLayout, cx: number, cy: number, section?: SectionProps | null) {
  const gap = layout.wrap === "square" ? 12 : layout.wrap === "tight" || layout.wrap === "through" ? 6 : 0
  const dist = layout.dist ?? { t: 0, b: 0, l: gap, r: gap }
  const emu = (px: number) => Math.round(px * EMU_PER_PX)
  const width = cx / EMU_PER_PX
  const height = cy / EMU_PER_PX
  const onPage = layout.fromH === "page"
  // An alignment goes back while the object is still where it puts it; otherwise the offset.
  const alignH =
    layout.alignH && Math.abs(alignedX(layout.alignH, onPage, width, section) - layout.x) <= 1 ? layout.alignH : ""
  const alignV =
    layout.alignV && layout.relative === "margin" && Math.abs(alignedY(layout.alignV, height, section) - layout.dy) <= 1
      ? layout.alignV
      : ""
  const offsetX = onPage ? layout.x + pageBox(section).marginLeft : layout.x
  const positionH = alignH
    ? `<wp:align>${alignH}</wp:align>`
    : `<wp:posOffset>${Math.round(offsetX * EMU_PER_PX)}</wp:posOffset>`
  const positionV = alignV
    ? `<wp:align>${alignV}</wp:align>`
    : `<wp:posOffset>${Math.round(layout.dy * EMU_PER_PX)}</wp:posOffset>`
  return (
    `<wp:anchor distT="${emu(dist.t)}" distB="${emu(dist.b)}" distL="${emu(dist.l)}" distR="${emu(dist.r)}" ` +
    `simplePos="0" relativeHeight="${layout.z}" behindDoc="${layout.wrap === "behind" ? 1 : 0}" ` +
    `locked="${layout.locked ? 1 : 0}" layoutInCell="1" allowOverlap="${layout.allowOverlap === false ? 0 : 1}">` +
    `<wp:simplePos x="0" y="0"/>` +
    `<wp:positionH relativeFrom="${onPage ? "page" : "margin"}">${positionH}</wp:positionH>` +
    `<wp:positionV relativeFrom="${layout.relative}">${positionV}</wp:positionV>` +
    `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    wrapXml(layout)
  )
}

export type PictureDrawingFormat = {
  blip: string
  srcRect: string
  geometry: string
  line: string
  effects: string
  /** `a:xfrm`'s flipH / flipV attributes. */
  flips: string
}

/** The crop as `a:srcRect` writes it: each side in 1000ths of a percent, negative for Fit's empty room. */
function cropRect(attrs: Record<string, unknown>) {
  const side = (key: string) => Math.round(Math.max(-100, Math.min(95, Number(attrs[key]) || 0)) * 1000)
  return { l: side("cropL"), t: side("cropT"), r: side("cropR"), b: side("cropB") }
}

/** True when the picture is cropped as the source drawing was (or neither is). */
function sameCrop(attrs: Record<string, unknown>, source?: { l: number; t: number; r: number; b: number }) {
  const now = cropRect(attrs)
  const before = source ?? { l: 0, t: 0, r: 0, b: 0 }
  return (["l", "t", "r", "b"] as const).every((side) => Math.abs(now[side] - before[side]) < 50)
}

const EMU_PER_PT = 12700

/**
 * A picture's formatting as DrawingML: brightness and contrast (`a:lum`), recolours, transparency
 * (`a:alphaModFix`), the frame's shape and border (`a:ln`), and shadow, glow, soft edges and reflection
 * (`a:effectLst`). Saturation and the artistic effects have no counterpart Word reads, so they stay in the app.
 */
export function pictureDrawingFormat(attrs: Record<string, unknown>): PictureDrawingFormat {
  const blip: string[] = []
  const brightness = Number(attrs.brightness) || 0
  const contrast = Number(attrs.contrast) || 0
  const recolor = String(attrs.recolor || "")
  if (recolor === "washout") {
    blip.push('<a:lum bright="70000" contrast="-70000"/>')
  } else if (brightness || contrast) {
    blip.push(`<a:lum bright="${Math.round(brightness * 1000)}" contrast="${Math.round(contrast * 1000)}"/>`)
  }
  if (recolor === "grayscale") {
    blip.push("<a:grayscl/>")
  } else if (recolor === "black-white") {
    blip.push('<a:biLevel thresh="50000"/>')
  }
  const transparency = Math.max(0, Math.min(100, Number(attrs.transparency) || 0))
  if (transparency) {
    blip.push(`<a:alphaModFix amt="${Math.round((100 - transparency) * 1000)}"/>`)
  }
  const frame = String(attrs.frame || "")
  const geometry = presetOfFrame(frame)
  const border = /^#[0-9a-f]{6}$/i.test(String(attrs.border || "")) ? String(attrs.border).slice(1) : ""
  const dash = String(attrs.borderDash || "")
  const width = Number(attrs.borderWidth) > 0 ? Number(attrs.borderWidth) : 1.5
  const line = border
    ? `<a:ln w="${Math.round(width * EMU_PER_PT)}"><a:solidFill><a:srgbClr val="${border}"/></a:solidFill>` +
      `${dash === "dot" ? '<a:prstDash val="sysDot"/>' : dash === "dash" ? '<a:prstDash val="dash"/>' : ""}</a:ln>`
    : ""
  // In the order a:effectLst takes them: glow, shadow, reflection, soft edges.
  const effects: string[] = []
  const [glowColor, glowSize] = String(attrs.glow || "").split(":")
  if (glowColor && /^#[0-9a-f]{6}$/i.test(glowColor)) {
    effects.push(
      `<a:glow rad="${Math.round((Number(glowSize) || 8) * EMU_PER_PT)}"><a:srgbClr val="${glowColor.slice(1)}">` +
        '<a:alpha val="40000"/></a:srgbClr></a:glow>',
    )
  }
  const shadow = String(attrs.shadow || "") || (attrs.effect === "shadow" ? "outer-br" : "")
  if (shadow) {
    effects.push(
      '<a:outerShdw blurRad="50800" dist="38100" dir="2700000" algn="tl" rotWithShape="0">' +
        '<a:prstClr val="black"><a:alpha val="40000"/></a:prstClr></a:outerShdw>',
    )
  }
  if (attrs.reflection) {
    effects.push(
      '<a:reflection blurRad="6350" stA="52000" endA="300" endPos="35000" dir="5400000" sy="-100000" algn="bl" rotWithShape="0"/>',
    )
  }
  const soft = Number(attrs.softEdge) || 0
  if (soft) {
    effects.push(`<a:softEdge rad="${Math.round(soft * EMU_PER_PT)}"/>`)
  }
  const crop = cropRect(attrs)
  const srcRect =
    crop.l || crop.t || crop.r || crop.b
      ? `<a:srcRect${(["l", "t", "r", "b"] as const).map((side) => (crop[side] ? ` ${side}="${crop[side]}"` : "")).join("")}/>`
      : ""
  return {
    blip: blip.join(""),
    srcRect,
    geometry,
    line,
    effects: effects.length ? `<a:effectLst>${effects.join("")}</a:effectLst>` : "",
    flips: `${attrs.flipH ? ' flipH="1"' : ""}${attrs.flipV ? ' flipV="1"' : ""}`,
  }
}

function drawingXml(
  id: number,
  relId: string,
  cx: number,
  cy: number,
  layout: FloatingLayout | null = null,
  rot = 0,
  section?: SectionProps | null,
  object?: string,
  /** A graphic other than a picture (a chart), and its name. */
  other?: { graphic: string; name: string },
  /** The picture's own formatting (21.2): what goes in its `a:blip` and `pic:spPr`. */
  format?: PictureDrawingFormat,
) {
  // The app's own object (a shape, chart, 3D model…) rides along with its picture, to open as itself again.
  const name = other ? escapeHtml(other.name) : object ? `Object ${id}` : `Picture ${id}`
  const docPr = object
    ? `<wp:docPr id="${id}" name="${name}"><a:extLst><a:ext uri="{6F1C2B7E-3A55-4E0B-9C1D-2B7A9E5F4C11}">` +
      `<ink:object xmlns:ink="${INKSPIRE_OBJECT_NS}" data="${object}"/></a:ext></a:extLst></wp:docPr>`
    : `<wp:docPr id="${id}" name="${name}"/>`
  const open = layout
    ? anchorOpen(layout, cx, cy, section)
    : `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>`
  return (
    `<w:drawing xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ` +
    `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
    `xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    open +
    docPr +
    `<wp:cNvGraphicFramePr/>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
    (other?.graphic ??
      `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:nvPicPr><pic:cNvPr id="${id}" name=""/><pic:cNvPicPr/></pic:nvPicPr>` +
        `<pic:blipFill>${format?.blip ? `<a:blip r:embed="${relId}">${format.blip}</a:blip>` : `<a:blip r:embed="${relId}"/>`}${format?.srcRect ?? ""}<a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm${rot ? ` rot="${rot}"` : ""}${format?.flips ?? ""}><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
        `<a:prstGeom prst="${format?.geometry ?? "rect"}"><a:avLst/></a:prstGeom>${format?.line ?? ""}${format?.effects ?? ""}</pic:spPr></pic:pic>` +
        `</a:graphicData>`) +
    `</a:graphic></wp:${layout ? "anchor" : "inline"}></w:drawing>`
  )
}

// ---------------------------------------------------------------------------------------------------------------
// Comments on save
// ---------------------------------------------------------------------------------------------------------------

/** Numeric Word ids for the comments and replies found in the editor. */
export type CommentIds = { main: Map<string, number>; replies: Map<string, number[]> }

/**
 * comments.xml for the comments in the editor. Unchanged comments keep the source part as it was; otherwise the
 * part is rebuilt, reusing a source comment's formatted text while its plain text still matches.
 */
export function commentsFromEditor(
  found: Map<string, EditorComment>,
  source: CommentPart | undefined,
): { part: CommentPart | undefined; ids: CommentIds } {
  const ids: CommentIds = { main: new Map(), replies: new Map() }
  if (found.size === 0) {
    return { part: undefined, ids }
  }
  const sourceViews = commentViews(source).views
  const unchanged =
    source !== undefined &&
    sourceViews.size === found.size &&
    [...found].every(([id, view]) => {
      const before = sourceViews.get(Number(id))
      return /^\d+$/.test(id) && before !== undefined && sameComment(before, view)
    })
  if (unchanged && source) {
    for (const [id, view] of found) {
      ids.main.set(id, Number(id))
      ids.replies.set(
        id,
        view.replies.map((reply) => Number(reply.id)),
      )
    }
    return { part: source, ids }
  }
  const sourceItems = new Map((source?.items ?? []).map((item) => [item.id, item]))
  const used = new Set<number>()
  const usedParaIds = new Set<string>()
  let nextId = 0
  let nextParaId = 0x10000000
  const takeId = (wanted: string) => {
    const number = /^\d+$/.test(wanted) ? Number(wanted) : NaN
    if (Number.isFinite(number) && !used.has(number)) {
      used.add(number)
      return number
    }
    while (used.has(nextId) || [...found.keys()].includes(String(nextId))) {
      nextId += 1
    }
    used.add(nextId)
    return nextId
  }
  const takeParaId = (wanted: string | undefined) => {
    if (wanted && !usedParaIds.has(wanted)) {
      usedParaIds.add(wanted)
      return wanted
    }
    let id = nextParaId.toString(16).toUpperCase().padStart(8, "0")
    while (usedParaIds.has(id)) {
      nextParaId += 1
      id = nextParaId.toString(16).toUpperCase().padStart(8, "0")
    }
    nextParaId += 1
    usedParaIds.add(id)
    return id
  }
  const items: Comment[] = []
  const extended: CommentEx[] = []
  const add = (wanted: string, author: string, text: string, created: string) => {
    const id = takeId(wanted)
    const original = sourceItems.get(id)
    const keep = original && /^\d+$/.test(wanted) && commentText(original) === text
    const blocks: Block[] = keep ? structuredClone(original.blocks) : commentBlocks(text)
    const paragraphs = paragraphsIn(blocks)
    const last = paragraphs[paragraphs.length - 1]!
    last.paraId = takeParaId(keep ? last.paraId : undefined)
    items.push({
      id,
      ...(author ? { author } : {}),
      ...(created ? { date: created } : {}),
      ...(original?.initials ? { initials: original.initials } : author ? { initials: initialsOf(author) } : {}),
      blocks,
    })
    return { id, paraId: last.paraId }
  }
  for (const [editorId, view] of found) {
    const main = add(editorId, view.author, view.text, view.created)
    ids.main.set(editorId, main.id)
    extended.push({ paraId: main.paraId, ...(view.resolved ? { done: true } : {}) })
    const replyIds: number[] = []
    for (const reply of view.replies) {
      const added = add(reply.id, reply.author, reply.text, reply.created)
      replyIds.push(added.id)
      extended.push({ paraId: added.paraId, parentParaId: main.paraId, ...(view.resolved ? { done: true } : {}) })
    }
    ids.replies.set(editorId, replyIds)
  }
  const part: CommentPart = {
    ...(source?.relId ? { relId: source.relId } : {}),
    ...(source?.rootAttributes ? { rootAttributes: source.rootAttributes } : {}),
    items,
    extended,
    ...(source?.extendedRelId ? { extendedRelId: source.extendedRelId } : {}),
    ...(source?.extendedRoot ? { extendedRoot: source.extendedRoot } : {}),
  }
  return { part, ids }
}

function sameComment(before: CommentView, after: EditorComment) {
  return (
    before.author === after.author &&
    before.text === after.text &&
    before.resolved === after.resolved &&
    before.replies.length === after.replies.length &&
    before.replies.every((reply, index) => {
      const other = after.replies[index]
      return other?.id === reply.id && other.text === reply.text && other.author === reply.author
    })
  )
}

function commentBlocks(text: string): Block[] {
  return text.split("\n").map((line) => ({
    kind: "paragraph" as const,
    pPr: {},
    markRPr: {},
    inlines: line ? [{ kind: "run" as const, rPr: {}, content: [{ kind: "text" as const, text: line }] }] : [],
  }))
}

function initialsOf(author: string) {
  return author
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3)
}

/**
 * Puts commentRangeStart before the first tagged inline of each comment and commentRangeEnd plus the reference
 * run after the last one. Replies get their own markers at the same places, as Word writes them.
 */
export function placeCommentRanges(
  blocks: Block[],
  tags: Map<Inline, string[]>,
  ids: CommentIds,
  referenceProps: RunProperties = {},
) {
  const first = new Map<string, { paragraph: Paragraph; index: number }>()
  const last = new Map<string, { paragraph: Paragraph; index: number }>()
  for (const paragraph of paragraphsIn(blocks)) {
    paragraph.inlines.forEach((inline, index) => {
      for (const id of taggedIds(inline, tags)) {
        if (!first.has(id)) {
          first.set(id, { paragraph, index })
        }
        last.set(id, { paragraph, index })
      }
    })
  }
  const before = new Map<Paragraph, Map<number, Inline[]>>()
  const after = new Map<Paragraph, Map<number, Inline[]>>()
  const queue = (
    table: Map<Paragraph, Map<number, Inline[]>>,
    at: { paragraph: Paragraph; index: number },
    items: Inline[],
  ) => {
    const byIndex = table.get(at.paragraph) ?? new Map<number, Inline[]>()
    byIndex.set(at.index, [...(byIndex.get(at.index) ?? []), ...items])
    table.set(at.paragraph, byIndex)
  }
  for (const [editorId, start] of first) {
    const main = ids.main.get(editorId)
    const end = last.get(editorId)
    if (main === undefined || !end) {
      continue
    }
    const all = [main, ...(ids.replies.get(editorId) ?? [])]
    queue(
      before,
      start,
      all.map((id) => ({ kind: "commentRangeStart" as const, id })),
    )
    queue(
      after,
      end,
      all.flatMap((id) => [
        { kind: "commentRangeEnd" as const, id },
        { kind: "run" as const, rPr: { ...referenceProps }, content: [{ kind: "commentReference" as const, id }] },
      ]),
    )
  }
  for (const paragraph of new Set([...before.keys(), ...after.keys()])) {
    const starts = before.get(paragraph)
    const ends = after.get(paragraph)
    paragraph.inlines = paragraph.inlines.flatMap((inline, index) => [
      ...(starts?.get(index) ?? []),
      inline,
      ...(ends?.get(index) ?? []),
    ])
  }
}

function taggedIds(inline: Inline, tags: Map<Inline, string[]>): string[] {
  const own = tags.get(inline) ?? []
  if (inline.kind === "hyperlink" || inline.kind === "ins" || inline.kind === "del") {
    return [...new Set([...own, ...inline.inlines.flatMap((child) => taggedIds(child, tags))])]
  }
  return own
}

// ---------------------------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------------------------

export function numberAttr(value: unknown) {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : NaN
  return Number.isFinite(number) ? number : undefined
}

function fontPoints(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value !== "string") {
    return undefined
  }
  const number = Number.parseFloat(value)
  if (!Number.isFinite(number)) {
    return undefined
  }
  return value.includes("px") ? (number * 72) / 96 : number
}

function fontName(value: unknown) {
  if (typeof value !== "string") {
    return undefined
  }
  const name = value.split(",")[0]?.replace(/['"]/g, "").trim()
  return name || undefined
}

function colorHex(value: unknown) {
  if (typeof value !== "string") {
    return undefined
  }
  const match = value.trim().match(/^#?([0-9a-fA-F]{6})$/)
  return match ? match[1]!.toUpperCase() : undefined
}

function decodeDataUrl(src: string) {
  const match = /^data:image\/(png|jpe?g|gif|bmp);base64,(.+)$/i.exec(src.trim())
  if (!match?.[1] || !match[2]) {
    return null
  }
  const binary = atob(match[2])
  const data = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    data[index] = binary.charCodeAt(index)
  }
  const kind = match[1].toLowerCase()
  const type = kind === "jpeg" || kind === "jpg" ? "jpg" : kind === "gif" ? "gif" : kind === "bmp" ? "bmp" : "png"
  return { data, type }
}

export function encodeBase64(data: Uint8Array) {
  const native = (data as Uint8Array & { toBase64?: () => string }).toBase64
  if (typeof native === "function") {
    return native.call(data)
  }
  // Each piece is a whole number of 3-byte groups, so the pieces join into one valid string; joining the encoded
  // pieces is several times faster than building the whole binary string first.
  const pieces: string[] = []
  for (let index = 0; index < data.length; index += 0x7ffe) {
    pieces.push(btoa(String.fromCharCode.apply(null, data.subarray(index, index + 0x7ffe) as unknown as number[])))
  }
  return pieces.join("")
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

/** The editor's underline mark attributes for Word's w:u (the five older ids keep their names). */
function underlineMarkAttrs(u: NonNullable<RunProperties["u"]>) {
  const attrs: Record<string, string> = {}
  const style = underlineIdOfWord(u.value)
  if (style !== "solid") {
    attrs.style = style
  }
  if (u.color && u.color !== "auto") {
    attrs.color = `#${u.color.toLowerCase()}`
  }
  return attrs
}

/** A `<u>` element's attributes the editor's underline mark reads back (type, colour), drawn as Word does. */
function underlineAttributes(u: NonNullable<RunProperties["u"]>) {
  const attrs = underlineMarkAttrs(u)
  if (!attrs.style && !attrs.color) {
    return ""
  }
  const parts = [` style="${underlineCss(attrs.style, attrs.color)}"`, ` data-underline="${attrs.style ?? "solid"}"`]
  if (attrs.color) {
    parts.push(` data-underline-color="${attrs.color}"`)
  }
  return parts.join("")
}

/** Word's w:u for the editor's underline mark. */
function underlineOfMark(attrs: Record<string, unknown> | undefined): NonNullable<RunProperties["u"]> {
  const value = wordUnderlineOf(typeof attrs?.style === "string" ? attrs.style : null) as UnderlineValue
  const color = wordColorOf(typeof attrs?.color === "string" ? attrs.color : null)
  return color ? { value, color } : { value }
}
