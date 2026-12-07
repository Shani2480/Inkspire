import { Editor } from "@tiptap/core"
import { undo } from "@tiptap/pm/history"
import { TextSelection } from "@tiptap/pm/state"
import { StarterKit } from "@tiptap/starter-kit"
import { describe, expect, it } from "vitest"
import { TextBox } from "@/editor/objects"
import {
  asFlow,
  breakTextBoxLink,
  canLinkTo,
  chainAt,
  chainText,
  flowBreaks,
  flowChain,
  hasNextBox,
  linkTextBoxes,
  textBoxChains,
  TextBoxFlow,
  unlinkSlice,
} from "@/editor/text-box-link"

function make(...texts: string[]) {
  return new Editor({
    extensions: [StarterKit, TextBox, TextBoxFlow],
    content: texts.map((text) => `<div data-text-box>${text}</div>`).join("") + "<p>end</p>",
  })
}

function boxes(editor: Editor) {
  const found: number[] = []
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "textBox") {
      found.push(pos)
    }
  })
  return found
}

const texts = (editor: Editor) => boxes(editor).map((pos) => editor.state.doc.nodeAt(pos)!.textContent)

/** Links every box to the next, the way Create Link does one at a time. */
function chain(editor: Editor) {
  for (let index = 0; index < boxes(editor).length - 1; index += 1) {
    const at = boxes(editor)
    editor.view.dispatch(
      linkTextBoxes(editor.state, at[index]!, at[index + 1]!, { [at[index]!]: 60, [at[index + 1]!]: 60 })!,
    )
  }
}

