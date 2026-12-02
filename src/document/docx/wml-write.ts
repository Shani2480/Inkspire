import type { NoteProps } from "@/document/note-numbering"
import { protectionXml } from "@/document/protection"
import { ORDER, writeChildren } from "@/document/docx/element-source"
import { MC_NS, REL_NS, WORD_NS } from "@/document/docx/mce"
import {
  docDefaultsFingerprint,
  styleFingerprint,
  COMPATIBILITY_URI,
  DEFAULT_SECTION,
  W14_NS,
  emptyNumbering,
  emptyParagraph,
  paragraphsIn,
  paragraphPropertiesInput,
  tablePropertiesInput,
  rowPropertiesInput,
  rowExceptionsInput,
  cellPropertiesInput,
  tableGrid,
  type AbstractNumbering,
  type Block,
  type Border,
  type BreakType,
  type CellMargins,
  type CommentExtensible,
  type CommentId,
  type CommentPart,
  type GlossaryPackage,
  type HeaderFooterRef,
  type Inline,
  type MediaPart,
  type Indent,
  type NotePart,
  type NumberingDefinitions,
  type NumberingLevel,
  type Paragraph,
  type PartLinks,
  type PeoplePart,
  type ParagraphProperties,
  type RootAttribute,
  type Run,
  type RunProperties,
  type SectionProps,
  type Shading,
  type ThemeColorRef,
  type Settings,
  type Spacing,
  type Style,
  type StyleCatalog,
  type Table,
  type TableCell,
  type TableLook,
  type TableRow,
  type WordDocument,
} from "@/document/docx/model"
import { allowsMacros, mainContentTypeFor, type OpcPackage, type OpcRelationship } from "@/document/docx/opc"
import { escapeXml, escapeXmlText, xmlBytes } from "@/document/docx/xml"

const CONTENT_TYPE_STYLES = "application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"
const CONTENT_TYPE_SETTINGS = "application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"
const CONTENT_TYPE_NUMBERING = "application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"
const CONTENT_TYPE_HEADER = "application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"
const CONTENT_TYPE_FOOTER = "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"
const CONTENT_TYPE_FOOTNOTES = "application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"
const CONTENT_TYPE_ENDNOTES = "application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml"
const CONTENT_TYPE_COMMENTS = "application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"
const CONTENT_TYPE_COMMENTS_EXTENDED =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml"
const CONTENT_TYPE_COMMENTS_IDS = "application/vnd.openxmlformats-officedocument.wordprocessingml.commentsIds+xml"
const CONTENT_TYPE_COMMENTS_EXTENSIBLE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtensible+xml"
const CONTENT_TYPE_PEOPLE = "application/vnd.openxmlformats-officedocument.wordprocessingml.people+xml"
const COMMENTS_EXTENDED_REL = "http://schemas.microsoft.com/office/2011/relationships/commentsExtended"
const COMMENTS_IDS_REL = "http://schemas.microsoft.com/office/2016/09/relationships/commentsIds"
const COMMENTS_EXTENSIBLE_REL = "http://schemas.microsoft.com/office/2018/08/relationships/commentsExtensible"
const PEOPLE_REL = "http://schemas.microsoft.com/office/2011/relationships/people"
const OFFICE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/"
const W15_NS = "http://schemas.microsoft.com/office/word/2012/wordml"
const W16CID_NS = "http://schemas.microsoft.com/office/word/2016/wordml/cid"

type ParaIds = { used: Set<string>; next: number }

export function writeDocument(doc: WordDocument, fileName = "document.docx"): OpcPackage {
  const stylesXml = writeStyles(doc.styles)
  const numberingXml = writeNumberingPart(doc.numbering ?? emptyNumbering())
  const stories = collectStories(doc)
  assignStoryNames(stories)
  const reserved = new Set([...stories.map((story) => story.relId), ...rememberedIds(doc)])
  let nextId = 1
  const takeId = () => {
    while (reserved.has(`rId${nextId}`)) {
      nextId += 1
    }
    const id = `rId${nextId}`
    reserved.add(id)
    nextId += 1
    return id
  }
  ensureHyperlinkIds(doc, takeId)
  const parts = [
    {
      name: "/word/document.xml",
      contentType: mainContentTypeFor(fileName),
      data: xmlBytes(writeDocumentElement(doc)),
    },
    {
      name: "/word/settings.xml",
      contentType: CONTENT_TYPE_SETTINGS,
      data: xmlBytes(writeSettings(doc.settings)),
    },
  ]
  const relationships: OpcRelationship[] = []
  if (stylesXml) {
    parts.push({
      name: "/word/styles.xml",
      contentType: CONTENT_TYPE_STYLES,
      data: xmlBytes(stylesXml),
    })
    relationships.push(relationship(takeId(), "styles", "styles.xml", "/word/styles.xml"))
  }
  relationships.push(relationship(takeId(), "settings", "settings.xml", "/word/settings.xml"))
  if (numberingXml) {
    parts.push({
      name: "/word/numbering.xml",
      contentType: CONTENT_TYPE_NUMBERING,
      data: xmlBytes(numberingXml),
    })
    relationships.push(relationship(takeId(), "numbering", "numbering.xml", "/word/numbering.xml"))
  }
  const seenPart = new Set<string>()
  const seenRel = new Set<string>()
  for (const story of stories) {
    const partName = story.partName ?? ""
    if (partName && !seenPart.has(partName)) {
      seenPart.add(partName)
      parts.push({
        name: partName,
        contentType: story.kind === "header" ? CONTENT_TYPE_HEADER : CONTENT_TYPE_FOOTER,
        data: xmlBytes(writeStory(story, doc.styles)),
      })
    }
    if (story.relId && !seenRel.has(story.relId)) {
      seenRel.add(story.relId)
      relationships.push(relationship(story.relId, story.kind, storyTarget(partName), partName))
    }
  }
  addNotePart(parts, relationships, doc.footnotes, "footnotes", CONTENT_TYPE_FOOTNOTES, doc.styles, takeId)
  addNotePart(parts, relationships, doc.endnotes, "endnotes", CONTENT_TYPE_ENDNOTES, doc.styles, takeId)
  addCommentParts(parts, relationships, doc.comments, doc.styles, takeId)
  addPeoplePart(parts, relationships, doc.people, takeId)
  const mediaGroups = addMedia(parts, relationships, doc.media)
  const glossaryGroups = addGlossary(parts, relationships, doc.glossary)
  const preservedGroups = addPreserved(parts, relationships, doc)
  if (!allowsMacros(fileName)) {
    dropMacros(parts, relationships, preservedGroups)
  }
  relationships.push(...hyperlinkRelationships(doc))
  const storyGroups = storyPackages(doc, stories, parts)
  return {
    fileName,
    mainPartName: "/word/document.xml",
    parts,
    defaults: [],
    overrides: [],
    relationships: [
      {
        source: "",
        items: packageRelationships(doc),
      },
      { source: "/word/document.xml", items: relationships },
      ...mediaGroups,
      ...glossaryGroups,
      ...preservedGroups,
      ...storyGroups,
      ...(doc.settings.relationships?.length
        ? [{ source: "/word/settings.xml", items: doc.settings.relationships }]
        : []),
    ],
    warnings: [],
    zipEntries: [],
  }
}

/**
 * A .docx or .dotx may not hold macros: Word refuses a macro-free file with a VBA project in it. The project (and
 * the data parts behind it) is kept while the file stays .docm/.dotm, and left out when it is saved as one without.
 */
function dropMacros(
  parts: PackPart[],
  relationships: OpcRelationship[],
  groups: { source: string; items: OpcRelationship[] }[],
) {
  const macro = (part: PackPart) => /vbaProject|vbaData|wordVbaData/i.test(`${part.contentType ?? ""} ${part.name}`)
  const dropped = new Set(parts.filter(macro).map((part) => part.name.toLowerCase()))
  if (dropped.size === 0) {
    return
  }
  const keep = (item: OpcRelationship) => !(item.partName && dropped.has(item.partName.toLowerCase()))
  parts.splice(0, parts.length, ...parts.filter((part) => !dropped.has(part.name.toLowerCase())))
  relationships.splice(0, relationships.length, ...relationships.filter(keep))
  const kept = groups
    .filter((group) => !dropped.has(group.source.toLowerCase()))
    .map((group) => ({ ...group, items: group.items.filter(keep) }))
  groups.splice(0, groups.length, ...kept)
}

function relationship(id: string, name: string, target: string, partName: string): OpcRelationship {
  return { id, type: `${OFFICE_REL}${name}`, target, targetMode: "Internal", partName }
}

function writeDocumentElement(doc: WordDocument) {
  return `<w:document ${declaredNamespaces(doc.rootAttributes, doc.blocks).join(" ")}>${writeBody(doc)}</w:document>`
}

function declaredNamespaces(attributes: RootAttribute[] | undefined, blocks: Block[]) {
  if (attributes && attributes.length > 0) {
    return attributes.map((item) => `${item.prefix ? `${item.prefix}:` : ""}${item.local}="${escapeXml(item.value)}"`)
  }
  const w14 = paragraphsIn(blocks).some((paragraph) => paragraph.paraId || paragraph.textId)
  const namespaces = [`xmlns:w="${WORD_NS}"`, `xmlns:r="${REL_NS}"`]
  if (w14) {
    namespaces.push(`xmlns:mc="${MC_NS}"`, `xmlns:w14="${W14_NS}"`, `mc:Ignorable="w14"`)
  }
  return namespaces
}

function collectStories(doc: WordDocument) {
  const stories: HeaderFooterRef[] = []
  const sections = [doc.section, ...paragraphsIn(doc.blocks).map((paragraph) => paragraph.sectionBreak)]
  for (const section of sections) {
    for (const ref of section?.references ?? []) {
      stories.push(ref)
    }
  }
  return stories
}

function assignStoryNames(stories: HeaderFooterRef[]) {
  const used = new Set(stories.map((story) => story.partName).filter((name): name is string => !!name))
  const next = { header: 1, footer: 1 }
  for (const story of stories) {
    if (story.partName) {
      continue
    }
    story.partName = nextStoryName(story.kind, next, used)
  }
}

