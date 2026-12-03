import { describe, expect, it } from "vitest"
import { isMetafile, METAFILE_PENDING, showPicture, stretched } from "@/lib/metafile"

/** A small EMF: a red rectangle filling a 100 × 50 box. */
function rectangleEmf() {
  const records: number[][] = []
  const record = (type: number, values: number[]) => records.push([type, 8 + values.length * 4, ...values])
  // Bounds and frame (0.01 mm), signature, version, bytes and records (filled in below), handles, no description,
  // no palette, the reference device (px) and its size in mm.
  record(1, [0, 0, 99, 49, 0, 0, 2645, 1322, 0x464d4520, 0x10000, 0, 0, 2, 0, 0, 0, 1920, 1080, 508, 286])
  record(39, [1, 0, 0x000000ff, 0]) // CREATEBRUSHINDIRECT: solid red
  record(37, [1]) // SELECTOBJECT
  record(43, [0, 0, 100, 50]) // RECTANGLE
  record(14, [0, 16, 20]) // EOF
  const words = records.flat()
  words[2 + 10] = words.length * 4
  words[2 + 11] = records.length
  return new Uint8Array(new Uint32Array(words).buffer)
}

function dataUrl(bytes: Uint8Array, type: string) {
  return `data:${type};base64,${btoa(String.fromCharCode(...bytes))}`
}

describe("metafile pictures", () => {
  it("are told apart from pictures the browser draws", () => {
    expect(isMetafile("data:image/x-emf;base64,AAAA")).toBe(true)
    expect(isMetafile("data:image/x-wmf;base64,AAAA")).toBe(true)
    expect(isMetafile("data:image/emf;base64,AAAA")).toBe(true)
    expect(isMetafile("data:image/png;base64,AAAA")).toBe(false)
  })

  it("stretch to their picture's box, as Word draws them", () => {
    expect(stretched('<svg viewBox="0 0 10 5"><path/></svg>')).toBe(
      '<svg viewBox="0 0 10 5" preserveAspectRatio="none"><path/></svg>',
    )
  })

  it("are shown as SVG once converted, the picture keeping its metafile", async () => {
    const src = dataUrl(rectangleEmf(), "image/x-emf")
    const image = document.createElement("img")
    document.body.append(image)
    showPicture(image, src)
    expect(image.getAttribute("src")).toBe(METAFILE_PENDING)
    for (let tries = 0; tries < 100 && !image.src.startsWith("data:image/svg+xml"); tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    expect(image.src.startsWith("data:image/svg+xml")).toBe(true)
    const svg = decodeURIComponent(image.src.slice(image.src.indexOf(",") + 1))
    expect(svg).toContain('preserveAspectRatio="none"')
    expect(svg.toLowerCase()).toMatch(/#ff0000|red|rgb\(255,\s*0,\s*0\)/)
    image.remove()
  })
})
