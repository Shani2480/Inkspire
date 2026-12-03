/**
 * Windows metafiles (EMF, WMF) drawn as SVG. Browsers do not draw them, and LibreOffice saves its drawn shapes as EMF
 * (a manual's 84 figures showed as empty pictures). A picture keeps its metafile, which is what a save writes back;
 * only what is shown is converted, once per picture data, by `emf-converter`, loaded the first time one is needed.
 */

const METAFILE = /^data:image\/(?:x-)?(?:emf|wmf|x-msmetafile)[;,]/i
/** Shown until the drawing is converted: nothing, rather than the browser's broken-picture mark. */
export const METAFILE_PENDING = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

const converted = new Map<string, string>()
const failed = new Set<string>()
const keys = new Map<string, string>()
const queue: string[] = []
let running = false

export function isMetafile(src: string) {
  return METAFILE.test(src)
}

/** A short key for a metafile's data, kept on its <img> to find it once the drawing is ready. */
function keyOf(src: string) {
  let key = keys.get(src)
  if (!key) {
    key = String(keys.size + 1)
    keys.set(src, key)
  }
  return key
}

/**
 * Sets a picture's shown source: an SVG drawing for a metafile (converted in the background the first time, the
 * picture then updated wherever it shows), the source itself otherwise.
 */
export function showPicture(image: HTMLImageElement, src: string) {
  if (!isMetafile(src)) {
    delete image.dataset.metafile
    if (image.getAttribute("src") !== src) {
      image.src = src
    }
    return
  }
  image.dataset.metafile = keyOf(src)
  const shown = converted.get(src) ?? (failed.has(src) ? src : METAFILE_PENDING)
  if (image.getAttribute("src") !== shown) {
    image.src = shown
  }
  if (!converted.has(src) && !failed.has(src) && !queue.includes(src)) {
    queue.push(src)
    void drain()
  }
}

async function drain() {
  if (running) {
    return
  }
  running = true
  try {
    while (queue.length > 0) {
      const src = queue[0]!
      const svg = await convert(src)
      queue.shift()
      if (svg) {
        converted.set(src, svg)
      } else {
        failed.add(src)
      }
      const key = keys.get(src)
      const shown = svg ?? src
      document.querySelectorAll<HTMLImageElement>(`img[data-metafile="${key}"]`).forEach((image) => {
        image.src = shown
      })
      // One drawing at a time, the page kept responsive between them (a manual has dozens).
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  } finally {
    running = false
  }
}

async function convert(src: string): Promise<string | null> {
  try {
    const { convertMetafileToSvg } = await import("emf-converter")
    const comma = src.indexOf(",")
    const bytes = Uint8Array.from(atob(src.slice(comma + 1)), (char) => char.charCodeAt(0))
    const svg = await convertMetafileToSvg(bytes, { includeSize: false })
    return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(stretched(svg))}` : null
  } catch (error) {
    console.warn("Could not draw a metafile picture", error)
    return null
  }
}

/** Word stretches a metafile to its picture's box (`a:stretch`), as an <img> does a bitmap, not keeping its ratio. */
export function stretched(svg: string) {
  return svg.replace(/<svg\b([^>]*)>/, (whole, attributes: string) =>
    /preserveAspectRatio=/.test(attributes) ? whole : `<svg${attributes} preserveAspectRatio="none">`,
  )
}