function nextStoryName(kind: "header" | "footer", next: { header: number; footer: number }, used: Set<string>) {
  let name = `/word/${kind}${next[kind]}.xml`
  next[kind] += 1
  while (used.has(name)) {
    name = `/word/${kind}${next[kind]}.xml`
    next[kind] += 1
  }
  used.add(name)
  return name
}

function storyTarget(partName: string) {
  const name = partName.replace(/^\/+/, "")
  return name.startsWith("word/") ? name.slice("word/".length) : name
}

function writeStory(ref: HeaderFooterRef, styles: StyleCatalog) {
  const tag = ref.kind === "header" ? "hdr" : "ftr"
  const ids = paraIdState()
  const blocks = writeBlocks(ref.blocks, styles, null, ids)
  return `<w:${tag} ${declaredNamespaces(ref.rootAttributes, ref.blocks).join(" ")}>${blocks || "<w:p/>"}</w:${tag}>`
}

type PackPart = { name: string; contentType: string; data: Uint8Array }

/**
 * Every relationship id the document's main part uses: its headers and footers, notes, comments, pictures, links and
 * the parts kept whole. A part the save adds takes an id outside them.
 */
export function usedRelIds(doc: WordDocument) {
  return new Set([...collectStories(doc).map((story) => story.relId), ...rememberedIds(doc)])
}

function rememberedIds(doc: WordDocument) {
  return [
    doc.footnotes?.relId,
    doc.endnotes?.relId,
    doc.comments?.relId,
    doc.comments?.extendedRelId,
    doc.comments?.idsRelId,
    doc.comments?.extensibleRelId,
    doc.people?.relId,
    ...(doc.media ?? []).map((item) => item.relId),
    doc.glossary?.relId,
    ...preservedDocumentIds(doc),
    ...hyperlinkIds(doc),
  ].filter((id): id is string => !!id)
}

function addMedia(parts: PackPart[], relationships: OpcRelationship[], media: MediaPart[] | undefined) {
  const groups: { source: string; items: OpcRelationship[] }[] = []
  for (const item of media ?? []) {
    // One file can be the target of two relationships (LibreOffice points two ids at a picture it uses twice).
    if (!parts.some((part) => part.name.toLowerCase() === item.name.toLowerCase())) {
      parts.push({ name: item.name, contentType: item.contentType, data: item.data })
    }
    relationships.push({
      id: item.relId,
      type: item.type,
      target: item.target,
      targetMode: "Internal",
      partName: item.name,
    })
    if (item.related?.length) {
      // A chart's workbook, related from the chart part itself.
      const items: OpcRelationship[] = []
      addMedia(parts, items, item.related)
      groups.push({ source: item.name, items })
    }
  }
  return groups
}

function addGlossary(parts: PackPart[], relationships: OpcRelationship[], glossary: GlossaryPackage | undefined) {
  if (!glossary) {
    return []
  }
  parts.push(...glossary.parts)
  relationships.push({
    id: glossary.relId,
    type: glossary.type,
    target: glossary.target,
    targetMode: "Internal",
    partName: glossary.partName,
  })
  return glossary.relationships
}

function preservedDocumentIds(doc: WordDocument) {
  return (doc.preserved?.relationships ?? [])
    .filter((group) => group.source === "/word/document.xml")
    .flatMap((group) => group.items.map((item) => item.id))
}

function packageRelationships(doc: WordDocument): OpcRelationship[] {
  const items = [relationship("rId1", "officeDocument", "word/document.xml", "/word/document.xml")]
  for (const group of doc.preserved?.relationships ?? []) {
    if (group.source !== "") {
      continue
    }
    for (const item of group.items) {
      if (item.type === items[0]?.type) {
        continue
      }
      // Nothing refers to package relationships by id, so a clash with rId1 just takes the next free id.
      let id = item.id
      for (let number = 1; items.some((existing) => existing.id === id); number += 1) {
        id = `rId${number}`
      }
      items.push({ ...item, id })
    }
  }
  return items
}

function addPreserved(parts: PackPart[], relationships: OpcRelationship[], doc: WordDocument) {
  const preserved = doc.preserved
  if (!preserved) {
    return []
  }
  parts.push(...preserved.parts.filter((part) => !parts.some((existing) => existing.name === part.name)))
  const extra: { source: string; items: OpcRelationship[] }[] = []
  for (const group of preserved.relationships) {
    if (group.source === "") {
      continue
    }
    if (group.source === "/word/document.xml") {
      for (const item of group.items) {
        if (!relationships.some((existing) => existing.id === item.id)) {
          relationships.push(item)
        }
      }
      continue
    }
    extra.push(group)
  }
  return extra
}

function hyperlinkIds(doc: WordDocument) {
  const ids: string[] = []
  visitInlines(doc, (inline) => {
    if (inline.kind === "hyperlink" && inline.relId) {
      ids.push(inline.relId)
    }
  })
  return ids
}

function ensureHyperlinkIds(doc: WordDocument, takeId: () => string) {
  visitInlines(doc, (inline) => {
    if (inline.kind === "hyperlink" && inline.target && !inline.relId) {
      inline.relId = takeId()
    }
  })
}

/** Inlines of the main document body. Headers, footers, notes, and comments have their own relationships. */
function visitInlines(doc: WordDocument, visit: (inline: Inline) => void) {
  for (const paragraph of paragraphsIn(doc.blocks)) {
    walkInlines(paragraph.inlines, visit)
  }
}

/**
 * Relationships of a header, footer, notes, or comments part: the ones it was read with (pictures, objects)
 * plus one per hyperlink in it. A hyperlink whose id is missing or taken gets a fresh one.
 */
function storyRelationships(blocks: Block[], links: PartLinks | undefined): OpcRelationship[] {
  const items: OpcRelationship[] = (links?.relationships ?? []).map((item) => ({ ...item }))
  const taken = new Set(items.map((item) => item.id))
  let next = 1
  const fresh = () => {
    while (taken.has(`rId${next}`)) {
      next += 1
    }
    taken.add(`rId${next}`)
    return `rId${next}`
  }
  const written = new Map<string, string>()
  for (const paragraph of paragraphsIn(blocks)) {
    walkInlines(paragraph.inlines, (inline) => {
      if (inline.kind !== "hyperlink" || !inline.target) {
        return
      }
      if (inline.relId && written.get(inline.relId) === inline.target) {
        return
      }
      if (!inline.relId || taken.has(inline.relId)) {
        inline.relId = fresh()
      }
      taken.add(inline.relId)
      written.set(inline.relId, inline.target)
      items.push({
        id: inline.relId,
        type: `${OFFICE_REL}hyperlink`,
        target: inline.target,
        targetMode: "External",
        partName: null,
      })
    })
  }
  return items
}

/** Relationship groups for every story part, and the pictures they point at that are not written yet. */
function storyPackages(doc: WordDocument, stories: HeaderFooterRef[], parts: PackPart[]) {
  const sources: { source: string; blocks: Block[]; links?: PartLinks }[] = []
  const seen = new Set<string>()
  for (const story of stories) {
    if (story.partName && !seen.has(story.partName)) {
      seen.add(story.partName)
      sources.push({ source: story.partName, blocks: story.blocks, links: story.links })
    }
  }
  for (const [part, name] of [
    [doc.footnotes, "/word/footnotes.xml"],
    [doc.endnotes, "/word/endnotes.xml"],
  ] as const) {
    if (part && part.items.length > 0) {
      sources.push({ source: name, blocks: part.items.flatMap((note) => note.blocks), links: part.links })
    }
  }
  // The pictures of numbering.xml's picture bullets.
  if (doc.numbering?.links && doc.numbering.pictureBullets?.length) {
    sources.push({ source: "/word/numbering.xml", blocks: [], links: doc.numbering.links })
  }
  if (doc.comments && doc.comments.items.length > 0) {
    sources.push({
      source: "/word/comments.xml",
      blocks: doc.comments.items.flatMap((comment) => comment.blocks),
      links: doc.comments.links,
    })
  }
  const names = new Set(parts.map((part) => part.name.toLowerCase()))
  const groups: { source: string; items: OpcRelationship[] }[] = []
  for (const { source, blocks, links } of sources) {
    for (const part of links?.parts ?? []) {
      if (!names.has(part.name.toLowerCase())) {
        names.add(part.name.toLowerCase())
        parts.push({ name: part.name, contentType: part.contentType, data: part.data })
      }
    }
    const items = storyRelationships(blocks, links)
    if (items.length > 0) {
      groups.push({ source, items })
    }
  }
  return groups
}

function walkInlines(inlines: Inline[], visit: (inline: Inline) => void) {
  for (const inline of inlines) {
    visit(inline)
    if ("inlines" in inline) {
      walkInlines(inline.inlines, visit)
    }
  }
}

function hyperlinkRelationships(doc: WordDocument): OpcRelationship[] {
  const seen = new Set<string>()
  const items: OpcRelationship[] = []
  visitInlines(doc, (inline) => {
    if (inline.kind !== "hyperlink" || !inline.relId || !inline.target || seen.has(inline.relId)) {
      return
    }
    seen.add(inline.relId)
    items.push({
      id: inline.relId,
      type: `${OFFICE_REL}hyperlink`,
      target: inline.target,
      targetMode: "External",
      partName: null,
    })
  })
  return items
}

function addNotePart(
  parts: PackPart[],
  relationships: OpcRelationship[],
  part: NotePart | undefined,
  name: "footnotes" | "endnotes",
  contentType: string,
  styles: StyleCatalog,
  takeId: () => string,
) {
  if (!part || part.items.length === 0) {
    return
  }
  const partName = `/word/${name}.xml`
  parts.push({ name: partName, contentType, data: xmlBytes(writeNotes(part, name, styles)) })
  relationships.push(relationship(part.relId || takeId(), name, `${name}.xml`, partName))
}

function writeNotes(part: NotePart, name: "footnotes" | "endnotes", styles: StyleCatalog) {
  const item = name === "footnotes" ? "footnote" : "endnote"
  const ids = paraIdState()
  const notes = part.items
    .map((note) => {
      const type = note.type ? ` w:type="${note.type}"` : ""
      const blocks = writeBlocks(note.blocks, styles, null, ids) || "<w:p/>"
      return `<w:${item}${type} w:id="${note.id}">${blocks}</w:${item}>`
    })
    .join("")
  const blocks = part.items.flatMap((note) => note.blocks)
  return `<w:${name} ${declaredNamespaces(part.rootAttributes, blocks).join(" ")}>${notes}</w:${name}>`
}

