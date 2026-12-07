import { blockFormatAttributes } from "@/editor/block-format"
import { restoreSelection } from "@/editor/selection-memory"
import { insertAlignedTab, tabStopsAttribute } from "@/editor/tab-stops"
import { appListLevels, cssString, parseWordLevels, WordNumbering } from "@/editor/word-markers"
import { parseListIndent } from "@/editor/lists"
import { Extension, type Editor } from "@tiptap/core"
import Heading from "@tiptap/extension-heading"
import { ListItem } from "@tiptap/extension-list"
import Paragraph from "@tiptap/extension-paragraph"
import type { Node as ProseNode, NodeRange, ResolvedPos } from "@tiptap/pm/model"
import { Plugin, PluginKey } from "@tiptap/pm/state"
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view"
import { holdObserver } from "@/editor/page-grid"
import { wordAscent } from "@/document/docx/word-styles"

export const INDENT_MAX = 8
export const INDENT_STEP_PX = 24
/** The app's own lists step 0.5" a level, as Word's lists do (and as they are saved, `appListDefinition`). */
const LIST_INDENT_STEP = "36pt"

const BULLET_MARKERS = ["disc", "circle", "square"]
const ORDERED_MARKERS = ["decimal", "lower-alpha", "lower-roman"]

const listMarkerKey = new PluginKey<DecorationSet>("listMarkers")

export function clampIndent(value: unknown) {
  const indent = Number(value)
  if (!Number.isInteger(indent) || indent <= 0) {
    return 0
  }
  return Math.min(INDENT_MAX, indent)
}

function indentAttribute() {
  return {
    default: 0,
    parseHTML: (element: HTMLElement) => clampIndent(element.getAttribute("data-indent")),
    renderHTML: (attributes: { indent?: number }) => {
      const indent = clampIndent(attributes.indent)
      if (indent <= 0) {
        return {}
      }
      return {
        "data-indent": String(indent),
        style: `margin-left: ${indent * INDENT_STEP_PX}px`,
      }
    },
  }
}

function listIndentAttribute() {
  return {
    default: 0,
    parseHTML: (element: HTMLElement) => clampIndent(element.getAttribute("data-indent")),
    renderHTML: (attributes: { indent?: number; wordShift?: number | null }) => {
      const indent = clampIndent(attributes.indent)
      const shift = wordPoints(attributes.wordShift)
      if (indent <= 0 && !shift) {
        return {}
      }
      // A list from Word steps by its own levels' indent; an item with its own left indent moves by the difference.
      const margin = [
        indent > 0 ? `${indent} * var(--list-indent-step, ${LIST_INDENT_STEP})` : "",
        shift ? `${shift}pt` : "",
      ]
        .filter(Boolean)
        .join(" + ")
      return {
        ...(indent > 0 ? { "data-indent": String(indent) } : {}),
        style: `margin-left: calc(${margin})`,
      }
    },
  }
}

export const IndentedParagraph = Paragraph.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      indent: indentAttribute(),
      tabStops: tabStopsAttribute(),
      ...blockFormatAttributes(),
    }
  },
})

export const IndentedHeading = Heading.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      indent: indentAttribute(),
      tabStops: tabStopsAttribute(),
      ...blockFormatAttributes(),
    }
  },
})

/** A finite number of points from an attribute, or null. */
function wordPoints(value: unknown) {
  const number = typeof value === "number" ? value : typeof value === "string" && value ? Number(value) : NaN
  return Number.isFinite(number) && Math.abs(number) < 2000 ? number : null
}

