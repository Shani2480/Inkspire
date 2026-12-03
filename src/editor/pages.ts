import { contourOf, contourPolygon, onContourReady } from "@/editor/wrap-contour"
import {
  keepWithNextMustMove,
  lineSpill,
  linesOnPage,
  overrunsFoot,
  slackOf,
  spillPastFoot,
} from "@/editor/page-breaking"
import { useChromeExtent } from "@/document/chrome-extent"
import { pageMetrics, setupColumns, type LineNumberRestart } from "@/document/page-setup"
import { drawnPageSetup, setDrawnPageKeys } from "@/document/page-frames"
import { columnsBlockwise, drawnColumns, sectionAt, type SectionChrome } from "@/document/sections"
import { columnBoxes } from "@/document/column-widths"
import { columnCountAttr } from "@/editor/columns"
import { applySqueezes } from "@/editor/justify-squeeze"
import { useDocumentStore } from "@/document/store"
import { useViewStore } from "@/document/view"
import {
  clearOfFloats,
  floatPlace,
  floatSide,
  parseFloatValue,
  type FloatFrame,
  type FloatRect,
} from "@/editor/table-float"
import { PX_PER_CM } from "@/editor/table-props"
import { katexIfLoaded, loadKatex } from "@/lib/katex-lazy"
import type { PageMetrics } from "@/document/page-setup"
import {
  isFloating,
  isObjectNode,
  objectAnchoring,
  objectLeft,
  objectTop,
  objectWrap,
  placeFlowObjects,
  wrapGaps,
  wrapSide,
  wrapsBeside,
} from "@/editor/objects"
import { rotatedBounds } from "@/editor/object-rotate"
import {
  cutColumnGuides,
  fitColumnBlockGaps,
  cutShadedBlocks,
  cutSplitRows,
  finishPageGrid,
  holdObserver,
  preparePageMeasure,
  regridNow,
} from "@/editor/page-grid"
import { Extension } from "@tiptap/core"

declare module "@tiptap/core" {
  interface Storage {
    pagination: PaginationStorage
  }
}
import type { Node as ProseNode } from "@tiptap/pm/model"
import { Plugin, PluginKey } from "@tiptap/pm/state"
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view"
import {
  continuationHtml,
  createNotesBox,
  notesHeight,
  notesIn,
  notesPartHeights,
  noteTextsVersion,
  type NoteRef,
} from "@/editor/page-notes"
import { labelsForView } from "@/editor/note-labels"
import { useNoteSettings } from "@/document/note-settings"

export const PAGE_GAP = 40

export type LineMark = {
  n: number
  pos: number
  top: number
  /** The line is an in-line object's (a picture, chart, 3D model): the number sits at its foot, on its baseline. */
  object?: boolean
}

export type PaginationStorage = {
  pageCount: number
  /**
   * The section each page is in, as the key of a section before the last (`chrome.sections`), or "" for the
   * document's own last section; and each page's number within its section's run (0 for a section's first page).
   */
  pageSections: string[]
  sectionStarts: boolean[]
  breaks: number[]
  lines: LineMark[]
  /** Last layout duration in ms (for profiling / status). */
  lastLayoutMs: number
  /** How many block measures ran in the last layout (vs cache hits). */
  lastMeasureCount: number
  lastCacheHits: number
  /** Document position from which measures were invalidated (debug / profile). */
  lastDirtyFrom: number
  /** Heaviest measure/layout pass since the counters were reset (profile). */
  peakLayoutMs: number
  peakMeasureCount: number
  peakCacheHits: number
  peakDirtyFrom: number
}

type PageBreak = {
  pos: number
  height: number
  manual: boolean
  labelTop: number
  /** Unequal columns: the page and column the break ends, and how far that column's blocks are drawn up (`lift`). */
  page?: number
  column?: number
  lift?: number
  /**
   * Columns: the height of a filler drawn before the gap, so the page's columns add up to whole columns. The browser
   * balances a multi-column flow, so a page ended early (a page break) would be drawn with its text shared out and
   * shorter than the page; filled, its columns fill from the first as Word's do and the next page starts at its top.
   */
  filler?: { height: number; fill: number; pos: number }
  /**
   * A break in a block of columns: the page's bottom margin, where the gap must start. The browser drops margins at a
   * column's end that the paginator counts, so its filler is fitted to that once drawn (`fitColumnBlockGaps`).
   */
  foot?: number
  /** A break between a table's rows that draws the table's header row again at the top of the next page. */
  header?: boolean
  /** The page's footnotes, drawn in the gap `top` px below where it starts: at the foot of the page's text. */
  notes?: { refs: NoteRef[]; top: number }
  /** A break inside the endnotes, before their paragraph at this index: drawn in the end notes (`createEndNotes`). */
  endSplit?: number
  /**
   * A break inside a block drawn by its own view, row by row (a table of contents, `data-page-rows`), before its row
   * at this index: drawn by that view (`rowGapsOf`, `drawRowGaps`).
   */
  rowSplit?: number
  /**
   * A break inside a table row (Allow row to break across pages): a gap in each cell that goes on, at the line that
   * starts the next page, the first `keep` px of it still on this page (the cell runs on to the page's foot).
   */
  cells?: CellGap[]
}

/**
 * `header`: px of the table's header row drawn again at the top of the next page, above the row's rest (Repeat as
 * header row); the first cell's gap (`draw`) draws it.
 */
type CellGap = { pos: number; height: number; keep: number; header?: number; draw?: boolean }

type PaginationSnapshot = {
  decorations: DecorationSet
  signature: string
}

export const paginationKey = new PluginKey<PaginationSnapshot>("pagination")

export const Pagination = Extension.create<unknown, PaginationStorage>({
  name: "pagination",

  addStorage() {
    return {
      pageCount: 1,
      pageSections: [""],
      sectionStarts: [true],
      breaks: [],
      lines: [],
      lastLayoutMs: 0,
      lastMeasureCount: 0,
      lastCacheHits: 0,
      lastDirtyFrom: 0,
      peakLayoutMs: 0,
      peakMeasureCount: 0,
      peakCacheHits: 0,
      peakDirtyFrom: 0,
    }
  },

  addProseMirrorPlugins() {
    return [paginationPlugin(this.storage)]
  },
})

/** `top` and `bottom` are the block's outer margins, which collapse with its neighbours' as CSS does. */
type MeasureCacheEntry =
  | { kind: "text"; node: ProseNode; lines: PageLine[]; top: number; bottom: number }
  | { kind: "block"; node: ProseNode; height: number; top: number; bottom: number }

/**
 * A paragraph's line as pagination places it; `extra`, a multiple's space below its text, may run past the foot;
 * `turned`, the page it was drawn on after a page break inside its paragraph, at that page's width (`placeLines`).
 */
type PageLine = { pos: number; height: number; extra?: number; turned?: number }

/** First document position where `before` and `after` differ. */
export function firstContentDiff(before: ProseNode, after: ProseNode): number {
  if (before.eq(after)) {
    return after.content.size
  }
  return diffPos(before, after, 0)
}

function diffPos(before: ProseNode, after: ProseNode, pos: number): number {
  if (before.isText || after.isText || before.isLeaf || after.isLeaf) {
    return pos
  }
  const count = Math.min(before.childCount, after.childCount)
  let offset = pos
  for (let index = 0; index < count; index += 1) {
    const left = before.child(index)
    const right = after.child(index)
    if (!left.eq(right)) {
      if (left.type === right.type && !left.isLeaf && !right.isLeaf) {
        return diffPos(left, right, offset + 1)
      }
      return offset
    }
    offset += left.nodeSize
  }
  return offset
}

function paginationPlugin(storage: PaginationStorage) {
  let frame = 0
  let applied = ""
  let retries = 0
  let seen: ProseNode | null = null
  let dirtyFrom = 0
  let forceFull = true
  // The editor's size once the layout's own page gaps and padding were drawn: the resize that causes needs no new
  // measures, unlike one from a font or picture loading (see the ResizeObserver below).
  let ownSize = ""
  const measureCache = new Map<number, MeasureCacheEntry>()
  let placedDoc: ProseNode | null = null
  let placing = false
  let queued = false
  let sideKey = ""
  let spanKey = ""

  return new Plugin<PaginationSnapshot>({
    key: paginationKey,
    state: {
      init() {
        return { decorations: DecorationSet.empty, signature: "" }
      },
      apply(tr, value) {
        const next = tr.getMeta(paginationKey) as PaginationSnapshot | undefined
        if (next) {
          return next
        }
        if (!tr.docChanged) {
          return value
        }
        return {
          decorations: value.decorations.map(tr.mapping, tr.doc),
          signature: value.signature,
        }
      },
    },
    props: {
      decorations(state) {
        return paginationKey.getState(state)?.decorations ?? DecorationSet.empty
      },
    },
    view(view) {
      const schedule = () => {
        if (placing) {
          queued = true
          return
        }
        queued = false
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          if (view.isDestroyed) {
            return
          }
          if (!view.dom.isConnected) {
            window.setTimeout(() => schedule(), 30)
            return
          }
          if (view.state.doc !== seen) {
            seen = view.state.doc
            retries = 0
            awaitEquations()
          }
          const pageSetup = useDocumentStore.getState().pageSetup
          const pageView = useViewStore.getState().movement === "side" ? 1 : useViewStore.getState().pageView
          const metrics = pageMetrics(pageSetup)
          const gridKey = `${pageView}|${Math.round(metrics.width)}|${Math.round(metrics.height)}|${applied}`
          if (
            applied &&
            placedDoc === view.state.doc &&
            view.dom.dataset.pageGridKey === gridKey &&
            gridIsPlaced(view, pageView)
          ) {
            retries = 0
            return
          }
          delete view.dom.dataset.pageGridKey
          placing = true
          let stable = true
          let retryLayout = false
          let columnsChanged = false
          const scroller = view.dom.closest<HTMLElement>("#document-scroll")
          const scrollTop = scroller?.scrollTop ?? 0
          const scrollLeft = scroller?.scrollLeft ?? 0
          try {
            preparePageMeasure(view, pageView, metrics)
            const from = forceFull ? 0 : dirtyFrom
            forceFull = false
            dirtyFrom = view.state.doc.content.size
            let laid: Layout | null
            try {
              laid = layoutPages(view, measureCache, from)
            } catch (error) {
              console.error(error)
              retryLayout = true
              laid = null
            }
            if (!laid) {
              retryLayout = true
              // Measures may be half-done; the retry has to start from scratch.
              forceFull = true
              measureCache.clear()
            }
            if (laid) {
              storage.lastLayoutMs = laid.layoutMs
              storage.lastMeasureCount = laid.measureCount
              storage.lastCacheHits = laid.cacheHits
              storage.lastDirtyFrom = from
              if (laid.measureCount >= storage.peakMeasureCount) {
                storage.peakLayoutMs = laid.layoutMs
                storage.peakMeasureCount = laid.measureCount
                storage.peakCacheHits = laid.cacheHits
                storage.peakDirtyFrom = from
              }
              const web = useViewStore.getState().layoutMode === "web"
              const columns = laid.columns
              const unequal = columns > 1 && laid.unequal
              const columnsWere = `${view.dom.dataset.columns ?? ""}|${view.dom.hasAttribute("data-unequal")}`
              view.dom.toggleAttribute("data-unequal", unequal)
              view.dom.style.marginBottom = ""
              if (unequal) {
                // Unequal columns are drawn block by block in one flow, which runs on below the page's later
                // columns by as much as they are drawn up.
                delete view.dom.dataset.columns
                view.dom.style.removeProperty("--column-gap")
                const pad = Math.round(laid.contentHeight - laid.lastUsed - laid.lastLift)
                view.dom.style.paddingBottom = `${Math.max(0, pad)}px`
                view.dom.style.marginBottom = pad < 0 ? `${pad}px` : ""
              } else if (columns > 1) {
                view.dom.dataset.columns = String(columns)
                view.dom.style.setProperty("--page-cols", String(columns))
                view.dom.style.setProperty("--column-gap", `${laid.columnGap}cm`)
                view.dom.style.paddingBottom = "0"
              } else {
                delete view.dom.dataset.columns
                view.dom.style.removeProperty("--column-gap")
                // The web frame is one endless page: there is no empty rest of a page to pad out.
                // The last page's footnotes are drawn in the room kept for them below its text.
                view.dom.style.paddingBottom = web
                  ? "0"
                  : `${Math.max(0, Math.round(laid.contentHeight + laid.notes.room - laid.lastUsed))}px`
              }
              if (`${view.dom.dataset.columns ?? ""}|${view.dom.hasAttribute("data-unequal")}` !== columnsWere) {
                // The blocks were measured before the editor took its columns (a document opened in columns lays
                // out once in one column): they are narrower now, so measure afresh and lay out again.
                measureCache.clear()
                forceFull = true
                columnsChanged = true
              }
              const lines = pageSetup.lineNumbers
                ? collectLineNumbers(view, pageSetup.lineNumberRestart, metrics.contentHeight, {
                    start: pageSetup.lineNumberStart,
                    countBy: pageSetup.lineNumberCountBy,
                  })
                : []
              if (laid.spanKey !== spanKey) {
                // Blocks now drawn across the columns, or no longer, have new widths: measure afresh.
                spanKey = laid.spanKey
                measureCache.clear()
                forceFull = true
              }
              if (laid.sideKey !== sideKey) {
                // The floats text wraps beside changed, so lines after them changed width: measure afresh.
                sideKey = laid.sideKey
                measureCache.clear()
                forceFull = true
              }
              placeFlowObjects(view, laid.placements)
              placeFloatingTables(view, laid.tables, metrics)
              storage.pageCount = laid.pageCount
              storage.pageSections = laid.pageSections
              setDrawnPageKeys(laid.pageSections)
              storage.sectionStarts = laid.sectionStarts
              // The first page's text starts at its own section's top margin; the canvas is padded by the last's.
              view.dom.style.marginTop = laid.firstTop && !web ? `${laid.firstTop}px` : ""
              storage.breaks = laid.breaks.map((item) => item.pos)
              storage.lines = lines
              const lineSignature = lines.map((line) => `${line.n}:${line.pos}:${line.top}`).join(",")
              const signature = `${laid.signature}|${lineSignature}`
              const expected =
                laid.breaks.reduce((count, item) => count + (item.cells?.length ?? 1), 0) +
                laid.bands.length +
                lines.length
              const stableNow = signature === applied && gapsMatch(view, expected)
              stable = stableNow
              if (!stableNow && retries <= 5) {
                retries += 1
                applied = signature
                view.dispatch(
                  view.state.tr
                    .setMeta(paginationKey, {
                      decorations: decorationsFor(
                        view.state.doc,
                        laid.breaks,
                        laid.bands,
                        lines,
                        laid.mirrors,
                        laid.cells,
                        laid.spans,
                        laid.sectionCells,
                        laid.endFiller,
                        laid.columnBreaks,
                        laid.notes,
                      ),
                      signature,
                    } satisfies PaginationSnapshot)
                    .setMeta("addToHistory", false),
                )
                ownSize = `${view.dom.offsetWidth}x${view.dom.offsetHeight}`
              } else {
                retries = 0
                if (!stableNow) {
                  applied = signature
                }
              }
              if (stableNow || retries > 5) {
                finishPageGrid(view, pageView, metrics)
                fitColumnBlockGaps(view)
                cutShadedBlocks(view)
                cutColumnGuides(view)
                cutSplitRows(view)
                view.dom.dataset.pageGridKey = `${pageView}|${Math.round(metrics.width)}|${Math.round(metrics.height)}|${applied}`
                view.dom.dataset.pageGridGaps = String(expected)
                ownSize = `${view.dom.offsetWidth}x${view.dom.offsetHeight}`
                placedDoc = view.state.doc
                if (pageView > 1) {
                  const token = pageView
                  const restore = () => {
                    if (view.isDestroyed) {
                      return
                    }
                    const current = useViewStore.getState().movement === "side" ? 1 : useViewStore.getState().pageView
                    if (current !== token) {
                      return
                    }
                    const sample = view.dom.querySelector(
                      ":scope > p, :scope > h1, :scope > h2, :scope > h3, :scope > table, :scope > ul, :scope > ol",
                    )
                    if (sample instanceof HTMLElement && sample.style.position === "absolute") {
                      return
                    }
                    preparePageMeasure(view, token, metrics)
                    finishPageGrid(view, token, metrics)
                  }
                  window.setTimeout(restore, 50)
                  window.setTimeout(restore, 150)
                }
              }
            }
          } catch (error) {
            console.error(error)
            retryLayout = true
          } finally {
            placing = false
            // Measuring lays every page out in one column. When this frame ends before the pages are settled, put
            // them back across anyway, so that column is never painted, and keep the reader where they were.
            if (pageView > 1 && !gridIsPlaced(view, pageView)) {
              finishPageGrid(view, pageView, metrics)
            }
            if (scroller && pageView > 1) {
              scroller.scrollTop = scrollTop
              scroller.scrollLeft = scrollLeft
            }
          }
          if (queued) {
            queued = false
            schedule()
            return
          }
          if (retryLayout) {
            if (retries <= 20) {
              retries += 1
              window.setTimeout(() => schedule(), 40)
            }
            return
          }
          if ((!stable || columnsChanged) && retries <= 5) {
            schedule()
          }
        })
      }

      /**
       * Equations show their TeX source until KaTeX and its fonts have loaded, and the source is about three times as
       * wide: once they are drawn the pages are laid out again. The editor's resize did not always do it, and a
       * manual's equations stayed measured a line each, its pages drawn 200 px off their sheets from there on.
       */
      let equationsAwaited = katexIfLoaded() !== null
      const awaitEquations = () => {
        if (equationsAwaited) {
          return
        }
        let found = false
        view.state.doc.descendants((node) => {
          found ||= node.type.name === "equation"
          return !found
        })
        if (!found) {
          return
        }
        equationsAwaited = true
        void loadKatex()
          .then(() => new Promise((resolve) => requestAnimationFrame(resolve)))
          .then(() => document.fonts?.ready)
          .then(() => {
            if (view.isDestroyed) {
              return
            }
            forceFull = true
            measureCache.clear()
            placedDoc = null
            schedule()
          })
      }

      schedule()
      // While the editor is hidden (Read Mode's columns) every block measures zero, so the layout done then is wrong;
      // when it shows again the layout has to be done afresh, which the "already placed" check would otherwise skip.
      let wasHidden = false
      const observer = new ResizeObserver(() => {
        const hidden = view.dom.offsetParent === null
        const shown = wasHidden && !hidden
        if (shown) {
          applied = ""
        }
        wasHidden = hidden
        // The layout's own gaps made this size: the lines measured are still right. In a long document measuring them
        // all again each time made opening it take several full layouts.
        if (!shown && `${view.dom.offsetWidth}x${view.dom.offsetHeight}` === ownSize) {
          return
        }
        forceFull = true
        measureCache.clear()
        schedule()
      })
      observer.observe(view.dom)
      const unsubscribe = useDocumentStore.subscribe((state, previous) => {
        // A section's setup (margins, columns) lays the pages out again; its headers' text does not.
        if (
          state.pageSetup === previous.pageSetup &&
          (state.sections === previous.sections ||
            sectionSetupKey(state.sections) === sectionSetupKey(previous.sections))
        ) {
          return
        }
        forceFull = true
        measureCache.clear()
        // A change that leaves the page's size alone (line numbers, columns) must still be laid out again.
        placedDoc = null
        schedule()
      })
      const unsubscribeView = useViewStore.subscribe((state, previous) => {
        if (
          state.pageView === previous.pageView &&
          state.movement === previous.movement &&
          state.layoutMode === previous.layoutMode &&
          state.webWidth === previous.webWidth
        ) {
          return
        }
        // Multi-page and side-to-side views change block widths, so cached heights are stale.
        forceFull = true
        measureCache.clear()
        schedule()
      })
      const unsubscribeReach = useChromeExtent.subscribe(() => {
        // A header or footer grew past its margin (or shrank back): the body has a different height on every page.
        forceFull = true
        applied = ""
        schedule()
      })
      const unsubscribeNotes = useNoteSettings.subscribe((state, previous) => {
        // New note numbers (format, start, restart) change the note areas' text, and so their heights.
        if (state.settings !== previous.settings) {
          forceFull = true
          applied = ""
          schedule()
        }
      })
      const unsubscribeContour = onContourReady(() => {
        // A picture's or shape's outline finished loading: text wraps to it from now on.
        forceFull = true
        measureCache.clear()
        applied = ""
        schedule()
      })
      return {
        update(view, previous) {
          if (!view.state.doc.eq(previous.doc)) {
            const diff = firstContentDiff(previous.doc, view.state.doc)
            dirtyFrom = Math.min(dirtyFrom, diff)
            const pageView = useViewStore.getState().movement === "side" ? 1 : useViewStore.getState().pageView
            if (pageView > 1 && !placing) {
              regridNow(view, pageView, pageMetrics(useDocumentStore.getState().pageSetup))
            }
          }
          schedule()
        },
        destroy() {
          cancelAnimationFrame(frame)
          observer.disconnect()
          unsubscribe()
          measureCache.clear()
          unsubscribeView()
          unsubscribeContour()
          unsubscribeReach()
          unsubscribeNotes()
        },
      }
    },
  })
}