function addCommentParts(
  parts: PackPart[],
  relationships: OpcRelationship[],
  part: CommentPart | undefined,
  styles: StyleCatalog,
  takeId: () => string,
) {
  if (!part || part.items.length === 0) {
    return
  }
  addXml(
    parts,
    relationships,
    "/word/comments.xml",
    CONTENT_TYPE_COMMENTS,
    part.relId || takeId(),
    `${OFFICE_REL}comments`,
    "comments.xml",
    writeComments(part, styles),
  )
  if (part.extended && part.extended.length > 0) {
    addXml(
      parts,
      relationships,
      "/word/commentsExtended.xml",
      CONTENT_TYPE_COMMENTS_EXTENDED,
      part.extendedRelId || takeId(),
      COMMENTS_EXTENDED_REL,
      "commentsExtended.xml",
      writeCommentExtended(part),
    )
  }
  if (part.ids && part.ids.length > 0) {
    addXml(
      parts,
      relationships,
      "/word/commentsIds.xml",
      CONTENT_TYPE_COMMENTS_IDS,
      part.idsRelId || takeId(),
      COMMENTS_IDS_REL,
      "commentsIds.xml",
      writeCommentIds(part),
    )
  }
  if (part.extensible && part.extensible.length > 0) {
    addXml(
      parts,
      relationships,
      "/word/commentsExtensible.xml",
      CONTENT_TYPE_COMMENTS_EXTENSIBLE,
      part.extensibleRelId || takeId(),
      COMMENTS_EXTENSIBLE_REL,
      "commentsExtensible.xml",
      writeCommentExtensible(part),
    )
  }
}

function addXml(
  parts: PackPart[],
  relationships: OpcRelationship[],
  partName: string,
  contentType: string,
  relId: string,
  relType: string,
  target: string,
  xml: string,
) {
  parts.push({ name: partName, contentType, data: xmlBytes(xml) })
  relationships.push({ id: relId, type: relType, target, targetMode: "Internal", partName })
}

function writeComments(part: CommentPart, styles: StyleCatalog) {
  const ids = paraIdState()
  const comments = part.items
    .map((comment) => {
      const author = comment.author ? ` w:author="${escapeXml(comment.author)}"` : ""
      const date = comment.date ? ` w:date="${escapeXml(comment.date)}"` : ""
      const initials = comment.initials ? ` w:initials="${escapeXml(comment.initials)}"` : ""
      const blocks = writeBlocks(comment.blocks, styles, null, ids) || "<w:p/>"
      return `<w:comment w:id="${comment.id}"${author}${date}${initials}>${blocks}</w:comment>`
    })
    .join("")
  const blocks = part.items.flatMap((comment) => comment.blocks)
  return `<w:comments ${declaredNamespaces(part.rootAttributes, blocks).join(" ")}>${comments}</w:comments>`
}

function writeCommentExtended(part: CommentPart) {
  const items = (part.extended ?? [])
    .map((item) => {
      const parent = item.parentParaId ? ` w15:paraIdParent="${escapeXml(item.parentParaId)}"` : ""
      const done = item.done === undefined ? "" : ` w15:done="${item.done ? "1" : "0"}"`
      return `<w15:commentEx w15:paraId="${escapeXml(item.paraId)}"${parent}${done}/>`
    })
    .join("")
  return `<w15:commentsEx ${declaredNamespaces(part.extendedRoot, []).join(" ")}>${items}</w15:commentsEx>`
}

function writeCommentIds(part: CommentPart) {
  const items = (part.ids ?? []).map((item) => commentIdMarkup(item)).join("")
  return `<w16cid:commentsIds ${declaredNamespaces(part.idsRoot, []).join(" ")}>${items}</w16cid:commentsIds>`
}

function commentIdMarkup(item: CommentId) {
  return `<w16cid:commentId w16cid:paraId="${escapeXml(item.paraId)}" w16cid:durableId="${escapeXml(item.durableId)}"/>`
}

function writeCommentExtensible(part: CommentPart) {
  const items = (part.extensible ?? []).map((item) => commentExtensibleMarkup(item)).join("")
  return `<w16cex:commentsExtensible ${declaredNamespaces(part.extensibleRoot, []).join(" ")}>${items}</w16cex:commentsExtensible>`
}

function commentExtensibleMarkup(item: CommentExtensible) {
  const date = item.dateUtc ? ` w16cex:dateUtc="${escapeXml(item.dateUtc)}"` : ""
  return `<w16cex:commentExtensible w16cex:durableId="${escapeXml(item.durableId)}"${date}/>`
}

function addPeoplePart(
  parts: PackPart[],
  relationships: OpcRelationship[],
  part: PeoplePart | undefined,
  takeId: () => string,
) {
  if (!part || part.items.length === 0) {
    return
  }
  addXml(
    parts,
    relationships,
    "/word/people.xml",
    CONTENT_TYPE_PEOPLE,
    part.relId || takeId(),
    PEOPLE_REL,
    "people.xml",
    writePeople(part),
  )
}

function writePeople(part: PeoplePart) {
  const people = part.items
    .map((person) => {
      const presence =
        person.providerId || person.userId
          ? `<w15:presenceInfo${person.providerId ? ` w15:providerId="${escapeXml(person.providerId)}"` : ""}${person.userId ? ` w15:userId="${escapeXml(person.userId)}"` : ""}/>`
          : ""
      return `<w15:person w15:author="${escapeXml(person.author)}">${presence}</w15:person>`
    })
    .join("")
  return `<w15:people ${declaredNamespaces(part.rootAttributes, []).join(" ")}>${people}</w15:people>`
}

function writeBody(doc: WordDocument) {
  const ids = paraIdState()
  const blocks = writeBlocks(doc.blocks, doc.styles, doc.section, ids)
  const trailing = doc.blocks.length === 0 || doc.blocks[doc.blocks.length - 1]?.kind === "table" ? "<w:p/>" : ""
  return `<w:body>${blocks}${trailing}${writeSection(doc.section ?? DEFAULT_SECTION)}</w:body>`
}

/**
 * Blocks in order, each content control they were read from put back around them: from a control's first block to
 * its last, so a paragraph added inside it in the editor stays inside it.
 */
function writeBlocks(
  blocks: Block[],
  styles: StyleCatalog,
  section: SectionProps | null,
  ids: ParaIds,
  depth = 0,
): string {
  let xml = ""
  let index = 0
  while (index < blocks.length) {
    const control = blocks[index]?.controls?.[depth]
    if (!control) {
      xml += writeBlock(blocks[index]!, styles, section, ids)
      index += 1
      continue
    }
    let last = index
    blocks.forEach((block, at) => {
      if (at > last && block.controls?.[depth]?.open === control.open) {
        last = at
      }
    })
    const inner = writeBlocks(blocks.slice(index, last + 1), styles, section, ids, depth + 1)
    xml += `${control.open}${inner}${control.close}`
    index = last + 1
  }
  return xml
}

function writeBlock(block: Block, styles: StyleCatalog, section: SectionProps | null, ids: ParaIds): string {
  if (block.kind === "raw") {
    if (block.blocks && block.xml.includes("<w:sdtContent/>")) {
      const content = block.blocks.map((item) => writeBlock(item, styles, section, ids)).join("")
      return block.xml.replace("<w:sdtContent/>", `<w:sdtContent>${content}</w:sdtContent>`)
    }
    return block.xml
  }
  if (block.kind === "paragraph") {
    return writeParagraph(block, styles, ids)
  }
  return writeTable(block, styles, section, ids)
}

/** Inlines as WordprocessingML, for markup built around them (a citation's content control). */
export function inlinesXml(inlines: Inline[]) {
  return inlines.map((inline) => writeInline(inline)).join("")
}

/** Paragraphs that go inside a drawing (a text box's `w:txbxContent`): no styles of their own, no paragraph ids. */
export function looseParagraphsXml(paragraphs: Paragraph[]) {
  const styles: StyleCatalog = { docDefaults: { pPr: {}, rPr: {} }, styles: [] }
  const ids = paraIdState()
  return paragraphs.map((paragraph) => writeParagraph(paragraph, styles, ids)).join("")
}

function writeParagraph(paragraph: Paragraph, styles: StyleCatalog, ids: ParaIds) {
  const attributes = paragraphAttributes(paragraph, ids)
  const properties = writeParagraphProperties(paragraph, styles)
  const inlines = paragraph.inlines.map((inline) => writeInline(inline)).join("")
  const inner = `${properties}${inlines}`
  if (!inner) {
    return attributes ? `<w:p ${attributes}/>` : "<w:p/>"
  }
  return `<w:p${attributes ? ` ${attributes}` : ""}>${inner}</w:p>`
}

function paragraphAttributes(paragraph: Paragraph, ids: ParaIds) {
  const attributes: string[] = []
  if (paragraph.rsidR) {
    attributes.push(`w:rsidR="${paragraph.rsidR}"`)
  }
  if (paragraph.rsidRPr) {
    attributes.push(`w:rsidRPr="${paragraph.rsidRPr}"`)
  }
  if (paragraph.rsidP) {
    attributes.push(`w:rsidP="${paragraph.rsidP}"`)
  }
  const paraId = takeParaId(ids, paragraph.paraId)
  if (paraId) {
    attributes.push(`w14:paraId="${paraId}"`)
  }
  const textId = validParaId(paragraph.textId)
  if (textId) {
    attributes.push(`w14:textId="${textId}"`)
  }
  return attributes.join(" ")
}

