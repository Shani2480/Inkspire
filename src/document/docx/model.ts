import type { NoteProps } from "@/document/note-numbering"
import type { ElementSource } from "@/document/docx/element-source"
import type { OpcRelationship } from "@/document/docx/opc"
import type { DocumentProtection } from "@/document/review"

/** The namespace of the app's own objects kept in a drawing's docPr extension list. */
export const INKSPIRE_OBJECT_NS = "https://inkspire.app/2026/object"
/**
 * WordprocessingML model for paragraphs, runs, styles and settings (guide §8).
 * Property order follows ECMA-376-1 §17.7.2: document defaults, table style,
 * numbering, paragraph style, character style, then direct formatting.
 * Toggle properties flip at each style level. Direct formatting sets them.
 */

export const W14_NS = "http://schemas.microsoft.com/office/word/2010/wordml"
export const COMPATIBILITY_URI = "http://schemas.microsoft.com/office/word"

export const UNDERLINE_VALUES = [
  "single",
  "words",
  "double",
  "thick",
  "dotted",
  "dottedHeavy",
  "dash",
  "dashedHeavy",
  "dashLong",
  "dashLongHeavy",
  "dotDash",
  "dashDotHeavy",
  "dotDotDash",
  "dashDotDotHeavy",
  "wave",
  "wavyHeavy",
  "wavyDouble",
  "none",
] as const

export const HIGHLIGHT_VALUES = [
  "black",
  "blue",
  "cyan",
  "green",
  "magenta",
  "red",
  "yellow",
  "white",
  "darkBlue",
  "darkCyan",
  "darkGreen",
  "darkMagenta",
  "darkRed",
  "darkYellow",
  "darkGray",
  "lightGray",
  "none",
] as const

export const JC_VALUES = [
  "left",
  "center",
  "right",
  "both",
  "start",
  "end",
  "distribute",
  "mediumKashida",
  "highKashida",
  "lowKashida",
  "thaiDistribute",
  "numTab",
] as const

export const LINE_RULES = ["auto", "exact", "atLeast"] as const
export const VERTICAL_ALIGNS = ["baseline", "superscript", "subscript"] as const
export const FONT_HINTS = ["default", "eastAsia", "cs"] as const
export const BREAK_TYPES = ["textWrapping", "page", "column"] as const
export const STYLE_TYPES = ["paragraph", "character", "table", "numbering"] as const
export const SECTION_TYPES = ["nextPage", "nextColumn", "continuous", "evenPage", "oddPage"] as const
export const PAGE_ORIENTATIONS = ["portrait", "landscape"] as const
export const TABLE_WIDTH_TYPES = ["nil", "pct", "dxa", "auto"] as const
export const TAB_ALIGNS = ["clear", "left", "center", "right", "decimal", "bar", "num"] as const
export const TAB_LEADERS = ["none", "dot", "hyphen", "underscore", "heavy", "middleDot"] as const
export const HEADER_FOOTER_TYPES = ["even", "default", "first"] as const
export const FIELD_CHAR_TYPES = ["begin", "separate", "end"] as const

export type UnderlineValue = (typeof UNDERLINE_VALUES)[number]
export type HighlightValue = (typeof HIGHLIGHT_VALUES)[number]
export type JcValue = (typeof JC_VALUES)[number]
export type LineRule = (typeof LINE_RULES)[number]
export type VerticalAlign = (typeof VERTICAL_ALIGNS)[number]
export type FontHint = (typeof FONT_HINTS)[number]
export type BreakType = (typeof BREAK_TYPES)[number]
export type StyleType = (typeof STYLE_TYPES)[number]
export type SectionType = (typeof SECTION_TYPES)[number]
export type PageOrientation = (typeof PAGE_ORIENTATIONS)[number]
export type TableWidthType = (typeof TABLE_WIDTH_TYPES)[number]
export type TabAlign = (typeof TAB_ALIGNS)[number]
export type TabLeader = (typeof TAB_LEADERS)[number]
export type HeaderFooterType = (typeof HEADER_FOOTER_TYPES)[number]
export type FieldCharType = (typeof FIELD_CHAR_TYPES)[number]

/** Toggle properties. bCs and iCs follow the same ECMA-376 rule as b and i. */
export const TOGGLE_PROPERTIES = [
  "b",
  "bCs",
  "i",
  "iCs",
  "caps",
  "smallCaps",
  "strike",
  "dstrike",
  "emboss",
  "imprint",
  "outline",
  "shadow",
  "vanish",
] as const

export type ToggleProperty = (typeof TOGGLE_PROPERTIES)[number]

export type RunFonts = {
  ascii?: string
  hAnsi?: string
  cs?: string
  eastAsia?: string
  hint?: FontHint
  asciiTheme?: string
  hAnsiTheme?: string
  eastAsiaTheme?: string
  csTheme?: string
}

export type Underline = {
  value: UnderlineValue
  color?: string
}

export type Language = {
  val?: string
  eastAsia?: string
  bidi?: string
}

export type RunProperties = {
  /** w:rPr as written, for the properties the model does not cover. */
  source?: ElementSource
  rFonts?: RunFonts
  b?: boolean
  bCs?: boolean
  i?: boolean
  iCs?: boolean
  caps?: boolean
  smallCaps?: boolean
  strike?: boolean
  dstrike?: boolean
  emboss?: boolean
  imprint?: boolean
  outline?: boolean
  shadow?: boolean
  noProof?: boolean
  vanish?: boolean
  color?: string
  /** w:color's theme colour (accent1, text1…) with its tint or shade (hex 00–FF): Word draws it from the theme. */
  colorTheme?: ThemeColorRef
  spacing?: number
  w?: number
  kern?: number
  position?: number
  sz?: number
  szCs?: number
  highlight?: HighlightValue
  u?: Underline
  /** The box round the text (Borders and Shading > Apply to Text). */
  bdr?: Border
  /** The text's shading: fill and pattern. */
  shd?: Shading
  vertAlign?: VerticalAlign
  rStyle?: string
  lang?: Language
  /** Previous run properties, kept when a tracked formatting change is present. */
  rPrChange?: RunPropertyChange
}

export type RevisionMark = {
  id: number
  author?: string
  date?: string
}

export type RunPropertyChange = RevisionMark & { rPr: RunProperties }

export type Spacing = {
  before?: number
  after?: number
  line?: number
  lineRule?: LineRule
}

export type Indent = {
  left?: number
  right?: number
  hanging?: number
  firstLine?: number
}

export type NumberingRef = {
  ilvl?: number
  numId?: number
  /** Taken from the paragraph's style when it was opened (`applyStyleNumbering`): saving leaves it to the style. */
  fromStyle?: boolean
}

export type TabStop = { val: TabAlign; leader?: TabLeader; pos: number }

export type TightWrap = "none" | "allLines" | "firstAndLastLine" | "firstLineOnly" | "lastLineOnly"

/** w:pBdr; `between` is the line between paragraphs that share these borders (Inside Horizontal Border). */
export type ParagraphBorders = { top?: Border; left?: Border; bottom?: Border; right?: Border; between?: Border }