function gridIsPlaced(view: EditorView, pageView: number) {
  if (pageView <= 1) {
    return true
  }
  const sample = view.dom.querySelector(
    ":scope > p, :scope > h1, :scope > h2, :scope > h3, :scope > table, :scope > ul, :scope > ol",
  )
  return sample instanceof HTMLElement && sample.style.position === "absolute"
}

function gapsMatch(view: EditorView, expected: number) {
  const found = paginationKey.getState(view.state)?.decorations.find() ?? []
  return found.length === expected
}

/** The left and right margins of a paragraph with mirrored indents on an even page: its indents swapped. */
export function mirroredMargins(attrs: Record<string, unknown>) {
  const left = Math.max(0, Math.min(8, Math.round(Number(attrs.indent) || 0))) * 24
  const right = Math.max(0, Number(attrs.indentRight) || 0) * (96 / 25.4)
  return { left: Math.round(right * 100) / 100, right: left }
}

function decorationsFor(
  doc: ProseNode,
  breaks: PageBreak[],
  bands: FlowBand[],
  lines: LineMark[],
  mirrors: Layout["mirrors"] = [],
  cells: ColumnCell[] = [],
  spans: Layout["spans"] = [],
  sectionBoxes: SectionCell[] = [],
  endFiller = 0,
  columnBreaks: number[] = [],
  notes?: Layout["notes"],
) {
  const decorations: Decoration[] = []
  if (notes && (notes.endnotes.length > 0 || notes.footnotes.length > 0)) {
    const splits = notes.splits.map(
      (split) => `${split.at}/${split.height}/${split.notes ? `${split.notes.top}=${notesKey(split.notes.refs)}` : ""}`,
    )
    const key = `${notes.top}:${notesKey(notes.footnotes)}:${notesKey(notes.endnotes)}:${splits.join(",")}:${noteTextsVersion()}`
    decorations.push(
      Decoration.widget(Math.min(notes.at, doc.content.size), () => createEndNotes(notes), {
        side: 2,
        ignoreSelection: true,
        key: `end-notes-${key}`,
      }),
    )
  }
  for (const pos of columnBreaks) {
    decorations.push(
      Decoration.widget(pos, createColumnStart, { side: -1, ignoreSelection: true, key: `column-start-${pos}` }),
    )
  }
  if (endFiller > 0) {
    decorations.push(
      Decoration.widget(doc.content.size, () => createFiller(endFiller), {
        side: 1,
        ignoreSelection: true,
        key: `column-filler-end-${endFiller}`,
      }),
    )
  }
  for (const cell of sectionBoxes) {
    const width = cell.width === undefined ? "" : `; --sec-w: ${cell.width}px`
    decorations.push(
      Decoration.node(cell.pos, cell.pos + cell.size, { class: "section-cell", style: `--sec-x: ${cell.x}px${width}` }),
    )
  }
  for (const span of spans) {
    decorations.push(Decoration.node(span.pos, span.pos + span.size, { class: "section-span" }))
  }
  const rowSplits = new Map<number, RowGap[]>()
  for (const item of breaks) {
    if (item.rowSplit !== undefined) {
      rowSplits.set(item.pos, [
        ...(rowSplits.get(item.pos) ?? []),
        { at: item.rowSplit, height: item.height, notes: item.notes },
      ])
      continue
    }
  }
  for (const [pos, gaps] of rowSplits) {
    const node = doc.nodeAt(pos)
    if (node) {
      const key = gaps
        .map((gap) => `${gap.at}:${gap.height}:${gap.notes ? `${gap.notes.top}:${notesKey(gap.notes.refs)}` : ""}`)
        .join(",")
      decorations.push(Decoration.node(pos, pos + node.nodeSize, { "data-row-gaps": key }, { rowGaps: gaps }))
    }
  }
  for (const item of breaks) {
    if (item.endSplit !== undefined || item.rowSplit !== undefined) {
      // Drawn inside the end notes, or by the block's own view.
      continue
    }
    if (item.cells) {
      for (const cell of item.cells) {
        decorations.push(
          Decoration.widget(cell.pos, (view) => createCellGap(view, cell), {
            side: -1,
            ignoreSelection: true,
            key: `cell-gap-${cell.pos}-${cell.height}-${cell.keep}-${cell.header ?? 0}-${cell.draw ? 1 : 0}`,
          }),
        )
      }
      continue
    }
    let height = item.height
    const manual = item.manual
    const at = doc.resolve(item.pos)
    if (at.parent.type.name === "table" && at.nodeAfter) {
      // Between a table's rows the gap is a row of its own, and the header row can follow it on the new page.
      const tablePos = at.before()
      let columns = 0
      at.nodeAfter.forEach((cell) => {
        columns += Math.max(1, Number(cell.attrs.colspan) || 1)
      })
      decorations.push(
        Decoration.widget(item.pos, () => createRowGap(height, columns, item.notes), {
          side: -2,
          ignoreSelection: true,
          key: `row-gap-${item.pos}-${height}-${columns}-${item.notes ? `${item.notes.top}:${notesKey(item.notes.refs)}:${noteTextsVersion()}` : ""}`,
        }),
      )
      if (item.header) {
        decorations.push(
          Decoration.widget(item.pos, (view) => repeatedHeader(view, tablePos), {
            side: -1,
            ignoreSelection: true,
            key: `row-header-${item.pos}-${tablePos}`,
          }),
        )
      }
      continue
    }
    const lift = item.lift ?? 0
    if (item.filler) {
      const filler = item.filler.height
      height = Math.ceil(height - item.filler.fill)
      decorations.push(
        Decoration.widget(item.filler.pos, () => createFiller(filler), {
          side: -2,
          ignoreSelection: true,
          key: `column-filler-${item.filler.pos}-${filler}`,
        }),
      )
    }
    // A break before a list item's first paragraph goes before the item, so its bullet or number goes on with it
    // (the bullet stayed alone at the foot of the page, its text on the next, in a real code of conduct).
    let gapAt = item.pos
    for (let $at = doc.resolve(gapAt); $at.depth > 0 && $at.index() === 0 && LIST_ITEMS.has($at.parent.type.name);) {
      gapAt = $at.before()
      $at = doc.resolve(gapAt)
    }
    decorations.push(
      Decoration.widget(gapAt, () => createGap(height, manual, lift, item.foot, item.notes), {
        side: -1,
        ignoreSelection: true,
        key: `gap-${item.pos}-${height}-${manual ? 1 : 0}-${lift}-${item.foot ?? ""}-${item.notes ? `${item.notes.top}:${notesKey(item.notes.refs)}:${noteTextsVersion()}` : ""}`,
      }),
    )
  }
  bands.forEach((band, index) => {
    const beside = band.side
    decorations.push(
      beside
        ? Decoration.widget(band.pos, () => createSideBand(band.height, beside), {
            side: -1,
            ignoreSelection: true,
            key: `wrap-${index}-${band.pos}-${band.height}-${beside.float}-${beside.width}-${beside.offset}-${beside.shape?.length ?? 0}-${beside.shape ?? ""}`,
          })
        : Decoration.widget(band.pos, () => createBand(band.height), {
            side: -1,
            ignoreSelection: true,
            key: `band-${index}-${band.pos}-${band.height}`,
          }),
    )
  })
  for (const line of lines) {
    if (line.pos <= 0 || line.pos > doc.content.size) {
      continue
    }
    decorations.push(
      Decoration.widget(line.pos, () => createLineNumber(line.n, line.top, line.object), {
        side: -1,
        ignoreSelection: true,
        key: `line-${line.n}-${line.pos}-${line.top}${line.object ? "-object" : ""}`,
      }),
    )
  }
  for (const mirror of mirrors) {
    if (mirror.page % 2 === 0) {
      const margins = mirroredMargins(mirror.node.attrs)
      decorations.push(
        Decoration.node(mirror.pos, mirror.pos + mirror.node.nodeSize, {
          style: `margin-left: ${margins.left}px; margin-right: ${margins.right}px`,
        }),
      )
    }
  }
  for (const cell of cells) {
    const width = cell.width === undefined ? "" : `; --col-w: ${cell.width}px`
    decorations.push(
      Decoration.node(cell.pos, cell.pos + cell.size, {
        class: "column-cell",
        style: `--col-x: ${cell.x}px; --col-top: ${-cell.lift}px${width}`,
      }),
    )
  }
  decorations.sort((left, right) => left.from - right.from)
  return DecorationSet.create(doc, decorations)
}

/** The document's end: its endnotes in the flow, and the last page's footnotes at the page's foot below. */
/**
 * Where the editor's own empty paragraph after a final list, table, heading or other block starts (the trailing node,
 * kept so there is a line to type on below it; it follows anything but a plain paragraph), or null. Word has no such line and a save leaves it out
 * (`dropEditorTrailingParagraph`): the document's end, and its endnotes, come before it.
 */
export function editorTrailingParagraph(doc: ProseNode) {
  const last = doc.lastChild
  const before = doc.childCount > 1 ? doc.child(doc.childCount - 2) : null
  if (
    !last ||
    !before ||
    last.type.name !== "paragraph" ||
    last.content.size > 0 ||
    last.attrs.docxKey ||
    before.type.name === "paragraph"
  ) {
    return null
  }
  return doc.content.size - last.nodeSize
}

function createEndNotes(notes: Layout["notes"]) {
  const end = document.createElement("div")
  end.className = "page-end-notes"
  end.contentEditable = "false"
  if (notes.endnotes.length > 0) {
    const box = createNotesBox(notes.endnotes, "endnote")
    // Where they go on to the next page: the page's end (with its footnotes), then the continuation separator.
    for (const split of [...notes.splits].reverse()) {
      const next = box.children[split.at]
      if (next) {
        const separator = document.createElement("div")
        separator.innerHTML = continuationHtml("endnote")
        next.before(createGap(split.height, false, 0, undefined, split.notes), ...separator.childNodes)
      }
    }
    end.append(box)
  }
  if (notes.footnotes.length > 0) {
    const box = createNotesBox(notes.footnotes, "footnote")
    box.style.top = `${notes.top}px`
    end.append(box)
  }
  return end
}

function notesKey(refs: NoteRef[]) {
  return refs.map((ref) => `${ref.key}=${ref.label}`).join(";")
}

function createBand(height: number) {
  const band = document.createElement("span")
  band.className = "object-band"
  band.style.height = `${height}px`
  band.contentEditable = "false"
  return band
}

/**
 * Room beside the text for an object with Square, Tight or Through wrapping: a float as wide as the object's side
 * of the page. A zero-width float first drops it to the object's top, so the lines above keep their width.
 */
function createSideBand(height: number, side: NonNullable<FlowBand["side"]>) {
  const band = document.createElement("span")
  band.className = "object-wrap"
  band.contentEditable = "false"
  if (side.offset > 0) {
    const spacer = document.createElement("span")
    spacer.className = "object-wrap-spacer"
    Object.assign(spacer.style, { float: side.float, width: "0", height: `${side.offset}px` })
    band.append(spacer)
  }
  const room = document.createElement("span")
  room.className = "object-wrap-room"
  Object.assign(room.style, { float: side.float, clear: side.float, width: `${side.width}px`, height: `${height}px` })
  if (side.shape) {
    // Tight and Through: the text follows the outline of what is drawn, not its box.
    room.style.shapeOutside = side.shape
  }
  band.append(room)
  return band
}

function createLineNumber(n: number, top: number, object = false) {
  const mark = document.createElement("span")
  mark.className = object ? "line-number is-object-line" : "line-number"
  mark.dataset.n = String(n)
  // A text line's number from its paragraph's top; an object's from the editor's top to the object's foot, lifted by
  // its own height there (index.css).
  mark.style.top = `${top}px`
  mark.contentEditable = "false"
  return mark
}

/**
 * The number beside each line: counting on from `start` (from it again on each page when numbering restarts there),
 * shown only on every `countBy`th line, as Word shows them.
 */
function collectLineNumbers(
  view: EditorView,
  restart: LineNumberRestart = "continuous",
  pageContentHeight = 0,
  { start = 1, countBy = 1 } = {},
): LineMark[] {
  const lines: LineMark[] = []
  let n = start - 1
  let currentPage = -1
  const editorTop = view.dom.getBoundingClientRect().top
  const zoom = zoomOf(view.dom)
  const restartEachPage = restart === "page"
  view.state.doc.descendants((node, pos) => {
    // Word numbers the body's lines only: not those in text boxes or tables.
    if (node.type.name === "textBox" || node.type.name === "table") {
      return false
    }
    // Restart Each Section: numbering starts again after each section break.
    if (node.type.name === "sectionBreak" && restart === "section") {
      n = start - 1
      return false
    }
    // An in-line picture, chart or 3D model stands on a line of its own, which Word numbers and counts.
    if (isObjectNode(node) && node.isBlock && !isFloating(node)) {
      const dom = view.nodeDOM(pos)
      const box = dom instanceof HTMLElement ? dom.getBoundingClientRect() : null
      if (!box || box.height < 1) {
        return false
      }
      if (restartEachPage && pageContentHeight > 0) {
        const pageIndex = Math.max(
          0,
          Math.floor((box.bottom - 1 - editorTop) / Math.max(0.01, zoom) / pageContentHeight),
        )
        if (pageIndex !== currentPage) {
          currentPage = pageIndex
          n = start - 1
        }
      }
      n += 1
      if (n % Math.max(1, countBy) === 0) {
        // Placed in the editor (an object is no paragraph to hold its number): its foot, from the editor's top.
        const foot = (box.bottom - editorTop) / Math.max(0.01, zoom) - view.dom.clientTop
        lines.push({ n, pos, top: Math.round(foot), object: true })
      }
      return false
    }
    if (!node.isTextblock) {
      return
    }
    // "Suppress line numbers" (22.8): the paragraph's lines are not numbered, and not counted.
    if (node.attrs.suppressLineNumbers === true) {
      return false
    }
    const dom = view.nodeDOM(pos)
    if (!(dom instanceof HTMLElement) || dom.closest(".object-frame")) {
      return false
    }
    const blockZoom = zoomOf(dom)
    const blockTop = dom.getBoundingClientRect().top
    for (const rect of blockLineRects(dom)) {
      if (restartEachPage && pageContentHeight > 0) {
        const y = (rect.top - editorTop) / Math.max(0.01, zoom)
        const pageIndex = Math.max(0, Math.floor(y / pageContentHeight))
        if (pageIndex !== currentPage) {
          currentPage = pageIndex
          n = start - 1
        }
      }
      n += 1
      if (n % Math.max(1, countBy) !== 0) {
        continue
      }
      lines.push({
        n,
        pos: pos + 1,
        top: Math.round((rect.top - blockTop) / blockZoom),
      })
    }
    return false
  })
  return lines
}