function writeInline(inline: Paragraph["inlines"][number]): string {
  if (inline.kind === "bookmarkStart") {
    return `<w:bookmarkStart w:id="${inline.id}" w:name="${escapeXml(inline.name)}"/>`
  }
  if (inline.kind === "bookmarkEnd") {
    return `<w:bookmarkEnd w:id="${inline.id}"/>`
  }
  if (inline.kind === "simpleField") {
    const inner = inline.inlines.map((item) => writeInline(item)).join("")
    return `<w:fldSimple w:instr="${escapeXml(inline.instr)}">${inner}</w:fldSimple>`
  }
  if (inline.kind === "hyperlink") {
    const attributes: string[] = []
    if (inline.relId && inline.target) {
      attributes.push(`r:id="${escapeXml(inline.relId)}"`)
    }
    if (inline.anchor) {
      attributes.push(`w:anchor="${escapeXml(inline.anchor)}"`)
    }
    if (inline.tooltip) {
      attributes.push(`w:tooltip="${escapeXml(inline.tooltip)}"`)
    }
    if (inline.history !== undefined) {
      attributes.push(`w:history="${inline.history ? "1" : "0"}"`)
    }
    const inner = inline.inlines.map((item) => writeInline(item)).join("")
    return `<w:hyperlink${attributes.length > 0 ? ` ${attributes.join(" ")}` : ""}>${inner}</w:hyperlink>`
  }
  if (inline.kind === "commentRangeStart" || inline.kind === "commentRangeEnd") {
    const tag = inline.kind === "commentRangeStart" ? "commentRangeStart" : "commentRangeEnd"
    return `<w:${tag} w:id="${inline.id}"/>`
  }
  if (inline.kind === "ins" || inline.kind === "del") {
    const author = inline.author ? ` w:author="${escapeXml(inline.author)}"` : ""
    const date = inline.date ? ` w:date="${escapeXml(inline.date)}"` : ""
    const inner = inline.inlines.map((item) => writeInline(item)).join("")
    return `<w:${inline.kind} w:id="${inline.id}"${author}${date}>${inner}</w:${inline.kind}>`
  }
  if (inline.kind === "raw") {
    return inline.xml
  }
  if (inline.kind !== "run") {
    return ""
  }
  return writeRun(inline)
}

function writeRun(run: Run) {
  const properties = writeRunProperties(run.rPr)
  const content = run.content.map((item) => writeRunContent(item)).join("")
  if (!properties && !content) {
    return ""
  }
  const rsid = run.rsidR ? ` w:rsidR="${run.rsidR}"` : ""
  return `<w:r${rsid}>${properties ? `<w:rPr>${properties}</w:rPr>` : ""}${content}</w:r>`
}

function writeRunContent(content: Run["content"][number]) {
  if (content.kind === "drawing") {
    return content.xml
  }
  if (content.kind === "tab") {
    return "<w:tab/>"
  }
  if (content.kind === "break") {
    return writeBreak(content.breakType)
  }
  if (content.kind === "instrText") {
    return writeText("instrText", content.text)
  }
  if (content.kind === "delText") {
    return writeText("delText", content.text)
  }
  if (content.kind === "fldChar") {
    return `<w:fldChar w:fldCharType="${content.fieldType}"${content.dirty ? ` w:dirty="true"` : ""}/>`
  }
  if (content.kind === "raw") {
    return content.xml
  }
  if (content.kind === "footnoteReference" || content.kind === "endnoteReference") {
    const custom = content.customMarkFollows ? ` w:customMarkFollows="1"` : ""
    return `<w:${content.kind}${custom} w:id="${content.id}"/>`
  }
  if (content.kind === "commentReference") {
    return `<w:${content.kind} w:id="${content.id}"/>`
  }
  if (
    content.kind === "footnoteRef" ||
    content.kind === "endnoteRef" ||
    content.kind === "separator" ||
    content.kind === "continuationSeparator" ||
    content.kind === "annotationRef"
  ) {
    return `<w:${content.kind}/>`
  }
  return writeText("t", content.text)
}

function writeBreak(type: BreakType) {
  return type === "textWrapping" ? "<w:br/>" : `<w:br w:type="${type}"/>`
}

function writeText(tag: "t" | "delText" | "instrText", text: string): string {
  if (tag !== "instrText" && /[\u2011\u00ad]/.test(text)) {
    // Word's hyphen characters are elements of their own, between the text's pieces (`readRunContent`).
    return text
      .split(/([\u2011\u00ad])/)
      .map((piece) =>
        piece === "\u2011"
          ? "<w:noBreakHyphen/>"
          : piece === "\u00ad"
            ? "<w:softHyphen/>"
            : piece
              ? writeText(tag, piece)
              : "",
      )
      .join("")
  }
  const space = /^[ \t\n\r]|[ \t\n\r]$/.test(text) ? ` xml:space="preserve"` : ""
  return `<w:${tag}${space}>${escapeXmlText(text)}</w:${tag}>`
}

function writeTable(table: Table, styles: StyleCatalog, section: SectionProps | null, ids: ParaIds): string {
  const columns = tableGrid(table, section)
  const grid = columns.map((column) => `<w:gridCol w:w="${column}"/>`).join("")
  // A table the editor gave no widths (one made in the app) is spread over the text width, as on the page. Word keeps
  // grid columns only with a width on each cell (its own Insert Table writes them), else it fits them to the text.
  const spread = table.grid.length === 0
  const widthOf = (cells: TableCell[], index: number) => {
    const at = cells.slice(0, index).reduce((sum, cell) => sum + (cell.gridSpan ?? 1), 0)
    return columns.slice(at, at + (cells[index]?.gridSpan ?? 1)).reduce((sum, column) => sum + column, 0)
  }
  const rows: TableRow[] = table.rows.length > 0 ? table.rows : [{ cells: [{ blocks: [emptyParagraph()] }] }]
  const written = rows
    .map((row) => {
      const exceptions = writeChildren(rowExceptionsInput(row), row.exceptionSource, writeRowExceptions, ORDER.tblPrEx)
      const properties = writeChildren(rowPropertiesInput(row), row.source, writeRowProperties, ORDER.trPr)
      const cells = row.cells
        .map((cell, index) => {
          const blocks = writeBlocks(cell.blocks, styles, section, ids)
          // A cell must end with a paragraph.
          const closing = cell.blocks[cell.blocks.length - 1]?.kind === "paragraph" ? "" : "<w:p/>"
          const width = widthOf(row.cells, index)
          const sized: TableCell =
            spread && !cell.width && !cell.source && width > 0
              ? { ...cell, width: { value: width, type: "dxa" } }
              : cell
          return `<w:tc>${wrap("tcPr", writeCellProperties(sized))}${blocks}${closing}</w:tc>`
        })
        .join("")
      return `<w:tr>${wrap("tblPrEx", exceptions)}${wrap("trPr", properties)}${cells}</w:tr>`
    })
    .join("")
  return `<w:tbl><w:tblPr>${writeTableProperties(table)}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${written}</w:tbl>`
}

function wrap(name: string, inner: string) {
  return inner ? `<w:${name}>${inner}</w:${name}>` : ""
}

function writeRowExceptions(input: ReturnType<typeof rowExceptionsInput>) {
  return writeCellMargins(input.cellMargins)
}

function writeRowProperties(input: ReturnType<typeof rowPropertiesInput>) {
  const height = input.height
    ? `<w:trHeight w:val="${input.height.value}"${input.height.rule ? ` w:hRule="${input.height.rule}"` : ""}/>`
    : ""
  return `${input.cantSplit ? "<w:cantSplit/>" : ""}${height}${input.header ? "<w:tblHeader/>" : ""}`
}

function writeTableProperties(table: Table) {
  return writeChildren(
    tablePropertiesInput(table),
    table.source,
    (input) =>
      [
        input.styleId ? `<w:tblStyle w:val="${escapeXml(input.styleId)}"/>` : "",
        writeTablePosition(input.position),
        input.overlap ? `<w:tblOverlap w:val="${input.overlap}"/>` : "",
        input.width ? `<w:tblW w:w="${input.width.value}" w:type="${input.width.type}"/>` : "",
        input.align ? `<w:jc w:val="${input.align}"/>` : "",
        input.cellSpacing
          ? `<w:tblCellSpacing w:w="${input.cellSpacing.value}" w:type="${input.cellSpacing.type}"/>`
          : "",
        input.indent ? `<w:tblInd w:w="${input.indent.value}" w:type="${input.indent.type}"/>` : "",
        writeBorders(input.borders),
        input.layout ? `<w:tblLayout w:type="${input.layout}"/>` : "",
        writeCellMargins(input.cellMargins),
        writeLook(input.look),
        input.caption ? `<w:tblCaption w:val="${escapeXml(input.caption)}"/>` : "",
        input.description ? `<w:tblDescription w:val="${escapeXml(input.description)}"/>` : "",
      ].join(""),
    ORDER.tblPr,
  )
}

function writeTablePosition(position: Table["position"]) {
  if (!position) {
    return ""
  }
  const keys = [
    "leftFromText",
    "rightFromText",
    "topFromText",
    "bottomFromText",
    "vertAnchor",
    "horzAnchor",
    "tblpXSpec",
    "tblpX",
    "tblpYSpec",
    "tblpY",
  ] as const
  const attributes = keys
    .filter((key) => position[key] !== undefined)
    .map((key) => ` w:${key}="${position[key]}"`)
    .join("")
  return `<w:tblpPr${attributes}/>`
}

function writeBorders(borders: Table["borders"]) {
  if (!borders) {
    return ""
  }
  const sides = (["top", "left", "bottom", "right", "insideH", "insideV"] as const)
    .map((side) => writeBorder(side, borders[side]))
    .join("")
  return sides ? `<w:tblBorders>${sides}</w:tblBorders>` : ""
}

function writeBorder(name: string, border: Border | undefined) {
  if (!border) {
    return ""
  }
  const attributes = [`w:val="${border.value}"`]
  if (border.sz !== undefined) {
    attributes.push(`w:sz="${border.sz}"`)
  }
  if (border.space !== undefined) {
    attributes.push(`w:space="${border.space}"`)
  }
  if (border.color) {
    attributes.push(`w:color="${border.color}"`)
  }
  if (border.colorTheme) {
    attributes.push(themeRefXml(border.colorTheme, "themeColor", "themeTint", "themeShade").trim())
  }
  if (border.shadow) {
    attributes.push(`w:shadow="1"`)
  }
  if (border.frame) {
    attributes.push(`w:frame="1"`)
  }
  return `<w:${name} ${attributes.join(" ")}/>`
}

function writeLook(look: TableLook | undefined) {
  if (!look) {
    return ""
  }
  const attributes: string[] = []
  if (look.val) {
    attributes.push(`w:val="${look.val}"`)
  }
  pushBit(attributes, "w:firstRow", look.firstRow)
  pushBit(attributes, "w:lastRow", look.lastRow)
  pushBit(attributes, "w:firstColumn", look.firstColumn)
  pushBit(attributes, "w:lastColumn", look.lastColumn)
  pushBit(attributes, "w:noHBand", look.noHBand)
  pushBit(attributes, "w:noVBand", look.noVBand)
  return attributes.length > 0 ? `<w:tblLook ${attributes.join(" ")}/>` : ""
}

