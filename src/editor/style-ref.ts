import type { Node as ProseNode } from "@tiptap/pm/model"
import { parseInstruction } from "@/document/field-instructions"
import { useStyleStore } from "@/document/styles"
import { styleName } from "@/editor/style-inspect"

/**
 * STYLEREF: the text of a paragraph in a given style. In the body Word takes the nearest one above the field; in a
 * header or footer the one on the page it is drawn on (a manual's running heads name each page's chapter).
 */

export const NO_STYLE_TEXT = "Error! No text of specified style in document."

/** What a header's STYLEREF asks for: its style and \l (the page's last such paragraph, not its first). */
export type StyleRef = { style: string; last: boolean }

/** The STYLEREF a field's instruction is, or null for another field. */
export function styleRefOf(instr: string): StyleRef | null {
  const parsed = parseInstruction(instr)
  return parsed.kind === "STYLEREF" && parsed.argument
    ? { style: parsed.argument, last: parsed.switches.has("l") }
    : null
}

/** The key a header's field carries (`data-style-ref`) and a page's results are looked up by. */
export function styleRefKey(ref: StyleRef) {
  return `${ref.last ? "l:" : ""}${ref.style}`
}

function parseKey(key: string): StyleRef {
  return key.startsWith("l:") ? { style: key.slice(2), last: true } : { style: key, last: false }
}

/** A style name or id compared as Word does: "heading 1", "Heading 1" and the id "Heading1" are one style. */
function normal(name: string) {
  return name.toLowerCase().replace(/\s+/g, "")
}

/**
 * Whether a paragraph is in the style a STYLEREF names: by name or id, the editor's or Word's (a paragraph read from a
 * file keeps its w:styleId, `wordStyle`), and by number for a heading level ("STYLEREF 1").
 */
export function inStyle(node: ProseNode, style: string) {
  const id =
    node.type.name === "heading"
      ? `heading-${Number(node.attrs.level) || 1}`
      : String(node.attrs.namedStyle || "normal")
  const word = typeof node.attrs.wordStyle === "string" ? node.attrs.wordStyle : ""
  const wanted = normal(/^\s*\d\s*$/.test(style) ? `heading ${style.trim()}` : style)
  const names = word
    ? [word, useStyleStore.getState().styles.find((item) => item.wordId === word)?.name ?? ""]
    : [id, styleName(id)]
  return names.some((name) => name && normal(name) === wanted)
}

/** A paragraph's text as STYLEREF gives it: without index and table-of-contents entries, which Word hides. */
export function shownText(node: ProseNode) {
  let text = ""
  node.forEach((child) => {
    if (child.type.name === "wordField" && /^\s*(?:XE|TC|RD)\b/i.test(String(child.attrs.instr ?? ""))) {
      return
    }
    text += child.textContent
  })
  return text
}

/** The paragraphs in `style`, in document order: where each is and its text. */
function styled(doc: ProseNode, style: string) {
  const found: { pos: number; text: string }[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) {
      return true
    }
    if (inStyle(node, style)) {
      found.push({ pos, text: shownText(node) })
    }
    return false
  })
  return found
}

/**
 * Each page's text for the STYLEREF fields `keys` in its header or footer, as Word finds it: the page's first paragraph
 * in the style (its last with \l), else the last one above the page, else the first one below it. `breaks` are the
 * positions the pages after the first start at.
 */
export function pageStyleRefs(doc: ProseNode, breaks: number[], pageCount: number, keys: string[]) {
  const pages: Record<string, string>[] = Array.from({ length: pageCount }, () => ({}))
  for (const key of keys) {
    const ref = parseKey(key)
    const found = styled(doc, ref.style)
    let next = 0
    for (let page = 0; page < pageCount; page += 1) {
      const start = page === 0 ? 0 : (breaks[page - 1] ?? Infinity)
      const end = breaks[page] ?? Infinity
      while (next < found.length && found[next]!.pos < start) {
        next += 1
      }
      let last = next
      while (last < found.length && found[last]!.pos < end) {
        last += 1
      }
      const on = last > next ? found[ref.last ? last - 1 : next] : undefined
      pages[page]![key] = (on ?? found[next - 1] ?? found[next])?.text ?? NO_STYLE_TEXT
    }
  }
  return pages
}

/** The STYLEREF keys in header and footer markup (`data-style-ref`), each once. */
export function chromeStyleRefs(htmls: string[]) {
  const keys = new Set<string>()
  for (const html of htmls) {
    for (const match of html.matchAll(/data-style-ref="([^"]*)"/g)) {
      keys.add(unescape(match[1]!))
    }
  }
  return [...keys]
}

function unescape(value: string) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}

let cache: { doc: ProseNode; breaks: string; pages: number; keys: string; text: string } | null = null

/**
 * `pageStyleRefs` as JSON for the pages' headers, worked out again only when the text, the page breaks or the fields
 * change (it is asked on every transaction).
 */
export function pageStyleRefsCached(doc: ProseNode, breaks: number[], pageCount: number, keys: string) {
  const joined = breaks.join(",")
  if (cache && cache.doc === doc && cache.breaks === joined && cache.pages === pageCount && cache.keys === keys) {
    return cache.text
  }
  const text = JSON.stringify(pageStyleRefs(doc, breaks, pageCount, keys.split("\u0001")))
  cache = { doc, breaks: joined, pages: pageCount, keys, text }
  return text
}