export type ParagraphProperties = {
  /** w:pPr as written (with pStyle, the mark's rPr, and sectPr when on a paragraph). */
  source?: ElementSource
  keepNext?: boolean
  keepLines?: boolean
  pageBreakBefore?: boolean
  widowControl?: boolean
  numPr?: NumberingRef
  tabs?: TabStop[]
  spacing?: Spacing
  ind?: Indent
  jc?: JcValue
  outlineLvl?: number
  /** w:suppressLineNumbers, w:suppressAutoHyphens, w:mirrorIndents (22.8). */
  suppressLineNumbers?: boolean
  suppressAutoHyphens?: boolean
  mirrorIndents?: boolean
  /** w:textboxTightWrap: how text in a text box wraps tightly around a shape. */
  textboxTightWrap?: TightWrap
  /** w:pBdr: the lines around the paragraph (21.30). */
  borders?: ParagraphBorders
  /** w:shd: the paragraph's fill. */
  shading?: Shading
  /** No space before or after when the neighbouring paragraph has the same style. */
  contextualSpacing?: boolean
  /** w:snapToGrid: false sets the paragraph's lines off the document grid. */
  snapToGrid?: boolean
  /**
   * w:wordWrap: false lets Latin text break inside a word (East Asian line breaking). Read for drawing only
   * (`halfSpaceOf`); saving keeps it from the source.
   */
  wordWrap?: boolean
  /**
   * w:framePr with w:dropCap: this paragraph is a drop cap, the large letter of the paragraph after it. `lines` is
   * how many lines it drops, `hSpace` its distance from the text (twips). Other frames stay in `source`.
   */
  dropCap?: DropCapFrame
}

export type DropCapFrame = { kind: "drop" | "margin"; lines: number; hSpace?: number }

/** How a section numbers its lines: every `countBy`th from `start`, `distance` twips from the text. */
export type LineNumbering = {
  countBy?: number
  start?: number
  distance?: number
  restart?: "continuous" | "newPage" | "newSection"
}

/** w:pgNumType: the number the section's first page takes (absent: it goes on from the previous section) and how
 * the page numbers are written (`decimal`, `lowerRoman`, …); the chapter attributes are kept as Word wrote them. */
export type PageNumbering = {
  start?: number
  format?: string
  chapStyle?: number
  chapSep?: string
}

/** w:pgBorders: the section's page border, the pages that show it and what its distances are measured from. */
export type PageBorders = {
  display?: "allPages" | "firstPage" | "notFirstPage"
  offsetFrom?: "page" | "text"
  zOrder?: "front" | "back"
  top?: Border
  left?: Border
  bottom?: Border
  right?: Border
}

export type SectionProps = {
  /** w:sectPr as written. */
  source?: ElementSource
  /** The section's own footnote and endnote position and numbering (w:footnotePr, w:endnotePr). */
  footnoteProps?: NoteProps
  endnoteProps?: NoteProps
  type?: SectionType
  pageWidth?: number
  pageHeight?: number
  orient?: PageOrientation
  marginTop?: number
  marginRight?: number
  marginBottom?: number
  marginLeft?: number
  header?: number
  footer?: number
  gutter?: number
  columnCount?: number
  columnSpace?: number
  /** w:cols/@w:sep: a line between the columns. */
  columnSeparator?: boolean
  /** w:cols/@w:equalWidth="0" with its w:col children: each column's width and the space after it (twips). */
  columnWidths?: { width: number; space?: number }[]
  titlePg?: boolean
  linePitch?: number
  /** w:docGrid/@w:type: "lines" snaps lines to `linePitch`, "linesAndChars"/"snapToChars" also sets character pitch. */
  gridType?: "default" | "lines" | "linesAndChars" | "snapToChars"
  /** w:docGrid/@w:charSpace (kept as Word wrote it). */
  charSpace?: number
  /** w:lnNumType: the section's line numbers (21.37). */
  lineNumbers?: LineNumbering
  /** w:pgBorders (22.4). */
  pageBorders?: PageBorders
  /** w:pgNumType. */
  pageNumbers?: PageNumbering
  /** Header and footer parts, in the order Word wrote the references. */
  references?: HeaderFooterRef[]
}

/** A4 defaults Word writes when a body has no sectPr (w01, w02). */
export const DEFAULT_SECTION: SectionProps = {
  pageWidth: 11906,
  pageHeight: 16838,
  marginTop: 1440,
  marginRight: 1440,
  marginBottom: 1440,
  marginLeft: 1440,
  header: 708,
  footer: 708,
  gutter: 0,
  columnSpace: 708,
  linePitch: 360,
}

export const NOTE_TYPES = ["separator", "continuationSeparator", "continuationNotice"] as const
export type NoteType = (typeof NOTE_TYPES)[number]

export type RunContent =
  | { kind: "text"; text: string }
  | { kind: "delText"; text: string }
  | { kind: "tab" }
  | { kind: "break"; breakType: BreakType }
  | { kind: "instrText"; text: string }
  | { kind: "fldChar"; fieldType: FieldCharType; dirty?: boolean }
  /** A note's reference mark; with customMarkFollows the run's text after it is the mark, not a number. */
  | { kind: "footnoteReference"; id: number; customMarkFollows?: boolean }
  | { kind: "endnoteReference"; id: number; customMarkFollows?: boolean }
  | { kind: "footnoteRef" }
  | { kind: "endnoteRef" }
  | { kind: "separator" }
  | { kind: "continuationSeparator" }
  | { kind: "commentReference"; id: number }
  | { kind: "annotationRef" }
  /** Run content the model does not cover (w:sym, w:object, w:noBreakHyphen, …), kept as written. */
  | { kind: "raw"; xml: string; text: string }
  | {
      kind: "drawing"
      /** Original w:drawing, w:pict, or mc:AlternateContent, written back unchanged. */
      xml: string
      /** Text from the wps Choice. The VML fallback is not included. */
      text: string
      floating?: boolean
      /** Where a floating drawing (wp:anchor) sits and how the text wraps around it. */
      layout?: DrawingLayout
      relId?: string
      name?: string
      /** wp:docPr descr: the picture's alt text in Word. */
      description?: string
      cx?: number
      cy?: number
      /** a:xfrm rot, the turn clockwise in 60000ths of a degree. */
      rot?: number
      /** a:xfrm flipH / flipV: the picture is drawn mirrored. */
      flipH?: boolean
      flipV?: boolean
      /** a:srcRect: how much of each side of the picture is cropped away, in 1000ths of a percent. */
      crop?: { l: number; t: number; r: number; b: number }
      /** A picture's own a:prstGeom when it is not a rectangle (Crop to Shape). */
      geometry?: string
      /** An object the app saved as its picture (a shape, chart, 3D model…): its editor node, base64 JSON. */
      object?: string
      /** A text box's paragraphs (`w:txbxContent` of the wps Choice), when they are paragraphs of text only. */
      boxParagraphs?: Paragraph[]
      /**
       * A frame holding one picture and its caption (LibreOffice's captioned figure, a text box of paragraphs): the
       * caption's paragraphs without the picture, and the picture's own height in EMU. Only shown.
       */
      boxCaption?: { paragraphs: Paragraph[]; pictureCy: number }
      /** A horizontal line (Borders > Horizontal Line: a VML v:rect with o:hr), drawn as a bar. */
      rule?: HorizontalRule
    }