function writeCellProperties(cell: TableCell) {
  return writeChildren(cellPropertiesInput(cell), cell.source, generateCellProperties, ORDER.tcPr)
}

function generateCellProperties(cell: ReturnType<typeof cellPropertiesInput>) {
  const width = cell.width ? `<w:tcW w:w="${cell.width.value}" w:type="${cell.width.type}"/>` : ""
  const span = cell.gridSpan !== undefined && cell.gridSpan > 1 ? `<w:gridSpan w:val="${cell.gridSpan}"/>` : ""
  const merge =
    cell.vMerge === "restart" ? `<w:vMerge w:val="restart"/>` : cell.vMerge === "continue" ? "<w:vMerge/>" : ""
  const sides = (["top", "left", "bottom", "right", "tl2br", "tr2bl"] as const)
    .map((side) => writeBorder(side, cell.borders?.[side]))
    .join("")
  const borders = sides ? `<w:tcBorders>${sides}</w:tcBorders>` : ""
  const shading = cell.shading ? shadingXml(cell.shading) : ""
  const vAlign = cell.vAlign ? `<w:vAlign w:val="${cell.vAlign}"/>` : ""
  const noWrap = cell.noWrap ? "<w:noWrap/>" : ""
  const margins = writeCellMargins(cell.margins, "tcMar")
  const fit = cell.fitText ? "<w:tcFitText/>" : ""
  return `${width}${span}${merge}${borders}${shading}${noWrap}${margins}${fit}${vAlign}`
}

function writeCellMargins(margins: CellMargins | undefined, name = "tblCellMar") {
  if (!margins) {
    return ""
  }
  const edges = (["top", "left", "bottom", "right"] as const)
    .map((side) => {
      const edge = margins[side]
      return edge ? `<w:${side} w:w="${edge.value}" w:type="${edge.type}"/>` : ""
    })
    .join("")
  return edges ? `<w:${name}>${edges}</w:${name}>` : ""
}

function writeNumberingPart(numbering: NumberingDefinitions) {
  if (numbering.abstracts.length === 0 && numbering.instances.length === 0) {
    return ""
  }
  const usesW15 = numbering.abstracts.some((item) => item.restartAfterBreak !== undefined)
  const usesCid = numbering.instances.some((item) => item.durableId)
  const ignorable = [usesW15 ? "w15" : "", usesCid ? "w16cid" : ""].filter(Boolean)
  const namespaces = [`xmlns:w="${WORD_NS}"`]
  if (ignorable.length > 0) {
    namespaces.push(`xmlns:mc="${MC_NS}"`)
    if (usesW15) {
      namespaces.push(`xmlns:w15="${W15_NS}"`)
    }
    if (usesCid) {
      namespaces.push(`xmlns:w16cid="${W16CID_NS}"`)
    }
    namespaces.push(`mc:Ignorable="${ignorable.join(" ")}"`)
  }
  const pictures = (numbering.pictureBullets ?? []).map((item) => item.xml).join("")
  const abstracts = numbering.abstracts.map((item) => writeAbstract(item)).join("")
  const instances = numbering.instances.map((item) => writeNumber(item)).join("")
  const declared = numbering.rootAttributes?.length
    ? numbering.rootAttributes.map(
        (item) => `${item.prefix ? `${item.prefix}:` : ""}${item.local}="${escapeXml(item.value)}"`,
      )
    : namespaces
  // Markup kept as written may use prefixes the root does not declare yet.
  const kept = `${pictures}${numbering.instances.map((item) => (item.overrides ?? []).map((o) => o.xml ?? "").join("")).join("")}`
  for (const [prefix, uri] of PICTURE_BULLET_NAMESPACES) {
    if (new RegExp(`[<\\s/]${prefix}:`).test(kept) && !declared.some((item) => item.startsWith(`xmlns:${prefix}=`))) {
      declared.push(`xmlns:${prefix}="${uri}"`)
    }
  }
  return `<w:numbering ${declared.join(" ")}>${pictures}${abstracts}${instances}${numbering.macCleanup ?? ""}</w:numbering>`
}

function writeAbstract(item: AbstractNumbering) {
  const restart =
    item.restartAfterBreak === undefined
      ? ""
      : ` w15:restartNumberingAfterBreak="${item.restartAfterBreak ? "1" : "0"}"`
  const nsid = item.nsid ? `<w:nsid w:val="${item.nsid}"/>` : ""
  const kind = item.multiLevelType ? `<w:multiLevelType w:val="${item.multiLevelType}"/>` : ""
  const tmpl = item.tmpl ? `<w:tmpl w:val="${item.tmpl}"/>` : ""
  const levels = item.levels.map((level) => writeLevel(level)).join("")
  return `<w:abstractNum w:abstractNumId="${item.id}"${restart}>${nsid}${kind}${tmpl}${levels}</w:abstractNum>`
}

function numberingJustify(value: string) {
  if (value === "start") {
    return "left"
  }
  if (value === "end") {
    return "right"
  }
  return value
}

function writeLevel(level: NumberingLevel) {
  const start = level.start !== undefined ? `<w:start w:val="${level.start}"/>` : ""
  const format = level.format ? `<w:numFmt w:val="${level.format}"/>` : ""
  // CT_Lvl's order: start, numFmt, lvlRestart, pStyle, isLgl, suff, lvlText, lvlPicBulletId, legacy, lvlJc, pPr, rPr.
  const restart = level.restart !== undefined ? `<w:lvlRestart w:val="${level.restart}"/>` : ""
  const pStyle = level.pStyle ? `<w:pStyle w:val="${escapeXml(level.pStyle)}"/>` : ""
  const legal = level.legal ? "<w:isLgl/>" : ""
  const suffix = level.suffix ? `<w:suff w:val="${level.suffix}"/>` : ""
  const text = level.text !== undefined ? `<w:lvlText w:val="${escapeXml(level.text)}"/>` : ""
  const picture = level.pictureBullet !== undefined ? `<w:lvlPicBulletId w:val="${level.pictureBullet}"/>` : ""
  const justify = level.justify ? `<w:lvlJc w:val="${numberingJustify(level.justify)}"/>` : ""
  const paragraph = writeLooseParagraphProperties(level.pPr)
  const run = writeRunProperties(level.rPr)
  return `<w:lvl w:ilvl="${level.ilvl}">${start}${format}${restart}${pStyle}${legal}${suffix}${text}${picture}${justify}${paragraph ? `<w:pPr>${paragraph}</w:pPr>` : ""}${run ? `<w:rPr>${run}</w:rPr>` : ""}</w:lvl>`
}

function writeNumber(item: NumberingDefinitions["instances"][number]) {
  const durable = item.durableId ? ` w16cid:durableId="${escapeXml(item.durableId)}"` : ""
  // A level override goes back as Word wrote it; one made here is written from the model.
  const overrides = (item.overrides ?? [])
    .map(
      (override) =>
        override.xml ??
        `<w:lvlOverride w:ilvl="${override.ilvl}">${
          override.startOverride !== undefined ? `<w:startOverride w:val="${override.startOverride}"/>` : ""
        }${override.level ? writeLevel(override.level) : ""}</w:lvlOverride>`,
    )
    .join("")
  return `<w:num w:numId="${item.id}"${durable}><w:abstractNumId w:val="${item.abstractNumId}"/>${overrides}</w:num>`
}

/** Prefixes a picture bullet's markup uses (VML or DrawingML), declared when numbering.xml is written fresh. */
const PICTURE_BULLET_NAMESPACES: [string, string][] = [
  ["r", "http://schemas.openxmlformats.org/officeDocument/2006/relationships"],
  ["v", "urn:schemas-microsoft-com:vml"],
  ["o", "urn:schemas-microsoft-com:office:office"],
  ["w10", "urn:schemas-microsoft-com:office:word"],
  ["wp", "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"],
  ["a", "http://schemas.openxmlformats.org/drawingml/2006/main"],
  ["pic", "http://schemas.openxmlformats.org/drawingml/2006/picture"],
]

function writeSection(section: SectionProps) {
  return `<w:sectPr>${writeChildren(section, section.source, generateSection, ORDER.sectPr)}</w:sectPr>`
}