export const IndentedListItem = ListItem.extend({
  addAttributes() {
    return {
      ...(this.parent?.() ?? {}),
      indent: listIndentAttribute(),
      /** An item from Word whose own left indent differs from its level's, in pt (drawn by `indent`). */
      wordShift: {
        default: null,
        parseHTML: (element: HTMLElement) => wordPoints(element.getAttribute("data-word-shift")),
        renderHTML: (attributes: { wordShift?: number | null }) => {
          const shift = wordPoints(attributes.wordShift)
          return shift ? { "data-word-shift": String(shift) } : {}
        },
      },
      /**
       * Word draws an item's number in its paragraph mark's colour, font and size ("#808080|Helvetica|14", any part
       * empty) where its level sets none of its own (`--word-mark-*`, index.css).
       */
      wordMark: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-word-mark") || null,
        renderHTML: (attributes: { wordMark?: string | null }) => {
          const [color = "", font = "", size = ""] = String(attributes.wordMark || "").split("|")
          const style = [
            /^#[0-9a-f]{6}$/i.test(color) ? `--word-mark-color: ${color}` : "",
            font ? `--word-mark-font: ${cssString(font)}` : "",
            wordPoints(size) ? `--word-mark-size: ${wordPoints(size)}pt` : "",
          ]
            .filter(Boolean)
            .join("; ")
          return attributes.wordMark
            ? { "data-word-mark": String(attributes.wordMark), ...(style ? { style } : {}) }
            : {}
        },
      },
      /** An item from Word with its own hanging (or first-line, negative) indent for its marker, in pt. */
      wordOwnHang: {
        default: null,
        parseHTML: (element: HTMLElement) => wordPoints(element.getAttribute("data-word-own-hang")),
        renderHTML: (attributes: { wordOwnHang?: number | null }) => {
          const hang = wordPoints(attributes.wordOwnHang)
          return hang !== null ? { "data-word-own-hang": String(hang) } : {}
        },
      },
    }
  },

  addKeyboardShortcuts() {
    const shortcuts = this.parent?.() ?? {}
    delete shortcuts.Tab
    delete shortcuts["Shift-Tab"]
    return shortcuts
  },
})

export const IndentKeymap = Extension.create({
  name: "indentKeymap",
  priority: 1000,

  addKeyboardShortcuts() {
    return {
      Tab: () => indentFromKeyboard(this.editor, 1),
      "Shift-Tab": () => indentFromKeyboard(this.editor, -1),
    }
  },

  addProseMirrorPlugins() {
    return [listMarkerPlugin()]
  },
})

function indentFromKeyboard(editor: Editor, direction: 1 | -1) {
  if (editor.isActive("table")) {
    return false
  }
  if (direction > 0 && insertAlignedTab(editor)) {
    return true
  }
  if (!editor.isActive("listItem") && !editor.isActive("paragraph") && !editor.isActive("heading")) {
    return false
  }
  changeIndent(editor, direction)
  return true
}

export function setListLevel(editor: Editor, level: number) {
  restoreSelection(editor)
  const target = Math.max(0, Math.min(INDENT_MAX, Math.floor(level)))
  for (let guard = 0; guard < 16; guard += 1) {
    const current = itemLevel(editor)
    if (current == null || current === target) {
      break
    }
    changeIndent(editor, current < target ? 1 : -1)
  }
  editor.commands.focus()
}

function itemLevel(editor: Editor) {
  const { $from } = editor.state.selection
  let depth = 0
  let indent = 0
  let found = false
  for (let level = $from.depth; level > 0; level -= 1) {
    const node = $from.node(level)
    if (node.type.name !== "listItem") {
      continue
    }
    if (!found) {
      indent = clampIndent(node.attrs.indent)
      found = true
    }
    depth += 1
  }
  if (!found) {
    return null
  }
  return depth - 1 + indent
}

export function changeIndent(editor: Editor, direction: 1 | -1) {
  restoreSelection(editor)
  const range = listRange(editor)
  if (range) {
    applyListIndent(editor, range, direction)
  } else if (!editor.isActive("listItem")) {
    applyBlockIndent(editor, direction)
  }
  editor.commands.focus()
}

function listRange(editor: Editor) {
  const { $from, $to } = editor.state.selection
  if (!insideListItem($from) || !insideListItem($to)) {
    return null
  }
  return $from.blockRange($to, (node) => {
    return node.childCount > 0 && node.firstChild?.type.name === "listItem"
  })
}

function insideListItem($pos: ResolvedPos) {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    if ($pos.node(depth).type.name === "listItem") {
      return true
    }
  }
  return false
}

function structuralDepth($pos: ResolvedPos) {
  let items = 0
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    if ($pos.node(depth).type.name === "listItem") {
      items += 1
    }
  }
  return Math.max(0, items - 1)
}