/**
 * Word's horizontal line: `widthPt` wide, or `pct` tenths of a percent of the column when set (o:hrpct), `heightPt`
 * tall, solid in `color` (o:hrnoshade) or Word's grey groove otherwise.
 */
export type HorizontalRule = { widthPt?: number; pct?: number; heightPt: number; color?: string; shaded: boolean }

/** One axis of a wp:anchor position: an offset in EMU or an alignment, measured from `from`. */
export type AnchorAxis = { from: string; offset?: number; align?: string }

export type DrawingLayout = {
  wrap: "none" | "square" | "tight" | "through" | "topBottom"
  behind: boolean
  h: AnchorAxis
  v: AnchorAxis
  z?: number
  /** The wrap element's wrapText: bothSides, left, right or largest. */
  wrapText?: string
  /** distT, distB, distL and distR on wp:anchor, in EMU. */
  dist?: { t: number; b: number; l: number; r: number }
  allowOverlap?: boolean
  locked?: boolean
  /**
   * Tight and Through: the outline text wraps around (`wp:wrapPolygon`), in Word's 21600 by 21600 box over the
   * object, and whether it was edited (Edit Wrap Points) rather than found by Word.
   */
  polygon?: { points: [number, number][]; edited: boolean }
}

export type Run = {
  kind: "run"
  rsidR?: string
  rPr: RunProperties
  content: RunContent[]
  /** Editor anchor (data-docx-run) linking this run to the one it was opened from. Never written. */
  key?: string
}

export type BookmarkStart = { kind: "bookmarkStart"; id: number; name: string }
export type BookmarkEnd = { kind: "bookmarkEnd"; id: number }
export type SimpleField = { kind: "simpleField"; instr: string; inlines: Inline[] }
export type Hyperlink = {
  kind: "hyperlink"
  relId?: string
  /** External target. Present when the relationship resolved. */
  target?: string
  anchor?: string
  /** The ScreenTip Word shows over the link (`w:tooltip`). */
  tooltip?: string
  history?: boolean
  inlines: Inline[]
}
export type CommentRangeStart = { kind: "commentRangeStart"; id: number }
export type CommentRangeEnd = { kind: "commentRangeEnd"; id: number }
export type Revision = RevisionMark & { kind: "ins" | "del"; inlines: Inline[] }
/** Content control, equation, or other markup kept as the original XML. */
export type RawMarkup = {
  kind: "raw"
  xml: string
  text: string
  /**
   * A table of contents control's content as read. A control written with an empty w:sdtContent is filled with
   * these blocks.
   */
  blocks?: Block[]
  controls?: ContentControl[]
}
export type Inline =
  | Run
  | BookmarkStart
  | BookmarkEnd
  | SimpleField
  | Hyperlink
  | CommentRangeStart
  | CommentRangeEnd
  | Revision
  | RawMarkup

export type Paragraph = {
  kind: "paragraph"
  paraId?: string
  textId?: string
  rsidR?: string
  rsidRPr?: string
  rsidP?: string
  styleId?: string
  pPr: ParagraphProperties
  /** Present when this paragraph ends a section that is not the last one. */
  sectionBreak?: SectionProps
  markRPr: RunProperties
  inlines: Inline[]
  /** Editor anchor (data-docx) linking this paragraph to the one it was opened from. Never written. */
  key?: string
  controls?: ContentControl[]
}

export const BORDER_VALUES = [
  "nil",
  "none",
  "single",
  "thick",
  "double",
  "dotted",
  "dashed",
  "dotDash",
  "dotDotDash",
  "triple",
  "thinThickSmallGap",
  "thickThinSmallGap",
  "thinThickThinSmallGap",
  "thinThickMediumGap",
  "thickThinMediumGap",
  "thinThickThinMediumGap",
  "thinThickLargeGap",
  "thickThinLargeGap",
  "thinThickThinLargeGap",
  "wave",
  "doubleWave",
  "dashSmallGap",
  "dashDotStroked",
  "threeDEmboss",
  "threeDEngrave",
  "outset",
  "inset",
] as const

export const SHADING_VALUES = [
  "nil",
  "clear",
  "solid",
  "horzStripe",
  "vertStripe",
  "reverseDiagStripe",
  "diagStripe",
  "horzCross",
  "diagCross",
  "thinHorzStripe",
  "thinVertStripe",
  "thinReverseDiagStripe",
  "thinDiagStripe",
  "thinHorzCross",
  "thinDiagCross",
  "pct5",
  "pct10",
  "pct12",
  "pct15",
  "pct20",
  "pct25",
  "pct30",
  "pct35",
  "pct37",
  "pct40",
  "pct45",
  "pct50",
  "pct55",
  "pct60",
  "pct62",
  "pct65",
  "pct70",
  "pct75",
  "pct80",
  "pct85",
  "pct87",
  "pct90",
  "pct95",
] as const

export const NUMBER_FORMATS = [
  "decimal",
  "upperRoman",
  "lowerRoman",
  "upperLetter",
  "lowerLetter",
  "ordinal",
  "cardinalText",
  "ordinalText",
  "hex",
  "bullet",
  "decimalZero",
  "none",
  "numberInDash",
] as const

export const MULTI_LEVEL_TYPES = ["singleLevel", "multilevel", "hybridMultilevel"] as const
export const TABLE_LAYOUTS = ["fixed", "autofit"] as const
export const MERGE_VALUES = ["restart", "continue"] as const

export type BorderValue = (typeof BORDER_VALUES)[number]
export type ShadingValue = (typeof SHADING_VALUES)[number]
export type NumberFormat = (typeof NUMBER_FORMATS)[number]
export type MultiLevelType = (typeof MULTI_LEVEL_TYPES)[number]
export type TableLayout = (typeof TABLE_LAYOUTS)[number]
export type MergeValue = (typeof MERGE_VALUES)[number]

/**
 * One w:top / w:bottom … border: its line, width in eighths of a point, gap in points, colour, Word's shadow, and its
 * frame effect (the 3-D setting, which reverses the line's inner and outer edges).
 */
/** A colour taken from the theme (accent1, text1…) with its tint or shade (hex 00–FF); Word draws it from the theme. */
export type ThemeColorRef = { name: string; tint?: string; shade?: string }