function generateSection(section: SectionProps) {
  const parts: string[] = []
  for (const ref of section.references ?? []) {
    const tag = ref.kind === "header" ? "headerReference" : "footerReference"
    parts.push(`<w:${tag} w:type="${ref.type}" r:id="${escapeXml(ref.relId)}"/>`)
  }
  parts.push(writeNotePr("footnote", undefined, section.footnoteProps))
  parts.push(writeNotePr("endnote", undefined, section.endnoteProps))
  if (section.type) {
    parts.push(`<w:type w:val="${section.type}"/>`)
  }
  const size = [`w:w="${section.pageWidth ?? ""}"`, `w:h="${section.pageHeight ?? ""}"`].filter(
    (item) => !item.endsWith('=""'),
  )
  if (section.orient === "landscape") {
    size.push(`w:orient="landscape"`)
  }
  if (size.length > 0) {
    parts.push(`<w:pgSz ${size.join(" ")}/>`)
  }
  const margins = marginAttributes(section)
  if (margins) {
    parts.push(`<w:pgMar ${margins}/>`)
  }
  if (section.lineNumbers) {
    const lines = section.lineNumbers
    const attributes: string[] = []
    pushNumber(attributes, "w:countBy", lines.countBy)
    pushNumber(attributes, "w:start", lines.start)
    pushNumber(attributes, "w:distance", lines.distance)
    if (lines.restart) {
      attributes.push(`w:restart="${lines.restart}"`)
    }
    parts.push(`<w:lnNumType${attributes.length ? ` ${attributes.join(" ")}` : ""}/>`)
  }
  if (section.pageBorders) {
    const borders = section.pageBorders
    const attributes = [
      borders.zOrder ? `w:zOrder="${borders.zOrder}"` : "",
      borders.display ? `w:display="${borders.display}"` : "",
      borders.offsetFrom ? `w:offsetFrom="${borders.offsetFrom}"` : "",
    ].filter(Boolean)
    const sides = (["top", "left", "bottom", "right"] as const).map((side) => writeBorder(side, borders[side])).join("")
    parts.push(`<w:pgBorders${attributes.length ? ` ${attributes.join(" ")}` : ""}>${sides}</w:pgBorders>`)
  }
  if (section.pageNumbers) {
    const pages = section.pageNumbers
    const attributes: string[] = []
    if (pages.format) {
      attributes.push(`w:fmt="${escapeXml(pages.format)}"`)
    }
    pushNumber(attributes, "w:start", pages.start)
    pushNumber(attributes, "w:chapStyle", pages.chapStyle)
    if (pages.chapSep) {
      attributes.push(`w:chapSep="${escapeXml(pages.chapSep)}"`)
    }
    parts.push(`<w:pgNumType${attributes.length ? ` ${attributes.join(" ")}` : ""}/>`)
  }
  const columns: string[] = []
  if (section.columnCount !== undefined) {
    columns.push(`w:num="${section.columnCount}"`)
  }
  if (section.columnSpace !== undefined) {
    columns.push(`w:space="${section.columnSpace}"`)
  }
  if (section.columnSeparator !== undefined) {
    columns.push(`w:sep="${section.columnSeparator ? 1 : 0}"`)
  }
  if (section.columnWidths?.length) {
    columns.push('w:equalWidth="0"')
    const each = section.columnWidths
      .map(
        (column) => `<w:col w:w="${column.width}"${column.space === undefined ? "" : ` w:space="${column.space}"`}/>`,
      )
      .join("")
    parts.push(`<w:cols ${columns.join(" ")}>${each}</w:cols>`)
  } else if (columns.length > 0) {
    parts.push(`<w:cols ${columns.join(" ")}/>`)
  }
  if (section.titlePg) {
    parts.push("<w:titlePg/>")
  }
  if (section.linePitch !== undefined || section.gridType || section.charSpace !== undefined) {
    // The grid's type matters: "lines" makes Word set every line on the grid (a form's rows grow with it).
    const type = section.gridType && section.gridType !== "default" ? ` w:type="${section.gridType}"` : ""
    const pitch = section.linePitch === undefined ? "" : ` w:linePitch="${section.linePitch}"`
    const chars = section.charSpace === undefined ? "" : ` w:charSpace="${section.charSpace}"`
    parts.push(`<w:docGrid${type}${pitch}${chars}/>`)
  }
  return parts.join("")
}

function marginAttributes(section: SectionProps) {
  const attributes: string[] = []
  pushNumber(attributes, "w:top", section.marginTop)
  pushNumber(attributes, "w:right", section.marginRight)
  pushNumber(attributes, "w:bottom", section.marginBottom)
  pushNumber(attributes, "w:left", section.marginLeft)
  pushNumber(attributes, "w:header", section.header)
  pushNumber(attributes, "w:footer", section.footer)
  pushNumber(attributes, "w:gutter", section.gutter)
  return attributes.join(" ")
}

function writeParagraphProperties(paragraph: Paragraph, styles: StyleCatalog) {
  const known = paragraph.styleId === undefined || styles.styles.some((style) => style.id === paragraph.styleId)
  const source = paragraph.pPr.source
  const inner = writeChildren(
    paragraphPropertiesInput(paragraph),
    // A style the document does not define is dropped, as Word does.
    known || !source ? source : { ...source, children: source.children.filter((child) => child.name !== "w:pStyle") },
    (input) => generateParagraphProperties(input, styles),
    ORDER.pPr,
  )
  return inner ? `<w:pPr>${inner}</w:pPr>` : ""
}

function generateParagraphProperties(paragraph: ReturnType<typeof paragraphPropertiesInput>, styles: StyleCatalog) {
  const known = paragraph.styleId !== undefined && styles.styles.some((style) => style.id === paragraph.styleId)
  return [
    known ? `<w:pStyle w:val="${escapeXml(paragraph.styleId ?? "")}"/>` : "",
    onOff("keepNext", paragraph.pPr.keepNext),
    onOff("keepLines", paragraph.pPr.keepLines),
    onOff("pageBreakBefore", paragraph.pPr.pageBreakBefore),
    writeDropCapFrame(paragraph.pPr.dropCap),
    onOff("widowControl", paragraph.pPr.widowControl),
    writeNumbering(paragraph.pPr),
    onOff("suppressLineNumbers", paragraph.pPr.suppressLineNumbers),
    writeParagraphBox(paragraph.pPr),
    writeTabs(paragraph.pPr.tabs),
    onOff("suppressAutoHyphens", paragraph.pPr.suppressAutoHyphens),
    onOff("snapToGrid", paragraph.pPr.snapToGrid),
    writeSpacing(paragraph.pPr.spacing),
    writeIndent(paragraph.pPr.ind),
    onOff("contextualSpacing", paragraph.pPr.contextualSpacing),
    onOff("mirrorIndents", paragraph.pPr.mirrorIndents),
    paragraph.pPr.jc ? `<w:jc w:val="${paragraph.pPr.jc}"/>` : "",
    // A drop cap's letter sits on the baseline of its frame, as Word writes it.
    paragraph.pPr.dropCap ? `<w:textAlignment w:val="baseline"/>` : "",
    paragraph.pPr.textboxTightWrap ? `<w:textboxTightWrap w:val="${paragraph.pPr.textboxTightWrap}"/>` : "",
    paragraph.pPr.outlineLvl !== undefined ? `<w:outlineLvl w:val="${paragraph.pPr.outlineLvl}"/>` : "",
    wrapRunProperties(paragraph.markRPr),
    paragraph.sectionBreak ? writeSection(paragraph.sectionBreak) : "",
  ].join("")
}

/** A drop cap's frame (w:framePr), as Word writes it: around the text, from the text (or the page, in the margin). */
function writeDropCapFrame(dropCap: ParagraphProperties["dropCap"]) {
  if (!dropCap) {
    return ""
  }
  const space = dropCap.hSpace ? ` w:hSpace="${Math.round(dropCap.hSpace)}"` : ""
  const anchor = dropCap.kind === "margin" ? "page" : "text"
  return `<w:framePr w:dropCap="${dropCap.kind}" w:lines="${dropCap.lines}"${space} w:wrap="around" w:vAnchor="text" w:hAnchor="${anchor}"/>`
}

/** w:pBdr and w:shd of a paragraph, in the order the schema wants them. */
function writeParagraphBox(props: ParagraphProperties) {
  const sides = (["top", "left", "bottom", "right", "between"] as const)
    .map((side) => writeBorder(side, props.borders?.[side]))
    .join("")
  return `${sides ? `<w:pBdr>${sides}</w:pBdr>` : ""}${writeShading(props.shading)}`
}

function writeShading(shading: Shading | undefined) {
  return shading ? shadingXml(shading) : ""
}

/** w:shd with its theme colour and fill references, which Word draws from the theme. */
function shadingXml(shading: Shading) {
  const color = shading.color ? ` w:color="${shading.color}"` : ""
  const colorTheme = shading.colorTheme ? themeRefXml(shading.colorTheme, "themeColor", "themeTint", "themeShade") : ""
  const fill = shading.fill ? ` w:fill="${shading.fill}"` : ""
  const fillTheme = shading.fillTheme
    ? themeRefXml(shading.fillTheme, "themeFill", "themeFillTint", "themeFillShade")
    : ""
  return `<w:shd w:val="${shading.value}"${color}${colorTheme}${fill}${fillTheme}/>`
}

function themeRefXml(ref: ThemeColorRef, name: string, tint: string, shade: string) {
  return ` w:${name}="${ref.name}"${ref.tint ? ` w:${tint}="${ref.tint}"` : ""}${ref.shade ? ` w:${shade}="${ref.shade}"` : ""}`
}

function writeTabs(tabs: ParagraphProperties["tabs"]) {
  if (!tabs || tabs.length === 0) {
    return ""
  }
  const stops = tabs
    .map((tab) => {
      const leader = tab.leader ? ` w:leader="${tab.leader}"` : ""
      return `<w:tab w:val="${tab.val}"${leader} w:pos="${tab.pos}"/>`
    })
    .join("")
  return `<w:tabs>${stops}</w:tabs>`
}

function writeNumbering(props: ParagraphProperties) {
  if (!props.numPr || props.numPr.fromStyle) {
    // Numbering the paragraph has from its style is written by the style, as it was.
    return ""
  }
  const ilvl = props.numPr.ilvl !== undefined ? `<w:ilvl w:val="${props.numPr.ilvl}"/>` : ""
  const numId = props.numPr.numId !== undefined ? `<w:numId w:val="${props.numPr.numId}"/>` : ""
  return ilvl || numId ? `<w:numPr>${ilvl}${numId}</w:numPr>` : ""
}

function writeSpacing(spacing: Spacing | undefined) {
  if (!spacing) {
    return ""
  }
  const attributes: string[] = []
  pushNumber(attributes, "w:before", spacing.before)
  pushNumber(attributes, "w:after", spacing.after)
  pushNumber(attributes, "w:line", spacing.line)
  if (spacing.lineRule) {
    attributes.push(`w:lineRule="${spacing.lineRule}"`)
  }
  return attributes.length > 0 ? `<w:spacing ${attributes.join(" ")}/>` : ""
}

function writeIndent(indent: Indent | undefined) {
  if (!indent) {
    return ""
  }
  const attributes: string[] = []
  pushNumber(attributes, "w:left", indent.left)
  pushNumber(attributes, "w:right", indent.right)
  pushNumber(attributes, "w:hanging", indent.hanging)
  pushNumber(attributes, "w:firstLine", indent.firstLine)
  return attributes.length > 0 ? `<w:ind ${attributes.join(" ")}/>` : ""
}

function wrapRunProperties(props: RunProperties) {
  const inner = writeRunProperties(props)
  return inner ? `<w:rPr>${inner}</w:rPr>` : ""
}

function writeRunProperties(props: RunProperties): string {
  return writeChildren(props, props.source, generateRunProperties, ORDER.rPr)
}