function blockLineRects(dom: HTMLElement) {
  const walker = document.createTreeWalker(dom, NodeFilter.SHOW_TEXT)
  const rects: DOMRect[] = []
  let current = walker.nextNode()
  let sawText = false
  while (current) {
    const text = current as Text
    if (text.parentElement?.closest(".line-number, .page-gap, .object-band")) {
      current = walker.nextNode()
      continue
    }
    if (text.data.length > 0) {
      sawText = true
      const range = (measuring ??= document.createRange())
      range.selectNodeContents(text)
      for (const rect of range.getClientRects()) {
        if (rect.width >= 1 && rect.height >= 1) {
          rects.push(rect)
        }
      }
      range.setStart(document, 0)
      range.collapse(true)
    }
    current = walker.nextNode()
  }
  if (!sawText) {
    const rect = dom.getBoundingClientRect()
    return rect.height >= 1 ? [rect] : []
  }
  return lineRectsOf(rects, [...dom.getClientRects()])
}

/**
 * One rect per line from the rects of a block's text: pieces of one line (runs, a comment's mark, a misspelling)
 * are one line, told apart from a line beside them in another column by the block's own column fragments.
 */
export function lineRectsOf(rects: DOMRect[], fragments: DOMRect[]) {
  const column = (rect: DOMRect) => {
    const index = fragments.findIndex((box) => rect.left >= box.left - 1 && rect.left <= box.right + 1)
    return Math.max(0, index)
  }
  const sorted = rects
    .map((rect) => ({ rect, column: column(rect) }))
    .sort((a, b) => a.column - b.column || a.rect.top - b.rect.top)
  const unique: { rect: DOMRect; column: number }[] = []
  for (const item of sorted) {
    const previous = unique[unique.length - 1]
    const middle = (item.rect.top + item.rect.bottom) / 2
    if (
      previous &&
      previous.column === item.column &&
      ((middle > previous.rect.top && middle < previous.rect.bottom) || Math.abs(item.rect.top - previous.rect.top) < 2)
    ) {
      continue
    }
    unique.push(item)
  }
  return unique.map((item) => item.rect)
}

/** The page gap between two rows of a table: an empty row as tall as the gap, across every column. */
function createRowGap(height: number, columns: number, notes?: PageBreak["notes"]) {
  const row = document.createElement("tr")
  row.className = "page-gap page-gap-row"
  row.contentEditable = "false"
  const cell = document.createElement("td")
  cell.colSpan = Math.max(1, columns)
  cell.style.height = `${height}px`
  if (notes) {
    // The page's footnotes at the foot of its text, as in a gap between blocks (`createGap`), here inside the table.
    const box = createNotesBox(notes.refs, "footnote")
    box.classList.add("page-gap-notes")
    box.style.top = `${notes.top}px`
    cell.style.position = "relative"
    cell.append(box)
  }
  row.append(cell)
  return row
}

/** A copy of the table's first row, drawn at the top of each page the table continues on (Repeat as header row). */
function repeatedHeader(view: EditorView, tablePos: number) {
  const dom = view.nodeDOM(tablePos)
  const first =
    dom instanceof HTMLElement
      ? [...dom.querySelectorAll<HTMLTableRowElement>("tr")].find((row) => !row.classList.contains("page-gap"))
      : undefined
  const copy = (first?.cloneNode(true) as HTMLTableRowElement | undefined) ?? document.createElement("tr")
  copy.classList.add("page-gap", "page-gap-header")
  copy.contentEditable = "false"
  copy.querySelectorAll("[contenteditable]").forEach((element) => element.setAttribute("contenteditable", "false"))
  return copy
}

/** The page gap inside a cell of a row broken across pages; the table is cut away from `keep` down (`cutSplitRows`). */
function createCellGap(view: EditorView, cell: CellGap) {
  const gap = document.createElement("span")
  gap.className = "page-gap page-gap-cell"
  gap.style.height = `${cell.height}px`
  gap.dataset.keep = String(cell.keep)
  gap.contentEditable = "false"
  if (cell.header) {
    gap.dataset.header = String(cell.header)
  }
  if (cell.draw) {
    const copy = headerCopy(view, cell.pos)
    if (copy) {
      copy.style.top = `${cell.height - (cell.header ?? 0)}px`
      gap.append(copy)
    }
  }
  return gap
}

/**
 * The header row of the table holding `pos`, as a table of its own with the table's look and width, for the top of a
 * page a broken row goes on to; `cutSplitRows` lines it up with the table.
 */
function headerCopy(view: EditorView, pos: number) {
  const at = view.state.doc.resolve(pos)
  let depth = at.depth
  while (depth > 0 && at.node(depth).type.name !== "table") {
    depth -= 1
  }
  const dom = depth > 0 ? view.nodeDOM(at.before(depth)) : null
  const table = dom instanceof HTMLElement ? (dom.matches("table") ? dom : dom.querySelector("table")) : null
  const first = table
    ? [...table.querySelectorAll<HTMLTableRowElement>("tr")].find(
        (row) => row.closest("table") === table && !row.classList.contains("page-gap"),
      )
    : undefined
  if (!table || !first) {
    return null
  }
  const copy = table.cloneNode(false) as HTMLTableElement
  copy.removeAttribute("data-row-cut")
  copy.style.removeProperty("mask-image")
  copy.style.removeProperty("-webkit-mask-image")
  copy.classList.add("page-gap-header-copy")
  copy.style.setProperty("width", `${table.offsetWidth}px`, "important")
  const columns = table.querySelector(":scope > colgroup")
  if (columns) {
    copy.append(columns.cloneNode(true))
  }
  const body = document.createElement("tbody")
  const row = first.cloneNode(true) as HTMLTableRowElement
  row.querySelectorAll(".page-gap, .line-number").forEach((element) => element.remove())
  row.querySelectorAll("[contenteditable]").forEach((element) => element.setAttribute("contenteditable", "false"))
  row.querySelectorAll("[data-row-cut]").forEach((element) => {
    element.removeAttribute("data-row-cut")
    ;(element as HTMLElement).style.removeProperty("--row-cut")
  })
  body.append(row)
  copy.append(body)
  copy.contentEditable = "false"
  copy.setAttribute("aria-hidden", "true")
  return copy
}

/** The empty end of a page's columns (`PageBreak.filler`): it breaks across them as the browser fills them. */
function createFiller(height: number) {
  const filler = document.createElement("span")
  filler.className = "column-filler"
  filler.style.height = `${height}px`
  filler.contentEditable = "false"
  return filler
}

/** Where a block of columns' next column starts on a page it runs on from, as the paginator found (`placeColumnBlock`). */
function createColumnStart() {
  const mark = document.createElement("span")
  mark.className = "column-start"
  mark.contentEditable = "false"
  return mark
}

/** A page's end inside a block drawn row by row: before its row `at`, `height` px tall, with the page's footnotes. */
export type RowGap = { at: number; height: number; notes?: PageBreak["notes"] }

/** The rows of a block its own view draws (`data-page-rows`): its children but the app's controls and the gaps. */
function pageRows(dom: HTMLElement) {
  return Array.from(dom.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && !child.matches(".page-gap, [contenteditable='false'], button"),
  )
}

/** The page gaps the paginator gave a block drawn row by row, from its decorations. */
export function rowGapsOf(decorations: readonly Decoration[]): RowGap[] {
  for (const decoration of decorations) {
    const gaps = (decoration.spec as { rowGaps?: RowGap[] }).rowGaps
    if (gaps) {
      return gaps
    }
  }
  return []
}

/** Draws those gaps in the block's DOM, before their rows (once it has drawn its rows afresh). */
export function drawRowGaps(dom: HTMLElement, gaps: RowGap[]) {
  dom.querySelectorAll(":scope > .page-gap").forEach((gap) => gap.remove())
  const rows = pageRows(dom)
  for (const gap of gaps) {
    rows[gap.at]?.before(createGap(gap.height, false, 0, undefined, gap.notes))
  }
}

/** Each row's height with its margins (sibling margins are 0 on one side, as a table of contents' entries). */
function rowHeights(dom: HTMLElement) {
  return pageRows(dom).map((row) => {
    const style = getComputedStyle(row)
    // Exact, not the rounded offsetHeight: a long table of contents drifted 16 px over a page, entry by entry.
    return exactHeight(row) + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0)
  })
}

function createGap(height: number, manual: boolean, lift = 0, foot?: number, notes?: PageBreak["notes"]) {
  const gap = document.createElement("span")
  gap.className = manual ? "page-gap page-gap-manual" : "page-gap"
  gap.style.height = `${height}px`
  if (notes) {
    // The page's footnotes at the foot of its text, which the paginator kept room for.
    const box = createNotesBox(notes.refs, "footnote")
    box.style.top = `${notes.top}px`
    gap.style.position = "relative"
    gap.append(box)
  }
  if (foot !== undefined) {
    gap.dataset.foot = String(foot)
  }
  if (lift > 0) {
    // Unequal columns: the blocks of the page's later columns are drawn up beside the first, so the flow runs on
    // below them by as much; the gap starts that much higher to end the page where it is drawn.
    gap.style.marginTop = `${-lift}px`
  }
  gap.contentEditable = "false"
  return gap
}

/**
 * A top-level block drawn in one of unequal columns (22.7): `x` from the text's left edge, `width` for text (absent
 * for tables and objects, which keep their own), and `lift`, how far it is drawn up to its column's top.
 */
type ColumnCell = { pos: number; size: number; page: number; column: number; x: number; width?: number; lift: number }

type Layout = {
  /** Unequal columns: where each top-level block is drawn. */
  cells: ColumnCell[]
  /** Unequal columns: how far the last page's last column is drawn up. */
  lastLift: number
  /** Paragraphs with mirrored indents and the page each starts on (22.8). */
  mirrors: { pos: number; node: ProseNode; page: number }[]
  breaks: PageBreak[]
  bands: FlowBand[]
  /** Where each object that moves with text lands: its paragraph's place plus its offset. */
  placements: { pos: number; page: number; y: number }[]
  /** Where each table that text wraps around lands (Around, 22.10). */
  tables: TablePlacement[]
  /** Changes when the floats text wraps beside change, which reshapes the lines after them. */
  sideKey: string
  lastUsed: number
  /** Whether the columns are laid out block by block (`columnsBlockwise`), not in the browser's columns. */
  unequal: boolean
  /** Columns: the filler after the text that fills the last page's columns (`PageBreak.filler`). */
  endFiller: number
  /** Blocks of columns: where each column after the first starts on the pages they run on from. */
  columnBreaks: number[]
  contentHeight: number
  /** The document's endnotes, and the last page's footnotes: the room they take and how far below the end they go. */
  notes: {
    endnotes: NoteRef[]
    footnotes: NoteRef[]
    room: number
    top: number
    at: number
    /** Where the endnotes go on to the next page: before their paragraph `at`, after a gap `height` px tall. */
    splits: { at: number; height: number; notes?: PageBreak["notes"] }[]
  }
  pageCount: number
  /** Each page's section key and whether it starts its section (see `PaginationStorage`). */
  /** How many columns the editor is drawn in (the most any section has) and their gap (cm). */
  columns: number
  columnGap: number
  /** Top-level blocks of one-column sections, drawn across the editor's columns. */
  spans: { pos: number; size: number }[]
  /** Top-level blocks of sections whose text is placed or as wide as the document's own is not. */
  sectionCells: SectionCell[]
  spanKey: string
  pageSections: string[]
  sectionStarts: boolean[]
  /** How much lower (or higher) the first page's text starts than the document's own top margin puts it. */
  firstTop: number
  signature: string
  layoutMs: number
  measureCount: number
  cacheHits: number
}

type TablePlacement = {
  pos: number
  page: number
  x: number
  y: number
  /** Too tall for the rest of its page: laid out in the text at its place across, to break between rows. */
  flow?: boolean
}

type FlowBand = {
  pos: number
  height: number
  /** Text wraps beside the object: a float, `offset` below the line it starts on, instead of a full-width band. */
  side?: { float: "left" | "right"; width: number; offset: number; shape?: string }
}

/** An object the text makes room for, at its place on a page. */
type PendingBand = {
  page: number
  y: number
  height: number
  placed: boolean
  side?: { float: "left" | "right"; width: number; shape?: string }
}

/** Whether a block of `total` height that cannot be split would run off the page, though it fits one by itself. */
/**
 * How tall a page's columns filler is (`PageBreak.filler`): the rest of the column the text ends in (`fill`) and every
 * column after it, so the page's columns add up to whole ones and the browser's balancing leaves them as they are.
 */
export function columnFiller(fill: number, contentHeight: number, columns: number, column: number) {
  return Math.max(0, fill) + Math.max(0, columns - 1 - column) * contentHeight
}

/**
 * The height the browser balances a block's last columns to (`column-fill: balance`): the least in which `units`, the
 * heights of its lines in order, fill no more than `columns` columns, each column taking whole lines.
 */
export function balancedHeight(units: number[], columns: number, most: number) {
  const total = units.reduce((sum, unit) => sum + unit, 0)
  if (columns <= 1 || units.length === 0) {
    return total
  }
  const fits = (height: number) => {
    let column = 0
    let filled = 0
    for (const unit of units) {
      if (filled > 0 && filled + unit > height + 0.5) {
        column += 1
        filled = 0
      }
      filled += unit
    }
    return column < columns
  }
  let height = Math.max(Math.ceil(Math.max(...units)), Math.ceil(total / columns))
  while (height < most && !fits(height)) {
    height += 1
  }
  return Math.min(height, Math.max(most, Math.ceil(Math.max(...units))))
}

export function mustMoveToNextPage(used: number, total: number, contentHeight: number) {
  return used > 0 && used + total > contentHeight + 1 && total <= contentHeight
}