export type Border = {
  value: BorderValue
  sz?: number
  space?: number
  color?: string
  /** w:themeColor with w:themeTint / w:themeShade: the line's colour follows the theme. */
  colorTheme?: ThemeColorRef
  shadow?: boolean
  frame?: boolean
}
export type TableBorders = {
  top?: Border
  left?: Border
  bottom?: Border
  right?: Border
  insideH?: Border
  insideV?: Border
  /** A cell's diagonal lines, top-left to bottom-right and top-right to bottom-left. */
  tl2br?: Border
  tr2bl?: Border
}
export type TableLook = {
  val?: string
  firstRow?: boolean
  lastRow?: boolean
  firstColumn?: boolean
  lastColumn?: boolean
  noHBand?: boolean
  noVBand?: boolean
}
export type CellMargin = { value: number; type: TableWidthType }
export type CellMargins = { top?: CellMargin; left?: CellMargin; bottom?: CellMargin; right?: CellMargin }
export type Shading = {
  value: ShadingValue
  color?: string
  fill?: string
  /** w:themeColor / w:themeTint / w:themeShade of the pattern colour. */
  colorTheme?: ThemeColorRef
  /** w:themeFill / w:themeFillTint / w:themeFillShade: the fill follows the theme. */
  fillTheme?: ThemeColorRef
}
export type TableWidth = { value: number; type: TableWidthType }
/** How cells look beyond their shading. Shown in the editor; saving writes w:tcPr from its source. */
export type CellLook = { borders?: TableBorders; margins?: CellMargins; vAlign?: "top" | "center" | "bottom" }

/** One part of a table style: the whole table, or a conditional part such as the header row. */
export type TableStylePart = {
  pPr: ParagraphProperties
  rPr: RunProperties
  shading?: Shading
  /** w:tblBorders (whole table) or w:tcBorders (conditional parts). */
  borders?: TableBorders
  margins?: CellMargins
  vAlign?: CellLook["vAlign"]
}
export const TABLE_CONDITIONS = [
  "band1Vert",
  "band2Vert",
  "band1Horz",
  "band2Horz",
  "firstCol",
  "lastCol",
  "firstRow",
  "lastRow",
  "neCell",
  "nwCell",
  "seCell",
  "swCell",
] as const
export type TableCondition = (typeof TABLE_CONDITIONS)[number]
/** A table style's formatting, read for display. */
export type TableStyleFormat = {
  whole: TableStylePart
  conditions: Partial<Record<TableCondition, TableStylePart>>
}

export type TableCell = {
  /** Paragraphs, nested tables, and block content controls, in order. */
  blocks: Block[]
  width?: TableWidth
  /** w:noWrap and w:tcFitText (Cell Options). */
  noWrap?: boolean
  fitText?: boolean
  gridSpan?: number
  vMerge?: MergeValue
  shading?: Shading
  look?: CellLook
  /** w:tcPr as written. */
  source?: ElementSource
}
export type TableRow = {
  header?: boolean
  /** w:cantSplit: the row is not broken across pages. */
  cantSplit?: boolean
  /** w:trHeight: twips, and whether the row may grow past it (atLeast, the default) or not (exact). */
  height?: { value: number; rule?: "atLeast" | "exact" }
  cellMargins?: CellMargins
  cells: TableCell[]
  /** w:trPr as written. */
  source?: ElementSource
  /** w:tblPrEx as written. */
  exceptionSource?: ElementSource
  /** The row's own table borders (w:tblPrEx/w:tblBorders), drawn over the table's; saved from exceptionSource. */
  exceptionBorders?: TableBorders
}
/** w:tblpPr: a table text wraps around, and where it sits. Distances are in twips. */
export type TablePosition = {
  leftFromText?: number
  rightFromText?: number
  topFromText?: number
  bottomFromText?: number
  vertAnchor?: "text" | "margin" | "page"
  horzAnchor?: "text" | "margin" | "page"
  tblpXSpec?: "left" | "center" | "right" | "inside" | "outside"
  tblpX?: number
  tblpYSpec?: "inline" | "top" | "center" | "bottom" | "inside" | "outside"
  tblpY?: number
}

export type Table = {
  kind: "table"
  /** w:tblStyle. */
  styleId?: string
  /** w:tblPr as written. */
  source?: ElementSource
  width?: TableWidth
  /** w:tblpPr and w:tblOverlap: text wraps around the table. */
  position?: TablePosition
  overlap?: "never" | "overlap"
  /** w:tblInd and w:tblCellSpacing. */
  indent?: TableWidth
  cellSpacing?: TableWidth
  borders?: TableBorders
  layout?: TableLayout
  look?: TableLook
  /** w:jc: where a table narrower than the text sits. */
  align?: "left" | "center" | "right"
  /** w:tblCaption and w:tblDescription: the table's alt text. */
  caption?: string
  description?: string
  /** w:tblCellMar, shown in the editor; saving writes w:tblPr from its source. */
  cellMargins?: CellMargins
  grid: number[]
  rows: TableRow[]
  /** Editor anchor (data-docx) linking this table to the one it was opened from. Never written. */
  key?: string
  controls?: ContentControl[]
}
/**
 * A block-level content control (w:sdt) whose content is read as ordinary blocks: its markup before and after the
 * content, as written. Each block inside carries its controls, outermost first; saving wraps consecutive blocks of
 * the same control back in it.
 */
export type ContentControl = { open: string; close: string }

export type Block = Paragraph | Table | RawMarkup

export type HeaderFooterRef = {
  kind: "header" | "footer"
  type: HeaderFooterType
  relId: string
  partName?: string
  rootAttributes?: RootAttribute[]
  blocks: Block[]
  links?: PartLinks
}

/**
 * A story part's own relationships other than hyperlinks (pictures, embedded objects), with the parts they
 * point at. Hyperlinks are modelled on the inline and written per part.
 */
export type PartLinks = {
  relationships: SavedRelationship[]
  parts: SavedPart[]
}

export type NumberingLevel = {
  ilvl: number
  start?: number
  format?: NumberFormat
  /** w:lvlRestart: the level (1-based) after which this one counts again; 0 never. Unset: after any level above. */
  restart?: number
  /** w:pStyle: the paragraph style that goes with the level. */
  pStyle?: string
  /** w:isLgl: every number in the level's text is written as a decimal (Legal numbering). */
  legal?: boolean
  /** w:suff: what follows the marker; a tab when unset. */
  suffix?: "tab" | "space" | "nothing"
  text?: string
  /** w:lvlPicBulletId: the picture bullet (`NumberingDefinitions.pictureBullets`) the level shows. */
  pictureBullet?: number
  justify?: JcValue
  pPr: ParagraphProperties
  rPr: RunProperties
}
export type AbstractNumbering = {
  id: number
  restartAfterBreak?: boolean
  nsid?: string
  multiLevelType?: MultiLevelType
  tmpl?: string
  levels: NumberingLevel[]
}
/**
 * w:lvlOverride on a w:num: a level that counts from its own start (w:startOverride, Word's Restart at 1 and Set
 * Numbering Value) or has a level of its own; `xml` is the element as written, kept on save.
 */