function applyListIndent(editor: Editor, range: NodeRange, direction: 1 | -1) {
  if (direction > 0) {
    if (range.startIndex > 0) {
      if (structuralDepth(range.$from) >= INDENT_MAX) {
        return
      }
      editor.chain().sinkListItem("listItem").run()
      return
    }
    // A leading item has no previous sibling to nest under. Step its own
    // list level so the marker and offset still change.
    shiftListIndent(editor, range, 1)
    return
  }

  if (rangeHasExtraIndent(range)) {
    shiftListIndent(editor, range, -1)
    return
  }
  editor.chain().liftListItem("listItem").run()
}

function rangeHasExtraIndent(range: NodeRange) {
  for (let index = range.startIndex; index < range.endIndex; index += 1) {
    const child = range.parent.child(index)
    if (child.type.name === "listItem" && clampIndent(child.attrs.indent) > 0) {
      return true
    }
  }
  return false
}

function shiftListIndent(editor: Editor, range: NodeRange, direction: 1 | -1) {
  const depth = structuralDepth(range.$from)
  const parentPos = range.$from.before(range.depth)
  let childPos = parentPos + 1
  const updates: { pos: number; indent: number }[] = []

  range.parent.forEach((child) => {
    const selected = childPos >= range.start && childPos < range.end
    if (selected && child.type.name === "listItem") {
      const current = clampIndent(child.attrs.indent)
      const next = current + direction
      if (next >= 0 && depth + next <= INDENT_MAX && next !== current) {
        updates.push({ pos: childPos, indent: next })
      }
    }
    childPos += child.nodeSize
  })

  if (updates.length === 0) {
    return
  }

  let transaction = editor.state.tr
  for (const update of updates) {
    const node = transaction.doc.nodeAt(update.pos)
    if (!node) {
      continue
    }
    transaction = transaction.setNodeMarkup(update.pos, undefined, {
      ...node.attrs,
      indent: update.indent,
    })
  }
  editor.view.dispatch(transaction.scrollIntoView())
}

function applyBlockIndent(editor: Editor, direction: 1 | -1) {
  const { state } = editor
  const { from, to } = state.selection
  const updates: { pos: number; indent: number }[] = []
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.type.name !== "paragraph" && node.type.name !== "heading") {
      return
    }
    if (insideListItem(state.doc.resolve(pos))) {
      return false
    }
    const current = clampIndent(node.attrs.indent)
    const next = Math.min(INDENT_MAX, Math.max(0, current + direction))
    if (next !== current) {
      updates.push({ pos, indent: next })
    }
  })
  if (updates.length === 0) {
    return
  }

  let transaction = state.tr
  for (const update of updates) {
    const node = transaction.doc.nodeAt(update.pos)
    if (!node) {
      continue
    }
    transaction = transaction.setNodeMarkup(update.pos, undefined, {
      ...node.attrs,
      indent: update.indent,
    })
  }
  editor.view.dispatch(transaction.scrollIntoView())
}

function markerFor(kind: "bullet" | "ordered", level: number) {
  const sequence = kind === "bullet" ? BULLET_MARKERS : ORDERED_MARKERS
  const index = ((level % sequence.length) + sequence.length) % sequence.length
  return sequence[index]
}

function listMarkerPlugin() {
  return new Plugin<DecorationSet>({
    key: listMarkerKey,
    state: {
      init(_, state) {
        return listMarkers(state.doc)
      },
      apply(tr, value) {
        if (!tr.docChanged) {
          return value.map(tr.mapping, tr.doc)
        }
        return listMarkers(tr.doc)
      },
    },
    props: {
      decorations(state) {
        return listMarkerKey.getState(state) ?? DecorationSet.empty
      },
    },
    view(view) {
      let frame = 0
      const schedule = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => fitWordMarkers(view))
      }
      schedule()
      return {
        update: schedule,
        destroy: () => cancelAnimationFrame(frame),
      }
    },
  })
}

const PT = 96 / 72
let measureContext: CanvasRenderingContext2D | null | undefined

/**
 * Word's tab after a list marker. The text starts at the item's indent when the marker ends before it; a marker that
 * runs past it (or one with no hanging indent) sends the text on to the next tab stop of the paragraph's own, or the
 * document's default ones, all measured from the margin. A centred or right-aligned marker sits on, or ends at, the
 * first line's start; one followed by a space or nothing has the text straight after it. The marker's box takes the
 * width to that point (`--word-box`), and the marker is moved within it for its alignment (`--word-shift`).
 */