function layoutPages(view: EditorView, measureCache: Map<number, MeasureCacheEntry>, dirtyFrom: number): Layout | null {
  const started = performance.now()
  for (const key of measureCache.keys()) {
    if (key >= dirtyFrom) {
      measureCache.delete(key)
    }
  }

  const metrics = pageMetrics(useDocumentStore.getState().pageSetup)
  // Word's sections each have their own top and bottom margins: a page is laid out with its section's. The editor's
  // section breaks (those that start a page) split the pages into sections; the last is the document's own.
  const sectionIds: string[] = []
  view.state.doc.forEach((node) => {
    if (node.type.name === "sectionBreak" && node.attrs.kind !== "continuous") {
      sectionIds.push(String(node.attrs.sectionId || ""))
    }
  })
  const sectionList = useDocumentStore.getState().sections
  const sectionKeys = [...sectionIds.map((_, index) => sectionAt(sectionList, sectionIds, index)?.key ?? ""), ""]
  // A section's pages have its own paper and side margins in the usual view (`drawsSectionPaper`).
  const sectionMetrics = sectionKeys.map((key) => {
    const section = key ? (sectionList.find((item) => item.key === key) ?? null) : null
    return section
      ? pageMetrics(drawnPageSetup(useDocumentStore.getState().pageSetup, section), false, section.key)
      : metrics
  })
  let section = 0
  let contentHeight = sectionMetrics[0]!.contentHeight
  const pageSections = [0]
  const columns = sectionColumnLayout(view, sectionKeys, sectionList)
  let columnCount = columns.counts[0]!
  const breaks: PageBreak[] = []
  const bands: FlowBand[] = []
  const contentWidth = metrics.width - metrics.marginLeft - metrics.marginRight
  const pending = collectBands(view, contentHeight, contentWidth)
  const placements: { pos: number; page: number; y: number }[] = []
  const tables: TablePlacement[] = []
  // Tables placed on the page or margin take their room before the text above their paragraph is laid out; the
  // page is the one the last layout found for them (a change lays the pages out again).
  // The floating tables on each page so far, which one that may not overlap them moves down past.
  const floats = new Map<number, FloatRect[]>()
  const onPage = (page: number) => floats.get(page) ?? floats.set(page, []).get(page)!
  const fixedPlaces = new Map<number, { x: number; y: number }>()
  view.state.doc.forEach((node, pos) => {
    const float = node.type.name === "table" ? parseFloatValue(node.attrs.float) : null
    if (!float || float.vFrom === "paragraph") {
      return
    }
    const table = floatingTableElement(view, pos)
    const page = Number(table?.dataset.floatPage) || 1
    const band = table ? tableBand(table, float, page, 0, metrics, onPage(page)) : null
    if (band) {
      pending.push(band.band)
      fixedPlaces.set(pos, { x: band.x, y: band.y })
    }
  })
  pending.sort((a, b) => a.page - b.page || a.y - b.y)
  const mirrors: Layout["mirrors"] = []
  const seen = new Set<number>()
  // Footnotes: those referred to on this page so far and the room they take at its foot (taken off `contentHeight`),
  // and those of the block being placed, which go with it to the next page if it moves there.
  let pageNotes: NoteRef[] = []
  let noteHeight = 0
  let placingNotes: NoteRef[] = []
  const endnotes: NoteRef[] = []
  // Each note reference's number in the document's options, from the pages laid out last (Restart each page).
  const noteNumbers = labelsForView(view)
  const footnoteRoom = (refs: NoteRef[]) => notesHeight(view, refs, "footnote")
  let used = 0
  // The bottom margin of the last block placed: the next block's top margin collapses into it.
  let trailing = 0
  /** How much of the last paragraph's space after ran past the page's foot (see `place`). */
  let spilled = 0
  let column = 0
  /**
   * A block of columns (`columnSection`) being laid out across pages: its columns, where they start on the page it is
   * on (below the text above it on its first page, the page's top after), and the heights placed since that page
   * began, which the browser balances at its end as Word does at a continuous section break.
   */
  let block: { columns: number; top: number; units: number[]; starts: number[] } | null = null
  // The columns' starts on the pages a block of columns ran on from: the browser would balance them otherwise.
  const columnBreaks: number[] = []
  /** Where a column starts on this page: the page's top, or a block of columns' top on its first page. */
  const columnTop = () => block?.top ?? 0
  let ready = true
  let measureCount = 0
  let cacheHits = 0

  // Web Layout has no pages, so no break, manual or not, ends one.
  const web = useViewStore.getState().layoutMode === "web"
  // Unequal columns (22.7) are not the browser's columns, which are always equal: each top-level block is drawn in the
  // column it starts in, moved across and up to the column's top, and a paragraph that does not fit the rest of a
  // column goes whole to the next one.
  const setup = useDocumentStore.getState().pageSetup
  const unequal = !web && columns.unequal
  // Each section's columns, from its own text's left edge: its page may be another size (`sectionCells`).
  const widest = Math.max(...sectionMetrics.map((item) => item.width))
  const textLeft = (item: PageMetrics) => (widest - item.width) / 2 + item.marginLeft
  const ownLeft = textLeft(sectionMetrics[sectionMetrics.length - 1]!)
  const sectionBoxList = unequal
    ? sectionKeys.map((key, index) => {
        const found = key ? (sectionList.find((item) => item.key === key) ?? null) : null
        const shift = textLeft(sectionMetrics[index]!) - ownLeft
        const paper = { ...drawnPageSetup(setup, found), ...columns.drawn[index]! }
        return columnBoxes(setupColumns(paper), PX_PER_CM).map((box) => ({ x: box.x + shift, width: box.width }))
      })
    : []
  const boxesOf = (index: number) => sectionBoxList[index] ?? sectionBoxList[sectionBoxList.length - 1] ?? []
  // Where the top-level block being laid out started: its page, column and whether at the column's top.
  type Starting = { page: number; column: number; atTop: boolean; section: number }
  const track: { starting: Starting | null; top: number } = { starting: null, top: -1 }
  // Blocks given their column's width to be measured there, which get their drawn width back when the layout is done.
  const sized = new Set<HTMLElement>()
  /** Unequal columns: a top-level block that holds text takes the width of the column it is being placed in. */
  const sizeTo = (node: ProseNode, pos: number, dom: HTMLElement) => {
    if (!unequal || pos !== track.top || !(node.isTextblock || TEXT_BLOCKS.has(node.type.name))) {
      return
    }
    const style = getComputedStyle(dom)
    const sides = (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0)
    const boxes = boxesOf(section)
    const width = `${Math.max(8, Math.round((boxes[column] ?? boxes[0]!).width - sides))}px`
    if (dom.style.width !== width) {
      holdObserver(view, () => {
        dom.style.width = width
      })
    }
    sized.add(dom)
  }
  /** Where the text has got to: changes when a block moves on to another column or page. */
  const whereNow = () => `${breaks.length}:${column}`
  /**
   * Ends the page; `next` is the section the next page is in (a section break starts the next one). `fillAt` is where
   * the columns' filler goes when not at the break: before a page break's mark, which is drawn across the columns.
   */
  /** Where the last band beside the text on each side ends on the page (`reserveBands`). */
  let sideEnds = { page: 0, left: 0, right: 0 }
  const pushBreak = (pos: number, manual: boolean, next = section, fillAt = pos, again = false) => {
    if (web) {
      return
    }
    const ended = column
    column = 0
    const following = Math.min(next, sectionMetrics.length - 1)
    // A page that goes on in the same section drops its first paragraph's space before (`place`). One a section
    // starts keeps what of it is more than the space after of the paragraph that ended the section, which Word
    // leaves on the page before (measured in Word 2026-11-26: 24 pt before after 8 pt after keeps 16 pt; after 0, all).
    dropsTop = following === section ? Infinity : Math.max(0, trailing)
    // The height of a block of columns' columns on this page, which its filler fills.
    const blockHeight = block ? contentHeight - block.top : 0
    if (block) {
      block.top = 0
      block.units = []
      columnBreaks.push(...block.starts)
      block.starts = []
    }
    // The footnotes of the page that ends; those of a block moving on to the next page go with it.
    const kept = pageNotes.filter((ref) => !placingNotes.includes(ref))
    const keptHeight = kept.length > 0 ? footnoteRoom(kept) : 0
    const fullHeight = contentHeight + noteHeight
    const startNotes = () => {
      pageNotes = [...placingNotes]
      noteHeight = pageNotes.length > 0 ? footnoteRoom(pageNotes) : 0
      contentHeight -= noteHeight
    }
    if (!again && breaks.some((item) => item.pos === pos)) {
      used = 0
      spilled = 0
      section = following
      contentHeight = sectionMetrics[section]!.contentHeight
      columnCount = block?.columns ?? columns.counts[section]!
      startNotes()
      return
    }
    // The gap clears the floats beside the text: one reaching below the page's last line starts it that much lower
    // (a figure beside a page's last lines put the next page 97 px low, and each page after).
    const beside = sideEnds.page === breaks.length + 1 ? Math.max(sideEnds.left, sideEnds.right) : 0
    const fill = Math.max(0, fullHeight - Math.max(used, beside))
    // Space after that ran past the foot is already drawn above the gap: the next page starts where it would have.
    const over = spilled
    spilled = 0
    // The gap runs from this page's bottom margin to the next page's top margin, each its own section's.
    const below = sectionMetrics[section]!.marginBottom
    const above = sectionMetrics[following]!.marginTop
    // In CSS columns (equal ones, not a one-column section drawn across them) the page's columns left are filled.
    const filled = block !== null || (!unequal && columns.editor > 1 && columns.counts[section]! > 1)
    const filler = block
      ? columnFiller(fill, blockHeight, block.columns, ended)
      : filled
        ? columnFiller(fill, contentHeight, columns.editor, ended)
        : 0
    breaks.push({
      pos,
      // Exact, not rounded up: a page is a fractional number of pixels high (A4 1122.5), and a pixel more at each
      // gap moved the text of later pages down by as many (5 pt by page 6 of a contract).
      height: Math.round((fill + PAGE_GAP + below + above - over) * 100) / 100,
      manual,
      labelTop: Math.round(fill + below + PAGE_GAP / 2 - over),
      // `fill` is then drawn by the filler, not the gap (between table rows the gap keeps it: no filler there).
      ...(filler > 0 ? { filler: { height: Math.round(filler), fill, pos: fillAt } } : {}),
      ...(unequal ? { page: breaks.length + 1, column: ended } : {}),
      ...(blockHeight > 0 ? { foot: below } : {}),
      ...(kept.length > 0 ? { notes: { refs: kept, top: Math.max(0, Math.round(fill - keptHeight - over)) } } : {}),
    })
    used = 0
    section = following
    contentHeight = sectionMetrics[section]!.contentHeight
    columnCount = block?.columns ?? columns.counts[section]!
    pageSections.push(section)
    startNotes()
  }

  const overflow = (pos: number) => {
    // A block in unequal columns is drawn in one column: one that runs on past its end goes on to the next page.
    if (column + 1 < columnCount && (block !== null || !(unequal && track.starting))) {
      column += 1
      used = columnTop()
      block?.starts.push(pos)
      return
    }
    pushBreak(pos, false)
  }

  const reserveBands = (pos: number, height: number) => {
    const page = breaks.length + 1
    if (sideEnds.page !== page) {
      sideEnds = { page, left: 0, right: 0 }
    }
    for (const band of pending) {
      if (band.placed || band.page !== page) {
        continue
      }
      const bandEnd = band.y + band.height
      if (used >= bandEnd || used + height <= band.y) {
        continue
      }
      if (band.side) {
        // Beside the text: a float from the line the object starts on, which takes no height of its own. Floats on
        // one side stack, so one that starts beside the last (a figure over another's caption) starts where that
        // ends and is shorter by as much: drawn whole, it ran past the page's foot and pushed the pages after down.
        const from = Math.max(used, band.y, sideEnds[band.side.float])
        const offset = Math.max(0, Math.round(band.y - used))
        const reach = Math.round(bandEnd - from)
        band.placed = true
        if (reach > 0) {
          bands.push({ pos, height: reach, side: { ...band.side, offset } })
          sideEnds[band.side.float] = bandEnd
        }
        continue
      }
      // The band clears the floats beside the text (`clear: both`), as the page's gap does (`pushBreak`): one reaching
      // below the text starts it that much lower (a figure under a smaller one beside a paragraph drew every page after
      // 37 px low in a manual).
      const start = Math.max(used, sideEnds.left, sideEnds.right)
      const reserve = Math.max(0, band.y - start) + band.height
      if (reserve <= 0) {
        band.placed = true
        continue
      }
      bands.push({ pos, height: Math.round(reserve) })
      used = start + reserve
      band.placed = true
      if (used > contentHeight + 1) {
        overflow(pos)
      }
    }
  }

  /** The page that has just started drops its first paragraph's space before (Word's, `place`). */
  /** How much of the next page's first space before is left out (`pushBreak`). */
  let dropsTop = 0
  /**
   * `collapse` is how much of `height` is a top margin shared with the block above; a page's first block keeps it.
   * `spill` is how much of it (a paragraph's space after) may run past the page's foot, as Word lets it.
   * `top` is the block's own space before: Word drops it at the top of a page after a page break or where the text
   * runs on (not on the first page, nor on one a section break starts), measured in Word 2026-11-26: a real
   * statement of work's headings sat 21 px lower on each new page. The gap above takes it back.
   */
  const place = (pos: number, height: number, collapse = 0, spill = 0, slack = 1, top = 0) => {
    if (height <= 0) {
      return
    }
    reserveBands(pos, height)
    let size = used > 0 ? height - collapse : height
    if (overrunsFoot(used, size, spill, contentHeight, slack)) {
      overflow(pos)
      reserveBands(pos, height)
      size = height
    }
    const gap = breaks[breaks.length - 1]
    if (used === 0 && top > 0 && dropsTop > 0 && gap && !unequal && !block && columnCount === 1 && !gap.filler) {
      const dropped = Math.min(top, size, dropsTop)
      size -= dropped
      gap.height -= dropped
    }
    if (used === 0) {
      dropsTop = 0
    }
    if (unequal && !track.starting) {
      track.starting = { page: breaks.length + 1, column, atTop: used === 0, section }
    }
    block?.units.push(size)
    used += size
    spilled = spillPastFoot(used, spill, contentHeight)
  }

  /** Whether a block would run past the end of the page from where the text has got to. */
  const overruns = (height: number, top: number) =>
    !web && (used > 0 ? used + height - Math.min(trailing, top) : height) > contentHeight + 1

  const placeBlock = (pos: number, height: number, top: number, bottom: number, spill = 0, own = 0) => {
    place(pos, height, Math.min(trailing, top), spill, 1, own)
    trailing = bottom
  }

  /**
   * Whether the text has got to beside a figure on this page. A line the last layout drew on the next page (`turned`)
   * is as wide as that page's lines: brought back up beside the figure it would wrap again, narrower, so it stays where
   * that layout broke the paragraph. Moved up, the paragraph took more lines and went back down on the next layout, and so
   * on, and every page after was drawn off its sheet (a manual's page 60).
   */
  const besideFloat = () => sideEnds.page === breaks.length + 1 && Math.max(sideEnds.left, sideEnds.right) > used + 1

  const placeLines = (lines: PageLine[], pos: number, top: number, bottom: number, widowControl = false) => {
    // Widow/orphan control (22.8): where the page end would leave one line alone, the break moves to keep two. Only
    // when the lines land as predicted (no band or column change in between), or the extra break would be wrong.
    let forced = -1
    if (widowControl && lines.length > 1) {
      // The space after the last line need not fit (see `place`).
      const heights = lines.map(
        (line, index) =>
          (index === 0 && used > 0 ? line.height - Math.min(trailing, top) : line.height) -
          (index === lines.length - 1 ? bottom : 0),
      )
      const spills = lines.map((line) => line.extra ?? 0)
      const fitting = linesOnPage(heights, used, contentHeight, false, spills)
      const wanted = linesOnPage(heights, used, contentHeight, true, spills)
      if (wanted < fitting && wanted < lines.length && !(wanted === 0 && used === 0)) {
        forced = wanted
      }
    }
    const startBreaks = breaks.length
    const startColumn = column
    lines.forEach((line, index) => {
      if (
        (index === forced && breaks.length === startBreaks && column === startColumn) ||
        (index > 0 && line.turned === breaks.length + 2 && besideFloat())
      ) {
        overflow(index === 0 ? pos : line.pos)
        trailing = 0
        reserveBands(index === 0 ? pos : line.pos, line.height)
      }
      place(
        index === 0 ? pos : line.pos,
        line.height,
        index === 0 ? Math.min(trailing, top) : 0,
        (line.extra ?? 0) + (index === lines.length - 1 ? bottom : 0),
        slackOf(line.extra),
        index === 0 ? top : 0,
      )
      trailing = 0
    })
    trailing = bottom
  }

  /**
   * A table taller than the room left on the page goes on row by row, as Word breaks it: a row that does not fit
   * starts the next page (after the header row again, if the table repeats it). A row that may break across pages
   * (`splitRow`) breaks inside its cells instead; rows a merged cell spans stay together.
   */
  const placeRows = (rows: RowUnit[], pos: number, top: number, bottom: number, header: number) => {
    // The table's footnotes go with the rows they are in, on the page each row lands (as Word places them), not all
    // with the table to wherever it ends: the room kept for them all is given back and kept row by row.
    const tableNotes = placingNotes
    if (tableNotes.length > 0) {
      pageNotes = pageNotes.filter((ref) => !tableNotes.includes(ref))
      const room = pageNotes.length > 0 ? footnoteRoom(pageNotes) : 0
      contentHeight += noteHeight - room
      noteHeight = room
      placingNotes = []
    }
    // Where the table starts, for a header row that would be left alone at the page's foot (below).
    const start = { used, spilled, trailing, breaks: breaks.length }
    rows.forEach((row, index) => {
      if (
        index === 1 &&
        header > 0 &&
        start.used > 0 &&
        breaks.length === start.breaks &&
        tableNotes.length === 0 &&
        movesWhole(row, used)
      ) {
        // Word never leaves a repeated header row alone at a page's foot: the table starts on the next page (a
        // report's header row stayed behind, its first row on the next page under the header again).
        used = start.used
        spilled = start.spilled
        trailing = start.trailing
        pushBreak(pos, false)
        trailing = 0
        place(pos, rows[0]!.height + top, 0)
      }
      const rowNode = tableNotes.length > 0 ? view.state.doc.nodeAt(row.pos) : null
      if (rowNode) {
        const keys = new Set(notesIn(rowNode, row.pos, noteNumbers).map((ref) => ref.key))
        const refs = tableNotes.filter((ref) => keys.has(ref.key))
        placingNotes = refs
        if (refs.length > 0) {
          pageNotes = [...pageNotes, ...refs]
          const room = footnoteRoom(pageNotes)
          contentHeight -= room - noteHeight
          noteHeight = room
        }
      }
      const pages = breaks.length
      const height = row.height + (index === 0 ? top : 0) + (index === rows.length - 1 ? bottom : 0)
      const collapse = index === 0 ? Math.min(trailing, top) : 0
      if (row.dom && !web && (used > 0 ? used + height - collapse : height) > contentHeight + 1) {
        // Where the row's top lands: below the table's top edge (border, caption) for its first row.
        const above = index === 0 ? (used > 0 ? top - collapse : top) + row.height - row.natural : 0
        if (splitRow(row, used + above, index === 0 ? pos : row.pos, index > 0 ? header : 0)) {
          used += index === rows.length - 1 ? bottom : 0
          trailing = 0
          return
        }
      }
      place(index === 0 ? pos : row.pos, height, collapse)
      trailing = 0
      const turned = breaks[breaks.length - 1]
      if (index > 0 && header > 0 && breaks.length > pages && turned?.pos === row.pos) {
        turned.header = true
        used += header
      }
    })
    placingNotes = []
    trailing = bottom
  }

  /** Whether a row that runs past the page's foot from `from` goes whole to the next page (no line of it fits). */
  const movesWhole = (row: RowUnit, from: number) => {
    if (web || from + row.height <= contentHeight + 1) {
      return false
    }
    const node = view.state.doc.nodeAt(row.pos)
    const cells = row.dom && node && splittable(node) ? rowCellLines(view, row.dom) : null
    if (!cells) {
      return true
    }
    const room = contentHeight - from
    return cells.every((cell) => {
      const over = cell.lines.findIndex((line) => line.bottom > room + 1)
      // A cell whose lines all fit does not hold the row back, as in `splitRow`.
      return over <= 0 || widowSafeCut(cell.lines, over) === 0
    })
  }

  /**
   * Allow row to break across pages (Word's default): a row that runs past the page's foot breaks inside its cells,
   * each at its first line that does not fit, and goes on at the top of the next page (and the next, for a row
   * taller than a page). A row none of whose first lines fit starts the next page. A table that repeats its header row
   * (`header` px) draws it again above the row's rest on each new page. False when it can't be measured.
   */
  const splitRow = (row: RowUnit, start: number, rowPos: number, header: number) => {
    const cells = row.dom ? rowCellLines(view, row.dom) : null
    if (!cells) {
      return false
    }
    const from = cells.map(() => 0)
    let top = start
    let moved = false
    for (let turns = 0; turns < 200; turns += 1) {
      const room = contentHeight - top
      const remaining = Math.max(0, ...cells.map((cell, index) => cell.end - from[index]!))
      if (remaining <= room + 1) {
        used = top + remaining
        return true
      }
      const cuts = cells.map((cell, index) => {
        const at = from[index]!
        const lines = cell.lines.filter((line) => line.top >= at - 0.5)
        const over = lines.findIndex((line) => line.bottom - at > room + 1)
        const cut = over < 0 ? over : top === 0 ? over : widowSafeCut(lines, over)
        // A line taller than a whole page still goes on that page, or the row would never end.
        return cut < 0 ? null : (lines[cut === 0 && top === 0 ? 1 : cut] ?? null)
      })
      const first = (cell: CellLines, index: number) => cell.lines.find((line) => line.top >= from[index]! - 0.5)
      if (top > 0 && !moved && cuts.every((cut, index) => !cut || cut === first(cells[index]!, index))) {
        // Not one line of the row fits under what is above it: the row starts the next page.
        const count = breaks.length
        pushBreak(rowPos, false)
        moved = true
        top = header > 0 && breaks.length > count ? header : 0
        if (top > 0) {
          breaks[breaks.length - 1]!.header = true
        }
        continue
      }
      const gaps: CellGap[] = []
      cuts.forEach((cut, index) => {
        if (!cut) {
          from[index] = cells[index]!.end
          return
        }
        const keep = Math.max(0, Math.round(room - (cut.top - from[index]!)))
        const height = Math.ceil(
          keep + PAGE_GAP + sectionMetrics[section]!.marginTop + sectionMetrics[section]!.marginBottom + header,
        )
        gaps.push({ pos: cut.pos, keep, height, ...(header > 0 ? { header, draw: gaps.length === 0 } : {}) })
        from[index] = cut.top
      })
      if (gaps.length === 0) {
        used = top + remaining
        return true
      }
      used = contentHeight
      const count = breaks.length
      pushBreak(Math.min(...gaps.map((gap) => gap.pos)), false)
      if (breaks.length > count) {
        breaks[breaks.length - 1]!.cells = gaps
      }
      top = header
      moved = true
    }
    return true
  }

  /** Adds a split container's top or bottom edge, collapsing its margin with the neighbouring one as CSS does. */
  const placeEdge = (style: CSSStyleDeclaration, edge: "top" | "bottom") => {
    const margin = Math.max(0, parseFloat(style.getPropertyValue(`margin-${edge}`)) || 0)
    const inset =
      (parseFloat(style.getPropertyValue(`padding-${edge}`)) || 0) +
      (parseFloat(style.getPropertyValue(`border-${edge}-width`)) || 0)
    used += boxEdge(style, edge) - (used > 0 ? Math.min(trailing, margin) : 0)
    trailing = inset > 0 ? (edge === "top" ? 0 : margin) : Math.max(trailing, margin)
  }

  const cached = (pos: number, node: ProseNode) => {
    // In unequal columns a block's lines depend on the column it was drawn in, which may change: always measure.
    if (pos + node.nodeSize > dirtyFrom || unequal) {
      return null
    }
    const hit = measureCache.get(pos)
    if (!hit || !hit.node.eq(node)) {
      return null
    }
    cacheHits += 1
    seen.add(pos)
    return hit
  }

  const remember = (pos: number, entry: MeasureCacheEntry) => {
    measureCache.set(pos, entry)
    seen.add(pos)
    measureCount += 1
  }

  /** Unequal columns (22.7): a paragraph that would be split by the column's end moves whole to the next column. */
  const keepWhole = (pos: number, lines: { height: number }[], top: number, bottom: number) => {
    if (!unequal || used <= 0) {
      return
    }
    const total = lines.reduce((sum, line) => sum + line.height, 0) - Math.min(trailing, top) - bottom
    if (used + total > contentHeight + 1 && total <= contentHeight) {
      overflow(pos)
    }
  }

  /** "Keep lines together" (22.8): a paragraph that would be split by the page end moves whole to the next page. */
  const keepLinesTogether = (node: ProseNode, pos: number, lines: { height: number }[], bottom: number) => {
    if (!styleKeeps(node, view.nodeDOM(pos), "keepLines")) {
      return
    }
    const total = lines.reduce((sum, line) => sum + line.height, 0) - bottom
    if (mustMoveToNextPage(used, total, contentHeight)) {
      overflow(pos)
      trailing = 0
    }
  }

  /**
   * "Keep with next" (22.8): the paragraph moves to the next page when the start of what follows would not fit under
   * it. `following` is the height the next blocks need (their first lines, or all of a block kept with its own next).
   */
  const keepWithNext = (node: ProseNode, pos: number, lines: { height: number }[], following: () => number) => {
    if (!styleKeeps(node, view.nodeDOM(pos), "keepNext")) {
      return
    }
    const own = lines.reduce((sum, line) => sum + line.height, 0)
    if (used > 0 && keepWithNextMustMove(used, own, following(), contentHeight)) {
      overflow(pos)
      trailing = 0
    }
  }

  /**
   * How far down from its paragraph's top an object that moves with text and that text wraps around reaches, less
   * the bottom margin it may run into: Word moves the paragraph to the next page rather than let the object run past
   * the page's edge (a manual's exercise figure), and lets one that only reaches into the margin stay (its Figure 6).
   */
  const floatRoom = (node: ProseNode, pos: number) => {
    if (objectAnchoring(node.attrs.anchoring) !== "move" || node.attrs.relative === "margin") {
      return 0
    }
    const wrap = objectWrap(node.attrs.wrap)
    const dom = view.nodeDOM(pos)
    if ((wrap !== "topBottom" && !wrapsBeside(wrap)) || !(dom instanceof HTMLElement)) {
      return 0
    }
    const reach = Math.max(0, Number(node.attrs.dy) || 0) + dom.offsetHeight
    return Math.max(0, reach - sectionMetrics[section]!.marginBottom)
  }

  /** The height the blocks after child `index` of `parent` need to start on the page: see `keepWithNext`. */
  const followingNeed = (parent: ProseNode, index: number, base: number, depth = 0): number => {
    if (index + 1 >= parent.childCount || depth > 8) {
      return 0
    }
    let offset = base
    for (let at = 0; at <= index; at += 1) {
      offset += parent.child(at).nodeSize
    }
    const next = parent.child(index + 1)
    const dom = view.nodeDOM(offset)
    if (isFloating(next)) {
      // An object that moves with the paragraph after it goes where that paragraph goes and needs its room there
      // (`floatRoom`); the paragraph's own need is the next block's.
      return Math.max(floatRoom(next, offset), followingNeed(parent, index + 1, base, depth + 1))
    }
    if (!(dom instanceof HTMLElement) || !next.isBlock) {
      return 0
    }
    if (!next.isTextblock) {
      if (next.type.name === "pageBreak" || next.type.name === "sectionBreak") {
        return 0
      }
      // One laid out row by row needs only its first row there (an index's heading went alone to the page after).
      const rows = dom.hasAttribute("data-page-rows") ? rowHeights(dom) : []
      return rows.length > 1 ? rows[0]! + edgeMargin(dom, "top") : outerHeight(dom)
    }
    const lines = measureLines(view, dom)
    if (lines.length === 0) {
      return outerHeight(dom)
    }
    const heights = lines.map((line) => line.height)
    if (styleKeeps(next, dom, "keepNext")) {
      return heights.reduce((sum, height) => sum + height, 0) + followingNeed(parent, index + 1, base, depth + 1)
    }
    // Word keeps two lines of the next paragraph with it, one when widow control is off or it has only one.
    const take = next.attrs.widowControl === false ? 1 : 2
    return heights.slice(0, take).reduce((sum, height) => sum + height, 0)
  }

  /**
   * A block of columns taller than the rest of the page, laid out as Word lays out a section of other columns: its
   * columns filled from the first, the page's end spanning them (a filler fills what is left, `pushBreak`), and its
   * last page's columns balanced. The text after it goes on below that.
   */
  const placeColumnBlock = (node: ProseNode, pos: number, dom: HTMLElement, count: number) => {
    const style = getComputedStyle(dom)
    placeEdge(style, "top")
    block = { columns: count, top: used, units: [], starts: [] }
    column = 0
    columnCount = count
    node.forEach((child, offset, index) => visit(child, pos + 1 + offset, () => followingNeed(node, index, pos + 1)))
    // Its last page's columns are the browser's, balanced: the starts found there are not drawn.
    const last = block as { columns: number; top: number; units: number[] }
    block = null
    column = 0
    columnCount = columns.counts[section]!
    used = last.top + balancedHeight(last.units, count, contentHeight - last.top)
    placeEdge(style, "bottom")
  }

  /**
   * The height of the line a page break sits on: its paragraph's line (the style sheet gives the break Normal's
   * line height). None for a break the editor cut out of a paragraph of text, which ends that paragraph's last line.
   */
  const breakLine = (node: ProseNode, pos: number) => {
    const before = view.state.doc.resolve(pos).nodeBefore
    if (node.attrs.docxKey && before?.isTextblock && before.attrs.docxKey === node.attrs.docxKey) {
      return 0
    }
    const dom = view.nodeDOM(pos)
    return dom instanceof HTMLElement ? Number.parseFloat(getComputedStyle(dom).lineHeight) || 0 : 0
  }

  /**
   * Objects that move with text wait for their paragraph, the block after them: when it starts the next page (it
   * did not fit the rest of this one), they go with it, as in Word (a letter's second box and background).
   */
  const awaiting: {
    placement: { pos: number; page: number; y: number }
    node: ProseNode
    band: PendingBand | null
    top: number
  }[] = []
  const visit = (node: ProseNode, pos: number, following: () => number = () => 0) => {
    if (awaiting.length === 0 || isFloating(node)) {
      visitBlock(node, pos, following)
      return
    }
    const waiting = awaiting.splice(0)
    const before = breaks.length
    visitBlock(node, pos, following)
    const moved = breaks.slice(before).findIndex((item) => item.pos <= pos + 1)
    if (moved < 0) {
      return
    }
    const page = before + moved + 2
    for (const item of waiting) {
      const { placement } = item
      if (placement.page >= page) {
        continue
      }
      // From the top margin it keeps its place; with its paragraph, it is offset from the new page's top.
      const dy = Number(item.node.attrs.dy) || 0
      placement.y = item.node.attrs.relative === "margin" ? placement.y : Math.max(item.top, Math.round(dy))
      placement.page = page
      if (item.band) {
        const at = pending.indexOf(item.band)
        if (at >= 0) {
          pending.splice(at, 1)
        }
        const band = bandFor(view, item.node, placement.pos, page, placement.y, contentHeight, contentWidth)
        if (band) {
          pending.push(band)
        }
      }
    }
  }
  const visitBlock = (node: ProseNode, pos: number, following: () => number = () => 0) => {
    if (node.type.name === "sectionBreak") {
      const kind = String(node.attrs.kind || "nextPage")
      if (kind === "continuous") {
        // Drawn 0 px tall (a dashed line with formatting marks): the text goes on below, margins collapsing through.
      } else {
        // As in Word, the break mark stays at the end of the page it ends; the next page starts after it, in the
        // next section.
        pushBreak(pos + node.nodeSize, true, section + 1)
      }
      return
    }
    if (node.type.name === "pageBreak") {
      // Word sets a page break alone in its paragraph on a line of that paragraph: where that line does not fit,
      // it starts the next page, which the break then ends (checked in Word 2026-11-26, a contract's last pages).
      const line = breakLine(node, pos)
      if (line > 0 && used > 0 && used + line > contentHeight + 0.5) {
        pushBreak(pos, false)
      }
      pushBreak(pos + node.nodeSize, true, section, pos)
      return
    }
    if (node.type.name === "columnBreak") {
      if (columnCount > 1 && column + 1 < columnCount) {
        column += 1
        used = columnTop()
      } else {
        pushBreak(pos + node.nodeSize, true)
      }
      return
    }

    if (node.type.name === "blankPage") {
      if (web) {
        return
      }
      if (used > 0 || column > 0) {
        pushBreak(pos, false)
      }
      used = contentHeight
      column = columnCount - 1
      return
    }

    if (node.type.name === "columnSection" && !web && !block) {
      const dom = view.nodeDOM(pos)
      if (!(dom instanceof HTMLElement)) {
        ready = false
        return
      }
      const count = columnCountAttr(node.attrs.columns)
      // One that fits the rest of the page is one box, as the browser balances it; one that does not (or that the
      // last layout broke) goes on across the pages, its columns filled from the first on each.
      const room = contentHeight - used + (used > 0 ? Math.min(trailing, edgeMargin(dom, "top")) : 0)
      if (count > 1 && (dom.querySelector(".page-gap") || outerHeight(dom) > room + 1)) {
        placeColumnBlock(node, pos, dom, count)
        return
      }
    }

    const float = node.type.name === "table" ? parseFloatValue(node.attrs.float) : null
    if (float) {
      // A table text wraps around takes no room in the flow either: it lands at its paragraph (the next block) plus
      // its offset, or at its place on this page, and the text makes room beside it.
      const table = floatingTableElement(view, pos)
      if (!table) {
        ready = false
        return
      }
      const page = breaks.length + 1
      const fixed = fixedPlaces.get(pos)
      const laid = fixed ? { ...fixed, band: null } : tableBand(table, float, page, used, metrics, onPage(page))
      // One that moves with its paragraph but would run past the end of the page goes into the text there and
      // breaks between its rows like any table (Word keeps text beside its first part; here it goes above and below).
      const rows =
        float.vFrom === "paragraph" && laid.y + outerHeight(table) > contentHeight + 1
          ? tableRows(node, pos, table, outerHeight(table))
          : null
      if (rows) {
        tables.push({ pos, page, x: laid.x, y: laid.y, flow: true })
        measureCount += 1
        placeRows(rows.units, pos, 0, 0, repeatsHeader(node) ? rows.header : 0)
        return
      }
      tables.push({ pos, page, x: laid.x, y: laid.y })
      if (laid.band) {
        pending.push(laid.band)
      }
      return
    }

    if (isFloating(node)) {
      // A floating object takes no room in the flow. One that moves with text lands at its anchor, the paragraph
      // that follows it, plus its offset; the text then makes room for it from there.
      if (objectAnchoring(node.attrs.anchoring) === "move") {
        const room = floatRoom(node, pos)
        if (used > 0 && room > 0 && room <= contentHeight && used + room > contentHeight + 1) {
          overflow(pos)
          trailing = 0
        }
        const page = breaks.length + 1
        // `used` already holds the bottom margin of the block above, which the next block's top margin collapses into.
        const from = node.attrs.relative === "margin" ? 0 : used
        // One placed from the top margin may sit above it, up to the page's edge (a full-page background picture
        // Word anchors to the page); one moving with its paragraph stays between the margins.
        const top = node.attrs.relative === "margin" ? -sectionMetrics[section]!.marginTop : 0
        const y = Math.max(top, Math.min(contentHeight - 8, Math.round(from + (Number(node.attrs.dy) || 0))))
        const placement = { pos, page, y }
        placements.push(placement)
        const band = bandFor(view, node, pos, page, y, contentHeight, contentWidth)
        if (band) {
          pending.push(band)
        }
        awaiting.push({ placement, node, band, top })
      }
      return
    }

    if (node.isTextblock && node.attrs.mirrorIndents === true) {
      mirrors.push({ pos, node, page: breaks.length + 1 })
    }

    // "Page break before" (22.8): the paragraph starts a page of its own, unless it already is at the top of one.
    if (node.isTextblock && (used > 0 || column > 0) && styleKeeps(node, view.nodeDOM(pos), "pageBreakBefore")) {
      pushBreak(pos, true)
      trailing = 0
    }

    const hit = cached(pos, node)
    if (hit?.kind === "text") {
      keepLinesTogether(node, pos, hit.lines, hit.bottom)
      keepWhole(pos, hit.lines, hit.top, hit.bottom)
      keepWithNext(node, pos, hit.lines, following)
      placeLines(hit.lines, pos, hit.top, hit.bottom, node.attrs.widowControl !== false)
      return
    }
    // A table that no longer fits where it now starts is measured again, row by row.
    // So is a list that no longer fits the rest of the page: it goes on item by item.
    if (
      hit?.kind === "block" &&
      !(
        (node.type.name === "table" ||
          node.type.name === "tableOfContents" ||
          node.type.name === "documentIndex" ||
          (isContainer(node) && !unequal)) &&
        overruns(hit.height, hit.top)
      )
    ) {
      placeBlock(
        pos,
        hit.height,
        hit.top,
        hit.bottom,
        node.isTextblock ? hit.bottom : 0,
        // A list's top margin is its first paragraph's space before (a numbered heading), dropped as a paragraph's.
        node.isTextblock || isList(node) ? hit.top : 0,
      )
      return
    }

    const dom = view.nodeDOM(pos)
    if (!(dom instanceof HTMLElement)) {
      ready = false
      return
    }

    if (isContainer(node)) {
      if (containsPageBreak(node)) {
        const style = getComputedStyle(dom)
        placeEdge(style, "top")
        node.forEach((child, offset, index) =>
          visit(child, pos + 1 + offset, () => followingNeed(node, index, pos + 1)),
        )
        placeEdge(style, "bottom")
        return
      }

      sizeTo(node, pos, dom)
      let height = outerHeight(dom)
      const top = edgeMargin(dom, "top")
      const bottom = edgeMargin(dom, "bottom")
      if (unequal && overruns(height, top) && height <= contentHeight) {
        // A list or quote that does not fit the rest of the column goes whole to the next, at that column's width.
        overflow(pos)
        sizeTo(node, pos, dom)
        height = outerHeight(dom)
      }
      const fitsPage = height <= contentHeight
      // Only cache whole-container heights when the block stays intact on one page.
      if (fitsPage && (unequal || !overruns(height, top))) {
        remember(pos, { kind: "block", node, height, top, bottom })
        placeBlock(pos, height, top, bottom, 0, isList(node) ? top : 0)
        return
      }
      measureCount += 1
      // A list or quote that does not fit the rest of the page goes on item by item, as Word's paragraphs do (it
      // moved whole to the next page, or started one when longer than a page). Unequal columns keep a block whole.
      if (unequal && used > 0) {
        overflow(pos)
      }

      const style = getComputedStyle(dom)
      placeEdge(style, "top")
      node.forEach((child, offset, index) => visit(child, pos + 1 + offset, () => followingNeed(node, index, pos + 1)))
      placeEdge(style, "bottom")
      return
    }

    if (node.isTextblock) {
      sizeTo(node, pos, dom)
      let lines = measureLines(view, dom)
      if (lines.length === 0) {
        const height = outerHeight(dom)
        const top = edgeMargin(dom, "top")
        const bottom = edgeMargin(dom, "bottom")
        remember(pos, { kind: "block", node, height, top, bottom })
        placeBlock(pos, height, top, bottom, bottom, top)
        return
      }
      const style = getComputedStyle(dom)
      const top = Math.max(0, parseFloat(style.marginTop) || 0)
      const bottom = Math.max(0, parseFloat(style.marginBottom) || 0)
      const withMargins = (measured: typeof lines) => {
        measured[0].height += top
        measured[measured.length - 1].height += bottom
        return measured
      }
      // Under a multiple of lines each line's extra, below its text, may run past the page's foot (as in Word). Not
      // where the browser places the line (an inline object, data-word-tall): its extra is split above and below.
      const multiple = dom.matches("[data-word-tall]:not([data-word-mixed])")
        ? 1
        : parseFloat(style.getPropertyValue("--word-lines")) || 1
      const withExtra = (measured: typeof lines) =>
        multiple > 1 ? measured.map((line) => ({ ...line, extra: lineSpill(line.height, multiple) })) : measured
      lines = withMargins(withExtra(borderRoom(dom, lines)))
      const at = whereNow()
      keepLinesTogether(node, pos, lines, bottom)
      keepWhole(pos, lines, top, bottom)
      if (unequal && whereNow() !== at) {
        // Moved on to another column: its lines at that column's width.
        sizeTo(node, pos, dom)
        const again = measureLines(view, dom)
        if (again.length > 0) {
          lines = withMargins(withExtra(borderRoom(dom, again)))
        }
      }
      remember(pos, { kind: "text", node, lines, top, bottom })
      keepWithNext(node, pos, lines, following)
      placeLines(lines, pos, top, bottom, node.attrs.widowControl !== false)
      return
    }

    const height = outerHeight(dom)
    const top = edgeMargin(dom, "top")
    const bottom = edgeMargin(dom, "bottom")
    remember(pos, { kind: "block", node, height, top, bottom })
    if (dom.hasAttribute("data-page-rows") && overruns(height, top)) {
      // A table of contents or an index longer than the room left goes on row by row, as Word's paragraphs do.
      const rows = rowHeights(dom)
      if (rows.length > 1) {
        measureCount += 1
        // The first row from the block's own top: a first row's space before that collapses through the block is
        // `top` already, and counted twice it started every page after a long table of contents 16 px high (a manual).
        const first = pageRows(dom)[0]!
        const lead = (first.getBoundingClientRect().top - dom.getBoundingClientRect().top) / zoomOf(dom)
        const firstRow = lead + exactHeight(first) + (parseFloat(getComputedStyle(first).marginBottom) || 0)
        placeBlock(pos, top + firstRow, top, 0)
        for (let index = 1; index < rows.length; index += 1) {
          const row = rows[index]!
          if (used > 0 && used + row > contentHeight + 1) {
            const count = breaks.length
            pushBreak(pos, false, section, pos, true)
            const split = breaks[breaks.length - 1]
            if (breaks.length > count && split) {
              split.rowSplit = index
            }
          }
          used += row
        }
        used += bottom
        trailing = bottom
        return
      }
    }
    if (node.type.name === "table" && overruns(height, top)) {
      const rows = tableRows(node, pos, dom, height - top - bottom)
      if (rows && (rows.units.length > 1 || rows.units[0]?.dom)) {
        measureCount += 1
        placeRows(rows.units, pos, top, bottom, repeatsHeader(node) ? rows.header : 0)
        return
      }
    }
    placeBlock(pos, height, top, bottom)
  }

  const begun: { pos: number; node: ProseNode; page: number; column: number; atTop: boolean; section: number }[] = []
  // The document's end as Word has it: before the editor's own empty paragraph after a final list or table.
  const endAt = editorTrailingParagraph(view.state.doc) ?? view.state.doc.content.size
  let endnoteHeight = 0
  let endUsed = -1
  /** Endnotes follow the document's last paragraph, on the page it ends, or start the next if they do not fit. */
  const placeEnd = () => {
    const parts = endnotes.length > 0 ? notesPartHeights(view, endnotes, "endnote") : []
    if (web || columnCount > 1 || parts.length < 3) {
      endnoteHeight = endnotes.length > 0 ? notesHeight(view, endnotes, "endnote") : 0
      if (endnoteHeight > 0) {
        place(endAt, endnoteHeight)
      }
    } else {
      // As Word does, they go on to the next page between paragraphs, under its continuation separator; the separator
      // stays with the first. `endnoteHeight` is then all they take, the gaps between pages too.
      const first = parts[0]! + parts[1]!
      place(endAt, first)
      endnoteHeight = first
      for (let index = 2; index < parts.length; index += 1) {
        const height = parts[index]!
        if (used > 0 && used + height > contentHeight + 1) {
          const count = breaks.length
          pushBreak(endAt, false, section, endAt, true)
          const split = breaks[breaks.length - 1]
          if (breaks.length > count && split) {
            split.endSplit = index
            const separator = notesPartHeights(view, [], "endnote", true).reduce((sum, part) => sum + part, 0)
            used += separator
            endnoteHeight += split.height + separator
          }
        }
        used += height
        endnoteHeight += height
      }
    }
    endUsed = Math.min(Math.max(used, 0), contentHeight)
  }
  if (!web) {
    // Justified paragraphs' spaces narrowed to Word's allowance of one space a line (justify-squeeze.ts).
    applySqueezes(view)
  }
  view.state.doc.forEach((node, offset, index) => {
    if (offset === endAt) {
      placeEnd()
    }
    if (offset === endAt && endAt < view.state.doc.content.size) {
      // The editor's own last line is not Word's: it never starts a page of its own, it hangs below the last one.
      return
    }
    track.starting = null
    track.top = offset
    const refs = notesIn(node, offset, noteNumbers)
    endnotes.push(...refs.filter((ref) => ref.kind === "endnote"))
    const footnotes = web ? [] : refs.filter((ref) => ref.kind === "footnote")
    if (footnotes.length > 0) {
      // Room at the page's foot for the block's footnotes, before the block is laid out above them.
      pageNotes = [...pageNotes, ...footnotes]
      const room = footnoteRoom(pageNotes)
      contentHeight -= room - noteHeight
      noteHeight = room
      placingNotes = footnotes
    }
    visit(node, offset, () => followingNeed(view.state.doc, index, 0))
    placingNotes = []
    // Set while `visit` placed the block, which the narrowing above cannot see.
    const starting = track.starting as Starting | null
    if (starting && node.type.name !== "columnSection") {
      begun.push({ pos: offset, node, ...starting })
    }
  })
  const unsize = () => {
    if (sized.size > 0) {
      holdObserver(view, () => sized.forEach((dom) => (dom.style.width = "")))
    }
  }
  if (!ready) {
    unsize()
    return null
  }
  const { cells, lastLift } = unequal
    ? columnCells(view, begun, boxesOf, breaks, `${breaks.length + 1}:${column}`)
    : { cells: [], lastLift: 0 }
  // The lifts above were read with each block at its new column's width; the decorations draw it so from now on.
  unsize()

  for (const key of measureCache.keys()) {
    if (!seen.has(key)) {
      measureCache.delete(key)
    }
  }

  if (endUsed < 0) {
    placeEnd()
  }
  const sectionBoxes = unequal ? [] : sectionCells(view, sectionMetrics, columns.counts)
  const lastUsed = Math.min(Math.max(used, 0), contentHeight)
  const notes: Layout["notes"] = {
    endnotes,
    footnotes: pageNotes,
    room: noteHeight,
    // The last page's footnotes, from where the document's end (its endnotes) starts.
    top: Math.max(0, Math.round(contentHeight - endUsed + endnoteHeight)),
    at: endAt,
    splits: breaks.flatMap((item) =>
      item.endSplit === undefined ? [] : [{ at: item.endSplit, height: item.height, notes: item.notes }],
    ),
  }
  // The last page's columns are filled from the first too, as Word does (only a continuous break balances them).
  const endFiller =
    !web && !unequal && columns.editor > 1 && columns.counts[section]! > 1
      ? Math.round(columnFiller(contentHeight - lastUsed, contentHeight, columns.editor, column))
      : 0
  const sideKey = bands
    .filter((band) => band.side)
    .map(
      (band) =>
        `${band.pos}:${band.height}:${band.side?.float}:${band.side?.width}:${band.side?.offset}:${band.side?.shape ?? ""}`,
    )
    .join(",")
  return {
    cells,
    lastLift,
    mirrors,
    breaks,
    bands,
    placements,
    tables,
    sideKey,
    lastUsed,
    endFiller,
    columnBreaks,
    contentHeight,
    notes,
    pageCount: breaks.length + 1,
    columns: columns.editor,
    unequal,
    columnGap: columns.gap,
    spans: columns.spans,
    sectionCells: sectionBoxes,
    spanKey: [
      columns.spans.map((item) => `${item.pos}:${item.size}`).join(","),
      sectionBoxes.map((item) => `${item.pos}:${item.x}:${item.width ?? ""}`).join(","),
    ].join("|"),
    pageSections: pageSections.map((index) => sectionKeys[index]!),
    sectionStarts: pageSections.map((index, page) => page === 0 || pageSections[page - 1] !== index),
    firstTop: Math.round(sectionMetrics[0]!.marginTop - metrics.marginTop),
    layoutMs: performance.now() - started,
    measureCount,
    cacheHits,
    signature: [
      breaks
        .map(
          (item) =>
            `${item.pos}:${item.height}:${item.manual ? 1 : 0}:${item.header ? 1 : 0}:${item.filler?.pos ?? ""}:${item.filler?.height ?? ""}`,
        )
        .join(","),
      endFiller,
      columnBreaks.join(","),
      breaks.map((item) => (item.notes ? `${item.notes.top}:${notesKey(item.notes.refs)}` : "")).join(","),
      `${notes.top}:${notesKey(notes.footnotes)}:${notesKey(notes.endnotes)}:${noteTextsVersion()}`,
      bands.map((item) => `${item.pos}:${item.height}`).join(","),
      sideKey,
      placements.map((item) => `${item.pos}:${item.page}:${item.y}`).join(","),
      tables.map((item) => `${item.pos}:${item.page}:${item.x}:${item.y}:${item.flow ? 1 : 0}`).join(","),
      mirrors.map((item) => `${item.pos}:${item.page % 2}`).join(","),
      columns.counts.join(","),
      columns.editor,
      columns.gap,
      columns.spans.map((item) => item.pos).join(","),
      sectionMetrics.map((item) => `${Math.round(item.marginTop)}:${Math.round(item.marginBottom)}`).join(","),
      pageSections.join(","),
      cells.map((cell) => `${cell.pos}:${cell.column}:${cell.lift}:${cell.width ?? ""}`).join(","),
      breaks.map((item) => item.lift ?? 0).join(","),
      breaks
        .map(
          (item) =>
            item.cells?.map((cell) => `${cell.pos}:${cell.height}:${cell.keep}:${cell.header ?? 0}`).join(";") ?? "",
        )
        .join(","),
    ].join("|"),
  }
}