export type LevelOverride = { ilvl: number; startOverride?: number; level?: NumberingLevel; xml?: string }
export type NumberingInstance = {
  id: number
  abstractNumId: number
  durableId?: string
  overrides?: LevelOverride[]
}
/** w:numPicBullet: a picture a level shows as its bullet, kept as written; `image` is its picture's r:id. */
export type PictureBullet = { id: number; xml: string; image?: string }
export type NumberingDefinitions = {
  abstracts: AbstractNumbering[]
  instances: NumberingInstance[]
  pictureBullets?: PictureBullet[]
  /** w:numIdMacAtCleanup, as written. */
  macCleanup?: string
  /** numbering.xml's relationships and the parts they point at: the picture bullets' images. */
  links?: PartLinks
  /** Root declarations of a Transitional numbering.xml, written back unchanged. */
  rootAttributes?: RootAttribute[]
}

/** Declarations on the document root, kept so a Word file's namespaces survive a save. */
export type RootAttribute = { prefix: string; local: string; value: string }

export type Style = {
  id: string
  type: StyleType
  default?: boolean
  name?: string
  basedOn?: string
  next?: string
  link?: string
  pPr: ParagraphProperties
  rPr: RunProperties
  /** Borders, shading, and conditional formatting of a table style. */
  table?: TableStyleFormat
  /** The w:style element as read. Written back as-is while the modelled fields still match `model`. */
  raw?: SourceMarkup
}

export type StyleCatalog = {
  docDefaults: { pPr: ParagraphProperties; rPr: RunProperties }
  /**
   * What Word draws with where the file leaves its defaults out (no styles part, no w:pPrDefault): its own fallbacks
   * over `docDefaults`. Display only; saving writes `docDefaults` as read.
   */
  wordDefaults?: { pPr: ParagraphProperties; rPr: RunProperties }
  styles: Style[]
  /**
   * Every child of w:styles as written (latentStyles, docDefaults, styles), in source order, with the root's
   * namespace declarations, plus a fingerprint of docDefaults as read.
   */
  raw?: { rootAttributes: RootAttribute[]; children: { name: string; xml: string }[]; docDefaults: string }
}

/** Source markup plus a fingerprint of the model it was read into. */
export type SourceMarkup = { xml: string; model: string }

/** Fingerprint of a style's modelled fields, used to tell whether the source markup is still accurate. */
export function styleFingerprint(style: Style) {
  return JSON.stringify({ ...style, raw: undefined })
}

export function docDefaultsFingerprint(catalog: StyleCatalog) {
  return JSON.stringify(catalog.docDefaults)
}

export type Settings = {
  /** Stored value. Null means the element was absent; Word treats that as mode 12. */
  compatibilityMode: number | null
  /** w:compat/w:adjustLineHeightInTable: table text is set on the document grid too (read only; kept on save). */
  adjustLineHeightInTable?: boolean
  /**
   * w:compat/w:balanceSingleByteDoubleByteWidth: in a paragraph with w:wordWrap off, Word draws each space half an
   * em wide, except in runs whose East Asian language is Korean (measured in Word, 2026-11-26). Read only.
   */
  balanceSingleByteDoubleByteWidth?: boolean
  rsidRoot?: string
  rsids: string[]
  defaultTabStop?: number
  /** Different odd and even pages. Absent means the element was not in settings. */
  evenAndOddHeaders?: boolean
  /** Page border Options: align paragraph borders and table edges with the page border. */
  alignBordersAndEdges?: boolean
  /** Page border Options: Surround header and Surround footer off. */
  bordersDoNotSurroundHeader?: boolean
  bordersDoNotSurroundFooter?: boolean
  /** Track Changes is on (w:trackRevisions). Absent means the element was not in settings. */
  trackRevisions?: boolean
  /** Restrict Editing / Lock Tracking (w:documentProtection); null when it was taken off. */
  protection?: DocumentProtection | null
  /** Info > Protect Document > Always Open Read-Only (w:writeProtection w:recommended). Absent: as the file had it. */
  readOnlyRecommended?: boolean
  /** Options > Proofing > Hide spelling / grammar errors in this document only. Absent: as the file had it. */
  hideSpellingErrors?: boolean
  hideGrammaticalErrors?: boolean
  /** Separator note ids listed in w:footnotePr, including -1 and 0. */
  footnotePr?: number[]
  /** Footnote position and numbering for the document (w:footnotePr's pos, numFmt, numStart, numRestart). */
  footnoteProps?: NoteProps
  /** Endnote position and numbering for the document. */
  endnoteProps?: NoteProps
  /** Separator note ids listed in w:endnotePr. */
  endnotePr?: number[]
  /**
   * Every child of w:settings as written, in source order, with the root's namespace declarations.
   * The writer swaps in the modelled elements and keeps the rest (zoom, compat flags, themeFontLang…) as they were.
   */
  raw?: { rootAttributes: RootAttribute[]; children: { name: string; xml: string }[] }
  /** The settings part's external relationships (w:attachedTemplate, mail merge sources), kept as read. */
  relationships?: OpcRelationship[]
}

export type Note = {
  id: number
  type?: NoteType
  blocks: Block[]
}

export type NotePart = {
  relId?: string
  rootAttributes?: RootAttribute[]
  items: Note[]
  links?: PartLinks
}

export type Comment = {
  id: number
  author?: string
  date?: string
  initials?: string
  blocks: Block[]
}

export type CommentEx = {
  paraId: string
  parentParaId?: string
  done?: boolean
}

export type CommentId = {
  paraId: string
  durableId: string
}

export type CommentExtensible = {
  durableId: string
  dateUtc?: string
}

export type CommentPart = {
  relId?: string
  rootAttributes?: RootAttribute[]
  items: Comment[]
  links?: PartLinks
  extended?: CommentEx[]
  extendedRelId?: string
  extendedRoot?: RootAttribute[]
  ids?: CommentId[]
  idsRelId?: string
  idsRoot?: RootAttribute[]
  extensible?: CommentExtensible[]
  extensibleRelId?: string
  extensibleRoot?: RootAttribute[]
}

export type Person = {
  author: string
  providerId?: string
  userId?: string
}

export type PeoplePart = {
  relId?: string
  rootAttributes?: RootAttribute[]
  items: Person[]
}

export type WordNote = { code: string; message: string }

export type SavedPart = {
  name: string
  contentType: string
  data: Uint8Array
}

export type SavedRelationship = {
  id: string
  type: string
  target: string
  targetMode: "Internal" | "External"
  partName: string | null
}

export type MediaPart = SavedPart & {
  relId: string
  type: string
  target: string
  /** Parts this part points at with its own relationships: a chart's embedded workbook. */
  related?: MediaPart[]
}

/** Glossary sub-package copied as opaque parts, including its own relationships. */
export type GlossaryPackage = {
  relId: string
  type: string
  target: string
  partName: string
  parts: SavedPart[]
  relationships: { source: string; items: SavedRelationship[] }[]
}

export type WordDocument = {
  blocks: Block[]
  /** Null when w:body has no sectPr. */
  section: SectionProps | null
  styles: StyleCatalog
  numbering: NumberingDefinitions
  settings: Settings
  /** Present when the document was read from WordprocessingML. */
  rootAttributes?: RootAttribute[]
  footnotes?: NotePart
  endnotes?: NotePart
  comments?: CommentPart
  people?: PeoplePart
  media?: MediaPart[]
  glossary?: GlossaryPackage
  /** Parts Word keeps but this reader does not interpret, with the relationships that point at them. */
  preserved?: PreservedPackage
  /** Embedded Excel worksheets (Insert > Table > Excel Spreadsheet), read into grids, by their relationship. */
  sheets?: { relId: string; grid: string[][]; values: string[][]; workbook: Uint8Array }[]
  notes: WordNote[]
}

