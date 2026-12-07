# Changes log

One entry per fix or feature, newest first, written the same session the work lands. Each entry says what was
wrong or missing, what changed, where (files, tests), how it was checked, and what is still open. The longer
story of each feature stays in `next-todo.md` under its section; `verify-list.md` holds what still needs a check
in Word, Chrome or the desktop app.

## 2026-12-07

### Text boxes hold paragraphs and lists (v1.5.0)

The Notify letter's instruction boxes (one a page) showed their headings and numbered steps as plain lines run
together: the app's text box held one run of text, Word's paragraphs joined by line breaks, so their spacing, list
numbers and hanging indents were lost.

- **Paragraphs and lists in a box** (`TextBox` in `objects.ts`, content `(paragraph | heading | bulletList |
orderedList)+`): a Word box's paragraphs open as the body's do (`boxParagraphsHtml` in `inlines.ts`, given the
  projection's `blocksToHtml`), each with its spacing, indent, style and numbering; they are saved as the body's are
  (`build.boxBlocks`), keeping Word's own formatting where unchanged (box paragraphs and runs get anchors,
  `withBoxParagraphs` in `project.ts`). An untouched box is still saved as Word wrote it. Enter in a box starts a new
  paragraph. Boxes of earlier versions open with a paragraph per line (`withTextBoxParagraphs`, also for recovery).
- **Linked boxes** (`text-box-link.ts`): the chain's text is flowed as blocks; a paragraph split between two boxes
  (`continues`, how deep the split is) joins again when the chain is flowed or saved (`chainText`, `chainsAsWord`);
  boxes break after a space or at a paragraph's end; an empty box in a chain adds nothing.
- **List numbers in their mark's look** (`wordMark` on list items, `--word-mark-*` in `index.css`): a level without
  a colour, font or size of its own draws its number in the paragraph mark's, as Word does (the letter's grey steps).
- **Fixed-size Word boxes** (`fixedHeight`, `a:noAutofit`): keep their height and clip what does not fit, as Word
  does; the thesis's title box (138 pt of space after its heading) otherwise grew over the text below.
- Checked: the Notify letter's two pages match Word's boxes (headings, spacing, numbers, wrapped lines); the thesis
  cover's title is now centred as in Word; the 12 other documents draw as in 1.4.3 (sub-pixel anti-aliasing on the
  CV and résumé); the manual keeps 129 pages. `text-box-paragraphs.test.ts`; the link and Word text box tests
  updated to paragraph positions; all 1,837 tests pass.
- Open: the thesis cover's in-line title box floats in the app and the lines under it are missing (`next-todo.md`).

## 2026-12-04

### An empty header takes its line (v1.4.3)

The Google Docs résumé (0 top margin, header 0 from the edge) started 19 px higher than in Word. Its header is one
empty paragraph (10 pt Helvetica Neue, 1.15 lines): Word lays the page out under that line; Inkspire dropped the
header as empty when reading it and gave an empty header no room.

- **Kept when read** (`storyHtml`): a header or footer of empty paragraphs keeps them instead of being read as none.
  Its editor is built (`inUse` in `page-canvas.tsx`) and its lines measured; a page with no header part (a cover page's
  section) still gives it no room (`chrome-editors.tsx`).
- Checked: the résumé starts where Word's does; the 13 other documents draw as in 1.4.2 (1 px of rounding on the
  thesis); `empty-header.test.ts`.

### Shapes in line with a paragraph's text drawn (v1.4.2)

A thesis template's grey placeholder boxes (a `wps` rectangle In Line with Text, before "Figure 1. Figure Title." in
the same paragraph) were kept and saved but not drawn: its pages 22 and 27 lacked the 106 px boxes.

- **Drawn in the line** (`shapePictureHtml`): a shape in a paragraph with text is now a picture among the line's
  words (`linePicture`), as an in-line picture is, saved as the drawing it was read from. Its picture is the shape as
  Word draws it (`shapePictureSvg`, the editor's `paintShapeSvg`: fill, outline, the preset filling its box), not the
  gallery's icon. A shape holding text in a line still shows its text, as before. In-line text boxes are unchanged.
- Checked: the thesis's pages 22 and 27 show the boxes where Word does, still 28 pages; the saved file keeps all five
  shapes (`line-shape.test.ts`); the 13 other documents draw every page as in 1.4.1.

## 2026-12-03

### Running heads per page: STYLEREF in headers and footers (v1.4.1)

The LibreOffice manual's headers are STYLEREF fields (`STYLEREF 1`, `STYLEREF 3`): Word shows the chapter and section
each page is in. Inkspire showed the result the file was saved with ("12 Indexes", the last chapter) on every page.

- **Each page's own text** (`src/editor/style-ref.ts`): a header or footer field marked `data-style-ref` when read
  (`atomHtml`, the `styleRef` attribute of `wordInline`) shows, on each page, the page's first paragraph in that
  style (its last with `\l`), else the last one above the page, else the first below, as Word finds it. Worked out
  from the page breaks in `page-canvas.tsx`, once per change of text or breaks, and drawn in each page's copy
  (`chromeOnPage`) and in the open header.
- **The style it names** (`inStyle`, also the body's STYLEREF): by the editor's style or Word's (`wordStyle`, the
  w:styleId read from the file, and its name), names and ids alike ("heading 1" = "Heading1"), a number for a heading
  level. Index entries (XE) are left out of the text, as Word hides them ("Element <>").
- **A header's text that overruns its right tab runs on past the margin** (`layoutBlock`, `data-tab-overrun`), as
  Word draws the manual's heads, two titles long: wrapped, it took a second line and cost the manual a page (130).
- Checked: the manual's pages 9–16 show Word's heads, still 129 pages with the same positions; the 14 other
  documents draw every page as in 1.4.0 (`style-ref.test.ts`).

### EMF and WMF pictures drawn; frames of pictures and captions (v1.4.0)

The LibreOffice manual's 84 EMF pictures (its drawn shapes) showed as empty boxes: browsers do not draw Windows
metafiles. And its 46 frames in line with the text (a `wps` text box holding pictures and a caption, Figures 8 and 9)
were drawn as their first picture stretched over the frame, without the caption.

- **Metafiles are drawn as SVG** (`src/lib/metafile.ts`, `showPicture` in `paintImage`): converted by
  `emf-converter` (Apache-2.0, no dependencies, EMF, EMF+ and WMF), loaded the first time a document has one, one
  picture at a time, cached per picture data, stretched to the picture's box as Word does. The picture keeps its
  metafile, which a save writes back as it was. All 84 of the manual's convert (about 40 ms each); pages 15, 16 and 39
  show them as Word does (`metafile.test.ts`, a hand-made EMF rectangle).
- **A frame holding several pictures, or in line with the text, is drawn whole** (`boxCaption` in `wml-read.ts`,
  `captionAt` 0, `paintCaption`): its paragraphs with their pictures, each at its own size, a tab reaching the
  document's next default stop, in the frame's box; its own picture keeps the room but is not shown. Floating frames
  of one picture keep 1.3.3's picture-and-caption drawing. Saved as read (`captioned-figure.test.ts`).
- Checked: the 14 other documents draw every page as in 1.3.5; the manual keeps 129 pages.

### The manual's layout settles: split paragraphs, equations, figures, the index (v1.3.5)

Traced on the LibreOffice manual as in 1.3.4 (each block's planned place against where it was drawn). The manual now
has Word's 129 pages, its layout settles (eight passes, no retry cap), and the text is at most about 20 px off its
sheet on any page (it was off by a whole page from 43 on).

- **A paragraph split beside a figure keeps its split** (`placeLines`, `besideFloat`, `PageLine.turned`): a paragraph
  after a figure at page 60's foot measured 4 narrow lines beside it and was split after 2; its lines on the next page
  then measured full width, fitted back, and the next pass split it again. A line the last layout drew on the next
  page now stays there while the text beside it is next to a figure. The page gap's clearance of the figure is no
  longer counted in the line above it (`clearance` in `gapBetween`): it made that line 29 px tall.
- **Equations are measured once KaTeX has drawn them** (`awaitEquations`): until KaTeX loads an equation shows its TeX,
  three times as wide, and the editor's resize afterwards was taken for the layout's own, so the manual's paragraphs
  with equations stayed measured an equation a line (90 px too tall on page 47; 200 px off from there on).
- **A full-width band clears the floats beside the text** (`reserveBands`): a Top and Bottom figure under a smaller
  square one was drawn below the smaller one's room (`clear: both`), 37 px lower than planned, and every page after.
- **A line of pictures reaches the text's descent** below them (`measureLines`): two captioned pictures in a line were
  counted 6 px short.
- **An index goes on row by row** across pages (`data-page-rows` in `index-entry.ts`, as a table of contents), and a
  heading kept with it needs only its first row: drawn as one 1780 px block it ran past page 127's foot over page 128's
  header, its heading alone on the page before. **Its `\e` tab is read** (`fieldInstruction` in `docx/toc.ts`):
  LibreOffice writes it as a `w:tab` between the instruction's runs, and without it the index lost its right-aligned
  page numbers and dot leaders. Right-aligned rows no longer take the line lead's padding (a page more than Word's)
  or pass the hanging indent to the label and page (width 0, the leader under them), and keep "10, 15" spaced
  (`word-index.test.ts`).
- Checked: the 14 other documents draw every page as in 1.3.4; the manual's pages 126 to 128 hold Word's index lines.
- Left: a slow creep of up to 20 px (steps near pages 31, 50 and 73), frames holding shapes, STYLEREF headers.

### The manual's pages in register: lists, figures, page gaps (v1.3.4)

Found on the LibreOffice manual from page 14 on, where the text drew lower and lower on its page sheets (the gap
before page 22's text was 200 px too low, a page's footnote showed above the next page's header). Each was traced by
recording where the paginator placed every block and comparing it with where it was drawn. Pages 1 to 42 now draw on
their sheets; the manual has 131 pages (Word 129, 1.3.3 drew 136).

- **A list that opens at a deeper level** (a list going on after a paragraph of other text) is placed from its first
  level (`listGeometry`, `deepStart` in `project.ts`): its text started at its own level's indent and then one more
  step (48 px too far right), so lines wrapped more. **A zero step between levels** is kept: numbered headings whose
  levels all start at the margin were indented 36 pt a level (`list-indent.test.ts`).
- **A floating object is placed on its own section's page** (`ctx.section`, `blockSections`): its alignment used the
  body's last section, whose margins in the manual are 1800 twips, not 1134, so right-aligned figures sat 89 px too
  far left. Saving reads the position back with the same section (`drawingSections`), so the figure is still saved
  as aligned (`captioned-figure.test.ts`). The saved manual keeps all its 102 alignments.
- **An object moving with text may run into the bottom margin** without taking its paragraph to the next page; it
  moves only when it would pass the page's edge (Figure 6 stays at the foot of page 14 as in Word).
- **Floats beside the text that overlap stack**: a figure starting beside another's caption had its room drawn under
  the first one at full height, past the page foot (`reserveBands`).
- **The page gap starts below a float that reaches past the page's last line** (it clears it): sized from the last
  line, the next page's text started 97 px low (`pushBreak`).
- **Line measuring skips a page gap's footnotes and a picture's caption**: a page break inside a paragraph drew the
  page's footnotes in it, which were taken for a line of the paragraph and placed twice (400 px off from page 17).
- **Objects in a line count to its height** (`inlineObjects`): a 144 px picture in line with a caption's text was
  counted as one line of text (31 px), and every page after drew 155 px low.
- Tooling: the audit's page captures wait until the page breaks stop moving (`--pages` was 2.5 s after opening).
- Checked: the 14 other documents draw every page as in 1.3.3; the manual saves with the original's validator errors.
- Left: the manual's layout does not settle (it gives up after 5 passes, as 1.3.3 did): a paragraph after a figure at
  page 60's foot wraps narrower or wider depending on where the last pass split it. From page 43 its pages are still
  off their sheets.

## 2026-12-02

### The manual's chapter 2: hyphens, heading numbers, figures and style keeps (v1.3.3)

Found on the LibreOffice manual's pages 10 to 16, each checked against Word's render; the manual's pages 4 to 14 now
start where Word's do.

- **Non-breaking and optional hyphens** (`w:noBreakHyphen`, `w:softHyphen`) open as the characters U+2011 and
  U+00AD and are written back as the elements (`wml-read.ts`, `writeText`; `word-hyphens.test.ts`). They were kept
  as raw markup, which made the whole run an uneditable block: its tab was ignored and the paginator could not
  measure its lines (a page counted 64 px longer than drawn).
- **Heading numbers count on across lists** (`indent.ts` `listMarkers`): a list that continues the one before keeps
  every level's count, as Word's numbering does. Each numbered heading is a list of its own, and only the first
  level's start was carried, so 2.1.3 showed as 3.1.1 (`numbered-heading.test.ts`).
- **Captioned figures from LibreOffice**: a frame (a wps text box) holding one picture and its caption opens as the
  picture with the caption drawn under it in the frame's height (`boxCaption`, `withCaption`, `paintCaption`;
  `captioned-figure.test.ts`). The picture had been stretched to the frame and the caption dropped. Only shown: a
  save keeps the frame as read.
- **A floating object that moves with text and does not fit takes its paragraph to the next page**, as Word does
  (`floatRoom` in `pages.ts`); keep-with-next counts it too. The manual's first figure flipped between the foot of
  page 10 and the top of page 11 on alternate layouts, so the document never settled (two layouts a second).
- **Keep with next, keep lines together and page break before from a paragraph's style** reach the paginator through
  CSS variables on the style's rule (`word-styles.ts`, `styleKeeps`): only the paragraph's own settings counted.
  Word's headings keep with their next paragraph by style; a policy's "8. Incident Response" no longer sits alone
  at the foot of page 4 (as in Word), and a thesis heading moves with its paragraph.
- Checked: the other 14 documents draw every page as before except those two (both now as in Word). The manual has
  136 pages (Word 129): its frames that hold shapes are not drawn, and pages run a figure behind Word's from page 14.

### Pages after a long table of contents start at the margin (v1.3.2)

- What was wrong: in the LibreOffice manual every page after its four-page table of contents started 16 px above the
  top margin (the chapter heading on page 8 at 105 px, Word's at 123 px). It looked like a tall header pushing Word's
  body down, and was listed so in 1.3.1; the header is shorter than the margin.
- Why: a table of contents that runs over pages is placed row by row (`pages.ts`). Its first row was counted as the
  block's top margin plus the row with its margins, and the title's space before, which collapses through the block,
  is both: 16 px counted twice, which the page's gap then took back.
- Changed: the first row is measured from the block's own top (`lead`), so its space before counts once.
- Checked: the manual's pages 4 to 10 start within 2 px of Word's; the six other documents with a table of contents
  (three local, the form, the thesis, f12) draw every page as before.

## 2026-12-01

### Seven public documents compared with Word, and what they showed (v1.3.1)

The real-document set grew from 13 to 20 with seven public documents (a UK government form and two letters, an IT
CV, a Google Docs résumé, a university thesis template and a 129-page LibreOffice manual; kept out of the repository).
Each was rendered in Word in the VM and compared with the app page by page; each fix was checked on the committed
code first (a stash baseline) and the 13 earlier documents re-captured (unchanged but for pages that came closer).

Drawing:

- Heading styles keep their indent (`word-styles.ts`: the indent rule's `:not(li) >` never matched top-level blocks;
  now `:not(li > *)`). Fixes the CV's and résumé's headings and the thesis's block quotes and body indents.
- Google Docs embeds its fonts unobfuscated after a self-closed `<w:font/>`: both are read (`embedded-fonts.ts`
  `fontEntries`). Calibri Light gets its own stand-in face, Verdana DejaVu Sans (words within half a percent).
- Verdana's single line is 1.2153 (its ascent and descent), not 1.22: Word's 9 pt lines at 1.15 measured 16.75 to
  16.8 px apart, which had added 2 px a page.
- Links from a Word file are drawn in their run's formatting (a link without the Hyperlink style is not blue).
- Superscript and subscript at 0.65 of the size (Word's), not 0.75.
- A line holding only tabs is as tall as its tabs' runs (`word-lead.ts`).
- Word's VML horizontal line (`o:hr`) is drawn at its width, height and colour and saved as it was
  (`horizontal-rule.test.ts`).
- Page-relative objects may sit above the top margin, and floating objects anchored to a block that a page break
  moves go to the next page with it (`pages.ts`, `inlines.ts`; the letter's backgrounds and second box).
- A page break inside a paragraph whose numbering is off (`numId` 0) splits it, so a form is 9 pages as in Word.
- A numbered heading at a page top drops its space before as a paragraph does (list containers pass their top
  margin to the paginator); a table row splits at a page's foot only if its cell's first line fits **with its space
  after** (checked in Word: with space after 0 the same row did split).
- A numbered Word heading (Heading 1 numbered as a list) opens as a paragraph in its Heading style inside its list
  item, so "1 Introduction" stays on one line; it saves as Heading 1 with its numbering (`numbered-heading.test.ts`).
- A list item that starts with a floating picture opens with a blank paragraph, so its text stays in the list.
- A paragraph of pictures with a tab beside them keeps the pictures in its line (the tab places them).
- The opened document's cursor goes into text, not onto a picture.

Saving (each found by saving a public document, checked with the Open XML validator and in Word):

- A zip entry with no content type that nothing points at (old Word's `[trash]` folder) is left out on opening, as
  Word does; the form could not be saved before (`opc.test.ts`).
- New parts take relationship ids and drawing ids the file does not use yet (`newRelId`, `usedRelIds`,
  `highestDrawingId`): the manual's 448 relationships and 462 drawings clashed with `rId{20 + n}` and the picture
  counter (`package-ids.test.ts`).
- A picture file two relationships point at is written once (LibreOffice does this; the zip refused duplicates).
- The file's compatibility mode is kept, as Word keeps it (it was raised to 15: the manual in mode 12 laid out three
  pages longer in Word). `wml.test.ts` now expects the source's mode.
- Floating pictures in a list item go back into the paragraph they are anchored to, and a floating picture goes past
  field ends and bookmark ends it was after (it landed inside a SEQ caption number, which Word drops on update).

Result: the 20 documents have Word's page count but the manual (132 pages in the app, 129 in Word); the manual's
save opens in Word with pages 1 to 29 identical to the original and 130 pages. What is left is under "Known limits"
in `V1_SCOPE.md`.

### Inkspire updates itself (v1.3.0)

Inkspire had no way to update: a new version had to be downloaded from the releases page and installed by hand, and
the last published release was 1.0.5. It now updates itself as Cells does (same design, ported from Cells):

- Desktop (`src-tauri/src/updates.rs`, Tauri's updater plugin, desktop only): one update state for every window,
  sent as `update-state` events. The Windows setup, the macOS app and an AppImage download and install themselves; a
  .deb (`/usr/...`) and a Flatpak (`FLATPAK_ID`) only report a newer version (the Flatpak is made from the .deb, so
  Tauri's own bundle type would have tried `dpkg` inside the sandbox). Commands `update_info`, `update_state`,
  `update_check`, `update_download`, `update_install` in `build.rs` and the capability; a downloaded update goes in on
  quit on Linux and macOS.
- Android (`AndroidUpdater.kt`, `window.InkspireUpdater`): `latest-android.json`, the `.apk` checked against its
  SHA-256, package and version code, handed to PackageInstaller (REQUEST_INSTALL_PACKAGES). Waits for Wi-Fi.
- Page (`src/lib/updates.ts`, `src/components/updates.tsx`): a check 15 s after start and every 12 hours from the
  launch window, Word's message bar "UPDATE READY" with Restart Now (asks about unsaved work through
  `confirmCloseDocument`; with other windows open it asks to close them first) and What's New, and File > Account >
  Product Information > Inkspire Updates with Update Options (Update Now, Disable/Enable Updates, View Updates) and
  About Inkspire with the version. A feature hint ("New: Inkspire updates itself") points at Update Options.
  `?updates=demo` fakes an update in the browser dev build.
- Release (`.github/workflows/release.yml`): installers signed with the updater key when the secrets
  `TAURI_SIGNING_PRIVATE_KEY` / `_PASSWORD` are set (`.github/scripts/updater-flag.sh`), the .sig files uploaded, and the last
  job writes `latest.json` and `latest-android.json` (`.github/scripts/update-manifests.mjs`, notes from
  `.github/scripts/release-notes.mjs`). The Android job now builds from main (the old android branch stopped at 1.0.5). CI
  runs `node --test .github/scripts/*.test.mjs`.
- `tauri-commands.test.ts` read the command list only up to the first `]`, which `#[cfg(desktop)]` now has; it drops
  attributes first.

Checked: 10 new tests (`updates.test.tsx`), 2 Rust tests, 2 manifest tests; the bar and the Account page pictured in
Chrome (desktop light and dark, phone: the menu now opens leftwards so it stays on a phone's screen). Open: the
signing secrets must be added to the repository before the first release with updates; 1.3.0 itself is installed by
hand, updates start from the next version. Verify list: a real update from one release to the next on each system.

## 2026-11-27

### Lines as tall as Word's, cell text wraps as in Word (v1.2.5)

Two policies' table rows were 0.05 px a line short of Word's. 24 test documents (Arial, Calibri, Times New Roman,
Segoe UI, at 9 to 12 pt, 40 single-spaced lines each) measured in Word in the VM and in the app: Word's single line is
the font's own height exactly (Arial 10 pt 15.335 px, 11.5 pt), the app's 0.004 to 0.054 px short. The page asks for
the right line-height; Chrome rounds the font's ascent and descent to whole pixels and each half of the leading down
to 1/64 px, and a paragraph whose own font differs from its text's loses a little more (a plain Arial line 15.3125,
one in a Calibri paragraph 15.28). The factor the page is given (`--word-single-line`) is now Word's plus 0.002
(`drawnLine`, word-styles.ts); heights the app works out itself keep Word's. All 24 then within -0.016 to +0.003 px.

That let the report's page 13 hold its lines but not its last row: a cell's "~53 (SharePoint, … content systems)"
wrapped to two lines where Word keeps one. The text is 282.17 px; Word's cell holds 282.67 (its column less its
margins), the app's 281.05: the screen draws a thin side line a whole pixel and half of each comes out of the cell,
and an automatic table took its outer lines from the columns (300 px drawn 299.36). Side lines now give back to the
cell's left and right margins what they are drawn wider (`--cell-bl` / `--cell-br`, `--wb-w-left/right/insideV`,
`--cell-left` / `--cell-right`), as the top and bottom ones do, and a "resize to contents" table is wider by its outer
lines, drawn outside its columns as in Word (`--autofit-w`). The cell holds 282.5 and its text on one line. The eight
real documents keep their page counts; differences against Word: report 186 to 156.5, policies 15.2 and 14.8 to 11.7
and 11.8, statement of work 10.2 to 7.9, others 17.1 to 14.9 and 21.4 to 18.6; one one-page document 6.3 to 6.6.

**Half-em spaces.** The form's table cells had their spaces 2 pt wider in Word. Taking the form apart in Word (one
setting off at a time) found two that do it together: the compatibility option Balance SBCS characters and DBCS
characters (`w:compat/w:balanceSingleByteDoubleByteWidth`) and the paragraph's `w:wordWrap="0"` (its Normal style
lets Latin text break inside a word). Test documents then gave Word's rule: every space half an em wide (Calibri 11 pt
5.5 pt, Arial 9 pt 4.5 pt, Arial 18 pt 9 pt), whatever the East Asian font; Japanese, Chinese, English or no language
alike, but a run whose East Asian language is Korean keeps its font's space (so the old note, "Korean-marked runs",
had it the wrong way round: the form's wide spaces were in runs marked `eastAsia="en-GB"`). The reader now keeps both
(`Settings.balanceSingleByteDoubleByteWidth`, `ParagraphProperties.wordWrap`, read only; saving keeps them from the
source), such runs carry what their spaces gain (`halfSpaceOf`, half-space.ts; a space's width from a table of common
fonts or measured), and index.css adds it as word spacing. The form's ") 800" gap 6.00 px, Word's 6.09 (was 3.39).

## 2026-11-26

### Tables as tall as Word's, columns fitted to their words (v1.2.4)

The 27-page report's page 5 ended about 1 px lower than Word's, so its last row went on to page 6 and the pages
after drifted. Test documents built from the report's own styles (each element repeated between two markers,
measured in Word in the VM and in the app) found it: every table was 0.72 px taller than Word's. The table's own top
and bottom lines are not shared with a row, so the whole of what the screen draws extra belongs to the first and
last row, not half. Eight more test tables (cell and table borders of 1/8 to 1.5 pt, one and five rows) gave Word's
rule: a line is as thick as it is, a cell's own border wins over the table's, and the screen draws every line a whole
number of device pixels, at least one (a Table Grid's 1/2 pt lines a pixel, 0.33 px a line too tall; 1 pt lines 1 px,
0.33 too short). Cells now carry every border width (`--cell-bt` / `--cell-bb`, 0 for none) and tables theirs
(`--wb-w-*`); index.css gives the difference back to the margins with CSS `round()` (half for a shared line, all of
it for the table's edge), with the old hairline rule kept for engines without `round()`. All eight test tables now
as tall as Word's. A cell giving only its top and bottom margins now keeps them exact too (80 twips was drawn 0.14 cm,
5.29 px for 5.33).

Then page 9: a "resize to contents" table (not fixed, cell widths given) had a column of long field names that Word
widened from 268 to 282 px, taking from the others. Such tables now give their column widths as shares of the table
with automatic layout (`autofitColumns`, table-tools.ts), so the browser fits the longest word as Word does (282.3).
The report keeps its 27 pages and every page is closer to Word (difference total 314 down to 186). Two one-page
policies are 0.4 points worse on page 1: their table rows were only right before because the borders' excess hid
text lines in Arial 0.05 px short. Tests, typecheck, lint, the eight real documents and the fixture comparison (no layout worse; two one-cell table fixtures differ only by the table handles drawn on screen).

### Tables sized to their text (v1.2.3)

A statement of work's signature table (autofit, no cell widths, a grid of 150/226/226 px) came out in Word as
214/182/206: Word sets such a table's columns to their text. Measured in the VM with four test tables: with no cell
widths and a table width, the columns share it by their text; with no table width, the table shrinks to its text;
with cell widths (`w:tcW`) or a fixed layout, Word keeps the grid. The reader marks such a table
(`data-fit-content`: "fill" or "auto" and the grid in pixels, `fitContentAttribute` in `project.ts`); while its
columns keep those widths it is drawn with automatic table layout (`fitContentMode`, `index.css`), and saving keeps
its cells without widths, so Word sets it to its text again (checked: the saved statement of work in Word, the
columns as before). A column dragged in the app is a width the person set, as in Word: the table keeps it and saves it.
The signature table now 214/181/206 px. Tests (new: `fit-content.test.ts`), the eight real documents (page counts as
Word's, no page worse), typecheck, lint and the fixture comparison (none worse; two table fixtures, w10 and w12, closer to Word).

### Space before on a page a section break starts (v1.2.2)

Word's rule, measured in the VM with 22 test documents (a paragraph of 0 to 48 pt space before at the top of a page):
on the first page it is kept, after a page break dropped, and after a next-page section break kept less the space
after of the paragraph that ended the section (24 pt before after 8 pt after keeps 16 pt; after 0 pt, all 24; after
20 pt, 4 pt; never below 0). The font sizes of either paragraph do not matter. The app kept it all.
`pushBreak` (`pages.ts`) now gives a new section's page `dropsTop` = that space after (`trailing`), and `place`
leaves out at most that much. Checked against Word on the test documents: within 0.15 px on all of them. The eight
real documents have no section break inside them and are unchanged; tests, typecheck, lint and the fixture
comparison as before.

### Tables across pages and page drift (v1.2.1)

Continued on the 27-page report (real document 5), page by page against Word:

- **A two-line row split across pages**, one line ("history") left on the next page under the repeated header: Word
  applies widow control inside a cell and moved the row whole. `widowSafeCut` (`pages.ts`) moves the cut to keep two
  lines together, in `splitRow`.
- **A repeated header row alone at a page's foot**, its table's first row on the next page: the table now starts on
  the next page (`movesWhole` in `placeRows`).
- **Hairline cell borders** (1/8 and 1/4 pt) are drawn a whole device pixel: each row was 0.6 px taller than Word's,
  9 px over a page. The cell's `--cell-bt` / `--cell-bb` (`hairlineVariables`, `table-tools.ts`) and `--hair` (one
  device pixel, `main.tsx`) take the difference out of the cell's top and bottom margins (`index.css`). A row of
  9.5 pt text is now 27.8 px, Word's 27.9.
- **A long table of contents crept down**: its rows were measured rounded (`offsetHeight`), 16 px over a page; now
  exact (`rowHeights`).
- **Each paragraph counted up to a pixel taller than drawn**: the browser's text box is whole pixels (17 px for a
  line drawn 16.27). The last line is held to the drawn paragraph (`measureLines`), so a page's gap no longer comes
  out short and the next page's text no longer starts 5 to 10 px above the margin.
- **Rows 0.25 px taller than Word's** (measured in the VM with test tables of Calibri 9.5 pt): Word draws a border
  of `w:sz="1"` at 1/8 pt, not the schema's minimum of 1/4 (`borderCss` now floors at 1/8 pt), and a Word cell's
  margins were drawn from Cell Options' centimetres, rounded to a hundredth (90 twips: 6.05 px against 6.00). The
  cell is now drawn with Word's own margins while those centimetres are just them rounded (`exactWordPadding`). A
  one-line row is 27.58 px, Word's 27.60; a two-line row 43.04, as Word's.
- **A footer's page number at a right tab past the text's edge** (9026 twips on 9000) dropped to a line of its own:
  a right, centre or decimal tab now ends its text at the edge (`roomTo`, `tab-stops.ts`).

Checked: test tables in Word in the VM (row heights with and without 1/8 pt borders, one to three lines); the
report's pages (closer to Word on 22 of 27 pages; pages 3 to 6 checked start at the margin; on later pages the content shifts with the row that still goes on a page later), the seven other
real documents (page counts as Word's, no page worse, nine better), tests (new: `row-breaks.test.ts`), typecheck,
lint, fixture comparison against Word. Open: see `next-todo.md`.

### Real documents 6 to 13 compared with Word (v1.2.0)

Eight more real documents (kept out of git; mock names only here), each rendered by Word in the VM and compared page
by page. Page counts now all match Word's (an invoice came out on two pages instead of one, the 27-page report on
26). What was wrong and what changed:

- **Footer picture placed from the margin** was drawn a page lower, off the sheet: the frame's own `margin: 0`
  cancelled the `.chrome-box` offsets (now `!important`, `index.css`). Word measures "relative to margin" from where
  the body starts, below a header that reaches past the top margin (`chrome-editors.tsx`, `useChromeExtent`).
- **Text under a full-width wrapped footer picture:** Word starts the picture's paragraph below a Square/Tight/
  Through/Top-and-Bottom picture that leaves no room beside it, so the footer rises (`wrapPush`, `data-wrapping` set
  in `objects.ts`). A letterhead's footer now within 4 px of Word's.
- **Rows of exact height** grew with their text (the invoice's line items, so a second page): cells now cut what does
  not fit. Word's rule, measured in the VM with six test tables: an exact height holds the cell's top margin and the
  bottom margin is added (432 twips with 80-twip margins is 512); an "at least" height gets both margins added (592).
  `--row-exact` / `--row-min` on the row, `--cell-top` / `--cell-bottom` from the cell's margins (`table-tools.ts`,
  `table-props.ts`, `index.css`). The test tables now within 0.6 px of Word's.
- **A table of contents left empty and marked dirty** (`w:dirty` on the field) showed "No headings": Word builds it on
  opening. The reader keeps the flag (`fldChar.dirty`, `docx/toc.ts` `dirty`), and the editor builds the entries once
  the pages are laid out and again while its page numbers settle (`dirtyTocPlugin`, `editor/toc.ts`).
- **A table of contents longer than the room left** moved whole and ran off the page: it now goes on entry by entry,
  as the endnotes do (`data-page-rows`, `rowSplit`, `drawRowGaps` in `pages.ts`; the node view draws the gaps). TOC
  entries get Word's 5 pt after over the document's paragraph defaults.
- **A list item's bullet** stayed alone at a page's foot, its text on the next page: a gap before an item's first
  paragraph now goes before the item.
- **Space before at the top of a page:** Word drops it after a page break, "page break before" and where the text
  runs on (measured in the VM in compatibility modes 14 and 15), and keeps it on the first page. The app kept it, so
  each new page's heading sat 21 px low. Now dropped (`place`, `dropsTop`); a page a section break starts is left as
  it was (Word keeps part of it there, still open).
- **Pages drifted lower** by up to 41 px on a page: a bordered paragraph's room for its border was not counted
  (`borderRoom`), heights were rounded to whole pixels (`outerHeight` now exact) and the zoom was read from small
  elements (`zoomOf` now from the editor). The layout and the drawn page now agree within 1 px.
- **The fill-in mark** ("[Client Name]") took room with its padding, so a line broke differently: now a shadow, and
  not printed.
- **Word's repeated header row** (`w:tblHeader`) was not repeated: kept as the row's `repeatHeader` and repeated on
  each page without the Header Row look.
- **A tab typed into the text** (in `w:t`) is read as a tab; **tabs in headers and footers** are now set on the
  page's copy (`layoutTabsIn`), so a footer's page number sits at the right margin.

Checked: the eight documents against Word (page counts, page images); the measured rules in the VM; tests (new:
`dirty-toc.test.ts`, `exact-row.test.ts`, `literal-tab.test.ts`), typecheck, lint; fixture comparison against Word.
Open: see `next-todo.md`, "Word comparison, real documents 6 to 13".

### Justified lines in WebKitGTK at 1x (v1.1.5)

- **What was wrong:** in the desktop app on Linux, one justified test line broke a word earlier than in Word and
  Chrome. Measured inside the release app through WebKit's remote inspector (`WEBKIT_INSPECTOR_HTTP_SERVER`, a
  private display, mock document): at a device pixel ratio of 1 WebKitGTK rounds each glyph's advance to whole
  pixels (a space 4 px, not 4.07), so the line was 610.7 px against 606.6 px at 2x, and the squeeze (two spaces)
  was not enough. Word and Chrome set the true widths.
- **What changed:** `justify-squeeze.ts` measures how much wider the engine sets the paragraph's text than the
  font's own widths (the same text on a canvas at its size and at 1000 px) and adds that to the squeeze
  (`widthInflation`). Where the engine does not round (Chrome, WebKit at 2x) it adds nothing.
- **Checked:** release desktop app at 1x: 12 of 12 test paragraphs as in Word (was 11), 92 of 120 on the long test.
  Headless Chrome unchanged (96 of 120). 1771 tests, typecheck, lint.

### Arial on Android drawn in Arimo, not Roboto (v1.1.4)

- **What was wrong:** Android answers "Arial" (and Helvetica, Tahoma, Verdana, Times New Roman, Georgia, Courier New
  and a few more) with its own fonts, the aliases in its fonts.xml. The app's check measured "Arial" as installed, so
  a document in Arial was drawn in Roboto and the fonts bar never offered Arimo: on the tablet, justified paragraphs
  broke in other places than in Word (seen while checking 1.1.3 there).
- **What changed:** `optional-fonts.ts`: on Android an aliased name counts as missing unless a font face of that name
  is registered (a downloaded stand-in is registered under the Office name), so the bar offers Arimo, Tinos or
  Cousine (`androidAlias`, test in `optional-fonts.test.ts`).
- **Checked:** on the OnePlus Pad (1.1.4 APK): the bar offers Arimo for Arial; after Download, 12 justified test
  paragraphs break exactly as in Word (before, several broke a word early). 1771 tests, typecheck, lint.
- **Also checked (1.1.3 on devices):** desktop app on a private display: the line grid as on the tablet, a final
  heading on page 2 as in Word with a line to type on after it; 11 of 12 justified paragraphs as in Word, one line a
  word early in WebKitGTK (open, `verify-list.md`).

### Justified lines as Word breaks them, pages that no longer drift, no empty page after a final heading (v1.1.3)

- **What was wrong:**
  - Word fits one more word on a justified line by narrowing its spaces; CSS justification only widens them. On top
    of that, `white-space: break-spaces` counted a line's trailing space for fit, so lines broke a word early even
    where Word's and the app's widths agree. On the contract, page 6 sent "a) Applying for a job" to page 7.
  - The gaps between pages were rounded up to a whole pixel; an A4 page is 1122.52 px high, so text sat lower page by
    page (5 pt by page 6).
  - A list that did not fit the rest of a page moved to the next page whole (Word's paragraphs go on line by line).
  - The editor's own empty line after a document's final heading (its trailing node, a line to type on) was laid out
    as a paragraph: the registration form showed a second, empty page, and a save from the app wrote the line out.
- **What changed:**
  - `editor/justify-squeeze.ts` (new): each justified paragraph of two lines or more gets a negative `word-spacing`
    of two spaces' width shared over the spaces a full line holds, measured once per version of the paragraph and
    width, all paragraphs measured before any is set (one relayout, not one per paragraph). The paginator applies it
    before laying out the pages (`pages.ts`). `index.css`: the page editor is `white-space: pre-wrap`, so trailing
    spaces hang as in Word.
  - `pages.ts`: page gaps exact to 0.01 px; a list or quote that overruns the page goes on item by item (unequal
    columns still keep it whole); the editor's trailing line never starts a page. `editorTrailingParagraph` now
    counts a line after anything but a plain paragraph (a heading too).
  - `project.ts`: the save drops that line after a final heading as well (`endsAfterHeading`).
- **Checked:**
  - In the Word VM: 120 justified paragraphs of ordinary Arial 11 pt text. Line breaks the same as Word in 26
    paragraphs before, 41 with `pre-wrap` alone, 75 with a one-space allowance, 96 with two (2.5 gave 99 but broke
    12 paragraphs later than Word, a line Word would not hold; three or more break later still). Word's own limit is
    not one number: about one space on lines of one repeated letter, up to four on ordinary text. Left-aligned, the
    same text breaks as Word's in 118 of 120, so widths agree.
  - The contract: every probed line on Word's page, first lines of each page within ~0.5 pt of Word's but pages 2
    (−1.5 pt) and 6 (+2.2 pt), 13 pages as Word. The form: 1 page as Word.
  - 68 fixtures against Word's renders: one better (`w12_table_last_in_body`, 0.460 → 0.289), none worse.
  - A 68-page justified document opens about 0.4 s slower (7.35 s against 6.95 s headless).
  - Both real documents' saves 0 validator errors; 1770 tests, typecheck, lint. Tests: `justify-squeeze.test.ts`,
    `inline-page-breaks.test.ts` (a final heading saves without the editor's line).
- **Open:** Word's exact allowance; the desktop app and the tablet not yet checked (`verify-list.md`).

### Text box paragraph indents (v1.1.2)

- **What was wrong:** a text box's text lost its paragraph indent (`w:ind` in `w:txbxContent`): the contract's cover
  title and name started 86 px left of Word's.
- **What changed:** the first paragraph's left and first-line (or hanging) indent are read into the box
  (`indentLeft`, `indentFirst` in points, `inlines.ts`), drawn as extra left margin and a first-line indent
  (`textLayoutStyle`, `shape-style.ts`), and written back on every paragraph when the box is written anew
  (`textBoxParagraphs`). The app's box indents all its text alike, so a box whose paragraphs have different indents
  takes the first's (one unchanged since opening is still saved as Word wrote it).
- **Checked:** the contract's cover in the app against Word: title and name within 2 px. An edited box with
  `left 1416, firstLine 708` saved and rendered by Word: same indents as the app. Both documents' saves 0 validator
  errors; 1767 tests, typecheck, lint. Test in `word-text-box.test.ts`.

### Real documents 4 and 5 compared with Word: missing fonts, page breaks in text, empty lines, the document grid (v1.1.1)

- **How:** a 13-page employment contract (cover page, a body inside a cover-page content control, Avenir text) and
  a one-page registration form (Arial Nova Cond, a floating table, a document grid) opened in the app
  (`tools/fidelity-audit.mjs --pages … --max-pages 20`, new option) next to Word's PDF from the VM, page by page;
  each also saved through the app and rendered by Word.
- **What was wrong, and changed:**
  - A font the device lacks was drawn in the browser's default sans, much wider than Word's substitute. Word 365
    draws a missing font in Calibri, or Cambria when the font table calls it roman (tested in the VM: panose and the
    theme play no part). `fontStack` now falls back to Calibri/Carlito or Cambria/Caladea after the named font
    (`word-styles.ts`; the font table's `w:family` is read on open, `fontTableFamilies` in `embedded-fonts.ts`), and a
    paragraph in a font the page cannot draw takes the substitute's single line. Symbol and monospaced fonts keep
    their own fallbacks.
  - Arial Nova Cond (the form's font): Roboto Condensed is within 0.4% of its widths over the form's text (measured
    against Word's PDF; Nimbus Sans Narrow is 6% narrower, Liberation Sans 15% wider). It is its stand-in in the font
    stack (`sans-serif-condensed` on Android) and an optional download (`optional-fonts.ts`, pinned and hashed).
    Arial Narrow falls back to Liberation Sans Narrow / Nimbus Sans Narrow (its metrics). The form now wraps line for
    line as in Word.
  - An empty paragraph was as tall as an 11 pt line whatever its paragraph mark said; Word sizes it by the mark (a
    14 pt mark: 24.6 px). Empty paragraphs carry the mark's size and font (`data-mark-font`, `markFont` in
    `docx-source.ts`, drawn by `word-lead.ts`); saving keeps the mark as Word wrote it. This moved the contract's text
    6 px down, which put its page breaks where Word's are.
  - A page break among a paragraph's text (`<w:br w:type="page"/>` in a run after the text) was dropped on screen,
    so "12." ran on after 11.4 instead of starting a page. The paragraph is cut at the break into pieces with the
    break between them, and saving puts the break back in its paragraph (`pageBreakPieces` / `breakInto` in
    `project.ts`; `inline-page-breaks.test.ts`).
  - A paragraph holding only a page break took no room; Word sets the break on a line of its paragraph, so on a full
    page it starts the next page and leaves a blank one. Pagination gives the break its line (`breakLine`,
    `pages.ts`; the style sheet gives it Normal's line height). The contract now has Word's 13 pages.
  - Text in a text box had the app's new-document line spacing (1.65 lines) instead of the document's Normal, so the
    cover's 28 pt title sat 13 px low; text boxes take Normal's line height from the document's style sheet.
  - Everything was kerned (the browser's default); Word kerns only text whose `w:kern` asks for it. The document
    style sheet sets `font-kerning` from `w:kern` (Word's lines measured in its PDF match unkerned widths).
  - The document grid (`w:docGrid w:type="lines"`) was dropped on save, so Word drew the saved form 16 pt shorter,
    and the app never drew it. Saving keeps the grid's type and character pitch (`gridType`, `charSpace` in the
    section; `doc-grid.test.ts`). The app sets lines on it as Word does (measured in the VM on an 18 pt and a
    15.6 pt grid, 8 to 28 pt text, multiples, at least and exact): a line spaced in multiples is the pitch times the
    multiple, or the text's single line rounded up to whole pitches where taller; at least: its height or the line
    rounded up; exact: unchanged; the text centred in its line; table text only with `adjustLineHeightInTable`
    (read from settings); a paragraph or style with `w:snapToGrid w:val="0"` keeps its own lines (`snapToGrid` read,
    written and drawn). In CSS (`gridLineStyleSheet` in `document/line-lead.ts`, `--word-grid-line` set by each line
    rule); a test page matches Word within 1 pt on every line, tables included.
  - A floating table with no room for text beside it (as wide as the text) was given a float the width of the text,
    which the browser does not clear for the line after it, so the form's "Payment by…" ran under the TOTAL row. It
    now takes a band across the text, as Word leaves text only above and below it (`floatSide`, `table-float.ts`).
- **Checked:** both documents in the app against Word page by page (contract: all 13 pages break as Word's but page
  6, below; the form: rows, lines and the fee table where Word has them); both saves 0 validator errors, Word renders them on the same pages as the originals (the remaining
  pixel differences, sub-pixel justification and 1 px table rows, were there before). 1761 tests, typecheck, lint.
- **Still open** (in `next-todo.md`, Word comparison 2026-11-26): Word squeezes the spaces of a justified line to fit
  one more word (the app only stretches them), so one line of the contract's page 6 goes to page 7; a text box's
  paragraph indent is not drawn (the cover's title starts 86 px left of Word's); spaces in the form's table cells
  are wider in Word (their runs say `w:lang w:eastAsia="ko-KR"`; without it Word's spaces are the font's own, tested
  in the VM).

## 2026-11-24

### Pictures in their line, the Format Picture pane and the mini toolbar's extras (v1.1.0)

- **Pictures among a line's words:** a Word paragraph holding text beside an in-line picture was cut into text /
  picture / text, the picture on a line of its own. Now `aroundPictures` (`project.ts`) keeps such a paragraph whole
  and marks the picture `data-line-picture`, which the editor holds as `linePicture` (`editor/line-picture.ts`): an
  inline atom with every picture attribute, drawn by the picture's own `paintImage` on the text's baseline, selected
  by a click, resized and cropped by its handles. A paragraph of pictures alone (spaces or bookmarks beside them)
  stays as before. The Picture Format tab, the Format Picture pane and the right-click menu take it as a picture
  (`selectedObject`, `isPictureNode`; the tab's commands now use `updateObject`); Wrap Text moves it out of the line
  into a placed picture just before its paragraph (`lineToPlaced`), where it showed. Saving writes it as the
  paragraph's `wp:inline` drawing (`inlines.ts`). Inserting a picture while the caret is among words puts it at the
  caret, as Word does (`image-fit.ts`). Line numbering does not count it again (its line is a text line).
  Checked: `w16_pictures_among_text` in the app matches Word (VM) line for line (each picture line about 1 px taller,
  the stand-in font's descent); a picture made in the app saves with its crop and brightness, 0 validator errors,
  Word draws it in its line, and it reopens in its line. Tests: `line-picture.test.ts`, `pictures-among-text.test.ts`.
- **Format Picture pane (U36):** `components/format-picture-pane.tsx`, Word's four tabs: Fill & Line (the border),
  Effects (shadow, reflection, glow, soft edges, 3-D, artistic effects), Layout & Properties (alt text) and Picture:
  Corrections and Color (sliders with spin boxes, Reset), Transparency, and Crop (picture position: width, height,
  offset X and Y; crop position: width, height, left, top, in cm; `editor/picture-crop-fields.ts`, tested). Opened
  from the picture's right-click menu (Format Picture...), the Picture Styles launcher and the "… Options" rows of
  Corrections, Color, Artistic Effects and Transparency. One format pane shows at a time; on a phone it is a bottom
  sheet whose sliders follow a finger. Not done: Sharpen/Soften (no such picture attribute yet).
- **Mini toolbar (U35):** Format Painter and Styles (the Styles gallery's menu, its list scrolling with the commands
  kept in view) on the first row; Line and Paragraph Spacing and New Comment (the Review tab's comment box) on the
  second. Checked in light and dark: every menu stays on screen without a sideways scroll.

### Chart line widths and line numbers on objects' lines (v1.0.8)

- **Chart lines:** widths Word keeps in points (2.25 pt series lines, 0.75 pt gridlines and borders, a Format pane
  width) were drawn as that many pixels, a quarter thin. `chart-spec.ts` now draws them ×4/3 (`ptPx` in `partLine`,
  `seriesPaint`, the legend's and radar's lines); the saved file is unchanged. Test in `chart-spec.test.ts`.
  Checked in Word (VM): a 2.25 pt series line is 3.0 px at 96 dpi; the app draws 3 px (was 2.25).
- **Line numbers:** Word numbers the line holding an in-line picture, chart or 3D model; Inkspire skipped them, so the
  following lines counted short. `collectLineNumbers` (`pages.ts`) counts each in-line object (not floating ones, not
  text boxes) as a line, its number placed in the editor at the object's foot (its baseline), as Word draws it.
  Checked: text, a picture, text, a chart, text numbers 1–6 in the app and in Word (VM), picture 3 and chart 5 at
  their feet; the saved file has 0 validator errors.

### Read Mode page turn: smooth in long books, text through the fold, dark text fixed (v1.0.7)

- **How it was measured:** headless Chrome as a phone (412 px, touch), CPU slowed 4x, a 740-page book (3,000 Urdu
  and English paragraphs, lists, tables), arrow-key turns, Long Animation Frame records and traces.
- **B19, the slow frame after a turn (and slow frames during it):** the editor's DOM selection stayed in the hidden
  97,500-element editor while reading; with it there, every frame that changed anything did ~200 ms (4x) of selection
  work on the hidden document. Read Mode now clears a DOM selection inside the editor when it opens and whenever one
  lands there (the editor keeps its own selection) (`read-mode.tsx`).
- **The turning page:** the copy of the whole book on the stage was walked through at every frame of a turn (PrePaint,
  ~100 ms a frame at 4x), and scrolling it repainted it. The copy is now only the turning page (`pageCopy` in
  `read-curl.ts`): the read body's blocks on that page, the first one placed on the same column and as far down as in
  the read view (empty columns and a spacer ahead of it), so lines break at the same places. It scrolls on the
  graphics card (no scrollbar instead of a hidden overflow). Checked: the copy over the real page is pixel-identical
  at 12 pages from the first to the last, on a phone (one column) and a desktop (two columns), light and dark.
- **B16, text through the back of the fold:** a second copy of the page, at 14%, in the mirrored flap, so the page's
  own text shows reversed on its back.
- **Result (4x slower CPU):** a turn had 5 to 9 long frames (about 1 s in all); now one of about 135 ms at its start
  (building the page copy; ~25 ms at full speed) and none after it. At full speed most turns have no long frame.
- **Feature hints' check every half second** looked through the whole page once per hint and with a slow selector
  (~27 ms each time in the long book); now one look for every named control, the busy check only when a hint is due,
  the phone panes found by class, and nothing at all once every hint is dismissed (~7 ms) (`feature-hint.tsx`).
- **Found on the way:** in dark mode Read Mode's text was the editor's near-black (#1c1c1c) on the dark page: the read
  body took `.page-editor`'s colour. It now takes the page colour's text (`index.css`).
- Typecheck and 1745 tests pass. Still to check on the Pixel with the Urdu novel (`verify-list.md`).

### Spreadsheet size kept, Font and Paragraph on a phone (v1.0.6)

- **What was wrong (sheet):** an Excel Spreadsheet reopened with only the rows and columns that held text; empty
  ones added before saving were lost (Word keeps the sheet's visible area). The reader now takes the workbook's
  `oleSize` (Excel's visible area of an embedded sheet), else the worksheet's `dimension`, never less than the cells
  in use; the app's own workbook now writes `oleSize` (`sheet-object.ts`; test in `sheet-object.test.ts`).
- **Checked:** a 5 by 4 sheet with two filled cells saved from the app: 0 validator errors; Word in the VM opens and
  re-saves it, and Word's re-save reopens as the same 5 by 4 grid; Excel in the VM opens the workbook with its cells.
  Note: a workbook Excel saves on its own (not embedded) drops `oleSize`; its `dimension` is then the used cells.
- **What was missing (A7):** on a phone Font and Paragraph kept Word's desktop layout scaled to 83–85%. `WordDialog`
  takes `phoneLayout`: on a phone the dialog is the window's width at full size and its height follows its content
  (`.word-dialog.is-phone`). Font already fits that width; Paragraph puts Special / By and Line spacing / At under
  the indents and spacing, Collapsed by default under Outline level (`index.css`).
- **Found on the way:** on any touch screen (phone and tablet) the Font, Font style and Size lists highlighted two
  rows: the touch rule giving list options 40 px stretched the 18 px rows the list places itself. Their rows are now
  28 px on touch and keep that height (`font-dialog.tsx`, `index.css`).
- **Checked:** both dialogs, every tab, emulated phone (412 px, touch) in light and dark: nothing past the edge, no
  sideways scroll, not scaled; on the desktop both open as before (480 and 468 px, not scaled). Typecheck and
  1745 tests pass. Still to check on the Pixel (`verify-list.md`).

## 2026-11-20

### Phone checks on 1.0.4, plain new tables (v1.0.5)

- **Checked on the Pixel (1.0.4):** the tab row opens with Home in sight; the folded Unsaved Documents strip rests
  above the ribbon; no feature hint over the open sheet; a tapped spelling suggestion replaces the word; the
  embedded-font document draws in its font; Bold, crop and a table reopen after a save.
- **What was wrong:** a table from Insert > Table (grid or Insert Table…) was made with a header row, drawn bold on
  grey, but saved as plain rows, so it changed on reopening. Tables are now inserted with plain rows, as Word's
  Insert Table makes them (`insert-tab.tsx`, `table-insert.ts`; test in `table-insert.test.ts`). The saved file is
  unchanged.
- **Flatpak version label:** `flatpak list` showed 0.10.0 for the 1.0.5 Flatpak, because the metainfo's release list
  had stopped at 0.10.0. The releases since are added, and a test (`release-notes.test.ts`) checks its newest entry
  is the version being built.

### Linux desktop app checks

- **How:** the Tauri release build on a private Xvfb with an isolated home, driven with XTEST. With the window made
  opaque for the check (a `--config` override at build time, not committed) WebKitGTK paints; the shipped transparent
  window still paints nothing there, and a second window (opened from a document) is transparent and stays black.
- **Checked:** open through the system file dialog, type, save (0 validator errors), reopen from Recent; a 3-line drop
  cap; a line holding a taller font (single and double spacing, the cursor on the letters); continuous line numbers
  with a table and a comment; dragging a table by its move handle at 150%; Table Properties from the right-click;
  Excel Spreadsheet insert, type, Add Row / Add Column, save and reopen; Recent's dates (today a time, this year a day
  and month, before a full date).
- **What was wrong:**
  - Enter at the end of a drop-capped paragraph gave the new paragraph a drop cap too. The drop cap stays with its
    paragraph now, as in Word (`block-format.ts`: the drop cap attributes are not kept on a split).
  - A right-click low in the window opened the table/object menu at the click and ran it off the bottom of the
    window, leaving Table Properties out of reach. It now moves up (or left) to stay whole, with the text menu's
    placement (`object-context-menu.tsx`).
- **Noted, not fixed:** a reopened Excel Spreadsheet shows only the cells in use (empty rows and columns added before
  saving are not kept).

### Pixel checks, CI lint (v1.0.2)

- **Checked on the Pixel 11 Pro XL (1.0.1–1.0.2):** What's New after the update; Google Fonts download in the
  phone layout (Lato fetched and drawn); the spelling menu by long press below the handles; no keyboard over a
  selected picture or 3D model; resize and crop following the finger; typing (the ribbon above the keyboard), Bold,
  a 3×2 table and typing in it; Save; Print hands the page to Android's print service (cancelled there); Undo;
  a 3D model inserted from Insert's overflow menu turns through a whole slow drag.
- **Also found there (1.0.3):** the phone's tab row could open scrolled past Home, the selected tab out of sight; the
  selected tab is now scrolled into view (`ribbon.tsx`, `visibleScroll`). Noted, not fixed: when the FONTS bar
  appears after a save it pushes the page down and a table's floating handles stay put until the next redraw.
- **What was wrong:**
  - CI's lint failed on Prettier: 42 files had drifted. Formatted; `src/index.css` (its line rules are compared as
    written by `line-lead.test.ts`) and the generated `symbol-names.json` are in `.prettierignore`.
  - The collapsed Unsaved Documents strip, a sheet fixed to the bottom on a phone, covered the bottom ribbon; it now
    rests above the ribbon and status bar, measured as they change (`recovery-dialog.tsx`).
  - A feature hint showed over an open phone sheet (Unsaved Documents); hints now wait while a phone's task pane
    sheet is open (`feature-hint.tsx`).

### Version 1.0.1

- The version chosen for Inkspire 1.0 (it builds for the Windows MSI, which a pre-release tag such as `-rc.1` does
  not). Release notes in the app; Android versionCode 1000001. The last tablet check passed: a turned 3D model
  reopens as it was left. Open from `V1_SCOPE.md`: the 20-document comparison and the phone and desktop checks.

### Tablet checks on the OnePlus Pad (v0.12.1)

- **Checked on the Pad (0.12.0):** Google Fonts download (Lato fetched, text redrawn, kept after a restart),
  embedded fonts (Segoe Print with Word's line height), mixed text sizes, picture resize and crop following the
  finger without scrolling, the 3D Models library's four categories with pictures and a model turned by a finger,
  feature hints in place.
- **What was wrong (found there):**
  - No way to get spelling suggestions on a touch screen: suggestions had moved to the long-press menu (2026-11-15),
    then a long press on touch stopped opening that menu (v0.9.1). Now a long press on a red-underlined word opens the
    spelling items alone (no menu search box); elsewhere Android's bar stays (`text-context-menu.tsx`).
  - Editing a paragraph dropped the line placement of the paragraph just before it (`word-lead.ts`: `find(a, b)` also
    returned the decorations that only touch the range, which were removed and not redrawn), so a line with a big word
    collapsed onto the line above.
  - Selecting a picture, shape or 3D model on a touch screen brought up the keyboard over half the page; the editor is
    `inputmode="none"` while an object is selected on a phone or tablet (`editor/object-keyboard.ts`).
  - The Open page told touch users to hover; it says "Tap the pin next to a file" there.
  - **Turning a 3D model (asked for after the check):** a drag on a model went to three.js's OrbitControls, which
    turned the camera (not saved) and which the browser took back for scrolling after about a second, so a turn
    stopped. Now the orbit control is off and detached; a drag anywhere on a selected model turns the model itself
    (yaw and pitch, saved), with the pointer captured and `touch-action: none` only while the model is selected; a
    flick glides on and settles. On a touch screen the first tap selects it and a swipe over an unselected model
    scrolls the page; a mouse turns it at once (`three-d-viewer.ts`). Checked in headless Chrome with touch
    pointers: no turn before selection, a 2.5-second drag turns it the whole way, a flick glides and saves. On the Pad
    (2026-11-20): a 4-second drag keeps turning it throughout, a flick glides and settles, a swipe over an
    unselected model leaves it as it was; selecting it leaves the keyboard down. Also confirmed there: the spelling
    menu by long press (no search box) and the big-word line keeping its height after the fix below it.
  - The touch spelling menu opened at the finger, under Android's selection handles, which covered its first
    suggestion; it now opens below the word and the handles.
- **Tests:** `editor/word-lead.test.ts` (fails without the fix), keyboard mode; all 1740 pass.

### Documents in their own fonts (v0.12.0)

- **What was wrong:** a document in a font this device lacks was drawn in a fallback with other widths, so its
  lines and pages broke differently from Word. Only six same-width stand-ins (Carlito for Calibri …) were offered;
  free fonts such as Lato or Open Sans, and fonts Word embedded in the file, were not used. A save dropped the
  embedded fonts' parts.
- **Fix:** `web-fonts.ts` matches a missing font against a bundled Google Fonts list (1961 families), including
  Word's weight-named families ("Lato Light" → Lato 300 registered as the name's regular), and on the person's
  Download fetches its faces from Google Fonts into IndexedDB and registers them under the document's name.
  `missing-fonts.ts` builds the message bar's offer from the fonts the text is actually drawn in: Google Fonts,
  the same-width stand-ins, Microsoft's Aptos page, or "shown in a similar font" for commercial ones.
  `docx/embedded-fonts.ts` un-obfuscates `word/fonts/*.odttf` (ECMA-376 17.8.1) and shows the document in them while
  it is open; the parts are kept on save (obfuscatedFont is a passthrough type). `docx/font-metrics.ts` reads an
  embedded font's Windows ascent, descent and leading for Word's single line. A style's line multiple is now
  `calc(var(--word-single-line) × n)`, so a paragraph all in another font takes that font's line, as Word does.
  Options > Fonts lists downloaded fonts with Remove. CSP allows fonts.googleapis.com and fonts.gstatic.com.
- **Checked:** Word in the VM saved a document with Segoe Print embedded; Inkspire decodes all four faces into valid
  TrueType, draws the text in them with Word's line breaks, and its save keeps the fonts (Word renders it the same,
  validator 0 errors). A mock document in Lato Light and Playfair Display: the bar offers both, Download fetches
  and draws them. Word comparison over 67 fixtures: mean unchanged (0.104), no file worse. Tests:
  `embedded-fonts.test.ts`, `missing-fonts.test.ts`.

### Charts take the document's theme colours

- **What was wrong:** a Word chart's series that refer to the theme's colours (`a:schemeClr accent1` …, how Word
  makes every chart) were drawn in the app's default palette: a chart from a 2023 Office document showed blue, orange
  and grey where Word draws dark teal, orange and green.
- **What changed:** `chart-xml.ts`: `readChartSpace` takes the document's theme colours (`themed` resolves
  `schemeClr` with its lumMod / lumOff / tint / shade through `shape-import.ts` `colorOf`); a series without a colour
  of its own takes the theme's next accent, as Word's colourful palette. `inlines.ts` passes the theme.
- **Tests:** `chart-docx.test.ts` (accents, a darkened accent, a series without a colour, no theme).
- **Checked against Word (VM):** the real document's line chart now has Word's three colours.
- **Open:** chart line widths are taken as pixels where Word means points, so lines are a quarter thinner than
  Word's (2.25 px for 2.25 pt). (Fixed 2026-11-24, v1.0.8.)

### Line numbers: not in tables, and once per line

- **What was wrong:** with line numbering on, a table's lines were numbered inside its cells and counted, where Word
  leaves tables out; and a line made of several pieces (runs around a comment's mark, a misspelling) could get a
  number per piece, drawn on top of each other (a real document: page 2 showed 19, 18, 17 stacked).
- **What changed:** `editor/pages.ts`: `collectLineNumbers` skips tables as it skips text boxes; `lineRectsOf` takes
  one rect per line: pieces in the same column of the block (its own fragments) that overlap vertically are one
  line, so two columns side by side still count apart.
- **Tests:** `pages.test.ts` (`lineRectsOf`: pieces, two columns, a taller run).
- **Checked against Word (VM):** the document now numbers 1–21 in order, as Word does around its table.
- **Open:** Word also numbers the line holding an in-line picture, chart or 3D model (it reaches 24 on that
  document); Inkspire draws those as blocks and does not number them. (Fixed 2026-11-24, v1.0.8.)

### Lists numbered by their paragraph style

- **What was wrong:** a paragraph numbered only by its style (Word's List Paragraph with `w:numPr`, common in real
  documents) opened as plain text: a contract's dash list showed no dashes. Saving was fine only by luck; a
  paragraph whose style numbers it but which turns numbering off (`numId 0`) lost that, so Word gave it the
  style's bullet.
- **What changed:** `model.ts` `styleNumbering` / `applyStyleNumbering` (run when a document is read): such a paragraph
  takes its style's numbering, its level from the style or the numbering level linked to the style, marked
  `fromStyle`. `project.ts`: an item still in its style's list at the same level saves without its own `w:numPr`, as
  written; a paragraph that is not a list item but whose style numbers it saves with `numId 0`. `wml-write.ts`
  leaves `fromStyle` numbering to the style.
- **Tests:** `list-from-style.test.ts`; fixture `cases/w18_list_from_style.docx` (dash items, a deeper item, an item
  with numbering off, numbered steps).
- **Checked in Word (VM):** the fixture and a real contract with such lists, saved through Inkspire, render as their
  originals; both validate (Open XML SDK, 0 errors). The contract shows its dashes in Inkspire.

### Feature hints (v0.11.0)

- **What:** small hints that introduce Inkspire's special features, as Word's teaching callouts do: a blue bubble
  pointing at the feature's control, titled "New: …". The features: Read Mode, Focus, Immersive Reader, Dictate,
  Editor, Translate, AI Summarize and Rewrite, Mail Merge, 3D Models. Everyday commands get none.
- **How it behaves:** one at a time, only while its control is on screen (so in the tab where the feature lives), not
  while a dialog, menu or File is open, and not before the first-run setup is done. The first comes after 20 s; after
  one is dismissed the next waits 2 minutes. A tap on the hint, or using the feature, dismisses it for good. On by
  default; File > Options > General has "Show hints about new features" and "Show hints again".
- **Where:** `lib/feature-hints.ts` (the list, `nextHint`, the stored state), `components/feature-hint.tsx`,
  `index.css` (`.feature-hint`), the Options page in `backstage/views.tsx`. A new special feature adds its hint to
  `FEATURE_HINTS`.
- **Tests:** `feature-hint.test.tsx` (6). Release notes for 0.11.0.
- **Checked:** in headless Chrome, light and dark: after the setup the View tab shows "New: Read Mode" under Read Mode.
  Not yet seen in the desktop app or on a phone (verify list).

### Word comparison re-run: default tab stops, and the font when none is named

- **What was wrong:**
  - A tab with no custom stop ahead of it was always half an inch wide, wherever it started. Word moves it to the
    next half-inch mark from the margin (its default stops), so text after a tab sat up to half an inch off
    (`f01`: "after-tab" at 3.74 in, Word 3.5 in). This was so since the first version.
  - A document whose styles name no font (no `w:rFonts` in the defaults, no theme) was drawn in the editor's own
    sans font. Word draws it in Times New Roman, its built-in fallback. (A file with no styles part keeps Aptos,
    checked in Word on 2026-11-14.)
- **What changed:** `editor/tab-stops.ts` `resolveStop`: past the last custom stop, the next multiple of the default
  interval (0.5 in) from the margin. `document/docx/wml-read.ts`: such defaults draw in Times New Roman
  (`wordDefaults`, so the file saves as it was).
- **Tool (local):** `tools/fidelity-audit.mjs --pages` scrolls each page into view in the app's scroller first; pages below
  it were captured as the status bar or blank (f15's landscape pages).
- **Tests:** `tab-stops.test.ts` (new).
- **Checked in Word (VM):** every fixture rendered by Word and captured in Inkspire. Mean layout difference
  (8 px cells that hold ink on one side only) 0.189 → 0.104 over 67 files: 30 files went to 0 and none got worse.
  "after-tab" in `f01` now at 3.50 in, as in Word. Word opens all 74 saves and each renders as the original.
- **Still different:** see next-todo (Word comparison 2026-11-20).

### A document opened in columns is laid out in its columns

- **What was wrong:** a document whose section has equal columns (two columns throughout) opened with its pages
  holding about twice Word's text: the first column ran on through the page's end onto the next page and the
  document had 3 pages where Word has 5. The paginator measured the blocks before the editor took its columns, at
  the full text width, and kept those heights: nothing measured them again once the editor was in columns.
- **What changed:** `editor/pages.ts`: when a layout puts the editor into columns, or out of them, or between equal and
  unequal ones, the measured heights are dropped and the pages laid out again.
- **Checked in Word (VM):** two columns throughout, 100 paragraphs with three footnotes: every page starts with the
  paragraph Word's does (the fifth one paragraph earlier) and each note is on its reference's page, as in Word. The
  fixtures draw as before.
- **Footnotes in unequal columns:** checked on the same document in a 2 in and a 4 in column: each note is on the page
  of its reference (the open item in next-todo no longer holds). The pages hold a little less than Word's (page 4
  starts at P73, Word P76), so the third note is a page later: unequal columns are laid out block by block and a
  paragraph is not split between columns, where Word splits it.
- **Open:** a paragraph split between unequal columns. No unit test (needs a browser's layout). Not looked at in the
  desktop app or on Android.

### A table row breaks before a line whose extra space does not fit

- **What was wrong:** a row broken across pages measured each line of its cells by its letters only, so a line under
  a multiple of lines seemed as short as its text and the row was cut a line late: a triple-spaced cell put 17 lines on
  a page where Word puts 16.
- **Measured in Word (VM):** a one-cell table of 30 triple-spaced Calibri 11 pt lines with 10, 14.5, 20 and 30 pt left
  after 16 of them: Word puts 16 lines on the page every time. Inside a table the whole line, its extra space
  included, must fit (in the body the text alone must, see 2026-11-19).
- **What changed:** `editor/pages.ts` `rowCellLines`: a line reaches down to where the next line of its paragraph
  starts, or to its paragraph's foot (with the padding that gives a trimmed paragraph Word's line back).
- **Checked in Word (VM):** the four tables break as Word's (were a line late in three), page 2's first line at
  75.8 pt (Word 75.0). Long tables at 1.08 lines with 8 pt after, two columns at 1.15, six rows of single lines and
  double spacing: the same pages as before and as many as Word's (the double one starts its second page a paragraph
  earlier than Word, as before: a paragraph wraps into one more line with Carlito). The fixtures draw as before.
- **Open:** no unit test (the measure needs a browser's layout). Not looked at in the desktop app or on Android.

## 2026-11-19

### A picture in an exactly spaced line is cut as Word cuts it

- **What was wrong:** a picture alone in a paragraph with exact line spacing showed whole, its line as tall as the
  picture. Word keeps the line exact: in a 15 pt line a 72 pt picture shows only its bottom 12 pt.
- **Measured in Word (VM):** a 72 pt picture (blue top, red bottom) alone in paragraphs at exact 15, 50 and 100 pt:
  the line keeps its height, the picture's bottom on the line's baseline (80% down), what rises above the line's top
  cut off (15 pt: the bottom 12 pt; 50 pt: the bottom 40 pt; 100 pt: all of it, 8 pt below the line's top).
- **What changed:** `docx/word-styles.ts` `pictureLineSpace` gives an exact line's height, written as the fifth value
  of the picture's `data-line-space` (`docx/project.ts`); `editor/objects.ts` `lineRoom` gives the line (`exact`) and
  how far the picture moves down (`lift`), and the picture's box becomes a block of the line's height with the picture
  moved and cut at its top (`clip-path`). A block, as an inline box added the font's descent below the line.
- **Checked in Word (VM):** the three lines and the text after them within one 96-dpi pixel (0.8 pt) of Word's (were
  57 pt off for the 15 pt line). The fixtures draw as before.
- **Tests:** `docx/cover-layout.test.ts` (`lineRoom` for the three lines, the exact height read from a paragraph).
- **Open:** a picture among text in an exact line (it stands on its own line, see the entry below). Not looked at in
  the desktop app or on Android.

### A picture among a paragraph's text is saved back inside its paragraph

- **What was wrong:** the editor's pictures are blocks, so a Word paragraph with an in-line picture among its text
  ("text [picture] text") was cut by the editor's parser: the text after the picture became a new paragraph without
  the paragraph's properties (spacing, style, numbering), and saving wrote it so. In Word the saved file showed two
  paragraphs where there had been one. A numbered item that opened with its picture lost the picture out of the list.
- **What changed:** `docx/project.ts` `aroundPictures`: opening cuts such a paragraph itself, around each in-line
  picture, every piece keeping the paragraph's attributes and anchor, marked `data-docx-part` (`before`, `between`,
  `next`); a list item whose text starts after its picture opens with the blank paragraph a list item needs.
  `editor/docx-source.ts`: the `docxPart` attribute (not copied on Enter). Saving (`joinPiece`, in the body and in
  lists) joins `between` and `next` pieces back into the paragraph before them, or into the picture that opened it
  (keeping its numbering). `index.css`: no paragraph spacing between the pieces and the first-line indent only on
  the first. `DOCX_ROUNDTRIP.md` lists it. The pictures still show on lines of their own in Inkspire (agreed: keep
  pictures as blocks for now).
- **Checked in Word (VM):** a file with a picture first, last, two in one paragraph, in two numbered items and in a
  spaced, first-line-indented paragraph, and the picture file from the line comparison: saved through Inkspire (opened
  as the app opens Word files), each renders pixel-identical to the original in Word; 0 validator errors. The fixtures
  draw as before; the fidelity audit finds nothing in the new file.
- **Tests:** `docx/pictures-among-text.test.ts` on the new fixture `cases/w16_pictures_among_text.docx` (Word's
  verdict in `results/`).
- **Open:** in Inkspire the pictures still stand on lines of their own (Word draws them in the line, on the baseline,
  a multiple's extra below: measured, see next-todo); a heading cut around a picture is saved whole too but not
  checked; shapes and charts in line among text are not cut (they open as before). A picture in an exactly spaced
  paragraph: Word shows only what fits the line, Inkspire all of it. Not looked at in the desktop app or on Android.

### A line holding a taller font is as tall as that font's line

- **What was wrong:** a paragraph whose runs were all one size but in several fonts took no font's line: its lines
  were the paragraph style's single line. A Segoe UI word in Calibri text left its line 13.42 pt high (Word 14.76),
  and a paragraph of Segoe UI or Arial runs over a Calibri style drew every line at Calibri's height (up to 2.6 pt
  off per line at double spacing).
- **Measured in Word (VM):** Calibri text with a Segoe UI word and with an Arial word, Segoe UI text with a Calibri
  word, Arial with Segoe UI, Times New Roman with Calibri, each at single and double spacing. Word's line is the
  tallest font's single line times the multiple (a shorter font changes nothing), the text where the highest-rising
  font's ascent puts it: the same rule as for mixed sizes.
- **What changed:** `editor/word-lead.ts` `leadOf`: runs in more than one font mark the paragraph `data-word-mixed`,
  as runs of different sizes already did, so each run is placed with its own font's single line.
- **Checked in Word (VM):** the ten paragraphs: worst 0.8 pt, mean 0.3 (were 2.6 and 0.85); each line's total height
  within 0.2 pt (the split between above and below the text follows the stand-in fonts here: Adwaita Sans for Segoe
  UI, Carlito, Liberation). The authored fixtures, a six-page Calibri document and two real documents (Avenir and
  Arial Nova): every line where it was.
- **Tests:** `docx/word-comparison.test.ts`.
- **Open:** not looked at in the desktop app or on Android.

### A line under a multiple stays on the page when its text fits

- **What was wrong:** Inkspire moved a line to the next page unless the whole line, the multiple's extra space
  included, fitted above the bottom margin. Word keeps the line when its text (its single line) fits and lets the
  extra, which it draws below the text, run past the margin. A double-spaced or triple-spaced page could end a line
  early in Inkspire (open in the 2026-11-19 entry below, for mixed sizes and for lines of one size).
- **Measured in Word (VM):** 30 triple-spaced Calibri 11 pt lines (40.29 pt apart, single line 13.43 pt), as separate
  paragraphs and as one paragraph of line breaks without widow control, with 10, 14.5, 20 and 30 pt left on the page
  after 16 lines: Word keeps a 17th line with 14.5, 20 and 30 pt left and moves it on with 10. In a double-spaced Times
  New Roman 12 pt document Word moved the line whose text would reach 0.6 pt past the margin: the text must fit, with
  no rounding slack.
- **What changed:** `editor/page-breaking.ts`: `lineSpill` (the part of a line below its text under a multiple), and
  `linesOnPage` and `overrunsFoot` let it run past the foot; `slackOf` gives such a line 0.25 px of slack instead of
  the usual 1 px. `editor/pages.ts`: each measured line of a paragraph under a multiple (`--word-lines`) carries its
  `extra`, cached with the lines; `placeLines` passes it to `place` as spill, so the page's gap is shortened by what ran
  past (the next page starts at its top margin). A paragraph with an inline object (`data-word-tall`, browser
  placement, extra split above and below) gets none.
- **Checked in Word (VM):** the eight triple-spaced files break as Word does (were all one line early); the kept line
  1.5 pt above Word's (earlier lines' rounding), page 2's first line at 75.0 pt in both. Four generated six-to-eight
  page documents (Calibri 1.08 lines with 8 pt after, Arial 1.15 with 10 pt after, Calibri 12 pt at 1.5, Times New
  Roman 12 pt at 2): every page starts as before; 1.08 and 1.15 as in Word. The 1.5 and double ones differ from Word
  at a page where Inkspire's text wraps a line longer (fonts: Carlito and Liberation Serif here), as before. The
  authored fixtures' page breaks are unchanged.
- **Tests:** `editor/page-breaking.test.ts` (Word's four cases, the Times line moved on, the slack).
- **Open:** lines in a table cell broken across pages (`splitRow`) still count the whole line. Not looked at in the
  desktop app or on Android.

### Lines mixing text sizes are placed as Word places them

- **What was wrong:** a paragraph whose text has several sizes kept the browser's placement: CSS splits a multiple's
  extra space above and below each run, where Word keeps the text where a single line has it and puts all the extra
  below. A 24 pt word in 12 pt text at double spacing put its line's text 12.6 pt lower than Word's and the next line
  6.7 pt higher (`mixed` test file below, worst 12.6–14.1 pt, mean 2.9 pt over Arial, Aptos and Calibri).
- **Measured in Word (VM):** paragraphs at 1, 1.16, 1.5 and 2 lines with a 24 pt, a 20 pt and an 8 pt word, on one
  line and over line breaks, in Arial, Aptos and Calibri; and `combined`'s mixed paragraph without Arial, without bold
  and italic, without its tab and without its mark's formatting. Word's line: the tallest run's single line (in its own
  font) times the multiple, the baseline where that run's single line has it, the extra all below; a run in another
  font has that font's single line.
- **What changed:** `editor/word-lead.ts` marks such paragraphs `data-word-mixed` and puts each piece of text in a
  `.word-lead-run` (with its font's `--word-single-line`), and an empty one after each line break (a break alone on
  its line gave the line no height). `line-lead.ts` `multipleLineVars` (written with every multiple by
  `word-styles.ts` and `editor/line-height.ts`; `ruleLineHeight` writes the exact and at-least counterparts):
  `--word-lines` and the paragraph's strut, none under a multiple. `index.css`: each run's box is its own line,
  lowered by its extra above and its text drawn back up (`position: relative`), so the line box gets the extra below;
  a tab's 1 em box is left out of the line. `editor/pages.ts` `measureLines`: text of another size on the same line is
  no longer taken for a line of its own (it is gathered while its middle is above the line's foot), lines are measured
  from their runs' box tops, and the last line is as tall as its tallest run's line.
- **Checked in Word (VM):** the `mixed` file in three fonts: line gaps within a page worst 0.7–1.3 pt, mean 0.3–0.5
  (were 12.6–14.1 and 2.9). `combined`: the text after the mixed paragraph 1.1 pt closer to Word (`bullet one` −0.1 pt,
  was +1.0), the last page's footnote −0.1 (was +1.8). `f01` lines 0.3 pt closer. Every other authored fixture draws
  as before (page images compared). Typing in a mixed line keeps the cursor on the letters.
- **Tests:** `docx/word-comparison.test.ts` (the variables, the CSS, the runs and the box after a break),
  `line-lead.test.ts`.
- **Open:** Word fits a line on a page when its single line fits and lets the multiple's extra run past the bottom
  margin (an Aptos 24 pt line at double spacing kept with 11.7 pt below the margin); Inkspire counts the whole line,
  so a double-spaced paragraph at a page's foot can go to the next page earlier than in Word (also for lines of one
  size, not checked). The baseline is up to 1.3 pt off where the browser's rounded font metrics differ from Word's.
  A line with an inline picture keeps the browser's placement. Not looked at in the desktop app or on Android
  (verify list).

### A table of contents from the gallery ends with Word's blank line

- **What was wrong:** a table inserted from References > Table of Contents (or Insert > Table of Contents) closed its
  field in its last entry, so the text below sat a line higher than under a table Word inserts.
- **Measured in Word (VM):** Automatic Table 1 and 2, inserted through Word's building blocks and saved: the field
  ends in an empty Normal paragraph of its own inside the content control, drawn as a blank line. The Custom Table of
  Contents (`TablesOfContents.Add`) has no such paragraph.
- **What changed:** `editor/toc.ts` `TocSettings.endLine`; the two gallery buttons (`ribbon/references-tab.tsx`,
  `ribbon/insert-tab.tsx`) insert with it, so the table is drawn with the blank line and saved with the field end in
  its own paragraph. The Custom dialog is unchanged.
- **Checked in Word (VM):** Inkspire's save passes the Open XML validator; Word draws it with the blank line, the last
  entry to the next heading 62.44 pt in Word and 61.90 in Inkspire. Word's own gallery file opened in Inkspire:
  56.87 pt (Word 56.77).
- **Tests:** `docx/toc.test.ts` (inserted with the end line, saved as an empty Normal paragraph with the field end).

### A table of contents' closing line takes its own style

- **What was wrong:** when Word closes a TOC field in a paragraph of its own, Inkspire drew that empty line in Normal
  whatever its style, and an updated table wrote it back without its style. A closing line in a larger style or with
  more space after left the text below too high.
- **What changed:** `docx/toc.ts` reads the closing paragraph's style (`endStyle`) and writes it back on the field's
  closing paragraph after an update; `docx/project.ts` passes it as `data-toc-end-style`; `editor/toc.ts` keeps it as
  an attribute and draws `p.toc-end-line` with `data-word-style`, so the document's style sheet gives it the style's
  font, spacing and line.
- **Checked in Word (VM):** `f12` with its closing line in a 20 pt style with 48 pt after: Word moves the next line
  down 51.24 pt from the Normal one, Inkspire 51.32 (it did not move before); `f12` itself unchanged.
- **Tests:** `docx/toc.test.ts` (read, drawn in the style, Normal without one, kept after an update).
- **Open:** a closing line in a heading style is drawn as a paragraph, so heading-only rules (on `h1`–`h6`) do not
  reach it.

## 2026-11-17

### "At least" line spacing is at least the text's line; exact lines stay exact with larger runs

- **What was wrong:** an at-least line height was drawn as an exact one: "at least 12 pt" under 12 pt Aptos gave
  12 pt lines where Word gives 14.64 (the font's single line), so the lines overlapped; a 20 pt word in such a line
  got 15 pt (Word 24.45). An exact line stretched when a run was larger (18 pt became 21).
- **Measured in Word (VM):** Aptos 12 pt paragraphs with a 20 pt word, an 8 pt word, a Times New Roman word, a Segoe
  UI word and a 20 pt paragraph mark, at single, 1.16, double, exactly 18 pt and at least 12 pt. Exact: 18 pt
  whatever the runs. At least: the larger of the height and each run's own line. A multiple: the tallest run's
  single line times the multiple, plus how far the highest ascent and lowest descent of the line's fonts reach past
  that line, the baseline at the highest ascent and all the extra below. The paragraph mark's size does not count.
- **What changed:** `line-lead.ts` `ruleLineHeight`, used by the editor's paragraph attribute (`editor/block-format.ts`)
  and Word styles (`word-styles.ts`): exact sets the runs' line height to 0 (`--word-run-line`), at least is
  `max(height, the font's single line)` with each run at its own; a multiple resets it (`line-height.ts`).
  `index.css` applies `--word-run-line` to runs without specificity, so a widget's own line height wins.
- **Checked:** the Word file above: exact and at-least lines within 0.05 pt of Word's in every case (were up to
  9.5 pt off); single, 1.16 and double unchanged (within 0.06 pt); `combined`, `f05`, `f06` unchanged.
- **Tests:** `docx/word-comparison.test.ts`.
- **Open:** a line mixing sizes under a multiple keeps the browser's place: the browser centres the line where Word
  puts the extra below, 0.6–1.5 pt at 1.16 lines and up to 12 pt at double (CSS cannot give a run's line box its
  extra on one side without knowing the lines). A run in a taller font (Segoe UI, not installed on the Linux host)
  does not raise its line (1.7 pt at single).

### A Symbol bullet's line is as tall as Word's; contextual spacing in tables follows Word

- **What was wrong:** bullet lists were about 1 pt a line shorter than Word's (`f04`: 16.8 pt apart, Word 17.76).
  Word makes a line as tall as its tallest font rises, and Symbol's bullet rises 0.067 em above Aptos; Inkspire draws
  the bullet as "•" in the text's font. Separately, a contextual-spacing paragraph (List Paragraph) lost its space
  before and after at every table cell's top and foot, so `combined`'s last row was 18.5 pt where Word's is 26 and
  everything below the table sat 6 pt high (with the bullets, 15 pt by the page's end). Aptos's single line was also
  1.21 em; Word's is 1.2208.
- **Measured in Word (VM):** single lines of 15 fonts; bullets in Symbol, Wingdings, Courier New and numbers under
  Aptos, Calibri, Times New Roman and Arial at single and 1.16 lines. Only Symbol changes the line: all the extra
  height goes above the text and is not scaled by the multiple. Tables in nine arrangements (merged cells, mixed
  styles, a style with space before and after): Word compares paragraphs in document order, cell after cell, and
  each row ends with a mark of its own, so a row's first cell keeps its space before, its last cell its space after,
  the first row's first cell is compared with the paragraph before the table.
- **What changed:** `index.css`/`line-lead.ts`: a Word list item's first line is padded by `--word-marker-lift`, how
  far the marker's font (`--word-marker-ascent`, set in `indent.ts` from `wordAscent`, `word-styles.ts`) rises above
  the text's at the marker's size; Symbol added to the font tables (ascent 1.005), Aptos 1.22. `word-styles.ts`
  `contextualRules`: the blanket cell rules replaced by the comparisons above.
- **Checked:** `f04` lines 17.75 pt apart (Word 17.76); `combined` within 1.8 pt of Word to the page's end (was 15);
  the nine test tables' rows within 0.25 pt of Word's; `f05` and `f06` unchanged or closer (within 0.6 pt).
- **Tests:** `docx/word-comparison.test.ts` (Symbol's lift, the table rules).
- **Open:** Word's row end mark is taken as another style always (a Normal paragraph with contextual spacing in the
  last cell would lose its space after in Word); a merged cell's continuation paragraph is not in the editor, so its
  own height in its row is not counted (here the last cell's space after gives the same row).

### Endnotes go on to the next page as Word's do; a footnote's reference no longer shortens its page

- **What was wrong:** endnotes that did not fit the last page moved there whole and ran on past the page's foot. And
  a line with a raised or lowered mark (a note's reference) was measured as two lines, 2 to 3 px taller than drawn:
  each page with a footnote ended that much short (`f08`'s footnote 2.2 pt high).
- **What changed:** `editor/pages.ts`: the endnotes are placed paragraph by paragraph (`notesPartHeights` in
  `page-notes.ts`); one that does not fit starts the next page, after the page's end (and its footnotes) and Word's
  continuation separator, now read from the document (`continuation` in the note texts) or Word's own full-width
  rule; the separator stays with the first note. `measureLines` leaves superscripts and subscripts out when finding
  where lines start.
- **Checked in Word (VM):** an endnote of 70 paragraphs after a page of text: pages split where Word's do (page 2 to
  line 65, page 3 from 66; page 1 holds one more line because the text above is 3.8 pt higher than Word's, a known
  font difference), each continued page under the full-width rule, its first line 1.4 pt from Word's. `f08`: the
  footnote 0.7 pt from the margin (was 2.2). Screenshot looked at.
- **Tests:** `docx/word-comparison.test.ts` (the continuation separator).

### A footnote in a table that runs across pages is on its row's page

- **What was wrong:** a table's footnotes were taken as one block's: they went with the table to the page it ended
  on (in a 4-page table, a note referenced on page 2 showed on page 4), with room kept for them on every page, and a
  page break between rows had nowhere to draw notes.
- **What changed:** `editor/pages.ts` `placeRows`: a table broken across pages keeps room for each row's footnotes
  as that row is placed, so they end the page the row is on; the gap row between the pages (`createRowGap`) draws the
  page's footnotes at its foot, as the gap between blocks does.
- **Checked in Word (VM):** a table of 80 rows with a footnote in row 35: rows 27–52 and the note on page 2 as in
  Word, the note 0.3 pt from Word's, row 53 starting page 3. Screenshot looked at.

### A picture alone in a list item sits on its bullet's line

- **What was wrong:** a list item has to start with a paragraph in the editor, so one holding only a picture opens
  with a blank line before it (a save leaves it out). That line, with the bullet, was drawn above the picture, in
  Normal with Normal's 8 pt after: the picture a line below its bullet, the text after it 32 pt lower than Word's
  (`combined`).
- **What changed:** `docx/project.ts`: the blank line takes the picture paragraph's style (so a List Paragraph's
  contextual spacing applies). `index.css`: such an item lays the blank line over the picture's, its baseline (and
  so the bullet) on the picture's foot, as Word draws it; below that the picture's line decides. Typing on the blank
  line turns it back into a line of its own above the picture.
- **Checked in Word (VM):** `combined`: the text before to the text after the picture 43.1 pt (Word 44.1, was 75.9),
  the bullet at the picture's foot. Screenshots compared.
- **Tests:** `docx/word-comparison.test.ts` (the blank line's style), `docx/cover-layout.test.ts` (saved as one
  numbered paragraph with the picture).

### Shapes placed on the page sit exactly at their place

- **What was wrong:** a shape placed on the page (any wrap but In Line with Text) kept the margin a shape in the line
  of text has (`.insert-figure`, 0.4 em above), so every one after the document's first block drew 6.4 px low: the
  heart in `f20` 6–8 px below Word's (the frame before it, the editor's first child, had no margin).
- **What changed:** `editor/objects.ts` `frameStyle`: a placed shape's frame has no margin; one back in the line
  gets the CSS one again.
- **Checked in Word (VM):** `f20`: the heart within 1–2 px of Word on each side (the outline's width), the frame as
  before. Dragging still moves it exactly as far as the pointer (−20, +30 px in emulation).
- **Tests:** `editor/figure-place.test.ts`.

### Endnotes start where Word starts them

- **What was wrong:** (1) the note separator's paragraph, shown as Word wrote it rather than through the editor, took
  `line-height: 1` as one font size, not one of Word's lines: 12 pt instead of 14.65 in a 12 pt Aptos document, so
  the notes under it came 2.7 pt too high (`f08`). (2) After a final list or table the endnotes came after the
  editor's own empty paragraph (kept so there is a line to type on; a save leaves it out), a line lower than Word's:
  24 pt in `combined`.
- **What changed:** `docx/project.ts` `wordLines`: the notes' and separators' line spacing is written as the editor
  writes a paragraph's (in lines of the font, with Word's line placement). `editor/pages.ts`: the document's end, its
  endnotes and the last page's footnotes are placed before that empty paragraph (`editorTrailingParagraph`), which
  is drawn below them.
- **Checked in Word (VM):** `f08`: the endnote within 0.6 pt of Word (was 3.2), its separator 0.7 pt. `combined`: last
  line to separator 33.1 pt (Word 32.0, was 57.9), to the endnote 38.9 (Word 39.8). Screenshots compared.
- **Tests:** `docx/word-comparison.test.ts` (the separator's line), `editor/pages.test.ts` (the trailing paragraph).

### A picture alone in its paragraph gets the room Word gives it

- **What was wrong:** the editor draws a paragraph holding only a picture as the picture, without the paragraph:
  its space before and after and its line's extra height were lost, so the text after it sat 10–12 pt higher than
  in Word (`f13`, `f21`).
- **What changed:** opening works out that room from the paragraph and its style (`pictureLineSpace` in
  `docx/word-styles.ts`): space before and after (none with contextual spacing, as in a List Paragraph), the extra
  height multiple spacing gives the line (the extra share of a text line in the paragraph's font), an at-least
  height. The picture keeps it (`lineSpace`, shown only; a save writes the paragraph it came from) and the page draws
  it as margins (`lineRoom` in `editor/objects.ts`). Exact spacing is left out (Word cuts the picture to the line).
- **Checked in Word (VM):** `f13` with lines of 1, 1.16 and 2 and a picture of 24 and 48 pt: the text after it
  within 0.2–0.6 pt of Word (was 4–29 pt); `f21` 1.6 pt (was 11.9). `combined` moves 2.3 pt with its picture's line,
  as in Word; its list-item picture is still about 30 pt off for another reason (`next-todo`).
- **Tests:** `docx/cover-layout.test.ts` (the room read from `f13` and kept off the save; the margins).

### Tables of contents are spaced and placed as Word draws them

- **What was wrong:** the entries were flex rows with their own margins (0.12 em) and the page's line height, the
  title a 13 pt line of Inkspire's own, the box 0.75 em below, and each level indented 1.25 em on top of the TOCn
  style's own indent. In `f12` the entry sat 4.1 pt below Word's; a three-level table saved by Inkspire was about
  30 pt off by the paragraph after it (entries 3.7 pt a line too close, the title 22 pt short, levels 4 pt a level
  too far in).
- **What changed:**
  - `editor/toc.ts`: each entry is a `p.toc-entry` with `data-word-style` TOC1 … TOC9 (or TableofFigures), so the
    document's style sheet gives it its style's font, spacing, indent and line; the title is an `h1` (Word's TOC
    Heading is based on Heading 1). The model, saving, navigation and Read Mode are unchanged.
  - `index.css`: the row stays a flex row; its text and page number are trimmed to the cap height and baseline, so
    the paragraph's Word line placement (`line-lead.ts`) applies as to any paragraph. Fallbacks as a save writes the
    built-in styles (5 pt after, 11 pt a level), weaker than a document's own styles. The box has no margin of its
    own. The leader runs on the baseline up to the page number; the label clips only across (ellipsis), not its
    descenders.
- **Checked in Word (VM):** `f12`: the entry 138.7 pt (Word 139.2, was 143.3), the text after it within 1.1 pt (was
  2.5). A three-level table saved by Inkspire: title, entries and indents within 0.5–1.2 pt of Word (indents 72 /
  83 / 94 pt, Word 72 / 83.1 / 94), the paragraph after it 1.3 pt (was about 30). A two-level `f12` with Word's
  TOC 2 style: indent 84 pt as Word (was 99). Screenshots compared: same look, dots up to the number.
- **Tests:** `editor/toc-view.test.ts` (entries as paragraphs in their styles).

### Android: system fonts, Save As keeps access, rename in place; dates in Recent; the cursor starts at the top; phone dialogs and the TOC tab; no picture toolbar in Read Mode; v0.10.0

- **System fonts (B3):** Android has no `fc-list`, so the font list had only Inkspire's own fonts. `list_system_fonts`
  on Android reads the named families and aliases (`sans-serif`, `serif`, `arial`, `times` …) of
  `/system/etc/font_fallback.xml` (Android 15), `fonts.xml` and `/product/etc/fonts_customization.xml`
  (`android_font_names`, tested); the unnamed families are fallbacks for other scripts.
- **Save As (B8):** the dialog plugin's save picker gave this session's access only, so a document saved under a
  new name could not be saved again after a restart. MainActivity now shows `ACTION_CREATE_DOCUMENT` itself and takes
  lasting read and write access (`pickAndroidNewDocument`, tested), as Open does.
- **Rename (B4):** renaming from the title used a file path; for a content link it now renames in place with
  `DocumentsContract.renameDocument` (`androidRename`, tested) and keeps access to the new link; where the place does
  not rename (a media library, a mail attachment) it says to use Save As.
- **Cursor after opening (B10):** `setContent` left the cursor at the document's end, inside a last table, whose
  toolbar covered the page on a phone; it now starts at the top, as in Word (checked in emulation: position 1 of 83,
  was 77, in the table).
- **Read Mode (B21):** a picture left selected kept its toolbar floating over the text being read; hidden in Read
  Mode.
- **Date modified in Recent (B9):** the column showed "—" on every platform. `useModifiedDates` fills it: the
  desktop app reads the files' dates (`documents_modified`, tested; at most 200, only full paths), Android asks the
  document's place (`InkspireFiles.lastModified`, `COLUMN_LAST_MODIFIED`). `formatModified` writes it as Word's
  lists do: a time for today, day and month this year, the full date before (tested).
- **Dialogs on a phone (A7):** Borders and Shading was drawn at 62%: the Page Border tab put its style list beside a
  214 px colour grid. On a phone it stacks (`.page-border-grid`), as do the Borders and Shading tabs of the other
  Borders and Shading dialog (`.bs-grid`: Setting beside Style, the preview below), so it shows at full size and
  scrolls down. The local check `tools/dialog-overflow.mjs` now reports any dialog drawn below 85% ("scaled"); Font (83%) and
  Paragraph (85%) are left as they are.
- **TOC's Update Table tab on touch (A8):** it showed on a tap but was 10 px tall in the left margin at a phone's
  zoom. On a touch screen it now hangs under the table, 36 px tall on screen at any zoom (`--page-zoom` on the page,
  from `page-canvas.tsx`); above the table the header's zone took the tap. An out-of-date table's tab waits for a tap
  there too, not to cover the text under it. Checked in emulation: tapped, it opens Update Table of Contents.
- Built as v0.10.0 for the tablet and Linux; the device checks are in the verify list.

### A long press on text no longer opens the full right-click menu on a touch screen; v0.9.1

- **What was wrong:** on the Pixel, a long press to select text fired `contextmenu`, so Inkspire's whole right-click
  menu (Cut … New Comment) covered most of the screen each time.
- **What changed:** `fromTouch` (`popup-chip.tsx`) tells a touch long press from a right-click (the event's
  `pointerType`, else the last pointer down); the text context menu ignores a touch one, so Android's own Cut / Copy
  / Paste bar shows; the app-wide guard against the webview's own menu lets it through too. A mouse or pen
  right-click opens the menu as before; pictures and objects keep theirs.
- **Tests:** `popup-chip.test.ts`.

### Smooth page curl in long books; plain Read Mode on a phone; less wasted space; new Android icon; v0.9.0

- **Page curl speed:** in the 593-page Urdu novel the curl ran at a few frames a second on the Pixel. A View
  Transition snapshots the page by laying out and painting the whole document (1,229 columns, ~7,000 elements) at
  each turn, and its animations restyled the root. `read-curl.ts` now keeps a copy of the read view in a stage beside
  it (made shortly after Read Mode opens), scrolled to the turning page, and cuts it with a box turned along the fold;
  the back of the fold, the shadow strip and the dimming are their own layers. Each frame only changes transforms and
  opacities, so the graphics card moves layers and nothing is laid out again. Between turns the stage stays with its
  page turned over (hiding and showing it restyled the copy). The status line's text sits in a contained span so its
  change does not lay out the read view. On the Pixel the turn's frames are now 8–17 ms (a few up to 42 ms); one
  frame of about a quarter second remains just after a turn (B19).
- **Read Mode on a phone,** as plain as Word's reading view: the title bar and the status bar (which counted the
  editor's pages, B12) are hidden, and the close button too (Edit Document and Back leave Read Mode); the read bar is
  44 px for the finger, the page number line 24 px.
- **Space on a phone:** the ribbon's line no longer sits on a card with margins, a border and a shadow; the space
  around the page is 4 px.
- **Android icon:** it was Tauri's default. A designed adaptive icon: background (blue to violet, lit from the top
  left), foreground (a page with lines of text and the AI spark) inside the safe zone, and a monochrome layer for
  themed icons; legacy square and round PNGs for older Android. SVG masters in `src-tauri/icons/android-src`.

### Long documents open fast; Read Mode's page curls like paper; Android Back asks before quitting; v0.8.0

- **What was wrong:** a 593-page novel took over a minute of blocked work to open on a slow phone (88 s of long tasks
  with the CPU slowed four times in emulation), so the app looked frozen. The profile showed:
  - ProseMirror's `removeChild` spent 28 s. Each line measured made a Range that stayed live, and every change to
    the document then had to update thousands of them.
  - Every line was measured five times. The pagination's ResizeObserver cleared all measures when the layout's own
    page gaps resized the editor.
  - Each of the 1,186 header and footer boxes measured itself on its own. Each one forced a layout after another had
    written a style.

  Separately, Read Mode's page turn swung the page around on its edge. It did not fold like paper as on an e-reader.
  On Android, Back in Read Mode closed the app, and Back anywhere closed it without asking.

- **What changed:**
  - `pages.ts`:
    - One Range is reused for all line measuring, and collapsed after each use.
    - Line starts are found from a guess based on line widths, then a galloping search. The page breaks for the
      novel are identical.
    - A resize the layout itself caused no longer throws the measures away.
  - Range lookups dropped from 427,000 to 109,000, and measuring passes from five to two.
  - `chrome-extent.ts` (`measureChrome`, `flushChrome`): header and footer boxes are read in one frame, then written,
    then published once.
  - Result: 17 s of long tasks instead of 88 s (four-times-slowed CPU).
  - `read-curl.ts` (new) and `read-pages.ts` (`foldShapes`, `onSpine`, `curlPath`):
    - The page is clipped along the fold line, the perpendicular bisector between its corner and where the corner
      was drawn to.
    - A `.read-fold` paper sheet is mirrored across the fold as the page's back, with a drop shadow.
    - The fold moves with the finger. Taps and keys play the same path frame by frame from script; as separate
      animations, the compositor ran the flap ahead of the page's cut.
    - The leaf's rotateY keyframes are gone.
  - Android Back:
    - `MainActivity.kt` sends Back to `__inkspireBack`.
    - `android-back.ts` (`backStep`) closes, in order: a menu or dialog (Esc), a pane sheet, the File view, then
      Read Mode or Focus. Otherwise it calls `quitApp` (`commands.ts`).
    - `quitApp` shows `QuitDialog`: Save and Quit / Quit Without Saving / Cancel, or Quit / Cancel when nothing is
      unsaved. It then calls `InkspireFiles.quit()`.
- **Checked:**
  - Emulation (phone, headless Chrome) on the novel: same page breaks.
  - Page curl with a drag from low, falling back, dragging back, and a tap: all land on the right page, frames look
    right. 56 fps at a four-times-slowed CPU.
  - Back from Read Mode, the editor (the quit prompt), the prompt itself and the File view.
  - Unit tests for the fold geometry and Back order.

### Read Mode's page turn follows the finger; phone status bar fits again; v0.7.0

- **What was wrong:** a swipe in Read Mode turned the page only once it ended, so the page did not move with the
  finger. On a phone the status bar's items had been allowed to shrink below their text (the 40 px minimum width
  replaced `min-width: auto`): "Page 6 of 6" ran into the word count and the zoom fell off the right.
- **What changed:**
  - `read-mode.tsx` (`followSwipe`, `scrubPage`): a sideways drag starts the page turn's View Transition and holds its
    animations still, setting their time from the finger at each move, with the animations linear while followed
    (`data-read-scrub`). `leafTime` (`read-pages.ts`) picks the time that keeps the leaf's far edge under the finger
    (edge at width x cos(angle)). Let go past a third of the width or flicked (0.5 px/ms), the turn plays out;
    otherwise it plays back and the columns return to the page. Up-and-down drags, the first and last page, and
    reduced motion are left alone (reduced motion: a swipe turns at its end, at once).
  - `index.css`: phone status bar items keep their text's width (`flex: none`), with no gaps and 36 px buttons.
  - Version 0.7.0 with its release notes.
- **Checked:** in Chrome as a phone with simulated touch: a drag held at 25% and 50% shows the leaf's edge close to
  the finger; a long drag turns to page 2, a short slow one falls back, a drag back returns to page 1; the root's
  flags are cleared after. Status bar: 410 of 410 px used with 1,500 words. Tests: `leafTime` in
  `read-pages.test.ts`; 1669 pass.
- **Open:** on the Pixel itself (verify list).

### Read Mode fast, with a page turn; phone controls a finger's size; popups behind a button on touch; v0.6.0

- **What was wrong:** Read Mode took 5.2 s to open a 400-paragraph document on a phone-speed CPU and turned at about
  5 frames a second (one frame of 0.9 s). The document was written out as HTML (`getHTML`) on every render and every
  transaction (the selector ran `getHTML` and compared by deep equality), each time through a scratch document whose
  nodes had to be moved over; a turn smooth-scrolled the whole strip of columns. On a phone, the title bar, ribbon,
  tabs and status bar were 22–36 px with 14 px icons, the Quick Access buttons ran under the document's name, a pane
  could only be closed by its small button, and selecting text or tapping in a table put a toolbar over the page.
- **What changed:**
  - `read-mode.tsx`: the text is written once per change of the document, straight into the page
    (`DOMSerializer` into this document). A turn jumps the columns to the next page under a View Transition: the old
    page, as a picture, turns over on its left edge onto the next, shaded (`index.css`, "Read Mode page turn"); back,
    the page before comes down over it. Reduced motion, or no View Transitions, turns at once. On a phone: swipe or tap
    near an edge to turn; the side buttons give their room to the text, which gets 16 px margins.
  - `index.css`: on a phone every control is at least 44 px (title bar 52 px, ribbon row 56 px, tabs and menu rows
    44 px, status bar 36 px, icons 20–24 px); the title bar keeps Save, Undo and Redo; sheets have a handle.
  - `lib/sheet-swipe.ts`: a sheet follows a finger dragged down from its top and closes past 30% (or a flick)
    through the pane's own close button.
  - `popup-chip.tsx`, `mini-toolbar.tsx`, `table-handles.tsx`: on a touch screen the Mini Toolbar and the table's
    toolbar wait behind a round button by the selection or the table; File > Options > General "On a touch screen,
    show the Mini Toolbar and table toolbar": Behind a button (default), Show right away, Never. On a phone the
    table's toolbar wraps to two rows instead of running off the screen.
  - Version 0.6.0 with its release notes.
- **Checked:** in Chrome as a phone (412 x 915) with the CPU slowed 4x: Read Mode opens in 1.8 s (was 5.2 s) and turns
  at about 53 frames a second (was 5); stills of a slowed turn forward and back show the leaf turning between the bars.
  The selection button opens the Mini Toolbar, the table button the table's toolbar (two rows, on screen). Navigation
  as a sheet follows the finger and closes on a swipe down. Title bar: Save, Undo, Redo. Tests: `sheet-swipe.test.ts`;
  `read-mode.test.tsx` given a real schema.
- **Open:** on the Pixel itself (next-todo); the page turn does not follow the finger during a swipe (it turns once
  the swipe ends).

### Android: print, PDF, share, "Open with Inkspire", .odt without pandoc; v0.5.0

- **What was wrong:** on Android, Print did nothing (the WebView has no print dialog, and `window.print()` returns
  silently), Export > PDF and opening .odt failed with "requires the desktop app", Share > Send a copy only offered
  Save As, other apps could not open a document in Inkspire, Recent listed the raw `content://` link as the folder,
  and Edit in Cells was offered with no Cells to open.
- **What changed:**
  - `MainActivity.kt`: `InkspireFiles.print` prints the staged print pages through `PrintManager` and tells the page
    when the dialog is done (`__inkspirePrinted`); `share` writes a copy to the cache and opens the share sheet
    through the FileProvider; VIEW/EDIT intents (manifest filters for .docx, .dotx, .docm, .odt, .rtf, .txt, .md,
    .html) are kept until the page says it is `ready`, then handed to `__inkspireOpen`.
  - `lib/android-bridge.ts`: the page's side of those calls. `printDocument`, `emailDocument`, Export > PDF and the
    Share screen use them on Android; `autosave.ts` opens what other apps send once the editor is ready.
  - `document/odt.ts`: OpenDocument text read in JS (headings, paragraphs, alignment, bold/italic/underline/strike,
    colour and size, lists, tables with spans, links, breaks, tabs, spaces, pictures), used off the desktop; .odt and
    .rtf go to pandoc only in the desktop app. .doc and saving .odt/.rtf say "Inkspire on Android can't…".
  - `lib/paths.ts`: `pathPlace` and `shownPath` name a content link's place for Recent.
  - `sheet-cells.ts`: no Edit in Cells on Android.
  - Version 0.5.0 with its release notes.
- **Checked:** on the Pixel (APK): File > Print opens Android's print screen; with Save as PDF the preview shows only
  the page and its text, and Cancel puts the editor back (no print pages left). Share > Send a copy opens the share
  sheet with "Document1.docx". A demo .odt sent with a VIEW intent asks to save the changed document first, then opens
  with its heading, bold word and table; Recent lists it under "Phone storage". Tests: `odt.test.ts`, `pathPlace` in
  `paths.test.ts`; 1665 pass.
- **Open:** next-todo B3 (system fonts), B4 (rename with content links), B8, B10; printing to a real printer and
  sharing into a chosen app not tried (the phone's printer was offline).

### Android joins main; Word mobile's layout on a phone; v0.4.0

- **What was wrong:** the Android port lived on the `android` branch, 41 commits behind main. On a phone (the Pixel)
  the page was drawn at 100% on a 527 px screen, so most of what showed was margin. A tap there did nothing; the
  editor only took a tap on its own lines, so it looked as if the phone could not type. The full ribbon's group
  labels (Clipboard, Editing) ran into the buttons on any touch screen, the status bar wrapped, and side panes took
  240 px of the width.
- **What changed:**
  - `android` merged with main and main fast-forwarded to it: one branch builds desktop and Android (conflicts in
    `commands.ts` and `index.css`, both sides kept).
  - `lib/device.ts`: a touch screen whose short side is under 600 css px is a phone (`data-device` on the root).
  - On a phone: Page Width zoom (down to 10%) and no rulers (`view.ts`, `page-canvas.tsx`); the single-line ribbon
    always, at the bottom with the tabs under it, its row scrolling sideways with every command
    (`single-line.tsx`, `index.css`); a compact status bar (`status-bar.tsx`); task panes as sheets from the bottom;
    File's commands as a row across the top.
  - Every touch screen: a tap in the margin or below the text puts the cursor in the nearest line
    (`editor/tap-caret.ts`); the three stacked small buttons in a ribbon group keep to the group's height.
  - Dialogs wider or taller than the window are scaled down to fit (`fitScale` in `word-dialog.tsx`).
  - `tools/dialog-overflow.mjs --phone` runs the overflow check as a phone.
  - Version 0.4.0 with its release notes.
- **Checked:** on the Pixel (release APK): a blank document fits the screen at 62%, a tap in the margin brings up
  the keyboard and the text lands on the page, the ribbon and tabs sit above the keyboard, Recovery opens as a sheet,
  a long press opens the context menu. On the OnePlus Pad: the full ribbon, typing after a tap. In Chrome as a phone
  (412 x 915): margin taps, Web Layout reflow, Print Layout back at Page Width, Navigation as a sheet, File, the
  Paragraph and Borders and Shading dialogs; `dialog-overflow.mjs --phone`: no dialog scrolls sideways or sits off
  screen. Tests: `lib/device.test.ts`; 1659 pass.
- **Open:** next-todo "Android phone and tablet" A7–A9 and phase 2 (Print, Share, fonts, rename, .odt/.rtf, Open
  with). The Recent list on Android shows the content link where a folder belongs. Two lint errors in
  `merge-sources.ts` and the formatting of `index.css` were already there.

### A table of contents keeps Word's empty line where its field closes; v0.3.3

- **What was wrong:** Word usually closes a TOC field in a paragraph of its own after the entries, and draws that
  paragraph as an empty line. Inkspire took it into the table of contents and drew nothing, so everything after a
  table of contents sat one line higher than in Word (`f12`, next-todo item 2).
- **What changed:** `docx/toc.ts` reads `endLine` when the field's last paragraph shows nothing (only the field end,
  bookmarks, empty runs). The editor's table of contents (`editor/toc.ts`) draws it as an empty Normal paragraph
  (`p.toc-end-line`, Normal's line and space after; the block's own bottom margin goes, `index.css`). An unchanged
  table is still saved as it was read. A table that was updated is written with the field end in its own paragraph
  again. Tables inserted in Inkspire keep the end in their last entry, as before. Version 0.3.3 with its release
  notes.
- **Checked:** `f12` rendered by Word in the VM next to Inkspire in Chrome: the empty line is there. The gap from the
  entry to the date is 63 px in Word and 61 px in Inkspire. Tests: `docx/toc.test.ts` (read, drawn,
  not added when the field closes in the last entry, kept after an update); 1650 pass.
- **Open:** the TOC entries themselves sit about 6 px (4.5 pt) lower than Word's. They are drawn as flex rows with their
  own margins, not with their TOCn style's spacing and Word's line placement (new next-todo item 7). Whether
  Word's own gallery puts the field end in a paragraph of its own for a new table was not checked. The end line is drawn
  in Normal even when the file gives it another style.

### Line spacing as Word places it: text at the top of a taller line; v0.3.2

- **What was wrong:** with any line spacing over single (1.08, 1.15, 1.5, double, Exactly, At least), CSS centres the
  text in its line, while Word keeps it where a single line has it and puts the extra space below (Exactly: the
  baseline at 80% of the line; At least, when taller than the text: the extra space above). Measured in Word on a test
  page: Inkspire's text sat up to 12.7 pt off (3 lines), 6 pt at double, about 0.5–1 pt at 1.08–1.15. New documents
  also drew Normal's 1.65 as 1.65 times the font size where Word (and Inkspire reopening the file) uses 1.65 of
  Aptos's lines, so lines were about 17% tighter while typing than after saving.
- **What changed:**
  - `document/line-lead.ts`: Word's baseline for each rule (`--lead-base`) and each font's descent, measured in Word
    for 16 fonts (Aptos, Calibri, Cambria, Times New Roman, Arial, …). Every paragraph is trimmed to its first
    line's cap height and its last line's baseline (`text-box-trim`) and padded back by Word's distances, so its
    height stays a whole number of lines and only the text moves; floating objects, borders and page breaks are
    untouched. Paragraph boxes keep their own padding; a paragraph whose line holds something taller than its text
    (an inline object, runs of different sizes) keeps the browser's placement.
  - Word styles set their font's single line and descent and, for Exactly / At least, their baseline
    (`docx/word-styles.ts`); a paragraph's own spacing is picked up by `index.css` (`data-word-lead`,
    `data-line-rule`); `editor/word-lead.ts` marks paragraphs with taller content and gives a paragraph whose text is
    all one size or font that size and font.
  - New documents: line spacing in Aptos lines (`--word-single-line: 1.21`), the app styles' multiples too
    (`styles.ts`); Normal's space after is 9 pt whatever the text size (was 0.75em).
  - Version 0.3.2 with its release notes.
- **Checked:** Word in the VM against Chrome on a page of every rule: every line within 0.25 pt of Word (was up to
  12.7). The edited blank document from the regression pass: every line within 1.4 pt over the page (Carlito stands
  in for Aptos). All 66 fixtures Word opens, Inkspire's pages against Word's: mean difference 0.686 → 0.629, 53
  closer, 10 the same, page counts unchanged, the fidelity audit finds nothing; the three that score worse have the
  same line positions as before (pixel noise from a 1–2 px shift of the whole page). WebKitGTK 2.54 (the desktop app's
  engine, in MiniBrowser) supports and applies the trim. Line numbers follow the text (they are placed from its
  rectangles). Tests: `document/line-lead.test.ts` (the CSS in index.css, the rules, fonts, which paragraphs are
  taller); 1649 pass.
- **Open:** see next-todo item 1 (mixed sizes; a picture's paragraph height; bullets in `f04`; pictures in list
  items). Not looked at in the desktop app itself.

### Core regression pass in Word; new documents drawn and saved in Aptos with Normal's spacing; v0.3.1

- **Regression pass (core work first).** Every fixture opened and saved through Inkspire (73 of 80; the 7 left are
  broken on purpose and refused) passes the Open XML validator, and Word in the VM draws all 66 that Word can open in
  both versions exactly like their originals (page-by-page difference 0.000; a check on two different files gives
  1.07). New local test `tools/corpus/core-edits.test.ts` makes everyday edits with the ribbon's commands (a bold
  first line, a word made red and italic, Heading 2, bold / italic+underline / Georgia 16 pt blue / highlight,
  centred and right, bullets, numbering, a 3 x 2 table, a page break) on a blank document and on 12 Word files: all
  13 saves pass the validator; Word shows every edit, with the same page count as Inkspire; the fidelity audit finds
  no differences; side by side, the Word files match Word line for line.
- **Bug found:** a new document showed "Aptos (Body) 12" in the font box but drew its text in a serif (Iowan Old
  Style / Palatino, the app's look from before it followed Word), and its headings in the app's UI font. Its save
  had an empty Normal and no font, so Word drew Aptos 12 with Word's own spacing, and Inkspire, reopening the file,
  drew yet another font and size: three looks for one document.
- **What changed:**
  - A document made in the app saves Normal with its size and spacing (12 pt, 9 pt after, 1.65 lines) and names the
    theme's body font (minorHAnsi, Aptos) as its default font (`docx/project.ts`; before, Normal counted as used only
    when a paragraph named it).
  - A new document's body and headings are drawn in Aptos, with Carlito standing in where Aptos is not installed,
    as for Word files that name it (`index.css`); a Design font scheme still sets its own fonts.
  - `tools/word-render.py` resumes the VM when Linoffice's idle timer pauses it mid-render (local tool).
  - Version 0.3.1 with its release notes.
- **Checked:** the blank document's save in Word and reopened in Inkspire now match line for line; typing in a new
  document in Chrome draws Aptos/Carlito at 12 pt with 9 pt after. Test: `docx/new-document-styles.test.ts` (fails
  without the fix); 1643 pass.
- **Not checked: the desktop app.** The Tauri build could not be driven on a private display: its transparent
  window stays blank under Xvfb and under a headless KWin (WebKitGTK draws nothing without a GPU there). See the
  verify list.

### Draw: pen gallery, Add Pen, Eraser, Lasso Select and Ruler (U30, part 1); v0.3.0

- **What was missing:** the Draw tab had one pen, one highlighter, a width field and colour swatches; no eraser,
  lasso or ruler.
- **What changed:**
  - **Pens** (`ribbon/draw-pens.tsx`, `editor/drawing.ts`): Word's gallery (a black pen, a red pen, a pencil, a yellow
    highlighter), each drawn in its colour with a bar for its thickness; a click chooses a pen, a click on the chosen
    pen opens its menu (Word's thicknesses, 16 colours, Remove Pen); **Add Pen** adds a pen, pencil or highlighter.
    The pens are remembered. The pencil draws an even, slightly lighter line. "Pen" and "Highlighter" from the object
    bar and menus still mean the chosen pen of that kind.
  - **Eraser** removes every stroke the swipe touches (tested along the swipe, not only where the pointer was seen).
  - **Lasso Select** holds the strokes it circles (nearly all of a stroke inside), in a dashed frame: drag inside to
    move them, Delete removes them (not the canvas), Esc lets go.
  - **Ruler** (Stencils): a ruler across the canvas; drag to move it, the mouse wheel turns it a degree a notch (15
    with Shift), its angle shown; a stroke begun near its edge is laid straight along it, just outside it.
  - Strokes now keep their points and timing (for Ink to Shape and Ink Replay, part 3); older strokes work from
    their outline (`editor/ink-geometry.ts`).
  - **Fixes:** the drawing canvas stays white in dark mode, as the page does; the picture saved for Word leaves out the
    canvas's frame (dashed, or blue while selected), the Ruler and the lasso (`document/object-pictures.ts`).
  - **Version 0.3.0** with its release notes; the Flatpak's metainfo lists 0.2.0 and 0.3.0.
- **Checked:** headless Chrome, light and dark: drawing, the eraser swipe, lasso, move, Delete, the Ruler (a stroke
  came out level, just above its edge), the pen menu. Word in the VM: the saved canvas shows the pen and pencil ink,
  without the Ruler or a frame; 0 validator errors. Tests: `editor/ink-geometry.test.ts` (outline, eraser hits,
  lasso, Ruler, stroke points, the pens); 1641 pass.
- **Left (U30 parts 2 and 3):** ink anywhere on the page, Ink to Shape, Ink Replay; Point Eraser; Word's own ink
  (InkML) is not read or written, the canvas goes to Word as a picture.

### Version 0.2.0, with release notes and What's New after an update

- **What changed:** the version is 0.2.0 (package.json, tauri.conf.json, Cargo.toml; Android's versionCode follows).
  Each version's notes, in plain words, live in `lib/release-notes.ts`; Help > What's New shows the newest, with a
  list to show an earlier version's, and opens by itself once on the first start after an update (not on a first
  start). The old unversioned What's New list became 0.1.6's notes.
- **Checked:** Chrome, light and dark: What's New opens once after an earlier version ran, fits without scrolling,
  and stays closed on the next start. Tests: `lib/release-notes.test.ts` (the newest notes are this version's, newest
  first; one version in package.json, tauri.conf.json and Cargo.toml; shown once after an update).
- **From now on:** raise the version and add its notes with every build (patch for fixes, minor for features).

## 2026-11-16

### Stock Images (U29), and pictures' alt text saved for Word

- **What was missing:** Insert > Pictures had only This Device. Found on the way: a picture's alt text typed in the
  app (Alt Text, the Format pane) was never saved to Word, and a Word picture's alt text (its description) was not
  read; the app showed the picture's name instead.
- **What changed:**
  - **Insert > Pictures > Stock Images...** (`components/stock-images.tsx`, `editor/stock-images.ts`): Word's dialog
    of photos to search, with categories (Nature, Business, Food, …), several pictures chosen at once with a tick,
    Insert (n), and More pictures for the next 20. The photos come from Openverse (openverse.org), asked for public
    domain photos only (CC0 and the Public Domain Mark) from Flickr and Wikimedia Commons, so no credit line is
    needed; only the search words leave the computer, and the pictures go into the document. Each picture's alt
    text is its title and who took it. A Commons picture wider than 1920 pixels comes as Commons' 1920-pixel copy.
    Without a connection, or past Openverse's limit for searches without an account, the dialog says so.
  - The desktop app's content policy lets the app reach api.openverse.org, live.staticflickr.com and
    upload.wikimedia.org (`tauri.conf.json`).
  - **Alt text** (`docx/inlines.ts`, `wml-read.ts`): a picture's alt text is saved as Word's description
    (wp:docPr descr) when it was set or changed in the app, and a Word picture's description is read as its alt text
    (its name when it has none, as before); an unchanged picture stays as written.
- **Checked:** headless Chrome, light and dark: the Pictures menu, the dialog (categories, a typed search, More
  pictures, two photos chosen and inserted, no overflow). The saved document: 0 validator errors; Word in the VM
  shows both photos and keeps their descriptions when it saves the file again. Tests:
  `editor/stock-images.test.ts` (the search asked, which results are kept, Commons' copy, names, alt text) and
  `docx/picture-alt.test.ts` (alt text saved, read back, written once); 1632 pass.
- **Not done:** Word's other Stock Images tabs (Icons, Cutout People, Stickers, Illustrations, Cartoon People);
  Online Pictures (Bing). Not tried in the desktop app (the content policy above).

### Quick Tables (U29), and tables made in the app keep their widths and cell margins in Word

- **What was missing:** Insert > Table had no Quick Tables. Found on the way: every table made in the app (not opened
  from Word) reached Word squeezed to its text, with no space between the text and the cell's sides.
- **What changed:**
  - **Quick Tables ›** (last in Insert > Table, as in Word; `ribbon/insert-tab.tsx`): a gallery of Word's built-ins
    by Word's names and layouts (Calendar 1, Calendar 2, Double Table, Matrix, Tabular List, With Subheads 1 and 2;
    `editor/quick-tables.ts`, own sample text), each drawn small as it looks; the tables saved to the Tables gallery
    by category; Save Selection to Quick Tables Gallery… (the Create New Building Block dialog, gallery Tables, now one
    of the building-block galleries in `editor/quick-parts.ts`, so the Organizer lists them). The panel opens upward
    from its row and only the gallery scrolls.
  - **Word fixes** (`docx/wml-write.ts`, `model.ts`): a table the editor gave no widths writes a width on each cell
    from the even grid over the text width, as Word's Insert Table does (without it Word fits the columns to the
    text); a new document's styles get Word's Normal Table (0.08" left and right cell margins) when they have no
    default table style; the even grid counts merged cells' columns.
- **Checked:** Word in the VM renders all seven across the text width with their colours, lines and shading, as the
  app draws them (Chrome); 0 validator errors. Chrome, light and dark: the menu, the gallery, inserting a table, no
  overflow. Tests: `editor/quick-tables.test.ts` (calendar layout, names, insert and save with borders, shading,
  colours, cell widths and Normal Table, the Tables gallery); 1625 pass.
- **Not done:** Word's own built-in content (from its Building Blocks template) is not used; built-ins are not listed
  in the Building Blocks Organizer; More Quick Tables from Office.com is left out (online).

### Six desktop commands Tauri refused: Open containing folder, Share by email, first-run defaults, .doc, customizations

- **What was wrong:** `reveal_document`, `email_document`, `system_defaults`, `convert_legacy_document`,
  `read_settings_file` and `write_settings_file` were registered in the shell but not listed in the app manifest
  (`src-tauri/build.rs`) nor allowed in `capabilities/default.json`, so Tauri refused each with "<name> not allowed.
  Command not found" since the first commit. In the desktop app: Open containing folder showed an error; Share by email
  fell back to a message without the document; the first-run setup could not fill in the system's name and regional
  formats; a Word 97–2003 `.doc` could not be converted; Import/Export of customizations failed.
- **Changed:** the six are listed in `build.rs` and allowed in the capability (with their generated permission files).
  New test `src/lib/tauri-commands.test.ts`: every command in `generate_handler!` must be listed and allowed.
- **Checked:** the desktop app on a private virtual display with a temporary probe calling each command without
  arguments: before, all were "not allowed"; after, `system_defaults` answered and the other five reached their own
  argument check. The test fails on the old files and passes now; 1621 tests pass.
- **Not done:** each feature itself still has its item in `verify-list.md` (now with the cause noted).

### Edit in Cells: the Excel Spreadsheet opens in Cells and its changes come back (U29, with Cells' I7 link)

- **What was missing:** Word opens an embedded worksheet in Excel; Inkspire only had the small grid on the page, and
  Cells, the companion spreadsheet app, never saw the sheet.
- **What changed:**
  - **Desktop shell** (`src-tauri/src/cells_link.rs`): `edit_in_cells` writes the sheet's workbook to Inkspire's
    edit folder (`<cache dir>/inkspire/edit/`, the real `~/.cache` in a Flatpak) and opens
    `cells://edit?file=…&for=<document>`, the link Cells has for this (its `docs/app-links.md`); it says when Cells
    is not installed. `edit_copy_modified` and `read_edit_copy` read only `.xlsx` files inside that folder.
  - **Sheet** (`editor/sheet-block.ts`, `editor/sheet-cells.ts`): an Edit in Cells button (desktop app only) and a
    double-click on the sheet's headings or frame. The copy is looked at once a second; each save Cells makes comes
    into the sheet as one undoable change.
  - **Cells' workbook kept** (`docx/sheet-object.ts`, `inlines.ts`, `sheet-grid.ts`): the sheet keeps the workbook
    Word or Cells wrote (`workbook`, `workbookGrid`, `workbookValues`). While its cells are unchanged it is what goes
    to Cells and into the saved `.docx`, so formatting made in Cells or Excel stays, and formulas show the workbook's
    own results, so functions the editor does not calculate (ROUND, VLOOKUP…) show their value instead of #ERR; such a
    formula keeps that result after other cells change, while its own text is the same, and a workbook the app writes
    leaves its result out so Excel or Cells calculate it. The sheet keeps at least its size when Cells saves fewer cells.
  - **Permissions:** the three commands are listed in `src-tauri/build.rs` and allowed in `capabilities/default.json`
    (without that Tauri refuses them: "edit_in_cells not allowed").
- **Checked:**
  - **Desktop app and Cells, on a virtual display:** Insert > Table > Excel Spreadsheet, 10 in A1, Edit in Cells:
    the running Cells came forward with the sheet; `=A1*2` and `=ROUND(A1/3,1)` typed there came back into
    Inkspire's sheet within a second or two (20 and 3.3), the sheet kept its 4 by 4 size, and after Add Row the
    ROUND cell still showed 3.3. Cells' own save of a typed 3 also read back with Cells' results (12, 18).
  - **Cells' reader and writer:** Inkspire's workbook opens in Cells with no warnings; Cells' save opens in Inkspire.
  - **Tests:** `sheet-object.test.ts` (Cells' saved workbook as a fixture, `tests/docx-fixtures/cells/`: kept
    byte for byte in the saved `.docx`, ROUND's result kept until a cell changes, a Cells save taken into the sheet
    it was sent from and undone, Word's own workbook sent while unchanged); `cells_link.rs` (copy names, the link).
- **Not done:** in Cells, the first formula typed after the link opened the sheet was kept as text (`=round(a1/3,1)`
  shown as typed) twice; typed again it calculated. Not looked into (Cells' side). Cells titles the window
  "Chart in <document>", as its link was made for chart data; a worksheet
  should read "Worksheet in <document>" (a change in Cells). The picture Word shows is drawn by Inkspire from the
  values, without Cells' formatting. The browser build has no Edit in Cells.

### Excel Spreadsheet as Word's: an embedded Excel worksheet that opens and saves (U29, part 2)

- **What was missing:** Insert > Table had no Excel Spreadsheet. The app's own Spreadsheet (Insert > Spreadsheet and
  Object > Spreadsheet) was a fixed 4 by 4 grid that saving dropped, and an Excel worksheet embedded by Word
  (`w:object` with `o:OLEObject ProgID="Excel.Sheet.12"`) did not open as one.
- **What changed:**
  - **Menu** (`ribbon/insert-tab.tsx`): Excel Spreadsheet is the last entry of Insert > Table, as in Word; the
    separate Spreadsheet button and Object > Spreadsheet go.
  - **Sheet** (`editor/sheet-grid.ts`, `editor/sheet-block.ts`): any size of grid with Excel's column names (A…Z,
    AA…), Add Row and Add Column, formulas with cell references, ranges and SUM / AVERAGE / MIN / MAX / COUNT;
    numbers sit to the right of their cell.
  - **Saving** (`docx/sheet-object.ts`, `inlines.ts`, `object-pictures.ts`): written as Word writes it: a
    `w:object` holding the sheet's picture (drawn as Excel shows it: Calibri 11 on 64 by 20 pixel cells, no
    gridlines) and an embedded workbook (`word/embeddings/Microsoft_Excel_Worksheet*.xlsx`) with text, numbers and
    formulas with their values. A sheet opened from Word and not changed is written back as Word wrote it.
  - **Opening** (`wml-read.ts`, `io.ts`, `project.ts`): a `w:object` is kept as it was; an Excel worksheet opens as
    the sheet, read from the first worksheet of its workbook (shared and inline strings, booleans, formulas).
- **Checked:**
  - **Word in the VM:** the app's save (made in headless Chrome by Insert > Table > Excel Spreadsheet and typing)
    renders in Word as in the app: the cells' text, numbers right-aligned, formulas worked out (6, 6, 7, 12). Word
    re-saves it as an embedded `Excel.Sheet.12` object, and the app opens Word's save with the same grid, an edited
    cell included. 0 validator errors.
  - **Chrome, light and dark:** the menu entry, typing with Enter between cells, the formula results.
  - **Tests:** `docx/sheet-object.test.ts` (cell names and formulas, the workbook, save, reopen, untouched save as
    it was, a changed cell written anew).
- **Not done:** double-clicking does not open Excel (the sheet is edited in place); cell formatting, column widths,
  other worksheets and Excel functions beyond the five above are not read. After a sheet opened from Word is
  changed, its old workbook stays in the file without a relationship (Word drops it on its next save). Quick Tables
  and Stock Images are still open.

### Drop Cap as Word's: Word's drop caps open and save, Drop Cap Options… (U29, part 1)

- **What was wrong:** Insert > Drop Cap only changed the look of the paragraph's first letter, at a fixed size, and
  saving dropped it. A Word drop cap (a framed paragraph holding the big letter, `w:framePr w:dropCap`) opened as
  a separate paragraph with a huge letter above the text. Drop Cap Options… was missing.
- **What changed:**
  - **Opening** (`docx/drop-cap.ts`, `wml-read.ts`, `project.ts`): the frame paragraph and the paragraph it starts
    open as one paragraph. The letter comes first, and the paragraph keeps the cap's kind, lines (`w:lines`),
    distance from the text (`w:hSpace`) and font.
  - **Saving:** a paragraph with a drop cap is written as Word writes it: a frame paragraph (`keepNext`, `framePr`,
    an exact line, baseline alignment) with the first letter, then the rest. The letter's size, line and drop are
    Word's 3-line numbers, scaled by the lines and the text's size.
  - **Drawing:** CSS `initial-letter` drops the letter over its lines, in its own font and at its distance. In
    margin hangs the letter wholly left of the text, as Word does. Its width is measured after each draw and kept as
    a decoration (`editor/drop-cap-width.ts`).
  - **Menu and dialog:** the menu has None, Dropped and In margin as pictures, then Drop Cap Options…
    (`components/drop-cap-dialog.tsx`): Position, Font, Lines to drop (1 to 10) and Distance from text. None
    clears everything; switching between Dropped and In margin keeps the options.
- **Checked:**
  - **Word in the VM:** Word's own markup (three kinds) renders and re-saves unchanged. The app opens it with the
    same line breaks beside the letter. The app's file (5 lines in Georgia, 0.3 cm; In margin at 0.5 cm; None)
    renders in Word as in the app and re-saves both frames. 0 validator errors.
  - **Chrome, light and dark:** the menu and the dialog driven by the mouse and keyboard, and the overflow crawl.
  - **Tests:** `docx/drop-cap.test.ts` (open Word's three kinds, save untouched, app-made drop cap round trip, None).
- **Not done:** formatting of the letter itself (bold, colour) set in Word is not kept on open; the letter takes the
  paragraph's. Excel Spreadsheet, Quick Tables and Stock Images are part 2.

### Select Objects and the Selection pane as Word's: names, Show All / Hide All, rename, reorder (U28)

- **What was missing:** Home > Select had only Select All and Select Text with Similar Formatting. The Selection
  pane (on Layout and the object tabs only) listed objects in document order with made-up names. It could hide one
  object at a time, but it couldn't rename, reorder, show all or hide all. Nothing of it was saved: Word's object
  names were lost on open, and a hidden object came back shown.
- **What changed:**
  - **Home > Select** (both ribbon layouts) adds Select Objects and Selection Pane…, as Word's.
  - **Select Objects** (`components/select-objects-mode.tsx`): while it is on, a click on the page takes the topmost
    object under the pointer, behind the text too. Dragging draws a rectangle and picks every object inside it.
    Text selection is off until Esc or choosing it again.
  - **The pane** (`components/selection-pane.tsx`): Show All, Hide All, Bring Forward and Send Backward along the
    top, then the objects, top of the stack first and in-line objects last. The eye is on the right. Click selects,
    and Ctrl or Shift+click adds to the picked objects. Double-click or F2 renames (Enter keeps the name, Esc puts
    the old one back). Dragging a row moves the object in the stack. Behind-text objects move only among
    themselves, as they stay under the text.
  - **Model** (`editor/object-group.ts`): `objectName` on every object; `listObjects` sorted by layer;
    `renameObject`, `setAllObjectsHidden` (one undo step) and `moveObjectInStack` (numbers the stack again,
    bottom up, like Word's `relativeHeight`).
  - **.docx** (`docx/inlines.ts`): `wp:docPr` `name` and `hidden` are read onto the object and written back on
    every drawing the app saves (`patchDocPr`). The app's own objects keep them through `restoreObjects`.
  - **Fixed on the way:** saving dropped an app object (shape, text box…) that was hidden, because its picture was
    taken from a `display: none` element. It is now measured shown within one synchronous step, so the page never
    draws it (`object-pictures.ts`).
- **Checked:**
  - **Word in the VM:** Word's file with Frame 6 and Heart 7, one renamed and one hidden. Saved from the test and
    from the app in Chrome: Word hides the frame, shows "Big heart", and re-saves both. 0 validator errors.
  - **Chrome, light and dark:** the menu, the pane with Word's names, rename by double-click, Hide All / Show All,
    Send Backward and Undo, and a Select Objects rectangle that picks both shapes. The overflow crawl shows only
    the baseline items.
  - **Tests:** `selection-pane.test.ts` (order, rename, stack moves and layers, Hide All with Undo, hit tests,
    `wp:docPr`, opening and saving names and Hide).
- **Not done:** groups are not shown nested in the pane (a "Grouped" tag marks them). Drag to reorder was checked
  through the function, not driven by a mouse.

### Home > Borders as Word's: Outside, Inside, Inside Horizontal/Vertical, diagonals, boxes that join (U27)

- **What was missing:** Home > Borders had six choices and set only one side of a paragraph at a time. It did
  nothing in a table, and Horizontal Line, Draw Table and View Gridlines were only on Table Design. Word's line
  between paragraphs (`w:between`) was neither read, saved nor drawn. Paragraphs in a row with the same borders
  each drew a box of their own, where Word draws one box around them all.
- **What changed:**
  - **The menu** (both ribbon layouts) is Word's list, each row with a 16-grid picture: Bottom, Top, Left, Right,
    No Border, All, Outside, Inside, Inside Horizontal, Inside Vertical, Diagonal Down and Diagonal Up. Then
    Horizontal Line, Draw Table, View Gridlines and Borders and Shading…. Rows that are on show pressed.
  - **In a table** the rows set the selected cells' borders, as Table Design's menu does, with the default pen.
    View Gridlines is the table's.
  - **On paragraphs** (`setBlockBorder`): a side toggles and keeps the others. Outside toggles the box. Inside and
    Inside Horizontal toggle the line between. All draws both, and No Border takes every line off. Inside
    Vertical and the diagonals are off outside tables.
  - **`w:between`** (`borderBetween`): read, written in the schema's order, and drawn.
  - **Boxes that join** (`editor/paragraph-box-groups.ts`): neighbours with the same borders and indents are drawn
    as one box. The top line goes over the first, the bottom line under the last, and the between line between
    each two. The sides run through the space between paragraphs; that space is measured after each draw and
    kept as a decoration, so ProseMirror's DOM is never touched.
- **Checked:**
  - **Word in the VM:** a file with three paragraphs inside Outside Borders, three with All Borders and one bottom
    border. The app draws the same boxes as Word: one box, the lines between, about the same height.
  - **Saved from the app:** 0 validator errors, and Word re-saves all three `w:between`.
  - **Chrome, light and dark:** the menu in a paragraph (states, table-only rows off) and in a table (all on).
  - **Tests:** `paragraph-borders.test.ts` (toggles, joins, cells in a table, `w:between` open and save).
- **Not done:** paragraphs that take their borders from a style are not joined (only direct borders are).

### Underline menu as Word's: every underline type, Underline Color, More Underlines…, Ctrl+Shift+W (U26)

- **What was missing:** Home > Underline offered five lines. Underline types and colours from Word files opened as
  a plain single line, and every underline saved as single. The reader also had two of Word's names wrong
  (`dotDashHeavy` and `dotDotDashHeavy` for Word's `dashDotHeavy` and `dashDotDotHeavy`), so those underlines
  were dropped on open.
- **What changed:**
  - **One list of Word's 17 types** (`document/underlines.ts`): Word's value, the editor's id (the five older ids
    keep their names), and how CSS draws each one. Heavy lines draw thicker. CSS has no dot-dash, long dash or
    double wave, so those draw as the nearest line and save as what they are. The ribbon menu, the Font dialog,
    shape text, opening and saving all use it.
  - **Words only:** the mark draws no line of its own. A decoration puts one under each word, so the spaces stay
    clear. It is cached and rebuilt only on edits.
  - **Opening and saving:** `w:u` keeps its type and `w:color` both ways, including text typed in the app and
    formatting changes (`formatChange`).
  - **Underline menu** (both ribbon layouts): Underline, Double, Thick, Dotted, Dashed, Dot-dash, Dot-dot-dash and
    Wave, each drawn as it looks. Then More Underlines… (the Font dialog) and Underline Color as a flyout with
    Automatic. A colour picked on text that is not underlined underlines it, as in Word.
  - **Font dialog:** Underline style lists (none), Words only and all of Word's types. The preview draws heavy
    lines thicker.
  - **Ctrl+Shift+W:** Words only on, or off again.
- **Checked:**
  - **Word in the VM:** a file saved by the app with every type, two colours, an edited run and typed text passes
    the Open XML validator. Word opens it, draws every type, and saves all the values and colours back unchanged.
  - **Chrome, light and dark:** the same file in the app, the menu and its colour flyout, More Underlines… opening
    the Font dialog at the type and colour in use, and Ctrl+Shift+W. No overflow.
  - **Tests:** `underlines.test.ts` (every type opened as itself, saved back, a type and colour set in the editor,
    new text, the CSS, the words-only decoration).

### Optional fonts to download: Carlito, Caladea, Arimo, Tinos, Cousine, Gelasio (U39)

- **What was missing:** documents written in Office's fonts (Calibri, Cambria, Georgia…) broke their lines
  differently where those fonts are missing (Linux, the web build, Android), and there was no way to get stand-ins.
- **What changed:**
  - **Fonts list** (`document/optional-fonts.ts`): free fonts with the same widths as Office's. Carlito stands in
    for Calibri and Calibri Light, Caladea for Cambria, Arimo for Arial, Tinos for Times New Roman, Cousine for
    Courier New and Gelasio for Georgia. They come from Google Fonts' repository at a pinned commit, and each file
    is checked against its SHA-256. They are kept in IndexedDB (the app's data folder in the desktop app).
  - **Drawing:** each font is registered under its own name and under the Office names it stands in for, with
    `local()` first, so a real Calibri still wins where it is installed. Documents keep their own font names when
    saved. Downloaded fonts join the font list.
  - **File > Options > Fonts** (a page Word does not have): each font with what it stands in for, its size and
    licence, Download / Remove, Download All, and an error that says a connection is needed. Aptos may not be
    passed on, so the page links to Microsoft's own download.
  - **First-run setup:** an opt-in "Fonts with Office's widths" under Optional downloads.
  - **Message bar:** when an opened document uses an Office font the page cannot draw and a stand-in is not
    downloaded yet: "This document uses Georgia, which is not installed. Download Gelasio…?". The check measures
    text, so it works on the web without the font-list permission. A stand-in the system already has (Carlito,
    Liberation on many Linux systems) counts as drawn.
  - The desktop app's CSP allows `raw.githubusercontent.com` (connect) and `blob:` fonts, and the opener allows
    Microsoft's Aptos page.
- **Checked:** in Chrome, light and dark. A document in Georgia shows the hint. Download replaces Noto Serif with
  Gelasio, and the lines then break at exactly the words Word's do (Word in the VM: 7 lines, the same last word on
  every line; before, 6 lines). The fonts come back after a reload. Tests: names, CSS parsing, checksums refused,
  offline failure.
- **Known difference:** Arial drawn with Liberation Sans (installed here) wraps one word differently from Word's
  Arial in a 7-line paragraph; turning kerning off made it worse. That is not about U39.
- **Not done:** Symbol and Wingdings stand-ins (whether OpenSymbol covers their code points is still to check).

### Mailings tab: recipient lists, merge fields, Preview Results, Finish & Merge, Envelopes and Labels (U25)

- **What was missing:** there was no Mailings tab (an earlier one was removed in d16e459). Mail merge fields read
  from Word showed only their names.
- **What changed:**
  - **Mailings tab** (`components/ribbon/mailings-tab.tsx`, both ribbon layouts, KeyTips as Word's). It has
    Word's groups:
    - **Create:** Envelopes and Labels.
    - **Start Mail Merge:** Letters, Envelopes…, Labels…, Directory and Normal Word Document.
    - **Select Recipients:** Type a New List, Use an Existing List, and Choose from Outlook Contacts.
    - **Edit Recipient List.**
    - **Write & Insert Fields:** Highlight Merge Fields, Address Block, Greeting Line, Insert Merge Field, Rules
      (If…Then…Else, Merge Record #, Merge Sequence #, Next Record, Next Record If, Skip Record If), Match Fields
      and Update Labels.
    - **Preview Results:** Preview Results with record navigation, Find Recipient and Check for Errors.
    - **Finish & Merge:** Edit Individual Documents and Print Documents, for All, Current record or From–To.
  - **Recipient lists** (`document/merge-sources.ts`):
    - CSV and text files: commas, semicolons or tabs, quotes, UTF-8 or Windows-1252.
    - Excel workbooks: shared and inline strings, dates, and Select Table when there are several sheets.
    - Outlook contacts exported as vCard (2.1/3.0, quoted-printable) or Outlook CSV, read into Outlook's field names.
    - A list typed in New Address List.
    - The desktop app now reads .csv, .tsv, .xlsx and .vcf; it never writes them.
  - **Field results** (`document/merge-fields.ts`, wired into `field-results.ts` and `editor/word-field.ts`):
    MERGEFIELD with \b and \f, ADDRESSBLOCK and GREETINGLINE formats, MERGEREC, MERGESEQ, NEXT, NEXTIF, SKIPIF,
    and IF with merge fields inside it. Preview Results refreshes merge fields only, so a Word document's other
    fields keep Word's results.
  - **Fields in .docx** (`docx/inlines.ts`): fields with line breaks or fields inside them are written as Word's
    complex fields (nested begin/end, `<w:cr/>` for the Address Block's lines).
  - **Merged output** (`document/merge-output.ts`, `finishMerge` in `commands.ts`): the main document once per
    recipient, opened unsaved in a new window as Letters1. Print Documents opens File > Print on it.
- **Word's behaviour the merge copies**, each found by merging in Word in the VM:
  - an Address Block's lines become paragraphs of their own, and empty lines drop out;
  - a paragraph holding only empty merge fields is removed, except a copy's last paragraph;
  - with a suffix in the name format and no last name, the title is left out ("Kim", not "Dr. Kim");
  - the greeting falls back to first and last name;
  - NEXT moves to the next record inside one copy (labels), and SKIPIF leaves a record out.
- **Tests:** `merge-sources.test.ts` and `merge-fields.test.ts` (16 tests, including a Word-made fixture,
  `tests/docx-fixtures/mail-merge/word-merge-fields.docx`).
- **How it was checked:**
  - **Word, VM:** a main document saved by the app (Address Block, Greeting Line, MERGEFIELD \b \f, MERGEREC,
    an IF made by the Rules dialog) opens in Word with the same field codes. Word's merge with the same list gives
    the same text as the app's merge, line for line. The Open XML validator reports 0 errors.
  - **Chrome, light and dark:**
    - a CSV picked through Use an Existing List;
    - Address Block, Greeting Line and Insert Merge Field put in;
    - Preview Results showing record 1, then record 2;
    - Edit Individual Documents opening Letters1 with all three letters;
    - every dialog looked at, plus the overflow crawl.
- **Differences from Word:**
  - Match Fields matches a "Postal Code" column, where Word's own matching did not.
  - Envelopes and Labels makes a new document; Word's Add to Document is not offered.
  - A typed list is kept with the window, not saved as an .mdb.
  - Left out: Send Email Messages, and the Rules' Ask, Fill-in and Set Bookmark.

### Options > Advanced: whole words, smart paragraph selection, smart cursoring, click and type, Paste Options, AutoComplete (U24, part 2)

- **What was wrong or missing:** eight of Options > Advanced's editing options were greyed out as not available.
- **What changed** (`editor/smart-editing.ts`, `components/paste-options-button.tsx`). Each is on by default as in
  Word, and kept with the other editing options:
  - **When selecting, automatically select entire word:** a drag that reaches past one word selects whole words
    at both ends. A drag inside one word still selects part of it.
  - **Use smart paragraph selection:** Delete or Backspace on whole selected paragraphs removes the paragraphs,
    marks and all, instead of leaving empty ones. The last paragraph of the document or of a cell stays.
  - **Use smart cursoring:** after scrolling away from the cursor, an arrow key or Page Up/Down puts it on the
    page in view instead of jumping back.
  - **Enable click and type:** a double click in the empty part of the page below the text adds empty paragraphs
    down to there and puts the cursor in the last one: centred in the middle of the page, right-aligned near its
    right edge, left elsewhere.
  - **Show Paste Options button when content is pasted:**
    - After a paste, a "(Ctrl)" button sits at the end of what was pasted. Its menu (or Ctrl pressed alone, then
      K, M or T) pastes the same clipboard again as Keep Source Formatting, Merge Formatting or Keep Text Only.
    - Set Default Paste… opens Options > Advanced.
    - The button goes when the document changes or on Esc. It works in headers and footers too.
  - **Show AutoComplete suggestions:** after four letters of a month, a weekday or an AutoText entry's name, a tip
    above the cursor offers the whole of it ("October (Press ENTER to Insert)"). Enter or F3 puts it in, and Esc
    hides it.
- **Checked:**
  - `editor/smart-editing.test.ts` (5 tests): whole words both ways; deleting whole paragraphs, the option off,
    the last paragraph; completions and Enter; the pasted range kept until the document changes, and off with
    the option. The full suite passes. Typecheck and ESLint are clean.
  - Headless Chrome, light and dark, with real mouse and key events:
    - Dragging from "ick" to "bro" selected "quick brown".
    - Deleting a whole paragraph removed it.
    - "Octo" offered October, and Enter put it in.
    - A paste showed the button. Ctrl opened the menu, and Keep Text Only took the colour and font off.
    - A double click in the middle of the page, lower down, put the cursor in a centred paragraph there.
    - After scrolling down, ArrowDown moved the cursor to the line in view.
    - The overflow crawl shows only the 3 known galleries.
  - Word (VM) not needed: these change how editing behaves, not what is saved. Click and type writes ordinary
    empty paragraphs.
- **Still open:**
  - Prompt to update style and Keep track of formatting stay greyed: both need the Styles pane to track direct
    formatting as styles.
  - Click and type does not yet set a left indent or tab for clicks between the zones, or work beside text.
  - Smart paragraph selection does not change Cut.

### Options: Proofing and Language as Word's, Custom Dictionaries, grammar options (U24, part 1)

- **What was wrong or missing:**
  - Options > Proofing listed "Mark grammar errors as you type" as not available, though the app checks grammar
    as you type; its only switch was in the Editor pane.
  - There were no grammar settings, no Frequently confused words, no Recheck Document, and no exceptions for one
    document.
  - There were no Custom Dictionaries: added words went into a hidden list per language.
  - The Language page showed only the first-run locale.
- **What changed:**
  - **Proofing** is laid out in Word's sections: AutoCorrect options; When correcting spelling (the Ignore… and
    Flag repeated words options, Suggest from main dictionary only, Custom Dictionaries…); When correcting
    spelling and grammar (Check spelling as you type, Mark grammar errors as you type, Frequently confused words,
    Check grammar and refinements in the Editor Pane, readability statistics, Writing Style: Grammar with
    Settings…, Recheck Document); Exceptions for the document.
  - **Frequently confused words** (`editor/grammar-rules.ts`): could/would/should of, more/less/rather… then,
    your welcome / your not, its a / its not, it's own, their is / their are, alot. Only where the words around
    decide which is meant. Off with the option.
  - **Grammar Settings…** switches rule groups on and off (capitalization, punctuation, space between words, a/an,
    "I", confused words), with Reset All. The choices are kept with the Editor pane's (`editor/grammar.ts`).
  - **Check grammar and refinements in the Editor Pane** off: the pane lists spelling only.
  - **Recheck Document** asks as Word does, then checks the ignored words and grammar again.
  - **Hide spelling / grammar errors in this document only** (`document/proofing-exceptions.ts`) are kept in the
    document, as Word keeps them: `w:hideSpellingErrors` and `w:hideGrammaticalErrors` in settings.xml, read on open.
  - **Custom Dictionaries…** (`editor/custom-dictionaries.ts`, `components/proofing-dialogs.tsx`):
    - Word's model: named dictionaries, each for all languages or one, each on or off, and a default that Add to
      Dictionary writes to.
    - The dialog has Edit Word List… (Add, Delete, Delete all), Change Default, New…, Add… (reads a Word .dic file
      in UTF-16 or UTF-8), Remove, and Dictionary language.
    - Words added before move into CUSTOM.DIC. A word taken out, or a dictionary switched off, is taken out of the
      spelling checker at once.
  - **Language** (`document/language-settings.ts`): the display language (English only, said so), and the
    authoring languages with "Proofing installed", Add a Language… (with "Set as your preferred authoring
    language"), Remove and Set as Preferred. A preferred language set here proofs new documents.
- **Checked:**
  - Tests:
    - `editor/proofing-options.test.ts` (5 tests): confused words and their right uses; dictionaries on, off, per
      language and default; reading a Word .dic; the preferred language for new documents.
    - `docx/file-protection.test.ts`: the two exceptions written and read.
    - `options-pages.test.tsx` now checks grammar as you type is a real switch.
    - The full suite passes. Typecheck and ESLint are clean.
  - **Word (VM):** the file with both exceptions validates (0 errors), and Word keeps both elements when it saves
    the file again. The VM's headless Word has its own proofing off and writes these elements into every file it
    saves, so it can't show whether it hides the underlines.
  - Headless Chrome, light and dark:
    - Confused words are underlined, and the underlines go when the option is turned off.
    - Grammar Settings, Custom Dictionaries (New… "Place names", Edit Word List, adding Zeebrugge) and Recheck
      Document work. Hide grammar errors removes every grammar underline.
    - On Language, adding Dutch as preferred makes new documents Dutch.
    - No dialog scrolls or overflows.
- **Still open:**
  - Writing Style has Grammar only; Word's Refinements (clarity, conciseness…) are not checked by rules (the AI pass
    in the Editor pane does that).
  - The display language is English only.
  - Dictionaries are kept in the app, not as .dic files on disk, so Word does not see them.

### Info: Protect Document, Manage Document, History (U23)

- **What was wrong or missing:**
  - Info's Protect Document card only toggled a read-only state that was never saved.
  - Manage Document did nothing.
  - History was a placeholder.
  - An encrypted .docx could not be opened, and the app could not write one.
  - Open's "Recover Unsaved Documents" opened the file picker.
- **What changed:**
  - **Info** is laid out as Word's rows: Protect Document, Inspect Document (Check for Issues), Version History
    and Manage Document, each a square button with its explanation beside it. A row whose protection is on is
    highlighted and says what is on.
  - **Protect Document ▾** (Word's items):
    - **Always Open Read-Only:** saved as `w:writeProtection w:recommended="1"` in settings.xml, and read back. On
      open the app asks, as Word does, whether to open read-only (Yes / No / Cancel).
    - **Encrypt with Password…:** Encrypt Document, then Confirm Password. An empty password takes the encryption
      off. Saving writes the file encrypted as Word does (MS-OFFCRYPTO Agile: AES-256-CBC, SHA-512 with 100,000
      spins, data integrity HMAC), in a compound file with Word's DataSpaces.
      - New modules: `docx/encryption.ts`, `docx/cfb.ts` (compound file reader and writer, mini stream and DIFAT
        included), and `docx/sha512.ts` (synchronous, so the 100,000 spins take a fraction of a second).
      - Opening an encrypted file asks for its password; a wrong one says so and offers Try Again. The password is
        kept for later saves.
    - **Restrict Editing:** opens the Restrict Editing pane.
    - **Mark as Final:** "will be marked as final and then saved", then saves. It is written as Word writes it
      (`_MarkAsFinal` in custom.xml, keeping the other custom properties, and Status "Final").
      - A file marked final opens read-only, with Word's MARKED AS FINAL bar and Edit Anyway.
  - **Digital signatures** in an opened file are counted. Info and a SIGNATURES bar say a save here removes them,
    and the save does leave them out, as Word drops them when the document changes.
  - **Manage Document ▾ > Recover Unsaved Documents** (and the button on Open) opens the Unsaved Documents pane, or
    says there is nothing to recover.
  - **History:** every save of a Word document keeps a copy of the file as written (`document/versions.ts`,
    IndexedDB, the last 20 per file; an encrypted file's copies stay encrypted). History lists them by day with
    time, author and size.
    - **Open version** opens a copy in a new window, named with the time it was saved.
    - **Restore** makes it the document again and saves it over the file, as Word's Restore does.
    - **Delete all versions…** clears them.
  - The read-only and Password questions come before anything of the open document is let go, so Cancel leaves
    it as it was.
  - A settings.xml made from scratch is now in schema order. Track Changes and Restrict Editing used to come
    after `w:defaultTabStop`. The validator found this when it rejected the first Always Open Read-Only file.
  - `tools/word-render.py --password / --save-password / --info` (local): opens or saves with a password and
    prints HasPassword, ReadOnlyRecommended, Final and the signature count.
- **Checked:**
  - Tests:
    - `docx/encryption.test.ts` (6 tests): SHA-512 against Node's, compound files with small, large and 8 MB
      streams, encryption round trips at every segment boundary, wrong passwords, and a file Word encrypted.
    - `docx/file-protection.test.ts` (5 tests): read-only, final with another custom property kept, encrypted,
      all three together, signatures left out.
    - The full suite: 1567 tests pass. Typecheck and ESLint are clean.
  - **Real Word (office-runner VM):**
    - Files the app encrypted open in Word with the password, including a non-ASCII one, and report
      HasPassword=True. A wrong password gets "The password is incorrect".
    - A file Word encrypted opens in the app with its password.
    - The app's Always Open Read-Only file reports ReadOnlyRecommended=True, and its Mark as Final file
      Final=True.
    - A file with all three, saved again by Word with its password, reads back in the app with all three.
    - The validator reports 0 errors.
  - Headless Chrome, light and dark:
    - Every Protect Document item, a mismatched confirmation, the flagged row, Manage Document with nothing to
      recover, and History with three versions all work.
    - The MARKED AS FINAL bar stops editing, and Edit Anyway lets it go again.
    - Opening Word's encrypted file works: the Password dialog, a wrong password, Try Again, then the text.
    - The read-only question shows.
    - No dialog or menu scrolls or overflows, and the overflow crawl shows only the 3 known galleries.
- **Still open:**
  - **Add a Digital Signature** is left out: signing needs a certificate and its key (a .pfx), which the app
    cannot read yet. Signatures already in a file are shown and dropped on save.
  - The READ-ONLY bar (opened read-only on the author's advice) stops editing until Edit Anyway. Word lets you edit
    and asks for a new name when you save.
  - Word 2007's Standard encryption and certificate-only encryption are not read (the error says so).
  - Versions are kept in this app's storage only, not beside the file or on OneDrive as Word's are.
  - A draft recovered from Unsaved Documents comes back without its password.

### Quick Parts: Field…, Document Property, AutoText, Building Blocks Organizer (U22)

- **What was wrong or missing:** Insert > Quick Parts was a list of saved snippets with a name box. There was no
  Field… dialog, no Document Property or AutoText, no Building Blocks Organizer, and no category or description
  for a saved part. Fields other than captions, cross-references and dates had no result in the app. Category and
  Company were not saved to the .docx, so Word's DOCPROPERTY fields had nothing to show.
- **What changed:**
  - **Field… dialog** (`components/quick-parts-dialogs.tsx`):
    - Layout: Categories and Field names on the left, Field properties in the middle (date formats with
      today's date as an example, text and number formats, numeric pictures, a name, bookmark, style, property or
      Info category), Field options on the right (each field's switches, with a value box where one is needed), and
      Preserve formatting during updates (`\* MERGEFORMAT`). Description below.
    - Field Codes edits the instruction by hand.
    - The catalog (`document/field-catalog.ts`) has Word's 9 categories and 74 fields, each with its description
      and switches.
  - **Field results** (`document/field-results.ts`, used by `editor/word-field.ts`):
    - Fields with results: AUTHOR, TITLE, SUBJECT, KEYWORDS, COMMENTS, DOCPROPERTY, INFO, FILENAME, NUMPAGES,
      NUMWORDS, NUMCHARS, PAGE, SECTION, SECTIONPAGES, CREATEDATE, SAVEDATE, PRINTDATE, EDITTIME, DATE, TIME,
      USERNAME, USERINITIALS, QUOTE, SYMBOL, STYLEREF, MERGEFIELD («name»), MACROBUTTON / GOTOBUTTON, FILLIN / ASK
      defaults.
    - Word's general switches: Upper, Lower, FirstCap, Caps; roman, ALPHABETIC, Ordinal, CardText, OrdText, Hex,
      DollarText; `\#` numeric pictures (unused # places become spaces, as in Word); and `\@` date pictures.
    - A field the app has no result for shows its code faintly.
  - **Quick Parts menu** (Word's order):
    - The Quick Parts gallery by category, with a small picture of each block.
    - AutoText › (its entries, Save Selection to AutoText Gallery).
    - Document Property › (Author, Category, Comments, Company, Keywords, Subject, Title, inserted as their fields).
    - Field…, Building Blocks Organizer…, and Save Selection to Quick Part Gallery…
  - **Create New Building Block** (Name, Gallery, Category, Description) and the **Building Blocks Organizer**:
    - The Organizer lists Name / Gallery / Category / Template, sortable by column, with a preview, Edit
      Properties…, Delete and Insert.
    - Blocks keep a gallery, category and description (`editor/quick-parts.ts`). Older saved parts become Quick
      Parts in General.
  - `docx/io.ts`: Category is saved in core.xml and Company in app.xml, and both are read on open. A file's existing
    app.xml stays byte for byte unless Company changed.
  - `MenuFlyout` opens to the left when the window has no room on the right, for every menu that uses it.
  - `tools/word-render.py --fields` (local): has Word update every field and prints each code with Word's result.
- **Checked:**
  - Tests:
    - `document/field-results.test.ts` (6 tests) and `components/quick-parts.test.ts` (5 tests): results, formats,
      instructions built from the dialog, blocks, the saves, and Company in an existing app.xml.
    - The full suite: 1556 tests pass. Typecheck and ESLint are clean.
  - **Real Word (office-runner VM), with every field updated by Word:**
    - 26 fields with formats (CardText, OrdText, Ordinal, Hex, DollarText, ROMAN, ALPHABETIC, numeric pictures,
      FirstCap, Caps, CREATEDATE with and without a picture, STYLEREF, SECTION, PAGE, NUMPAGES, MACROBUTTON, SYMBOL,
      the document properties). Word gives the same text as the app for every one.
    - DOCPROPERTY Company and Category read the saved properties. A file saved by Word, then by the app with a new
      Company, shows the new one.
    - The validator reports 0 errors.
    - This found two differences, both fixed: Word's default date-and-time uses AM/PM in capitals, and an unquoted
      number in QUOTE is a character code (QUOTE 65 is "A").
  - Headless Chrome, light and dark:
    - Saving a selection as a block, the gallery, Document Property › Author, the Field dialog (Date formats, Seq's
      options, Field Codes, NUMWORDS \* CardText) and the Organizer with Modify Building Block all work.
    - No dialog or menu scrolls or overflows.
- **Still open:**
  - Word's own building blocks (cover pages, headers, page numbers… in Building Blocks.dotx) are not in the
    Organizer, and "Save in" is fixed to the app.
  - Fields Word inserts through a dialog of their own (TOC, Index, Hyperlink, Citation, AddressBlock…) go in as a
    plain field with their switches, without that dialog.
  - Document Property inserts fields, where Word inserts content controls bound to the property.
  - REVNUM, FILESIZE, TEMPLATE's path, USERADDRESS, LINK and INCLUDETEXT have no result in the app.
  - The dialog's layout follows Word from memory; there is no screenshot of it in the repo.

## 2026-11-15

### Symbol dialog: font and subset, character code, Special Characters, Shortcut Key (U21)

- **What was wrong or missing:** More Symbols… was a search box over about 60 fixed characters. There was no font,
  no subset, no character code or name, no Special Characters tab, and no way to give a symbol a key. Insert >
  Symbol showed a fixed set rather than the symbols last used. Word's symbol keys (Ctrl+Alt+C ©…) were not bound.
- **What changed:**
  - `components/symbol-dialog.tsx` (new), Word's Symbol dialog:
    - **Symbols tab:** Font ((normal text), the app's fonts, and Symbol / Wingdings / Webdings with their 32–255
      codes) and Subset (24 Unicode blocks; it follows the grid as it scrolls and scrolls the grid when chosen). A
      16-column grid scrolling whole rows (arrows, Page Up/Down, Home/End, Enter, double click), and Recently used
      symbols. The Unicode name, Character code with from: Unicode (hex) / ASCII (decimal) / ASCII (hex) (typing a
      code selects it), AutoCorrect… (opens AutoCorrect with With: filled in), Shortcut Key… and the symbol's keys.
    - **Special Characters tab:** Word's 20 characters with the keys the app binds.
    - Insert keeps the dialog open and Cancel becomes Close, as in Word.
  - **Customize Keyboard** (Shortcut Key…): current keys, Press new shortcut key, Currently assigned to, Assign and
    Remove. A key moves from the command that had it; the app's own keys (Ctrl+S…) cannot be taken.
  - **Data:** `components/symbol-names.json` (3186 names in 24 blocks, loaded when the dialog opens), generated by
    `tools/gen-symbol-names.py` from Unicode 15.1's UnicodeData.txt.
  - `editor/symbols.ts` (new): recently used symbols (Word's 20 to start with, kept in this browser), inserting in
    a symbol's font, Word's Special Characters, and `symbol:` shortcut commands.
  - `editor/shortcuts.ts`: Word's Ctrl+Alt+C ©, Ctrl+Alt+R ®, Ctrl+Alt+T ™, Ctrl+Alt+. … and Ctrl+Alt+Num - (em
    dash). Keys assigned to symbols run from the same lookup.
  - Insert > Symbol shows the 20 most recently used symbols, five to a row, each in its own font.
- **Checked:**
  - `editor/symbols.test.ts` (6 tests): names, codes, inserting twice in a font, a symbol key moving to and from ©,
    Word's keys, the saved runs. The full suite: 1545 tests pass. Typecheck and ESLint are clean.
  - Headless Chrome, light and dark: the subset jumps to Currency Symbols; typing 20AC selects € (Euro Sign); Insert
    twice gives "€€" and Close; Recently used then starts with €; Special Characters shows Copyright with
    Ctrl+Alt+C; Customize Keyboard opens on ©. No dialog scrolls or overflows, and the crawl finds nothing new.
  - **Real Word (office-runner VM):** a save with € © ™ — … → ★ (non-breaking space) Ω, and Wingdings J, Symbol p,
    Wingdings ü. Word draws ☺ π ✓ for the font glyphs and embeds Wingdings and Symbol. The validator reports 0
    errors.
- **Still open:**
  - Symbol, Wingdings and Webdings are not installed on Linux, so the app shows their letters where Word shows the
    glyphs (the saved file is right).
  - The Subset list is fixed: it does not check which blocks a font has.
  - Ctrl+- and Ctrl+Num - zoom out in this app, so the en dash, nonbreaking hyphen and optional hyphen have no
    default key.
  - Customize Keyboard has no Categories / Commands lists and no "Save changes in" (keys stay in this browser or
    app). Word's Alt+X code toggle is not built.
  - The dialog's layout follows Word from memory; there is no screenshot of it in the repo.

### Spelling in the right-click menu: Ignore All, AutoCorrect, Language (U20)

- **What was wrong or missing:** a left click on a red underline opened a small menu of its own (suggestions, Add
  to dictionary, Ignore), which Word does not have, and the right-click menu knew nothing about spelling. There was
  no AutoCorrect or Language choice for a misspelling. The checker's suggestions came in its own order, so "wrods"
  offered prods, woods, rods, then words.
- **What changed:**
  - `components/text-context-menu.tsx`: a right-click on a misspelling starts the menu with Word's spelling section:
    up to five suggestions in bold (or "(no spelling suggestions)"), Ignore All, Add to Dictionary, AutoCorrect ›
    (each suggestion adds an AutoCorrect entry and fixes the word; AutoCorrect Options…) and Language › Set
    Proofing Language… (the Language dialog). A line separates it from Cut, Copy…. Menu rows can open any submenu
    (Paste Options was the only one), on the left when the window has no room on the right.
  - The left-click spelling popup (`components/spell-menu.tsx`) and its styles are gone.
  - `editor/spellcheck.ts`: `rankSuggestions` puts suggestions made of the typo's own letters first (a swap), the
    rest in the checker's order; the Editor pane gets the same order.
- **Checked:** `components/text-context-menu.test.ts` (3 new tests); the full suite, 1539 tests pass; typecheck and
  ESLint clean. Headless Chrome with the real checker, light and dark: right-click "wrods" shows words, prods,
  woods, rods, then Ignore All… ; the AutoCorrect submenu lists them and AutoCorrect Options…; Ignore All clears
  both "wrods" underlines; Set Proofing Language… opens the Language dialog; a suggestion replaces the word; a left
  click opens no menu; nothing in the menu scrolls or sits off screen.
- **Still open:**
  - Word 365 shows the spelling part as a card with "See More" (the Editor pane); this follows the classic list,
    from memory (no screenshot of Word's spelling menu in the repo).
  - Ignore All lasts for the session in this app; Word keeps it with the document.
  - Language › Language Preferences… (needs Options > Language, U24). Grammar marks stay with the Editor pane item.
  - On the tablet, suggestions now need a long press (the right-click menu) instead of a tap.

### KeyTips: Alt or F10 shows letters on the ribbon (U18)

- **What was missing:** Word's KeyTips. Alt did nothing, so the ribbon could not be used from the keyboard.
- **What changed:**
  - `components/ribbon/keytips-layer.tsx` (new, mounted in `workspace.tsx`): Alt pressed and released on its own,
    or F10, badges File, the tabs and the Quick Access Toolbar (1–9, then 09, 08…). A tab's letters open it and
    badge its commands; a command's letters press it (a split button's arrow when Word's key opens its menu: Paste
    V, Font Color FC, Bullets U…; text boxes are focused, check boxes ticked). Alt+letter goes straight to a tab
    (Alt+H). Backspace takes a letter back, Esc goes back a level, and Alt, F10, a click, the wheel, resizing or
    leaving the window hides them. Not shown while a modal dialog is open. Alt with Shift, Ctrl or a symbol
    (Alt+Shift+X, Alt+=) stays a shortcut.
  - The layer reads the ribbon from the page (the tab panel in front, each control's name), so every tab, contextual
    tab and the user's own tabs get KeyTips without each button being tagged. Style thumbnails get none; the
    gallery's More button gets L, launchers their own letters (FO, FN, PG, FY).
  - `components/ribbon/keytips.ts` (new): Word's letters for the tabs and for Home, Insert, Design, Layout,
    References, Review and View; every other control gets two letters of its name. Keys on one level never start
    another key, so typing stops at the first full match.
  - Badges use theme tokens (`--app-keytip-*`) in light and dark.
- **Checked:** `components/ribbon/keytips.test.ts` (4 tests); the full suite, 1536 tests pass; typecheck and ESLint
  clean. Headless Chrome with real key events, light and dark: Alt badges File, the tabs and the toolbar; H then 1
  bolds the selection with the text unchanged; Alt, N opens Insert; Esc goes back to the tabs and then hides them;
  Alt+W opens View with Ruler R, Gridlines G, Navigation Pane K; F10 shows and hides; Alt+Shift shows nothing.
- **Still open:**
  - Word's letters come from memory (Word 365); there is no screenshot of Word's KeyTips in the repo, and the Word
    in the VM runs hidden (PDF export only), so it cannot show them.
  - No KeyTips inside the menus and galleries a key opens (Word goes on badging their items); arrows work there.
  - Tabs with no Word letters known (Draw, Mailings commands, contextual tabs' commands) use generated letters.
  - Controls scrolled out of a narrow ribbon get no badge until it is scrolled.

### Lists made in the app save their own formats and nested levels to Word

- **What was wrong or missing:** every list made in the app was saved against one Word numbering with a single
  level, "1." or "•", and no indents. A nested item was written at `ilvl` 1, 2… that the numbering did not define, so
  Word drew nested lists its own way. A list's own marker (a., I., 1), ✓…), Legal 1.1. numbering and bullets inside
  a numbered list were all lost, and the text sat at the margin with no hanging indent.
- **What changed:**
  - **Save** (`document/docx/project.ts`, `appListDefinition` / `appListNumId`): each app-made list gets a
    nine-level Word numbering built from what the editor draws at each depth: that depth's list's own kind and
    marker, else 1. a. i. / • ○ ■, or 1. 1.1. 1.1.1. (with `w:isLgl`) for Legal. Indents are Word's: the text 0.5" in
    a level, the marker hanging 0.25" (Legal's hang grows a part a level so its numbers fit). Nested lists share
    their parent's `w:num` at their own level. A definition already in the file is reused when identical; numbered
    lists still each get their own `w:num` and restart as before (U19).
  - **Drawing** (`index.css`, `editor/indent.ts`): the app's own lists step 36 pt (0.5") a level instead of 1.75em,
    so the screen and Word put the text in the same place, before and after a save. Adjust List Indents now reads
    Word's defaults for them.
  - `editor/word-markers.ts`: `appLevel`, one level of an app list as a Word format and text.
- **Checked:**
  - `document/docx/app-lists.test.ts` (7 tests): nested 1. a. i. as one list with Word's indents, nested bullets,
    own markers also on a nested list, Legal, bullets in a numbered list, reuse with separate restarts, reopening.
  - The full suite: 1532 tests pass. Typecheck and ESLint are clean.
  - The validator: 0 errors on all seven saves.
  - **Real Word (office-runner VM)** rendered all seven: 1. a. i., • ○ ■, I. / 1) / ✓, 1. 1.1. 1.1.1., ○ under a
    number, two lists each from 1. Word's text positions (from the PDF) are 36 / 72 / 108 pt from the margin; the
    editor's, measured in headless Chrome, are the same.
- **Still open:**
  - The editor draws an app list's marker right before the text (CSS markers); Word left-aligns it 0.25" before.
  - Spacing: the editor still puts 0.75em below an app list; Word's list paragraphs keep only their own spacing.
  - An item indented with Tab inside a list with its own marker draws that marker; the save uses the level's
    default format there.

### Text right-click menu: fits the window; Search names the caret's word (U19 follow-up)

- **What was wrong or missing:** the text right-click menu was clamped to a fixed 360 px from the window's bottom,
  but with the list commands it is 486 px tall, so a right-click low on the page drew its last rows (Translate,
  Link…, New Comment) below the window. With nothing selected it offered Search “show”, a placeholder word.
- **What changed:** `components/text-context-menu.tsx` measures the menu after it renders and opens it below and to
  the right of the click when it fits, else above / to the left, always 8 px inside the window (`placeMenu`). With
  no selection Search names the word the caret is in (`selectedWord`), or reads just "Search" between words.
- **Checked:** `components/text-context-menu.test.ts` (4 tests); the full suite, 1525 tests pass; typecheck and
  ESLint clean. Headless Chrome, light and dark, 1300 × 900: the menu on a list item low on the page opens above it
  and nothing is off screen.

### List right-click menu: Restart at 1, Continue Numbering, Set Numbering Value, Adjust List Indents (U19)

- **What was wrong or missing:** right-clicking a list gave no list commands. Set Numbering Value (from the
  Numbering gallery) only changed the list's start, and Continue Numbering counted every list before it, whatever
  list it belonged to. The save was also wrong: lists the app made all shared one Word numbering, so Word counted
  them as one list. Two separate lists showed 1, 2 and 3, 4 in Word, while the app showed 1, 2 and 1, 2.
- **What changed:**
  - **Menu** (`components/text-context-menu.tsx`): Adjust List Indents… on any list. On a numbered list also Restart
    at 1, Continue Numbering (greyed out when no numbered list comes before) and Set Numbering Value…. Menu rows can
    now be disabled.
  - **Commands** (`editor/list-numbering.ts`, new):
    - Restart at 1 splits the list at the caret's item, so the items above it keep their numbers.
    - Continue Numbering makes the whole list count on from the numbered list before it, and takes that list's
      format.
    - A list that continues another keeps its numbers right as items above it are added or removed. The fix is part
      of the same undo step.
  - **List attributes** (`editor/lists.ts`):
    - `continueList`, plus `listFamily` (the Word list it counts with).
    - `openedAs` (how it was opened), so an opened list whose numbering was not touched is saved as Word wrote it.
    - `listIndent` for Adjust List Indents.
  - **Dialogs** (`components/list-numbering-dialogs.tsx`, new):
    - Set Numbering Value, as Word's: Start new list / Continue from previous list, Advance value (skip numbers), Set
      value to, Preview. The Numbering gallery now opens this one too; the old dialog and the old start-number helpers
      in `editor/home-actions.ts` are gone.
    - Adjust List Indents: Number position, Text indent, Follow number with (Tab character / Space / Nothing) and Add
      tab stop at, in cm. It applies to the list's first level. An app list adjusted this way is drawn with
      Word-style markers (`appListLevels` in `editor/word-markers.ts`, `editor/indent.ts`).
  - **Save** (`document/docx/project.ts`):
    - Each numbered list that starts again (Restart at 1, Set Numbering Value, or just a new list) gets its own
      `w:num` with a `w:startOverride`.
    - A list that continues shares the numbering of the list it continues.
    - Lists opened from Word with unchanged numbering keep their own `w:num`.
    - The app's own numbering definition is only added when a list made in the app needs it, so untouched Word
      documents gain nothing.
    - On open, lists carry where they start and whether they continue (`listStart` / `listAttributes`).
    - Adjust List Indents is saved as the first-level items' own `w:ind` (and a `num` tab stop). Follow number with
      Space / Nothing gives the list its own copy of its numbering with `w:suff`.
- **Checked:**
  - `editor/list-numbering.test.ts` (7 tests): restart splits and saves a `w:startOverride`; two lists save
    separately; continue shares the numbering; numbers follow edits above, undone in one step; Advance value; an
    opened unchanged list keeps its numbering; Adjust List Indents drawn and saved (`w:ind`, `num` tab, `w:suff`).
  - The full suite: 1521 tests pass. Typecheck and ESLint are clean.
  - **Real Word (office-runner VM)** on five saves: separate lists; restart at item 3, continue, advance to 10; the
    same file opened and saved again; then restart at 5; and indents with tab, space and nothing after the number.
    Word showed the same numbers as the app in each, and the app shows those numbers again when it opens the files.
  - The validator: 0 errors on all five.
  - Chrome: the menu items run with no console errors (light and dark).
  - Screenshots in headless Chrome, light and dark: the menu on a second list (all four items), on the first list
    (Continue Numbering greyed out) and on a bullet (only Adjust List Indents…); both dialogs fit with no scrolling.
    The dialog overflow crawl finds nothing new (only the font, SmartArt and equation galleries Word also scrolls).
- **Still open:**
  - Adjust List Indents for deeper levels (it changes the first level only), and drawing the added tab stop in the
    editor (it is saved).
  - Lists made in the app saving as one level of "1." / "•": fixed the same day (entry above).
  - Word's list menu items come from memory; there is no screenshot of Word's list right-click menu in the repo.

## 2026-11-14

### Status bar: Go To, Word Count, Zoom, Language and Customize Status Bar (U17)

- **What was wrong or missing:** the status bar's page number, word count and zoom were plain text. A selection
  had no count of its own. The language button changed the whole document's language, and there was no way to
  mark some text as another language or as not to be checked. There was no Track Changes indicator and no Customize
  Status Bar.
- **What changed:**
  - **Clicks** (`components/status-bar.tsx`): the page number opens Go To, the word count Word Count, the language
    the Language dialog, and the zoom percentage the Zoom dialog. The book icon opens the Editor pane (a tick, or a
    cross when there are spelling errors).
  - **Selection counts:** "3 of 43 words" while text is selected, the character count likewise.
  - **Customize Status Bar** on right-click: Word's items with ticks and current values, saved per user
    (`document/status-bar.ts`). Section, Character Count, Track Changes (click to turn on or off), Caps Lock and
    Overtype are off by default, as in Word.
  - **Shared dialogs** (`components/status-dialogs.tsx`), now also used by Review > Word Count and View > Zoom:
    - Word Count with Word's statistics (pages, words, characters with and without spaces, paragraphs, lines) for
      the selection or the document, and "Include textboxes, footnotes and endnotes" (`editor/word-count.ts`).
    - Zoom with 200 / 100 / 75 %, Page width, Whole page, Many pages, Percent and a preview.
    - Language: marks the selection (or the word at the caret) with a language, or "Do not check spelling or
      grammar"; Set As Default changes the document's language. Review > Language now opens it through Set Proofing
      Language….
  - **Language on text:** a new `proofing` mark (`editor/proofing.ts`) carries `w:lang` and `w:noProof`. It is
    read from and written to .docx (`docx/inlines.ts`), and an opened run keeps its other properties when only its
    language changes.
  - **Spelling:** `editor/spellcheck.ts` skips "do not check" text and checks text in another language with that
    language's dictionary, loading it when needed. Text in a language the app has no dictionary for is not checked,
    as in Word. Suggestions come from the word's language.
  - **Startup fix** (`editor/document-editor.tsx`): the editor is now made after the first render
    (`immediatelyRender: false`). TipTap destroyed an editor made during render 1 ms later unless the app had
    mounted by then, and the app's first render is split into chunks by React. Components then started with a
    destroyed editor and the first one to read its view took the window down. Until now, the status bar's start-up
    error (logged in U16) happened to force React to finish the render in one go. Start-up now logs no errors.
- **Checked:**
  - `editor/proofing.test.ts` (8 tests): marking a selection, the word at the caret, noProof saved and opened,
    changing an opened run's language, word and selection counts.
  - The full suite: 1514 tests pass. Typecheck and ESLint are clean.
  - The validator: 0 errors on a save with `w:lang` and `w:noProof`.
  - Chrome, light and dark: each click opens its dialog; "3 of 43 words"; marking "een Nederlandse zin" as Dutch
    takes its three red underlines off and shows "Dutch"; Zoom 75 % applies; Customize Status Bar turns on
    Section, Character Count and Track Changes, and Track Changes then toggles from the bar; start-up has no console
    errors (four runs).
  - The dialog overflow crawl.
- **Still open:**
  - Formatted Page Number, Vertical Page Position, Line Number and Column in Customize Status Bar.
  - Text width in the Zoom dialog.
  - Detect language automatically.
  - Language Preferences… (Options > Language, U24).
  - The Customize Status Bar list follows Word from memory; there is no screenshot of it in the repo.

### Design tab: Style Sets, Paragraph Spacing, Customize Colors / Fonts, Save Current Theme (U16)

- **What was wrong or missing:** the Design tab had a short list of app-made themes and colour/font choices that
  only changed CSS on screen. There was no Style Set gallery, the Paragraph Spacing presets were not Word's, colours
  and fonts could not be customized, and a theme could not be saved or loaded. A saved .docx kept none of it, and
  theme colours on borders, shading and runs (`w:themeColor`, `w:themeFill` with tint/shade) were lost.
- **What changed:** Word's own design data, generated from Word's files by `tools/word-design-extract.py`
  (`document/word-design-data.ts`: themes, colour and font schemes, the Office theme part;
  `document/word-style-sets.ts`: the 18 Style Sets). `document/design.ts` holds the logic: themes,
  custom schemes and themes (kept in local storage), the theme part written with the chosen colours and fonts,
  `.thmx` save and load, Style Set catalogs, and the Paragraph Spacing values. On the Design tab
  (`components/ribbon/design-tab.tsx`), classic and single-line ribbon:
  - **Themes** menu: Office and Custom thumbnails, Reset to Theme from Template, Browse for Themes… (`.thmx`),
    Save Current Theme….
  - **Style Set** gallery: each thumbnail drawn in the current theme, with scroll arrows and a More panel.
  - **Colors** and **Fonts** menus: Word's schemes plus Custom ones. Customize Colors… opens Create New Theme
    Colors (twelve colours with a light and dark sample); Customize Fonts… opens Create New Theme Fonts
    (`components/theme-dialogs.tsx`).
  - **Paragraph Spacing**: Default plus Word's six built-in presets, each with a sample.

  The page is drawn from the chosen Style Set and theme (`docx/session.ts` `showDocumentDesign` /
  `designStyleSheet`). Saving writes the Style Set and spacing into `styles.xml` and the theme into the theme part,
  changing an opened document's theme in place (`docx/io.ts`). Theme colour references on runs, borders and
  shading are read and written (`wml-read.ts`, `wml-write.ts`, `model.ts`). The choices survive the app's own HTML
  (`header.ts`, `page-setup.ts`), and the desktop app can open `.thmx` (`src-tauri/src/lib.rs`).

- **Checked:**
  - `document/design.test.ts` (10 tests).
  - Typecheck, ESLint and the full suite: 1506 tests pass.
  - The Open XML SDK validator: 0 errors on four saves (Lines (Distinctive) + Ion; Shaded + Relaxed + Slipstream
    colours; Double; f02 opened and saved with Casual + Facet).
  - **Word (VM)** renders all four with the set's headings, the theme's fonts and colours, and the spacing; the
    Lines + Ion page matches the app's screen.
  - Chrome, light and dark: the Themes, Colors, Fonts and Paragraph Spacing menus, both Customize dialogs, and
    applying a theme, a Style Set and Double spacing.
  - The dialog overflow crawl.
- **Still open:**
  - Save as a New Style Set… (needs a Word template the app does not write).
  - Custom Paragraph Spacing… (needs Manage Styles).
  - Editing or deleting a custom scheme from its right-click menu.
  - Save Current Theme… and Browse for Themes… were not run in the desktop app (`verify-list.md`).
  - At startup the status bar's word count read an editor that was not ready yet (before this change too); found
    and fixed with U17 (the editor is made after the first render).

### Outline view and the Outlining tab (U15)

- **What was wrong or missing:** View > Outline only hid every paragraph that was not a heading; there was no
  Outlining tab, nothing could be collapsed, promoted or moved as an outline, and Heading 7 to 9 could not be reached.
- **What changed:** Word's **Outline view**: each paragraph a step in per level after its symbol (⊕ heading with text
  under it, ⊖ heading without, a dot for body text), a grey wave under a collapsed heading, paragraph indents and the
  ruler not shown. The **Outlining** tab opens in front of Home with the view: Promote to Heading 1, Promote, the
  Outline Level box (Level 1-9, Body Text), Demote, Demote to Body Text, Move Up / Move Down, Expand / Collapse (a
  level at a time, body text first), Show Level (Level 1-9, All Levels), Show Text Formatting, Show First Line Only and
  Close Outline View, on the classic and the single line ribbon. A click on a symbol selects the heading with what is
  under it, a double click collapses or expands it all; a collapsed heading moves, promotes and demotes with what is
  under it, also through Undo and Redo, and the caret never stops in collapsed text. Keys as in Word: Tab / Shift+Tab,
  Alt+Shift+Left/Right/Up/Down, Alt+Shift+Plus/Minus, Alt+Shift+1-9, Alt+Shift+A, Alt+Shift+L, and Ctrl+Alt+P / O / N
  for Print Layout, Outline and Draft; Tell Me finds Outline and Draft. Levels 7-9 are paragraphs with
  `w:outlineLvl` (the editor's headings stop at 6). What is collapsed is the view's own state, as in Word: not saved,
  forgotten on leaving (`editor/outline-view.ts`, `components/ribbon/outlining-tab.tsx`, `ribbon.tsx`,
  `editor/shortcuts.ts`, `index.css`).
- **Checked:** unit tests (`editor/outline-view.test.ts`: symbols and indents, collapse / expand steps, Show Level,
  promote and demote with a collapsed subtree, Heading 6 to level 7 saved as `w:outlineLvl`, move with Undo / Redo,
  the caret kept out of collapsed text, the state forgotten on leaving); Chrome light and dark: the tab opens with the
  view, Collapse x3 / Expand, Show Level 1, Alt+Shift+Up, Tab, the Outline Level box, double click and click on a
  symbol, First Line Only and plain text, the single line ribbon and its More menu, Close back to Print Layout with
  Home in front; every menu fits; typecheck, lint, the full suite, the overflow crawl (nothing new); **in Word (VM)**
  the app's level-7 paragraph reads as outline level 7 (validator: 0 errors), and Word's level-8 paragraph opens in
  the app at level 8.
- **Still open:** dragging a symbol to move a heading (Move Up / Down and the keys do it); Word's Master Document
  group (the app has no subdocuments); Word's own look for Heading 7-9 (they are drawn as their paragraph style).

### Source Manager, Create Source, Edit Citation and placeholders (U14)

- **What was wrong or missing:** sources were a flat author/title/year list kept only in the app; citations were
  plain text, not Word's CITATION fields; a Word document's sources (customXml `b:Sources`) and its bibliography were
  not understood, so neither could be updated; there was no Source Manager, no Edit Citation and no placeholders.
- **What changed:** Word's **Create Source** with all 17 source types and their fields (Show All Bibliography Fields
  in two columns, Corporate Author, Edit Name, a tag with a duplicate warning), **Source Manager** (Master List kept
  across documents and Current List, search, sort, Copy / Delete / Edit / New, ✓ cited and ? placeholder marks,
  preview), **Insert Citation** menu (sources, Add New Source…, Add New Placeholder…), **Style** (APA, Chicago,
  Harvard - Anglia, IEEE, MLA, Turabian), the **Bibliography** gallery (Bibliography / References / Works Cited, Insert
  Bibliography), and on a citation's right-click menu Edit Citation… (pages, suppress author / year / title), Edit
  Source…, Convert Citation to Static Text and Update Citations and Bibliography. Citations are saved as Word's
  citation content controls around a CITATION field; the bibliography as a BIBLIOGRAPHY field over "Bibliography"
  paragraphs; the sources and style as Word's custom XML part. An untouched Word citation or bibliography is written
  back as read. CSL-JSON and BibTeX imports (add-in) now make full sources (`document/bibliography.ts`,
  `document/bibliography-store.ts`, `document/docx/bibliography-field.ts`, `document/docx/sources-part.ts`,
  `editor/bibliography.ts`, `editor/word-field.ts`, `components/source-dialogs.tsx`, `ribbon/references-tab.tsx`,
  `text-context-menu.tsx`). The editor's empty paragraph after a final bibliography is no longer saved.
- **Checked:** unit tests against Word's own output for every source type in all 6 styles
  (`document/bibliography.test.ts`, fixtures `tests/bibliography/` and `f25_citations_word.docx` made by Word), the
  editor round trip, style switch, Edit Citation and placeholders (`editor/citations.test.ts`), edit-fidelity on the
  new fixture; the Open XML SDK validator passes the app's file in each style; **in Word (VM)** each app-made file
  opens with the right style and sources, all 71 field results match Word's after updating fields (IEEE: same text,
  Word draws it as a table), and Word keeps the app's citations when it saves; Chrome light and dark: menus, Create
  Source (short and Show All), Edit Name, Source Manager, Placeholder and Edit Citation fit without scrolling;
  typecheck, lint, the full suite, the overflow crawl (nothing new).
- **Still open:** IEEE is written as paragraphs (Word uses a table); the Language list; Browse… for another master
  list; Search Libraries; the other styles (GB7714, GOST, ISO 690, SIST02); the Bibliographies gallery wrapper control
  on insert; Save Selection to Bibliography Gallery.

### Footnote and Endnote dialog, note numbering and Convert (U13)

- **What was wrong or missing:** the References > Footnotes launcher did nothing; notes were always numbered 1, 2, 3
  and i, ii, iii, whatever the document said; notes made in the app were **not saved to .docx at all**; a custom mark
  (`w:customMarkFollows`) and the numbering options in settings.xml were dropped on save; Word's own notes ignored
  their number format.
- **What changed:** Word's **Footnote and Endnote** dialog (launcher, single line ribbon, Tell Me): Location
  (footnotes Bottom of page / Below text, endnotes End of document / End of section), Convert… (all footnotes to
  endnotes, all endnotes to footnotes, swap; one Undo step), Number format, Custom mark, Start at (with the number as
  it will show), Numbering (Continuous, Restart each section, Restart each page), Insert and Apply. App notes and
  Word's notes are numbered together, in Word's formats (a…z aa, I II, *, †, ‡, §), on the page and in the note area.
  The options are read from settings.xml and the last section, saved to both when changed, and app notes are saved
  as real footnotes/endnotes (with separators, FootnoteText/Reference styles, next free ids); a converted Word note's
  text moves to the other part (`document/note-numbering.ts`, `document/note-settings.ts`, `editor/note-labels.ts`,
  `editor/note-convert.ts`, `components/footnote-dialog.tsx`, `docx/project.ts`, `docx/wml-write.ts`).
- **Checked:** unit tests (`editor/footnote-options.test.ts`: formats, numbering with start / restart / custom marks,
  save of app notes, options round trip, Convert moving Word's note text); the Open XML SDK validator passes a saved
  file with converted notes, a custom mark and changed options; LibreOffice draws its notes; typecheck, lint, the
  full suite; Chrome light and dark: Apply (a, b, c from 3) relabels the text and the note area to c, d, Convert turns
  them into i, ii endnotes; both dialogs fit without scrolling and the overflow crawl finds nothing new.
- **Still open:** notes are still drawn only at the page bottom and the document end (Below text and End of section
  are saved, not drawn); one set of options per document (no "This section"); no footnote layout columns; no
  Symbol… button for the custom mark; the note text is typed in the dialog (app notes hold plain text).

### Paste Special, Paste as Picture and Set Default Paste (U12)

- **What was wrong or missing:** there was no Paste Special or Set Default Paste; Merge Formatting from the Paste
  menu pasted plain text; the Paste button always kept the source formatting, whatever Options said.
- **What changed:** the Paste menu has Word's Paste Options (Keep Source Formatting, Merge Formatting, Picture, Keep
  Text Only), Paste Special… and Set Default Paste… (Options > Advanced, Cut, copy, and paste). **Paste Special**
  (Ctrl+Alt+V, Tell Me) shows the source and lists what the clipboard holds: HTML Format, Unformatted Text,
  Unformatted Unicode Text, Picture (PNG), with Word's Result text; Paste link is shown disabled. **Picture** pastes
  copied text as a PNG of how it looks, at the text's size; a copied picture pastes as itself. Merge Formatting now
  keeps bold, italic, links and lists and drops fonts, sizes and colours, through the editor's own paste handling;
  the Paste button, Ctrl+V's menu twin and the object menus follow the default paste options
  (`editor/paste-special.ts`, `components/paste-special-dialog.tsx`, `editor/editing-behavior.ts`,
  `editor/home-actions.ts`).
- **Checked:** unit tests (`editor/paste-special.test.ts`: the formats list, the source, keep / merge / unformatted,
  lines as paragraphs); typecheck, lint, the full suite; Chrome light and dark with formatted HTML on the clipboard:
  each option pastes as described, the picture keeps the list and the text size, Ctrl+Alt+V opens the dialog, Set
  Default Paste opens Options at Cut, copy, and paste; the menu and dialog fit without scrolling and the overflow
  crawl finds nothing new.
- **Still open:** Paste link and Display as icon, RTF and metafile formats (not readable from a web view's
  clipboard); the Paste Options button after a paste; Picture in the desktop app's WebKitGTK is not yet checked.

### Track Changes options, Show Markup and Restrict Editing (U11)

- **What was wrong or missing:** formatting made with Track Changes on was not tracked, and Word's formatting changes
  (`w:rPrChange`) were lost; Track Changes was not saved with the document; there was no No Markup, Show Markup menu,
  Lock Tracking or Track Changes Options; Restrict Editing and Block Authors only turned editing off for the session.
- **What changed:** bold, italic, fonts, sizes, colours and the like made while tracking become a formatting change
  ("Formatted: Bold", "Not Italic", "Font size: 18 pt") that the Reviewing Pane lists and Accept / Reject settle
  (Reject puts the old formatting back); they are read from and saved as `w:rPrChange`, and Word's own are written
  back as read. Track Changes is a split button: For Everyone, Just Mine, Lock Tracking (with an optional password).
  The markup list gains No Markup, and the dropdown shows the current mode. Show Markup has Comments, Ink,
  Insertions and Deletions, Formatting, Specific People (hide one reviewer's changes) and Track Changes Options…,
  which is also the Tracking group's launcher (Comments, Ink, Insertions and Deletions, Formatting, Reviewing Pane,
  Change User Name…). Restrict Editing opens Word's pane: limit formatting to styles, allow only Tracked changes /
  Comments / Filling in forms / No changes, Yes, Start Enforcing Protection with an optional password (stored as
  Word's salted SHA-512 hash, 100 000 spins) and Stop Protection asking for it. Enforced, Read only and forms make the
  editor read-only, Comments lets only comments through, Tracked changes locks Track Changes on, and limited
  formatting refuses direct formatting. Protection and Track Changes are read from and saved to settings.xml
  (`w:documentProtection`, `w:trackRevisions`); an opened file's settings apply after its content has loaded, and a
  new document starts with neither (`document/review.ts`, `document/protection.ts`, `editor/protection.ts`,
  `editor/track-changes.ts`, `components/protect-pane.tsx`, `components/ribbon/review-tab.tsx`).
- **Checked:** unit tests (`editor/track-format.test.ts`, `editor/protection.test.ts`, `document/protection.test.ts`,
  the f10 fixture now also expects its bold formatting changes and keeps them on save); typecheck, lint, the full
  suite; Chrome light and dark: tracked bold, insertion and deletion drawn in All Markup, No Markup shows the result,
  Show Markup > Formatting hides the format line, Comments-only protection with a password blocks typing, a wrong
  password is refused and the right one stops protection (hashing takes about half a second); every new menu, pane
  and dialog fits without scrolling, and the overflow crawl finds nothing new. A saved file with formatting changes
  and SHA-512 protection passes the Open XML SDK validator with 0 errors.
- **Still open:** not yet opened in Word (see `verify-list.md`). Balloons are left out (no revision balloons here);
  Filling in forms leaves nothing editable; Word 2007–2019 passwords can't be checked (Stop Protection offers to stop
  anyway); no exceptions, styles list or per-reviewer colours.

### Dialogs and popups fit without scrolling

- **What was wrong or missing:** the font size list, the styles gallery's More menu and Borders and Shading's style
  list scrolled though the window had room; the Table of Figures and Index dialogs cut off their last rows and the
  Mark Index Entry cross-reference box ran past the dialog (fixed with U10).
- **What changed:** those lists take the window's height before scrolling; `tools/dialog-overflow.mjs` opens every
  ribbon button and every "…" item of its menu in headless Chrome and reports any dialog or popup that scrolls
  sideways, clips its content, sits off screen, or scrolls vertically outside a list or gallery.
- **Checked:** the crawl, light and dark, at 1300 × 900: nothing scrolls sideways or sits off screen; only the long
  galleries Word also scrolls remain (fonts, SmartArt, equations, theme colours and fonts).
- **Still open:** the crawl does not reach dialogs opened from other dialogs, the File view or the single-line
  ribbon; it runs at one window size.

### Table of Figures, Index and Mark Index Entry (U10, part 2)

- **What was wrong or missing:** Insert Table of Figures and Insert Index dropped placeholder blocks that listed
  captions and marked words live (the index only counted them, with no pages), neither was saved to .docx, a Word
  table of figures opened as a table of contents that Update refilled with headings, and Mark Entry only underlined
  the selection.
- **What changed:** a **Table of Figures** is the table of contents node with Word's `TOC \h \z \c "Figure"`
  instruction (`\a` without label and number): it lists the captions of its label with their pages, links to them,
  shows "Update Table…", and is saved as Word writes it (Table of Figures paragraphs in the field, `_Toc` bookmarks
  on the captions, no content control). Insert Table of Contents no longer replaces it and Update Table of Contents
  leaves it alone; the ribbon's Update Table of Figures (disabled without one) and its own tab ask "Update Table of
  Figures". Its dialog has Word's print preview, Show / Right align page numbers, Tab leader, Use hyperlinks,
  Caption label and Include label and number (`components/toc-dialogs.tsx`). **Mark Index Entry** (Mark Entry,
  Alt+Shift+X, Tell Me; `components/index-dialogs.tsx`) puts an XE field after the selection: main entry, subentry,
  Cross-reference, Current page or Page range (a bookmark), bold / italic page numbers; Mark All marks every
  paragraph where the selected word occurs (whole word, matching case); the dialog stays open. XE fields are hidden
  text, shown as `{ XE "…" }` with formatting marks on. **Insert Index** lists the entries sorted, with merged pages,
  subentries indented or run-in, 1–4 columns, page numbers after a comma or right-aligned after a leader; it shows
  what it was last updated to and Update Index recomputes it. It is saved as Word's INDEX field over index 1 / index 2
  paragraphs, and a Word index opens as one (saved back as read while untouched). Pure parts in
  `document/index-field.ts` and `document/docx/index-field.ts`; the editor node in `editor/index-entry.ts`.
- **Checked:** `editor/figures-index.test.ts` (figure tables with and without labels, beside a table of contents,
  update by kind, .docx round trip with resolved PAGEREFs; XE parsing and writing, sorting, merged pages, indented /
  run-in / right-aligned lines, Mark and Mark All, Update Index, XE and INDEX round trip); in Chrome, light and dark:
  two captions, Insert Table of Figures, Alt+Shift+X with Mark All, a subentry, Insert Index right-aligned in two
  columns; a saved file with a table of figures, a table of contents, three XE fields and an index passes the Open
  XML validator with unique bookmarks and every PAGEREF resolving.
- **Still open:** the index is not put in its own section, so Word lays it out in two columns only after an update;
  a Word index that sits in its own section (the usual case) still opens as plain paragraphs; no AutoMark, Modify…
  or letter headings; Mark Index Entry is modal, so the main entry does not follow a new selection as in Word; Table
  of Figures has no Options… (style-based tables) or Modify…. Not yet opened in Word.

### Insert Caption and Cross-reference as Word fields (U10, part 1)

- **What was wrong or missing:** Insert Caption only typed "Figure n" as plain text (it never renumbered) and
  Cross-reference was a short menu of headings that inserted links. Nothing was saved as Word's SEQ / REF / PAGEREF
  fields, and the editor's own bookmarks were not written to .docx at all.
- **What changed:** a `wordField` inline node (`editor/word-field.ts`, pure parsing in
  `document/field-instructions.ts`) holds a field's instruction and result and keeps the results up to date as the
  document changes: SEQ numbers per label (`\r`, `\s`, `\c`, `\h`, `\*` ARABIC / ALPHABETIC / ROMAN…), REF to a
  bookmark's text or above/below (`\p`), PAGEREF to its page. Ctrl+click on one inserted as a hyperlink (`\h`) goes
  to its target; F9 / Update Field refreshes them and Ctrl+Shift+F9 unlinks them. Fields read from Word keep Word's
  result until F9, and are saved as they were read while untouched. The **Caption dialog** (References, Insert, a
  picture's right-click menu, Tell Me; `components/caption-dialogs.tsx`, logic in `editor/captions.ts`) shows
  "Figure 1" before the text, has Label, Position (above/below the selected picture or table), Exclude label, New
  Label…, Delete Label and Numbering…; the caption gets the built-in Caption style. The **Cross-reference dialog**
  lists headings, bookmarks or the captions of a label, inserts the text, page number, above/below, label and
  number, or caption text, as a hyperlink or not, with "Include above/below", and stays open for more (Cancel turns
  into Close). Targets get hidden `_Ref…` bookmarks; bookmarks may now overlap, and every bookmark is saved as
  `w:bookmarkStart` / `w:bookmarkEnd`. Also fixed: Insert > Bookmark threw "Applying a mismatched transaction";
  in dark mode disabled fields in every dialog looked enabled.
- **Checked:** `editor/word-field.test.ts` (parsing and number formats, numbering and renumbering, Exclude label,
  caption above a table, references to captions / headings / bookmarks following renumbering, .docx round trip);
  in Chrome, light and dark, two captions through the dialog (the earlier one inserted second, so the first
  renumbers) and a cross-reference to Figure 2; a saved file with SEQ, REF `\h`, REF `\p` and PAGEREF passes the Open
  XML validator with every reference resolving to a bookmark.
- **Still open:** references to footnotes/endnotes and numbered items, chapter numbers in captions, AutoCaption;
  Table of Figures, Index and Mark Index Entry come next (part 2). Not yet opened in Word.

### Styles pane, Apply Styles box, Style Inspector and Reveal Formatting

- **What was wrong or missing:** styles could only be applied from the gallery; there was no Styles pane, no Apply
  Styles box, no way to see which formatting came from the style and which was added, and Ctrl+Shift+S was Save As.
- **What changed:** `components/styles-pane.tsx` (state in `document/style-panes.ts`, logic in
  `editor/style-inspect.ts`). The **Styles pane** (Home's Styles launcher, Alt+Ctrl+Shift+S) lists the shown styles
  with Word's ¶ / a / ¶a marks, outlines the selection's style as the caret moves, applies on click, offers Clear All,
  and each style's ▾ menu (Update to Match Selection, Modify…, Remove from Style Gallery, Delete); Show Preview draws
  the names in their styles; Disable Linked Styles makes Heading 1/2, Title, Subtitle and Quote paragraph-only (with
  it off, as in Word, they format just the selected words when applied to part of a paragraph). Its buttons are New
  Style, Style Inspector and Manage Styles; the two options are remembered. The **Apply Styles box** (Ctrl+Shift+S,
  and the gallery's More menu, which now ends Create a Style / Clear Formatting / Apply Styles as Word's does) takes a
  style name with completion; Enter applies (Reapply when it is the current style), Modify… and Styles. The **Style
  Inspector** shows the paragraph style and "Plus:" its direct formatting, the character style and its direct
  formatting, with an eraser for each and Clear All; it floats and moves by its title. **Reveal Formatting** (Shift+F1)
  lists the selection's Font, Paragraph and Section; Font and Paragraph open their dialogs. Save As keeps F12 (also on
  the macOS menu); Ctrl+Shift+S is free in Customize Keyboard.
- **Checked:** `editor/style-inspect.test.ts` (style names incl. Heading 3, direct paragraph and character formatting,
  Clear Paragraph Formatting, Reveal sections, pane order, linked styles both ways, the keys); in Chrome, light and
  dark, with real key presses: Alt+Ctrl+Shift+S, Shift+F1, the Inspector on a centred paragraph, Ctrl+Shift+S then
  "Title" + Enter, and Heading 2 on two words from the pane.
- **Still open:** no Options… (which styles to show, sort order), no "Select All n instances", Style Inspector's
  character-style eraser also clears direct character formatting; Reveal Formatting has no Compare to another
  selection and no Distinguish style source.

### Insert > Table: Insert Table…, Convert Text to Table…, Draw Table and Word's 10 × 8 grid

- **What was wrong or missing:** the Table menu was only an 8 × 8 grid: no Insert Table dialog, no way to turn
  text into a table, and Draw Table only on the Table Design tab.
- **What changed:** the menu is Word's: a 10 × 8 grid named "3x2 Table" as you point, then Insert Table…, Draw
  Table and Convert Text to Table… (with a selection only). `editor/table-insert.ts` builds the tables with Word's
  AutoFit behaviours: Fixed column width Auto (equal columns over the text width), a fixed width (every column that
  wide, automatic resizing off, saved as `w:tblLayout fixed`), AutoFit to contents (columns measured after the
  table is drawn) and AutoFit to window (100% of the text width, `w:tblW pct 5000`). Convert Text to Table splits
  at paragraphs, tabs (typed or the editor's own tab nodes), commas or any character, guesses tabs when the text
  has them, counts columns and rows as Word does, keeps the text's formatting and is one undo step. Insert Table
  opens on 5 × 2 or the size kept with "Remember dimensions for new tables". The dialogs are
  `components/insert-table-dialog.tsx`; the dialog spin box gained an "Auto" value and a greyed value that stays
  shown. Tell Me lists Insert Table…, Convert Text to Table… and Draw Table.
- **Checked:** `editor/table-insert.test.ts` (sizes and limits, caret in the first cell, fixed and window widths in
  the saved XML, remembered size, tabs/commas/other/paragraphs, tab nodes, marks kept, undo); in Chrome, light and
  dark: the menu, both dialogs, a 3 × 4 AutoFit-to-window table, and a tab-separated selection turned into a 3 × 3
  table; the saved .docx passes the Open XML validator.
- **Still open:** Excel Spreadsheet and Quick Tables are left out of the menu (no embedded workbook or building
  block gallery); an AutoFit-to-contents table is fitted once, when made, and does not grow as you type.

### Word's missing shortcuts: F12, Ctrl+F2, F4 / Ctrl+Y, Shift+F5, Alt+Shift+arrows, notes, fields, bookmark, thesaurus

- **What was wrong or missing:** many of Word's keys did nothing: no Repeat, no Go Back, no moving paragraphs or
  promoting headings from the keyboard, no keys for notes, fields, bookmarks or the thesaurus, and F12 / Ctrl+F2
  were not bound.
- **What changed:** new commands in `editor/word-keys.ts`, bound in the shortcut registry (`editor/shortcuts.ts`,
  so File > Options > Customize Keyboard lists and rebinds them): Alt+Shift+Up/Down moves the paragraphs (or list
  items) with the selection past their neighbour, one undo step; Alt+Shift+Left/Right promotes and demotes a
  heading, a list item (list level) or body text (to the heading level above it); F4 repeats the last keyboard
  command or the last typed text, and Ctrl+Y redoes while there is something to redo and repeats otherwise;
  Shift+F5 cycles the caret through the last four places edited; Alt+Ctrl+F / Alt+Ctrl+D insert a footnote /
  endnote; F9 updates the fields in the selection (dates, formulas, IF, tables of contents), Ctrl+Shift+F9 turns
  them into plain text, Shift+F9 shows field codes; Ctrl+Shift+F5 opens the Bookmark dialog (now drawn once by the
  workspace, `document/bookmark-dialog.ts`, so it opens from any tab); Shift+F7 opens the Thesaurus. F12 is Save As
  and Ctrl+F2 opens File > Print (`document/app-menu.ts`); both are reserved in Customize Keyboard, and arrow keys
  show there as Up/Down/Left/Right.
- **Checked:** `editor/word-keys.test.ts` (moves and their undo, list items, promote/demote of headings, body text
  and list levels, Repeat and Ctrl+Y, Go Back, every key bound); in Chrome with real key presses: Alt+Shift+Up,
  Alt+Shift+Right, Ctrl+B then F4, Shift+F5, Ctrl+Alt+F, Ctrl+Shift+F5, Ctrl+F2, light and dark.
- **Still open:** Shift+F9 shows the codes of every field rather than the selected one; Ctrl+Alt+V (Paste
  Special, U12) and Ctrl+Shift+S as Apply Styles (U9; it stays Save As until then) come with their dialogs; Repeat
  covers keyboard commands and typing, not ribbon buttons yet.

### Word templates, macro-enabled documents and Word 97–2003 files

- **What was wrong or missing:** only .docx opened; a .docm, .dotx or .dotm was refused, a .doc showed "can't
  open", and Save As had no template or macro-enabled types. A .docm's VBA project was not kept at all.
- **What changed:** .docx, .docm, .dotx and .dotm all open with the Word reader and save as themselves: the main
  part's content type follows the file's extension (`mainContentTypeFor` in `docx/opc.ts`). The VBA project and its
  data are kept as written while the file stays .docm/.dotm and left out of a .docx/.dotx (`dropMacros` in
  `wml-write.ts`); before that, Save As asks as Word does ("cannot be saved in a macro-free document", No goes back
  to Save As with .docm offered; `macro-prompt-dialog.tsx`). Save As (dialog filters and the File > Save As list)
  offers Word Macro-Enabled Document, Word Template and Word Macro-Enabled Template, starts on the open file's own
  type, and keeps an extension the person typed instead of forcing the filter's. A .doc or .dot opens on the
  desktop through LibreOffice when it is installed (`convert_legacy_document` in `src-tauri/src/lib.rs`, run with a
  private profile in a temporary folder); like Word's Convert, it opens as an unsaved .docx, so Save asks where.
  Without LibreOffice, or in the browser, the older-Word-file message now says so.
- **Checked:** `docx/word-types.test.ts` (macros kept in .docm, dropped from .docx, .dotx gets the template type and
  reopens); Rust tests for the extensions and the profile URL; Open XML SDK validator: 0 errors on a saved .docm,
  .docx-from-.docm and .dotx; a mock .doc made by LibreOffice converted with the app's arguments (name with a
  space) and opened by the reader; Save As list and the macro prompt in Chrome, light and dark.
- **Still open:** opening a template from the system (double-click) should start a new document from it, as Word
  does; a .doc cannot be saved back as .doc. Not checked in Word itself yet (verify list).

### Navigation pane: search with Results, page thumbnails, collapsible headings you can drag

- **What was wrong or missing:** the pane was a flat list of headings; Ctrl+F opened the Find dialog; there was no
  way to see every match at once, see the pages, fold the outline or move a section.
- **What changed:** `components/navigation-pane.tsx` is rebuilt as Word's pane: a "Search document" box (Enter /
  Shift+Enter and the arrows step through the matches, "Result N of M"), Headings, Pages and Results tabs. Every
  match is highlighted in the document by `editor/search-highlight.ts` (a decoration that follows edits and goes
  when the pane closes). Results lists each match in its sentence with the match in bold. Headings is a tree with
  collapse arrows; the heading the caret is in is marked, and headings whose sections hold a match are yellow, as
  in Word. Dragging a heading moves its whole section (subheadings included) before another heading or to the end,
  as one undo step (`editor/heading-sections.ts`). Pages shows thumbnails drawn from the print copy of each page,
  only while in view, refreshed after a pause in typing. Ctrl+F and Home > Find now open the pane and put the
  selected text in the search box (`document/nav-search.ts`); Advanced Find… and Ctrl+H keep the dialog, and
  Read Mode keeps its own Find.
- **Checked:** `heading-sections.test.ts` (sections, move, refusing a move into itself, highlight following
  edits); in Chrome in light and dark: Ctrl+F on a selected word, stepping results, collapsing, dragging a
  section, page thumbnails.
- **Still open:** Word's pane also filters Pages to pages with matches and offers search for graphics, tables and
  equations from its menu; not done.

### Find and Replace: Word's More >> options, special characters and matches across formatting

- **What was wrong or missing:** Find searched each run of text on its own, so a word half in bold was not found;
  only Match case existed; Find Next went through the matches from the first, not from the caret.
- **What changed:** `editor/find.ts` searches each paragraph's whole text (paragraph marks, tabs and line breaks as
  characters, mapped back to document positions) with Word's options: Match case, Find whole words only, Use
  wildcards (? * [] [!] {n,m} @ < > ( ) and \ escapes, \1–\9 in Replace with), Sounds like (Soundex), Find all
  word forms (plurals, -ed, -ing, common irregular verbs), Match prefix and suffix, Ignore punctuation and white
  space. Special characters in Find what (^p ^t ^l ^? ^# ^$ ^w ^s ^~ ^- ^= ^+ ^g ^^) and Replace with (^p splits the
  paragraph, ^t ^l ^& ^^ and the dashes and spaces); a replacement keeps the formatting where the match starts.
  The dialog (`find-dialog.tsx`) has More >> / << Less with Search All/Down/Up, the options (disabled as Word
  disables them together) and the Special menu; Find Next starts at the caret (All goes round, Down/Up stop with
  "finished searching"), and the count shows "2 of 5". Tests: `find.test.ts`.
- **How it was checked:** headless Chrome: wildcards "(<[A-Z]_>), (<[A-Z]_>)" replaced with "\2 \1" turned
  "Doe, Jane and Smith, John" into "Jane Doe and John Smith" ("Replaced 2 occurrences").
- **Open:** Format… (find by font, paragraph, style), Reading Highlight, Find In, ^c and ^m.

### Insert Hyperlink dialog and link commands on the context menu

- **What was missing:** Ctrl+K, Insert > Link and the context menu asked only for an address; there was no text to
  display, ScreenTip, place in the document or e-mail address, and no way to edit, open, copy or remove a link. The
  Insert menu built the link's HTML from the typed address without escaping it.
- **What changed:** `link-dialog.tsx` (Insert Hyperlink / Edit Hyperlink) and `editor/links.ts`: Text to display
  (or "<<Selection in Document>>" over paragraphs), ScreenTip…, Link to Existing File or Web Page (a bare
  "www.…" gets http://, an e-mail address mailto:, a file name stays as typed), Place in This Document (Top of the
  Document, the headings by level, the shown bookmarks; a heading gets a hidden `_Ref` bookmark, or keeps its own),
  E-mail Address with Subject, and Remove Link when editing. The context menu has Edit Link…, Open Link, Copy Link,
  Remove Link on a link and Link… elsewhere. The ScreenTip is saved as `w:hyperlink w:tooltip` and read back.
  Tests: `links.test.ts`.
- **How it was checked:** headless Chrome, light and dark: Ctrl+K over a word, Place in This Document, a heading,
  OK gave a link to a new `_Ref` bookmark on that heading.
- **Open:** Browse for a file, Recent Files, Create New Document, Target Frame.
- Also: the corpus write test (`preservation.test.ts`) gets a 60 s timeout; it passed 5 s with every file running.

### AutoCorrect and AutoFormat As You Type, as Word's; Markdown typing rules gone

- **What was missing:** nothing was corrected as you type, while TipTap's Markdown rules turned "# " into a heading,
  "> " into a quote and `**text**` into bold, which Word never does.
- **What changed:** `editor/autocorrect.ts` (plugin and settings), `editor/autocorrect-rules.ts` (the rules): smart
  quotes; the Replace list (symbols such as (c) © and --> →, replaced as their last character is typed, and common
  slips such as teh, dont, i, in the case they were typed); TWo INitial CApitals; capitals at a sentence's and a table
  cell's start (not after Word's abbreviation exceptions or in addresses); names of days; ordinals in superscript;
  "--" to an em dash and " - " to an en dash; bulleted lists from "* ", "- ", "> " and numbered ones from "1. ", "1)",
  "a.", "i." (starting at the typed value). Each correction is its own undo step, so Ctrl+Z brings back what was
  typed. AutoCorrect Options… (File > Options > Proofing, `autocorrect-dialog.tsx`) has the AutoCorrect tab
  (options, Replace/With, Add/Replace/Delete over the list) and AutoFormat As You Type; the autolink option drives the
  link extension's autolink. The body editor allows only the "---" line rule and the link paste rule.
  Test: `autocorrect.test.ts` (rules, and typing through a real editor including Undo).
- **How it was checked:** headless Chrome with real key events: "teh meeting is on monday. its the 21st -- not
  "the 22nd" (c) 2026" then Enter and "* first point" gave "The meeting is on Monday. Its the 21st – not “the 22nd” ©
  2026" and a bulleted "First point"; the dialog in light and dark.
- **Open:** the lightning AutoCorrect Options button under a correction; Math AutoCorrect; AutoFormat (the
  on-demand pass). The header and footer editors drop the Markdown rules too.

### Inspect Document inspects instead of wiping formatting: Word's Document Inspector

- **What was wrong:** File > Info > Inspect Document ran `unsetAllMarks()` on the selection, or on the whole
  document when nothing was selected: one click removed every bold, font, colour, link and comment mark. Its card
  always claimed "Document properties and author's name, Custom XML data".
- **What changed:** the card opens a Document Inspector (`inspect-dialog.tsx`, `document/inspect.ts`), as Word's:
  tick what to look for, Inspect, then per kind what was found with Remove All, and Reinspect. Kinds: comments and
  tracked changes (Remove All accepts the changes and deletes the comments, as Word does), document properties
  (title, subject, tags, comments, author, company, category), headers, footers (every section's) and the watermark,
  and hidden text (deleted). The card lists what the inspector would find now.
  Test: `inspect.test.ts`.
- **How it was checked:** headless Chrome, light and dark: a document with hidden text shows it on the card and in
  the results, the rest "No items were found".
- **Open:** Word also inspects custom XML, invisible objects, collapsed headings, embedded documents and macros;
  the app keeps none of those it could remove yet.

### A new splash screen: Word's card, drawn art, a progress bar, the system's light or dark

- **What was wrong:** the splash was a 1024×682 marketing picture ("Write better. With AI.", feature list) with an
  endless sliding bar; it stayed light in dark mode and its card waited for the picture to load.
- **What changed:** a Word-style card (`splash-screen.tsx`, `splash-art.tsx`): the app mark redrawn as SVG from the
  app icon, the name, a picture of two pages with the orbit and spark on the right, and the status over a thin bar.
  Colours are tokens on `.splash-screen`, switched by `prefers-color-scheme` (the splash shows before the app's own
  choice is read). The bar is determinate: `setSplashLoadingStatus(text, progress)` sets the stage (start, modules
  0.25, workspace loaded 0.7, ready 1); it is drawn from script a frame at a time, creeps while a stage takes long,
  never goes back, and runs to the end before the splash goes at once (no fade). `splash.png` is removed.
  Test: `splash-screen.test.tsx`.
- **How it was checked:** headless Chrome at 1100×820 in light and dark, workspace held back so the splash stays.
- **Open:** not yet looked at in the desktop app (WebKitGTK); see `verify-list.md`.

### Word comparison fixes: lists in cells, notes, border sides, line numbers, styles, fields, Word's defaults

- **What was wrong:** comparing every fixture with Word's own render found 13 differences on opening (listed in
  `next-todo.md` the same day): list markers in table cells drawn in the previous cell and a cell's last column
  losing its borders; endnotes and footnotes not drawn; a list item's own indent ignored; a paragraph's bottom border
  drawn in the top border's style; line numbers small and grey; a style's own font lost under the theme font; preset
  shapes drawn by hand; TOC leaders a thin line and DATE fields showing the cached value; content control
  placeholders black; display equations too large; Word's fallback defaults (no styles part, no `w:pPrDefault`)
  unknown; header text faded; files Word refuses kept their invalid values on save.
- **What changed:**
  - Lists: a cell's list measures tab stops and markers from the cell's text edge and clips a marker hung outside
    the cell; an item's own `w:ind` moves it (`data-word-shift`) and its own first-line indent sets its hang
    (`data-word-own-hang`) (`project.ts`, `indent.ts`). Rowspan cells reaching the last row keep their bottom border.
  - Notes: each referenced footnote and endnote is projected with its label (`noteTexts`, `inlines.ts`); the
    paginator keeps room for a page's footnotes and draws them with Word's separator at the page's foot, and the
    endnotes after the last paragraph (`page-notes.ts`, `pages.ts`). Superscript character styles are drawn raised.
  - Paragraph borders keep each side's own line (`data-border-sides`, `paragraph-sides.ts`); a double is drawn at
    Word's width (each line the border's width).
  - Line numbers use the LineNumber style; a style's own `w:ascii` replaces an inherited theme font (`mergeFonts`).
  - Preset shapes use the ECMA geometry for every preset but rect and ellipse.
  - TOC leaders are dots (also hyphens, underscores); DATE and TIME fields show the moment the file opens, formatted
    by their `\@` picture (`field-date.ts`).
  - Content controls show their content with its run styles (PlaceholderText grey).
  - Display equations at the paragraph's size with no extra margin; the paragraph is one line tall.
  - Word's fallback defaults, taken from Word's own re-save: no styles part → Aptos 12 pt, 8 pt after, line 278/240 (1.16);
    styles without `w:pPrDefault` → the same paragraph spacing (`wml-read.ts`, `defaultsOf`).
  - Contextual spacing also drops the space at a cell's first and last paragraph and before a table.
  - Save leaves out values Word refuses (`w:sz="abc"`, `w:jc="sideways"`), so Word opens the file (`x12`, `r08`).
  - Tests: `word-comparison.test.ts` (12), `preset-geometry.test.ts` updated.
- **How it was checked:** all fixtures re-rendered by Word in the VM and re-captured in Inkspire; mean page
  difference 0.133 → 0.080 (e.g. `w03`/`w04` 0.42/0.46 → 0, `f16` 0.40 → 0.05, `f05` 0.23 → 0.03, `f23` 0.53 → 0.23,
  `f17` 0.45 → 0.19). Word opens all 72 saves (was 70), each identical to the original in Word. Unit tests, typecheck,
  lint and the fidelity audit are clean.
- **Open:** `w13` 0.01 → 0.26: with Word's paragraph defaults now applied, multiple line spacing shows that Word puts
  the extra space below the text and CSS splits it. That and the rest are in `next-todo.md`.

### Saving keeps the settings part's own links (attached template); corpus checked against Word itself

- **What was wrong:** a document with an attached template (`w:attachedTemplate r:id` in settings.xml) saved
  without `word/_rels/settings.xml.rels`, so settings.xml pointed at a relationship that did not exist and Word
  refused the saved file as corrupt.
- **What changed:** the reader keeps the settings part's external relationships (`Settings.relationships`,
  `wml-read.ts` `attachSettingsLinks`) and the writer writes them back with settings.xml (`wml-write.ts`).
  Test: `settings-links.test.ts`.
- **How it was checked:** every fixture in `tests/docx-fixtures` was opened in Word (Microsoft 365, in a local VM,
  through COM) and exported to PDF, then opened in Inkspire and saved through the regenerating path and exported by
  Word again. All 70 saves Word opens render identically to the originals in Word; the attached-template fixture now
  validates with 0 errors. Inkspire's own screen was compared with Word's PDF page by page; the differences found
  are listed in `next-todo.md` ("Word comparison, 2026-11-14").
- **Open:** see that list.

## 2026-11-13

### Runs that turn off their style's formatting open as Word draws them; a fidelity audit for any .docx

- **What was wrong:** a conference registration form opened with nearly all its text bold and italic, no
  highlights, black text on its dark header cells, no borders on its first table, and left paragraphs centred.
  Its paragraphs use heading styles (bold italic, centred) and every run turns them off (`<w:b w:val="0"/>`,
  `<w:i w:val="0"/>`, `<w:jc w:val="left"/>`). The projection only ever emitted formatting that is _on_, so a
  style's bold showed through; `w:highlight` was read but never drawn (nor saved from the editor); automatic text
  stayed black on dark shading, where Word draws it white; a row's own borders (`w:tblPrEx/w:tblBorders`) were
  kept for saving but not drawn; and an explicit left alignment was dropped as the editor's default. A run's own
  colour and size also lost to its character style (`blue_title1`): the style's span sat inside the direct
  formatting's span, so the style rule beat the inherited direct values.
- **What changed:**
  - `word-styles.ts` `runOffTokens`: Word's resolved run (`resolveRunProperties`, with the toggle rule) against
    what the stylesheet shows (paragraph style, then character style); each toggle the styles show and Word does
    not (b, i, caps, smallCaps, u and strike from a character style, a style colour set back to auto) becomes a
    token in `data-run-off` on the run's span (`inlines.ts`; `DocxRun.off` in `docx-preserved.ts`, never saved);
    `index.css` draws the tokens, while bold or italic set in the editor still win.
  - `DocxRun` has priority 200, so its span (which carries the character style) wraps the formatting marks and a
    run's direct formatting wins over its character style, as in Word.
  - Highlight: `w:highlight` opens as the editor's highlight mark (`wrapText`); a highlight set in the editor saves
    as `w:highlight` in one of Word's sixteen colours, any other colour as the run's `w:shd`
    (`propsFromMarks`, `runPropertiesFromEdit`).
  - Automatic colour: the stylesheet writes it as `var(--word-auto-color, #000000)`; a dark fill (luminance below 128) on a cell (`cellCss`, the cell's `backgroundColor`) or a paragraph (`shading`) sets the variable to white
    (`autoColorRule`).
  - Row exceptions: `TableRow.exceptionBorders` (`wml-read.ts`) is drawn as the row's `--wb-*` variables
    (`data-word-frame` on `<tr>`, `SizedTableRow.wordFrame`, display only); saving still writes `w:tblPrEx` from
    its source.
  - `blockHtmlAttributes` writes `text-align: left` when the paragraph sets left itself.
  - `model.ts`: `resolveRunProperties` treats a font name and its theme font as one setting (a run's
    `w:ascii="Arial"` now beats an inherited `w:asciiTheme`), and merges run shading and borders (`shd`, `bdr`).
  - New `tools/fidelity-audit.mjs` (`npm run audit:docx -- file.docx …`) with `src/document/docx/fidelity-audit.ts`:
    opens each file in the running app (headless Chrome against the dev server), resolves every run and
    paragraph through Word's style rules and compares with the computed style of the element drawn for it
    (bold, italic, size, colour with automatic colour on shading, highlight or shading, underline, strike, caps,
    font, alignment). It prints each mismatch with the style and text and exits 1 when there is any.
- **Tests:** `style-overrides.test.ts` (6): off tokens and the toggle rule, tokens/highlight/alignment through the
  editor, a run's own size inside its character style's span, save keeps `b=0`/`i=0`/`highlight` and writes an
  editor highlight, row borders and white automatic text, `autoColorRule`, a named font over a theme font.
  `word-display.test.ts`: the table style's dark header fill now also sets the automatic colour (updated on
  purpose). 199 files, 1363 tests pass; typecheck, lint and Prettier clean.
- **Checked:** in headless Chrome, before and after, against a LibreOffice render of the form: the audit went from
  well over a hundred mismatches (mostly bold and italic, then alignment, highlight and colour) to none, and the page looks like
  the reference in light and dark mode. The audit also reports no differences on every authored fixture and two other
  real documents (it found the theme-font merge bug in three of them). An edited save of the form passes the
  Open XML SDK validator (0 errors) and audits clean when reopened.
- **Open:** not opened in Word itself (verify list). Whether Word also turns automatic text white on a dark
  _highlight_ (not only shading), and Word's exact dark threshold, are not settled; the audit only judges
  automatic text against paragraph and cell shading. Table-style run formatting (conditional `tblStylePr` rPr)
  is not yet part of the audit's resolution.

## 2026-11-12

### v0.1.6: Google Docs forms keep their margins; no personal name in the installers

- **What was missing:** v0.1.5 opened Google Docs forms with 1-inch margins and tables past the page's edge, and
  its installers named a person as publisher and maintainer (both fixed in the entries below).
- **What changed:** version 0.1.6 in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`,
  `tauri.conf.json` and the Flatpak metainfo; the android branch merges main; tagged `v0.1.6`.
- **Tests:** 198 files, 1357 tests pass on main; typecheck clean.
- **Checked:** the release workflow's jobs and the assets on the release.
- **Open:** the form check in the desktop app (verify list).

### Google Docs forms keep their margins; tables pulled into the margin stay on the page

- **What was wrong:** a form exported from Google Docs opened with its tables running past the right edge of the
  page. Google Docs writes twips with fractions (`w:left="1137.6000000000001"`, `w:w="10605.0"`), which the reader
  refused: the page fell back to 1-inch margins, and the tables' widths, cell margins and indents were lost. Its
  tables also have a negative `w:tblInd` (pulled left into the margin, as Word draws them), which went through the
  unsigned reader and was dropped.
- **What changed:** `readMeasure` in `wml-read.ts` takes a plain number with a fraction, rounded to whole twips
  (still not exponents or other text); `readTableWidth` reads `w:tblInd` signed, while widths and cell spacing stay
  unsigned.
- **Tests:** `fractional-twips.test.ts` (4): page margins, table width, negative table indent, cell margin and
  paragraph indents with fractions; a negative width and `3.6e2` are still refused. 198 files, 1357 tests pass.
- **Checked:** in Chrome (headless) on the form, before and after: margins 0.79 in instead of 1 in; the five
  tables start 19 px left of the margin and end inside the paper (they ran 11 px past it). The header logo stays
  at the top edge, as the file's header distance of 0 asks and Word draws it.
- **Open:** not looked at in the desktop app; the next release carries it.

### No personal name or account in the code or packages

- **What was wrong:** the author's name stood as publisher, copyright holder and author in `LICENSE`,
  `package.json`, `Cargo.toml`, `tauri.conf.json` (so also the .deb Maintainer and the Windows publisher) and the
  Flatpak metainfo; a real account name was the example in `user-settings.ts` and its test; five test fixtures
  (`f20`–`f24`) carried it as their creator.
- **What changed:** "The Inkspire authors" (publisher "Inkspire") in those files; the example account is `alex99`;
  the fixtures' creator and last-modified-by are "Author Name", like the other fixtures. Only the GitHub links
  and the Flatpak developer id keep the GitHub handle.
- **Tests:** 197 files, 1353 tests pass on main; typecheck clean.
- **Open:** commit history before 2026-11-12 still carries the old author email.

### v0.1.5: Word sections, lists and SmartArt open as written, with the Android APK on the same code

- **What was missing:** v0.1.4 lacked the Word list, section, cover-page and SmartArt work on main and the
  `sections-lists-smartart` branch (Multiple Pages at each section's size, columns by section, several picked
  objects, Remove Background, Read Mode find, WordArt Styles, crop and Picture Layout).
- **What changed:** `sections-lists-smartart` fast-forwarded into main; version 0.1.5 in `package.json`,
  `package-lock.json`, `Cargo.toml`, `Cargo.lock`, `tauri.conf.json` and the Flatpak metainfo; the android branch
  merges main; tagged `v0.1.5`.
- **Tests:** 197 files, 1353 tests pass on main; typecheck clean.
- **Checked:** the release workflow's jobs and the assets on the release.
- **Open:** the new work is not yet looked at on the tablet.

### Multiple Pages draws each section's pages at their own size

- **What was wrong:** Multiple Pages drew every page on the document's paper, so a landscape section among portrait
  ones showed as portrait pages, its text laid out at the document's width.
- **What changed:** `drawsSectionPaper` is now true in Multiple Pages too, so the pages are laid out with their own
  paper and margins as one page wide. `gridFrames` (`page-frames.ts`) places them: each grid cell is as big as the
  biggest page and each page is centred in its cell, as Word does; pages of one size fill their cells exactly as
  before. The editor's grid (`pagePlaces` in `page-grid.ts`) finds each block's page in the flow by the pages' own
  heights and puts it on that page's text in the grid, at its width; floating objects use the same place
  (`gridPageCell`). The canvas draws each sheet at its size.
- **Tests:** `page-frames.test.ts` (`gridFrames`: mixed sizes centred in their cells, one size unchanged). Checked in
  Chrome: f15 (A4 portrait, then two landscape pages) in 4 pages: a portrait sheet and two landscape ones, every line
  inside its sheet; a document of one page size draws the same sheets and lines as before the change.
- **Open:** Side to Side, which flows the pages through the browser's columns, still draws every page at the
  document's size. Floating objects on pages of other sizes in Multiple Pages were not checked in the browser.

### A deleted section break takes its section with it

- **What was wrong:** deleting a section break left its section in the store, unused, where it still counted: its
  columns could make the paginator lay the document out block by block.
- **What changed:** `followSectionBreaks` (`section-break.ts`, run after each change to the body): a section whose
  break an edit removes is set aside, and put back where it was when an edit (undo) brings the break back. A new
  document replacing the body starts afresh.
- **Tests:** `section-break.test.ts` (delete and undo keep the section's own setup; a new document's sections are
  left alone).

### Sections of other columns open as blocks of columns (option 2, phase 2)

- **What was wrong:** where sections that start a page had different columns (two, then three), the paginator laid
  the blocks out one by one, each moved whole into its column: a paragraph never split between columns, and the
  last page was not balanced. Columns > This section did the same for a section given columns of its own.
- **What changed:** `pageSectionsAsBlocks` (`project.ts`) opens such sections (equal widths, same text width) as
  blocks of their columns between their breaks, on pages of one column, the break to the next page after the block;
  continuous sections between them stay blocks of their own. Saving takes a block that fills its section (a page
  break or the start before it, one or the end after it) as that section's own w:cols, for a section read from
  Word, one the editor's breaks make, and the body's last; the section's Page Setup no longer overwrites a block's
  columns, and a section whose block is removed saves as one column. `columnsForSection` (`columns.ts`): the
  Columns dialog's This section makes the section a block when its equal columns would differ from other sections'
  or other blocks exist.
- **Tests:** `section-blocks.test.ts` (opening as blocks, saving each as its section's w:cols with no extra section,
  a changed and a removed block, a one-column title above two columns, This section, a block made in the editor).
  Checked in Chrome: two then three columns, five paragraphs now split between columns (none before) and the last
  page balanced; This section from the dialog and undo. Saved files pass the Open XML SDK validator.

### A paragraph's space after may run past the page's foot

- **What was wrong:** the paginator counted a paragraph's space after when deciding whether its last line fit
  at the foot, so a paragraph whose text fit moved to the next page because its space after did not. Word lets
  the space after run past the foot.
- **What changed:** `place` in `pages.ts` takes how much of a block may spill (a paragraph's space after) through
  `overrunsFoot`; what spilled (`spillPastFoot`) is taken off the gap to the next page, so that page still starts
  at its top margin. Widow/orphan control, Keep lines together and unequal columns' keep-whole leave the space after
  out too. Keep with next still counts it (it lies between the paragraph and the next on the same page).
- **Tests:** `page-breaking.test.ts` (`overrunsFoot`, `spillPastFoot`). Checked in Chrome: one-line paragraphs with
  50 pt after them: paragraph 12 now ends page 1 (it moved to page 2 before) and page 2 starts at its top margin.

### Several picked objects show their handles; Shift+click picks objects

- **What was wrong:** Shift+click in the Selection Pane picked several objects for Align and Group, but only the
  selected one was framed on the page, and Shift+click on the objects themselves did nothing more than a click.
- **What changed:** `object-group.ts` marks every picked object (when two or more are picked) with `data-picked`,
  which the CSS frames with its sizing and rotate handles, as Word frames each. Shift+click on an object adds it
  to the pick (starting from the object already selected) or takes it out, before the object's own drag starts, and
  makes it the selection. The picks follow edits (mapped through each change) and end when the selection leaves
  them. Shift+click in the text of a text box being typed in is left to the text.
- **Tests:** `object-group.test.ts` (adding and removing picks, framing, mapping through an edit, letting go, a plain
  click). Checked in Chrome: two shapes framed with handles, Group available, a text click lets go.

### Yellow adjustment handles on shapes

- **What was missing:** shapes had no adjustment handles. Word's Division sign has three, a rounded rectangle one,
  a callout one for its tail; the app read Word's `a:avLst` values but nothing could change them.
- **What changed:** the preset build script (`docs/shapes/build-preset-geometry.mjs`) now takes each preset's
  handles from Word's `presetShapeDefinitions.xml` (119 of 186 presets have them). `preset-geometry.ts` places them
  (`presetHandles`) and works out the adjust values for a dragged handle (`dragAdjustHandle`: a search within the
  handle's limits, since a handle's place is a formula of the values), and writes `a:avLst` (`avListXml`). The new
  `shape-adjust.ts` draws the diamonds on a selected shape and runs the drag (live preview without a history step,
  Esc, one undo step on release; rotation, flips and zoom taken into account). A shape whose handles moved is drawn
  from Word's geometry (`geometry` and `adjust` attributes) and saved as its preset with those values.
- **What else changed:** a Word shape the app has no drawing of (or whose handles Word moved) opens by its preset
  name instead of baked-in points, so it keeps its handles; Convert to Freeform and Edit Points start from its
  outline.
- **Tests:** `preset-geometry.test.ts` (handle places, drag within limits, a two-way callout tail, `a:avLst`),
  `shape-adjust.test.ts`, `shape-write.test.ts` and `shape-import.test.ts` (a Division sign saved with a moved handle
  and opened again). Checked in Chrome: three handles on a Division sign, drag, undo/redo and Esc. The saved file
  passes the Open XML SDK validator.

### WordArt Styles for a shape's text; a shape with text opens as a shape again

- **What was missing:** Text Fill, Text Outline and Text Effects (and Quick Styles) on Shape Format were on only for
  text boxes; Word has them for any shape's text.
- **What was wrong (found on the way):** a paragraph holding only a shape with text took the shape's text for its
  own (`paragraphText` counts drawings), so the shape was treated as one in a line of text and opened as a raw
  drawing that cannot be edited, for a shape saved by the app and one from Word alike.
- **What changed:** the figure node has `textFill`, `textOutline`, `textEffect`, drawn by `styleShapeText` with
  `textStyle` (`src/editor/insert-blocks.ts`); the ribbon enables the row for drawn shapes. `wordArtRun` in
  `src/document/docx/shape-write.ts` writes them as the run's colour and `w14` run effects in schema order, with
  `xmlns:w14` on the run (a new document's root does not declare it); `readWordArtRun` in `shape-import.ts` reads
  them back and they join the shape's change mark. `paragraphText(paragraph, false)` leaves out drawing text, and
  `project.ts` uses it to decide whether a paragraph is a line of text.
- **Tests:** `shape-write.test.ts` (the run's colour, shadow and outline in order, and reopening as the same shape
  with them).
- **Checked:** the saved file passes the Open XML SDK validator; in headless Chrome it opens with "Sale" in dark red
  with a blue outline and a shadow, the WordArt Styles row is on for the selected shape, and Text Effects → Glow
  applies; no console errors.
- **Open:** bevel and the arch and wave transforms are not written to Word; a text box's text effects are still not
  written as Word's own.

### The Paragraph dialog shows the line spacing the page draws

- **What was wrong:** for a paragraph with no spacing of its own the dialog showed Multiple 1.15 and 8 pt after,
  while the page drew Normal's 1.65 and 9 pt; choosing the "unchanged" 1.15 made the lines visibly tighter.
- **What changed:** `styleSpacing` in `src/components/paragraph-dialog.tsx` reads the paragraph's style (heading
  level, named style or Normal, then what it is based on) and the dialog's empty Before, After and At take its
  values. The user's Set As Default values still come first.
- **Tests:** `paragraph-dialog.test.ts` (a plain paragraph takes Normal's spacing, a heading its own line).
- **Checked:** in headless Chrome on a new document: the page draws 1.65 and the dialog shows Before 0 pt, After
  9 pt, Multiple 1.65.

### Find in Read Mode

- **What was missing:** Read Mode had no Find; Ctrl+F opened the editing Find, which is hidden there.
- **What changed:** `findInPieces` and the `useReadFind` store in `src/document/read-pages.ts`; the read bar's Tools
  menu has Find, and in Read Mode's column layout Ctrl+F opens it (`app-menu.ts`). `ReadFindBox` in
  `src/components/read-mode.tsx` shows the box, "n of m", previous and next; `ReadView` highlights every match with
  the CSS Custom Highlight API (`::highlight(read-find)`, the current one `read-find-current`) and turns to the page
  of the current one. Esc in the box or leaving Read Mode closes Find.
- **Tests:** `read-pages.test.ts` (matches across text pieces and case, stepping round), `read-mode.test.tsx` (Tools
  → Find, the count, Esc).
- **Checked:** in headless Chrome on a 3-page read: "33." found once and the page turned to page 3; "screen" found
  152 times, Shift+Enter from the first went to the last on page 3; Esc closed the box and stayed in Read Mode; no
  console errors.

### Read Mode's last page no longer shows part of the page before

- **What was wrong:** when the last screen of columns was not full, the scroller could only go as far as the text
  reached, so End or the last page turn stopped short of the page step and the left of the screen showed the
  previous page's columns (2061 px instead of 2748 px on a 3-page document at 1400 px).
- **What changed:** `ReadView` (`src/components/read-mode.tsx`) puts a 1 px `.read-end` spacer at the end of the last
  whole page and counts pages from the text's own width, so the spacer never keeps a page the text no longer has.
- **Checked:** in headless Chrome, before and after on the same 38-paragraph document: the last page now lands on
  a whole page step and shows only its own columns; no console errors. Layout-only, so no unit test (jsdom lays
  out no columns).

### Selected text becomes an equation (Insert → Equation, Alt+=)

- **What was missing:** Convert went only from an equation to text. In Word, selected linear text such as
  `a^2+b^2=c^2` becomes a built-up equation with Insert → Equation or Alt+=.
- **What changed:** `texFromLinear` in `src/editor/equation-gallery.ts` reads Word's linear format (scripts,
  fractions taking the run up to an operator, roots, Unicode symbols; grouping brackets dropped; LaTeX passed
  through). `convertTextToEquation` in `src/editor/equation.ts` replaces the selected text in one paragraph with the
  equation (display when it is the whole paragraph) and selects it; Alt+= runs it. The Insert tab's Equation is a
  split button whose top converts the selection or opens Insert New Equation, as do Insert New Equation… and the
  single-line ribbon.
- **Tests:** `equation-gallery.test.ts` (linear to LaTeX, the way back from Convert's Unicode), new
  `equation.test.ts` (inline and display conversion, nothing without a selection or across paragraphs).
- **Checked:** in headless Chrome: typed `a^2+b^2=c^2`, selected it, Alt+= gave the built-up equation inline; a
  paragraph `x=(-b±√(b^2-4ac))/(2a)` selected and Insert → Equation gave the quadratic formula as a centred,
  selected display equation; no console errors.
- **Open:** the Professional/Linear switch within an equation; ∑, matrices and accents in linear text.

### Remove Background

- **What was missing:** Word's Picture Format → Adjust → Remove Background.
- **What changed:** `src/editor/remove-background.ts` guesses the background by growing from the picture's edges
  through colours near the ones most common along them (with a step tolerance, so a gradient backdrop goes too);
  `markArea` flips the run of similar colour under a Keep or Remove stroke; `withoutBackground` makes the removed
  pixels transparent. `src/components/remove-background-dialog.tsx` is a Background Removal dialog with the picture
  tinted magenta where it will be removed, Mark Areas to Keep, Mark Areas to Remove, Undo Mark, Keep Changes and
  Discard All Changes. Keep Changes writes a PNG and keeps the picture before in a new `backgroundOf` attribute, so
  doing it again starts from the original and Reset Picture restores it. Large button first in Adjust (and in the
  collapsed ribbon), with a new glyph.
- **Tests:** `remove-background.test.ts` (backdrop colours, the guess on a gradient backdrop, an enclosed hole kept
  and then removed by a mark, a backdrop-coloured part brought back, the transparent result, a large picture's
  working size).
- **Checked:** in headless Chrome on a red disc and blue square over a grey sweep: the guess tinted the sweep only,
  a Remove stroke on the square took it, Keep Changes gave a PNG transparent at the corner and the square with the
  disc unchanged, Reset Picture brought the sweep back; no console errors. A picture whose source changed saves as
  new media and the file passes the Open XML SDK validator.
- **Open:** Word's contextual Background Removal tab and its subject marquee; Word's own background removal
  (`a14:imgEffect`) is not read; the original is not kept in the .docx.

### Picture Layout turns a picture into a SmartArt picture layout

- **What was missing:** Word's Picture Format → Picture Styles → Picture Layout.
- **What changed:** `pictureToSmartArt(layout)` in `src/editor/smartart.ts` replaces the selected picture with a
  SmartArt of that picture layout, one shape holding the picture and its alt text (or "Text 1"). `PictureLayoutMenu`
  in `src/components/smartart-gallery.tsx` lists the picture layouts the app draws (Picture Caption List, Vertical
  Picture List); the ribbon (full and collapsed) has the button with a new glyph.
- **Tests:** `smartart.test.ts` (the picture becomes the SmartArt's picture and text; nothing happens without a
  selected picture or with a layout without pictures).
- **Checked:** in headless Chrome: the gallery opens under Picture Layout, a pick makes the SmartArt with the picture
  and caption between the paragraphs around it, Ctrl+Z gives the picture back; no console errors.
- **Open:** several pictures selected at once become one SmartArt in Word; the app takes one. Word's other picture
  layouts (Bending Picture, Snapshot, …) are not drawn.

### Crop mode shows the faint picture around a Crop to Shape outline

- **What was wrong:** in crop mode a picture cropped to a shape hid everything outside the shape, so the cut-away
  parts Word shows faint were missing; an oval or rounded frame was drawn square while cropping.
- **What changed:** `paintImage` in `src/editor/objects.ts` puts the shape's mask on the sharp picture in crop mode,
  sized and placed at the part that shows, instead of on the shell that also holds the faint copy; oval and
  rounded frames round the picture's crop `clip-path`. Out of crop mode nothing changes. A flipped picture keeps
  the mask on the frame (the flip would mirror it).
- **Checked:** in headless Chrome, a picture cropped to Ellipse and to Heart from both sides: in crop mode the shape
  is sharp and the rest of the picture faint around it; after Apply the picture shows only the shape; no console
  errors.

### Crop is a split button on the picture's bar, which follows crop mode

- **What was missing:** the picture's floating bar had Crop as a plain button, without Word's Crop menu (Crop to
  Shape, Aspect Ratio, Fill, Fit). Entering crop mode left the bar showing Crop until the next edit, so Apply,
  Cancel and Reset were missing at first.
- **What changed:** `BarButton` in `src/components/object-bar.tsx` draws a command with both an action and a menu
  as a split button (icon above runs it, the label with its arrow opens the menu; CSS `.is-split`); Crop uses
  `CropMenu`. The bar subscribes to `useCropMode`.
- **Checked:** in headless Chrome: the icon enters crop mode and the label turns to Apply with Cancel and Reset
  beside it; the label opens Crop, Crop to Shape, Aspect Ratio, Fill and Fit; no console errors.

### Crop mode: drag the picture under its crop frame

- **What was missing:** in Word's crop mode the picture can be dragged to choose which part shows; in the app a
  drag on a picture in crop mode tried to move the picture itself.
- **What changed:** `pannedBy` in `src/editor/picture-crop.ts` shifts each side's crop by the drag, keeping the
  visible size, and stops at the picture's edge (or, for Fit, at the frame's). `bindPictureCrop` listens first
  (capture) and, in crop mode, a drag on the body slides the picture live without history; Esc puts it back, and
  Apply makes the whole crop one undo step. The picture shows a move cursor in crop mode.
- **Tests:** `picture-crop.test.ts` (slide, stop at the edge, fitted picture).
- **Checked:** in headless Chrome on a 256 × 128 picture cropped from the left and top: the frame stayed at its
  place and size while the picture slid 30 × 20 px, a long drag stopped at the picture's edge, Apply then Undo
  returned the uncropped picture in one step; no console errors.
- **Open:** the cropped-away parts outside a Crop to Shape outline are still not shown faint.

### Word's picture formatting opens on the picture; effects are written in schema order

- **What was wrong:** brightness, contrast, recolour, transparency, a border or a shadow, glow, soft edges or
  reflection set on a picture in Word was written by the app but never read: the picture opened plain. The app's
  `a:effectLst` put soft edges before the reflection (pictures) and the shadow before the glow (shapes), which the
  schema does not allow.
- **What changed:** `src/document/docx/picture-look.ts` reads `a:lum`, `a:grayscl`, `a:biLevel`, `a:alphaModFix`,
  the `a:ln` of `pic:spPr` (theme colours resolved) and `a:effectLst` into the picture's own attributes; Word's
  shadow presets map to the nearest of the app's eight directions. `inlines.ts` puts them on the image on open, and
  on save treats values equal to Word's as unchanged, so an untouched picture keeps Word's drawing (its ids and
  extensions). Both effect writers (`inlines.ts`, `shape-effects.ts`) now write glow, shadow, reflection, soft
  edges.
- **Tests:** `picture-look.test.ts` (reader, open and unchanged save, changed save); `picture-format.test.ts` now
  expects schema order.
- **Checked:** in headless Chrome a Word-formatted picture shows its filter, opacity, dotted border, shadow and
  glow; saved files with every effect pass the Open XML SDK validator.
- **Open:** Word's saturation, colour temperature and artistic
  effects are still kept only as Word wrote them.

### A block of columns runs on across pages; a long continuous section opens as one

- **What was wrong:** a block of columns (Columns > Selected text, or a Word continuous section of other columns)
  was laid out whole: one taller than the rest of the page moved to the next page and ran on through the gap into the
  one after, its columns balanced over all of it. A long continuous section was therefore opened in the page's
  columns instead.
- **What changed:**
  - `editor/pages.ts`: `placeColumnBlock` lays a block that does not fit out line by line in its own columns: each
    column fills from where the block starts (the page's top after its first page), the page's end is a gap
    spanning its columns with a filler before it, and its last page's columns are balanced (`balancedHeight`) with
    the text after it below them. On the pages it runs on from, each column's start is a forced column break
    (`column-start`), so the browser breaks where the paginator did. `measureLines` reads a paragraph split across
    columns in text order, and `gapBetween` counts fillers.
  - `editor/page-grid.ts`: `fitColumnBlockGaps` fits each such filler once drawn so its gap starts at the page's
    bottom margin (the browser drops margins at a column's end that the paginator counts);
    `cutColumnGuides` cuts the block's blue column outlines at each page gap.
  - `index.css`: the block's gaps span its columns; `orphans`/`widows` 1 in it, as the paginator breaks after any
    line.
  - `docx/project.ts`: a continuous section of other columns opens as a block however long it is.
- **Tests:** `pages.test.ts`: `balancedHeight`. `section-pages.test.ts`: forty paragraphs of three columns above a
  continuous break open as one block. It fails without the fix.
- **Checked:** in headless Chrome: 70 short and 30 wrapping paragraphs made Two columns with Selected text start
  under the text above, fill page 1's columns and go on at page 2's top, the last page balanced and the text after
  below. No line is past a page's text area, also after typing in the block. Three columns the same. A Word file
  with 100 paragraphs in a continuous three-column section opens over four pages. Printed to PDF, three pages with
  the columns as on screen and no outlines. Typing in page-wide columns and Multiple Pages unchanged.
- **Open:** a block starting in a page's second column (page-wide columns above it) starts below them as before.
  Sections of other columns that start a page are still laid out block by block (phase 2 in `next-todo.md`).

## 2026-11-11

### A floating object on a section's page is drawn on that page and cut at its size

- **What was wrong:** on a page of another size than the document's own (a portrait section in a landscape
  document), a floating picture was drawn from the widest page's left edge, 164 px left of its sheet, and cut at
  the document's page size, so a picture wider than the portrait page ran past it.
- **What changed:**
  - `editor/page-grid.ts`: `placeObjectFrames`, run after each layout, placed every frame on the one-size page grid,
    undoing `applyFrame`. One page wide it now places them with `objectLeft`/`objectTop`, from each page's own place
    in the stack.
  - `editor/objects.ts`: `frameStyle` cuts the object at its own page's size (`pageClip` with that page's metrics).
  - `editor/pages.ts`: a section's blocks moved to their page's text (`section-cell`, `section-span`) leave floating
    objects out; they are placed on their page already.
- **Tests:** `section-pages.test.ts`: a picture 1000 px wide on a landscape section's page of a portrait document is
  not cut, and the pass after layout leaves it where `applyFrame` put it. Both fail without the fix.
- **Checked:** in headless Chrome, a copy of `f15_sections.docx` with a 1000 px picture at the page's left edge: on
  the portrait page it starts at the sheet's edge and is cut at 794 px; on the landscape page it is whole. Dragged on
  the portrait page, it moves there and stays cut at that page.
- **Open:** Multiple Pages and Side to Side still draw every page at the document's size. **Fixed** for Multiple Pages
  2026-11-12 (see that day's entry); Side to Side still does.

### The ruler's column drags change the caret's section; equal columns on a narrower page fit it

- **What was wrong:** dragging a column gap or edge on the horizontal ruler changed the document's (last section's)
  columns, whatever section the caret was in, and measured from the document's side margins. A two-column section
  on a portrait page above a two-column landscape section (same count and gap) was drawn with the landscape
  columns, 442 px wide and starting off the page.
- **What changed:**
  - `components/document-rulers.tsx`: outside a block of columns, the drag reads and writes the caret section's
    columns (`setSectionSetup`, or the document's for the last section) and measures from the caret page's margins.
    A section's unequal columns are marked from its own paper.
  - `document/sections.ts`: `columnsBlockwise` also compares the sections' text widths, so columns of the same
    count and gap on other paper are laid out block by block in their own section's width.
- **Tests:** `sections.test.ts`: the same two columns on a landscape section are laid out block by block.
- **Checked:** in headless Chrome on `f15_sections.docx` with forty lines: the portrait section set to Two columns
  is drawn 277 + 277 px on its page; dragging its ruler gap makes them 297 px and the landscape section keeps
  442 px. Set to Left, dragging the edge makes the columns 228/327 px from 169/386, the landscape section unchanged.
- **Open:** a column block's own unequal widths cannot be dragged (its columns are equal).

### A section made in the editor has its own Page Setup and headers

- **What was wrong:** a section break inserted in the editor made no section of its own: its pages were laid out,
  set up and given headers with the section after it, so Page Setup or Orientation in the new section changed that
  one. Saved, the new section was a bare copy.
- **What changed:**
  - `document/store.ts`: `insertSection` adds the new section before the one the break is put in, with that one's
    page setup. It shows the same headers and footers: a copy of each that section has of its own (all of them when
    the new one is first), the rest linked to the previous section as before.
  - `editor/section-break.ts`: Next Page, Even Page and Odd Page breaks call it (a continuous break starts no page).
  - `docx/project.ts`: saving finds such a section by its break's key, so its margins, paper, columns and headers are
    written into its w:sectPr like a section read from Word.
- **Tests:** `section-pages.test.ts`: a break in a document with a header gives the new section the header and the
  page setup; set landscape with a 30 mm left margin, it is saved and opens so, the body section unchanged.
- **Checked:** in headless Chrome: two lines, Layout > Breaks > Next Page between them, Orientation > Landscape on the
  first: the first page is drawn landscape (1123 × 794 px) and the second portrait.
- **Open:** deleting the break leaves the section in the store, unused (undo brings the break back with it).
  **Fixed** 2026-11-12 (see that day's entry).

### Section breaks and blocks of columns made in the editor are saved; continuous sections open

- **What was wrong:**
  - Data loss: a section break inserted in the editor (Layout > Breaks) was not saved to .docx, and a block of
    columns (Columns > Selected text) was dropped with all its text, and the section break after it.
  - Word's `w:type` says how a section starts, so the break after a paragraph's `w:sectPr` is the next section's.
    The reader used the paragraph's own: a Word continuous break opened as a new page.
  - A Word section of other columns after a continuous break (a title of one column above two) was drawn in the
    page's columns. The paginator counted 12 px for a continuous break drawn 0 px tall.
- **What changed:**
  - `docx/project.ts`, writing: a break made in the editor ends its section at the paragraph before it (or a new
    empty one) with a copy of the following section's w:sectPr, without its header and footer parts or page-number
    restart, and the break's kind goes on the next section's `w:type` (`placeEditorSections`). A block of columns is a
    continuous section with its own `w:cols`; the section before it keeps the columns around it. A break read from
    Word, also after its paragraph was split, is saved from that paragraph as before.
  - `docx/project.ts`, reading: `breakAfter` gives the break after each section's paragraph from the next section.
    Continuous breaks open as the editor's continuous breaks. Between two breaks that start a page, a Word section
    whose columns differ from the last one's there opens as a block of its columns (`sectionsHtml`), unless it has
    more blocks than that one (a block is laid out whole).
  - `editor/columns.ts`: a block of columns can be one column. `editor/pages.ts`: a continuous break takes no height.
- **Tests:** `section-pages.test.ts`: a title above a continuous break opens as a one-column block and saves as Word
  wrote it; Next Page and Continuous breaks made in the editor are saved and open again; Columns > Selected text is
  saved as its own section and opens as the block again. The saved files pass the Open XML validator.
- **Checked:** in headless Chrome: the title file shows TITLE across the page and the text below in two 277 px
  columns. f15 and the contract lay out as before.
- **Open:**
  - A new section in the editor has no Page Setup of its own until the file is saved and opened again. **Fixed**
    the same day.
  - A long section of other columns (more blocks than the page's own) is still drawn in the page's columns.
  - The column outlines are drawn over a block of other columns too.
  - Not opened in Word.

### Columns dialog: Apply to This section

- **What was wrong:** the Columns dialog could apply to the whole document, this point forward or the selected
  text, not to the caret's section. Word lists This section first when the document has sections. Nothing else
  could give one section unequal columns: the ribbon's gallery has only equal ones.
- **What changed:** `columns-dialog.tsx`: with sections, Apply to has This section and starts on it. The dialog
  then opens with the caret's section's columns (`useCaretSectionSetup`), at its own text width, and sets them
  there: a section before the last its own, the last the document's own.
- **Tests:** `columns-dialog.test.tsx` (This section by default and only that section changed; Whole document chosen
  in the old test).
- **Checked:** in headless Chrome on f15: with the caret in the first section, Left with This section draws page 1 in
  169 and 386 px columns and leaves the landscape pages in two equal 442 px ones.

### Sections with different columns each keep their own

- **What was wrong:** the body was one flow in the browser's columns, which are equal and as many all the way down.
  Two sections with different counts above one (3 and 2) were both drawn with the larger, and with the first's
  gap. A section's own unequal widths (Left, Right) were drawn equal. A one-column section in a document of unequal
  columns was drawn in the first column's width.
- **What changed:**
  - `document/sections.ts`: `columnsBlockwise` says when the sections' columns cannot be that one flow (unequal
    widths anywhere, or counts or gaps that differ). `drawnColumns` then gives each section its own columns, so the
    column outlines and the ruler show them too.
  - `editor/pages.ts`: in that case the body is laid out block by block, as unequal columns already were, with each
    section's own column boxes: its count, gap and widths, at its own paper's text width and left edge. The layout
    tells the apply step which way it was laid out (`Layout.unequal`).
- **Tests:** `sections.test.ts` (when the columns are laid out block by block, each section's own count). The old
  test that a section with fewer columns takes the most any section has is replaced, as that is no longer so.
- **Checked:** in headless Chrome on f15.
  - The first section set to Three with 30 lines typed: page 1 in three 169 px columns, filled from the first;
    pages 2-3 in two 442 px columns, the page after the break at 97 px. Outlines 3, 2, 2.
  - Left for the whole document: page 1 in 175 and 379 px columns, the landscape pages 279 and 605 px.
  - A one-section document with Left: 279 and 605 px, the text running on into the second column.
- **Open:**
  - Laid out block by block, a paragraph that does not fit the rest of a column goes whole to the next, as with
    unequal columns before.
  - The Columns dialog has no "This section" in Apply to, as Word has when the document has sections. **Fixed**
    the same day.
  - The ruler's drags still change the document's own columns.

### Multiple Pages keeps each block in its column

- **What was wrong:** Multiple Pages moves each block to its page's place in the grid, but always to the page's left
  edge and at the full text width. In a document in columns, the second column's text was drawn over the first.
- **What changed:** `editor/page-grid.ts`: in columns, each block keeps how far right of the text's edge it was laid
  out, and its column's width. Blocks drawn across the columns and documents without columns are placed as before.
- **Tests:** none new. The placement reads the browser's layout, which the unit tests' DOM does not have.
- **Checked:** in headless Chrome, f15 with 18 lines typed at the end, View > Multiple Pages > 2 pages: lines 1-16
  in the left column of the last page, 17 and 18 at the top of the right one. The contract (no columns) is drawn as
  before.
- **Open:** Multiple Pages still draws every page on the document's own paper. **Fixed** for Multiple Pages
  2026-11-12 (see that day's entry); Side to Side still does.

### Columns fill from the first, as Word's do

- **What was wrong:** the browser balances a multi-column flow. A page ended early (a page break), and the last
  page, had their text shared out between the columns, where Word fills the first column first. The paginator
  sized the gap after such a page as if Word's columns, so the next page's text started 10-43 px high (f15's
  page 3 at 86 px instead of 96; a one-section copy at 53).
- **What changed:** `editor/pages.ts`: when a page in equal columns ends, an empty filler is drawn before the gap
  (`PageBreak.filler`, `columnFiller`, `.column-filler` in `index.css`). It is as tall as the rest of the column
  the text ends in plus every column after it, so the page's columns add up to whole ones and the browser's
  balancing leaves the text where Word puts it. A page break's filler goes before its mark, which is drawn across
  the columns. The last page gets one after the text. The gap no longer holds that space itself (between table
  rows it still does). `page-grid.ts`: Multiple Pages collapses the fillers like the gaps.
- **Tests:** `pages.test.ts` (`columnFiller`).
- **Checked:** in headless Chrome on f15 and a one-section copy.
  - The page after a page break starts at 97 px (the landscape page before it too; a rounding pixel).
  - The text before the break and on the last page stays in the first column.
  - Typing 40 lines at the end fills the first column to the bottom margin, then the second, then a new page.
    Deleting them gives the same layout back.
  - The editor ends at the last page's bottom margin.
- **Open:**
  - Older: Multiple Pages draws every block of a page in columns in the first column. At HEAD the text also ran
    below the pages; now it stays on them, but overlaps. **Fixed** the same day (Multiple Pages keeps each block in
    its column).
  - Unequal columns are laid out block by block and were not changed.

### Pages of different sizes

- **What was wrong:** every page was drawn on the document's own paper. In f15 (a portrait section, then a
  landscape one) all three pages were drawn landscape, and the first section's text was laid out at the landscape
  width. The rulers, floating objects, Page Width zoom and the printed pages also assumed one page size.
- **What changed:**
  - `document/page-frames.ts` (new): `drawnPageSetup` (a section's paper and side margins, the columns drawn
    apart), `stackFrames` (each page under the last at its own size, centred in the widest), `pageMetricsList`,
    and `stackedPageCell` for code without the editor.
  - `editor/pages.ts`: each section's pages are measured with its own paper. In a one-column section before the
    last, the top-level blocks are moved to its text's left edge and laid out at its text width (`section-cell`,
    `index.css`). The paginator hands each page's section to `page-frames.ts`.
  - `page-canvas.tsx`: the sheets are drawn from the frames, at cumulative tops, each with its own width, height
    and margins. Page Width fits the widest page.
  - `document-rulers.tsx`: the vertical ruler draws each page at its own top and height. The horizontal ruler is
    the caret page's, and dragging its margins changes that section's side margins.
  - `editor/objects.ts`: a floating object's page is found from the frames.
  - `print-copy.ts` / `commands.ts`: each paper size other than the first prints on its own named `@page`.
  - Multiple Pages, Side to Side and Web Layout still draw every page with the document's paper.
- **Tests:** `page-frames.test.ts` (new: drawn setup, stack, object cells, named print pages).
- **Checked:** in headless Chrome on f15.
  - Page 1 is portrait (794 × 1123), centred above the landscape pages 2 and 3. Its text is 602 px wide at the
    96 px margins.
  - The vertical ruler's margin handles sit 96 px inside each sheet. Each page's header box is its sheet's width.
    Dark mode is unchanged. Page Width fits the landscape pages.
  - The printed PDF has page 1 A4 portrait and pages 2-3 A4 landscape.
  - The contract (12 pages, all A4 portrait) is drawn and printed as before.
- **Open:**
  - Multiple Pages and Side to Side keep one page size.
  - A section of several columns is drawn at the widest page's text width when it is not the widest.
  - The page clip of a floating object uses the document's page size.
  - Not opened in Word.

### Each section has its own columns

- **What was wrong:**
  - Only the document's own (last section's) columns were read, and they applied to the whole body. In f15
    (a one-column section, then a two-column one) the first section was drawn in two columns. Because the
    paginator counted one column there, the text on later pages started 30-40 px inside the top margin.
  - Word sections with more than three columns opened as one column.
- **What changed:**
  - `document/sections.ts`: `SectionChrome` gains `columns`, `columnGap`, `columnLine`, `columnWidths`.
    `sectionColumns` gives a section's count. `drawnColumns` gives the columns a section's pages are drawn with:
    the body is one flow in CSS columns, as many as the section with the most has. A one-column section is drawn
    across them, and the document's unequal columns apply everywhere, as before.
  - `editor/pages.ts`: `sectionColumnLayout`. Each section's pages count their own columns. The editor is drawn
    in the most columns any section has, with the first multi-column section's gap. A one-column section's
    top-level blocks get `section-span` (`column-span: all`, `index.css`), and the measures are dropped when
    those blocks change. A change to a section's setup (not its headers' text) lays the pages out again.
  - `page-canvas.tsx`: the blue column outlines and the Line between rule are drawn per page, for that page's
    section (`PageColumnGuides`). `document-rulers.tsx`: the ruler shows the caret's section's columns.
  - `docx/project.ts`: `sectionColumnsOf` reads a section's own `w:cols` (none: one column).
    `sectionSetupFromChrome` writes them when changed. `columnProps` is shared with the last section's writer.
    Any count up to 12 is read.
  - Layout > Columns changes the caret's section. The Columns dialog's Whole document sets every section.
  - `header.ts`: the native `sections` mark keeps the columns.
- **Tests:**
  - `sections.test.ts` (new: `drawnColumns`, equal columns kept in Page Setup).
  - `section-pages.test.ts` (f15's columns read, kept, and written for one section).
  - `columns-dialog.test.tsx` (Whole document sets every section).
- **Checked:** in headless Chrome on f15.
  - Page 1 is one column across the page: "portrait section" sits below "BEFORE", with no column outlines.
  - Page 2 is two columns and starts at the top margin (96 px; before, 63).
  - Columns > Three in the first section draws it in three columns, with outlines and ruler marks.
- **Open:**
  - **Fixed** the same day (Sections with different columns each keep their own): two sections with different counts above one (2 and 3) are both drawn with the larger, though each is saved
    with its own.
  - Columns that change at a continuous section break (mid-page) are not drawn: only sections that start a page
    count.
  - **Fixed** the same day: a section's unequal widths (Left, Right) are saved but drawn equal unless they are the
    document's own.
  - Older, also in one-section documents: a page ended early (page break) in columns is balanced by the browser,
    where Word fills the first column first, and the next page's text starts 10-43 px high. (f15's page 3: 86 px
    instead of 96. A one-section copy: 53.)
  - The ruler's column gap drag still changes the document's gap.
  - Not opened in Word.

### Layout's Margins, Orientation and Size change the caret's section

- **What was wrong:** the Layout tab's Margins, Orientation and Size menus showed and changed the document's own
  (last section's) setup wherever the caret was. Word changes the section the caret is in.
- **What changed:** `chrome-section.ts`: `useCaretSectionSetup` gives the caret's section's whole setup
  (`sectionPageSetup`) and changes it there: a section before the last its own, the last the document's.
  `ribbon/layout-tab.tsx`: the three menus, their checked items, the margin fields and the Orientation icon use
  it, in both ribbon layouts. Columns, Line Numbers and Hyphenation still act on the document.
- **Tests:** `chrome-section.test.tsx` (new): with the caret before a section break, Orientation and a margin change
  that section only; after it, the document's.
- **Checked:** in headless Chrome on f15. In the first section the menu checks Portrait, though the page is drawn
  landscape. Landscape there, then Portrait in the last section, leaves the first on Landscape in Page Setup.
- **Open:**
  - Pages are still drawn with the document's paper, so the change does not show on the page yet.
  - The horizontal ruler's margin drag still changes the document's side margins.
  - Not opened in Word.

### Each section keeps its own paper, orientation and side margins; Page Setup changes the right one

- **What was wrong:** a section's paper size, orientation and side margins were not read. Page Setup opened for a
  section before the last showed the document's own (last section's), and Apply to: This section wrote paper,
  orientation and side margins into the last section. Choosing Landscape for a cover made the last section
  landscape in the saved file.
- **What changed:**
  - `document/sections.ts`: `SectionChrome` gains `paper`, `orientation`, `paperWidth`, `paperHeight`,
    `marginLeft`, `marginRight` (optional: an older native file takes the document's). `sectionPageSetup` is a
    section's whole setup for the dialog; `sectionSetup` (drawing) still leaves them out.
  - `docx/project.ts`: `sectionPaper` reads them from the section's `w:sectPr` (what it leaves out is the body's).
    `sectionSetupFromChrome` writes `w:pgSz` and the side `w:pgMar` values only when they changed.
    `paperTwips` / `keepTwips` are shared with the last section's writer.
  - `design-dialogs.tsx`: Page Setup shows the caret's section's paper and side margins. This section, This point
    forward and Whole document set them on the sections they name. The document's own only changes when the last
    section is among them.
  - `header.ts`: the native `sections` mark keeps them.
- **Tests:** `section-pages.test.ts` (opens f15's portrait first section under a landscape last one; writes a
  section's new paper and margins into its own `w:sectPr` only; keeps an untouched one as written),
  `header.test.ts` (pack round trip).
- **Checked:**
  - In headless Chrome on f15: Page Setup in the first section shows Portrait, in the last Landscape. Setting the
    first to Landscape (This section) and then the last to Portrait leaves the first on Landscape.
  - A saved f15 with its first section on Letter landscape, 3 and 3.5 cm side margins passes docx-validate with
    0 errors. Only the first `w:sectPr` changed.
- **Open:**
  - Pages are still all drawn with the document's paper and side margins. A landscape section among portrait ones
    shows portrait until pages of different sizes are drawn.
  - Layout > Orientation, Size and Margins on the ribbon still change the document's own setup, not the caret's
    section.
  - Found while checking: the app applies the document's columns to every section. In f15 (one column, then a
    two-column last section) the first section is drawn in two columns, and the text on pages 2 and 3 starts
    30-40 px inside the top margin, where the header zone takes its clicks. This was already so before this change.
  - Not opened in Word.

### Page numbers, Previous/Next and Link to Previous work per section

- **What was wrong:**
  - Insert > Page Number > Top of Page / Bottom of Page (and Top/Bottom Right) always wrote into the document's
    own (last section's) header or footer. In the contract only the last page got the number. Remove Page Numbers
    did the same.
  - On the Header & Footer tab, Previous and Next only stepped between the first-page, even and odd headers of one
    section, and Link to Previous was always greyed.
  - A header or footer editor turning live or off-page (`setEditable`) emitted an update with its old text. When the
    store changed that part in the same render, the old text was written back over the new one.
- **What changed:**
  - `document/section-slots.ts` (new): which section and story (first, even, default) a page shows; where a part is
    kept through Link to Previous (`slotHome`); `isLinked`, `canLink`; Previous/Next through every section's parts
    in page order (`sectionChromeStep`); the page of a body position.
  - `document/store.ts`: `setSlotLinked` (linking drops the section's own part; unlinking gives it a copy of the one it
    showed, as Word does), `slotHtml` / `setSlotHtml`, `SLOT_FIELDS`.
  - `ribbon/insert-tab.tsx`: the page number places and Remove Page Numbers act on the section and kind of page of
    the open header (or of the caret's page), through Link to Previous, and open the header or footer on that page.
  - `ribbon/context-tabs.tsx`: Previous/Next across sections; Link to Previous toggles, greyed on the first section.
    Linking a part with content of its own asks first ("Do you want to delete this header and connect to the
    header in the previous section?"), via the new `askConfirm` in `text-prompt.tsx`.
  - `page-canvas.tsx` uses `slotHome` instead of its own copy of the lookup.
  - `chrome-editors.tsx`: an update that does not change the document is not written to the store.
  - `docx/project.ts`: a section linked since it was opened loses its `w:headerReference` / `w:footerReference` (also
    in the continuous sections before it that it took the part from); the last section linked again loses its own;
    an unlinked last section writes its copy even when unchanged.
  - Removed `chromeStep` / `chromeStory` (one section only), replaced by `sectionChromeStep`.
- **Tests:** `section-slots.test.ts` (new: lookups, steps, the store action), `section-pages.test.ts` (three save
  tests: unlink the last section, link it again, drop a section's own part).
- **Checked:**
  - In headless Chrome on the contract. Bottom Right with the caret on page 2 numbers the body pages (the body is
    linked to the cover, so both). Previous/Next go page 1 → 2 → 13 (one stop per section). Link to Previous is
    greyed on the cover. Linking the last section's footer shows the body's number; unlinking keeps the copy. In
    dark mode, linking the body's logo header asks first, No keeps it and Yes links it.
  - Saved .docx (last section linked; a section's own first-page footer dropped) checked with docx-validate:
    0 errors, and the references are as expected.
- **Open:**
  - Placing a number strips the page field from the part and adds a new paragraph. In the contract the cloud
    shape loses its number and the footer grows, so the body runs one page longer. This was already so with one
    section.
  - A React "error during concurrent rendering" (recovered) shows when the contract's header or footer opens. It
    also shows on the previous commit, so it is not from this change. Not looked into.
  - Not opened in Word.

### Lists that share an abstract numbering count as one, as in Word

- **What was wrong:** every `w:num` was counted on its own. Word counts all the `w:num`s of one `w:abstractNum` as
  one list, across interruptions, until a `w:num` with a `w:startOverride` restarts it where it is first used. So a
  list Word continues (Continue Numbering, or a copied list) started again at 1 in the app.
- **What changed:**
  - `docx/inlines.ts`: the projection keeps the next first-level number per abstract numbering (`listNext`) and
    the `w:num`s it has shown (`listSeen`).
  - `docx/project.ts` (`listKey`, `listStart`): a run of list items starts from its list's next number. A `w:num`
    whose level-1 override restarts it starts at its start the first time it is used.
- **Tests:** `word-display.test.ts`. f05's list, a second `w:num` of the same abstract (goes on at 3), a third
  that restarts (1, 2), then the first again (goes on at 3).
- **Checked:** in headless Chrome, that document shows 1, 2 / 3 / 1, 2 / 3, as Word numbers it.
- **Open:**
  - Only the first level carries across a break in the list. A deeper level starts again in each run.
  - Not opened in Word.

### Basic Cycle with many items: smaller shapes, arrows between them, text fitted

- **What was wrong:**
  - Basic Cycle drew 92 px circles on its 105 px ring whatever the count. From 8 items neighbours overlapped, and the
    arrows were sized from the count, so with 8 there were none and with 12 only their heads.
  - Long text ran out of the circles.
- **What changed:** `editor/smartart.ts`, `index.css`:
  - `cycleNodeSize`: a shape is 0.62 of the distance to its neighbour (at most 92 px), as Word keeps the graphic one
    size and shrinks its shapes.
  - Each arrow leaves a shape's half width plus 6 px at each end, and is drawn thinner with smaller shapes.
  - `fitCycleText` gives every shape's text one size, the largest at which all fit (13 px down to 7 px), as Word
    shrinks a SmartArt's text together. It runs again as the text is typed. A word still too long is then broken.
- **Tests:** `smartart.test.ts`: shapes never reach their neighbours from 6 to 12 items, and 4 items keep 92 px.
- **Checked:** in headless Chrome with 4, 8 (long labels), 12 and 4 (long words) items. Shapes are apart, an arrow
  runs between each pair, and the text is inside its shape.
- **Open:**
  - Eight long labels end at the 7 px minimum. The ring stays 300 px, smaller than Word's default graphic.
  - Word layouts the app has no drawing for (Circle Relationship and others) still open as a picture.

### Picture bullets drawn and kept; list overrides and restarts kept on save

- **What was wrong:**
  - A picture bullet (`w:lvlPicBulletId`) was drawn as its level's text.
  - Worse, saving lost data. `numbering.xml` is rewritten on every save from a model that held only the
    `w:abstractNum` levels and each `w:num`'s abstract. These were dropped from any Word file saved from the app:
    - `w:numPicBullet`, the pictures behind it, and `w:lvlPicBulletId`;
    - `w:lvlOverride` with `w:startOverride` (Word's Restart at 1 and Set Numbering Value);
    - `w:numIdMacAtCleanup`.
  - A list restarted with an override also counted on in the app, from the abstract's start.
- **What changed:**
  - `docx/model.ts`:
    - `NumberingDefinitions` keeps `pictureBullets` (each as written, with its picture's r:id), `macCleanup` and
      `links`: numbering.xml's relationships and the parts they point at.
    - `NumberingLevel.pictureBullet`. `NumberingInstance.overrides` (the start, a level of its own, the markup).
    - `numberingLevel` returns a list's overridden level, or the abstract's counting from `w:startOverride`.
  - `wml-read.ts`: reads them all; `attachNumberingLinks` keeps the pictures.
  - `wml-write.ts`:
    - Writes `w:numPicBullet` first, the overrides as written and `w:numIdMacAtCleanup` last.
    - Writes numbering.xml's relationships and pictures.
    - Declares the VML/DrawingML prefixes kept markup uses when the root is written fresh.
  - `project.ts` (`pictureBulletOf`): a level's `data-word-levels` entry carries its picture as a data URL and its
    width over height (VML style or `wp:extent`). EMF and WMF pictures, which a browser cannot draw, keep the text.
  - `editor/indent.ts`, `index.css`: the marker draws the picture one font size high, as wide as its shape.
    `fitWordMarkers` measures it so. `word-markers.ts`: exported HTML shows a round bullet for it.
- **Tests:** `picture-bullets.test.ts`. f04 is given a VML picture bullet with a PNG, a second list starting at 4
  and Word's clean-up mark. The picture reaches the editor's levels at its 2:1 shape. Saving keeps every element as
  written, in `CT_Numbering`'s order, with the picture's relationship and bytes. The override counts from 4.
- **Checked:**
  - In headless Chrome: the bullets are the picture, 2:1, one font size high.
  - The Open XML validator passes the built file and the copy saved from the app.
- **Open:**
  - Not checked with a picture bullet Word made itself, or in Word.
  - An EMF/WMF picture bullet is drawn as its level's text.
  - Lists that share an abstract numbering across `numId`s count separately in the app (Word counts them as one
    list unless an override restarts one).

### Page numbers restart per section; Page Setup, the rulers and First page work per section

- **What was wrong:**
  - Every page field showed the page's position plus one. Word's `w:pgNumType` (Start at, number format) was kept on
    save but never read. The contract's cover showed 1 and its first agreement page 2; Word shows 0 and 1.
  - Page Setup always showed and changed the last section. Apply to was ignored.
  - The vertical ruler drew the last section's top and bottom margins on every page.
  - The "First page" check box was offered only for the last section's first page. The Header & Footer tab's
    Different First Page and Header/Footer from edge fields changed the last section, whatever page was open.
  - A recovered draft lost the sections before the last: their margins, headers and footers.
  - There was no Format Page Numbers window.
- **What changed:**
  - `docx/model.ts`, `wml-read.ts`, `wml-write.ts`: `w:pgNumType` is read and written (`start`, `fmt`, `chapStyle`,
    `chapSep`). Untouched, it is kept as Word wrote it.
  - `page-setup.ts`: `pageNumberStart` (null = continue from the previous section) and `pageNumberFormat` for the
    last section. `sections.ts`: the same on `SectionChrome`, plus `SectionSetupPatch`, `sectionAtPosition`.
  - `docx/project.ts`: both are opened from each section. `sectionSetupFromChrome` writes a section's edited
    margins, header/footer distances, `w:titlePg` and `w:pgNumType` into its own `w:sectPr`. A value that reads back
    the same keeps Word's twips.
  - `document/page-numbers.ts` (new): Word's number formats (roman, letters, `- 1 -`). `sectionPageLabels` gives
    each laid-out page its number. The page canvas (header and footer fields, the app's own page number) and the
    table of contents (`editor/toc.ts`) use it.
  - `store.ts`: `setSectionSetup`. `editor/section-break.ts`: `caretSection`, the section the caret is in.
  - `design-dialogs.tsx`: Page Setup opens with the caret's section. With more than one section, Apply to offers
    This section (the default), This point forward and Whole document, as Word does.
  - `document-rulers.tsx`: the vertical ruler draws each page's section margins. Dragging one changes that section.
  - `page-canvas.tsx`, `chrome-section.ts` (new), `context-tabs.tsx`: the First page box is on each section's first
    page. The Header & Footer tab's Different First Page and from-edge fields change the open page's section.
  - `page-number-format-dialog.tsx` (new): Insert > Page Number > Format Page Numbers… (Number format; Continue from
    previous section / Start at). It changes the open header's section, or the caret's.
  - `header.ts`, `recovery.ts`, `commands.ts`: the `sections` and `pagenumbers` marks keep the sections and page
    numbering in a recovered draft and in the app's own HTML.
- **Tests:**
  - `page-numbers.test.ts`: formats, restarts, the contract's pattern.
  - `section-pages.test.ts`: `w:pgNumType` opens per section and is kept untouched. An edited section writes its
    `w:pgMar`, `w:titlePg` and `w:pgNumType`, and reopens with them.
  - `header.test.ts`: the sections and page numbering survive pack and unpack.
- **Checked:**
  - In headless Chrome, the contract shows 0 on the cover and 1, 2 on the agreement pages.
  - Page Setup on page 2 opens at 3.75 cm (This section). 5 cm moves only the agreement pages; the cover stays.
  - Format Page Numbers set to i, ii, iii numbers the agreement's footers so; the cover keeps 0. Checked in light and
    dark.
  - Printed to PDF: 12 pages with 0, 1, 2 and the logo header. The print copy already followed each section, so the
    earlier note that it used the last section's margins was out of date.
  - The Open XML validator passes the contract saved untouched and saved with edited section setup.
  - The cover's top strip and the missing logo, noted open on 2026-10-29, were already fixed by the per-section
    margins and headers.
- **Open:**
  - A section's paper size, orientation and left and right margins are not its own. Page Setup's This section
    applies them to the whole document.
  - Insert > Page Number > Top / Bottom of Page puts the field in the last section's header or footer only.
  - The Header & Footer tab's Previous and Next do not step between sections. Link to Previous is still greyed.
  - Not opened in Word.

## 2026-10-29

### List markers drawn with each level's own settings; the cloud in the contract's footer

- **What was wrong:**
  - Word list markers took their paragraph's font, size and colour, not the level's own `w:rPr`.
  - Centred and right-aligned numbers (`w:lvlJc`) were drawn left-aligned.
  - A marker wider than its hanging indent pushed the text over by its own width, not to Word's next tab stop.
  - `w:suff` (a space or nothing after the marker), `w:isLgl` (legal numbers) and `w:lvlRestart` were ignored.
  - Saving rewrote `numbering.xml` without `lvlRestart`, `pStyle`, `isLgl` and `suff`.
  - Exported HTML (and the PDF, ODT and RTF made from it) showed the browser's markers.
  - On the contract's agreement pages, the page number in the footer sat outside its cloud picture, and the cloud
    was cut off at the top. There were three causes:
    - `pageClip` clipped a picture inside a header or footer editor against the body's page area. The last
      section's top margin of 0 cut 17 px off the top.
    - The cloud is flipped horizontally (`a:xfrm flipH`), and pictures were not flipped.
    - The footer reserved 2.5 rem on the right for the app's page number even when it was hidden, which pushed the
      document's own number out of the cloud.
- **What changed:**
  - `docx/wml-read.ts`, `wml-write.ts`, `model.ts`: numbering levels read and write `lvlRestart`, `pStyle`, `isLgl`
    and `suff`, in `CT_Lvl` order.
  - `docx/project.ts`: `data-word-levels` adds each level's justification, suffix, legal flag, restart and run
    format (size, colour, bold, italic). `data-word-tab` carries the document's default tab stop.
  - `editor/word-markers.ts`:
    - `WordNumbering` follows `lvlRestart` and writes legal levels' numbers as decimals.
    - `withWordMarkers` writes each item's marker as its `list-style-type` in exported HTML (`document/commands.ts`).
  - `editor/indent.ts`:
    - The decoration sets the marker's font, size, colour, weight and style.
    - `fitWordMarkers` measures each marker after layout:
      - A right-aligned or centred marker is moved to end at, or be centred on, the number position
        (`--word-shift`).
      - The text goes to the hanging indent, or past a wide marker to the paragraph's next tab stop or the next
        default one (`--word-box`).
      - With a space suffix the text follows a space; with no suffix it follows the marker directly.
  - `editor/objects.ts`:
    - `pageClip` leaves pictures in headers and footers alone.
    - A picture's `flipH`/`flipV` are drawn, kept on the node (`picture-format.ts`) and written back in `a:xfrm`
      (`docx/inlines.ts`).
  - `index.css`: the footer keeps room on the right only while the app's page number is shown.
- **Checked:**
  - `word-markers.test.ts`: legal numbers, `lvlRestart` 0 and 1, exported markers, and the item's look and
    alignment attributes.
  - `list-indent.test.ts`: a level with right alignment, a space suffix, `isLgl`, `lvlRestart` and its own
    run format opens with all of them and keeps them in `numbering.xml` after an edit.
  - `section-pages.test.ts`: a picture in a header editor is not clipped. A flipped picture opens flipped, stays
    flipped on save and loses the flip when it is cleared.
  - The Open XML SDK validator reports 0 errors on both saved files.
  - Headless Chrome:
    - Right-aligned `I.`–`IV.` end at the number position.
    - `Article 1.` sends the text to the 72 pt tab.
    - `a)` with a space suffix is followed by its text.
    - A level with no hanging indent sends the text to the first tab.
    - A 16 pt red bold marker is drawn as set.
    - On the contract, the page number sits inside the cloud.
    - The full suite passes: 1249 tests.
- **Open:**
  - Not checked in Word side by side.
  - The marker of a `w:lvlPicBulletId` picture bullet is still drawn as text.

### Word lists draw Word's own bullets and numbers

- **What was wrong:** a list opened from Word used the browser's markers: disc, circle and square bullets, and
  decimal numbers counted across every level of the list. Word's `a)` lists showed `1.`, Word's `o` sub-bullets in
  Courier New showed a hollow circle, and the marker sat just left of the text instead of at the hanging indent.
- **What changed:**
  - `docx/project.ts` writes each level of the list's numbering on the list as `data-word-levels`: the `lvlText`,
    the number format, the start, the hanging indent and the font.
  - `editor/word-markers.ts` (new) numbers the items as Word does:
    - Each level counts on its own and starts again after an item of a level above it.
    - `%1`–`%9` in the text take the levels' numbers in their formats (letters, roman, zero-padded, ordinal).
    - Bullets in Symbol and Wingdings are drawn as their Unicode look; Word's other bullet fonts are kept.
  - The list marker decorations (`editor/indent.ts`) recompute the markers on every edit. An item added or moved
    to another level renumbers.
  - The marker is drawn before the item's first line, left-aligned in the hanging indent (`index.css`).
  - A marker picked from the ribbon still overrides Word's.
- **Checked:**
  - `src/editor/word-markers.test.ts`: formats, bullet glyphs, `%1.%2` numbering and restarts, a list's own
    start, and renumbering in the editor after Enter.
  - `list-indent.test.ts`: the levels are carried from a Word file.
  - Headless Chrome:
    - The contract: `a)`–`d)` lists in the hanging indent.
    - The Case summary: `•` bullets, `o` sub-bullets in Courier New, `1.`–`3.` numbers.
- **Open:**
  - The marker takes its paragraph's font and size, not the numbering level's own run formatting (size, colour,
    bold).
  - Centred and right-aligned numbers (`lvlJc`) are drawn left-aligned.
  - A marker wider than its hanging indent pushes the text over by its own width, not to Word's next tab stop.
  - Legal-style numbering (`isLgl`) is not applied.
  - Exported HTML keeps the browser's markers.

### Each Word section has its own margins and headers and footers, edited per section

- **What was wrong:** only a document's last section was read for page setup and headers and footers; every page
  used it. On the contract, the agreement pages (section 2, with a 37.5 mm top margin and the company logo in its
  header) showed no logo and started their text at the cover's top margin; the cover showed a strip of empty header.
- **What changed:**
  - `document/sections.ts` (new): `SectionChrome`, one per section before the last that starts a page. It holds
    the section's margins and header/footer distances, its first page setting, and the parts it has of its own.
    A missing part is Linked to Previous. `sectionAt` (a page's section) and `slotOwner` (whose part a linked one is)
    are there too.
  - `docx/project.ts`:
    - `chromeFromDocument` builds `chrome.sections`. A continuous section's own parts carry to the next section.
    - The last section's missing parts are read from the previous section (`slotStory`) and listed in
      `chrome.linked`.
    - The editor's section break carries the paragraph's key (`data-section`).
    - Saving writes an edited section part into that paragraph's `w:sectPr` (`sectionStoriesFromChrome`): it
      rewrites the part or adds a reference. An untouched section and a still-linked last section are left as
      they were.
    - New header/footer relationship ids are `rIdHf<n>`, so they can't clash with the document's own `rId`
      numbers (they did: "rId12 is used twice").
  - `editor/pages.ts`: the paginator lays each page out with its section's margins. The gap between pages uses
    one page's bottom margin and the next page's top margin. The first page's text starts at its own section's
    top margin. Each page's section is stored in `pageSections` and `sectionStarts`.
  - `page-canvas.tsx` / `chrome-editors.tsx`:
    - Each sheet draws its section's header/footer zone, distances and parts.
    - The first page of each section shows the First Page header when that section has it.
    - `SectionParts` makes one editor per part a section owns. Double-clicking a page edits its section's part, or
      the part it is linked to, and every page of that chain follows.
    - The last section's linked parts edit the previous section's.
  - `chrome-extent.ts`: header and footer reach is tracked per section. An empty header or footer no longer pushes
    the body down.
- **Checked:**
  - `section-pages.test.ts`: reads a section's own header and margins; the last section is linked; an untouched
    save is unchanged; an edit is written and reads back on reopen.
  - `chrome-extent.test.ts` covers per-section reach.
  - Headless Chrome on the contract: the cover has no header strip; pages 2–11 have the logo header and a 142 px
    top zone; typing in page 3's header shows on pages 2–11 only.
  - The Open XML validator passes the contract saved untouched and saved with edited section headers and footers
    (0 errors).
- **Open:**
  - Page Setup, the rulers and the print copy still use the last section's margins.
  - The "First page" check box is offered only for the last section.
  - A recovered draft keeps only the last section's headers and footers.
  - A page size or orientation that differs between sections is not drawn.
  - Not yet opened in Word.

### Options dialog in dark mode; SmartArt Cycle, Organization Chart and Relationship drawn as their own shapes

- **What was wrong:** (1) File → Options in dark mode kept a white card with white text: the backstage's dark
  colours were set only inside `.backstage`, and Options opens as a dialog outside it. (2) Every SmartArt graphic
  looked the same, a dashed box holding a row of boxes: Basic Cycle and Basic Relationship had no drawing of their
  own, Organization Chart was inserted with every item at the top level (a row, not a tree), and the dashed frame
  showed round every graphic all the time.
- **What changed:** the dark backstage colours are set on `html.dark` too (`index.css`). Basic Cycle puts the
  shapes evenly round a ring, first at the top, with a clockwise arrow from each to the next (`paintCycle` in
  `editor/smartart.ts`). Organization Chart starts with one shape over two (`levels` [0,1,1]). Basic Relationship
  draws circles side by side, each overlapping the next. The dashed frame shows only on hover or selection.
- **Checked:** headless Chrome screenshots of Options in dark mode and of each layout inserted;
  `src/editor/smartart.test.ts` (tree levels, ring shapes and arrows).
- **Open:** the Layouts gallery switching a flat outline to Organization Chart still draws a row (as Word does
  until items are demoted). A Cycle with many items keeps the 300 px ring, so long text crowds.

### Word section breaks start a new page; objects are cut off at the page; fills shown through

- **What was wrong:** opening the cover page contract: (1) the agreement started on the cover page, hidden behind
  its white wash, because a Word section break (`w:sectPr` in a paragraph) was kept for saving but never shown, so
  no new page began; every later page then ended about a page's top margin early and the first line of a paragraph
  moved on (articles 2.3, 4.1, 10, 13.1) was drawn in the gap between two pages. (2) The cover photo, larger than
  the page, was drawn past the sheet on both sides. (3) The 70% white wash over it (`a:schemeClr bg1` +
  `a:alpha`) was drawn solid, hiding the photo.
- **What changed:** `project.ts` (`sectionBreakHtml`) follows a paragraph that ends a next, even or odd page section
  with the editor's section break, which the paginator already ends a page at; saving still takes the break from
  the paragraph's `w:sectPr` (the editor's node writes nothing). Section breaks draw like page breaks: no height of
  their own, the dashed line and label with formatting marks only (`index.css`). `objects.ts` (`pageClip`) cuts a
  floating object off at its sheet's edges with a polygon in the frame's own coordinates (a wide picture
  overflows a frame the text's width), not when turned, in a header or while selected. `shape-import.ts`
  (`withAlpha`) keeps a fill's or outline's `a:alpha` as eight-digit hex, which the drawing shows and
  `shape-write.ts` (`solid`) writes back as `a:alpha`.
- **Tests:** `section-pages.test.ts` (f15's section break opens as the editor's break and saving writes two
  `w:sectPr`, as read; alpha read and written; the page clip, and none for an object that fits or is turned). 182
  files, 1230 tests pass.
- **Checked:** in headless Chrome, a probe listing every line of text outside a page sheet: the contract 0 (was 4
  paragraphs), 11 pages, the agreement from page 2; f15 3 pages as in Word; `123.docx` 0. The cover shows the photo
  washed out and filling the page, cut at its edges.
- **Open:** one page setup for all sections, so the cover keeps the last section's top (an 18 px strip above the
  photo); the header's logo is not drawn on the contract's pages.

### Word documents inside a content control open as their text (a whole contract in a cover page)

- **What was wrong:** a block-level content control was kept as one raw block and drawn as its plain text. A
  contract whose 204 paragraphs all sat inside Word's Cover Pages control opened as one run-on block of text in
  the body font, no paragraphs, pictures, headings or lists, running off the bottom of a two-page document.
- **What changed:** `wml-read.ts` opens a rich text or building block control (`opensAsBlocks`: no typed kind such
  as `w:text`, `w:dropDownList`, `w:date`, `w:showingPlcHdr`, and not a table of contents) as its own paragraphs
  and tables, read with a raw cursor over the control's content so its pictures keep their markup. Each block
  carries the control's markup before and after the content (`controls`, outermost first, `model.ts`).
  `wml-write.ts` (`writeBlocks`, used for the body, headers, footers, notes, comments and cells) wraps each
  control's first to last block back in it, so a paragraph added inside stays inside; `project.ts` gives a saved
  paragraph or table its source's controls. Typed and placeholder controls and TOC controls are unchanged.
- **Tests:** `content-controls.test.ts` (a cover control with a control inside it opens as paragraphs and writes
  back as read; text typed inside is saved inside both). `objects.test.ts` still round-trips f16's plain text and
  dropdown controls as raw. 181 files, 1226 tests pass.
- **Checked:** the user's contract in headless Chrome: cover logo, title and name, then the agreement's
  paragraphs, numbered articles and bullets, 9 pages. Read → write keeps every word (the only differences are
  `w:proofErr` and `w:lastRenderedPageBreak`, dropped as for any document). Saved after an edit: the cover control
  is still around all 204 paragraphs with the edit inside; Open XML validator 0 errors.
- **Open:** the cover's photo, its white wash and the page breaks after it: fixed in the entry above. Word shows 14
  pages against 11 here, largely because Avenir LT Std is not installed on this machine.

### Word lists: the text sits once at the item's indent, levels step by the document's spacing

- **What was wrong:** a Word list whose items set their own left indent (`w:ind w:left="1080"`, the level adding
  `hanging="360"`, as text pasted from Slack or Outlook is written) opened with the text 0.75" further right than in
  Word: the list was padded to the item's indent and the paragraph inside indented by the same amount again. Second
  level items stepped 1.75em and then indented by their own 1.5", so their text sat at 2.6" instead of 1.5". The
  narrower column wrapped every item sooner and pushed the following sections down a page. The font box also
  showed a Word file's font with its quotes (`'Times New Roman'`).
- **What changed:** `project.ts` shows a numbered paragraph without its left, hanging and first-line indent
  (`withoutListIndent` in `block-format.ts`); the list carries the first level's indent and, as
  `--list-indent-step`, the step to the deeper levels (from the items' own indents, else the numbering levels').
  A list item's level margin (`editor/indent.ts`) uses that step, the editor's 1.75em otherwise. Saving compares
  the edited paragraph with what was shown (`propertiesFromBlock`'s new `shown` argument), so the item's `w:ind`
  is written back as it came. `fontLabel` drops single quotes as well as double.
- **Tests:** `list-indent.test.ts` (opened HTML, editor round trip, saved `w:ind` and levels),
  `ribbon/options.test.ts`. 180 files, 1224 tests pass.
- **Checked:** `Case 00512196 summary.docx` in headless Chrome against the user's Word screenshot: first-level text
  at 0.75" and second-level at 1.5" from the margin, every line breaking at the same word as in Word; the font box
  reads Times New Roman. Saved after an edit, every item keeps `w:left="1080"` / `"2160"`; Open XML validator 0
  errors.
- **Open:** the marker sits just before the text (CSS outside marker), not at Word's left - hanging position; for
  bullets and short numbers the difference is a few points.

## 2026-10-28

### 3D Models: ten or more real models in Electronics, Anatomy, Furniture and Symbols

- **What was wrong:** each of the four categories held one placeholder shape (a flat box called Device, a capsule
  called Figure, a box called Chair, an octahedron called Star), all in the same blue, with hand-drawn SVG tiles.
- **What changed:** `editor/model-stock.ts` builds 42 models from three.js shapes in coloured parts with their own
  surfaces (glass, metal, fabric, lit screens):
  - Electronics: Laptop, Smartphone, Tablet, Monitor, Keyboard, Headphones, Camera, Speaker, Smartwatch, Game
    Controller.
  - Anatomy: Human Figure, Heart, Brain, Eye, Tooth, Bone, Lungs, DNA, Cell (cut away), Neuron.
  - Furniture: Chair, Armchair, Sofa, Table, Desk, Office Chair, Bed, Bookshelf, Floor Lamp, Bar Stool.
  - Symbols: Star, Heart, Check Mark, Cross, Arrow, Question Mark, Exclamation, Lightning, Map Pin, Gear, Light
    Bulb, Trophy.

  Every model is centred and sized alike. The viewer keeps each part's own surface while the format is Standard;
  Matte, Glossy, Metal and the colour tint still apply over it. The library's tiles are pictures of the models
  themselves, drawn once per session with the viewer's light and pose. The old ids (`electronics`, `anatomy`,
  `furniture`, `symbol`) still open, as the Tablet, Human Figure, Chair and Star; the primitives are unchanged.

- **Tests:** `model-stock.test.ts` (48): every listed model builds, has its own surfaces, is centred and the same
  size; primitives unchanged; old ids; unknown id is the cube; the same model every time. 179 files, 1227 tests
  pass on android.
- **Checked:** in Chrome (headless, SwiftShader): a sheet of all 42 models, each category in the library dialog,
  and a Trophy inserted on the page.
- **Open:** not looked at on the tablet or in the desktop app; models are shapes, not scanned meshes.

### v0.1.4: finger resizing on the Android tablet

- **What was wrong:** in v0.1.3, dragging a resize or crop handle with a finger turned into a page scroll part way
  and the picture went back to its old size (see the entry below).
- **What changed:** version 0.1.4 in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`,
  `tauri.conf.json` and the Flatpak metainfo; tagged `v0.1.4`. The fix was cherry-picked onto main; the android
  branch merges main for the version.
- **Tests:** 177 files, 1174 tests pass on main; 178 files, 1179 on android.
- **Checked:** the release workflow's jobs and the assets on the release.
- **Open:** the finger check on the tablet (verify list).

### Resizing pictures with a finger no longer turns into a scroll (Android tablet)

- **What was wrong:** on the tablet, dragging a resize handle worked for a moment and then the page scrolled and the
  picture went back to its old size. The handles had the default `touch-action`, so Chrome took the drag over as a
  pan once the finger had moved far enough and sent `pointercancel`, which the resize treated as Esc.
- **What changed:** `index.css` sets `touch-action: none` on `.image-resize`, `.image-crop-handle` and a selected
  `.object-frame` (an unselected picture still scrolls under a swipe). `object-resize.ts` and `picture-crop.ts`
  capture the pointer on the handle, and a `pointercancel` now keeps the size or crop reached so far; only Esc
  puts the original back.
- **Tests:** 178 files, 1179 tests pass; typecheck and lint clean.
- **Checked:** not on a touch device; see the verify list.
- **Open:** table column resizing comes from prosemirror-tables, which listens for mouse events, so a finger may
  not resize columns at all; not looked at.

### v0.1.3: Word covers open as written, with the Android APK built from the android branch

- **What was wrong:** v0.1.2 opened a centred cover picture at the left, drew footer pictures placed relative to
  the margin off the page, showed a TOC control without Word's gallery as run-together text, and rewrote table
  cell widths on save (see the two entries below).
- **What changed:** version 0.1.3 in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`,
  `tauri.conf.json` and the Flatpak metainfo; tagged `v0.1.3`. The fix was cherry-picked onto main; the android
  branch has it and merges main for the version.
- **Tests:** 177 files, 1174 tests pass on main; 178 files, 1179 on android.
- **Checked:** the release workflow's jobs and the assets on the release (see the session's report).
- **Open:** none.

### Pictures centred by their paragraph style; table cell widths kept on save

- **What was wrong:** (1) a picture alone in a paragraph took only the paragraph's own `w:jc`, so one centred by its
  style (a "Figure" style, say) opened at the left. (2) Saving rewrote every cell's `w:tcW` to the sum of its grid
  columns, even with the columns untouched; Word's preferred cell widths often differ from the grid (the Cursor
  brief's cover table: 2337/340 against a grid of 2124/328).
- **What changed:** `project.ts` `pictureAlign` resolves the alignment through the paragraph, its style's basedOn
  chain and the default paragraph style, on open and on save (`Build.wordStyles` carries the source's styles);
  setting such a picture to the left writes `w:jc="left"` over the style. Table cells keep the source cell's
  `w:tcW` while the table's grid is as read; a resized table still gets the new grid's widths.
- **Tests:** `cover-layout.test.ts` (style-centred picture opens centred and saves without its own `w:jc`; set to
  left it saves `w:jc="left"`; cell widths kept with columns unchanged; resized columns get the new widths).
  178 files, 1179 tests pass; typecheck and lint clean.
- **Checked:** the Cursor brief saved untouched: `document.xml`, header and footer identical to the source apart from
  revision ids and `w:lastRenderedPageBreak`; Open XML validator 0 errors.
- **Not changed:** `w:lastRenderedPageBreak` is still dropped on purpose (`wml-read.ts`): it is Word's cache of
  where it last broke pages, rewritten on every Word save, and would be stale after an edit in the app.

### A Word brief opened with its cover logo at the left, no footer and its table of contents as plain text

- **What was wrong:** a user's Word file (cover page with a centred logo, a footer picture, a TOC) showed three
  faults. (1) A picture alone in a centred paragraph opened at the left margin: the editor's pictures are blocks
  with no paragraph, and the paragraph's alignment was dropped. (2) A header or footer picture placed "relative to
  margin" was measured from the footer box's top instead of the page's top margin, so the footer picture (10.3"
  below the margin) was drawn off the page. (3) The TOC's content control had only `w:alias="Table of Contents"`,
  no `docPartObj/docPartGallery`, so it was not read as a table of contents and its entries ran together.
- **What changed:** pictures take `textAlign` (TextAlign's types in `extensions.ts` now include `image`, so the
  ribbon's align buttons work on a selected picture); `project.ts` opens a picture-only paragraph's `jc` onto the
  image and saves an edited alignment back to `w:jc` (an unchanged one stays as read); `objects.ts` draws a centred
  or right-aligned picture as a block with auto margins, and marks margin-relative frames `data-relative="margin"`;
  `chrome-editors.tsx` gives each header/footer box `--chrome-margin` (page top margin minus the box's top), which
  `index.css` adds to such frames. `wml-read.ts` `isTocControl` also accepts any content control holding a TOC field.
- **Tests:** `cover-layout.test.ts` (centred picture opens centred and saves unchanged; an alignment set in the
  editor is saved; a left picture is untouched; a TOC control with only an alias opens as a TOC and saves as read).
  178 files, 1175 tests pass; typecheck clean.
- **Checked:** the file in the dev app (headless Chrome): cover logo centred at 2.23" (Word: 2.23"), header logo at
  6.87"/0.09" (Word: 6.86"/0.08"), footer picture at 11.06" from the top (Word: 11.03"), TOC with 16 entries, levels,
  dot leaders and Update Table. Saved untouched: header and footer parts identical to the source apart from revision
  ids, body unchanged from before the fix; Open XML validator 0 errors.
- **Open:** not opened in Word itself. (The two items first left open here are fixed in the entry above.)

### v0.1.2: the ribbon dialog fix, the Index crash fix and touch pinch, with the Android APK built by the workflow

- **What was wrong:** v0.1.1's installers had dialogs from the ribbon hidden under the document, Insert Index and
  Insert Table of Authorities crashing, and a pinch zooming the whole interface on touch screens.
- **What changed:** version 0.1.2 in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`,
  `tauri.conf.json` and the Flatpak metainfo; tagged `v0.1.2`. The release workflow's Android job runs for the
  first time.
- **Tests:** 177 files, 1171 tests pass on main.
- **Checked:** the release workflow's jobs and the assets on the release (see the session's report).
- **Open:** none.

### Insert Index and Insert Table of Authorities crashed with the cursor in a paragraph

- **What was wrong:** both commands inserted their block at the cursor and then selected the node at that
  position; inside a paragraph the block lands after the paragraph, so nothing was there and the command threw
  "Cannot read properties of null (reading 'nodeSize')" and inserted nothing.
- **What changed:** `index-entry.ts` `insertDocumentIndex` and `authorities.ts` `insertAuthoritiesTable` select the
  block where it actually went.
- **Tests:** `index-insert.test.ts` (both commands from the middle of a paragraph; both threw before the fix).
- **Checked:** found by the ribbon sweep (see the dialogs entry below); 177 files, 1171 tests pass.
- **Open:** none.

### Pinching on a touch screen zoomed the whole interface

- **What was wrong:** on the Android tablet (and any touch screen) a two-finger pinch scaled the whole page like a
  website: ribbon, title bar and all.
- **What changed:** `index.html`'s viewport no longer lets the page zoom (`maximum-scale=1, user-scalable=no`), and
  `app-menu.ts` turns a two-finger pinch into document zoom through `zoomGesture`, around the point between the
  fingers, as Ctrl+wheel and a touchpad pinch already did. On Android, `MainActivity` also turns off the WebView's
  own zoom.
- **Tests:** none (a touch gesture).
- **Checked:** in Chrome emulating an Android tablet with touch, a pinch drove the status bar from 100% to 200%
  while `visualViewport.scale` stayed 1.
- **Open:** check on a real tablet.

### Dialogs opened from the ribbon were hidden under the document (3D Models showed as a strip in the ribbon)

- **What was wrong:** Insert > 3D Models (and Icons, SmartArt, Bookmark, Online Video, Symbol, Equation, and any
  dialog a ribbon tab opens) drew inside the ribbon's tab panel, whose `will-change: opacity` (kept against the
  WebKitGTK fade blink) makes it a layer of its own: the document painted over the dialog, leaving at most the
  part over the ribbon visible.
- **What changed:** `DialogFrame` (`word-dialog.tsx`) and the Icons, 3D Models and SmartArt libraries render
  through `createPortal` into `document.body`.
- **Tests:** `word-dialog.test.tsx` (a dialog opened inside a tab panel lands on the page; fails without the fix).
  175 files pass.
- **Checked:** in Chrome against the dev server, a script clicked every ribbon button and every "…" menu item on
  each tab and tested that the dialog's centre and title bar are topmost: all 13 Insert dialogs and 45 on the
  other tabs open over the document.
- **Open:** that sweep logged `Cannot read properties of null (reading 'nodeSize')`: Insert Index and Insert Table
  of Authorities, fixed above.

### Android: a signed release APK, attached to v0.1.1 and built by the release workflow

- **What was wrong:** only a debug APK existed (x86_64, about 200 MB, debug-signed), and nothing on GitHub.
- **What changed:**
  - A release signing key (RSA 4096, alias `inkspire`, SHA-256 `A5:F7:0B:1D:…:EF:AB`), kept outside the repository
    in `~/.config/inkspire-android/` and stored as the repository secrets `ANDROID_KEY_BASE64` and
    `ANDROID_KEY_PASSWORD`. Every later APK must be signed with this key, so it needs a backup.
  - `src-tauri/gen/android/app/build.gradle.kts`: the release build is signed when `keystore.properties` (password,
    keyAlias, storeFile; gitignored) is present, and unsigned otherwise.
  - `release.yml`: an Android job checks out the `android` branch, writes the key from the secrets, builds arm64 and
    x86_64 and uploads `Inkspire_<version>_android.apk`; publish waits for it. `release-notes.md` has an Android row.
- **Tests:** none (build configuration).
- **Checked:** `apksigner verify` shows the new certificate; the APK is 32 MB with arm64-v8a and x86_64 libraries,
  version 0.1.1 (code 1001); R8 kept `AndroidFiles.displayName`/`openDocument`. Installed on the Pixel Tablet
  emulator, it opens to first-run setup and the start screen. Uploaded to the v0.1.1 release by hand.
- **Open:** the workflow job runs first on the next tag; tag only after merging main into `android` so versions match.

### Android tablet port (branch `android`)

- **What was wrong:** the app built for desktop only.
- **What changed:**
  - `src-tauri/gen/android/`: the Tauri Android project. `MainActivity.kt` pads the content by the system-bar and
    keyboard insets (Android 15 is edge to edge), with light bar icons over the title bar's blue; opens documents
    with `ACTION_OPEN_DOCUMENT` and keeps read and write access (the dialog plugin's `ACTION_GET_CONTENT` grants a
    read-only copy, so Save failed with "Permission Denial"); and gives the page `InkspireFiles.displayName` for a
    content link's real name.
  - Rust: `open_window` returns an error on mobile; the keyring reports itself unavailable on Android so keys go to
    the owner-only file in app-private storage (the crate has no Android backend and would keep keys in memory);
    `file_uri` allowed to go unused off Linux. Pandoc, Typst and the engine already report no download for Android.
  - `src/lib/paths.ts` (new): `isContentUri`, `pathBaseName` (asks Android for the name, else decodes the link),
    `sniffExtension`. `file-io.ts`: content links read and written through the fs plugin; Open uses the activity's
    picker; `fileExtension` reads the resolved name (Save chose no format for `…/msf%3A1000000018`).
  - `platform.ts` `isAndroid`: no window buttons or New Window, no Open Containing Folder, "This device", the
    single-line ribbon by default, files open in this window (`openWindow` returns false), the editor lets go of
    focus when the File view opens so the keyboard closes.
  - `index.css`: under `(pointer: coarse)`, 32px ribbon and title-bar buttons, 40px menu rows, 36px tabs, and
    invisible larger grab areas on resize, rotate, move and column handles.
  - Capabilities: `fs:allow-read-file`, `fs:allow-write-file`.
- **Tests:** `paths.test.ts` (5: desktop paths, a named content link, Android's display name, a bare id, sniffing);
  platform mocks gained `isAndroid`. 175 files, 1168 tests pass; cargo 59 pass.
- **Checked:** on a Pixel Tablet emulator (Android 15, 2560x1600): first-run setup, the start screen, typing on the
  on-screen keyboard with the page above it, Open through the picker (name "Save-test"), editing, Ctrl+S writing
  back (the pulled .docx has the new line and passes the Open XML validator), and reopening from Recent after a
  restart. In Chrome with an Android tablet user agent and touch: no ribbon target under 32px.
- **Open:** see next-todo "Android tablet".

### v0.1.1: a macOS .dmg, and the installers carry the content security policy fix

- **What was wrong:** no Mac build; the v0.1.0 installers blocked runtime styles and the spell-check dictionaries.
- **What changed:**
  - `release.yml`: a `macos` job on `macos-latest` builds `--target universal-apple-darwin --bundles dmg` (Apple
    Silicon and Intel in one app) and uploads it; publishing waits for it.
  - `tauri.conf.json`: `bundle.macOS` with ad-hoc signing (`signingIdentity: "-"`, no Developer ID yet, so not
    notarized) and macOS 11 as the minimum.
  - Version 0.1.1 in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`, `tauri.conf.json` and the
    Flatpak metainfo.
  - README and release notes: a macOS row and steps (drag to Applications; right-click Open, or Open Anyway in
    Privacy & Security, the first time).
- **Tests:** none new; CI green.
- **Checked:** `cargo check` for `aarch64-apple-darwin` cannot run here (objc2 needs Apple's SDK); the release
  run on GitHub's macOS runner is the build check.
- **Fixed on the first run:** the macOS build stopped at `libc::prctl` in `local_ai.rs` (Linux only, guarded by
  `cfg(unix)`); now `cfg(any(target_os = "linux", target_os = "android"))`.
- **Open:** a Developer ID and notarization (removes the first-start block); nobody has started the .dmg on a Mac
  yet.

### Installed builds: inline styles and the spell-check dictionaries were blocked by the content security policy

- **What was wrong:** only in built apps (the .deb, AppImage, Flatpak, Windows installer and Android), not in
  `tauri dev`:
  - `index.html` has an inline `<style>`, so Tauri added a nonce to `style-src`; with a nonce the webview ignores
    `'unsafe-inline'`, and styles the app sets at runtime were refused ("Refused to apply inline style").
  - `connect-src` had neither `'self'` nor `data:`, so the Hunspell dictionaries (bundled files, the small ones
    inlined as `data:` URLs) could not be fetched: "Spell check dictionary failed to load", no red underlines.
- **What changed:** `tauri.conf.json`: `dangerousDisableAssetCspModification: ["style-src"]`, and `'self'` and
  `data:` in the production `connect-src`.
- **Tests:** none (configuration); vitest and cargo tests pass.
- **Checked:** on the Android tablet emulator, before and after: the CSP errors in the console are gone and the
  dictionary loads. The desktop builds use the same configuration.
- **Open:** a v0.1.1 release would carry this to the installers.

### Install instructions for the v0.1.0 installers

- **What was wrong:** the README's Download section was one paragraph; it did not say how to install each file.
- **What changed:** README "Download and install": a table of the four files, then steps for the Windows setup
  .exe (SmartScreen, per-user install, uninstall), the .deb (`apt install`, dependencies, removal), the Flatpak
  (adding Flathub, install, run, what it can reach), the AppImage (FUSE 2), and what the first start asks. "Setup"
  is renamed "Build from source". WINDOWS.md points people who only want to use the app to the installer.
- **Tests:** none (documentation only).
- **Checked:** the published .deb's package name (`inkspire`), binary and dependencies; the published Flatpak
  installed, started and was removed again.
- **Open:** the installers stay on the GitHub release, not in the repository (the AppImage alone is over GitHub's
  100 MB file limit).

### Installers: .deb, AppImage, Flatpak and Windows setup .exe published from a release workflow

- **What was wrong:** there were no downloadable builds; `npm run tauri build` also stopped at once because the npm
  `@tauri-apps/plugin-fs` (2.6) did not match the Rust crate (2.7), and the binary was named `tauri-app`.
- **What changed:**
  - `package.json`: `@tauri-apps/plugin-fs` ^2.7.1.
  - `tauri.conf.json`: `mainBinaryName` `inkspire`; bundle category, descriptions, publisher, licence and homepage.
  - `.github/workflows/release.yml`: on a `v*` tag, a draft release; .deb and AppImage built on Ubuntu 22.04;
    a Flatpak built from that .deb in the GNOME 50 flatpak-builder container; an NSIS setup .exe on Windows; then
    the release is published. `.github/release-notes.md` holds the install table.
  - `packaging/flatpak/`: the manifest (GNOME 50 runtime, Wayland/X11, network, home folder, Secret Service for
    the keys) and AppStream metainfo.
  - README: Download section and the release workflow under CI. GitHub About: description and topics.
- **Tests:** typecheck clean.
- **Checked:** local `tauri build` of the .deb (10 MB) and AppImage (117 MB); the Flatpak built from the local
  .deb (9.5 MB), installed, started and stayed running, then uninstalled.
- **Open:** the Windows installer is not code-signed (SmartScreen warns); x86_64 only, no macOS or ARM builds.

### README: screenshots and a feature tour for the public repository

- **What was wrong:** the README had no pictures of the app and its feature list predated charts, SmartArt, shapes
  with wrapping, and review.
- **What changed:** eight screenshots in `docs/images/` (overview, charts, SmartArt, shapes and wrapping, review,
  AI chat, File view, dark mode), taken from the web build at 1600x1000; the feature list is brought up to date and
  a Tour section shows each screenshot.
- **Tests:** none (documentation only).
- **Checked:** each screenshot viewed before adding; the README renders the images by relative path.
- **Open:** the screenshots come from the web build, so the native title bar of the desktop app is not shown.

### Verify-list run in Chrome: Paragraph dialog writes only what changed, chart sheet aligns like Excel

- **What was wrong:**
  - Paragraph dialog: OK wrote every field, not only those changed. Ticking Keep with next alone also set Line
    Spacing 1.15, which is tighter than the editor's default line, and spacing after 8 pt; the paragraph's lines
    shrank and, at a page foot, Keep with next then left it behind.
  - Chart data sheet: every cell but column A and row 1 was right-aligned, so text (a treemap's stems and leaves)
    sat to the right like numbers.
- **What changed:**
  - `paragraph-dialog.tsx`: the dialog remembers the values it opened with; `changedAttrs` keeps only the
    attributes whose fields changed (both line spacing attributes when either line field changed), and the outline
    level is only set when it changed.
  - `chart-sheet-dialog.tsx` and `index.css`: a cell holding a number is marked `data-number` and right-aligned;
    the rest are left-aligned, as in Excel.
- **Tests:** `paragraph-dialog.test.ts` (Keep with next alone writes only `keepNext`; a line spacing change writes
  both line attributes; nothing changed writes nothing).
- **Checked:** in headless Chrome:
  - Keep with next on the last paragraph of page 1 moves it to page 2 with the next one; the paragraph's other
    attributes are as before.
  - Page break before works.
  - The treemap sheet shows text left and sizes right; retyping a stem regroups the data.
  - Also run through, with no change needed:
    - Chart side buttons, the Chart Elements items (Error Bars, Lines, Up/Down Bars), and long axis labels.
    - The chart sheet in dark mode.
    - The right-click text menu.
    - Compress Pictures with Delete cropped areas.
    - Align Right, Center and Bottom on two picked shapes.
    - The Shape Format tab's states.
- **Open:**
  - The Paragraph dialog shows 1.15 as the line spacing of a paragraph that has none, while the editor draws
    those at 1.65.
  - A shape with text keeps the WordArt row off.
  - Shapes have no yellow adjustment handles.
  - Only the last of several picked objects shows handles.
  - (All in `next-todo.md`.)

### SmartArt Format: Shape Effects, Text Outline and several shapes at once

- **What was wrong:** the SmartArt Format tab changed one shape at a time and had no Shape Effects or Text
  Outline.
- **What changed:**
  - `smartart-model.ts`: a shape's look takes `effect` (Shadow, Glow, Soft Edges, `SMARTART_EFFECTS`) and
    `outline` (a text outline colour); an effect the app does not know is dropped on reading.
  - `smartart.ts`: Ctrl+click or Shift+click on a shape adds it to (or takes it from) the shapes the Format tab
    changes; they show a selection outline (`data-picked`). A plain click starts over with one shape.
    `pickedItems` lists the active shape and those picked with it.
  - `smartart-format-tab.tsx`: Shape Effects in Shape Styles and Text Outline in WordArt Styles, on both ribbon
    layouts. Every change (Change Shape, Larger, Smaller, the fills, outlines and effects) goes to all picked
    shapes; Larger and Smaller step each shape from its own size. The picks stay for the next change.
  - `index.css`: the effects drawn on a shape, and the picked outline.
- **Tests:** `smartart-model.test.ts`: effect and outline set, saved and read back, an unknown effect dropped;
  `pickedItems` keeps the active shape first and drops repeats and indexes past the end.
- **Checked:** in Chrome (headless): Ctrl+clicked North and South with Sales; all three took Shadow, then Glow,
  and a text outline; the others stayed as they were.
- **Open:** the effects and text outline stay in the app's own attributes; the Word diagram's drawing part does not
  carry them yet, so Word shows those shapes without them.

### SmartArt saved as Word's own diagram, and Word's SmartArt opened editable

- **What was wrong:**
  - A SmartArt graphic went into a .docx as a picture with the app's graphic hidden inside it, so Word showed a
    picture it could not edit.
  - SmartArt Word made always opened as a picture here, even in a layout the app has.
- **What changed:**
  - `smartart-write.ts` (new) writes the five parts of a SmartArt diagram:
    - The data model: one point per item, each joined to its parent by Word's `parOf` connection.
    - A layout definition for each of the app's 14 layouts. Word's own layout id is used where the app's layout
      matches one (Basic Block List, Vertical Bullet List, Basic Process, Basic Chevron Process, Step Up Process,
      Basic Cycle, Hierarchy, Basic Radial, Basic Venn, Basic Pyramid); the other four use the app's own id.
    - Word's own Simple Fill quick style and Colorful Accent 1 colours, copied from a file Word saved
      (`smartart-defs.ts`).
    - A drawing part with each shape where the app draws it. It is measured when saving
      (`object-pictures.ts` `smartArtShapes`), so programs that show the saved drawing show the app's graphic.
  - `readDiagramData` reads the items and their levels back.
  - `inlines.ts` `smartArtRun` saves a SmartArt graphic this way, with the app's own graphic kept in `docPr`.
  - A graphic opened from Word goes back as Word's own drawing and parts while its text, levels, size and place are
    unchanged. With its text changed, it gets a new data model and drawing but keeps Word's layout, quick style and
    colours.
  - On opening, `diagramGraphicObject` decides what a diagram opens as:
    - A diagram the app saved opens as the app's graphic, with Word's text if Word changed it.
    - A Word diagram in a layout the app has opens as an editable graphic in the theme's accent colour.
    - Other layouts (for example Circle Relationship) still open as a picture.
- **Tests:** `smartart-write.test.ts`:
  - Data model round trip: nested levels, `&`, a two-line item.
  - Every layout has a definition under its own id.
  - The drawing part reads back.
  - The five parts are written with their relationships and content types, and the graphic reopens as the app's.
  - Text Word changed is taken on opening.

  All 1159 tests pass.

- **Checked:**
  - Saved the app's Process and Hierarchy graphics from headless Chrome through the app's own save path. The Open XML
    validator finds 0 errors in them, and in a file holding all 14 layouts.
  - LibreOffice draws the saved graphics with the same boxes, colours and text as the app.
  - Reopened in the app, the Hierarchy graphic is editable again.
- **Open:**
  - Not opened in Word.
  - The layout definitions are the app's own. They are written to the schema but not compared with Word's, so
    Word may lay the graphic out differently from the app (it uses its own definition if it trusts Word's layout
    ids).
  - Not carried into Word's data model:
    - Each shape's own look from the Format tab.
    - Pictures in Picture layouts.
    - The app's accent colour (Word uses the theme's Accent 1).
  - The Process arrows are missing from the drawing part.

### Edit Wrap Points, and Word's wrap outline kept

- **What was wrong:**
  - Wrap Text → Edit Wrap Points was always greyed out.
  - Word's own wrap outline (`wp:wrapPolygon`) was neither read nor written: a Tight picture from Word wrapped by the
    outline the app found, and every Tight or Through object was saved with its rectangle.
- **What changed:**
  - `objects.ts`: floating objects have `wrapPoints` (the outline as points in Word's 21600 box over the object) and
    `wrapEdited`.
  - `wrap-contour.ts`: an object with wrap points wraps by them (`rowsOfPolygon`), else by its drawing as before;
    `polygonOfRows` turns the found outline into a few points to start editing from.
  - `edit-wrap-points.ts` (new): Edit Wrap Points for a floating object with Tight or Through wrap (not turned).
    It draws the outline as a red dashed line with black handles over the object. Drag a handle to move its point;
    drag the line to add a point there; Ctrl+click a handle to delete its point (three stay). Each change is one undo
    step and reflows the text; Escape or a click away ends it. The Wrap Text menu (every ribbon and the floating
    toolbar) starts it.
  - `wml-read.ts`, `inlines.ts`: `wp:wrapPolygon` is read with its `edited` flag (Word's closing point dropped) and
    written back closed, edited="1" after Edit Wrap Points; an object with no outline of its own still gets its
    rectangle. A changed outline counts as a changed layout, so the drawing is written anew.
- **Tests:** `wrap-contour.test.ts` (polygon bands, outline to points and back, parsing, add and delete),
  `floating.test.ts` (outline written closed and read back; the rectangle by default). All 1154 tests pass.
- **Checked:**
  - Headless Chrome: a 200 px square picture with Tight wrap. Wrap Text → Edit Wrap Points showed four handles.
    Dragging the bottom-right one in made the outline a triangle, and the text moved in along the diagonal (seen
    with the picture faded). Escape ended it.
  - The Open XML validator finds no errors in a saved file with an edited outline.
- **Open:**
  - Not for turned objects; the menu says so.
  - The outline isn't checked in Word.
  - Word may scale picture outlines differently from the plain 21600 box assumed here.
  - Text still flows on one side of the object only.

### Shape text: italic, underline, highlight, alignment, and Word's theme fonts and colours

- **What was wrong:**
  - With a shape selected, Home's Italic, Underline, Text Highlight Color and the alignment buttons acted on nothing;
    only size, bold, colour and font reached the shape's text. Ctrl+B, Ctrl+I and Ctrl+U did not reach it either.
  - Text Word wrote in a theme font or colour (`w:asciiTheme`, `w:themeColor`) opened in the default font and
    colour, and its italic, underline, highlight and alignment were dropped.
- **What changed:**
  - `insert-blocks.ts`: new figure attributes `textItalic`, `textUnderline` (a style: solid, double, dotted,
    dashed, wavy), `textHighlight` and `textAlign` (empty is centred), drawn by `styleShapeText`; a highlight marks
    the text's lines, not the box.
  - `shape-text.ts`: `toggleItalic`, `toggleUnderline`, `applyUnderline`, `applyHighlight`, `applyAlign` act on a
    selected shape's text, else on the selection. The Home tab (both layouts), the Underline and Highlight menus,
    the Mini Toolbar, the Quick Access Toolbar and the keyboard shortcuts use them; `use-active-marks.ts` shows the
    shape's state on the buttons.
  - `shape-write.ts`: `w:i`, `w:u` with Word's style, `w:highlight` for Word's highlight colours (other colours as
    the run's `w:shd`), and `w:jc` from the alignment.
  - `shape-import.ts` `readShapeTextLook`: reads them back from the first run, and resolves a theme font through the
    theme's major or minor latin face and a theme colour through the colour scheme with its tint or shade.
- **Tests:** `shape-text.test.ts` (set and clear each), `shape-write.test.ts` (written and read back; shading for
  other colours; theme font, theme colour, tint, Word's own value first). All 1148 tests pass.
- **Checked in headless Chrome:** a rectangle with text, Ctrl+I, Ctrl+U, Home → Align Right and Text Highlight
  Color: the text is italic, underlined, highlighted and at the right, and Italic and Align Right show as on.
- **Open:** the Font dialog, strikethrough, sub/superscript and character spacing for shape text; formatting part of
  the text (the look is the whole text's); not checked in Word.

### Broken table rows: header row repeated, centred cells, pictures and nested tables

- **What was wrong:**
  - A row that broke across pages went on at the next page's top without the table's header row, though the table
    repeats it (Repeat as header row); a row that moved whole to the next page that way also lost it.
  - A vertically centred cell in a broken row moved its text as the gaps grew, so the page showed other lines than
    those measured.
  - A row holding a picture, a nested table or another object never broke; it moved whole.
- **What changed:**
  - `pages.ts`: `splitRow` takes the header row's height. On each page the row goes on to, every cell's gap is that
    much taller and the first cell's gap draws a copy of the header row (`headerCopy`: the table's own attributes,
    column widths and first row, read-only); a row moved whole gets the header row as other rows do.
  - `page-grid.ts` `cutSplitRows`: the table's cut ends above the copy, which is lined up with the table's left edge
    and width.
  - `index.css`: a broken row's cells are drawn top-aligned while broken.
  - `splittable` no longer refuses rows with objects: `rowCellLines` counts each picture, nested table or other block
    object in a cell (not floating ones) as one line the break goes before, never through.
- **Tests:** `pages.test.ts` (rows with a picture or nested table may break; Allow row to break off keeps them
  whole). All 1145 tests pass.
- **Checked in headless Chrome:** a two-column table with Header Row on, its second row broken from page 2 to 3:
  Head A / Head B drawn across the full width at the top of page 3, the row's rest under it; a 160-line row over four
  pages has the header on each; a cell with text, a picture and more text breaks before the picture, which starts the
  next page under the header.
- **Open:** Word may centre a short cell of a broken row over the whole row; here it is drawn at the top. The header
  copy is not clickable (as Word's repeated header). A nested table taller than a page is not split inside itself.

### SmartArt: a Format tab, and Hierarchy drawn as a tree

- **What was wrong:**
  - A SmartArt graphic brought only the SmartArt Design tab. Word also has a Format tab for the shape and the graphic.
  - Hierarchy drew its outline levels as an indented column, not as a tree.
- **What changed:**
  - `smartart-format-tab.tsx` (new), shown as Format beside SmartArt Design. It acts on the shape the caret was
    last in:
    - Shapes: Change Shape (Rectangle, Rounded Rectangle, Oval, Hexagon, Diamond, Parallelogram), Larger, Smaller.
    - Shape Styles: Shape Fill, Shape Outline. WordArt Styles: Text Fill. Automatic goes back to the graphic's
      colours.
    - Arrange (Position, Wrap Text, Bring Forward, Send Backward, Selection Pane, Align, Rotate) and Size (Height,
      Width) act on the whole graphic, as for other objects. Both ribbon layouts.
  - `smartart-model.ts`: each item can carry its own look (`SmartArtLook`, `withLook`). It is kept in a new `looks`
    attribute and stays with its item through Add Shape, Promote, Demote and Move.
  - `smartart.ts`: Hierarchy draws each item over a row of the items under it, joined by elbow lines in the
    graphic's colour (`growTree`). The text order is unchanged, so typing and the Text Pane work as before.
- **Tests:** `smartart-model.test.ts` (a look set, merged and cleared; Larger/Smaller steps; looks through save
  attributes and moves). All 1144 tests pass.
- **Checked in Chrome:** a Hierarchy of six items over three levels draws as a tree. Format → Change Shape → Oval,
  Shape Fill and Larger twice on "Sales" made it a filled, larger oval, with the lines still meeting each shape.
- **Open:**
  - Shape Effects, WordArt quick styles and Text Outline are not on the tab.
  - Only one shape is acted on at a time.
  - The single line ribbon's Format tab was not looked at.
  - SmartArt made in the app is still saved to `.docx` as a picture carrying the graphic.

### 3-D models from Word open in Word's pose and stay Word's models when turned

- **What was wrong:**
  - A Word 3-D model opened facing the app's camera in its rest pose, not as Word showed it. `am3d:rot` was not
    read, and an animated model (the creature in `123.docx`) stood with its eyes shut and legs straight.
  - Turned in the app, the model was saved as the app's picture with the `.glb` inside, so Word no longer saw a
    3-D model.
- **What changed:**
  - `model-views.ts`: `wordModelPose` and `wordModelRot` turn Word's `am3d:rot` into the viewer's yaw, pitch and
    roll and back. Word looks at the model from the front and turns it about x, then y, then z (`Rz·Ry·Rx`); the
    front is then faced to the viewer's camera, as for the named views.
    - Found by drawing the real model in all 48 orders and signs and comparing each outline with Word's own picture:
      Rz·Ry·Rx with Word's signs overlaps 84%, the next best 77%.
  - `inlines.ts`: a model opens at that pose. Turned in the app and saved, it goes back as Word's drawing with the
    new `am3d:rot`, and the app's picture of it replaces Word's raster and fallback picture (`addPicture`, shared
    with new pictures). Resized or moved, it is still saved as the app's picture.
  - `three-d-viewer.ts`: a loaded model with animations stands as the first frame of its first one, as Word shows it.
- **Tests:**
  - `model-views.test.ts`: Word's turn to pose and back; no turn is the model faced to the camera.
  - `model3d-import.test.ts`: opens at Word's pose; a turned save keeps `am3d:model3d` and the `.glb`, writes the
    new turn and a new picture, and reopens at the same yaw.
  - All 1141 tests pass.
- **Checked:**
  - The validator on `123.docx` with its model turned and saved: only the three chart errors Word's own file also has.
  - In Chrome, `123.docx`: the creature opens turned and posed as in Word's picture, legs apart and eye open.
- **Open:**
  - Word frames the model a little larger (its camera distance and `objViewport` are not used).
  - Word's lights (`am3d:ptLight`) are not used, and the animation is not played.
  - Not opened in Word after a turn.

### Table rows break across pages, and Fit text is drawn

- **What was wrong:**
  - A table row never broke across pages. A row that did not fit moved whole to the next page, and a row taller
    than a page ran off its foot. Word breaks a row inside its cells unless Allow row to break across pages is off.
  - Fit text (Table Properties → Cell → Options…) was saved to .docx but not drawn.
- **What changed:**
  - `pages.ts`: a row that runs past the page's foot and may break (`splittable`: not "cant split", cells holding
    only text and lists) is broken inside its cells (`splitRow`). Each cell breaks at its first line that does not
    fit and goes on at the top of the next page, and again for a row taller than a page. A row none of whose first
    lines fit starts the next page.
    - The break is one page break carrying a gap per cell (`PageBreak.cells`, drawn as `.page-gap-cell`).
    - Later layouts leave those gaps out when measuring rows (`rowStretch`, `outerHeight`).
    - A table that is a single row now breaks too.
  - `page-grid.ts` `cutSplitRows`: the band between the pages is cut out of the table with a mask, so its borders
    and shading stop at one page's foot. The row's cells draw their bottom border at the foot and again at the next
    page's top (`--row-cut`).
  - `table-fit-text.ts` (new): in a Fit text cell each paragraph stays on one line. Short text has its letter
    spacing widened to run the cell's width; long text is narrowed (`scaleX`) so its characters don't run into
    each other.
- **Tests:** `pages.test.ts` (`splittable`: text rows break; "cant split", pictures and nested tables don't). The
  layout needs a real browser. All 1139 tests pass.
- **Checked in Chrome:**
  - A two-cell row across pages 2 and 3: the long cell goes on at the top of page 3, the borders close and reopen,
    and the grey band is clear.
  - The same row with Allow row to break off: it moves whole to page 3.
  - A 160-line cell runs over five pages.
  - Typing in the broken cell keeps the layout steady.
  - Fit text: "Short" spaced across the cell, a long sentence narrowed into it.
- **Open:**
  - The header row is not drawn again above the part of a broken row on the next page.
  - A cell whose text is vertically centred or at the bottom is broken as if it were at the top.
  - Rows holding pictures or nested tables still move whole.
  - Not compared against Word.

### Line Numbers: Restart Each Section and Suppress for Current Paragraph

- **What was wrong:**
  - Layout → Line Numbers had no Restart Each Section or Suppress for Current Paragraph, as Word's menu has.
  - A Word section with `w:lnNumType w:restart="newSection"` opened as Continuous and was numbered straight on.
- **What changed:**
  - `PageSetup.lineNumberRestart` is now `"continuous" | "page" | "section"` (`lineNumberRestart()` normalizes
    it). The app's file header writes `aiword-lines:section`.
  - `.docx`: `newSection` opens as Restart Each Section and is written back as Word's `newSection`. Word's
    unchanged element is still kept as it was.
  - Drawing (`collectLineNumbers` in `pages.ts`): with Restart Each Section, numbering starts again at Start at
    after each section break.
  - The Line Numbers menu has Restart Each Section and Suppress for Current Paragraph. The latter toggles the
    paragraph's `suppressLineNumbers` (Word's `w:suppressLineNumbers`, already read and written) and shows as on
    when the paragraph at the cursor has it. The Line Numbers options dialog has a Restart Each Section choice.
- **Tests:** `line-numbers.test.ts` (newSection written and read back; kept in the app's own file header). All 1137
  tests pass.
- **Checked in Chrome:** four lines with a continuous section break after the third. Restart Each Section numbered
  them 1, 2, 3, 1, 2. Suppress for Current Paragraph on the first line dropped its number.
- **Open:** Word restarts per section by each section's own `w:lnNumType`. The app has one setting for the whole
  document, so a file where only some sections number lines opens with all of them numbered alike.

### Word's shapes: every preset opens as a shape, and floating shapes beside text open too

- **What was wrong:**
  - A Word shape whose preset the app has no drawing of opened as nothing but its text. About 140 of Word's 186
    presets are like that, among them callouts, math signs, flowchart symbols, ribbons, scrolls and gears.
  - A preset whose handles were moved in Word (a rounder corner, a callout's tail elsewhere) was drawn with the
    app's defaults.
  - A floating shape in a paragraph that had text did not open as a shape at all.
- **What changed:**
  - `src/document/docx/preset-geometry.json` (150 KB, 26 KB gzipped, in the lazily loaded `.docx` code) holds
    every preset's adjust values, guide formulas and paths from ECMA-376's presetShapeDefinitions. It is built by
    `docs/shapes/build-preset-geometry.mjs` from Apache OpenOffice's copy (Apache License 2.0).
  - `preset-geometry.ts` evaluates them at the shape's size:
    - all of DrawingML's formula operators and built-in guides;
    - arcs from visual angles, as Word draws them, turned into cubic curves;
    - paths with their own coordinate size;
    - the shape's own `a:avLst` values.
      The result is the app's freeform points.
  - `readWordShape`: such a shape opens as a freeform drawn from that outline, keeping its fill, outline, effects
    and text. Saved without changes it goes back as Word's own preset. After Edit Points or a resize it is Word's
    `a:custGeom`.
  - `shapePictureHtml`: a floating shape among a paragraph's text opens as the block before the paragraph, as
    floating pictures do. On saving it goes back to its place among the text. One in line with text still stays
    text.
- **Tests:**
  - `preset-geometry.test.ts`: guides, adjust values, arcs, a callout's tail, reading `a:avLst`, opening
    `cloudCallout`, an adjusted `roundRect`.
  - `shape-import.test.ts`: a Frame among text keeps its paragraph whole and saves back between the same words; a
    `wedgeRoundRectCallout` opens from its geometry and saves back as `prst="wedgeRoundRectCallout"`.
- **Checked in Chrome:**
  - All 186 presets drawn in a grid look as Word's.
  - A file with a Divide sign among text and an oval callout opens with both shapes and the paragraph whole.
- **Open:**
  - Not compared with Word side by side.
  - A shape drawn this way is a freeform in the app (Edit Points), not a preset with handles. Resizing stretches
    it instead of working out the guides again.
  - Parts Word only outlines (an arc, a connector's line) or only fills are drawn as the rest of the shape is.
  - A shape in line with text in a paragraph with text still opens as its text.

### Columns as in Word: Left and Right, a width and spacing per column, more than three columns, This point forward

- **What was wrong:**
  - Layout → Columns had One, Two and Three only, and the Columns dialog took one spacing for every column, up to
    three columns. Word's Left and Right presets, a width per column and "Equal column width" were missing.
  - A Word document with unequal columns (`w:cols w:equalWidth="0"` and its `w:col` widths) opened with equal
    columns and was saved back with them: the widths were lost.
  - The browser's columns are always equal, so unequal ones could not be drawn.
  - Apply to had no "This point forward" and "Start new column" was missing.
- **What changed:**
  - `src/document/column-widths.ts` (new): Word's presets (Left and Right: the narrow column is one of three equal
    columns, the wide one the other two and the space between, 1.83" and 4.17" on Letter), the most half-inch
    columns that fit (up to 12), page columns fitted to a changed text width, and editing one column's width or
    spacing (the next column gives or takes the difference; with equal columns the spacing gives way).
  - Page setup: `columns` is now 1–12 and `columnWidths` holds each column's width and the space after it when
    they are not equal. `.docx`: read from and written as `w:cols w:equalWidth="0"` with its `w:col` list (what
    Word wrote stays when the widths are unchanged); the app's own files keep it as `aiword-colwidths`.
  - Drawing (`pages.ts`): equal columns are still the browser's columns. Unequal ones are drawn block by block:
    the page layout picks each top-level block's column, measuring it at that column's width (with the DOM
    observer held), and the block is drawn across to its column and up to the column's top (`--col-x`,
    `--col-top`, `--col-w` on a `column-cell` decoration). The page gap after a page starts higher by as much. A
    paragraph or list that does not fit the rest of a column goes whole to the next one.
  - Columns dialog (`columns-dialog.tsx`) as Word's: the five presets as tiles, Number of columns, Line between,
    Width and spacing with a row per column, Equal column width, Apply to (Whole document, This point forward,
    Selected text), Start new column, and a preview at the columns' widths. This point forward puts the rest of the
    document into a block of columns, after a column break when Start new column is ticked.
  - Layout → Columns lists One, Two, Three, Left and Right with their glyphs and highlights the one in use.
  - The ruler shows unequal columns, and dragging a column marker resizes that column and the next. The page's
    column guides and Line between follow the widths, and a picture fits the column it is in.
- **Tests:** `column-widths.test.ts` (presets, fitting, resizing, ruler drag), `column-line.test.ts` (`w:col` written,
  read back, Word's widths kept, the app's header), `columns-dialog.test.tsx` (Left, unequal width edit, five
  columns, This point forward with Start new column), `page-setup.test.ts` (up to 12 columns).
- **Checked:**
  - In Chrome: Left, Right and equal Two on a 40-paragraph document. Each column starts at the page's top, page 2
    starts at its margin, and equal columns look as before.
  - The dialog and menu were looked at.
  - A saved Left file has 0 errors in the Open XML validator, and LibreOffice draws it with a narrow and a wide
    column and the line between.
- **Open:**
  - Not opened in Word.
  - In unequal columns a paragraph is never split between columns (Word splits it). One taller than a whole
    column runs on to the next page in the same column.
  - Tables keep their own width there. Blocks are measured afresh on every layout (no cache), which is slower on
    long documents.
  - Selected text and This point forward give equal columns only, and they are still not written to `.docx`.
  - Multiple Pages view draws any page columns wrongly: equal ones already did before this change.
  - Already happening before this change: React reports "an error during concurrent rendering" on every load.

## 2026-10-27

### Maps round 3: states and provinces of nine more countries, Best Fit on the mainland, Word's own Map kept

- **What was wrong:**
  - A Filled Map knew countries and US states only: Canadian provinces, Australian states or German Länder
    matched nothing.
  - Best Fit put a label at the centroid of the whole region and judged the fit by its bounding box, so France's
    label was pulled towards French Guiana and a region with islands looked roomier than it is.
  - Albers away from the United States drew nothing (`geoAlbersUsa` leaves out everything else), and with "Only
    regions with data" the neighbours were drawn whole, over the title.
  - Word's Map sits behind `Requires="cx4"`, which the reader did not understand: every Word map opened as Word's
    fallback picture, never as a map. Tests used cx1 fixtures, so nothing noticed.
  - An edited map was always saved as a picture, so a map from Word stopped being Word's map.
- **What changed:**
  - `src/editor/map-regions.json` (121 KB, loaded with the other outlines): Natural Earth's 1:10m admin-1 states and
    provinces (public domain) of Canada, Australia, Germany, Brazil, India, China, Mexico, South Africa and Japan,
    a TopoJSON per country simplified on its own scale, small islands left out. Each region has its English name,
    its other names ("Bayern", "Québec") and its ISO 3166-2 code ("BY", "ON", "NSW"; Natural Earth's own postal
    codes are wrong in places). Built by `docs/maps/build-map-regions.mjs` (`tools/` and `scripts/` are ignored).
  - `chart-map.ts`:
    - `matchRegion` and `regionCountries`;
    - `drawMap` picks the level most categories name (countries first on a tie, then US states, then a country's
      regions) and shows the whole country round them, as for US states;
    - Albers elsewhere is an equal-area cone fitted to the area shown;
    - `labelSpot`: the label goes on the region's largest piece (signed ring areas, so an outline cut at the
      antimeridian is not taken for a hole), at the point furthest inside on a 24-line grid, centred on the
      stretch across that line; the room is the stretch's width and twice the distance to the nearest edge.
  - `chart-spec.ts`: the map's shapes are clipped to the plot.
  - `mce.ts`, `chartex-xml.ts`: cx4 understood and written for a Map. `chartExXml` writes a Map: regions,
    `colorVal` values or `colorStr` text, Series Color (`valueColors`, `valueColorPositions` with `cx:mid`), label
    layout and the geography. The reader also takes `cx:mid` (Word's), not only `midPosition`.
  - `inlines.ts`: `wordMapRun` writes an edited Word map back as Word's Map, carrying Word's `cx:geography` with
    Bing's outlines (`cx:geoCache`) and the app's picture as the fallback, while every region is one Word had; a
    new region, or a map made in the app, is still a picture. `chartExChoice` is the chartex `mc:AlternateContent`
    for both.
- **Native Map without Word's cache (investigated, not done):** Word's outlines are Bing's binary data, which the
  app cannot make. `cx:geoCache` is optional in the schema, and Excel writers that leave it out report that Excel
  looks the regions up on Bing when the file opens, but that was not checked in Word, and offline Word would show an
  empty map where the picture shows one. So maps made in the app stay pictures.
- **Tests:** `chart-map.test.ts` (regions by name and code, Canada and Australia, countries win a tie, Albers in
  Germany; labels on France's mainland and outside Lesotho), `chartex.test.ts` (a Word Map behind cx4 opens as a
  map; changed, it is written back as Word's with its cache, cx4 and a picture fallback; a new region gives the
  picture). 1114 tests pass; the type-check and eslint are clean.
- **Checked:** two saved edited Word maps (diverging and two-colour, labels, Robinson, data only) pass the Open XML
  validator with no errors (the first try caught `minPosition`). Drawn in Chrome: Canada, Germany (Berlin and
  Hamburg included), Australia, Brazil, Germany on Albers clipped to the plot, and the world with labels inside
  their regions.
- **Open:** not opened in Word. No counties, UK nations, French or Spanish regions; Canada's labels are small at
  the default size, as its Arctic takes the room.

### Charts against Word's menus: Funnel's axes, the secondary axis, Primary Minor Vertical gridlines, chartex axes

- **What was wrong:**
  - Add Chart Element offered Funnel the same Axes, Axis Titles and Gridlines as a column chart; Word offers only
    Primary Vertical (the category names) and no axis titles or gridlines. The app also drew a value axis and
    gridlines on a new funnel.
  - There was no Secondary Vertical choice under Axes for a Pareto or a chart with a series on the secondary axis,
    so its right axis could not be hidden.
  - Gridlines had three choices; Word has four (Primary Major Horizontal, Primary Major Vertical, Primary Minor
    Horizontal, Primary Minor Vertical), in that order.
  - Word's chartex charts (Histogram, Pareto, Waterfall, Box & Whisker, Funnel) were written without the axes'
    `hidden`, their titles or gridlines, and those were not read back.
- **What changed:**
  - `chart-spec.ts`: `axes.secondary` (shown unless false) and `gridlines.minorVertical`; minor vertical
    gridlines are drawn between the major ones (category centres, or midway between a scatter chart's ticks); the
    secondary axis is left out when `axes.secondary` is false.
  - `chart-expand.ts`: a funnel draws no value axis, gridlines or axis titles.
  - `chart-menus.tsx` (`chartElements`): Funnel's Axes has only Primary Vertical, its Axis Titles and Gridlines
    are off; Secondary Vertical is offered when the chart is a Pareto or a series is on the secondary axis;
    Primary Minor Vertical added, the four in Word's order.
  - `chart-xml.ts`: the secondary value axis is `c:delete`d when hidden; the category axis writes
    `c:minorGridlines` for Primary Minor Vertical; both are read back.
  - `chartex-xml.ts`: each axis is written with `hidden`, its title (`cx:title`) and its major/minor gridlines;
    `readAxes` reads them back.
- **Tests:** `chart-menus.test.ts` (Funnel's menu; Secondary Vertical and the four gridlines), `chartex.test.ts`
  (axes, titles and gridlines round trip), `chart-docx.test.ts` (minor vertical gridlines and a hidden secondary
  axis round trip). 1111 tests pass; the type-check is clean.
- **Checked:** a saved .docx with a Pareto (secondary hidden, axis titles, all gridlines), a column chart with
  minor vertical gridlines and a hidden secondary axis, and a funnel passes the Open XML validator with no errors.
  Drawn in Chrome: the funnel with only its category names, the column chart's minor vertical gridlines, and the
  Pareto with and without its right axis.
- **Open:** not opened in Word. Secondary axis titles (Secondary Horizontal/Vertical under Axis Titles) and the
  Data Labels choices for the chartex kinds were not compared with Word.

### Customize Ribbon round 2: Reset ▾, a main tab's own groups, the user's groups on the single line

- **What was wrong:**
  - Reset put back everything at once.
  - A main tab's own groups were listed greyed and could not be removed or moved.
  - On the single line ribbon, the user's groups sat off the end of the row (portalled into a toolbar that
    clips), and the user's tabs were drawn as classic groups.
- **What changed:**
  - Reset ▾ (`customize-dialog.tsx`), as in Word:
    - Quick Access Toolbar page: Reset only Quick Access Toolbar, Reset all customizations;
    - Customize Ribbon page: Reset only selected Ribbon tab (off for a tab the user made), Reset all
      customizations.
    - The tree's selection moved up into the dialog for this.
  - `ribbon-layout.ts`:
    - `hiddenGroups` and `groupOrder` per main tab; the tab's own groups are named `own:<name>` by their
      `data-group`.
    - `groupKeys` gives the tab's groups in order; groups it does not know yet go at the end.
    - `moveItem` and `newGroup` place groups among the tab's own; `removeItem` removes one of the tab's own.
    - `resetTab` puts a main tab back.
    - All of it is saved, exported and read back.
  - Tree: under a main tab its groups are listed in ribbon order, the tab's own (by caption, from the last classic
    drawing, `tabGroups`) and the user's together; the tab's own can be selected, moved and removed, not renamed.
  - Classic ribbon (`MainTabGroups`): CSS `order` puts the tab's groups in the order given, and removed groups are
    hidden. A MutationObserver keeps this when a group collapses or expands with the width.
  - Single line:
    - `SingleLineBar` reads the tab it is on (`RibbonTabContext`), leaves out removed groups and adds the user's
      groups as line commands (16 px icons, kept on the row before the tab's least used);
    - the user's tabs draw as a single line (`CustomTabLine`);
    - Home's Find and Add-ins line groups carry the classic names, so removing Editing removes Find.
- **Tests:**
  - `ribbon-layout.test.ts`: a new test for moving, removing and resetting a main tab's own groups.
  - `customize-dialog.test.tsx`: the three Reset choices.
  - Full suite: 1107 passing.
- **How checked:**
  - Chrome, classic ribbon:
    - Home's groups listed;
    - Font moved after Paragraph, Editing removed, a group of the user's moved up to after Clipboard;
    - the ribbon shows Clipboard, Quick, Paragraph, Font, Styles, Add-ins.
  - Chrome, single line: Find left out, the user's Save and Bold on the row, and the user's tab as a single line.
- **Open:**
  - The single line has groups of its own, so only removal (where the names match) carries over to it, not the
    order.
  - Built-in groups cannot be renamed, and a removed one comes back only through Reset.
  - "For this document" (a toolbar kept in the .docx, Word's customUI part) is not done.

### Word's text boxes open as text boxes; linked boxes saved as Word's chains

- **What was wrong:** a Word text box (`wps:wsp` with `txBox="1"`) opened as a grey atom showing its text in the
  line, which could not be edited. The app's own text boxes were saved as pictures, so Word could not edit them,
  and linked boxes reached Word as unlinked pictures.
- **What changed:**
  - Reading (`wml-read.ts`): a drawing whose text box holds only paragraphs of text keeps them (`boxParagraphs`);
    a box later in a chain (`wps:linkedTxbx`) gets none. A box holding a table, a picture or a content control
    stays whole, as before.
  - `src/document/docx/word-text-box.ts` (new):
    - `readWordTextBox`: fill, outline (colour, weight, double line, dash), gradient and effects through the
      shape reader (`readShapeLook`, split out of `readWordShape`), margins, Align Text (`anchor`), Text Direction
      (`vert`), Do not wrap, Resize shape to fit text, and the chain (`wps:txbx id`, `wps:linkedTxbx id seq`).
    - `wordTextBoxGraphic`: the app's box as Word's own (`txBox="1"` rectangle, `wps:txbx` or `wps:linkedTxbx`,
      `wps:bodyPr`), when Word draws it the same way; picture or texture fills, text fill/outline/effects, bevel
      and 3-D rotation still go as the picture.
    - `textBoxMark`: the formatting and text a box opened with, to tell on save whether it was changed.
  - Projection (`inlines.ts`): the box opens as a picture carrying the text box, its text as HTML read into it
    on restore (`object-pictures.ts`), at Word's size and place. The first box of a chain gets the whole text and
    flows it on into the others, as in Word.
  - Saving: an unchanged box (same mark, size, place and turn) goes back as Word wrote it, VML fallback and all.
    A changed or new box is written as Word's text box: each line a paragraph, in the box's alignment. Links and
    comment ranges inside are kept as plain text. A chain's text is put in its first box (`chainsAsWord`); the
    others are written as `wps:linkedTxbx`, numbered from 1000 for the app's chains.
  - A floating object goes back to its place among its paragraph's text while the text before it is unchanged
    (`placeFloats` in `project.ts`); before, it moved to the paragraph's start.
  - Text boxes:
    - Align Left, Center, Right and Justify now work on the box's text (TextAlign covers `textBox`);
    - they keep their source run (`docxKey`);
    - DrawingML preset colours (`a:prstClr`, such as Word's black text box outline) are read.
- **Tests:** `word-text-box.test.ts` (4): the attribute reading; Word's f14 box opened, then saved untouched in
  place; an edited box saved as Word's own with its new text and centring, opened again; a chain saved as Word's
  and opened linked.
- **How checked:**
  - Full suite: 1106 passing.
  - Chrome:
    - f14's box opens as a 200 × 80 text box;
    - an app chain saved and reopened flows the same words into each box;
    - the Open XML validator reports 0 errors on the saved file.
- **Open:**
  - A text box holds one paragraph in the app, so Word's paragraphs come in as lines. Only the first paragraph's
    alignment is kept, and paragraph spacing and styles inside are lost once the box is edited.
  - VML-only text boxes (`w:pict`, from Word 2007 and earlier) stay whole.
  - Not opened in Word yet.

### Customize Ribbon: New Tab, New Group, Rename, moving commands, Commands Not in the Ribbon

- **What was wrong:** the Customize Ribbon page only had a check box per main tab. There was no New Tab, New
  Group, Rename or moving, and no "Commands Not in the Ribbon" list.
- **What changed:**
  - `src/document/ribbon-layout.ts` (new): the user's tabs (`CustomTab`, placed after a main tab), groups on main
    tabs (`customGroups`) and names for main tabs (`tabNames`), with pure operations:
    - `newTab` (with a New Group, straight after the selected tab), `newGroup`;
    - `renameItem` (a blank name gives a main tab its own back);
    - `addToGroup` (after the selected command, once a group), `removeItem` (only what the user made);
    - `moveItem`: commands within a group and over its edge into the next group, groups within the tab, the
      user's tabs past the main tabs but never before Home;
    - `tabOrder`, and `readLayout`, which drops bad shapes and commands that are gone.
  - `customize.ts`:
    - the customization holds the layout, saved with the rest;
    - exported as format version 2 (version 1 files still import);
    - a ribbon command's look is kept while a group or the toolbar holds it (`usedLooks`).
  - The Customize Ribbon page (`customize-dialog.tsx`, 720 px wide):
    - "Choose commands from" with "Commands Not in the Ribbon" (the toolbar's commands on no tab; also on the
      Quick Access Toolbar page);
    - Add and Remove;
    - a tree of tabs with show check boxes, expanding to the tab's own groups (greyed, read from the ribbon) and
      the user's groups and commands, marked "(Custom)" as in Word;
    - New Tab, New Group, Rename… (an inline Display name box: Enter keeps, Esc gives up) and Move Up/Down.
  - `word-dialog.tsx`: the dialog frame leaves Esc to an element marked `data-own-escape`.
  - Ribbon:
    - The tabs follow `tabOrder` with the names given.
    - The user's tabs are drawn by `custom-groups.tsx`; groups on a main tab are portalled to the end of that
      tab's toolbar.
    - A ribbon command in a user's group presses the ribbon's own button, as the toolbar does.
    - The quick commands run as they do on the toolbar.
    - `ribbon-commands.ts` leaves the copies (`data-group="custom:…"`) out of `ribbonCommandAt` and `buttonFor`,
      so a copy never presses itself.
- **Tests:** 1102 in all.
  - `ribbon-layout.test.ts` (new, 5): order, rename, add, the moves, remove, read and export.
  - `customize-dialog.test.tsx`: New Tab, Add from Commands Not in the Ribbon, Rename with Esc and Enter, kept on
    OK; the check box test now uses "Show Review".
  - `customize.test.ts`: version 2.
- **How checked (headless Chrome):**
  - Commands Not in the Ribbon lists New, Open, Save, Save As, Print, Undo, Redo, Ask AI.
  - A new tab after Insert with Bold (from Home) and Save, renamed "My Tools"; Bold there bolds the selection.
  - A new group on Home with Print, at Home's end.
  - Review renamed "Check"; the tab row reads Home | Insert | My Tools | Design | Layout | References | Check |
    View | Help | AI Tools.
  - Reopening shows the tree.
  - Esc in Rename keeps the dialog open; a second Esc closes it.
- **Open:**
  - "For this document".
  - Moving or hiding a main tab's own groups.
  - "Reset only selected Ribbon tab".
  - Custom groups in the single line ribbon are drawn as classic groups.
  - Not checked in the desktop app.

### Filled Map: US states, diverging colours, values as text, Best Fit labels

- **What was wrong:**
  - Filled Map drew countries only.
  - The colour scale had two colours only.
  - A value typed as text became 0.
  - Map labels were None or Show all; Word also has Best Fit.
- **What changed:**
  - `chart-map.ts`:
    - The US states (`us-atlas` states-10m, the 50 states and DC) load with the countries, in their own build chunk
      (114 kB).
    - `matchState` matches a state's name, its postal code ("TX") or "Washington DC".
    - The map draws states when more categories name a state than a country, as Word picks the data's level
      (Georgia is then the state).
    - The new Albers projection (`geoAlbersUsa`, Alaska and Hawaii moved in) is Automatic for states, which show
      the whole country unless Only regions with data is chosen.
    - Each region's drawn size is returned for Best Fit.
  - `chart-spec.ts`:
    - `ChartSeries.texts` holds values typed as text.
    - `mapDiverging`, `mapMidpoint`, and `mapColors.mid` (default `#ffeb84`); `mapColorOf`, `mapMidpoint` and
      `mapTextValues`.
    - The painter colours text values one colour per different text, from the chart's colours, with a legend of
      swatches in place of the scale.
    - The diverging scale goes through the Midpoint colour at the midpoint (halfway unless set), with a third
      gradient stop in the legend.
    - Best Fit writes a label only where it fits inside the region's bounds.
  - `chart-sheet.ts`: `ChartSheet.texts`. `gridToSheet` keeps cells that are not numbers, `sheetToGrid` shows them
    again, and `specToSheet`/`withSheet` carry them, so text typed in Edit Data stays.
  - Format pane Series Options:
    - Albers in Map projection; Best Fit only in Map labels;
    - Series Color Sequential (2-color) or Diverging (3-color), with Midpoint colour and Midpoint value (Auto);
    - a note in place of the colours when the values are text.
  - `chartex-xml.ts` reads Word's map:
    - `cx:valueColors` (min, mid, max) and `cx:valueColorPositions count="3"` with the midpoint as a number or a
      percentage;
    - `strDim type="colorStr"` text values;
    - `regionLabelLayout bestFitOnly`.
- **Tests:** 1096 in all.
  - `chart-map.test.ts`: states and Albers, the diverging colours (and the gradient stop), text colours and
    legend, the sheet round trip, Best Fit against Show all.
  - `chartex.test.ts`: reading Word's diverging colours, midpoint, text values and Best Fit.
- **How checked:**
  - Headless Chrome: seven states on a diverging scale with Best Fit names, Alaska and Hawaii under the others;
    the same as West/South/Northeast/Midwest text values with a bottom legend of swatches; the pane shows the
    category note.
  - Open XML SDK validator: 0 errors on a saved text-valued state map (saved as its picture).
- **Open:**
  - Word's percentage midpoint is read as 0–1 or 0–100, as the format's scale was not checked against a file
    from Word.
  - No counties, provinces or other countries' regions.
  - The text values and diverging scale go to Word only inside the picture's own copy of the chart.

### Charts: what Word's 2016 kinds offer, Waterfall colours in the fallback, 3-D pie Height

- **What was wrong:**
  - Add Chart Element and Chart Elements (+) offered Error Bars, Data Table and Trendline on Histogram, Waterfall,
    Funnel, Box & Whisker, Treemap, Sunburst and Map, which Word does not.
  - Treemap and Sunburst also offered Axes, Axis Titles and Gridlines.
  - The Format pane offered Trendline and Plot on secondary axis on them.
  - A Waterfall point's own colour was only in the chartex part: the ordinary chart other programs show drew
    the bar in its series colour.
  - 3-D pie had no Height.
- **What changed:**
  - `chart-spec.ts`: `chartHasAxes` (no axes on pie, doughnut, map, treemap or sunburst; `chartParts` uses it) and
    `isStatisticChart` (Word's 2016 kinds and the map).
  - `chart-menus.tsx` `chartElements` disables Axes, Axis Titles and Gridlines without axes, and Error Bars, Data
    Table and Trendline on those kinds.
  - `chart-format-pane.tsx` hides Trendline and the secondary axis there.
  - `chart-xml.ts`: the stacked-column Waterfall writes a `c:dPt` for each bar with its point's own fill (from
    `pointColumns`).
  - 3-D pie Height (% of base) is the rim's thickness:
    - drawn by `pie3d`;
    - written as `c:hPercent` between `rotX` and `rotY`, and read back;
    - in the 3-D Rotation section, with no Autoscale (a pie's axes are never at right angles).
- **Tests:** 1092 in all.
  - `chart-menus.test.ts` (new): what Add Chart Element offers per kind.
  - Fallback `c:dPt` in `chartex.test.ts`.
  - Pie `hPercent` write/read in `chart-docx.test.ts`.
  - Rim thickness against the radius in `chart-spec.test.ts`.
- **How checked:**
  - Headless Chrome: a Treemap's Add Chart Element greys out Axes, Axis Titles, Data Table, Gridlines and every
    line element; a 3-D pie's Height field set to 250% draws a thicker rim.
  - Open XML SDK validator: 0 errors on a saved 3-D pie at 250% and a Waterfall with a coloured point.
- **Open:** not compared with Word's own menus per kind (Funnel's single axis, Histogram's gridline choices).

### Linked text boxes: deleting, copying, the right-click menu and undo

- **What was wrong:** deleting a box in the middle of a chain lost the text it held. A copied box was pasted still
  in its chain, so two boxes claimed the same place. Create Link was only on the ribbon. Typing that a flow carried
  into the next box undid in two steps, as history only groups typing next to the last.
- **What changed (`src/editor/text-box-link.ts`):**
  - `keepDeletedText`, run from the `TextBoxFlow` plugin's `appendTransaction` when a step deletes a whole linked box.
    The deleted box's text goes to the end of the box before it in what is left of the chain, or to the start of
    the first box left when none is before. A chain left with one box is unlinked. The flow then spreads the text
    again. Moving a box (deleted and put back with the same place) changes nothing. Undo and redo are left alone,
    as they bring their own steps back.
  - `unlinkSlice` in `transformPasted`: a pasted box stands alone. A box dragged within the document keeps its link.
  - One undo step for typing that crosses boxes. The plugin state notes when a chain's text was last typed or
    flowed. Typing in a chain within 500 ms of that joins the same undo step, via `appendedTransaction` set in
    `filterTransaction`. `asFlow` (exported for the tests) marks a flow.
  - Right-click menu on a text box (`object-context-menu.tsx`): "Create Text Box Link", or "Break Forward Link"
    when the box passes its text on, as in Word.
- **Tests:** three in `text-box-link.test.ts` (1091 in all):
  - deleting the middle box and then the first;
  - a copied box's attributes;
  - the crossing undo, which fails without the grouping.
- **How checked:** headless Chrome, three boxes linked from the right-click menu:
  - typing ran into the second box and undid in one Ctrl+Z, and redo brought it back;
  - deleting the middle box kept its text, and undo brought the box back;
  - a pasted copy was unlinked.
- **Open:** Word's own linked boxes (`wps:linkedTxbx`) are not read, as Word's text boxes open as shapes with
  text, not as the app's text boxes.

### Map charts: Filled Map

- **Missing:** Insert Chart had no Map. A Word document's map chart (`cx:regionMap`) opened only as its fallback
  picture.
- **Changed:**
  - **Map → Filled Map** in Insert Chart and Change Chart Type, in Word's place (after X Y). The sample is sales by
    country.
  - **Drawing.** Each category names a country, matched by its own name or a common other one (USA, UK, Czech
    Republic, DR Congo, Ivory Coast, with or without a leading "the", case, accents or punctuation).
    - Countries are coloured by value from the Minimum colour to the Maximum: unset, a pale and the full series
      colour.
    - The countries around them are drawn in grey, and the legend is the colour scale with the lowest and highest
      values (vertical at the side, horizontal above or below).
    - Data labels put the value on each country, and Map labels the name.
    - Each country is a point: it can be picked and filled on its own.
    - Names that match no country are left out.
  - **Options** (Format Data Series → Series Options):
    - Map projection: Automatic, which is Miller for the whole world and Mercator for a part; Mercator; Miller;
      Robinson.
    - Map area: Automatic or Only regions with data (fitted to the countries with data), or World (without
      Antarctica unless it has data).
    - Map labels: None or Show all.
    - Series Color: Minimum and Maximum.
    - The pane shows no trendline and no secondary axis for a map, and Chart Elements shows no axes.
  - **Outlines:** Natural Earth's countries at 1:110m, from the `world-atlas` package (177 countries), turned into
    shapes with `topojson-client` and projected with `d3-geo` (all ISC; the data is public domain).
    - The outlines are a separate 108 KB file (40 KB gzipped), loaded the first time a map is drawn. Until then the
      chart shows "Loading map…", and every map on the page and in the gallery is drawn again once they arrive
      (`onMapCountries`).
  - **.docx:**
    - A map is saved as its picture, carrying the chart, and opens as the map again. Word's own map chart needs
      Bing's geography data in the file.
    - Word's map charts are read: data, projection, area (`viewedRegionType`) and labels. An unchanged one goes
      back to Word as it came.
  - Files: `src/editor/chart-map.ts` (outlines, name matching, projections, `drawMap`), `filledMap` and
    `mapColors` in `src/editor/chart-spec.ts`, `src/document/docx/chartex-xml.ts`, `src/document/docx/inlines.ts`,
    `MapOptions` in `src/components/chart-format-pane.tsx`.
- **Tests:**
  - `chart-map.test.ts`: "Loading map…" then the drawing; a point per country; the scale; colours along it; a
    point's own fill; name matching; unmatched names; area; each projection.
  - `chartex.test.ts`: Word's `regionMap` read with its options; a map saved as a picture and reopened as the
    same chart.
  - `chart-spec.test.ts`: every variant now includes the map. All 1088 tests pass.
- **Checked:**
  - In Chrome, Insert Chart → Map showed the Filled Map preview, and OK inserted it.
  - Format Data Series set Robinson, World and Show all, and the names appeared on the countries. The part list
    named each country.
  - The production build puts the outlines in their own chunk. The Open XML validator reports 0 errors on a
    saved map.
- **Open:**
  - No states, provinces or postal codes: countries only.
  - No Albers projection.
  - No category (text) values: values are numbers.
  - No Diverging (3-color) scale.
  - No Best Fit labels.
  - Small countries are missing at 1:110m.
  - Word sees a picture, not its own map chart.

### Customize the Ribbon and Quick Access Toolbar: Import/Export

- **Missing:** Word's Import/Export was not in the dialog. The desktop app could not write a settings file:
  `write_document` takes document types only.
- **Changed:**
  - The dialog has an **Import/Export ▾** button beside Reset, with Word's two items.
  - **Export all customizations** saves the toolbar, the tab choices, the toolbar position and labels, and the
    ribbon buttons on the toolbar to `Inkspire Customizations.json`, marked as one (`exportCustomization`).
  - **Import customization file** reads such a file through the same checks as a saved arrangement. Unknown
    commands are dropped (`importCustomization`), and another JSON file is refused with a note. What is imported
    fills the dialog; OK keeps it and Cancel does not, so nothing changes behind the user's back.
  - Desktop app: two new Rust commands, `read_settings_file` and `write_settings_file`. Their path check
    (`assert_settings_path`) allows only an absolute `.json` path without `..`. Reads stop at 4 MB, and writes go
    beside the file first, then rename, as documents do. The document commands are unchanged.
  - Browser: export downloads the file, and import uses the file picker (`saveSettingsFile`, `openSettingsFile`
    in `src/lib/file-io.ts`).
  - Escape on a menu opened from a dialog now closes the menu, not the dialog (`word-dialog.tsx`).
- **Tests:**
  - `customize.test.ts`: round trip, other JSON refused, unknown commands dropped.
  - `customize-dialog.test.tsx`: export, import kept only on OK, a wrong file noted.
  - Rust: `settings_files_are_json_only`.
- **Checked in Chrome:** Export downloaded the file with the toolbar's commands. Importing an edited copy showed
  Undo, Redo, a separator and Print in the dialog, and OK hid the Review tab as the file said. All 1084 tests
  pass, and the Rust test passes.
- **Open:**
  - Not tried in the desktop app (the native file dialogs and the new commands).
  - The file is the app's own JSON, not Word's `.exportedUI`.

### Text boxes: Create Link and Break Link

- **Missing:** Shape Format → Text → Create Link was always greyed out. Text could not flow from one text box to
  another.
- **Changed:**
  - **Create Link** (enabled on a text box) gives the pointer a link cursor. The next click on an empty text box
    in no chain links it; Escape or a click elsewhere gives up. As in Word, the target must be empty and unlinked,
    and a box whose height followed its text keeps the height it had.
  - On a box that passes its text on, the button is **Break Link** (with its own icon). That box keeps the text
    from the boxes after it, clipped. Those boxes are emptied and stay linked to each other if two or more are left.
  - **Flow:** each box holds the share of the chain's text that fits in it, so text is typed and selected where
    it is seen. After every change, and when fonts load or the window resizes, the chain is flowed again: text
    that no longer fits moves on, and text that fits again comes back.
    - The break falls at the start of a word, found by halving with an off-screen probe drawn like the box.
    - The cursor goes with the text it was in.
    - The last box clips the rest (`overflow: clip`, so it does not scroll to the caret).
    - Each reflow joins the change that caused it in the undo history (`appendedTransaction`), so undo and redo
      never show a half-flowed chain.
  - Files: `src/editor/text-box-link.ts` (chains, `canLinkTo`, `linkTextBoxes`, `breakTextBoxLink`,
    `flowBreaks`, `flowChain`, the `TextBoxFlow` extension and `startLinking`); `linkId`/`linkSeq` on the text box
    in `src/editor/objects.ts`; the ribbon in `src/components/ribbon/shape-format-tab.tsx`.
- **Tests:** `text-box-link.test.ts`:
  - which boxes can be linked, and the attributes and heights set;
  - breaks at word starts, a box that grows, a word longer than a box;
  - text and cursor moved, nothing to do when already flowed, text coming back;
  - undo of typing together with its flow;
  - Break Link.
- **Checked in Chrome:**
  - Two 180×90 boxes: Create Link, then a click on the second, linked them, and the button became Break Link.
  - Typing past the first box carried the text and the cursor into the second. The second clipped the end and
    showed its start.
  - Deleting text from the first box pulled text back.
  - Undo stepped back through the typing, the link and the first typing; redo replayed them.
  - Break Link put all the text in the first box.
  - All 1082 tests pass.
- **Open:**
  - Undo takes typing back in two steps when the cursor crossed into the next box.
  - Deleting a box in the middle of a chain loses its share of the text.
  - A copied box keeps its chain.
  - Word's own linked text boxes (`wps:linkedTxbx`) are not read. The app's text boxes go to Word as pictures,
    each with its share of the text, and reopen linked from the app's copy (not checked in a saved file).
  - Create Link is not on the right-click menu.

### 3-D charts: Height (% of base) and Autoscale

- **Missing:** a 3-D chart's Height could not be set, and Word's `c:hPercent` was lost on opening.
- **Changed:** Format Chart Area / Plot Area → 3-D Rotation adds Autoscale and Height (% of base), 5–500%.
  - They behave as in Word: Autoscale can be used only with Right Angle Axes, and Height is greyed while
    Autoscale is on. Unchecking Autoscale starts at 100%.
  - The chart's front is drawn as tall as that share of its width, centred in the room there is. If it would be
    taller than the room, it is drawn narrower instead. Reset clears Height too.
  - Saved as `c:hPercent` between `c:rotX` and `c:rotY` (none is Autoscale) and read back, except for 3-D pie.
  - `heightPercent` and `chartView3d(...).height` in `src/editor/chart-spec.ts`; `src/document/docx/chart-xml.ts`;
    `src/components/chart-format-pane.tsx`. `NumberField` and the pane's `Check` take `disabled`.
- **Tests:**
  - `chart-spec.test.ts`: Height clamped; a low Height draws a flatter front; too tall draws narrower.
  - `chart-docx.test.ts`: `hPercent` written in place, read back, and absent for Autoscale.
- **Checked:**
  - In Chrome, on a 3-D Clustered Column: Autoscale was on with Height greyed. Unchecking it and typing 40 set
    it. Turning off Right Angle Axes greyed Autoscale and left Height on.
  - The Open XML validator reports 0 errors. All tests pass.
- **Open:**
  - 3-D pie has no Height (Word's thickness).
  - How tall Word draws a given Height was not compared in Word.

### Edit Points: the box grows while dragging

- **Wrong:** while a point, curve handle or segment was being dragged, the outline was drawn outside the shape's
  old box. The box, its handles and the text around it only caught up on release.
- **Changed:** each move writes the shape with its box fitted to the outline, as on release, so the box grows and
  shrinks while dragging (a floating shape's corner moves too, so the point stays under the pointer). These moves
  are not undo steps. On release the shape is put back as it was and the whole drag is written as one step. The
  drag is measured in the box it started in (`press`, `preview`, `release` and `fitted` in
  `src/editor/edit-points.ts`).
- **Tests:** `edit-points.test.ts`: a point dragged 50 then 60 pixels out of a 100-pixel box makes it 150 tall
  during the drag and 160 after, Edit Points stays on, and one undo gives back the shape as it was.
- **Checked in Chrome:** a floating triangle's top point dragged 70 pixels up grew the box to 160 then 170 pixels
  during and after the drag, the point under the pointer; one Ctrl+Z restored it. All 1076 tests pass.
- **Open:** an inline shape grows down from its line, as Word's does, so the dragged point is not under the
  pointer while it grows.

### Waterfall Set as total, Box & Whisker options, colours in Word's chartex charts

- **Missing:**
  - A Waterfall point could not be set as a total; the app always added its own total after the last point, and
    Word's totals in the middle of a chart were dropped (only a last one was understood).
  - Waterfall bars could not be picked or coloured one by one, and a bar below or across zero was drawn from zero.
  - Box & Whisker had no Series Options: inner points, outlier points, mean markers and mean line were fixed, and
    quartiles were always exclusive.
  - The chartex part had no colours, so Word drew a Waterfall in its theme colours, not green and red.
- **Changed:**
  - `waterfallTotals` on the chart: each point set as total stands from zero to its value, and the running total
    goes on from it. A chart from before has none set and keeps its added total. Setting one on such a chart
    first makes that total a row of its own, so the chart looks the same (`setWaterfallTotal`). The Waterfall
    sample now has its Total as a row set as total, as Word's does.
  - A Waterfall's bars are its points (`pointColumns` on the drawn chart). Click one: Format Point shows "Set as
    total", and its Fill colours that bar. Bars below zero hang from their top, and one across zero is drawn as a
    piece each side (two more series in the drawn chart, only when needed).
  - Format Data Series on a Box & Whisker: Show inner points, outlier points, mean markers, mean line, and
    Inclusive or Exclusive median (`box`, `boxOptions`; `boxStats` takes the method and returns the inner
    points). The mean line joins each series' means.
  - chartex: totals written as `cx:subtotals` and read back (all of them, the rows kept). Box options as
    `cx:visibility` and `cx:statistics quartileMethod`, read back where they differ from Word's. A series' fill as
    `cx:spPr`. A Waterfall's points each get a `cx:dataPt` with the colour the app draws (green, red, grey, or the
    point's own); on reading, only colours other than those come back. Hidden series and rows are left out and
    the colour keys move with them (`chartExData`).
  - Opening: a chart from before Set as total still opens as the app's own chart (its data is compared with
    `chartExData` too), in `src/document/docx/inlines.ts`.
  - Files: `src/editor/chart-spec.ts`, `src/editor/chart-expand.ts`, `src/document/docx/chartex-xml.ts`,
    `src/components/chart-format-pane.tsx`.
- **Tests:** `chart-expand.test.ts` (totals in the running total, below and across zero, Set as total on an old
  chart, bars as points with their own fill, inclusive quartiles, inner points, each Box option drawn);
  `chartex.test.ts` (totals, dataPt colours, Box options and series colour written and read back, colour keys
  after a hidden series). All 1075 tests pass.
- **Checked:** in Chrome, clicking the Waterfall's "Returns" bar selected Point "Returns"; Set as total drew it
  from zero (−15) and the bars after it floated from −15 across zero. Box & Whisker with inner points, mean line
  and inclusive median drew them. The Open XML validator reports 0 errors on a document with these charts, and
  LibreOffice draws the fallbacks.
- **Open:** the fallback chart has no per-point colours. Word itself was not used to look at the result. Data
  labels on a Waterfall bar across zero label its two pieces.

### Edit Points: drag the outline to bend it

- **Missing:** only a segment's curve handles could bend it; Word also lets the line or curve itself be dragged.
  A plain press on the outline did nothing in Edit Points.
- **Changed:** dragging the outline bends that line or curve. The point grabbed follows the pointer, and both
  handles move to make it so, the nearer one more. A straight line, or a close's line, becomes a curve first.
  Ctrl+click still adds a point, and the outline's cursor is now the move cursor (`bendSegment` in
  `src/editor/shape-points.ts`; `onOutlineDown` in `src/editor/edit-points.ts`).
- **Tests:** `shape-points.test.ts`: a line bent through the dragged point with its ends in place; a curve
  grabbed a quarter of the way along; a close's line made a curve of its own.
- **Checked in Chrome:** dragging a rectangle's bottom edge 40 pixels down bent it into a curve, the box grew to
  fit, and Edit Points stayed on. All tests pass.

### Pie of Pie "Other" label and Gap Width; 3-D Depth, Right Angle Axes and Perspective

- **Missing:**
  - Pie of Pie's Other slice had no category name in its label.
  - The gap between the two plots was fixed.
  - A 3-D chart's Depth, Right Angle Axes and Perspective could not be set, and Word's values were lost on
    opening.
- **Changed:**
  - Other's label reads "Other", as in Word.
  - Gap Width (0–500%, 100 unset) in Format Data Series moves the second plot out. The two plots are now laid out
    together and centred (`ofPieGap`). It is saved as `c:gapWidth` and read back.
  - Format Chart Area / Plot Area → 3-D Rotation adds Right Angle Axes, Perspective (shown when the axes are not
    at right angles, with a note that it is drawn here without perspective) and Depth (% of base), which is
    drawn. Reset clears them too.
  - Word's own view is the default (`chartView3d`): right-angle axes except for "deep" charts and 3-D Line,
    perspective 15°, depth 100%. Saved in `c:view3D` (`depthPercent`, `rAngAx`, `perspective` in half degrees)
    and read back only where they differ.
- **Tests:**
  - `chart-spec.test.ts`: the Other label; the gap moves the second plot; view defaults and limits; Depth draws
    deeper.
  - `chart-docx.test.ts`: the view written and read back, defaults left unset, the gap round trip.
  - All tests pass.
- **Checked:**
  - Chrome: Depth 200 and Right Angle Axes from the pane (Perspective hides), and Gap Width 300 on a Bar of Pie.
  - Open XML SDK validator: 0 errors on a document with the new view settings, of-pie splits and gaps.
- **Still open:**
  - Perspective is not drawn.
  - Height (% of base) and Autoscale are not offered.

### Word's own chartex charts for Histogram, Pareto, Waterfall, Funnel, Box & Whisker, Treemap and Sunburst; Pareto

- **Wrong:**
  - These were saved only as the ordinary chart they look like (columns, stacked bars), so Word showed a plain
    column or bar chart, without its bins, quartiles or levels.
  - Word's own charts of these kinds did not open as charts: the reader skipped the `mc:Choice` that holds them.
  - There was no Pareto chart.
- **Changed:**
  - **Saving:** a chart of these kinds is saved as Word's chartex chart (`/word/charts/chartExN.xml`, its own
    relationship and content type, and a workbook with the data as typed). It sits in an `mc:AlternateContent`
    (`Requires="cx1"`, or `"cx2"` for Funnel) whose Fallback is the ordinary chart we wrote before, so LibreOffice
    and older Word still show it.
  - **What the chartex part holds:**
    - Histogram bins: aggregation for By Category; binning with `binSize` or `binCount` and the underflow and
      overflow limits.
    - Pareto: a `paretoLine` series on a percentage axis.
    - Waterfall: the total the app draws, as a last point marked as a subtotal.
    - Box & Whisker: exclusive quartiles. Treemap and Sunburst: their levels, innermost first.
    - Title, legend and data labels.
  - **Opening:** `cx1` and `cx2` are understood, so Word's chart is read from the chartex part (`readChartEx`). The
    app's own copy still wins while the data is unchanged. A Map is not read.
  - **Pareto:** a new variant under Histogram (Insert Chart, Change Chart Type). Bars run from the largest down,
    with a line of the running share on a 0–100% axis; Word's sample is binned by category.
  - Files: `src/document/docx/chartex-xml.ts` (new); `inlines.ts` (save and open); `mce.ts`; `chart-xml.ts`
    (the workbook can hold the raw data with level columns, and the fallback Pareto has a 0–100% second axis);
    `chart-spec.ts` and `chart-expand.ts` (Pareto).
- **Tests:**
  - `chartex.test.ts` (new): each kind written and read back as the same variant with the same data; each kind's
    layout; every bin setting; a chart as Word writes it (rich title, `auto` limits, no workbook; a Map read as
    nothing); the AlternateContent, relationship, content type and raw workbook in a saved document.
  - Opening its own charts as they were, and a file with the app's copy taken out, read from the chartex part.
  - `mce.test.ts` now expects the chartex Choice to be read rather than its fallback.
  - All tests pass.
- **Checked:**
  - Open XML SDK validator (Microsoft 365 schema): 0 errors on a document with every kind and bin setting. The
    first run found `binCount` and `axisId` written with a `val` attribute where the schema wants element text;
    fixed.
  - LibreOffice opens all of them from the fallback.
  - Chrome: Pareto in Insert Chart and drawn in the document.
- **Still open:**
  - Not opened in Word yet.
  - Fill colours and fonts are left to Word's chartex style (a Waterfall's green and red are not written).
  - A Waterfall's other "set as total" points are not read. Box & Whisker's mean line, inner points and
    quartile method are not options in the app.
  - Region Map is not read.

### Histogram bins, and Pie of Pie / Bar of Pie split by value, percentage or custom points

- **Missing:**
  - A histogram had fixed automatic bins: no bin width, number of bins, overflow or underflow bin, and no By
    Category. Its automatic count used Sturges' rule, where Word uses Scott's.
  - Pie of Pie and Bar of Pie split only by position and could not change the second plot's size.
  - Found while doing this: with a blank value, Histogram, Waterfall and Funnel paired values with the wrong
    categories, because the blank's category was not left out with it.
- **Changed:**
  - Format Axis on a histogram has Word's Bins section: By Category, Automatic, Bin width, Number of bins, and an
    Overflow and Underflow bin with their values. The boxes show the width and count in use.
  - Automatic is Scott's rule, as in Word. Each bin takes the values above its start up to its end, the first its
    start too; the overflow bin is labelled ">x" and the underflow bin "≤x". At most 500 bins are drawn.
    (`histogramBins`, `scottWidth`, `histogramValues` in `src/editor/chart-expand.ts`; `bins` on the chart.)
  - Format Data Series on Pie of Pie and Bar of Pie has Split Series By (Position, Value, Percentage value,
    Custom). Position has "Values in second plot", Value and Percentage have "Values less than", and Custom has
    "Point belongs to" on a clicked slice; Custom starts from the current split. Also Second Plot Size (5–200%).
    "Angle of first slice" is hidden there, as Word hides it.
  - The second plot takes the points in their own order wherever they sit. With nothing to put in it, the pie is
    drawn whole. (`ofPieSecond`, `ofPieThreshold`, `ofPieSize` in `src/editor/chart-spec.ts`.)
  - Saved as Word's `splitType` val, percent or cust, with `splitPos` or `custSplit`/`secondPiePt`, and
    `secondPieSize`; read back the same (`src/document/docx/chart-xml.ts`).
  - `numbers()` in `chart-expand.ts` keeps each value with its own category.
- **Tests:**
  - `chart-expand.test.ts`: Scott's rule, bin width, number of bins, overflow and underflow, By Category, the
    500-bin cap, and categories kept in step with blank values.
  - `chart-spec.test.ts`: each split mode, drawing by value, a pie drawn whole, and the second plot's size.
  - `chart-docx.test.ts`: the value, percentage and custom splits and the plot size written and read back.
  - All tests pass.
- **Checked in Chrome:**
  - Histogram: Number of bins 5 gave five bins of 3.9, and Overflow bin added ">23.5".
  - Bar of Pie: Values less than 2 put the two small quarters in the bar. Custom kept them, and a clicked slice
    went to the second plot with "Point belongs to". Second Plot Size 120% grew the bar.
- **Still open:**
  - Other's data label has no category name, where Word writes "Other".
  - Word's "auto" split opens as a split by position.
  - A histogram is still saved as a column chart (no `chartex`), so Word does not see its bin settings.
  - No Pareto chart.
  - Gap Width between the two plots is fixed.

### Edit Points: curve handles and Word's point and segment menus

- **Missing:** Edit Points could only move, add and delete points. There were no curve handles, no Smooth,
  Straight or Corner points, and no way to open or close a path or change a segment.
- **Changed:**
  - Clicking a point picks it and shows its curve handles, on lines out from the point. Dragging one bends the
    curve. A Smooth point's other handle turns to stay opposite at the same length, a Straight point's turns and
    keeps its own length, and a Corner point's stays put.
  - Right-clicking a point gives Delete Point, Open Path, Close Path, Smooth Point, Straight Point, Corner Point
    and Exit Edit Points. Smooth and Straight make the lines either side into curves, with the handles set along
    the way from the point before to the point after.
  - Right-clicking the outline gives Add Point, Delete Segment, Open Path (cut where clicked), Close Path,
    Straight Segment, Curved Segment and Exit Edit Points.
  - A point's kind is read from how its handles lie; one set from the menu is remembered while editing, so a
    Corner point whose handles happen to be in line still moves them apart.
  - Escape with the menu open closes only the menu.
  - Model: `src/editor/shape-points.ts` (`nearestSegment`, `startOf`, `figureOf`, `handlesAt`, `pointKind`,
    `moveHandle`, `setSegmentKind`, `setPointKind`, `openPath`, `closePath`, `deleteSegment`). Overlay:
    `src/editor/edit-points.ts`.
  - The ribbon's right-click menu moved into `src/components/command-menu.tsx` (`openCommandMenu`), so Edit
    Points can open it too.
- **Tests:** `shape-points.test.ts`: kinds read from handles; dragging handles for each kind; making a corner
  Smooth, including a closed figure's first point; straight and curved segments, including the close's line;
  opening and closing paths; deleting segments from closed and open paths.
- **Checked in Chrome:**
  - A rectangle's corner made Smooth. Dragging its handle moved the other one opposite, and Corner Point let one
    move alone.
  - On the outline: Curved Segment, Delete Segment (the path opened there) and Close Path.
  - Escape on the menu left Edit Points on, and Exit Edit Points ended it.
  - The Quick Access Toolbar's right-click menu still works.
  - All tests pass.
- **Still open:**
  - A segment cannot be dragged to bend it; only its handles can.
  - Point kinds are not saved: Word's file has no place for them, so they are read from the handles on opening.
  - Open paths are still filled, as Word fills them.

### 3-D Rotation for 3-D charts

- **Missing:** a 3-D chart was always drawn and saved at Word's default view (X 15°, Y 20°; a 3-D pie X 30°). A
  turned chart from Word opened at the default view and was saved back at it.
- **Changed:** `rotX` and `rotY` on the chart (`chartRotation` in `src/editor/chart-spec.ts` gives Word's view
  when they are unset, and keeps them in Word's ranges).
  - Drawing: a cartesian chart's depth follows the rotation, scaled from Word's view (Y sets how far the walls go
    to the side, X how far up). A pie flattens and thickens towards X 0° and is a circle at 90°; Y turns it.
  - Saving: `c:view3D` carries the chart's own `rotX`/`rotY`; reading keeps them only where they differ from
    Word's view (`src/document/docx/chart-xml.ts`).
  - Format Chart Area / Plot Area → Options has a 3-D Rotation section (X Rotation, Y Rotation, Reset) on 3-D
    charts (`src/components/chart-format-pane.tsx`).
  - Change Chart Type keeps the rotation for another 3-D chart of the same kind; a pie's view is not a column's.
- **Tests:** `chart-spec.test.ts` (defaults, ranges, drawing straight on and from above, Change Chart Type),
  `chart-docx.test.ts` (written into `view3D`, read back, Word's view left unset). All tests pass.
- **Checked in Chrome:** 3-D Column, Clustered Column, Area and Pie drawn at several rotations; X 40 / Y 60 typed
  in the pane turned the chart and was stored; Reset went back to 15 / 20.
- **Still open:** a view from below (X under 0°) or from the left (Y past 180°) is drawn straight on, since the
  walls are only drawn going back up to the right. No Perspective, Right Angle Axes, Depth or Height settings.
  Not opened in Word or LibreOffice.

### Edit Points: the box fits the outline

- **Wrong:** a point dragged outside a shape's box was drawn outside it, and a shape whose outline was pulled in
  kept its old box.
- **Changed:** after each change in Edit Points, the box is fitted to the outline as Word fits it
  (`fitPoints` and `pathBounds` in `src/editor/shape-points.ts`, used by the overlay's commit).
  - Curves are measured by how far they reach, not by their control points.
  - The points are spread over the new box, and the shape takes the new width and height.
  - A floating shape's corner (`x`, and `y` or `dy` by how it is anchored) moves so the points that were not
    dragged stay where they were on the page, whatever the shape's turn and flips. A position set by an
    alignment is left alone. An inline shape grows where it sits in the text.
  - A straight line keeps its box across it.
- **Tests:** `shape-points.test.ts`: no change when it fits; growing; shrinking; points that were not dragged stay
  put under three turns and flips; curve reach; a straight line.
- **Checked in Chrome:** dragging a triangle's top point up out of the box grew the shape from 72 to 92 pixels
  tall, with the outline filling it. Add, delete and undo still work. All tests pass.
- **Still open:** while dragging, the preview still draws outside the old box until the drag ends (done later the
  same day: the box grows while dragging).

### Edit Points: the resize and rotate handles step aside

- **Wrong:** while a shape's points were edited, its resize, rotate and move handles stayed on top of the point
  handles. A corner point sat under a resize handle and was hard to grab.
- **Changed:** the shape being edited is marked (`data-editing-points`, set by the Edit Points overlay in
  `src/editor/edit-points.ts`), and CSS hides its handles until Edit Points ends, as Word does.
- **Checked in Chrome:** none of the 9 handles show while editing a triangle's points, and all 9 are back after
  Escape. Drag, add, delete and undo still work. Dark mode was checked for this session's new UI (the toolbar below
  the ribbon, its right-click menu, Change Chart Type, Edit Points).

### Chart thumbnails read like Word's

- **Wrong:** the small chart pictures crammed the chart's text into a few pixels and squeezed its plot. This hit
  the Insert tab's Chart menu, the Chart Styles and Quick Layout galleries, and the Insert Chart and Change Chart
  Type tiles. They looked like smudges.
- **Changed** (`ChartThumb` in `chart-menus.tsx`):
  - A thumbnail is drawn as a chart at least 320 wide and shrunk to fit, so text and plot keep their share.
  - Under 140 pixels, each piece of text is drawn as a faint bar where it sits, as Word's gallery thumbnails do
    (`textAsBars`). The title, legend and labels still show where a layout puts them.
- **Tests:** `chart-thumb.test.ts` (bars placed by anchor, part, colour and turn kept; no text left in a drawn chart).
- **Checked in Chrome** (at 2× zoom): the Chart menu, the Insert Chart tiles, Chart Styles and Quick Layout. All 1035
  tests pass.

### Chart templates: Save as Template… and Templates in Insert Chart

- **Missing:** Word's chart templates. You could not keep a chart's type and look to use again.
- **Changed:**
  - **Save as Template…** on a chart's right-click menu: asks for a name and keeps the chart's type, elements, style
    and formatting under it. A template of the same name is replaced (`src/editor/chart-templates.ts`).
  - **Templates** in Insert Chart and Change Chart Type, after Recent. It shows each template drawn as it would
    come out, and has Delete Template. With none saved it says how to make one.
    - Inserting a template brings the data it was saved with (`insertFigure` now takes a chart's spec).
    - Applying one to a chart keeps that chart's data, titles and series names (`applyChartTemplate`). Each series
      takes the options of the template's series in its place (its type and axis in a combo, its trendline), and
      extra series take the last one's.
  - Templates are kept in this browser or profile, as Word keeps them in the user's Charts folder.
- **Tests:** `chart-templates.test.ts` (save, replace by name, delete, bad saved data ignored; applying keeps the
  data and takes the look and series options).
- **Checked in Chrome:** saved a restyled 3-D pie as "Quarterly", then used Change Chart Type → Templates on a
  column chart. It became the 3-D pie in style 3 with the column chart's data and title. All 1034 tests pass.
- **Still open:** no .crtx import or export, so templates do not move to or from Word. Insert Chart has no "Manage
  Templates" folder view (Delete Template stands in for it).

### Stock charts with Volume

- **Missing:** Word's Volume-High-Low-Close and Volume-Open-High-Low-Close stock charts.
- **Changed:**
  - **New variants:** both are in Insert Chart and Change Chart Type, with Word's sample data (a Volume column
    before the prices). The spec gets a `volume` flag.
  - **Drawing:** the first series is the volume, drawn as columns on the left value axis. The prices go on a second
    axis on the right, with high-low lines and the Close tick, or up/down bars with Open (`stock` in
    `src/editor/chart-expand.ts`).
  - **.docx:** written as Word writes it, a `c:barChart` of the volume on the first axes, then the `c:stockChart` on
    the second axes. A Word stock chart with a bar group before it opens as the Volume variant.
- **Tests:** `chart-expand.test.ts` (sample series; volume as columns and prices on the second axis; drawn with both
  axes and up/down bars; saved and read back as the same variant).
- **Checked:** all four stock variants drawn in Chrome. Both Volume charts saved to a .docx and opened in
  LibreOffice, which drew the volume columns on the left axis and the prices on the right. All 1031 tests pass.
- **Still open:** the volume columns use the app's default gap width, so they are a little narrower than Word's.
  Not opened in Word itself.

### Charts: the 3-D variants, Pie of Pie and Bar of Pie

- **Missing:** Insert Chart had none of Word's 3-D charts, and no Pie of Pie or Bar of Pie.
- **Changed:**
  - **New variants** in Insert Chart and Change Chart Type (`CHART_FAMILIES` in `src/editor/chart-spec.ts`):
    - **Column:** 3-D Clustered Column, 3-D Stacked Column, 3-D 100% Stacked Column, 3-D Column.
    - **Line:** 3-D Line.
    - **Pie:** 3-D Pie, Pie of Pie, Bar of Pie.
    - **Bar:** 3-D Clustered, Stacked and 100% Stacked Bar.
    - **Area:** 3-D Area, 3-D Stacked Area, 3-D 100% Stacked Area.
  - **The spec:** two new fields.
    - `threeD`: "front" for a chart drawn as it is but with depth; "deep" for 3-D Column, 3-D Line and 3-D Area,
      where each series is a row of its own, the first at the front.
    - `ofPie` ("pie" or "bar") and `ofPieSplit`, the number of last points drawn again (default half the points,
      at most three).
  - **3-D drawing:** an oblique view going back up to the right, as Word's default rotation.
    - The plot area becomes a back wall, a side wall and a floor, with gridlines running across the floor and
      along the back.
    - Bars are boxes with a lighter top and darker side. Areas get a top and an end. 3-D Line is a ribbon with a
      front edge.
    - Farther rows are drawn first.
  - **3-D Pie:** tilted 30°, with the rim showing at the front.
  - **Pie of Pie / Bar of Pie:** the first points and an Other slice facing the second plot, the last points as a
    smaller pie or a stacked bar, joined to Other by two lines.
  - **.docx** (`chart-xml.ts`): written as Word's own `c:bar3DChart` (shape box; grouping `standard` for a deep
    chart), `c:line3DChart`, `c:area3DChart`, `c:pie3DChart` and `c:ofPieChart`.
    - Each has `c:view3D` (perspective for a deep chart, right-angle axes otherwise, 30° for the pie) and the walls.
    - A deep chart also gets a `c:serAx`; a front chart's third axis id is 0, as Word writes.
    - An of-pie chart is split by position, with `splitPos`, `secondPieSize` 75 and `serLines`.
    - Word's 3-D and of-pie charts open as these variants, keeping Word's split.
- **Also fixed:** a lint error in `table-draw.ts` (an unused first value).
- **Tests:**
  - `chart-docx.test.ts`: each of the 12 saved and opened as the same variant; Word's elements, axes and view;
    the split kept.
  - `chart-spec.test.ts`: walls and faces drawn; the of-pie split and its second plot.
- **Checked:**
  - In Chrome: the new tiles and previews in Insert Chart, and Bar of Pie inserted.
  - All nine saved to a .docx and opened in LibreOffice, which drew each as a real 3-D, Pie of Pie or Bar of Pie
    chart.
  - All 1029 tests pass.
- **Still open:**
  - 3-D Rotation (X, Y, perspective) can't be changed, and the series axis of a deep chart is not labelled.
  - A 3-D Pie's slices show no cut faces when exploded.
  - Of-pie: only the split by position (not by value, percentage or custom), and Other takes the next palette
    colour.
  - Stock with Volume, Map and Templates are still not done.
  - Not opened in Word itself.

### Quick Access Toolbar: any ribbon command, below the ribbon, with labels

- **Missing:** the Quick Access Toolbar could hold only eleven commands (New, Open, Save, Undo, Bold…). Word lets any
  ribbon button go on it, can put it below the ribbon, and can show each command's name.
- **Changed:**
  - **Add to Quick Access Toolbar:** right-click any ribbon button. The menu offers Add (or Remove, when it is there),
    Customize Quick Access Toolbar…, Show Quick Access Toolbar Below/Above the Ribbon and Customize the Ribbon….
    Right-click a toolbar button to remove it.
  - **Running a ribbon command from the toolbar:** the toolbar presses the ribbon's own button, so it does just what
    the ribbon does (`src/components/ribbon/ribbon-commands.ts`).
    - A plain button runs where it is, even while its tab is hidden.
    - A button that opens a menu or gallery (Table, Columns) brings its tab to the front first, so the menu opens
      under it.
    - A command from a tool tab (Picture Format, Table Layout…) is greyed while that tab is not there.
  - The icon is copied from the ribbon when the command is added, with the ribbon's colours, and kept with the
    settings. A saved icon is cleaned to plain SVG before it is drawn.
  - **Customize dialog:** "Choose commands from" lists Popular Commands, All Commands and each tab's commands (read
    from the ribbon). New check boxes: Show Quick Access Toolbar below the Ribbon, Always show command labels. The
    toolbar's ▾ menu gains Show Below/Above the Ribbon and Hide Quick Access Toolbar.
  - Each ribbon panel carries `data-ribbon-tab` and its tab's name; the ribbon registers how to bring a tab forward.
- **Tests:** `ribbon-commands.test.ts` (finding a command, one of each per tab, running it and not when off, cleaning
  icons), `customize.test.ts` (ribbon commands, position and labels read back; looks of removed commands dropped).
- **Checked in Chrome:** right-click Page Break → Add; it inserted a page break from the toolbar while Home was in
  front. Table from the toolbar brought Insert forward with its grid open. Moved the toolbar below the ribbon and
  added Columns from the dialog's Layout Tab list with labels on. All of it was still there after a reload. All
  1014 tests pass.
- **Still open:**
  - Import/Export of customizations. The desktop app writes only document file types, so it needs a Rust-side
    change.
  - New Tab, New Group, Rename and moving ribbon groups or commands.
  - "For this document" (the toolbar is for all documents).
  - A ribbon command whose button is renamed in a later version drops off the toolbar's working set (it stays
    greyed until removed).
  - Commands of the Simplified ribbon layout use its own button names.

### Edit Points and Convert to Freeform

- **Missing:** Edit Points and Convert to Freeform (Shape Format → Edit Shape) were disabled, since shapes could
  only be drawn from the gallery.
- **Changed:**
  - **Shapes from points:** a shape can now hold its own outline as points (the figure's `points` attribute, an
    SVG path in a 0–100 box stretched to the shape). `src/editor/shape-points.ts` reads the gallery's drawings
    (rects, rounded rects, ellipses, circles, polygons, polylines, lines and paths, with arcs as curves) into
    points, and moves, deletes and adds points.
  - **Edit Points** (Edit Shape menu and the shape's right-click menu): black handles on each point over the shape,
    turned and flipped with it (`src/editor/edit-points.ts`).
    - Drag a handle to move the point. The shape redraws as it is dragged.
    - Ctrl+click a point to delete it; Ctrl+click the outline to add one there (a curve is split where clicked).
    - Each change is one undo step. Escape, or a click away from the shape, ends it.
  - **Convert to Freeform:** turns a gallery shape into points without changing how it looks.
  - Change Shape draws the new gallery shape and drops the points.
  - **.docx:** a shape with points is written as Word's freeform (`a:custGeom` with moveTo, lnTo, cubicBezTo and
    close in place of `a:prstGeom`). Word's freeforms open as points. Their arcs and quadratic curves are read as
    curves. Geometry built from guide formulas is still drawn as a rectangle.
- **Fixed on the way:** a shape's drawing changing (as Edit Points redraws it) was read by ProseMirror as an edit,
  which moved the selection off the shape. The figure node view now ignores changes to its drawing
  (`ignoreMutation` in `insert-blocks.ts`).
- **Tests:** `shape-points.test.ts` (every gallery shape converts; move, delete, add; custGeom both ways),
  `edit-points.test.ts` (convert, start and stop), and a save and reopen of a freeform in `shape-write.test.ts`.
- **Checked:** in Chrome on a triangle: drag the top point, Ctrl+click the base to add a point, Ctrl+click it to
  delete it, Escape, then undo one change at a time. All 1009 tests pass.
- **Still open:**
  - A point dragged outside the shape's box is drawn outside it. Word grows the box to fit.
  - Word's right-click menu on a point (Smooth, Straight and Corner Point, Open/Close Path) and its curve handles
    are not done.
  - Not opened in Word itself.

### Crop: Crop to Shape, Aspect Ratio, Fill and Fit; pictures stretch to their box as in Word

- **Missing:** Crop was a plain button. Word's Crop is a split button with Crop to Shape, Aspect Ratio, Fill and Fit.
- **Changed:**
  - **The menu:** Crop on Picture Format (both ribbon layouts) is now a split button. The picture still crops;
    the arrow opens Crop, Crop to Shape ▸, Aspect Ratio ▸, Fill and Fit (`CropMenu` in `picture-menus.tsx`).
  - **Crop to Shape:**
    - Offers the shape gallery, leaving out lines and the few shapes Word has no preset for (`croppableShape`).
    - The picture's `frame` attribute now names any shape. Rounded and oval stay as before
      (`src/editor/picture-shape.ts`).
    - The picture shows through a CSS mask made from the shape's drawing, stretched as Word stretches a preset.
      The mask combines with soft edges.
    - A picture border follows the shape's outline, drawn as an SVG over the picture, since a CSS outline would be
      masked away.
    - In .docx it is the picture's own `a:prstGeom` (e.g. `star5`, `heart`), and Word's geometry opens as the same
      frame.
    - A Word picture whose shape is unchanged is still written from its source drawing.
  - **Aspect Ratio:** 1:1, the portrait and landscape ratios Word offers. Crops to the largest centred part of the
    whole picture at that ratio and opens crop mode to adjust or apply (`aspectRatioCrop`).
  - **Fill / Fit:** keep the frame and scale the picture in it, centred (`fillCrop`, `fitCrop`). Fill covers the
    frame. Fit shows all of the picture with empty room beside it.
    - That needed negative crop: `cropOf` now allows down to -100 %, and a drag cannot crop back past the empty
      room.
    - It is written as a negative `a:srcRect`, as Word writes Fit, and read back.
- **Fixed alongside:** `.page-editor img { object-fit: contain }` letterboxed any picture sized out of proportion.
  Word stretches it, and the file says so. Pictures on the page now fill their box (`.page-image img`).
- **Tests:**
  - `picture-crop.test.ts`: aspect ratios from the whole picture, Fill and Fit with the frame kept, the drag limit
    after Fit, the frame/preset names, which shapes are offered, and the mask.
  - `floating.test.ts`: `star5` and `ellipse` written and read back, and Fit's negative `a:srcRect` written and
    read back.
  - 997 tests pass.
- **Checked in Chrome** (from the Picture Format ribbon):
  - Crop ▸ Crop to Shape ▸ Heart drew the picture as a heart.
  - Aspect Ratio ▸ 1:1 on the 300×200 picture gave 200×200 with a sixth off each side, in crop mode.
  - Fit left a quarter of empty room above and below.
  - A red 3 pt border followed a heart, and a dashed one followed a star.
- **Open:**
  - The cropped-away parts drawn faint in crop mode are hidden outside the shape.
  - The picture bar's Crop button is not a split button.
  - Not yet opened in Word (verify-list).

### Equations are saved to Word, Word's equations open to edit, and Display / Inline switches

- **Wrong:** an equation made in the app was dropped when saving to .docx, because `inlinesFromEditor` had no case
  for the `equation` node. An equation from Word was kept as raw markup that showed only as plain text and could
  not be edited. There was no way to put an equation on a line of its own.
- **Changed:**
  - New `src/document/docx/omml.ts` converts between the editor's LaTeX and Word's Office Math (OMML), both ways.
    - It covers fractions (bar, no bar, linear), scripts and pre-scripts, radicals, large operators (with limits
      under/over or at the side), brackets with `\middle`, matrices, cases, aligned rows, functions,
      `\lim`/`\max`/`\min`, accents, over/under bars, braces, `\overset`/`\underset`, arrows with text, boxes,
      `\text`, bold and upright runs, and about 150 symbols.
    - On reading, a property Word leaves out takes Word's default: parentheses, an integral, a hat.
    - Unknown elements are read for their text, so nothing disappears.
  - Opening: an `m:oMath` / `m:oMathPara` becomes an editable equation. It keeps Word's markup and the LaTeX it was
    read as (`omml`, `ommlTex`).
  - Saving: an equation whose LaTeX and layout are unchanged goes back exactly as Word wrote it; otherwise it is
    written from the LaTeX (`equationOmml`). Generated markup declares `xmlns:m` itself, since a new document's
    root does not.
  - The equation node has a `display` attribute: centred on its own line and drawn full size, saved as
    `m:oMathPara`. The Equation tab has Change to Display / Change to Inline (both ribbon layouts). Insert
    Equation on an empty line makes a display equation, as Word does.
- **Tests:**
  - `omml.test.ts` (114). Every structure template, symbol and gallery equation is written as well-formed OMML,
    reads back as LaTeX that KaTeX draws, and writes the same OMML again. There are checks per element, Word's
    defaults, a Word-written quadratic formula, another prefix, and bad input.
  - `edit-fidelity.test.ts` (2 new). The f17 fixture opens as `x=\frac{a+b}{c}` (display) and saves byte for
    byte as Word wrote it; once edited, it saves the new fraction and reopens with it. An app equation, inline and
    display, saves as `m:oMath` / `m:oMathPara` and reopens.
  - 990 tests pass.
- **Checked in Chrome:**
  - The f17 equation opened drawn as a fraction, centred.
  - An equation inserted on an empty line was centred; one inserted after text sat in the line.
  - Change to Inline on the Equation tab moved the display equation into the line.
- **Open:**
  - Not yet opened in Word. Saved equations should be checked there (verify-list).
  - Word's linear format (UnicodeMath) and Professional/Linear switching are not done.
  - `m:oMathPara` justification (`m:jc`) is not read.
  - Word math run styles other than plain, bold and upright (script, fraktur, double-struck as styles) are read as
    plain.

### Draw Table and Eraser draw and erase as Word's do; a table's indent shows again

- **Missing:** Draw Table only put in a 3×3 table, and Eraser took the borders off the cell holding the cursor.
  Word's Draw Table is a pencil: a box dragged on the page becomes a table that size, and a line dragged in a cell
  splits it. Its Eraser merges the two cells on either side of the line you click.
- **Changed:** new `src/editor/table-draw.ts`.
  - `useTableDraw` is the mode store. Draw Table and Eraser on the Table Layout tab (both ribbon layouts) and Draw
    Table in Table Design → Borders now switch the pencil or eraser on and off. The active one shows as pressed.
    Escape or a second click puts it down. The page shows a pencil or eraser cursor.
  - A box drawn outside a table becomes a one-cell table the box's size (column width, row height). It is set in
    from the margin as far as the box starts, and goes after the paragraph the box starts on (`insertDrawnTable`).
  - A line down through a cell adds a grid column there, and the other cells over that column widen to span both
    halves (`splitCellDown`). On an existing column edge inside a merged cell, the cell divides there instead.
    A line across does the same with rows (`splitCellAcross`).
  - A click within 6 px of the border between two cells merges them, when the two make a rectangle by themselves
    (`eraseBetween`). Each action is one undo step, and the eraser leaves the cursor in the merged cell.
  - The pointer handling is the `TableDrawing` extension. It works from screen rectangles divided by the zoom.
  - `clearCellBorders` (the old Eraser stand-in) is gone.
- **Fixed alongside:** `drawTableFloat` cleared `margin-left` on every table that does not float, right after
  `applyTableProps` drew the indent. So no table's indent showed, including tables from Word with `w:tblInd`. It
  now leaves `margin-left` alone (`table-float.ts`).
- **Tests:** `table-draw.test.ts` (9): both splits, the edge cases, the eraser, one undo step, and the drawn table's
  size and indent. The indent test fails without the float fix. `table-design-menus.test.tsx` now checks that Draw
  Table picks up the pencil. 874 tests pass.
- **Checked in Chrome:**
  - From the Table Layout ribbon, with the pencil on, a line down cell "a" gave `a _ b / c(span 2) d`, and a line
    across "b" gave a new row with "a" and its new neighbour spanning both.
  - A box under "Below" became a table 40 px in.
  - The eraser on the line between "a" and its neighbour merged them. Escape put it down, and one undo brought the
    split back.
- **Open:**
  - Word's pencil can also draw a line along an existing border to put back a border taken off, and it can draw
    diagonals. Neither is done.
  - A box drawn beside text in Word makes a floating table; here it always goes in the text after the paragraph.
  - Lines across several cells split only the cell the line starts in.

### Line numbering: Start at, Count by and From text; numbers show at once

- **Missing:** the app numbered every line from 1 at a fixed distance. Word's Start at, Count by and From text
  were kept in the file but not drawn or editable. The ribbon menu had no Line Numbering Options….
- **Bug:** turning line numbers on (or any Page Setup change that leaves the page size alone) drew nothing until
  the next edit. The page layout skipped its run when the page grid looked unchanged.
- **Changed:**
  - `PageSetup` has `lineNumberStart`, `lineNumberCountBy` and `lineNumberDistance` (`page-setup.ts`). They are
    read from `w:lnNumType` (Word's `start` counts from 0) and written back (`docx/project.ts`), keeping Word's
    element while unchanged.
  - The Line Numbers dialog has Start at, From text (cm, 0 for Auto) and Count by (`design-dialogs.tsx`).
  - Layout → Line Numbers → Line Numbering Options… opens Page Setup on its Layout tab
    (`requestPageSetup("layout")`).
  - `collectLineNumbers` counts from Start at and shows every Count-by-th line. `--line-number-gap` sets the
    distance.
  - A Page Setup change now always lays the pages out again (`pages.ts`).
- **Checked:** `line-numbers.test.ts` writes 5, 5 and 1.27 cm as `w:start="4"`, `w:countBy="5"` and
  `w:distance="720"`, and reads them back. In Chrome, through the menu and dialogs, count by 5 shows 5 and 10, the
  1 cm distance moves the numbers out, and Continuous shows numbers at once (before: none until an edit). Full
  suite passing.
- **Open:** Restart each section (the app has one section's setup); not opened in Word.

### Column breaks are saved; two stale notes corrected

- **Bug:** a column break (Layout → Breaks → Column, Ctrl+Shift+Enter) was dropped when saving to .docx, so it was
  gone on reopening.
- **Changed (`docx/project.ts`):**
  - A column break is written as Word's paragraph holding only `<w:br w:type="column"/>`.
  - On open, such a paragraph becomes the editor's column break again (`breakOnly`, shared with page breaks).
- **Checked:** a save-and-reopen test in `column-line.test.ts`. Full suite passing.
- **Corrected:** next-todo 20.6 said shapes, charts and 3D models still save in line and the Layout dialog has no
  Text Wrapping tab. Both were already done. A save in Chrome of a floating native shape, a shape saved as a
  picture and a chart wrote `wp:anchor` for each.
- **Open:**
  - A column break in the middle of a Word paragraph opens as a line break.
  - Unequal columns (Left and Right presets, per-column widths) can't be drawn with the browser's equal columns.

### Word's remaining formatting keys

- **Missing:** Ctrl+Shift+D (double underline), Ctrl+Shift+K (small caps), Ctrl+Shift+H (hidden), Ctrl+T and
  Ctrl+Shift+T (hanging indent), Ctrl+Q (reset paragraph formatting) and Ctrl+Shift+V (paste formatting). The
  formats themselves were already in the Font and Paragraph dialogs.
- **Changed:**
  - `src/editor/shortcuts.ts` adds the seven keys:
    - The character ones toggle the same settings the Font dialog sets.
    - Ctrl+T steps the hanging indent 1.27 cm, from the first paragraph chosen.
    - Ctrl+Q puts the paragraph's own formatting back to its defaults and keeps character formatting.
  - Ctrl+Shift+C is now Word's Copy Formatting, which Ctrl+Shift+V pastes. It used to arm the format painter; the
    button still does.
  - `captureFormat` and `applyFormat` (`home-actions.ts`) are shared by the painter and the new pair.
- **Checked:** `shortcuts.test.ts` covers each key. While writing those tests, Ctrl+T with everything selected
  never got past one step; that is fixed. In Chrome every key was pressed on real text.
- **Open:** in a browser tab, Ctrl+T and Ctrl+Q may be taken by the browser; the desktop app gets them.

### Tables break across pages; floating tables split and keep apart

- **Bug:** no table broke across pages. One taller than the room left moved to the next page whole and ran off
  its bottom, over the gap between pages (seen with a 60-row table: rows drawn in the page gap). So a floating
  table could not split either. Floating tables with Allow overlap off still covered each other.
- **Changed (`src/editor/pages.ts`):**
  - A table that overruns the page is measured row by row (`tableRows`; rows joined by a merged cell are one
    piece). `placeRows` breaks before the first row that does not fit.
  - The gap between the rows is a row of its own (`createRowGap`), kept clear of the table's borders and shading
    (`index.css`). With Repeat as header row, a copy of the first row follows it (`repeatedHeader`), and the layout
    counts its height.
  - A cached table that no longer fits where it now starts is measured again.
  - A floating table that moves with text but would run past its page goes into the text at its place across
    (`flow` placement; `drawTableFloat` leaves it there) and breaks the same way.
  - `clearOfFloats` (`table-float.ts`) moves a floating table with Allow overlap off down past the floating tables
    already on its page.
- **Backlog:** text on both sides of a floating table (next-todo, Future features): the browser's floats allow one
  side only.
- **Checked:** `table-float.test.ts` covers `clearOfFloats`. In Chrome:
  - A 60-row table puts rows 1-40 on page 1 and 41 on page 2, with none cut by the page edge, and repeats its
    header row.
  - Typing four lines into row 38 moves row 39 to page 2, and the caret stays in the cell.
  - A 60-row floating table splits the same way at its 1 cm offset.
  - Of two floating tables at the same place, the one with overlap off sits below the other.
  - Full suite 859 passing. A React "error during concurrent rendering" message logs while typing in a table, with
    or without this change: it predates the change and is still open.
- **Open:** a row taller than a page is not split; "Allow row to break across pages" is not honoured; text beside
  a split floating table's first part; not checked in the desktop app or against Word.

### Word's own gradients and dashes on shapes open as they are

- **Bug:** a shape the app filled with a gradient or dashed already saved and reopened correctly (22.11). A gradient
  Word made did not: the reader only knew the app's two-stop presets, so Word's usual gradients (three stops, theme
  colours, any angle, or a theme gradient from a shape style's `a:fillRef`) opened as one flat colour. Word's
  `sysDashDot`, `sysDashDotDot` and custom dashes opened solid. Seen on `Document1.docx`'s Explosion.
- **Changed:**
  - A gradient that is none of the app's presets is kept whole in `fillGradient` as
    `word:<angle|radial>:<pos>#hex;…` (`wordGradientValue`, `parseWordGradient` and `gradientStopList` in
    `src/editor/shape-style.ts`). Shapes (SVG) and text boxes (CSS) draw every stop at Word's angle.
  - `readGradient` (`docx/shape-effects.ts`) falls back to it, with theme colours resolved.
  - `themeFill` (`docx/shape-import.ts`) reads the theme fill a style's `a:fillRef` names, with `phClr` made the
    reference's colour.
  - `gradientFill` (`docx/shape-write.ts`) writes every stop and Word's exact angle.
  - `readDash` maps `sysDashDot` to Dash Dot, `sysDashDotDot` to Long Dash Dot Dot, and `a:custDash` to Dash.
- **Checked:** `shape-write.test.ts` covers multi-stop and angle, writing back, a file save and reopen, the theme
  fillRef gradient, and the dashes. The theme-gradient test in `shape-import.test.ts` now expects the three stops.
  In Chrome, a copy of `Document1.docx` draws the Explosion with Word's three orange stops, dark at the bottom.
  Full suite 857 passing.
- **Open:** per-stop transparency is dropped; rectangle and shape path gradients draw as radial; not compared in
  Word side by side.

### Narrow and Wide cell margins are saved to .docx

- **Bug:** Table Layout → Cell Margins and Table Properties' Narrow / Normal / Wide only set an app-only `cellPad`
  flag. Nothing wrote it to .docx, so a Wide table reopened as Normal. On a table opened from Word with its own
  margins, those margins were drawn over the preset, so choosing Narrow or Wide changed nothing. (Custom table
  margins and per-cell margins were already saved and reopened; a save probe confirmed it.)
- **Changed:** `presetAttrs` and `presetOf` (`src/editor/table-props.ts`). A preset now sets the table's default
  cell margins (Normal clears them, Word's default), and the preset shown is read back from the margins.
  `cycleCellMargins` and `applyTableProperties` (`table-layout.ts`) use them. Saving (`docx/project.ts`) also writes
  the margins of a table that only carries the old flag.
- **Checked:** `table-props.test.ts` covers Narrow and Wide written as `w:tblCellMar` and reopened as the same preset,
  the old flag alone, Normal left out, and other margins counting as Normal. In Chrome, cycling Cell Margins on a
  new table draws 1/3 px, 10/14 px and Word's 0/7 px. Full suite 852 passing.
- **Open:** not opened in Word itself.

### Mail merge taken out of the app, kept on the backlog

- **Why:** Preview Results never filled the recipient's values into the page and the fields were not saved as
  Word's, so the owner chose to take the feature out until it can be finished.
- **Changed:** the Mailings tab is gone from both ribbon layouts and from Customize Ribbon's tab list. Removed:
  `src/components/ribbon/mailings-tab.tsx`, `src/document/mail-merge.ts`, `src/editor/merge-field.ts` (the
  `mergeField` mark; text that had one keeps its words), the Mailings line icons, their tooltips, the merge-field
  CSS and the `highlightMerge` view state. A saved Customize setting that hid Mailings is ignored, as for any
  unknown tab.
- **Backlog:** next-todo.md, Future features, "Mail merge (Mailings tab)", with where the last version is in git
  and what it lacked.
- **Checked:** types, lint, full suite (849 passing).

### Every ribbon tab slides in, not just Home

- **Bug:** the tab slide only showed when switching to or from Home (and the File view); every other switch had no
  motion. A tab put behind is hidden by React's `Activity` at once (an inline `display: none`), but the update that
  marks its panel `hidden` waits until the ribbon is idle. The slide took the first panel without `hidden`, which
  was always Home's, so it animated Home's hidden panel. The ribbon's scroll arrows looked up their toolbar the
  same way.
- **Changed:** `shownTabPanel` (`src/components/ribbon/tab-motion.ts`) also skips panels Activity has hidden; the
  slide and the scroll arrows (`ribbon.tsx`) both use it.
- **Checked:** `tab-motion.test.tsx` now puts a just-hidden panel first, and failed before the fix. In Chrome,
  Insert, Layout, Home, References, Review and View each start their own panel's slide. Full suite 849 passing.
- **Open:** confirm in the desktop app.

### Animations back, drawn frame by frame, so they no longer jump in the desktop app

- **Bug:** the previous fix turned every entrance off in the Linux desktop app, and the app felt dead ("animation is
  completely gone in all"). Recording the app's own engine (WebKitGTK 2.54's MiniBrowser on a hidden Xvfb display,
  ffmpeg x11grab at 60 fps, frames diffed with PIL) showed the real faults:
  - When a CSS animation or transition ends, WebKitGTK shows one stale frame from its start: the ribbon tab jumped
    back, the Office tooltip faded for a frame.
  - When an element goes from having a `translate` to having none, it draws one stale frame of it: a ribbon menu
    jumped up 3 px after settling.
  - Fluent's decelerate curve over 120-150 ms is over 80% done by the first frame the webview draws (about 30 fps
    there), so the motion was never seen, only a snap.
- **Changed:**
  - Every entrance is drawn from script a frame at a time: `playFrames` and `playEntrance` (`motion.ts`), started for
    dialogs, menus, popovers, tooltips, the File pane and page, and context menus by one observer in
    `src/document/entrances.ts` (installed in `main.tsx`). The ribbon tab slide uses it too (`tab-motion.ts`), as
    does the new document fade-in cover.
  - The clock starts a frame in, after the slow frame that lays the new content out. The curve is
    `cubic-bezier(0.2, 0, 0, 1)` over 150-260 ms.
  - An entrance ends on `opacity: 1` and a `0px 0px` translate written on the element, instead of removing them.
  - The CSS keyframes, the ribbon menus' transition, and the UI kit's animate-in classes on popovers and tooltips
    are gone (`index.css`, `ui/popover.tsx`, `ui/tooltip.tsx`). `data-no-entrance` and `isWebKitGtk` are removed.
    The Options switch and reduced motion still stop it all.
- **Checked:** in WebKitGTK, recordings of tab switches, the Margins menu and its tooltip, Page Setup, File and File >
  New: an automatic scan for one-frame jump-backs finds none, and the frames show each entrance moving. 849 tests
  pass (tab motion and entrance tests rewritten).
- **Open:** confirm in the desktop app with a GPU (the Xvfb display renders in software).

### No entrance motion in the Linux desktop app; the tab underline moves with its tab

- **Bug** (from `screenshots/ribbon.mp4`, recorded with the fix below): switching tabs in the desktop app showed a
  blank ribbon for one or two frames, then the new tab already in place, then about 120 ms later one frame of it
  shifted and faded again. WebKitGTK shows animated content at its end state first and replays a frame of the
  start afterwards, so the slide was never seen, only the blank frame and the jump. The same is expected of every
  CSS entrance: menus, dialogs, the File view. The underline also trailed the content by two frames, fading
  between tabs (a 120 ms transition).
- **Changed:**
  - In the Linux desktop app (`isWebKitGtk`, `platform.ts`), `main.tsx` sets `data-no-entrance` on the root.
    `index.css` then turns off the tab slide, menu, dialog and File view entrances, as reduced motion does.
    `prefersReducedMotion` honours it too: no tab-motion phases, no document fade-in cover, no ribbon height
    animation. Hover and other transitions are untouched. Browsers keep the motion.
  - The ribbon tab underline moves at once (`index.css`).
- **Checked:** headless Chrome with the attribute set as the desktop app does: the switch sets no motion phase and
  runs no animation; without it the slide still plays. The underline has no running transition. New tab-motion test;
  844 tests pass.
- **Open:** confirm in the desktop app.

### Ribbon tab slide still stuttered in the desktop app

- **Bug:** after the tab-switch fix above, the slide still stuttered in the desktop app. At 6x CPU slowdown (about
  the desktop webview's speed) the first frame after a click took 90-110 ms: style and layout for the newly shown
  tab, plus the ribbon's own render. The 150 ms slide started with the click, so most of it ran before anything was
  drawn and it showed as a jump, followed by 33-67 ms frames.
- **Changed** (`tab-motion.ts`, `ribbon.tsx`, `index.css`):
  - The new tab's first frame is drawn with its commands unseen (`data-tab-motion="waiting"`, opacity 0), and the
    slide starts on the frame after it (`"on"`, two animation frames later), so all of it plays on cheap frames.
  - The attribute is set on the card element directly instead of through React state, so the ribbon does not
    render again in the middle of the slide.
  - Under reduced motion the tab shows at once.
- **Checked:** headless Chrome at 6x CPU slowdown: the slide's frames are now 17 ms with an occasional 33 ms one,
  against runs of 33-67 ms before. Tab motion tests rewritten against the element; 843 tests pass.
- **Open:** confirm in the desktop app.

### Launch, File view and ribbon tab switches no longer stutter (desktop app)

- **Bug** (from the screencast `screenshots/Screencast_20261026_205830.mp4`):
  - At launch, an empty grey splash card with "Starting..." showed before its picture.
  - Then for about a third of a second the splash, the start screen and the editor were drawn through one another:
    a grey ghost of the start screen over the document, and a stale splash frame.
  - Closing the File view after Blank document showed it half transparent, with the page as a pale box through it.
  - Switching ribbon tabs lagged: the new tab was built from scratch on every switch, 30-116 ms in Chrome and
    several times that in WebKitGTK.
- **Changed:**
  - The splash card stays hidden until its picture loads, and the splash goes the moment the app is ready instead
    of fading out over the start screen (`splash-screen.tsx`, `index.css`).
  - The File view covers the window at once; only its pane and page slide in. The start screen the app opens on
    has no motion at all (`is-instant`), and closing is instant, as in Word (`backstage.tsx`; the whole-window fade
    in and `motion-slide-out` are gone).
  - The ten main ribbon tabs stay built once shown, hidden behind the one in front (`Activity` and `keepMounted` in
    `ribbon.tsx`), and the rest are built while the app is idle after launch. Each is wrapped in `memo`, so the
    hidden ones never draw while typing. The ribbon scroll buttons now watch the toolbar of the tab in front. The
    tab content keeps its compositing layer, like dialogs and menus, so the end of the slide-in does not blink.
- **Checked:** headless Chrome: a tab switch is now one frame (16-25 ms to paint, from 31-116 ms). At launch the
  splash card is hidden while empty, then shows its picture, then the start screen appears at full opacity with no
  animation. File opened later runs only the pane and page slides; Escape removes it at once. Typing 135 characters costs about 0.6 ms
  more per keystroke in browser style work from the larger hidden ribbon DOM (no script runs for the hidden tabs).
  2 new splash tests; 842 tests pass.
- **Open:** confirm in the desktop app (verify-list).

### A pill over a table's last row on hover (desktop app)

- **Bug:** hovering over a table's last row showed a rounded "pill" box that did nothing when clicked. It was the
  desktop webview's overlay scrollbar: a table made in the app sat in a wrapper with `overflow-x: auto`, and a
  table only a few pixels wider than the text (its borders, rounding, or columns resized past the margin) made the
  wrapper scrollable. WebKitGTK then shows its scrollbar over the bottom of the table on hover.
- **Changed:** the wrapper never scrolls (`overflow: visible`, `index.css`). As in Word, and as tables opened from
  Word already did, a table wider than the text runs past the margin.
- **Checked:** headless Chrome: a 631 px table in the 624 px text area left the wrapper scrollable before the change
  and not after. Found from the screenshot `screenshots/error.png`. 840 tests pass.

### Text wraps around tables (Table Properties > Around, Table Positioning, dragging the move handle)

- **Missing:** Text wrapping Around and Positioning... in Table Properties were disabled; a table could only sit in
  the text. **Changed**, as in Word:
  - **Around** makes the text flow beside the table. Its default place follows the table's alignment (Left at its
    indent, Center, Right), moving with its paragraph, 0.32 cm from the text at the sides. With Around, the
    Alignment tiles place the table across its column, and Indent from left is off.
  - **Table Positioning** (`table-properties-dialog.tsx`) has the Horizontal Position (Left, Right, Center, Inside,
    Outside or a distance) relative to Column, Margin or Page, and the Vertical Position (Top, Bottom, Center,
    Inside, Outside or a distance) relative to Margin, Page or Paragraph. It also has the distances from the text,
    Move with text, Allow overlap, and Remove Positioning.
  - **Dragging the move handle** moves the table to where it is dropped: an in-line table becomes one text wraps
    around. It is anchored to the paragraph it lands on, by the same rule dragged pictures use
    (`table-float-drag.ts`). A click on the handle still selects the table.
- **How it works:** the table's `float` attribute (`table-float.ts`) holds where it sits. The paginator places it
  like a floating picture (`pages.ts`): the table is drawn out of the text at its place on the page, and the text
  gets a float beside it on its roomier side (or only above and below when neither side has room for a line).
  The position goes on the `<table>` element, whose attribute changes the table view ignores, so the editor never
  redraws it. Tables placed on the page or margin take their room before the text above their paragraph is laid
  out.
- **.docx:** saved and read as `w:tblpPr` (distances, anchors, `tblpX`/`tblpXSpec`, `tblpY`/`tblpYSpec`) and
  `w:tblOverlap` (`wml-read.ts`, `wml-write.ts`, `table-props-docx.ts`). Word's defaults when it leaves values out
  are across from the column and down from the margin. A table nobody moved is written back exactly as it was
  read.
- **Checked:** `table-float.test.ts` (defaults, places, sides), `docx/table-props.test.ts` (Word's values, round
  trip), `table-properties-dialog.test.tsx` (Around, Positioning, Remove Positioning, the Position box).
  Headless Chrome:
  - Around on a 3×2 table: the paragraph's first line starts beside it, past the gap.
  - Right / Top of the margin with Move with text off: the table sits at the top right and the text wraps beside it.
  - Dragging an in-line table by its handle: it floats exactly where it was released (689, 484) and the text wraps
    around it.

  840 tests pass.

- **Open:**
  - Word also puts text on the narrower side of a table placed in the middle of the page; here text takes only the
    roomier side, as for floating pictures, because the page's lines can't run on both sides of one object.
  - A floating table is not split across pages.
  - Allow overlap is saved but not acted on: floating tables are not kept apart.

### Right-clicking a selected table, column or row keeps it selected

- **Bug:** right-clicking a fully selected table, column or row dropped the selection, so the menu looked as if it
  would act on one cell. The table menu decided whether the click was inside the selection from the selection's
  `from` and `to`, which for a cell selection cover only its first cell. Every other selected cell counted as
  outside, and the caret moved there. Also, with cells selected, a right-click in the text outside the table was
  taken by the table menu's "act on the selection" fallback, so it showed nothing useful and kept the cells selected.
- **Changed:** `insideSelection` (`object-context-menu.tsx`) checks each selected cell. A right-click on a selected
  cell keeps the selection; anywhere else in the table the caret moves to the click. Outside the table the text menu
  opens and moves the caret there (`text-context-menu.tsx`), as in Word.
- **Checked:** unit test in `table-properties-dialog.test.tsx`. Headless Chrome: whole table (6 cells), a column and
  a row each stay selected through a right-click on them; a right-click on another cell, or in the text below,
  unselects them and opens a single menu.

## 2026-10-26

### Table Properties: on the table's right-click, laid out as Word's dialog

- **Missing:** right-clicking a selected table offered only a small form (alignment, a column width), and the
  Table Properties dialog from the ribbon was a simplified one. **Changed:** "Table Properties..." on the table
  right-click menu (and on the text menu inside a table) opens Word's dialog (`table-properties-dialog.tsx`):
  - **Table:** Size (Preferred width, Measure in Centimeters / Percent), Alignment (Left / Center / Right tiles,
    Indent from left), Text wrapping (None; Around and Positioning... shown but disabled, since floating tables are
    not built), Borders and Shading... and Options... (Table Options: default cell margins, Allow spacing between
    cells, Automatically resize to fit contents).
  - **Row:** "Row N:" or "Rows 1-2:", Specify height, Row height is At least / Exactly, Allow row to break across
    pages, Repeat as header row (first row only), Previous Row / Next Row.
  - **Column:** "Column N:", Preferred width and Measure in, Previous Column / Next Column.
  - **Cell:** Preferred width, Vertical alignment tiles (Top / Center / Bottom), Options... (Cell Options: Same as
    the whole table, cell margins, Wrap text, Fit text).
  - **Alt Text:** Title, Description.
- The dialog keeps a draft (`table-dialog.ts`) and OK writes it in one transaction, so one undo. An untouched dialog
  changes nothing.
- The new settings are table, row and cell attributes (`table-props.ts`), drawn by the table view and `index.css`,
  and saved and reopened in .docx (`table-props-docx.ts`, `wml-read.ts`, `wml-write.ts`, `project.ts`):
  `w:tblW`, `w:tblInd`, `w:tblCellSpacing`, `w:tblCellMar`, `w:tblLayout` fixed, `w:cantSplit`, `w:trHeight`
  hRule, `w:tcMar`, `w:noWrap` and `w:tcFitText`. Word's exact value is kept while the editor still shows the same
  centimetres.
- **Bugs found while doing this:**
  - A right-click in a table opened the table menu and the text menu together, with the text menu drawn over it.
    The table menu now takes the right-click first (capture phase) and the text menu leaves a right-click already
    taken.
  - Every table action on the right-click menu moved the caret to the clicked point, dropping a cell selection. A
    right-click inside the selection now keeps it, as in Word.
- **Checked:** `table-properties-dialog.test.tsx` (draft, one-step apply and undo, tabs, Previous / Next Row, Table
  and Cell Options), `docx/table-props.test.ts` (values, exact-value keeping, .docx round trip). Headless Chrome: a
  selected 2×3 table, right-click shows a single menu with Table Properties...; each tab and both option dialogs
  were looked at; indent 1 cm, cell spacing, a 0.3 cm top margin and Center vertical alignment applied to all six
  cells, and one undo removed them. 831 tests pass.
- **Open:** text wrapping around a table (Around, Positioning...); Fit text is saved but not drawn (the text is not
  squeezed into the cell); a preferred width is applied by resizing the columns once, not kept as a live rule.

### Tables in a header or footer could not be clicked into or resized

- **Bug:** while a header or footer was open, its margin's zone (`.page-chrome-zone`, z-index 3, the double-click
  target that opens it) lay over the header's content (z-index 2). A click in a header table's cell, or a drag of its
  border, reached the zone instead of the editor: the zone only reopened the header with the caret at its end, so the
  table could not be typed in, and resizing never reached the table either.
- **Changed:** the header or footer being edited is raised over the zone (`.is-chrome-editing .chrome-box.is-live`,
  `index.css`); the zone still takes clicks in the rest of the margin, which open that page's header.
- **Checked** in headless Chrome: a 2×2 table pasted into the header takes typing in a cell, a row border dragged
  20 → 50 px and a column border 311 → 231 px, typing still lands in the cells after each, and the closed header's
  copy shows the edited table.

### Tables: fit every column of a selected table, and fit a row to its contents, by double-clicking a border

- **Missing:** with the whole table selected, double-clicking a column border fitted only that column; double-clicking
  a row border did nothing. **Changed:** with every cell selected (`wholeTableSelected`), any column border fits all
  columns (`autoFitAllColumns`): each gets its unwrapped width when they all fit the page, otherwise at least its
  longest word and the rest of the page in proportion to how much wider it would like to be (`sharedColumnWidths`).
  Double-clicking a row's bottom border clears its set height so it fits its contents, every row's when the whole
  table is selected (`autoFitRows`). Each is one undo step (`table-tools.ts`).
- **Checked:** unit tests for the sharing (`table-resize.test.ts`); in headless Chrome, a selected 3-column table went
  from 208/208/208 to 93/336/135 px, and a row dragged to 70 px went back to 20 px on a double-click.

### Tables: double-click a column border to fit it, text no longer moves on entering a table, live row resizing

- **Missing:** double-clicking a column's right border did nothing; in Word it fits the column to its contents.
  **Changed:** `contentColumnWidth` measures each cell of the column at its unwrapped width (`max-content`, in place
  so the page's fonts count) plus padding and borders; `autoFitColumn` gives the column that width, growing into the
  room the page leaves, then taking from the column to its right down to what that one's contents need, never past
  the page; it is one undo step (`table-tools.ts`, `dblclick` in the border plugin).
- **Bug:** clicking into or out of a table moved its text. The end-of-cell marks (¤) shown while the caret is in the
  table were in the line, so a line that just fit its cell wrapped, and the line grew a pixel. **Changed:** the marks
  are placed out of the flow where they would have been (`position: absolute`, `index.css`), so they take no room.
- **Bug:** dragging a row's border showed the new height only when the mouse was let go: the height set on the row
  was put back by ProseMirror (the row is inside the table's content). **Changed:** while dragging, the height goes in
  a style sheet aimed at that row through a mark on the table element (`paintRow`), and the drag is measured in the
  page's own pixels, so the row follows the mouse at any zoom.
- **Checked** in headless Chrome: 36 cells of mixed length keep their heights on entering and leaving the table; a
  long middle column grew from 208 to 281 px taking the right column down to its text (135 px), a short first column
  shrank to 93 px, Ctrl+Z undid it; a row was 80 px mid-drag (from 40) and stayed 80 px. No unit tests: jsdom has no
  layout to measure.
- **Open:** fitting does not shrink other columns than the right neighbour; columns with merged cells across them
  are measured from their single cells only; Word's table-wide double-click on the left edge is not done.

### Surface charts: 3-D Surface, Wireframe 3-D Surface, Contour, Wireframe Contour (22.6)

- **Missing:** Insert Chart had no Surface, and a Word surface chart opened as an area chart.
- **Changed:** a Surface family (`chart-spec.ts`, new `contour` flag; `filled` off is the wireframe). Coloured by
  value band, one per step of the value axis, listed in the legend as Word does ("0-1", "1-2" …; `surfaceBands`).
  3-D Surface: an oblique view with floor, back and side walls and band gridlines, the grid interpolated and filled
  back to front, or a band-coloured wire mesh. Contour: seen from above, filled by band, or the band edges as lines
  (marching squares). Saved as Word's own `c:surface3DChart` / `c:surfaceChart` with `c:wireframe`, a series axis
  (`c:serAx`) and Word's `c:view3D` (rotX 15 / rotY 20, or straight down for a contour), and read back as the same
  variant, so these round-trip natively. Tests in `chart-expand.test.ts` (bands, drawing, the four variants written
  and read back); the parts test now expects a surface to have no series parts or data labels, as in Word. Checked
  in headless Chrome: the four previews in Insert Chart.
- **Open:** the filled contour's band edges are stepped (sampled, not traced) and the 3-D view's ordering is
  approximate where the surface folds; no rotation (3-D Rotation); band colours past the palette are its shades.

### Treemap and Sunburst charts (22.6)

- **Missing:** Insert Chart had no Treemap or Sunburst, and a chart's data had one column of labels only.
- **Changed:** a chart can carry label columns before its category (`levels` on the spec and the sheet), outermost
  first, as Word's Branch / Stem / Leaf sheet; a blank label skips that level, so a leaf can sit straight under its
  branch. The data sheet shows and edits those columns for these two types (`gridToSheet(grid, labelColumns)`,
  `chart-sheet-dialog.tsx`). The tree is built in `chartTree` (`chart-expand.ts`): sizes from the first shown series,
  rows with no positive size left out, largest first. Treemap: squarified tiles (`squarify`) in the branch's colour
  with Word's overlapping branch label in the corner and the leaf names in theirs, legend of branches on top.
  Sunburst: one ring per level from a small hole, clockwise from twelve o'clock, labels where they fit. Both list the
  branches as points (Format a branch's fill) and have no axes. Word has neither chart outside `chartex`, so the .docx
  gets the leaves as columns (Treemap) or a doughnut (Sunburst); the app reopens them as themselves while Word has not
  changed the data. Word's sample data for both. Tests: tree with a blank stem, hidden and zero rows, squarified tiles
  in proportion with no slivers, drawing, legend, parts, what Word gets, the sheet's label columns, the .docx round
  trip. Checked in headless Chrome: both inserted with the sample.
- **Open:** no `chartex`; no Treemap "banner" parent-label option, no Sunburst label rotation; a new label column
  cannot be added from the sheet (a Treemap made from another chart type has one level until its data is retyped).

### Box & Whisker charts (22.6)

- **Missing:** Insert Chart had no Box & Whisker.
- **Changed:** a Box & Whisker family with Word's sample (three schools' scores, one row per student, the course in
  the first column). Rows with the same category label form a group, and each series gives a box per group
  (`boxGroups` in `chart-expand.ts`). Quartiles use Word's default exclusive median (`boxStats`). Whiskers reach the
  furthest values within 1.5 × the interquartile range, the values beyond are circles, the median is a line and the
  mean an ×; with data labels on, each statistic is labelled beside its box, as in Word. It is drawn by its own
  painter (`boxWhisker` in `chart-spec.ts`) with the value axis, gridlines, course labels and legend. Word has no such
  chart outside `chartex`, so the .docx gets the medians as a clustered column chart, and the app reopens it as Box &
  Whisker while Word has not changed the data. Tests: quartiles for odd and even counts, outliers, grouping, drawing,
  the medians given to Word, the .docx round trip (`chart-expand.test.ts`, `chart-docx.test.ts`). Checked in headless
  Chrome: the Insert Chart preview and the inserted chart with the sample.
- **Open:** no inclusive-median option, no inner points, no `chartex` (Word shows the medians as columns). A React
  "error during concurrent rendering … recovered" is logged on every page load, before and after this change; its
  cause is not yet looked at.

### Histogram, Waterfall and Funnel come back as themselves from a saved .docx (22.6)

- **Bug:** these charts are written to Word's chart part as the chart they are drawn as (bins, running totals,
  centred bars). On reopening, the app's own copy of the chart was used only when its data equalled the chart part's,
  which it never does for these, so they came back as a plain column or bar chart and lost their own data.
- **Changed:** the app's copy is also compared after the same expansion (`chartPictureHtml` in `inlines.ts`), so the
  chart reopens as Histogram, Waterfall or Funnel with the data as typed while Word has not changed it; when Word
  edited the data, Word's chart wins as before. Test in `chart-docx.test.ts` (Histogram, Waterfall, Funnel, Stock),
  failing without the change.

### Stock charts (22.6), and Insert Chart previews each type's own sample

- **Missing:** Insert Chart had no Stock type, and a Word stock chart opened as a plain line chart. The dialog also
  previewed every type with the column sample (a funnel of "Series 1–3").
- **Changed:** a Stock family with High-Low-Close and Open-High-Low-Close, starting from Word's sample prices
  (`chart-spec.ts`). The prices are kept as typed and drawn (`chart-expand.ts`) as Word does: no price lines, a
  solid dark high-low line at each date, with Open the up/down bars (white when the price rose, dark when it fell),
  without Open Close as a tick (new `tick` on a series). The legend shows no line sample for those series, only
  Close's tick. Saved as Word's `c:stockChart` (high-low lines, up/down bars, Close's `dash` marker) and read back as
  Stock, so it round-trips. Insert Chart now previews the chart Insert makes, with that type's own sample data.
  Tests: `chart-expand.test.ts` (variants and samples, drawing, `c:stockChart` written and read back to the same
  variant). Checked in headless Chrome: both variants in the dialog and inserted; Funnel, Waterfall and Histogram
  previews show their own data.

### Built-in engine run live: CPU build on integrated graphics, and a cap on reply length (21.26)

- **Found in the first live run** (Linux x86-64, AMD Radeon 680M, RADV, Mesa 26.2): the app's own download resumed a
  half-finished model and verified it, and the Vulkan engine started in 2 s and rewrote English correctly. But a
  Hebrew translation came back as "????…" and never ended: there was no limit on the reply, so it ran for minutes
  until the context was full. The same request on the CPU path ended properly, and the GPU path was no faster
  (12.3 against 11.2 tokens/s) because integrated graphics share the computer's memory. A newer llama.cpp (b11671)
  on the same GPU was worse.
- **Changed:** the Vulkan build is chosen only for a discrete GPU: NVIDIA, or a card reporting at least 4 GB of its
  own memory (`is_discrete_gpu` in `local_ai.rs`, read from `/sys/class/drm/renderD*/device`; an APU reports only
  its carve-out, 512 MB here). Every request to the built-in engine and to compatible endpoints asks for at most
  4,096 tokens (`max_tokens`), and Ollama for the same (`num_predict`); OpenAI is left alone, as its newer models
  reject `max_tokens`. AI Settings no longer says "No Vulkan graphics card was found" on the CPU build. `install` is
  split so its body (`install_into`) runs from a folder, and an ignored live test (`live_builtin_engine` in `ai.rs`)
  downloads, verifies, starts and streams through the app's own code.
- **Live results after the change (CPU build):** the engine archive (16 MB) installed in 2 s and started in 2 s;
  Qwen2.5 3B: formal rewrite in 4.0 s, a translation in 3.4 s, both ending by themselves; Qwen2.5 7B: started in
  6.7 s, rewrite in 7.2 s, Hebrew translation in 4.2 s (mostly Hebrew; the 3B model mixes other scripts in, which is
  the model's limit, not the app's). Tests: integrated graphics use the CPU build (Radeon APU, Intel), a discrete
  Radeon and NVIDIA use Vulkan; the request body carries the cap.

### Built-in engine: a context size per model, and a plain message when the text is too long (21.26)

- **Missing:** every built-in model ran with an 8,192-token window, while the app sends up to 24,000 characters of
  context. In Hebrew and other scripts that take more tokens per character, or with a long reply, the request
  overflowed and llama-server's raw "exceeds the available context size" was shown.
- **Changed:** each model in `local_ai.rs` has its own `context` (16,384 tokens for the three Qwen2.5 models, which
  take 32K; the cache stays under about a gigabyte even for 7B), passed to `llama-server -c`. A request over any
  provider's window (llama.cpp, OpenAI-style "maximum context length", Anthropic and Ollama "prompt is too long") now
  reads "The text is too long for this model. Select a shorter part of the document, or choose a model with a larger
  context in AI Settings." (`provider_message` in `ai.rs`). Tests: server arguments carry the model's context; the
  three error shapes map to the message and others pass through.

### AI replies no longer garble a character split between network chunks (21.26)

- **Bug:** the streamed reply was decoded chunk by chunk (`String::from_utf8_lossy` on each network chunk in
  `ai.rs`). When a chunk ended in the middle of a multi-byte character (é, Hebrew, an emoji), both halves became
  "�" in the inserted text. Every provider (OpenAI, Anthropic, Ollama, custom endpoints and the built-in engine) went
  through this path.
- **Changed:** `StreamParser` keeps bytes and decodes only whole lines (a line ends at `\n`, which is never inside a
  longer character). Tests: a reply with "Café שלום 😀" cut inside every character, and one byte at a time, for the
  OpenAI, Anthropic and Ollama formats; Ollama and Anthropic streams (pings, `\r\n`, events) across chunks; an
  error in the middle of a stream.

### Header & Footer tab: Previous, Next and Link to Previous

- **Missing:** the tab's Navigation group had only Go to Header and Go to Footer. Word also has Previous, Next and
  Link to Previous.
- **Changed:** Previous and Next step between the header stories in page order (first page, even pages, odd pages;
  `chromeStory` and `chromeStep` in `chrome-editing.ts`), and go to the page where that story first shows; with one
  story both are greyed, as in Word with one section. Link to Previous is listed and greyed with a note: the app has
  one section. Both ribbon layouts; new Previous/Next glyphs (`context-icons.tsx`). The page count is the body
  editor's (while the header is open the tab's editor is the header's). Tests: `chrome-editing.test.ts`. Checked in
  headless Chrome: with Different First Page and Odd & Even on, Next goes page 1 → 2 → 3 and is greyed there,
  Previous comes back.

### A tall header or footer pushes the body away from the page edge (header and footer leftovers)

- **Missing:** the header and footer were a layer of their own over the page. A header taller than the top margin ran
  over the body's text instead of moving it down as Word does (and the same for a footer at the bottom).
- **Changed:** every header and footer box on the pages reports how far it reaches into the page
  (`chrome-editors.tsx`, a `ResizeObserver`; floating pictures are out of the flow and push nothing) to a small store,
  `document/chrome-extent.ts`. `pageMetrics` takes the larger of the margin and that reach, so the body's padding, the
  page gaps, the paginator's page height, the `--page-margin-top/bottom` variables (Header/Footer boundary line,
  rulers) and the column guides all follow it. The paginator lays out again when the reach changes (`pages.ts`; the
  margins are in its signature). The tallest header counts for every page, so a tall first-page header moves the body
  on every page (Word moves it on that page only). Test: `chrome-extent.test.ts`. Checked in headless Chrome: eight
  header lines move the body below them on pages 1 and 2 (three pages become five), emptying the header puts it back;
  eight footer lines push the body up.

### Page Border Options: Align, Always display in front, Surround header and footer (22.4)

- **Missing:** the page border's Options window had only the margins and Measure from. Word's check boxes were not
  shown, read or kept: `w:alignBordersAndEdges`, `w:bordersDoNotSurroundHeader` and `…Footer` in `settings.xml`,
  and `w:zOrder` on `w:pgBorders`. A border measured from the text sat on the margins and did not reach round
  the header and footer as Word's does by default.
- **Changed:** the settings model reads and writes the three settings in schema order (`model.ts`, `wml-read.ts`,
  `wml-write.ts`); the page setup has `borderInFront`, `borderSurroundHeader`, `borderSurroundFooter` and
  `borderAlign` (`page-setup.ts`), mapped both ways in `project.ts` (`w:zOrder="back"` when not in front), and kept
  in the app's own file (fifth `borderplace` field, `header.ts`; older files keep the margins). Measured from the
  text, the border's top and bottom reach to the header and footer unless Surround is off (`pageBorderInset`). The
  Options window (`border-options-dialog.tsx`) has the four check boxes; Align and the two Surround boxes are off
  unless Measure from is Text, as in Word.
- **Not drawn:** Always display in front (the page draws its border under the text either way) and Align paragraph
  borders and table edges; both are kept in the file.
- **Tests:** `page-borders.test.ts` (Word's defaults, settings.xml and `w:zOrder` written and reopened, the inset
  round the header and footer, the app's own file), `borders-shading-dialog.test.tsx` (check boxes, disabled for
  Edge of page). All 802 pass; typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: the Options window with the check boxes greyed for Edge of page; measured from Text
  the border reaches up round the header.

### View Gridlines shows only where a cell side has no border

- **Wrong:** the gridline guide was an `outline` on every cell, painted over the borders, so drawn solid lines (a
  new table's, Grid, a Word table's) looked dashed; and a table with no frame turned the guide off altogether, the one
  case where Word shows it.
- **Changed:** the table is its own layer (`isolation: isolate`) and each cell's guide is a dashed `::before` at the
  back of it (`index.css`), so a drawn line covers the guide and it shows only where a side has no border, as in
  Word. A shaded cell also covers it.
- **Tests:** `table-lines.test.ts` (the guide is under the borders; no outline). All 798 pass; ESLint and Prettier
  clean.
- **Checked:** headless Chrome with three new tables: the default one shows its light solid lines, a 3 pt Grid one
  is solid throughout, and one set to None shows the dashed guides.

### Page Border: sides set from the preview (22.4)

- **Missing:** a page border was always drawn on all four sides; Page Border's preview had no edge buttons, and a
  Word page border on some sides only opened as a full box.
- **Changed:** the page setup has `borderSides` (`page-setup.ts`, `pageSides`), kept in the app's own file (fourth
  field of the `borderplace` mark, `header.ts`), read from the sides Word drew and written for the sides set
  (`project.ts`). Each page draws no line on the sides left out (`pageBorderStyle`, `page-canvas.tsx`; also the
  print frame). Page Border's preview has Word's four edge buttons (`design-dialogs.tsx`): a click turns a side off
  or on; from None it draws that side alone; clicking the last side off leaves no border.
- **Tests:** `page-borders.test.ts` (reads Word's two sides, writes only the setup's sides, no line on the others,
  the app's own file), `borders-shading-dialog.test.tsx` (a side off; one side from None). All 797 pass; typecheck,
  ESLint and Prettier clean.
- **Checked:** headless Chrome: Dashed with Left and Right clicked off draws top and bottom only on both pages; the
  preview shows the same.

### A Word cell's fill and pattern: Borders and Shading opens on them, and changes to them show and save (22.4)

- **Wrong / missing:** in a Word document a cell's shading is drawn from Word's own cell style (`wordCell`), which
  the editor merged after the app's attributes, so a new fill on a Word cell did not show (it was saved). Borders and
  Shading opened on no fill and no pattern for such a cell. No Color or a Clear pattern on it fell back to Word's
  shading on save, and setting only the fill or only the pattern lost the other half of Word's `w:shd`.
- **Changed:** Word's cell style is merged first, so what is set in the app is drawn over it (`table-tools.ts`).
  A Word cell carries its shading as `data-word-shading` (fill, pattern, colour; `wordShadingValue` in
  `cell-edits.ts`, written in `project.ts`), only read, never saved; `readScopedBorders` falls back to it. Clearing
  what a Word cell had is kept as `transparent` / `clear` (`shadeScope`), drawn as none. Saving merges what the app
  set with what Word had (`editedShading`), so a fill alone keeps Word's pattern and a cleared cell writes an
  empty `w:shd`. A new pattern on a Word cell with a pattern of its own is drawn inline over it.
- **Tests:** `word-cell-shading.test.ts` (made, saved, opened as a Word document: the dialog reads it; a new fill
  shows and keeps the pattern; clearing both shows and saves none; a new pattern shows and keeps the fill). All 794
  pass; typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: opened a .docx with a yellow cell with red stripes; Borders and Shading opened on Dk
  Up Diagonal; a red fill then showed with Word's stripes kept.
- **Open:** clearing the pattern of a Word cell that also has diagonal borders hides its diagonals on screen until
  reopened.

### Borders and Shading > Setting: Grid for a table (22.4, eighth part)

- **Missing:** for a table the Setting column had None, Box, All and Custom; Word's Grid (the chosen line outside,
  thin single lines between the cells) was not there, and a cell could hold only one pen for all its sides.
- **Changed:** a cell has `sidePens`, a pen for some of its sides over its `borderPen` (`table-tools.ts`), drawn per
  side (`--cell-border-top` … in `index.css`) and written per side in `w:tcBorders` (`bordersOf`, `sidePensOf` and
  `sidePensValue` in `cell-edits.ts`). `setBordersOnCells` takes an inside pen; `readScopedBorders` reads it back
  when it differs from the outside one. The dialog lists Grid after All for Apply to: Table, previews the inside
  lines thin, applies the chosen line outside and ½ pt single lines in its colour inside, and opens on Grid when
  Apply to moves to Table. All, the Borders menu and an edge click give a cell one pen again; the Border Painter
  replaces only the side it paints.
- **Tests:** `borders-shading-dialog.test.tsx` (Grid's pens, reopened as Grid, All goes back to one pen),
  `cell-edits.test.ts` (a side's own pen in `w:tcBorders`, drawn reopened); `table-lines.test.ts` updated for the
  per-side rule (the line token still applies). All 790 pass; typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: a 3×2 table set to Grid at 3 pt draws 4 px outside and 1 px inside; the preview shows
  the thin inside lines.

### Borders and Shading > Setting: 3-D for a paragraph (22.4, seventh part)

- **Missing:** the Setting column had no 3-D; Word's frame effect on a border (`w:frame`, what 3-D writes) was not
  read or written, so a Word paragraph set to 3-D lost it once edited.
- **Changed:** `Border` has `frame`, read and written after `w:shadow` (`model.ts`, `wml-read.ts`, `wml-write.ts`);
  a paragraph has `borderFrame` (`block-format.ts` on both sides, `home-actions.ts` keys and Clear Formatting). The
  dialog lists 3-D for a paragraph, opens on it and applies it; Box, Shadow or an edge click drops it. The frame
  effect only changes how two-line and 3-D line styles are drawn, none of which the dialog offers, so a 3-D box is
  drawn as the box, as Word draws a single line.
- **Tests:** `paragraph-box.test.ts` (writes `w:frame` on four sides, opens it again, none without it),
  `borders-shading-dialog.test.tsx` (3-D applied, reopened, dropped for Box; not offered in a table), `settingOf`.
  All 788 pass; typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: 3-D in the Setting column under Shadow, selected and applied.

### Shading patterns for table cells (22.4, sixth part)

- **Missing:** Shading > Patterns worked for a paragraph or text only; inside a table it was greyed out. A Word
  cell's pattern (`w:shd` val and color) was not drawn, only its fill.
- **Changed:** cells (`ShadedTableCell`, `ShadedTableHeader`) have a `shadingPattern` attribute, drawn through
  `--cell-pattern` so a cell's diagonal lines are laid over it (`table-tools.ts`, `index.css`). `shadeScope` sets the
  fill, the pattern or both on the selected cells or the whole table, leaving what was not changed;
  `readScopedBorders` reads the shared pattern back, so the dialog opens on it. The dialog's pattern controls work for
  Cell and Table. In .docx a cell's fill and pattern are written as one `w:shd` (`shadingOf` in `cell-edits.ts`), and
  a Word cell's pattern is drawn on opening (`cellCss` in `word-styles.ts`; Solid stays the plain colour).
- **Tests:** `cell-edits.test.ts` (writes `w:shd` with the pattern and colour, draws it reopened),
  `border-painter.test.ts` (pattern over the fill, read back, drawn), `borders-shading-dialog.test.tsx` (a cell,
  then the whole table, reopened on it; this replaces the test that patterns were off in a table). All 785 pass;
  typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: in a new table, yellow fill with red Dk Up Diagonal on one cell, 25% on the next, and
  Lt Grid with a diagonal border on the third, each on its own cell.
- **Open:** a Word cell's pattern is drawn but not read into the cell's attributes, so the dialog does not open on
  it (as with a Word cell's fill).

### A right-click in a table acts on the cell clicked, not the whole table

- **Wrong:** a right-click anywhere inside a table selected the whole table (`object-context-menu.tsx`,
  `targetAtPoint`), so Borders and Shading with Apply to: Cell, Merge Cells and the other menu commands changed every
  cell instead of the one clicked. Found while checking cell shading patterns in Chrome.
- **Changed:** a right-click in a table puts the caret where it was clicked, as Word does, or keeps the selection
  when the click falls inside it (selected cells stay selected); the table menu still opens.
- **Tests:** `object-context-menu.test.tsx` (the caret lands in the second cell; jsdom's click point is stubbed).
  All 785 pass.
- **Checked:** headless Chrome: a right-click in a new 3×2 table leaves no cells selected, and Borders and Shading
  then shades only that cell.

### Page borders in .docx, with Apply to and Options… (22.4, fifth part)

- **Missing:** a page border lived only in the app's own file. A Word document's page border (`w:pgBorders`) was
  not shown, and a border set in the app was not saved to .docx. Page Border had no Apply to (first page only, all
  except first) and no Options… (margins, Measure from), and the border was always drawn on the text margins.
- **Changed:** the section model reads and writes `w:pgBorders` (display, offsetFrom, zOrder and the four sides) in
  schema order (`model.ts`, `wml-read.ts`, `wml-write.ts`). `project.ts` maps it to the page setup and back: the
  first drawn side gives the line, colour and width; Word's element is written unchanged while the setup still
  says the same, so art borders and per-side lines survive; a change writes the setup's line on all four sides.
  The page setup has `borderDisplay`, `borderFrom` and `borderSpace` (`page-setup.ts`; default Word's 24 pt from
  the edge of the page), kept in the app's own file (`borderplace` mark in `header.ts`; older files keep the
  border on the margins). Each page draws the border only where Apply to says, placed in from the page edge or out
  from the text past its line (`showsPageBorder`, `pageBorderInset`, `page-canvas.tsx`). The Page Border tab and
  the ribbon's Page Borders dialog have Apply to (Whole document, This section, First page only, All except first
  page) and Options… (Margin top/bottom/left/right, Measure from). The Options dialog moved to
  `border-options-dialog.tsx`, shared with the paragraph's. A dialog opened from inside another no longer submits
  the outer one too (`word-dialog.tsx`).
- **Tests:** `page-borders.test.ts` (read, keep Word's element and art, write in order, None drops it, pages,
  placement, the app's own file and older files), a Page Border case in `borders-shading-dialog.test.tsx`. All 782
  pass; typecheck, ESLint and Prettier clean.
- **Checked:** headless Chrome: Dashed, All except first page, Measure from Text: page 1 has no border, page 2's
  sits 24 pt out from the text; the dialog's drop-downs no longer clip their text. Not checked in dark mode or Word.
- **Open:** Art (picture borders) is kept from Word but not drawn or offered; per-side page borders; the Options
  check boxes (Surround header / footer, Always display in front); a section of its own for "This section".

### Borders and Shading > Apply to Text: a box, Word's shadow, fill and pattern round selected text (22.4, fourth part)

- **Missing:** Borders and Shading only applied to a paragraph, cell or table. A run's own box and shading in a Word
  file (`w:bdr`, `w:shd` in `w:rPr`) were not shown, and were lost once the run was edited.
- **Changed:** the run model has `bdr` and `shd`, read and written in schema order (`model.ts`, `wml-read.ts`,
  `wml-write.ts`, which now shares `writeShading`). New `document/docx/text-box.ts` maps them to the editor's
  `textBorder` mark (line, shadow, fill, pattern) and draws it (`data-text-border` span; each wrapped line closed);
  `inlines.ts` shows a run's box and saves the mark, and an edited run keeps Word's own `w:bdr` / `w:shd` while the
  editor shows the same (a wave line stays a wave). The mark is in `character-format.ts`, registered in
  `extensions.ts`. Dialog: Apply to lists Text whenever text is selected and starts on it when part of one paragraph
  is selected; for Text the settings are None, Box and Shadow, the preview is a boxed sample, Options… is off, and
  fill and pattern apply to the text (`editor/text-box.ts`: `applyTextBox` changes only what was touched, piece by
  piece, and drops the mark when nothing is left). Opening the dialog brings back the selection a ribbon click
  dropped (`restoreSelection`), as other ribbon actions do.
- **Checked:** `text-box.test.ts` (mapping both ways, `w:rPr` order, one `w:bdr`, reopen, an edit keeps Word's own
  line), `borders-shading-dialog.test.tsx` (starts on Text, Shadow and fill on the selection only, reopened, None
  keeps the fill). Headless Chrome: a selected word gets the shadowed box and yellow fill, Apply to reads Text 3 runs
  out of 3. 775 tests pass; tsc, ESLint and Prettier clean.
- **Open:** Word's 3-D setting; the box's distance from the text (`w:space` on `w:bdr`) is written as 0 and not
  drawn; text boxes are not compared with Word.

### Borders and Shading > Shading > Patterns: Word's 37 patterns over a paragraph's fill (22.4, third part)

- **Missing:** the Shading tab said "Patterns are not supported". A Word paragraph shaded with a pattern (a
  percentage, stripes, grid or trellis) showed only its fill, and a `w:shd` with `val="solid"` and a colour showed
  nothing of the colour; the pattern was lost when the paragraph was edited.
- **Changed:** new `document/docx/shading-pattern.ts`: Word's list in the dialog's order (Clear, Solid (100%), 5% …
  95% with 12.5 / 37.5 / 62.5 / 87.5, Dk and Lt Horizontal, Vertical, Dwn and Up Diagonal, Grid, Trellis), the
  `shadingPattern` value ("pct25 #c00000", colour left out for Automatic), and the CSS that draws it over the fill
  (a percentage as that share of the colour, the rest as repeating gradients). Paragraphs have `shadingPattern`
  (`editor/block-format.ts`, cleared by Clear Formatting). `.docx`: read from and written to `w:shd` `val` and
  `color`, with `fill="auto"` when there is no fill (`docx/block-format.ts`; fill and pattern change together).
  Dialog: Patterns Style and Color (Automatic) under Fill, drawn in the preview; OK applies only the fill or pattern
  that was changed. Inside a table the pattern controls are disabled (cells keep fill only).
- **Checked:** `shading-pattern.test.ts`, `borders-shading-dialog.test.tsx` (a pattern over a fill, reopened and
  cleared; disabled in a table), `paragraph-box.test.ts` (`w:shd` with pattern, colour and fill, and with none, opened
  again). Headless Chrome: yellow fill with red Dk Up Diagonal, 25% automatic and blue Lt Grid each drawn as set,
  dialog preview matches. 771 tests pass; tsc, ESLint and Prettier clean.
- **Open:** patterns on table cells; percentages are drawn as a flat blend, not Word's dots; not compared with Word.

### Borders and Shading > Options…: a paragraph's box stands Word's distance from its text (22.4, second part)

- **Wrong:** a paragraph's border was drawn right on the edge of its text box, so the box touched the letters and,
  with left or right sides, pushed the text inward. `w:space` (Word's distance from text) was written as 1 pt on
  every side and dropped when a file was read, and the dialog had no Options… button.
- **Changed:** a paragraph's box is drawn by a `::before` layer that stands out by the gap plus the line width, as
  Word draws it, so the text keeps its place; top and bottom gaps add to the paragraph's height (`index.css`, driven
  by `--para-{side}`, `--para-{side}-on`, `--para-space-{side}`, `--para-border-width`). Paragraphs have
  `borderSpace` ("top right bottom left" in points; Word's 1 / 4 / 1 / 4 is the default and is not stored)
  (`editor/block-format.ts`, cleared by Clear Formatting in `home-actions.ts`). `.docx`: `w:space` is read into it
  and written per side, rounded and kept within Word's 0–31 pt (`docx/block-format.ts`); left and right now write
  Word's default 4 pt where 1 pt was written before. Dialog: Options… beside Apply to (paragraph only, disabled for a
  table or cell) opens Border and Shading Options with Top, Bottom, Left and Right "From text" fields
  (`borders-shading-dialog.tsx`).
- **Checked:** `borders-shading-dialog.test.tsx` (Options… sets the gaps; disabled for a table),
  `paragraph-box.test.ts` (gaps written and read back; defaults), `borderSpaceValue`. Headless Chrome: the text of a
  bordered paragraph starts at the same x as the plain paragraphs around it (397 px each), the box stands clear of
  the text, light and dark; the Options dialog fits its two columns (the spin inputs first overflowed the right
  edge; fixed with `min-width: 0`). 765 tests pass; tsc, ESLint and Prettier clean.
- **Open:** Word's "Measure from" (page border) and table cell options are not in the Options dialog; the gap was
  not compared with Word side by side.

### Borders and Shading: a paragraph keeps its pen, and Word's Shadow setting works (22.4, first part)

- **Wrong:** a paragraph's border kept only which sides were drawn: the style, colour and width picked in Borders and
  Shading were dropped, and every paragraph border was saved as Word's thin single line. Shadow was shown disabled.
  Changing only the style, colour or width in the dialog applied nothing (only edge clicks counted). `w:shadow` on a
  border in a Word file was dropped when the file was read, so a shadowed box came back plain after a save even when
  nobody touched it. Opening the dialog again while it was open kept the previous dialog's state (it was keyed by
  its tab).
- **Changed:** paragraphs have `borderPen` (the CSS line, as cells have) and `borderShadow`
  (`editor/block-format.ts`), drawn through `--para-border` and a bottom-right shadow in the line's colour
  (`index.css`), cleared by Clear Formatting. `.docx`: `w:shadow` is read and written on every border (`model.ts`,
  `wml-read.ts`, `wml-write.ts`); a paragraph's pen and shadow are read from its first drawn side and written to each
  side (`docx/block-format.ts`, reusing the cells' `borderOf`); the app's own line still reads back as no pen. Dialog
  (`borders-shading-dialog.tsx`): Shadow is a setting for a paragraph (a box that casts one; clicking one edge makes
  it Custom without the shadow), the preview shows it, the dialog opens on the paragraph's pen and shadow, a new pen
  alone is applied to the lines already drawn, and every opening starts fresh. `penLine` / `parsePen` are shared in
  `table-tools.ts`.
- **Checked:** `borders-shading-dialog.test.tsx` (Shadow with a pen, a pen alone, Custom drops the shadow, setting
  names) and `paragraph-box.test.ts` (pen and `w:shadow="1"` written on all four sides and opened again; the app's
  line opens as no pen). Headless Chrome: Home > Borders > Borders and Shading… > Shadow, Dotted, 1.5 pt draws a
  dotted box with its shadow, light and dark. 761 tests pass; tsc, ESLint and Prettier clean.
- **Open:** the text sits against a paragraph's box (Word keeps `w:space` between them and draws the box outside
  the text); Patterns, Options…, Apply to Text, 3-D, Page Border Art and the page-border scopes are the rest of 22.4.

### The Layout Options button beside a selected object is gone

- **Wrong:** a small square button sat at the top right of a selected picture, shape, text box, chart or 3D model and
  opened the wrap choices; it vanished as soon as it was clicked, and everything it offered is already in the
  object's toolbar (Wrap Text: the wraps, Move with Text / Fix Position on Page, More Layout Options…), the ribbon
  and the right-click menu.
- **Changed:** removed at the owner's request. `src/components/layout-options.tsx` deleted with its mount in
  `page-canvas.tsx`; the object toolbar no longer steps aside for it (`object-bar.tsx`); its CSS is gone. The chart's
  Chart Elements, Chart Styles and Chart Filters buttons used its button class and sat 32 px down to leave it room:
  they now have their own class (`chart-side-button`) and start level with the chart's top.
- **Checked:** headless Chrome: a selected 3D model shows only the toolbar above it, no `.layout-options` element.
  756 tests pass; tsc, ESLint and Prettier clean.
- **Open:** the chart's side buttons in their new place were not seen (the scripted browser could not select a
  chart); listed in `verify-list.md`.

### 3D Model Views: Word's named views, drawn by the viewer; Pause and Scenes icons (22.15)

- **Wrong:** the 3D Model Views gallery was six tiles of the model's picture turned flat in the page (0°, 45°, 90°…),
  unnamed, and picking one set a turn that did not face the camera. Word's gallery shows the model itself from named
  sides. Scenes, Pause, Front, Lighting, Presets and Format 3D Model used the lighting or play glyph, or a table
  glyph.
- **Changed:** `src/editor/model-views.ts`: twelve named views (Front, Back, Left, Right, Top, Bottom, Above/Below
  Front Left/Right, Above Back Left/Right), each a turn of the model in its own frame followed by the turn that
  faces its front to the camera (`viewPose`, with rotation matrices read back as yaw, pitch and roll); a registry
  from a model's node view to its running viewer. The viewer (`three-d-viewer.ts`) turns the model about the
  upright first, then tips it (`YXZ`), now applies `roll`, reports its camera and draws the model in every view at
  96 × 72 (cached until the model, format, size or camera changes). `ModelViewTiles` (`object-menus.tsx`) is the
  one gallery for the ribbon (six a row with Word's arrow stack and the full 4 × 3 menu), the single line ribbon and
  the object bar; until the model has loaded a tile shows its picture tilted that way. New glyphs in
  `context-icons.tsx` (Pause, Scenes, Lighting, 3D Model Views); Play 3D is Pause then Scenes, both large, as in
  Word.
- **Checked:** `model-views.test.ts` (each named side lands square on the camera, side views stay upright, a turn
  reads back as the same pose, the registry). Chrome: a cube shows a square face in Front … Bottom; a cone shows its
  side, its tip (Top) and its base (Bottom); picking Top turns the model; the arrows page to the Above/Below row and
  the menu lists all twelve. 756 tests pass; tsc, ESLint and Prettier clean.
- **Open:** the names are the usual Word view names, not checked against Word's own tooltips; Word's camera and
  rotation from a `.docx` (`am3d:camera`, `am3d:trans`) are still not read. A model turned in the app with both a
  turn and a tip before this change shows slightly differently live (the order of the two turns changed); its saved
  picture does not change.

### Comments: Word's red active range, anchor line and card beside the page (22.18)

- **Wrong:** the open comment's range was tinted in the theme blue with an underline and its card had a grey
  border; Word draws the active range in red with a bracket at each end, outlines the card in red and joins them
  with a line. The card opened over the document, left of the margin marker, and going to a comment (margin marker,
  Review panel, Next/Previous) selected its text, so the selection's blue hid the range's colour.
- **Changed:** `src/editor/comment-anchor.ts`: `commentAnchorPoints` (the line from the range's last line to the
  card: straight when the card is level with it, with a short bend otherwise, none when the card covers the range)
  and `markCommentEnds` (the first and last piece of the active comment carry the brackets, as a range is split
  into several marks where its formatting changes). `comment-markers.tsx` draws the line as a fixed SVG under the
  card and places the card beside the page when there is room, over the document otherwise. `selectComment`
  (`editor/comments.ts`) now puts the caret at the start of the range instead of selecting it. `index.css`: new
  `--app-comment-active` token (light `#c50f1f`, dark `#e5534b`), used by the range, the line, the card and the
  Review panel's active card.
- **Checked:** `comment-anchor.test.ts` (straight, bent, card on the left, card covering the range, bracket
  classes). Chrome: a comment on the last word opens beside the page with the red bracketed range and the line, in
  light and dark; in a 1000 px window the card sits over the page and the line still reaches it. 750 tests pass;
  tsc, ESLint and Prettier clean.
- **Open:** the line is drawn only for the open card, not for the Review panel's cards. A React "error during
  concurrent rendering … able to recover" is logged on every page load once the first-run setup has been answered;
  it is there with this change undone too, so it is older and not yet traced.

### Insert > 3D Models > Online inserts the model picked, not a cube

- **Wrong:** picking a Poly Haven model in the 3D Models library inserted the "cube" preset with the catalog
  thumbnail as its picture; the model file was never downloaded, so the page showed a cube where the tile showed
  a chair. In the desktop app the catalog and the thumbnails were blocked as well: the Content Security Policy
  listed neither Poly Haven's hosts nor Iconify's.
- **Changed:** `src/editor/polyhaven.ts` downloads the model's glTF at the smallest resolution offered with the
  `.bin` and textures it includes (`api.polyhaven.com/files/{id}`, files on `dl.polyhaven.org`, CORS open), and
  `src/editor/gltf-pack.ts` packs them into one `.glb` (buffers and images moved into a single BIN chunk) so the
  viewer, the local-file path and a Word model part all take the same thing. The library
  (`src/components/model-library.tsx`) stays open with the progress in its footer while the file comes in, then
  inserts the model with the thumbnail as its poster; a failure is reported in the footer and leaves the library
  open; the tiles wait meanwhile (`.asset-library-tile:disabled`). `src-tauri/tauri.conf.json`: `connect-src`
  gains `api.polyhaven.com`, `dl.polyhaven.org` and `api.iconify.design`, `img-src` gains `cdn.polyhaven.com`, in
  both `csp` and `devCsp`.
- **Checked:** `gltf-pack.test.ts` (buffers and images packed with their offsets, data URIs, file lookup by path
  or name, a missing file refused, a buffer-less glTF). Chrome: Insert > 3D Models > Online > Arm Chair 01
  downloads and appears as the live, textured chair that turns; tsc, ESLint and Prettier clean.
- **Open:** a model inserted from the library or a local file is still saved to `.docx` as its picture only; the
  `.glb` travels only for a model opened from Word (`modelPart` in `docx/inlines.ts`). The downloaded file is not
  cached, so inserting the same model again downloads it again.

## 2026-10-24

### A Word 3-D model that fails to load no longer turns blank; the desktop app can load it at all

- **Wrong:** reported as "the 3D model did not show up" in f24. In Chrome the model showed (Word's picture for the
  fixtures' stub `.glb`, the live creature for `123.docx`), but two defects stood behind the report. The desktop
  app's Content Security Policy had `blob:` in `img-src` and not in `connect-src`, so the GLTF loader's fetch of
  the model's blob URL was blocked and a Word model could never load there. And the viewer removed the stand-in
  before measuring the loaded scene: a file with no scene (the fixtures' 52-byte `.glb`) threw after the removal,
  leaving an empty view, and the first turn, resize, format change or Play 3D captured that empty canvas as the
  model's picture, which then stood for it in the page, in print and in the saved `.docx` (a turned model is
  written as the app's picture).
- **Changed:** `blob:` added to `connect-src` in both `csp` and `devCsp` (`src-tauri/tauri.conf.json`).
  `src/editor/three-d-fit.ts` (`fitLoadedModel`) measures the loaded scene and says when there is nothing to
  draw; the viewer (`three-d-viewer.ts`) then keeps the stand-in and the picture, takes no snapshot until a model
  has loaded (`modelReady`), carries the pose the stand-in was turned to over to the loaded model, and sets Word's
  picture as the poster before the WebGL renderer is made; the node view (`three-d-model.ts`) shows the picture
  when the viewer cannot start (no WebGL).
- **Checked:** `three-d-fit.test.ts` (no scene, no extent, near units, far units); `model3d-import.test.ts` now runs
  on f22 and f24. Chrome: f24 keeps Word's picture after a turn; `123.docx` turns live. 12 tests pass; tsc and
  ESLint clean.
- **Open:** the desktop app was not run (listed in `verify-list.md`); Word's camera pose and animation are still not
  used, so the live model's pose differs from Word's poster frame.

### Shapes to Word and back (Document1.docx) — commit 8f1c262

- **Wrong:** a Lightning saved from the app opened in Word bigger and at a different slant; a shape added in Word
  (Explosion: 8 Points) did not appear in the app; a bolt turned in Word was reported cut off on reopening.
- **Cause:** the app drew shapes letterboxed in their box while Word stretches a preset over its whole extent;
  the app's lightning geometry was not Word's; `irregularSeal1` had no variant, so it opened as an empty run;
  theme-colour glow and three-stop gradients were not read.
- **Changed:** shape figures stretch to their box (`shapeViewBox` + `preserveAspectRatio="none"`, non-scaling
  strokes, flips and wrap contour on the same box) in `src/editor/insert-blocks.ts`, `shape-style.ts`,
  `wrap-contour.ts`; Lightning and Explosion drawn with Word's `lightningBolt` / `irregularSeal1` geometry;
  `irregularSeal1` → `burst` ("Explosion: 8 Points") in `src/document/docx/shape-import.ts`; first gradient stop
  as fill, theme glow, reflection tolerance in `shape-effects.ts`.
- **Checked:** tests in `shape-import.test.ts`, `shape-write.test.ts` (734 pass); Chrome shows both shapes.
- **Open:** the cut-off bolt was not reproduced in Chrome (desktop app unchecked); the other presets are still
  hand-drawn approximations of Word's geometry.

### Verify list created

- `docs/verify-list.md` collects every "not checked / not verified" note from `next-todo.md`, grouped by the
  environment needed (Word, Chrome, desktop app), with checkboxes.