export function fitWordMarkers(view: EditorView) {
  if (view.isDestroyed) {
    return
  }
  const items = view.dom.querySelectorAll<HTMLElement>("li[data-word-marker]")
  // Nothing is laid out (a headless editor): there is nothing to measure.
  if (items.length === 0 || view.dom.offsetWidth === 0) {
    return
  }
  measureContext ??= document.createElement("canvas").getContext("2d")
  const context = measureContext
  if (!context) {
    return
  }
  const origin = view.dom.getBoundingClientRect()
  const scale = origin.width / view.dom.offsetWidth
  if (!Number.isFinite(scale) || scale <= 0) {
    return
  }
  const changes: { item: HTMLElement; box: string; shift: string }[] = []
  items.forEach((item) => {
    const first = item.firstElementChild
    if (!(first instanceof HTMLElement)) {
      return
    }
    const marker = getComputedStyle(first, "::before")
    context.font = `${marker.fontStyle} ${marker.fontWeight} ${marker.fontSize} ${marker.fontFamily}`
    // A picture bullet is as wide as the picture drawn a font size high.
    const width =
      item.dataset.wordPicture !== undefined
        ? (Number(item.dataset.wordPicture) || 1) * (parseFloat(marker.fontSize) || 16)
        : context.measureText(item.dataset.wordText ?? "").width
    const hang = (Number(item.dataset.wordHang) || 0) * PT
    const tab = (Number(item.dataset.wordTab) || 36) * PT
    // Where the item's text starts, from the margin, or in a table cell from the cell's text edge (Word measures a
    // cell's tab stops from there).
    const cell = item.closest<HTMLElement>("td, th")
    const from = cell
      ? cell.getBoundingClientRect().left +
        (cell.clientLeft + (parseFloat(getComputedStyle(cell).paddingLeft) || 0)) * scale
      : origin.left
    const left = (first.getBoundingClientRect().left - from) / scale
    const start = left - hang
    const justify = item.dataset.wordJustify
    const shift = justify === "right" ? -width : justify === "center" ? -width / 2 : 0
    const end = start + shift + width
    let box: number
    if (item.dataset.wordSuffix === "nothing") {
      box = Math.max(0, end - start)
    } else if (item.dataset.wordSuffix === "space") {
      box = Math.max(0, end - start) + context.measureText(" ").width
    } else {
      let stop = left
      if (end > left - 0.5) {
        const own = (first.dataset.tabStops ?? "")
          .split(",")
          .map((entry) => parseFloat(entry))
          .filter((value) => Number.isFinite(value) && value > end + 0.5)
          .sort((a, b) => a - b)
        stop = own[0] ?? (Math.floor((end + 0.5) / tab) + 1) * tab
      }
      box = Math.max(0, stop - start)
    }
    const boxValue = `${Math.round(box * 100) / 100}px`
    const shiftValue = shift ? `${Math.round(shift * 100) / 100}px` : ""
    if (
      item.style.getPropertyValue("--word-box") !== boxValue ||
      item.style.getPropertyValue("--word-shift") !== shiftValue
    ) {
      changes.push({ item, box: boxValue, shift: shiftValue })
    }
  })
  if (changes.length === 0) {
    return
  }
  holdObserver(view, () => {
    for (const change of changes) {
      change.item.style.setProperty("--word-box", change.box)
      if (change.shift) {
        change.item.style.setProperty("--word-shift", change.shift)
      } else {
        change.item.style.removeProperty("--word-shift")
      }
    }
  })
}