export type PreservedPackage = {
  parts: SavedPart[]
  relationships: { source: string; items: SavedRelationship[] }[]
}

export function effectiveCompatibilityMode(settings: Settings) {
  return settings.compatibilityMode ?? 12
}

export function emptyNumbering(): NumberingDefinitions {
  return { abstracts: [], instances: [] }
}

/**
 * The level `ilvl` of list `numId` as Word shows it: the abstract numbering's, or the list's own override of it (a
 * level of its own, or the abstract's counting from w:startOverride).
 */
export function numberingLevel(
  numbering: NumberingDefinitions,
  numId: number,
  ilvl: number,
): NumberingLevel | undefined {
  const instance = numbering.instances.find((item) => item.id === numId)
  const abstract = numbering.abstracts.find((item) => item.id === instance?.abstractNumId)
  const level = abstract?.levels.find((item) => item.ilvl === ilvl)
  const override = instance?.overrides?.find((item) => item.ilvl === ilvl)
  const own = override?.level ?? level
  if (!own || override?.startOverride === undefined) {
    return own
  }
  return { ...own, start: override.startOverride }
}

/** U+F0B7 in the Symbol font is the bullet Word stores. Show it as •. */
export function numberingMarker(level: NumberingLevel) {
  if (level.text === "\uF0B7") {
    return "•"
  }
  return level.text ?? ""
}

export function emptyParagraph(): Paragraph {
  return { kind: "paragraph", pPr: {}, markRPr: {}, inlines: [] }
}

/** Every table, including tables nested in cells, outermost first. */
export function tablesIn(blocks: Block[]): Table[] {
  const tables: Table[] = []
  for (const block of blocks) {
    if (block.kind === "table") {
      tables.push(block, ...block.rows.flatMap((row) => row.cells.flatMap((cell) => tablesIn(cell.blocks))))
    }
  }
  return tables
}

export function paragraphsIn(blocks: Block[]): Paragraph[] {
  const paragraphs: Paragraph[] = []
  for (const block of blocks) {
    if (block.kind === "paragraph") {
      paragraphs.push(block)
      continue
    }
    if (block.kind !== "table") {
      continue
    }
    for (const row of block.rows) {
      for (const cell of row.cells) {
        paragraphs.push(...paragraphsIn(cell.blocks))
      }
    }
  }
  return paragraphs
}

/** A paragraph's text; `drawings` false leaves out the text inside its shapes and text boxes. */
export function paragraphText(paragraph: Paragraph, drawings = true) {
  return inlineText(paragraph.inlines, drawings)
}

function inlineText(inlines: Inline[], drawings = true): string {
  let text = ""
  for (const inline of inlines) {
    if (
      inline.kind === "simpleField" ||
      inline.kind === "hyperlink" ||
      inline.kind === "ins" ||
      inline.kind === "del"
    ) {
      text += inlineText(inline.inlines, drawings)
      continue
    }
    if (inline.kind === "raw") {
      text += inline.text
      continue
    }
    if (inline.kind !== "run") {
      continue
    }
    for (const content of inline.content) {
      if (content.kind === "text" || content.kind === "delText" || (drawings && content.kind === "drawing")) {
        text += content.text
      }
    }
  }
  return text
}

export function tableGrid(table: Pick<Table, "grid" | "rows">, section: SectionProps | null) {
  if (table.grid.length > 0) {
    return table.grid
  }
  // Columns, counting a merged cell as the columns it spans.
  const counts = table.rows.map((row) => row.cells.reduce((sum, cell) => sum + (cell.gridSpan ?? 1), 0))
  const columns = Math.max(1, ...counts)
  const width = contentWidth(section)
  const base = Math.floor(width / columns)
  const grid = Array.from({ length: columns }, () => base)
  grid[columns - 1] += width - base * columns
  return grid
}

export function resolveRunProperties(input: {
  styles: StyleCatalog
  paragraphStyleId?: string
  characterStyleId?: string
  direct?: RunProperties
  table?: RunProperties
  numbering?: RunProperties
}): RunProperties {
  let result = applyRunLayer({}, defaultsOf(input.styles).rPr, "absolute")
  if (input.table) {
    result = applyRunLayer(result, input.table, "style")
  }
  if (input.numbering) {
    result = applyRunLayer(result, input.numbering, "style")
  }
  for (const style of styleChain(input.styles.styles, input.paragraphStyleId, "paragraph")) {
    result = applyRunLayer(result, style.rPr, "style")
  }
  for (const style of styleChain(input.styles.styles, input.characterStyleId, "character")) {
    result = applyRunLayer(result, style.rPr, "style")
  }
  if (input.direct) {
    result = applyRunLayer(result, input.direct, "absolute")
  }
  return compactRun(result)
}

/** The defaults a document is drawn with: Word's fallbacks where the file has none (`StyleCatalog.wordDefaults`). */
export function defaultsOf(styles: StyleCatalog) {
  return styles.wordDefaults ?? styles.docDefaults
}

export function resolveParagraphProperties(input: {
  styles: StyleCatalog
  paragraphStyleId?: string
  direct?: ParagraphProperties
  table?: ParagraphProperties
  numbering?: ParagraphProperties
}): ParagraphProperties {
  let result = compactParagraph(defaultsOf(input.styles).pPr)
  if (input.table) {
    result = mergeParagraph(result, input.table)
  }
  if (input.numbering) {
    result = mergeParagraph(result, input.numbering)
  }
  for (const style of styleChain(input.styles.styles, input.paragraphStyleId, "paragraph")) {
    result = mergeParagraph(result, style.pPr)
  }
  if (input.direct) {
    result = mergeParagraph(result, input.direct)
  }
  return compactParagraph(result)
}

export function sameRunProperties(left: RunProperties, right: RunProperties) {
  return JSON.stringify(compactRun(left)) === JSON.stringify(compactRun(right))
}

function contentWidth(section: SectionProps | null) {
  if (!section) {
    return DEFAULT_SECTION.pageWidth! - DEFAULT_SECTION.marginLeft! - DEFAULT_SECTION.marginRight!
  }
  const width = section.pageWidth ?? DEFAULT_SECTION.pageWidth!
  const content = width - (section.marginLeft ?? 0) - (section.marginRight ?? 0)
  return content > 0 ? content : width
}

function styleChain(styles: Style[], id: string | undefined, type: StyleType) {
  const byId = new Map(styles.map((style) => [style.id, style]))
  const found: Style[] = []
  const seen = new Set<string>()
  let current = id ? byId.get(id) : undefined
  while (current && current.type === type && !seen.has(current.id)) {
    seen.add(current.id)
    found.push(current)
    current = current.basedOn ? byId.get(current.basedOn) : undefined
  }
  return found.reverse()
}