/**
 * A top-level block of a section whose pages have another width or side margins than the document's own: drawn `x`
 * across from where the document's text starts, and, for text, `width` wide (tables and objects keep their own).
 */
type SectionCell = { pos: number; size: number; x: number; width?: number }

/**
 * The blocks of sections drawn with their own paper or side margins. The pages are centred in a stack as wide as the
 * widest (`stackFrames`), so a section's text starts at its page's left plus its left margin; the editor's text is the
 * document's own section's. Blocks in columns are left where the columns put them.
 */
function sectionCells(view: EditorView, metrics: PageMetrics[], counts: number[]): SectionCell[] {
  const own = metrics[metrics.length - 1]!
  const widest = Math.max(...metrics.map((item) => item.width))
  const textLeft = (item: PageMetrics) => (widest - item.width) / 2 + item.marginLeft
  const textWidth = (item: PageMetrics) => item.width - item.marginLeft - item.marginRight
  const base = textLeft(own)
  const cells: SectionCell[] = []
  let index = 0
  view.state.doc.forEach((node, pos) => {
    const item = metrics[Math.min(index, metrics.length - 1)]!
    const x = Math.round(textLeft(item) - base)
    const wide = Math.round(textWidth(item)) !== Math.round(textWidth(own))
    // A floating object is placed on its own page already (`objectCell`): a cell's `left` would undo that.
    if ((x !== 0 || wide) && (counts[index] ?? 1) === 1 && !isFloating(node)) {
      const dom = view.nodeDOM(pos)
      let width: number | undefined
      if ((node.isTextblock || TEXT_BLOCKS.has(node.type.name)) && dom instanceof HTMLElement) {
        const style = getComputedStyle(dom)
        const sides = (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0)
        width = Math.max(8, Math.round(textWidth(item) - sides))
      }
      cells.push({ pos, size: node.nodeSize, x, width })
    }
    if (node.type.name === "sectionBreak" && node.attrs.kind !== "continuous") {
      index += 1
    }
  })
  return cells
}