function listMarkers(doc: ProseNode) {
  const decorations: Decoration[] = []
  // Each list family's counters so far: a list that continues the one before counts on at every level, as Word's
  // numbering does (numbered headings, each a list of its own, showed 3.1.1 for Word's 2.1.3).
  const families = new Map<string, WordNumbering>()

  const visit = (
    node: ProseNode,
    pos: number,
    depth: number,
    kind: "bullet" | "ordered" | null,
    scheme: string | null,
    marker: string | null,
    word: WordNumbering | null = null,
  ) => {
    if (node.type.name === "bulletList" || node.type.name === "orderedList") {
      const nextKind = node.type.name === "bulletList" ? "bullet" : "ordered"
      const ownScheme = typeof node.attrs.scheme === "string" && node.attrs.scheme ? node.attrs.scheme : scheme
      const ownMarker = typeof node.attrs.marker === "string" && node.attrs.marker ? node.attrs.marker : null
      // A list from Word numbers its items by Word's levels, unless a marker has been picked for it since.
      const adjusted = parseListIndent(node.attrs.listIndent)
      let levels = ownMarker ? [] : parseWordLevels(node.attrs.wordLevels)
      if (adjusted) {
        // Adjust List Indents: the first level's marker sits where it was put, with the text at its own indent.
        if (levels.length === 0) {
          levels = appListLevels(nextKind, ownMarker)
        }
        levels = [
          {
            ...levels[0],
            hang: Math.max(0, adjusted.text - adjusted.number),
            suffix: adjusted.follow === "tab" ? undefined : adjusted.follow,
          },
          ...levels.slice(1),
        ]
      }
      const start = Number(node.attrs.start)
      const family = node.type.name === "orderedList" ? String(node.attrs.listFamily ?? "") : ""
      const continued = family && node.attrs.continueList ? families.get(family) : undefined
      const ownWord =
        levels.length > 0
          ? (continued ??
            new WordNumbering(
              levels,
              node.type.name === "orderedList" && start > 0 ? start : undefined,
              Number(node.attrs.wordTab) > 0 ? Number(node.attrs.wordTab) : undefined,
            ))
          : ownMarker
            ? null
            : word
      if (family && ownWord && levels.length > 0) {
        families.set(family, ownWord)
      }
      node.forEach((child, offset) => visit(child, pos + 1 + offset, depth, nextKind, ownScheme, ownMarker, ownWord))
      return
    }

    if (node.type.name === "listItem" && kind && word) {
      const drawn = word.next(depth + clampIndent(node.attrs.indent))
      if (drawn) {
        const { level } = drawn
        const ownHang = wordPoints(node.attrs.wordOwnHang)
        const hang = ownHang ?? level.hang
        decorations.push(
          Decoration.node(pos, pos + node.nodeSize, {
            "data-word-marker": "",
            // What `fitWordMarkers` needs to place the text after the marker as Word's tab does.
            "data-word-text": drawn.text,
            "data-word-hang": String(hang),
            "data-word-tab": String(word.tab),
            ...(level.justify ? { "data-word-justify": level.justify } : {}),
            ...(level.suffix ? { "data-word-suffix": level.suffix } : {}),
            // A picture bullet is drawn in a box as tall as its font and as wide as the picture is at that height.
            ...(level.picture ? { "data-word-picture": String(level.pictureRatio ?? 1) } : {}),
            style: [
              "list-style-type: none",
              level.picture ? `--word-marker: " "; --word-picture: url("${level.picture}")` : "",
              level.picture
                ? `--word-picture-width: ${level.pictureRatio ?? 1}em`
                : `--word-marker: ${cssString(drawn.text)}`,
              `--word-hang: ${hang}pt`,
              drawn.font ? `--word-marker-font: ${cssString(drawn.font)}` : "",
              level.size ? `--word-marker-size: ${level.size}pt` : "",
              // Word's line is as tall as the marker's font rises (Symbol's bullet above most text), index.css.
              !level.picture && wordAscent(level.font) !== undefined
                ? `--word-marker-ascent: ${wordAscent(level.font)}`
                : "",
              level.color ? `--word-marker-color: ${level.color}` : "",
              level.bold !== undefined ? `--word-marker-weight: ${level.bold ? 700 : 400}` : "",
              level.italic ? "--word-marker-style: italic" : "",
            ]
              .filter(Boolean)
              .join("; "),
          }),
        )
      }
      node.forEach((child, offset) => visit(child, pos + 1 + offset, depth + 1, kind, scheme, null, word))
      return
    }

    if (node.type.name === "listItem" && kind) {
      if (!(scheme === "legal" && kind === "ordered")) {
        const level = depth + clampIndent(node.attrs.indent)
        decorations.push(
          Decoration.node(pos, pos + node.nodeSize, {
            style: `list-style-type: ${marker ?? markerFor(kind, level)}`,
          }),
        )
      }
      node.forEach((child, offset) => visit(child, pos + 1 + offset, depth + 1, kind, scheme, null))
      return
    }

    node.forEach((child, offset) => visit(child, pos + 1 + offset, depth, kind, scheme, marker, word))
  }

  doc.forEach((child, offset) => visit(child, offset, 0, null, null, null))
  return DecorationSet.create(doc, decorations)
}