function applyRunLayer(base: RunProperties, next: RunProperties, mode: "absolute" | "style"): RunProperties {
  return {
    rFonts: mergeFonts(base.rFonts, next.rFonts),
    b: applyToggle(base.b, next.b, mode),
    bCs: applyToggle(base.bCs, next.bCs, mode),
    i: applyToggle(base.i, next.i, mode),
    iCs: applyToggle(base.iCs, next.iCs, mode),
    caps: applyToggle(base.caps, next.caps, mode),
    smallCaps: applyToggle(base.smallCaps, next.smallCaps, mode),
    strike: applyToggle(base.strike, next.strike, mode),
    dstrike: applyToggle(base.dstrike, next.dstrike, mode),
    emboss: applyToggle(base.emboss, next.emboss, mode),
    imprint: applyToggle(base.imprint, next.imprint, mode),
    outline: applyToggle(base.outline, next.outline, mode),
    shadow: applyToggle(base.shadow, next.shadow, mode),
    noProof: next.noProof ?? base.noProof,
    vanish: applyToggle(base.vanish, next.vanish, mode),
    color: next.color ?? base.color,
    colorTheme: next.color !== undefined ? next.colorTheme : base.colorTheme,
    spacing: next.spacing ?? base.spacing,
    w: next.w ?? base.w,
    kern: next.kern ?? base.kern,
    position: next.position ?? base.position,
    sz: next.sz ?? base.sz,
    szCs: next.szCs ?? base.szCs,
    highlight: next.highlight ?? base.highlight,
    shd: next.shd ?? base.shd,
    bdr: next.bdr ?? base.bdr,
    u: next.u ?? base.u,
    vertAlign: next.vertAlign ?? base.vertAlign,
    lang: mergeLanguage(base.lang, next.lang),
  }
}

function applyToggle(current: boolean | undefined, specified: boolean | undefined, mode: "absolute" | "style") {
  if (specified === undefined) {
    return current
  }
  if (mode === "absolute") {
    return specified
  }
  return specified ? !current : false
}

export function mergeFonts(base: RunFonts | undefined, next: RunFonts | undefined): RunFonts | undefined {
  if (!next) {
    return base
  }
  // Each script's typeface is one setting written two ways, by name or as a theme font (the theme wins on one
  // element). A level that names either replaces both: a run's own w:ascii="Arial" shows Arial under a style or
  // document default of w:asciiTheme="minorHAnsi", as in Word.
  const slot = (name: "ascii" | "hAnsi" | "cs" | "eastAsia") => {
    const theme = `${name}Theme` as const
    return next[name] !== undefined || next[theme] !== undefined
      ? { [name]: next[name], [theme]: next[theme] }
      : { [name]: base?.[name], [theme]: base?.[theme] }
  }
  return {
    ...slot("ascii"),
    ...slot("hAnsi"),
    ...slot("cs"),
    ...slot("eastAsia"),
    hint: next.hint ?? base?.hint,
  } as RunFonts
}

function mergeLanguage(base: Language | undefined, next: Language | undefined): Language | undefined {
  if (!next) {
    return base
  }
  return {
    val: next.val ?? base?.val,
    eastAsia: next.eastAsia ?? base?.eastAsia,
    bidi: next.bidi ?? base?.bidi,
  }
}

function compactRun(props: RunProperties): RunProperties {
  const result: RunProperties = {}
  const fonts = compactFonts(props.rFonts)
  if (fonts) {
    result.rFonts = fonts
  }
  assignToggle(result, "b", props.b)
  assignToggle(result, "bCs", props.bCs)
  assignToggle(result, "i", props.i)
  assignToggle(result, "iCs", props.iCs)
  assignToggle(result, "caps", props.caps)
  assignToggle(result, "smallCaps", props.smallCaps)
  assignToggle(result, "strike", props.strike)
  assignToggle(result, "dstrike", props.dstrike)
  assignToggle(result, "emboss", props.emboss)
  assignToggle(result, "imprint", props.imprint)
  assignToggle(result, "outline", props.outline)
  assignToggle(result, "shadow", props.shadow)
  if (props.noProof !== undefined) {
    result.noProof = props.noProof
  }
  assignToggle(result, "vanish", props.vanish)
  if (props.color !== undefined) {
    result.color = props.color
  }
  if (props.colorTheme !== undefined) {
    result.colorTheme = { ...props.colorTheme }
  }
  if (props.spacing !== undefined) {
    result.spacing = props.spacing
  }
  if (props.w !== undefined) {
    result.w = props.w
  }
  if (props.kern !== undefined) {
    result.kern = props.kern
  }
  if (props.position !== undefined) {
    result.position = props.position
  }
  if (props.sz !== undefined) {
    result.sz = props.sz
  }
  if (props.szCs !== undefined) {
    result.szCs = props.szCs
  }
  if (props.highlight !== undefined) {
    result.highlight = props.highlight
  }
  if (props.shd) {
    result.shd = props.shd
  }
  if (props.bdr) {
    result.bdr = props.bdr
  }
  if (props.u) {
    result.u = props.u.color ? { value: props.u.value, color: props.u.color } : { value: props.u.value }
  }
  if (props.vertAlign !== undefined) {
    result.vertAlign = props.vertAlign
  }
  const lang = compactLanguage(props.lang)
  if (lang) {
    result.lang = lang
  }
  return result
}

function assignToggle(result: RunProperties, key: ToggleProperty, value: boolean | undefined) {
  if (value !== undefined) {
    result[key] = value
  }
}

function compactFonts(fonts: RunFonts | undefined): RunFonts | undefined {
  if (!fonts) {
    return undefined
  }
  const result: RunFonts = {}
  if (fonts.ascii) {
    result.ascii = fonts.ascii
  }
  if (fonts.hAnsi) {
    result.hAnsi = fonts.hAnsi
  }
  if (fonts.cs) {
    result.cs = fonts.cs
  }
  if (fonts.eastAsia) {
    result.eastAsia = fonts.eastAsia
  }
  if (fonts.hint) {
    result.hint = fonts.hint
  }
  if (fonts.asciiTheme) {
    result.asciiTheme = fonts.asciiTheme
  }
  if (fonts.hAnsiTheme) {
    result.hAnsiTheme = fonts.hAnsiTheme
  }
  if (fonts.eastAsiaTheme) {
    result.eastAsiaTheme = fonts.eastAsiaTheme
  }
  if (fonts.csTheme) {
    result.csTheme = fonts.csTheme
  }
  return result.ascii ||
    result.hAnsi ||
    result.cs ||
    result.eastAsia ||
    result.hint ||
    result.asciiTheme ||
    result.hAnsiTheme ||
    result.eastAsiaTheme ||
    result.csTheme
    ? result
    : undefined
}

function compactLanguage(lang: Language | undefined): Language | undefined {
  if (!lang) {
    return undefined
  }
  const result: Language = {}
  if (lang.val) {
    result.val = lang.val
  }
  if (lang.eastAsia) {
    result.eastAsia = lang.eastAsia
  }
  if (lang.bidi) {
    result.bidi = lang.bidi
  }
  return result.val || result.eastAsia || result.bidi ? result : undefined
}