/** Child order is ECMA-376-1 CT_RPr. */
function generateRunProperties(props: RunProperties): string {
  return [
    props.rStyle ? `<w:rStyle w:val="${escapeXml(props.rStyle)}"/>` : "",
    writeFonts(props),
    onOff("b", props.b),
    onOff("bCs", props.bCs),
    onOff("i", props.i),
    onOff("iCs", props.iCs),
    onOff("caps", props.caps),
    onOff("smallCaps", props.smallCaps),
    onOff("strike", props.strike),
    onOff("dstrike", props.dstrike),
    onOff("outline", props.outline),
    onOff("shadow", props.shadow),
    onOff("emboss", props.emboss),
    onOff("imprint", props.imprint),
    onOff("noProof", props.noProof),
    onOff("vanish", props.vanish),
    props.color ? `<w:color w:val="${props.color}"${themeColorAttributes(props.colorTheme)}/>` : "",
    props.spacing !== undefined ? `<w:spacing w:val="${props.spacing}"/>` : "",
    props.w !== undefined ? `<w:w w:val="${props.w}"/>` : "",
    props.kern !== undefined ? `<w:kern w:val="${props.kern}"/>` : "",
    props.position !== undefined ? `<w:position w:val="${props.position}"/>` : "",
    props.sz !== undefined ? `<w:sz w:val="${props.sz}"/>` : "",
    props.szCs !== undefined ? `<w:szCs w:val="${props.szCs}"/>` : "",
    props.highlight ? `<w:highlight w:val="${props.highlight}"/>` : "",
    writeUnderline(props),
    writeBorder("bdr", props.bdr),
    writeShading(props.shd),
    props.vertAlign ? `<w:vertAlign w:val="${props.vertAlign}"/>` : "",
    writeLanguage(props),
    writePropertyChange(props),
  ].join("")
}

function writePropertyChange(props: RunProperties): string {
  const change = props.rPrChange
  if (!change) {
    return ""
  }
  const author = change.author ? ` w:author="${escapeXml(change.author)}"` : ""
  const date = change.date ? ` w:date="${escapeXml(change.date)}"` : ""
  const inner = writeRunProperties(change.rPr)
  const body = inner ? `<w:rPr>${inner}</w:rPr>` : "<w:rPr/>"
  return `<w:rPrChange w:id="${change.id}"${author}${date}>${body}</w:rPrChange>`
}

function writeFonts(props: RunProperties) {
  const fonts = props.rFonts
  if (!fonts) {
    return ""
  }
  const attributes: string[] = []
  if (fonts.ascii) {
    attributes.push(`w:ascii="${escapeXml(fonts.ascii)}"`)
  }
  if (fonts.hAnsi) {
    attributes.push(`w:hAnsi="${escapeXml(fonts.hAnsi)}"`)
  }
  if (fonts.cs) {
    attributes.push(`w:cs="${escapeXml(fonts.cs)}"`)
  }
  if (fonts.eastAsia) {
    attributes.push(`w:eastAsia="${escapeXml(fonts.eastAsia)}"`)
  }
  if (fonts.hint) {
    attributes.push(`w:hint="${fonts.hint}"`)
  }
  if (fonts.asciiTheme) {
    attributes.push(`w:asciiTheme="${escapeXml(fonts.asciiTheme)}"`)
  }
  if (fonts.hAnsiTheme) {
    attributes.push(`w:hAnsiTheme="${escapeXml(fonts.hAnsiTheme)}"`)
  }
  if (fonts.eastAsiaTheme) {
    attributes.push(`w:eastAsiaTheme="${escapeXml(fonts.eastAsiaTheme)}"`)
  }
  if (fonts.csTheme) {
    attributes.push(`w:cstheme="${escapeXml(fonts.csTheme)}"`)
  }
  return attributes.length > 0 ? `<w:rFonts ${attributes.join(" ")}/>` : ""
}

function writeUnderline(props: RunProperties) {
  if (!props.u) {
    return ""
  }
  const color = props.u.color ? ` w:color="${props.u.color}"` : ""
  return `<w:u w:val="${props.u.value}"${color}/>`
}

function writeLanguage(props: RunProperties) {
  const lang = props.lang
  if (!lang) {
    return ""
  }
  const attributes: string[] = []
  if (lang.val) {
    attributes.push(`w:val="${escapeXml(lang.val)}"`)
  }
  if (lang.eastAsia) {
    attributes.push(`w:eastAsia="${escapeXml(lang.eastAsia)}"`)
  }
  if (lang.bidi) {
    attributes.push(`w:bidi="${escapeXml(lang.bidi)}"`)
  }
  return attributes.length > 0 ? `<w:lang ${attributes.join(" ")}/>` : ""
}

const TABLE_NORMAL =
  '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/>' +
  '<w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/>' +
  '<w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/>' +
  '<w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'

function writeStyles(catalog: StyleCatalog) {
  if (catalog.raw) {
    return writeStylesFromSource(catalog, catalog.raw)
  }
  const defaults = writeDocDefaults(catalog)
  const styles = catalog.styles.map((style) => writeStyle(style)).join("")
  if (!defaults && !styles) {
    return ""
  }
  // Word's Normal Table, as in its Normal template: the cell margins every table without its own takes. Without it
  // Word draws the app's tables with no space between the text and the cell's sides.
  const tableNormal = catalog.styles.some((style) => style.type === "table" && style.default) ? "" : TABLE_NORMAL
  return `<w:styles xmlns:w="${WORD_NS}">${defaults}${styles}${tableNormal}</w:styles>`
}

/** Keeps latentStyles and every unedited style as Word wrote it; edited and added styles come from the model. */
function writeStylesFromSource(catalog: StyleCatalog, raw: NonNullable<StyleCatalog["raw"]>) {
  const pending = [...catalog.styles]
  const children: string[] = []
  for (const child of raw.children) {
    if (child.name === "w:docDefaults") {
      children.push(docDefaultsFingerprint(catalog) === raw.docDefaults ? child.xml : writeDocDefaults(catalog))
      continue
    }
    if (child.name !== "w:style") {
      children.push(child.xml)
      continue
    }
    const index = pending.findIndex((style) => style.raw?.xml === child.xml)
    if (index < 0) {
      continue
    }
    const [style] = pending.splice(index, 1)
    if (style) {
      children.push(writeStyle(style))
    }
  }
  children.push(...pending.map((style) => writeStyle(style)))
  const attributes = raw.rootAttributes.map(
    (item) => `${item.prefix ? `${item.prefix}:` : ""}${item.local}="${escapeXml(item.value)}"`,
  )
  return `<w:styles ${attributes.join(" ")}>${children.join("")}</w:styles>`
}

function writeDocDefaults(catalog: StyleCatalog) {
  const rPr = writeRunProperties(catalog.docDefaults.rPr)
  const pPr = writeLooseParagraphProperties(catalog.docDefaults.pPr)
  if (!rPr && !pPr) {
    return ""
  }
  const run = rPr ? `<w:rPrDefault><w:rPr>${rPr}</w:rPr></w:rPrDefault>` : ""
  const paragraph = pPr ? `<w:pPrDefault><w:pPr>${pPr}</w:pPr></w:pPrDefault>` : ""
  return `<w:docDefaults>${run}${paragraph}</w:docDefaults>`
}

function writeStyle(style: Style) {
  if (style.raw && style.raw.model === styleFingerprint(style)) {
    return style.raw.xml
  }
  const attributes = [`w:type="${style.type}"`]
  if (style.default) {
    attributes.push(`w:default="1"`)
  }
  attributes.push(`w:styleId="${escapeXml(style.id)}"`)
  const name = style.name ? `<w:name w:val="${escapeXml(style.name)}"/>` : ""
  const basedOn = style.basedOn ? `<w:basedOn w:val="${escapeXml(style.basedOn)}"/>` : ""
  const next = style.next ? `<w:next w:val="${escapeXml(style.next)}"/>` : ""
  const link = style.link ? `<w:link w:val="${escapeXml(style.link)}"/>` : ""
  const pPr = writeLooseParagraphProperties(style.pPr)
  const rPr = writeRunProperties(style.rPr)
  return `<w:style ${attributes.join(" ")}>${name}${basedOn}${next}${link}${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}</w:style>`
}

function writeLooseParagraphProperties(props: ParagraphProperties) {
  return [
    onOff("keepNext", props.keepNext),
    onOff("keepLines", props.keepLines),
    onOff("pageBreakBefore", props.pageBreakBefore),
    onOff("widowControl", props.widowControl),
    writeNumbering(props),
    onOff("suppressLineNumbers", props.suppressLineNumbers),
    writeParagraphBox(props),
    writeTabs(props.tabs),
    onOff("suppressAutoHyphens", props.suppressAutoHyphens),
    onOff("snapToGrid", props.snapToGrid),
    writeSpacing(props.spacing),
    writeIndent(props.ind),
    onOff("contextualSpacing", props.contextualSpacing),
    onOff("mirrorIndents", props.mirrorIndents),
    props.jc ? `<w:jc w:val="${props.jc}"/>` : "",
    props.textboxTightWrap ? `<w:textboxTightWrap w:val="${props.textboxTightWrap}"/>` : "",
    props.outlineLvl !== undefined ? `<w:outlineLvl w:val="${props.outlineLvl}"/>` : "",
  ].join("")
}