/** What of the sections lays the pages out: everything but their headers and footers. */
function sectionSetupKey(sections: SectionChrome[]) {
  return JSON.stringify(sections.map(({ parts: _parts, opened: _opened, ...setup }) => setup))
}

/**
 * The columns of each section's pages (`counts`, by section in `keys` order) and how the editor draws them. The editor
 * is one flow in CSS columns, as many as the section with the most has; a one-column section's blocks are drawn across
 * them (`spans`), and a section with fewer columns above one is drawn with the editor's. Unequal columns are the
 * document's own and are laid out block by block for every section, as before.
 */
function sectionColumnLayout(view: EditorView, keys: string[], sections: SectionChrome[]) {
  const setup = useDocumentStore.getState().pageSetup
  if (useViewStore.getState().layoutMode === "web") {
    return { counts: keys.map(() => 1), editor: 1, gap: setup.columnGap, spans: [], unequal: false, drawn: [] }
  }
  const drawn = keys.map((key) =>
    drawnColumns(setup, sections, key ? (sections.find((item) => item.key === key) ?? null) : null),
  )
  const counts = drawn.map((item) => item.columns)
  const editor = Math.max(1, ...counts)
  // Unequal widths, or sections whose columns differ: laid out block by block, each section in its own columns.
  const unequal = editor > 1 && columnsBlockwise(setup, sections)
  const gap = drawn.find((item) => item.columns > 1)?.columnGap ?? setup.columnGap
  const spans: { pos: number; size: number }[] = []
  if (editor > 1 && !unequal) {
    let index = 0
    view.state.doc.forEach((node, pos) => {
      if (counts[index] === 1 && !isFloating(node)) {
        spans.push({ pos, size: node.nodeSize })
      }
      if (node.type.name === "sectionBreak" && node.attrs.kind !== "continuous") {
        index += 1
      }
    })
  }
  return { counts, editor, gap, spans, unequal, drawn }
}

/** The blocks that hold text, which take their column's width (tables and objects keep their own). */
/** A table whose first row goes again at the top of each page: the Header Row option, or Word's own header row. */
function repeatsHeader(table: ProseNode) {
  return table.attrs.headerRow === true || table.firstChild?.attrs.repeatHeader === true
}

/** The items of a list, whose marker is drawn with their first paragraph. */
const LIST_ITEMS = new Set(["listItem", "taskItem"])

const TEXT_BLOCKS = new Set(["bulletList", "orderedList", "taskList", "blockquote", "codeBlock", "horizontalRule"])

/**
 * Where each top-level block is drawn in unequal columns. The blocks follow each other down the editor as usual, so a
 * later column's blocks are drawn up by how far its first block is below the page's top in the flow (`lift`), read
 * from the blocks as they are now laid out; the next layout corrects it if their widths change. `lastKey` is the
 * page and column the text ends in.
 */