function mergeParagraph(base: ParagraphProperties, next: ParagraphProperties): ParagraphProperties {
  return compactParagraph({
    keepNext: next.keepNext ?? base.keepNext,
    keepLines: next.keepLines ?? base.keepLines,
    pageBreakBefore: next.pageBreakBefore ?? base.pageBreakBefore,
    widowControl: next.widowControl ?? base.widowControl,
    numPr: mergeNumbering(base.numPr, next.numPr),
    spacing: mergeSpacing(base.spacing, next.spacing),
    ind: mergeIndent(base.ind, next.ind),
    jc: next.jc ?? base.jc,
    outlineLvl: next.outlineLvl ?? base.outlineLvl,
    contextualSpacing: next.contextualSpacing ?? base.contextualSpacing,
    snapToGrid: next.snapToGrid ?? base.snapToGrid,
    wordWrap: next.wordWrap ?? base.wordWrap,
  })
}

function compactParagraph(props: ParagraphProperties): ParagraphProperties {
  const result: ParagraphProperties = {}
  if (props.keepNext !== undefined) {
    result.keepNext = props.keepNext
  }
  if (props.keepLines !== undefined) {
    result.keepLines = props.keepLines
  }
  if (props.pageBreakBefore !== undefined) {
    result.pageBreakBefore = props.pageBreakBefore
  }
  if (props.widowControl !== undefined) {
    result.widowControl = props.widowControl
  }
  if (props.numPr && (props.numPr.ilvl !== undefined || props.numPr.numId !== undefined)) {
    const numPr: NumberingRef = {}
    if (props.numPr.ilvl !== undefined) {
      numPr.ilvl = props.numPr.ilvl
    }
    if (props.numPr.numId !== undefined) {
      numPr.numId = props.numPr.numId
    }
    result.numPr = numPr
  }
  if (props.spacing && hasSpacing(props.spacing)) {
    result.spacing = props.spacing
  }
  if (props.ind && hasIndent(props.ind)) {
    result.ind = props.ind
  }
  if (props.jc !== undefined) {
    result.jc = props.jc
  }
  if (props.outlineLvl !== undefined) {
    result.outlineLvl = props.outlineLvl
  }
  if (props.contextualSpacing !== undefined) {
    result.contextualSpacing = props.contextualSpacing
  }
  if (props.snapToGrid !== undefined) {
    result.snapToGrid = props.snapToGrid
  }
  if (props.wordWrap !== undefined) {
    result.wordWrap = props.wordWrap
  }
  return result
}

function mergeNumbering(base: NumberingRef | undefined, next: NumberingRef | undefined) {
  if (!next) {
    return base
  }
  return { ilvl: next.ilvl ?? base?.ilvl, numId: next.numId ?? base?.numId }
}

function mergeSpacing(base: Spacing | undefined, next: Spacing | undefined) {
  if (!next) {
    return base
  }
  return {
    before: next.before ?? base?.before,
    after: next.after ?? base?.after,
    line: next.line ?? base?.line,
    lineRule: next.lineRule ?? base?.lineRule,
  }
}

function mergeIndent(base: Indent | undefined, next: Indent | undefined) {
  if (!next) {
    return base
  }
  return {
    left: next.left ?? base?.left,
    right: next.right ?? base?.right,
    hanging: next.hanging ?? base?.hanging,
    firstLine: next.firstLine ?? base?.firstLine,
  }
}

function hasSpacing(spacing: Spacing) {
  return (
    spacing.before !== undefined ||
    spacing.after !== undefined ||
    spacing.line !== undefined ||
    spacing.lineRule !== undefined
  )
}

function hasIndent(indent: Indent) {
  return (
    indent.left !== undefined ||
    indent.right !== undefined ||
    indent.hanging !== undefined ||
    indent.firstLine !== undefined
  )
}

/*
 * What each property element is generated from. The reader snapshots these and the writer compares against them,
 * so both must build the same shape (see element-source.ts).
 */
export function paragraphPropertiesInput(paragraph: Paragraph) {
  return {
    styleId: paragraph.styleId,
    pPr: paragraph.pPr,
    markRPr: paragraph.markRPr,
    sectionBreak: paragraph.sectionBreak,
  }
}

export function tablePropertiesInput(table: Table) {
  return {
    styleId: table.styleId,
    position: table.position,
    overlap: table.overlap,
    width: table.width,
    indent: table.indent,
    cellSpacing: table.cellSpacing,
    borders: table.borders,
    layout: table.layout,
    cellMargins: table.cellMargins,
    look: table.look,
    align: table.align,
    caption: table.caption,
    description: table.description,
  }
}

export function rowPropertiesInput(row: TableRow) {
  return { header: row.header, height: row.height, cantSplit: row.cantSplit }
}

export function rowExceptionsInput(row: TableRow) {
  return { cellMargins: row.cellMargins }
}

export function cellPropertiesInput(cell: TableCell) {
  return {
    width: cell.width,
    gridSpan: cell.gridSpan,
    vMerge: cell.vMerge,
    borders: cell.look?.borders,
    shading: cell.shading,
    noWrap: cell.noWrap,
    margins: cell.look?.margins,
    fitText: cell.fitText,
    vAlign: cell.look?.vAlign,
  }
}

/**
 * The numbering a paragraph style gives its paragraphs (Word's List Paragraph with `w:numPr`, 17.3.1.19): the
 * style chain's numPr, its level from the style, else the numbering level linked to the style (`w:lvl/w:pStyle`),
 * else 0. None when the chain turns numbering off (numId 0).
 */
export function styleNumbering(
  styles: Style[],
  numbering: NumberingDefinitions,
  styleId: string | undefined,
): NumberingRef | undefined {
  let found: NumberingRef | undefined
  for (const style of styleChain(styles, styleId, "paragraph")) {
    if (style.pPr.numPr) {
      found = { ...found, ...style.pPr.numPr }
    }
  }
  if (!found?.numId) {
    return undefined
  }
  let ilvl = found.ilvl
  if (ilvl === undefined) {
    for (let level = 0; level < 9 && ilvl === undefined; level += 1) {
      if (styleId && numberingLevel(numbering, found.numId, level)?.pStyle === styleId) {
        ilvl = level
      }
    }
  }
  return { numId: found.numId, ilvl: ilvl ?? 0, fromStyle: true }
}

/** Gives each paragraph without numbering of its own the numbering its style has, as Word draws it. */
export function applyStyleNumbering(doc: WordDocument, blocks: Block[] = doc.blocks) {
  for (const paragraph of paragraphsIn(blocks)) {
    if (paragraph.pPr.numPr || !paragraph.styleId) {
      continue
    }
    const numPr = styleNumbering(doc.styles.styles, doc.numbering, paragraph.styleId)
    if (numPr && numberingLevel(doc.numbering, numPr.numId!, numPr.ilvl!)) {
      paragraph.pPr = { ...paragraph.pPr, numPr }
    }
  }
}