describe("Linked text boxes (Create Link)", () => {
  it("links only to an empty box in no chain, and orders the chain", () => {
    const editor = make("one two three", "", "taken")
    const [first, second, third] = boxes(editor) as [number, number, number]
    expect(canLinkTo(editor.state.doc, first, second)).toBe(true)
    // Not to a box with text, nor to itself.
    expect(canLinkTo(editor.state.doc, first, third)).toBe(false)
    expect(canLinkTo(editor.state.doc, first, first)).toBe(false)
    editor.view.dispatch(linkTextBoxes(editor.state, first, second, { [first]: 50, [second]: 40 })!)
    const linked = editor.state.doc.nodeAt(first)!.attrs
    // A box as high as its text gets the height it had, as a linked box keeps its size.
    expect(linked).toMatchObject({ linkSeq: 0, height: 50 })
    expect(editor.state.doc.nodeAt(second)!.attrs).toMatchObject({ linkId: linked.linkId, linkSeq: 1, height: 40 })
    expect(hasNextBox(editor.state.doc, first)).toBe(true)
    expect(hasNextBox(editor.state.doc, second)).toBe(false)
    expect(chainAt(editor.state.doc, second)!.index).toBe(1)
    // A box that passes its text on cannot link again (its button is Break Link), and a box in a chain is taken.
    expect(canLinkTo(editor.state.doc, first, boxes(editor)[2]!)).toBe(false)
    expect(canLinkTo(editor.state.doc, third, second)).toBe(false)
  })

  it("finds where the text breaks between boxes, at the start of a word", () => {
    const editor = make("aaa bbb ccc ddd", "", "")
    const text = editor.state.doc.nodeAt(boxes(editor)[0]!)!.content
    // Ten characters fit in each box (the text is in a paragraph: its characters start at 1).
    const fits = (_: number, piece: typeof text) => piece.textBetween(0, piece.size).length <= 10
    expect(flowBreaks(text, 3, fits)).toEqual([9, 17])
    // A box that grows with its text takes all of it.
    expect(flowBreaks(text, 2, () => null)).toEqual([17])
    // A word longer than the box breaks inside it.
    const long = make("abcdefghijklmnop").state.doc.firstChild!.content
    expect(flowBreaks(long, 2, fits)).toEqual([11])
  })

  it("moves the text into the boxes, the cursor going with the text it was in", () => {
    const editor = make("aaa bbb ccc", "")
    chain(editor)
    const [first] = boxes(editor) as [number]
    // The cursor after "ccc".
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, first + 2 + 11)))
    const chained = [...textBoxChains(editor.state.doc).values()][0]!
    editor.view.dispatch(flowChain(editor.state, chained, [9])!)
    expect(texts(editor)).toEqual(["aaa bbb ", "ccc"])
    const second = boxes(editor)[1]!
    expect(editor.state.selection.head).toBe(second + 2 + 3)
    // The paragraph goes on in the next box: one paragraph again in the chain's text.
    expect(editor.state.doc.nodeAt(boxes(editor)[0]!)!.attrs.continues).toBe(1)
    expect(chainText([...textBoxChains(editor.state.doc).values()][0]!).childCount).toBe(1)
    // Already flowed: nothing to do.
    expect(flowChain(editor.state, [...textBoxChains(editor.state.doc).values()][0]!, [9])).toBeNull()
    // Text that fits again comes back.
    editor.view.dispatch(flowChain(editor.state, [...textBoxChains(editor.state.doc).values()][0]!, [13])!)
    expect(texts(editor)).toEqual(["aaa bbb ccc", ""])
    expect(editor.state.doc.nodeAt(boxes(editor)[0]!)!.attrs.continues).toBe(0)
  })

  it("undoes the flow with the typing that caused it", () => {
    const editor = make("aaa bbb", "")
    chain(editor)
    const [first] = boxes(editor) as [number]
    const typing = editor.state.tr.insertText(" ccc", first + 2 + 7)
    editor.view.dispatch(typing)
    const flow = flowChain(editor.state, [...textBoxChains(editor.state.doc).values()][0]!, [9])!
    editor.view.dispatch(flow.setMeta("appendedTransaction", typing))
    expect(texts(editor)).toEqual(["aaa bbb ", "ccc"])
    undo(editor.state, editor.view.dispatch)
    expect(texts(editor)).toEqual(["aaa bbb", ""])
  })

  it("breaks a link: the box keeps the text after it, and the boxes after it stay linked to each other", () => {
    const editor = make("one", "", "")
    chain(editor)
    const chained = [...textBoxChains(editor.state.doc).values()][0]!
    expect(chained).toHaveLength(3)
    editor.view.dispatch(
      editor.state.tr.insertText(" two ", chained[1]!.pos + 2).insertText("three", chained[2]!.pos + 2 + 5),
    )
    expect(texts(editor)).toEqual(["one", " two ", "three"])
    editor.view.dispatch(breakTextBoxLink(editor.state, boxes(editor)[0]!)!)
    expect(texts(editor)).toEqual(["one two three", "", ""])
    const [first, second, third] = boxes(editor).map((pos) => editor.state.doc.nodeAt(pos)!.attrs)
    expect(first!.linkId).toBe("")
    expect(second!.linkId).not.toBe("")
    expect(third).toMatchObject({ linkId: second!.linkId, linkSeq: 1 })
    expect(breakTextBoxLink(editor.state, boxes(editor)[2]!)).toBeNull()
  })

  it("gives a deleted box's text to the box before it, and unlinks a chain left with one box", () => {
    const editor = make("one", "", "")
    chain(editor)
    const at = boxes(editor)
    editor.view.dispatch(editor.state.tr.insertText(" two", at[1]! + 2).insertText(" three", at[2]! + 2 + 4))
    expect(texts(editor)).toEqual(["one", " two", " three"])
    // The middle box goes: its text joins the first box's, and the chain is the first and last.
    const middle = boxes(editor)[1]!
    editor.view.dispatch(editor.state.tr.delete(middle, middle + editor.state.doc.nodeAt(middle)!.nodeSize))
    expect(texts(editor)).toEqual(["one two", " three"])
    expect(hasNextBox(editor.state.doc, boxes(editor)[0]!)).toBe(true)
    // Undo brings the box back with its text, in one step.
    undo(editor.state, editor.view.dispatch)
    expect(texts(editor)).toEqual(["one", " two", " three"])
    // The first box goes: its text goes to the start of the next, and the one left alone is no chain.
    editor.view.dispatch(
      editor.state.tr.delete(
        boxes(editor)[2]!,
        boxes(editor)[2]! + editor.state.doc.nodeAt(boxes(editor)[2]!)!.nodeSize,
      ),
    )
    const first = boxes(editor)[0]!
    editor.view.dispatch(editor.state.tr.delete(first, first + editor.state.doc.nodeAt(first)!.nodeSize))
    expect(texts(editor)).toEqual(["one two three"])
    expect(editor.state.doc.nodeAt(boxes(editor)[0]!)!.attrs.linkId).toBe("")
  })

  it("leaves a copied box out of its chain", () => {
    const editor = make("one", "")
    chain(editor)
    const [first] = boxes(editor) as [number]
    const slice = unlinkSlice(editor.state.doc.slice(first, first + editor.state.doc.nodeAt(first)!.nodeSize))
    expect(slice.content.firstChild!.attrs).toMatchObject({ linkId: "", linkSeq: 0 })
    expect(slice.content.firstChild!.textContent).toBe("one")
  })

  it("undoes typing that a flow carried into the next box in one step", () => {
    const editor = make("aaa bbb", "")
    chain(editor)
    const [first] = boxes(editor) as [number]
    editor.view.dispatch(editor.state.tr.insertText(" ccc", first + 2 + 7))
    const flow = flowChain(editor.state, [...textBoxChains(editor.state.doc).values()][0]!, [9])!
    editor.view.dispatch(asFlow(flow, editor.state))
    // Typing goes on in the second box, which history alone would make a step of its own.
    const second = boxes(editor)[1]!
    editor.view.dispatch(editor.state.tr.insertText("d", second + 2 + 3))
    expect(texts(editor)).toEqual(["aaa bbb ", "cccd"])
    undo(editor.state, editor.view.dispatch)
    expect(texts(editor)).toEqual(["aaa bbb", ""])
  })
})