function columnCells(
  view: EditorView,
  started: { pos: number; node: ProseNode; page: number; column: number; atTop: boolean; section: number }[],
  boxesOf: (section: number) => { x: number; width: number }[],
  breaks: PageBreak[],
  lastKey: string,
) {
  const zoom = zoomOf(view.dom)
  const editorTop = view.dom.getBoundingClientRect().top
  const styleOf = (dom: HTMLElement) => getComputedStyle(dom)
  // Where the block's top margin begins in the flow, leaving out how far it is drawn up now.
  const flowTop = (dom: HTMLElement, style: CSSStyleDeclaration) =>
    (dom.getBoundingClientRect().top - editorTop) / zoom -
    (parseFloat(style.top) || 0) -
    (parseFloat(style.marginTop) || 0)
  const pageTops = new Map<number, number>()
  const lifts = new Map<string, number>()
  const editorStyle = styleOf(view.dom)
  pageTops.set(1, (parseFloat(editorStyle.paddingTop) || 0) + (parseFloat(editorStyle.borderTopWidth) || 0))
  for (const item of started) {
    const dom = view.nodeDOM(item.pos)
    if (!item.atTop || !(dom instanceof HTMLElement)) {
      continue
    }
    const key = `${item.page}:${item.column}`
    if (item.column === 0 && item.page > 1 && !pageTops.has(item.page)) {
      pageTops.set(item.page, flowTop(dom, styleOf(dom)))
    } else if (item.column > 0 && !lifts.has(key)) {
      const pageTop = pageTops.get(item.page)
      if (pageTop !== undefined) {
        lifts.set(key, Math.max(0, Math.round(flowTop(dom, styleOf(dom)) - pageTop)))
      }
    }
  }
  const cells: ColumnCell[] = []
  for (const item of started) {
    const boxes = boxesOf(item.section)
    const box = boxes[item.column] ?? boxes[0]!
    const dom = view.nodeDOM(item.pos)
    let width: number | undefined
    if ((item.node.isTextblock || TEXT_BLOCKS.has(item.node.type.name)) && dom instanceof HTMLElement) {
      const style = styleOf(dom)
      const sides = (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0)
      width = Math.max(8, Math.round(box.width - sides))
    }
    cells.push({
      pos: item.pos,
      size: item.node.nodeSize,
      page: item.page,
      column: item.column,
      x: Math.round(box.x),
      width,
      lift: lifts.get(`${item.page}:${item.column}`) ?? 0,
    })
  }
  for (const item of breaks) {
    if (item.page !== undefined) {
      item.lift = lifts.get(`${item.page}:${item.column ?? 0}`) ?? 0
    }
  }
  return { cells, lastLift: lifts.get(lastKey) ?? 0 }
}

/** Pure helper for tests/profiling: page count for a sequence of block heights. */
export function pageCountForBlockHeights(heights: number[], contentHeight: number, columns = 1) {
  const columnCount = columns > 1 ? Math.round(columns) : 1
  let used = 0
  let column = 0
  let breaks = 0
  for (const height of heights) {
    if (height <= 0) {
      continue
    }
    if (used > 0 && used + height > contentHeight + 1) {
      if (column + 1 < columnCount) {
        column += 1
        used = 0
      } else {
        breaks += 1
        column = 0
        used = 0
      }
    }
    used += height
  }
  return breaks + 1
}

/** Objects fixed on their page that text makes room for. Those that move with text are added as they are reached. */
function collectBands(view: EditorView, contentHeight: number, contentWidth: number) {
  const bands: PendingBand[] = []
  view.state.doc.descendants((node, pos) => {
    if (!isFloating(node) || objectAnchoring(node.attrs.anchoring) === "move") {
      return
    }
    const band = bandFor(
      view,
      node,
      pos,
      Number(node.attrs.page) || 1,
      Number(node.attrs.y) || 0,
      contentHeight,
      contentWidth,
    )
    if (band) {
      bands.push(band)
    }
  })
  bands.sort((a, b) => a.page - b.page || a.y - b.y)
  return bands
}

/** The room text leaves for a floating object: all the width (Top and Bottom), or beside it on its roomier side. */
function bandFor(
  view: EditorView,
  node: ProseNode,
  pos: number,
  page: number,
  top: number,
  contentHeight: number,
  contentWidth: number,
): PendingBand | null {
  const wrap = objectWrap(node.attrs.wrap)
  if (wrap !== "topBottom" && !wrapsBeside(wrap)) {
    return null
  }
  const dom = view.nodeDOM(pos)
  const fallback = node.type.name === "textBox" ? 72 : 80
  const uprightHeight = dom instanceof HTMLElement ? Math.max(24, dom.offsetHeight) : fallback
  const uprightWidth = dom instanceof HTMLElement ? Math.max(24, dom.offsetWidth) : Number(node.attrs.width) || 120
  // A turned object takes the room of the upright box around it.
  const turned = rotatedBounds(uprightWidth, uprightHeight, Number(node.attrs.rotate) || 0)
  const objectHeight = turned.height
  const objectWidth = turned.width
  const gaps = wrapGaps(node)
  const y = Math.max(0, Math.min(contentHeight - 8, top + turned.dy - gaps.top))
  const height = Math.min(objectHeight + gaps.top + gaps.bottom, contentHeight - y)
  if (wrap === "topBottom") {
    return { page: Math.max(1, page), y, height: Math.round(height), placed: false }
  }
  const x = (Number(node.attrs.x) || 0) + turned.dx
  const leftRoom = x
  const rightRoom = contentWidth - x - objectWidth
  // Text on the right of the object (the room floats left) or on its left. Word's "Both sides" needs text on
  // either side of one object, which the page's line boxes can't do; it flows on the roomier side, as "Largest only".
  const side = wrapSide(node.attrs.wrapSide)
  const textRight = side === "right" || (side !== "left" && rightRoom >= leftRoom)
  const band = textRight
    ? { float: "left" as const, width: Math.max(0, Math.round(x + objectWidth + gaps.right)) }
    : { float: "right" as const, width: Math.max(0, Math.round(contentWidth - x + gaps.left)) }
  const rows = wrap !== "square" && !(Number(node.attrs.rotate) || 0) ? contourOf(node) : null
  const shape = rows
    ? contourPolygon(rows, {
        float: band.float,
        objectWidth,
        objectHeight,
        roomWidth: band.width,
        gaps,
      })
    : undefined
  return { page: Math.max(1, page), y, height: Math.round(height), placed: false, side: { ...band, shape } }
}

function floatingTableElement(view: EditorView, pos: number) {
  const dom = view.nodeDOM(pos)
  const table = dom instanceof HTMLElement ? (dom.matches("table") ? dom : dom.querySelector("table")) : null
  return table instanceof HTMLElement ? table : null
}

/** Where a table text wraps around lands on `page`, and the room the text leaves beside it. */
function tableBand(
  table: HTMLElement,
  float: NonNullable<ReturnType<typeof parseFloatValue>>,
  page: number,
  used: number,
  metrics: PageMetrics,
  others: FloatRect[],
) {
  const frame: FloatFrame = {
    ...metrics,
    pageWidth: metrics.width,
    pageHeight: metrics.height,
    page,
    paragraphTop: used,
  }
  const width = table.offsetWidth
  const height = table.offsetHeight
  const place = floatPlace(float, width, height, frame)
  const { x } = place
  const y = float.overlap ? place.y : clearOfFloats(others, { x, y: place.y, width, height })
  others.push({ x, y, width, height })
  const contentWidth = metrics.width - metrics.marginLeft - metrics.marginRight
  const top = y - float.gaps.top * PX_PER_CM
  const from = Math.max(0, Math.min(metrics.contentHeight - 8, top))
  const reach = Math.min(y + height + float.gaps.bottom * PX_PER_CM, metrics.contentHeight) - from
  const band: PendingBand = {
    page,
    y: Math.round(from),
    height: Math.max(0, Math.round(reach)),
    placed: false,
    side: floatSide(x, width, float.gaps, contentWidth),
  }
  return { x, y, band }
}

/** Draws each table text wraps around at the place the layout found for it (see `drawTableFloat`). */
function placeFloatingTables(view: EditorView, tables: TablePlacement[], metrics: PageMetrics) {
  for (const placed of tables) {
    const table = floatingTableElement(view, placed.pos)
    if (!table) {
      continue
    }
    if (placed.flow) {
      table.dataset.floatFlow = "1"
      table.style.position = ""
      table.style.left = ""
      table.style.top = ""
      table.style.marginLeft = `${Math.max(0, placed.x)}px`
      continue
    }
    if (table.dataset.floatFlow) {
      delete table.dataset.floatFlow
      table.style.position = "absolute"
      table.style.marginLeft = ""
    }
    table.dataset.floatPage = String(placed.page)
    table.dataset.floatLeft = String(Math.round(objectLeft(placed.page, placed.x, metrics)))
    table.dataset.floatTop = String(Math.round(objectTop(placed.page, placed.y, metrics)))
    table.style.left = `${table.dataset.floatLeft}px`
    table.style.top = `${table.dataset.floatTop}px`
  }
}

/**
 * A table's rows as the pieces a page may end between, with their heights in pixels (a row a merged cell spans
 * into stays with the row above), and the height of the first row, which a table repeating its header draws again.
 * Null when there is only one piece.
 */
function tableRows(node: ProseNode, pos: number, dom: HTMLElement, inner: number) {
  const table = dom.matches("table") ? dom : dom.querySelector("table")
  if (!table) {
    return null
  }
  const shown = [...table.querySelectorAll<HTMLTableRowElement>("tr")].filter(
    (row) => !row.classList.contains("page-gap") && row.closest("table") === table,
  )
  if (shown.length !== node.childCount) {
    return null
  }
  // Each row's top inside the table, leaving out the page gaps a previous layout put between and inside the rows.
  let gaps = 0
  const tops: number[] = []
  for (const row of table.querySelectorAll<HTMLTableRowElement>("tr")) {
    if (row.closest("table") !== table) {
      continue
    }
    if (row.classList.contains("page-gap")) {
      gaps += row.offsetHeight
      continue
    }
    tops.push(row.offsetTop - gaps)
    gaps += rowStretch(row)
  }
  const ends = [...tops.slice(1), Math.max(tops[tops.length - 1]!, inner)]
  const units: RowUnit[] = []
  let spanned = 0
  node.forEach((row, offset, index) => {
    const height = Math.max(0, ends[index]! - tops[index]!)
    if (index > 0 && index <= spanned) {
      const unit = units[units.length - 1]!
      unit.height += height
      unit.natural += height
      unit.dom = undefined
    } else {
      units.push({ pos: pos + 1 + offset, height, natural: height, dom: splittable(row) ? shown[index] : undefined })
    }
    row.forEach((cell) => {
      spanned = Math.max(spanned, index + Math.max(1, Number(cell.attrs.rowspan) || 1) - 1)
    })
    if (spanned > index && units[units.length - 1]) {
      units[units.length - 1]!.dom = undefined
    }
  })
  // Anything in the table above its first row (a border, a caption) goes with the first piece.
  if (units[0]) {
    units[0].height += Math.max(0, inner - (ends[ends.length - 1]! - tops[0]!))
  }
  return units.length > 1 || units[0]?.dom ? { units, header: Math.max(0, (ends[0] ?? 0) - (tops[0] ?? 0)) } : null
}

/** A table row as the page breaking places it; `dom` when it may break across pages inside its cells. */
type RowUnit = { pos: number; height: number; natural: number; dom?: HTMLTableRowElement }

/**
 * A row may break inside its cells unless it says not to. A picture, nested table or other object in a cell is one
 * piece the break goes before or after, as a line of text is (`rowCellLines`).
 */
export function splittable(row: ProseNode) {
  return row.attrs.cantSplit !== true && row.childCount > 0
}

type CellLines = { lines: { pos: number; top: number; bottom: number; block?: Element | null }[]; end: number }

/**
 * Widow/orphan control inside a cell (Word applies it there as in the body): where the page's end would leave one line
 * of a paragraph alone, on this page or the next, the cut moves to keep two (a two-line row went whole to the next
 * page in Word, the app left one line behind). `lines` are the cell's lines from `cut` on its page; returns the index
 * of the line the next page starts with.
 */
export function widowSafeCut(lines: { block?: Element | null }[], cut: number) {
  const block = lines[cut]?.block
  if (!block || block.getAttribute("data-widow") !== "1") {
    return cut
  }
  let first = cut
  while (first > 0 && lines[first - 1]?.block === block) {
    first -= 1
  }
  let end = cut
  while (end + 1 < lines.length && lines[end + 1]?.block === block) {
    end += 1
  }
  const before = cut - first
  const after = end - cut + 1
  if (before === 0) {
    return cut
  }
  if (before === 1) {
    return first
  }
  if (after === 1) {
    return before - 1 === 1 ? first : cut - 1
  }
  return cut
}

/** The objects in a cell (pictures, nested tables, charts...) a row's page break goes around whole, with their DOM. */
function cellObjects(view: EditorView, cell: HTMLTableCellElement) {
  const objects: { pos: number; dom: HTMLElement }[] = []
  let inside: number
  try {
    inside = view.posAtDOM(cell, 0)
  } catch {
    return objects
  }
  const at = view.state.doc.resolve(inside)
  let depth = at.depth
  while (depth > 0 && !/^table(Cell|Header)$/.test(at.node(depth).type.name)) {
    depth -= 1
  }
  if (depth === 0) {
    return objects
  }
  const start = at.start(depth)
  at.node(depth).descendants((child, offset) => {
    if (child.isTextblock) {
      return false
    }
    if (isContainer(child)) {
      return true
    }
    if (child.isBlock) {
      const dom = view.nodeDOM(start + offset)
      // A floating object is out of the cell's flow and goes with the paragraph it is anchored to.
      if (dom instanceof HTMLElement && getComputedStyle(dom).position !== "absolute") {
        objects.push({ pos: start + offset, dom })
      }
    }
    return false
  })
  return objects
}

/**
 * Each cell's lines in the row, from the row's top, and where the cell's text ends (with its bottom padding), leaving
 * out the page gaps a previous layout put in the cells. Null when a cell can't be measured.
 */
function rowCellLines(view: EditorView | null, row: HTMLTableRowElement): CellLines[] | null {
  const zoom = zoomOf(row)
  const origin = row.getBoundingClientRect().top
  const cells: CellLines[] = []
  for (const cell of Array.from(row.cells)) {
    const at = (y: number) => (y - origin) / zoom - gapBetween(cell, origin, y)
    const lines: (CellLines["lines"][number] & { block?: Element | null })[] = []
    const objects = view ? cellObjects(view, cell) : []
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
    for (let current = view ? walker.nextNode() : null; current; current = walker.nextNode()) {
      const text = current as Text
      if (
        text.parentElement?.closest(".page-gap, .line-number, .object-band, [contenteditable='false']") ||
        objects.some((object) => object.dom.contains(text))
      ) {
        continue
      }
      for (const index of lineStarts(text)) {
        const rect = charRect(text, index)
        const pos = rect ? view!.posAtDOM(text, index) : -1
        if (rect && pos >= 0) {
          const block = text.parentElement?.closest("p, h1, h2, h3, h4, h5, h6")
          lines.push({ pos, top: at(rect.top), bottom: at(rect.top) + rect.height / zoom, block })
        }
      }
    }
    for (const object of objects) {
      const rect = object.dom.getBoundingClientRect()
      if (rect.height > 0) {
        lines.push({ pos: object.pos, top: at(rect.top), bottom: at(rect.top) + rect.height / zoom })
      }
    }
    lines.sort((a, b) => a.top - b.top || a.pos - b.pos)
    const kept = lines.filter((line, index) => index === 0 || line.top - lines[index - 1]!.top >= 1)
    // A line reaches down to where its paragraph's next line starts, or to the paragraph's foot: under a multiple of
    // lines its extra space below the text has to fit too (Word moved a triple-spaced line on with room for its text
    // but not its extra, in a table as it does not in the body; checked 2026-11-20).
    kept.forEach((line, index) => {
      if (!line.block || !cell.contains(line.block)) {
        return
      }
      const next = kept[index + 1]
      const foot =
        next?.block === line.block
          ? next.top
          : // Its padding included: a paragraph trimmed to its text is padded back to Word's line (line-lead.ts). Its
            // space after too: Word moved a row on whose first line fit but not with its space after, and broke it
            // there once the space after was 0 (checked 2026-12-01).
            at(line.block.getBoundingClientRect().bottom) + (parseFloat(getComputedStyle(line.block).marginBottom) || 0)
      line.bottom = Math.max(line.bottom, foot)
    })
    const style = getComputedStyle(cell)
    const last = cell.lastElementChild
    const bottom = last
      ? at(last.getBoundingClientRect().bottom) + (parseFloat(getComputedStyle(last).marginBottom) || 0)
      : 0
    cells.push({
      lines: kept,
      end: bottom + (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.borderBottomWidth) || 0),
    })
  }
  return cells.length > 0 ? cells : null
}

/** How much the page gaps inside a row's cells (a row broken across pages) add to its height. */
function rowStretch(row: HTMLTableRowElement) {
  if (!row.querySelector(".page-gap-cell")) {
    return 0
  }
  const cells = rowCellLines(null, row)
  return cells ? Math.max(0, row.offsetHeight - Math.max(...cells.map((cell) => cell.end))) : 0
}

function containsPageBreak(node: ProseNode) {
  let found = false
  node.descendants((child) => {
    if (child.type.name === "pageBreak" || child.type.name === "blankPage" || child.type.name === "sectionBreak") {
      found = true
      return false
    }
  })
  return found
}