function writeSettings(settings: Settings) {
  const modelled = new Map<string, string>([
    [
      "w:defaultTabStop",
      settings.defaultTabStop !== undefined ? `<w:defaultTabStop w:val="${settings.defaultTabStop}"/>` : "",
    ],
    ["w:evenAndOddHeaders", settings.evenAndOddHeaders ? "<w:evenAndOddHeaders/>" : ""],
    ["w:alignBordersAndEdges", settings.alignBordersAndEdges ? "<w:alignBordersAndEdges/>" : ""],
    ["w:bordersDoNotSurroundHeader", settings.bordersDoNotSurroundHeader ? "<w:bordersDoNotSurroundHeader/>" : ""],
    ["w:bordersDoNotSurroundFooter", settings.bordersDoNotSurroundFooter ? "<w:bordersDoNotSurroundFooter/>" : ""],
    ["w:footnotePr", writeNotePr("footnote", settings.footnotePr, settings.footnoteProps)],
    ["w:endnotePr", writeNotePr("endnote", settings.endnotePr, settings.endnoteProps)],
    ["w:compat", writeCompat(settings.raw?.children.find((child) => child.name === "w:compat")?.xml)],
    ["w:rsids", writeRsids(settings)],
  ])
  // Only when the editor said so: a document saved without review settings keeps the ones it had.
  if (settings.trackRevisions !== undefined) {
    modelled.set("w:trackRevisions", settings.trackRevisions ? "<w:trackRevisions/>" : "")
  }
  if (settings.protection !== undefined) {
    modelled.set("w:documentProtection", protectionXml(settings.protection))
  }
  for (const name of ["hideSpellingErrors", "hideGrammaticalErrors"] as const) {
    if (settings[name] !== undefined) {
      modelled.set(`w:${name}`, settings[name] ? `<w:${name}/>` : "")
    }
  }
  if (settings.readOnlyRecommended !== undefined) {
    modelled.set(
      "w:writeProtection",
      writeProtectionXml(
        settings.raw?.children.find((child) => child.name === "w:writeProtection")?.xml,
        settings.readOnlyRecommended,
      ),
    )
  }
  if (!settings.raw) {
    // In schema order, as with a source's settings below.
    const ordered = [...modelled].sort((a, b) => settingsRank(a[0]) - settingsRank(b[0]))
    return `<w:settings xmlns:w="${WORD_NS}">${ordered.map(([, xml]) => xml).join("")}</w:settings>`
  }
  const children = settings.raw.children.map((child) => {
    const replacement = modelled.get(child.name)
    if (replacement === undefined) {
      return child
    }
    modelled.delete(child.name)
    return { name: child.name, xml: replacement }
  })
  // Elements the source did not have (say, odd/even headers switched on) go in at their schema position.
  for (const [name, xml] of modelled) {
    if (!xml) {
      continue
    }
    const rank = settingsRank(name)
    const at = children.findIndex((child) => settingsRank(child.name) > rank)
    children.splice(at < 0 ? children.length : at, 0, { name, xml })
  }
  const attributes = settings.raw.rootAttributes.map(
    (item) => `${item.prefix ? `${item.prefix}:` : ""}${item.local}="${escapeXml(item.value)}"`,
  )
  return `<w:settings ${attributes.join(" ")}>${children.map((child) => child.xml).join("")}</w:settings>`
}

/**
 * Always Open Read-Only, in w:writeProtection. Any other attribute the source had (a password to modify, from Word's
 * Save Options) is kept; the element goes when nothing is left in it.
 */
function writeProtectionXml(source: string | undefined, recommended: boolean) {
  const attributes = (source ? (/^<w:writeProtection\b([^>]*?)\/?>/.exec(source)?.[1] ?? "") : "")
    .replace(/\s*w:recommended="[^"]*"/, "")
    .trim()
  const all = [recommended ? 'w:recommended="1"' : "", attributes].filter(Boolean).join(" ")
  return all ? `<w:writeProtection ${all}/>` : ""
}

/**
 * Keeps the source's compat settings and its compatibility mode, as Word does when it saves (only Convert raises it):
 * a LibreOffice file in mode 12 raised to 15 laid out three pages longer in Word. A file without one is given 15.
 */
function writeCompat(source: string | undefined) {
  const mode = `<w:compatSetting w:name="compatibilityMode" w:uri="${COMPATIBILITY_URI}" w:val="15"/>`
  if (!source || /^<w:compat\s*\/>$/.test(source)) {
    return `<w:compat>${mode}</w:compat>`
  }
  const existing = /<w:compatSetting\b[^>]*w:name="compatibilityMode"[^>]*\/>/
  if (existing.test(source)) {
    return source
  }
  return source.replace(/<\/w:compat>$/, `${mode}</w:compat>`)
}

function writeRsids(settings: Settings) {
  const ids = [
    settings.rsidRoot ? `<w:rsidRoot w:val="${settings.rsidRoot}"/>` : "",
    ...settings.rsids.map((id) => `<w:rsid w:val="${id}"/>`),
  ].join("")
  return ids ? `<w:rsids>${ids}</w:rsids>` : ""
}

/** CT_Settings child order from the schema. Extension elements (w14:, w15:…) come after all of these. */
const SETTINGS_ORDER = [
  "w:writeProtection",
  "w:view",
  "w:zoom",
  "w:removePersonalInformation",
  "w:removeDateAndTime",
  "w:doNotDisplayPageBoundaries",
  "w:displayBackgroundShape",
  "w:printPostScriptOverText",
  "w:printFractionalCharacterWidth",
  "w:printFormsData",
  "w:embedTrueTypeFonts",
  "w:embedSystemFonts",
  "w:saveSubsetFonts",
  "w:saveFormsData",
  "w:mirrorMargins",
  "w:alignBordersAndEdges",
  "w:bordersDoNotSurroundHeader",
  "w:bordersDoNotSurroundFooter",
  "w:gutterAtTop",
  "w:hideSpellingErrors",
  "w:hideGrammaticalErrors",
  "w:activeWritingStyle",
  "w:proofState",
  "w:formsDesign",
  "w:attachedTemplate",
  "w:linkStyles",
  "w:stylePaneFormatFilter",
  "w:stylePaneSortMethod",
  "w:documentType",
  "w:mailMerge",
  "w:revisionView",
  "w:trackRevisions",
  "w:doNotTrackMoves",
  "w:doNotTrackFormatting",
  "w:documentProtection",
  "w:autoFormatOverride",
  "w:styleLockTheme",
  "w:styleLockQFSet",
  "w:defaultTabStop",
  "w:autoHyphenation",
  "w:consecutiveHyphenLimit",
  "w:hyphenationZone",
  "w:doNotHyphenateCaps",
  "w:showEnvelope",
  "w:summaryLength",
  "w:clickAndTypeStyle",
  "w:defaultTableStyle",
  "w:evenAndOddHeaders",
  "w:bookFoldRevPrinting",
  "w:bookFoldPrinting",
  "w:bookFoldPrintingSheets",
  "w:drawingGridHorizontalSpacing",
  "w:drawingGridVerticalSpacing",
  "w:displayHorizontalDrawingGridEvery",
  "w:displayVerticalDrawingGridEvery",
  "w:doNotUseMarginsForDrawingGridOrigin",
  "w:drawingGridHorizontalOrigin",
  "w:drawingGridVerticalOrigin",
  "w:doNotShadeFormData",
  "w:noPunctuationKerning",
  "w:characterSpacingControl",
  "w:printTwoOnOne",
  "w:strictFirstAndLastChars",
  "w:noLineBreaksAfter",
  "w:noLineBreaksBefore",
  "w:savePreviewPicture",
  "w:doNotValidateAgainstSchema",
  "w:saveInvalidXml",
  "w:ignoreMixedContent",
  "w:alwaysShowPlaceholderText",
  "w:doNotDemarcateInvalidXml",
  "w:saveXmlDataOnly",
  "w:useXSLTWhenSaving",
  "w:saveThroughXslt",
  "w:showXMLTags",
  "w:alwaysMergeEmptyNamespace",
  "w:updateFields",
  "w:hdrShapeDefaults",
  "w:footnotePr",
  "w:endnotePr",
  "w:compat",
  "w:docVars",
  "w:rsids",
  "m:mathPr",
  "w:attachedSchema",
  "w:themeFontLang",
  "w:clrSchemeMapping",
  "w:doNotIncludeSubdocsInStats",
  "w:doNotAutoCompressPictures",
  "w:forceUpgrade",
  "w:captions",
  "w:readModeInkLockDown",
  "w:smartTagType",
  "sl:schemaLibrary",
  "w:shapeDefaults",
  "w:doNotEmbedSmartTags",
  "w:decimalSymbol",
  "w:listSeparator",
]

function settingsRank(name: string) {
  const rank = SETTINGS_ORDER.indexOf(name)
  return rank < 0 ? SETTINGS_ORDER.length : rank
}

/** w:footnotePr / w:endnotePr: position and numbering first, then (in settings) the separator notes' ids. */
function writeNotePr(local: "footnote" | "endnote", ids: number[] | undefined, props?: NoteProps) {
  const items = noteProps(props) + (ids ?? []).map((id) => `<w:${local} w:id="${id}"/>`).join("")
  if (!items) {
    return ""
  }
  const tag = local === "footnote" ? "footnotePr" : "endnotePr"
  return `<w:${tag}>${items}</w:${tag}>`
}

function noteProps(props: NoteProps | undefined) {
  if (!props) {
    return ""
  }
  return [
    props.pos ? `<w:pos w:val="${props.pos}"/>` : "",
    props.numFmt ? `<w:numFmt w:val="${escapeXml(props.numFmt)}"/>` : "",
    props.numStart !== undefined ? `<w:numStart w:val="${props.numStart}"/>` : "",
    props.numRestart ? `<w:numRestart w:val="${props.numRestart}"/>` : "",
  ].join("")
}

function onOff(name: string, value: boolean | undefined) {
  if (value === undefined) {
    return ""
  }
  return value ? `<w:${name}/>` : `<w:${name} w:val="0"/>`
}

function pushBit(attributes: string[], name: string, value: boolean | undefined) {
  if (value !== undefined) {
    attributes.push(`${name}="${value ? "1" : "0"}"`)
  }
}

function pushNumber(attributes: string[], name: string, value: number | undefined) {
  if (value !== undefined) {
    attributes.push(`${name}="${value}"`)
  }
}

function paraIdState(): ParaIds {
  return { used: new Set<string>(), next: 1 }
}

function takeParaId(state: ParaIds, value: string | undefined) {
  const valid = validParaId(value)
  if (valid && !state.used.has(valid)) {
    state.used.add(valid)
    return valid
  }
  if (!value) {
    return undefined
  }
  let number = state.next
  while (number < 0x80000000) {
    const id = number.toString(16).toUpperCase().padStart(8, "0")
    number += 1
    if (!state.used.has(id)) {
      state.used.add(id)
      state.next = number
      return id
    }
  }
  return undefined
}

function validParaId(value: string | undefined) {
  if (!value || !/^[0-9A-Fa-f]{8}$/.test(value)) {
    return undefined
  }
  const hex = value.toUpperCase()
  return Number.parseInt(hex, 16) < 0x80000000 ? hex : undefined
}

function themeColorAttributes(theme: RunProperties["colorTheme"]) {
  if (!theme) {
    return ""
  }
  const tint = theme.tint ? ` w:themeTint="${theme.tint}"` : ""
  const shade = theme.shade ? ` w:themeShade="${theme.shade}"` : ""
  return ` w:themeColor="${theme.name}"${tint}${shade}`
}