function isList(node: ProseNode) {
  return node.type.name === "bulletList" || node.type.name === "orderedList"
}

function isContainer(node: ProseNode) {
  return (
    node.type.name === "bulletList" ||
    node.type.name === "orderedList" ||
    node.type.name === "blockquote" ||
    node.type.name === "listItem"
  )
}

/** The block's height with its outer margins, which include any child margins that collapse through its edges. */
function outerHeight(dom: HTMLElement) {
  let gaps = 0
  dom.querySelectorAll(".page-gap, .object-band").forEach((gap) => {
    if (!gap.classList.contains("page-gap-cell")) {
      gaps += exactHeight(gap as HTMLElement)
    }
  })
  // A row broken across pages is as much taller as its tallest cell's gaps make it.
  dom.querySelectorAll<HTMLTableRowElement>("tr:has(.page-gap-cell)").forEach((row) => {
    gaps += rowStretch(row)
  })
  return Math.max(0, exactHeight(dom) - gaps + edgeMargin(dom, "top") + edgeMargin(dom, "bottom"))
}

/**
 * The margin showing beyond a block's edge. As in CSS, a first or last child's margin collapses through an edge
 * with no padding or border (a list's last paragraph's spacing ends up below the list), so it counts as the
 * block's own; `offsetHeight` leaves it out.
 */
const STYLE_KEEPS = {
  keepNext: "--word-keep-next",
  keepLines: "--word-keep-lines",
  pageBreakBefore: "--word-page-break-before",
} as const

/**
 * Whether a paragraph keeps with the next, keeps its lines together or starts a page: set on it, or by its Word style
 * (`word-styles.ts` sets these variables on the style's paragraphs; a paragraph's own setting is in its attributes).
 */
function styleKeeps(node: ProseNode, dom: Node | null, flag: keyof typeof STYLE_KEEPS) {
  if (node.attrs[flag] === true) {
    return true
  }
  // Only a paragraph or heading drawn in a Word style has them (a new document's headings are the app's own).
  if ((!node.attrs.wordStyle && node.type.name !== "heading") || !(dom instanceof HTMLElement)) {
    return false
  }
  return getComputedStyle(dom).getPropertyValue(STYLE_KEEPS[flag]).trim() === "1"
}

function edgeMargin(dom: HTMLElement, edge: "top" | "bottom"): number {
  const style = getComputedStyle(dom)
  const own = Math.max(0, parseFloat(style.getPropertyValue(`margin-${edge}`)) || 0)
  const sealed =
    (parseFloat(style.getPropertyValue(`padding-${edge}`)) || 0) > 0 ||
    (parseFloat(style.getPropertyValue(`border-${edge}-width`)) || 0) > 0 ||
    !collapsesThrough(style)
  if (
    sealed ||
    Array.from(dom.childNodes).some((child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim())
  ) {
    return own
  }
  const children = Array.from(dom.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      !child.matches(".page-gap, .object-band") &&
      !["absolute", "fixed"].includes(getComputedStyle(child).position),
  )
  const child = edge === "top" ? children[0] : children[children.length - 1]
  if (!child || !collapsesThrough(getComputedStyle(child))) {
    return own
  }
  return Math.max(own, edgeMargin(child, edge))
}

/** Whether a block lets its children's margins collapse through it (it does not start its own formatting context). */
function collapsesThrough(style: CSSStyleDeclaration) {
  return (
    (style.display === "block" || style.display === "list-item") &&
    style.overflow === "visible" &&
    style.float === "none" &&
    style.position !== "absolute" &&
    style.position !== "fixed"
  )
}

function boxEdge(style: CSSStyleDeclaration, edge: "top" | "bottom") {
  const margin = parseFloat(style.getPropertyValue(`margin-${edge}`)) || 0
  const padding = parseFloat(style.getPropertyValue(`padding-${edge}`)) || 0
  return margin + padding
}

function measureLines(view: EditorView, dom: HTMLElement) {
  const zoom = zoomOf(dom)
  const found: { pos: number; top: number; height: number; bottom: number; lead: number; left: number }[] = []
  const walker = document.createTreeWalker(dom, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current) {
    const text = current as Text
    // Raised or lowered text (a note's reference mark, a superscript) sits above or below its line's top: taken for a
    // line of its own, it made a paragraph with one 2 to 3 px taller than drawn, and each page with a footnote short.
    // Nor the notes a page break inside the paragraph shows at the page's foot (taken for a line of the paragraph,
    // it was placed twice and the pages after drew 400 px off their sheets), nor a picture's caption.
    if (text.parentElement?.closest(".line-number, .object-band, .page-gap, .image-caption, sup, sub")) {
      current = walker.nextNode()
      continue
    }
    // In a paragraph mixing sizes each run's box is its own line (document/line-lead.ts multipleLineVars), its top
    // half the difference between the run's single line and its text above the text's top: lines are measured from
    // there, not from the tallest text's top (a line of a font that rises less is otherwise taken as taller).
    const run = text.parentElement?.closest<HTMLElement>(".word-lead-run")
    const runStyle = run ? getComputedStyle(run) : null
    const lead = runStyle ? parseFloat(runStyle.lineHeight) || 0 : 0
    const single = runStyle
      ? (parseFloat(runStyle.getPropertyValue("--word-single-line")) || 1.17) * (parseFloat(runStyle.fontSize) || 0)
      : 0
    for (const index of lineStarts(text)) {
      const rect = charRect(text, index)
      if (!rect) {
        continue
      }
      const pos = view.posAtDOM(text, index)
      if (pos < 0) {
        continue
      }
      const top = run && lead > 0 ? rect.top + (rect.height - single * zoom) / 2 : rect.top
      found.push({ pos, top, height: rect.height / zoom, bottom: rect.bottom, lead, left: rect.left })
    }
    current = walker.nextNode()
  }
  // Pictures and other objects in the line raise it: one taller than the text (a picture beside a caption's text) was
  // left out, its paragraph counted a line of text high and the pages after drawn as much lower than planned.
  const objects = inlineObjects(dom)
  for (const object of objects) {
    const rect = object.getBoundingClientRect()
    const pos = rect.height >= 1 ? view.posAtDOM(object, 0) : -1
    if (pos >= 0) {
      found.push({ pos, top: rect.top, height: rect.height / zoom, bottom: rect.bottom, lead: 0, left: rect.left })
    }
  }

  // In columns a paragraph's lines go on at the next column's top: in text order, a line above the one before it
  // starts a column, and the one before keeps its own height.
  const inColumns = dom.closest(".column-section-body, .page-editor[data-columns]") !== null
  found.sort((a, b) => (inColumns ? a.pos - b.pos || a.top - b.top : a.top - b.top || a.pos - b.pos))
  const lines: PageLine[] = []
  // The foot of the line being gathered: text of another size in it (smaller, lower on the page) has its middle
  // above that foot, the next line's text below it.
  let lineBottom = -Infinity
  let lineLead = 0
  for (const line of found) {
    const previous = lines[lines.length - 1]
    const previousFound = previous ? found.find((item) => item.pos === previous.pos) : undefined
    if (inColumns && previousFound && (line.top - previousFound.top) / zoom <= -1) {
      lines.push({ pos: line.pos, height: line.height })
      lineBottom = line.bottom
      lineLead = line.lead
      continue
    }
    if (previousFound && ((line.top - previousFound.top) / zoom < 1 || (line.top + line.bottom) / 2 < lineBottom)) {
      lineBottom = Math.max(lineBottom, line.bottom)
      lineLead = Math.max(lineLead, line.lead)
      continue
    }
    lineBottom = line.bottom
    lineLead = line.lead
    const between = previous && previousFound ? gapBetween(dom, previousFound.top, line.top) : 0
    if (previous && previousFound) {
      previous.height = Math.max(1, (line.top - previousFound.top) / zoom - between)
    }
    const turned = between > 0 ? sheetAt(line.left, line.top) : 0
    lines.push({ pos: line.pos, height: line.height, ...(turned > 0 ? { turned } : {}) })
  }

  const last = lines[lines.length - 1]
  const step = Math.max(lineStep(dom), lineLead)
  if (last && step > 0) {
    last.height = Math.max(last.height, step)
  }
  // The last line reaches down to the foot of what is in it (the text under a picture's foot).
  const lastFound = last ? found.find((item) => item.pos === last.pos) : undefined
  if (last && lastFound && Number.isFinite(lineBottom)) {
    last.height = Math.max(last.height, (lineBottom - lastFound.top) / zoom)
  }
  // The text's box is whole pixels (17 px for a line drawn 16.27 px high): the last line is held to what the
  // paragraph is drawn, or each paragraph counted up to a pixel taller than drawn (a report's pages ended 10 px early,
  // the next page's text drawn as much too high). Bordered paragraphs are given their room in `borderRoom`.
  if (last && !inColumns && !dom.hasAttribute("data-border") && !dom.querySelector(".page-gap, .object-band")) {
    const before = lines.slice(0, -1).reduce((sum, line) => sum + line.height, 0)
    const drawn = dom.getBoundingClientRect().height / zoom - before
    // Nor is it shorter: a picture sits on the text's baseline and its line reaches the text's descent below it, past
    // the picture's foot (a paragraph of two captioned pictures counted 6 px short, the text after them drawn lower).
    const below = objects.length > 0 && drawn > last.height
    if (drawn > 0.5 * step && (drawn < last.height || below)) {
      last.height = drawn
    }
  }
  return lines
}

/**
 * The objects drawn in a paragraph's lines (a picture in line with the text, a chart, a shape): each outermost one
 * that is not text, takes room in its line (not placed apart, not floating) and is not a page's gap, band or number.
 */
function inlineObjects(dom: HTMLElement) {
  const objects: HTMLElement[] = []
  for (const element of dom.querySelectorAll<HTMLElement>("img, svg, canvas, [contenteditable='false']")) {
    if (
      element.closest(".line-number, .object-band, .object-wrap, .page-gap, .image-caption, sup, sub") ||
      objects.some((object) => object.contains(element))
    ) {
      continue
    }
    const style = getComputedStyle(element)
    if (style.position === "absolute" || style.position === "fixed" || style.float !== "none") {
      continue
    }
    if (element.closest(".object-frame") && element.closest(".object-frame") !== element) {
      continue
    }
    objects.push(element)
  }
  return objects
}

/**
 * A paragraph with borders (Word's paragraph border, `data-border`) has room for them above its first line and below
 * its last, which its lines leave out: given to those lines (each bordered heading of a real statement of work was
 * 2.7 px taller than counted, and the pages drifted lower by as much a heading).
 */
function borderRoom(dom: HTMLElement, lines: { pos: number; height: number }[]) {
  if (!dom.hasAttribute("data-border") || lines.length === 0 || dom.querySelector(".page-gap, .object-band")) {
    return lines
  }
  const zoom = zoomOf(dom)
  const style = getComputedStyle(dom)
  const box =
    dom.getBoundingClientRect().height / zoom -
    (parseFloat(style.borderTopWidth) || 0) -
    (parseFloat(style.borderBottomWidth) || 0)
  const missing = box - lines.reduce((sum, line) => sum + line.height, 0)
  if (!(missing > 0.25)) {
    return lines
  }
  const borders = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0)
  const top = Math.min(missing, parseFloat(style.paddingTop) || 0)
  const result = lines.map((line) => ({ ...line }))
  result[0]!.height += top
  result[result.length - 1]!.height += missing - top + borders
  return result
}

function lineStarts(text: Text) {
  const starts: number[] = []
  // Where the text's last character sits: no line starts after a line at its height.
  const lastTop = charRect(text, text.length - 1)?.top ?? null
  const guesses = lineGuesses(text)
  let index = 0
  let length = 0
  while (index < text.length) {
    const origin = charRect(text, index)
    if (!origin) {
      index += 1
      continue
    }
    starts.push(index)
    if (lastTop === null || lastTop <= origin.top + 1) {
      break
    }
    const next = nextLineIndex(text, index, origin.top, guesses[starts.length] ?? index + length)
    if (next <= index) {
      break
    }
    length = next - index
    index = next
  }
  return starts
}

/**
 * Where each line of a text probably starts, from the widths of its lines (one measurement of the whole text): the
 * characters are about of a width, so a line's share of the width is about its share of the characters.
 */
function lineGuesses(text: Text) {
  const range = (measuring ??= document.createRange())
  range.selectNodeContents(text)
  const rects = Array.from(range.getClientRects()).filter((rect) => rect.height > 0 && rect.width > 0)
  range.setStart(document, 0)
  range.collapse(true)
  const lines: { top: number; height: number; width: number }[] = []
  for (const rect of rects) {
    const line = lines.find((item) => Math.abs(item.top - rect.top) < Math.min(item.height, rect.height) / 2)
    if (line) {
      line.width += rect.width
    } else {
      lines.push({ top: rect.top, height: rect.height, width: rect.width })
    }
  }
  lines.sort((a, b) => a.top - b.top)
  const total = lines.reduce((sum, line) => sum + line.width, 0)
  const guesses: number[] = []
  let before = 0
  for (const line of lines) {
    guesses.push(total > 0 ? Math.round((text.length * before) / total) : 0)
    before += line.width
  }
  return guesses
}

/**
 * The index of the first character below the line that starts at `from` (whose top is `originTop`), where the text
 * goes on below it. Looked for around `guess`, in steps that double, then halved down: a good guess takes two or three
 * measurements, a bad one about as many as a plain binary search.
 */
function nextLineIndex(text: Text, from: number, originTop: number, guess: number) {
  const below = (index: number) => {
    const rect = charRect(text, index)
    return Boolean(rect && rect.top > originTop + 1)
  }
  // The answer is in [lo, hi]; the last character is below the line.
  let lo = from + 1
  let hi = text.length - 1
  const start = Math.min(hi, Math.max(lo, guess))
  if (below(start)) {
    hi = start
    for (let step = 1; hi - step >= lo; step *= 2) {
      if (!below(hi - step)) {
        lo = hi - step + 1
        break
      }
      hi -= step
    }
  } else {
    lo = start + 1
    for (let step = 1; lo + step - 1 < hi; step *= 2) {
      if (below(lo + step - 1)) {
        hi = lo + step - 1
        break
      }
      lo += step
    }
  }
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (below(mid)) {
      hi = mid
    } else {
      lo = mid + 1
    }
  }
  return lo
}

/**
 * One Range for every character measured. A Range is live: until it is collected, each change to the document has to
 * update it, and the thousands a long document's lines made turned taking the page breaks out (ProseMirror's
 * `removeChild`) into seconds. Collapsed back after each use.
 */
let measuring: Range | null = null

function charRect(text: Text, index: number) {
  const range = (measuring ??= document.createRange())
  const end = Math.min(text.length, index + 1)
  if (end <= index) {
    return null
  }
  range.setStart(text, index)
  range.setEnd(text, end)
  const rect = range.getClientRects()[0]
  // Left pointing at the document, it would follow every change made to it.
  range.setStart(document, 0)
  range.collapse(true)
  if (!rect || rect.height <= 0) {
    return null
  }
  return rect
}

/** The page (from 1) whose sheet is drawn at a point on screen, or 0. */
function sheetAt(x: number, y: number) {
  const sheets = document.querySelectorAll(".page-sheet")
  for (let index = 0; index < sheets.length; index += 1) {
    const rect = sheets[index]!.getBoundingClientRect()
    if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom) {
      return index + 1
    }
  }
  return 0
}

function gapBetween(dom: HTMLElement, top: number, bottom: number) {
  let total = 0
  dom.querySelectorAll<HTMLElement>(".page-gap, .column-filler").forEach((gap) => {
    const rect = gap.getBoundingClientRect()
    if (rect.top >= top - 1 && rect.top < bottom - 1) {
      total += gap.offsetHeight + clearance(gap, rect.top) / zoomOf(dom)
    }
  })
  return total
}

/**
 * How far a page's gap inside a paragraph was moved down to clear a figure beside the text: the gap's room takes that
 * (`pushBreak`, `beside`), so the line above does not. Counted in that line, it no longer fitted its page, and the
 * paragraph went back and forth between two pages on every layout (a manual's page 60).
 */
function clearance(gap: HTMLElement, top: number) {
  const cleared = [...document.querySelectorAll(".object-wrap-room")].some(
    (room) => Math.abs(room.getBoundingClientRect().bottom - top) < 1,
  )
  if (!cleared) {
    return 0
  }
  const clear = gap.style.clear
  gap.style.clear = "none"
  const natural = gap.getBoundingClientRect().top
  gap.style.clear = clear
  return Math.max(0, top - natural)
}

/**
 * How much the page is scaled on screen. Read from the editor, which is tall: an element's own height is rounded to a
 * whole pixel (a 16.8 px paragraph is 17), so read from a paragraph the zoom was 1% off and its lines taller.
 */
function zoomOf(dom: HTMLElement) {
  const scaled = dom.closest<HTMLElement>(".page-editor, .chrome-editor") ?? dom
  if (scaled.offsetHeight <= 0) {
    return 1
  }
  const zoom = scaled.getBoundingClientRect().height / scaled.offsetHeight
  return zoom > 0.2 && zoom < 5 ? zoom : 1
}

/** An element's height, not rounded to a whole pixel (`offsetHeight` is: a page of blocks drifted by the rounding). */
function exactHeight(dom: HTMLElement) {
  return dom.getBoundingClientRect().height / zoomOf(dom)
}

function lineStep(dom: HTMLElement) {
  const parsed = parseFloat(getComputedStyle(dom).lineHeight)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}
