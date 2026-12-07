# Verify list

Things that were built and unit-tested but **not yet looked at in the real environment**. Each line names
the environment it needs. Tick a line (change `- [ ]` to `- [x]`, add the date) once it has been checked,
or move it to the matching section of `next-todo.md` as a bug if it fails. Nothing here needs new code
until a check fails. Collected on 2026-10-24 from the "not checked / not verified" notes in `next-todo.md`.

## Needs Microsoft Word (open the saved .docx in Word)

- [ ] **1.5.0 text boxes of paragraphs (2026-12-07)** — the Notify letter in the desktop app: each page's box shows
      its two headings spaced apart and the numbered steps with grey numbers, as in Word; type in a box and press
      Enter (a new paragraph), save, open in Word: the box keeps its headings' spacing and its numbered list; an
      untouched box is unchanged. Link two of the app's text boxes and type past the first: the text flows on, and
      the save opens in Word as one chain.
- [ ] **1.4.3 empty header (2026-12-04)** — the Google Docs résumé in the desktop app starts its name about 19 px
      from the top, as in Word; save it, open it in Word: unchanged.
- [ ] **1.4.2 shapes in a line (2026-12-04)** — the thesis in the desktop app: grey boxes over "Figure 1. Figure
      Title." (page 22) and "Figure 2" (page 27); save it, open it in Word: the boxes are still there, in line.
- [ ] **1.4.1 running heads (2026-12-03)** — in the desktop app the LibreOffice manual's headers name each page's
      chapter (page 10: "Basic Parts of a Custom Shape …First Look at Element <>"); save it, open it in Word: Word
      shows the same heads.
- [ ] **1.4.0 EMF pictures and frames (2026-12-03)** — open the LibreOffice manual in the desktop app (Linux and
      Windows): its shapes (pages 15, 39) draw as in Word; save it and open the save in Word: the same pictures and
      Figures 8 and 9 as the original.
- [ ] **1.3.5 index from LibreOffice (2026-12-03)** — save the LibreOffice manual: Word shows the index with its
      right-aligned page numbers and dot leaders as in the original (the `\e` tab is now read into the instruction).
- [ ] **1.3.4 floating figures in a section with other margins (2026-12-03)** — save the LibreOffice manual after
      moving one right-aligned figure in chapter 2 and one left alone: in Word the moved one sits where the app put
      it, the other at the column's right edge as before (the save reads positions with the figure's own section).
- [x] **1.3.1 saves of the public documents in Word (2026-12-01)** — the form, a letter, the CV, the résumé, the
      thesis and the LibreOffice manual open in Word after a save with their page counts (the manual 130 for 129,
      see `V1_SCOPE.md`); 0 new validator errors (the manual keeps LibreOffice's own 23).
- [x] **Stock photos and alt text in Word (2026-11-16)** — the photos show; Word keeps their descriptions when it saves.
- [x] **Quick Tables and app-made tables in Word (2026-11-16)** — the seven built-ins render across the text width
      with their lines, shading and cell margins, as in the app; 0 validator errors.
- [x] **An ordinary Insert Table in Word (2026-11-16)** — a 3 by 3 table made in the app renders in Word across the
      text width in even columns, its text inside the cell margins.
- [x] **Excel Spreadsheet (2026-11-16)** — the app's sheet renders in Word as in the app and Word re-saves it as an
      embedded `Excel.Sheet.12` object, which the app opens with the same grid; 0 validator errors.
- [ ] **Excel Spreadsheet opens in Excel** — double-click the app's sheet in Word: Excel opens the workbook with the
      same cells and formulas.
- [x] **Drop caps (2026-11-16)** — Word's Dropped / In margin frames open as the paragraph's drop cap and re-save as
      they were; the app's 5-line Georgia drop cap and an In margin one render in Word as in the app; 0 validator errors.
- [x] **Selection pane names and Hide (2026-11-16)** — a Word file with Frame 6 and Heart 7, renamed and hidden in the
      app and saved: Word hides the frame and keeps the new name, and re-saves `name` and `hidden="1"` on `wp:docPr`;
      0 validator errors.
- [x] **Paragraph boxes and lines between (2026-11-16)** — Outside / All Borders over three paragraphs each: the app
      draws one box and the lines between, as Word does; Word re-saves the app's `w:between`.
- [x] **Underline types (2026-11-16)** — the app's file with all 17 types and two colours: Word draws each one and
      re-saves every `w:u` value and colour unchanged; the Open XML validator reports 0 errors.
- [x] **Optional fonts (2026-11-16)** — a document in Georgia, rendered by Word in the VM and by the app with
      Gelasio downloaded: the same 7 lines with the same last words. Before the download (Noto Serif) it was 6 lines.
- [x] **Mail merge main documents (2026-11-16)** — checked in Word in the VM: a main document saved by the app opens
      with its merge fields, and Word's merge of it with the same CSV matches the app's merge line for line.
- [ ] **Envelopes and labels in Word (2026-11-16)**: an envelope (Size 10, DL) and a sheet of Avery 5160 / L7160
      labels made in the app print on the right spots when opened in Word: the page size, the delivery address
      position, and each label's exact row height.
- [ ] **Mailings in the desktop app (2026-11-16)**: Use an Existing List and Choose from Outlook Contacts open .csv,
      .xlsx and .vcf through the system file dialog, and Edit Individual Documents opens Letters1 in a window of its own.

- [x] **Outline levels 7-9 (2026-11-14)** — checked in Word in the VM: a heading demoted past Heading 6 in the app's
      Outline view opens in Word at outline level 7, and a paragraph Word set to level 8 opens in the app at level 8.

- [x] **Citations, bibliography and sources (2026-11-14)** — checked in Word in the VM: an app-made document in each
      of APA, Chicago, Harvard, IEEE, MLA and Turabian opens with that style and its 9 sources in Source Manager;
      Update Field gives the same citations and bibliography (IEEE as a table); Word keeps the app's citations on save.
- [ ] **Language on text (2026-11-14)**: a phrase marked Dutch in the app shows "Dutch (Netherlands)" in
      Word's status bar with the caret in it, and a word marked "Do not check spelling or grammar" gets no red
      underline in Word; a Word document with a German paragraph opens in the app with "German" in the status bar.
- [ ] **List numbering in Word (2026-11-15)**: in a document saved from the app, right-click a numbered item in
      Word: Restart at 1 / Continue Numbering behave there as they did in the app. Open a Word document with restarted
      and continued lists in the app, change nothing, save: Word still numbers it the same. Adjust List Indents values
      set in the app show in Word's own Adjust List Indents dialog.
- [ ] **Design tab in the desktop app (2026-11-14)**: Save Current Theme… writes a `.thmx` that Word's Themes >
      Browse for Themes… loads; Browse for Themes… in the app loads a `.thmx` saved by Word; a custom colour scheme made
      in the app shows its colours in Word's Design > Colors after the document is saved.
- [ ] **Edit Citation and placeholders in Word (2026-11-14)** — a citation edited in the app (pages 12, author
      suppressed) shows the same in Word's Edit Citation; a placeholder shows with a ? in Word's Source Manager.

- [ ] **Footnotes and endnotes (2026-11-14)** — a document with a footnote and an endnote inserted in the app, one
      with a custom mark (†), and options set to a, b, c starting at 3 with Restart each page, opens in Word with the
      same marks; Word's Footnote and Endnote dialog shows those options; a Word document whose footnote was converted
      to an endnote in the app shows it as an endnote with its text, and Word opens it without a repair prompt.

- [ ] **Restrict Editing, Lock Tracking and formatting changes (2026-11-14)** — a document protected in the app for
      Comments with the password "secret" opens in Word as protected for comments, and Word's Stop Protection accepts
      "secret" (the SHA-512 hash the app writes) and refuses anything else; Lock Tracking with a password keeps Word's
      Track Changes button locked; text made bold in the app with Track Changes on shows in Word as "Formatted: Font:
      Bold" and Reject takes the bold off. A document Word protected opens in the app protected the same way.

- [ ] **Table of Figures and Index (2026-11-14)** — a document with a table of figures, a table of contents and an
      index (bold page, subentry, "See" cross-reference) made in the app opens in Word with the same entries; F9 in Word
      changes neither table's entries; Ctrl+click on a figure entry goes to its caption. A Word document with a table of
      figures opens as one (Update fills it with captions, not headings) and is saved back unchanged.
- [ ] **Captions and cross-references (2026-11-14)** — a document with two figure captions, a Roman-numbered table
      caption and cross-references (label and number as a hyperlink, above/below, page number, a heading's text) opens
      in Word with the same numbers; F9 in Word changes nothing; Ctrl+click on a reference goes to the caption; Word's
      Cross-reference dialog lists the app's captions. A Word document with captions opens in the app and new captions
      continue Word's numbering.
- [ ] **Insert Table and Convert Text to Table (2026-11-14)** — a table made with a fixed column width of 3 cm, one
      made with AutoFit to window and one converted from tab-separated text open in Word with the same column widths
      (Table Properties shows the fixed width / 100% preferred width, and the fixed one does not grow as you type).
- [ ] **Templates and macro-enabled files (2026-11-14)** — open a real .docm with a macro, save it as .docm and run
      the macro in Word; save it as .docx (answer Yes) and check Word opens it without a repair prompt; save any
      document as .dotx and check Word's File > New > Personal lists it as a template.
- [ ] **Footnotes and endnotes drawn (2026-11-14)** — a long Word document with footnotes on several pages: each
      page's footnotes sit at its foot below Word's separator, and the page breaks where Word's do. Also a footnote
      referenced inside a table that breaks across pages (not placed yet, see `next-todo.md`).
- [ ] **DATE field formats (2026-11-14)** — fields with `\@ "dddd, d MMMM yyyy"` and `\@ "h:mm am/pm"` show the same
      text in the app as in Word on a non-English system locale.
- [ ] **Runs that turn off their style, highlight, automatic colour (2026-11-13)** — a form whose heading-styled
      paragraphs turn bold/italic off per run, with yellow highlights and a dark header row in automatic colour,
      looks the same in Word and the app (`npm run audit:docx` reports no differences). Saved after adding a
      magenta and a light-yellow highlight in the app, it opens in Word with both (magenta as a highlight, the other as
      shading) and nothing else changed. Also check in Word whether automatic text is white on a dark highlight
      (dark blue) and on a mid fill (#808080, #4472C4), to settle the threshold in `autoColorRule`.
- [ ] **Word's picture formatting read back (2026-11-12)** — in Word, give a picture Corrections (Brightness +20%,
      Contrast −40%), Transparency 30%, a dotted blue border, an outer shadow and a glow. It opens in the app with
      them. Saved unchanged it opens in Word as it was; after changing the brightness in the app it opens in Word
      with the new brightness and the rest kept, with no repair prompt.
- [ ] **Section breaks and column blocks saved (2026-11-11)** — in the app, insert Layout > Breaks > Next Page and
      Continuous, and Columns > Selected text with three columns on one paragraph. Saved, the file opens in Word with
      the same breaks (Next Page on a new page, Continuous on the same page) and that paragraph in three columns. A
      Word file with a one-column title, a continuous break and two columns opens in the app with the title across.

- [ ] **Long continuous section of columns (2026-11-12)** — a Word document with a long three-column section ending
      in a continuous break, then one column: the app's pages break where Word's do, within a line or two, and the
      last page's columns are balanced as in Word.
- [ ] **Picture on a section's page (2026-11-11)** — a Word document with a portrait section and a landscape one, and a
      picture wider than the portrait page on it: the app draws it from the same place as Word and cut at the
      portrait sheet's edge.
- [ ] **Ruler column drag per section (2026-11-11)** — give the first section of a two-section document two columns,
      drag the ruler's column gap there and save: Word shows that section's new gap and the other section's columns
      unchanged.
- [ ] **Sections with different columns (2026-11-11)** — a Word document with a three-column section and a two-column
      one, and one with a Left (unequal) section, opens in the app with each section's columns as Word draws them.

- [ ] **Columns fill from the first (2026-11-11)** — a two-column Word document with a few lines, a page break, then
      a few more lines: in the app, as in Word, each page's lines stay in the left column and the second page's text
      starts at its top margin.

- [ ] **Pages of different sizes (2026-11-11)** — a Word document with a portrait section, then a landscape one,
      looks the same in the app as in Word's Print Layout: the portrait page centred above the landscape pages, each
      with its text at its own margins. Printed from the app, the landscape pages come out landscape.

- [ ] **Columns per section (2026-11-11)** — a Word file with a one-column title section and a two-column body opens
      in the app with the title across the page. Set the title section to Three with Layout > Columns and save:
      Word shows three columns there and two in the body.

- [ ] **Paper and orientation per section (2026-11-11)** — in a document with a portrait section and a landscape
      section, set the first to Letter, 3 cm left margin with Apply to: This section. Saved from the app, it opens in
      Word with only that section changed, and the landscape section as it was.

- [ ] **Link to Previous and page numbers per section (2026-11-11)** — in the contract, unlink the last section's footer
      and type in it, and link the body's header to the cover's. Saved from the app, it opens in Word with Link to
      Previous off for that footer (with the text) and on for that header. Bottom of Page with the caret in the body
      numbers the body's pages in Word too.

- [ ] **Lists sharing an abstract numbering (2026-11-11)** — a Word document with a numbered list, a paragraph, then
      the list continued with Continue Numbering, and another restarted at 1, opens in the app numbered as in Word.

- [ ] **Picture bullets and restarted lists (2026-11-11)** — a Word document with a picture bullet list (Define New
      Bullet > Picture) and a numbered list restarted at 1 opens in the app with the picture as the bullet and the
      restart. Saved from the app after an edit, it opens in Word with both unchanged.

- [ ] **Page numbers and Page Setup per section (2026-11-11)** — the contract saved from the app opens in Word with
      page 0 on the cover and 1 on the first agreement page. A section given Start at 3 and i, ii, iii in Format
      Page Numbers, and a 5 cm top margin with This section, opens in Word with Format Page Numbers and Page Setup
      showing the same for that section only.

- [ ] **Per-section headers and margins (2026-10-29)** — open a Word file with sections that have different headers
      (a cover page and a body with a logo header). Each section's pages show their own header and top margin. Edit the
      header on a body page, save, and open in Word: the body section has the edited header, the cover is unchanged,
      and a later section that was Linked to Previous still is.

- [ ] **Section breaks, page clip, see-through fills (2026-10-29)** — a Word document with next-page section breaks
      opens in the app with each section on a new page, the same page count as Word (fonts allowing); a shape with
      a transparent fill edited in the app (moved, recoloured) opens in Word still see-through.
- [ ] **Content controls opened as text (2026-10-29)** — a document whose text sits in a cover page or rich text
      control, edited inside the control and saved from the app, opens in Word with the control still there (Insert
      Cover Page offers to replace it) and the edit inside it.
- [ ] **List items with their own indent (2026-10-29)** — `Case 00512196 summary.docx` opens in the app with each
      bullet and number line breaking where Word breaks it, and saved from the app after an edit opens in Word with
      the same indents.
- [ ] **Picture alignment and margin-relative footer pictures (2026-10-28)** — a picture centred or right-aligned in
      the app opens in Word aligned the same; a Word document with a footer picture placed relative to the margin shows
      it at the same place in the app and, saved from the app, in Word.
- [ ] **Tables text wraps around (22.10, 2026-10-27)** — a table set to Around, one at Right / Top of the margin and
      one dragged into a paragraph open in Word at the same places with the text wrapped the same way; a Word document
      with floating tables opens in the app with them in place.
- [ ] **Table Properties (22.10, 2026-10-26)** — a table given an indent, cell spacing, default and cell margins,
      Exactly row height, no break across pages, No wrap and a percent width opens in Word with the same values in
      its Table Properties; a Word table with these set opens in the app's dialog with them.
- [ ] **Surface charts (22.6, 2026-10-26)** — each of the four variants saved from the app opens in Word as that
      surface type with the same bands; a Word surface or contour chart opens in the app as the same variant.
- [ ] **Treemap and Sunburst (22.6, 2026-10-26)** — saved from the app, they open in Word as a column chart and a
      doughnut of the leaves.
- [ ] **Box & Whisker (22.6, 2026-10-26)** — a Box & Whisker chart saved from the app opens in Word as a clustered
      column chart of the medians (Word cannot be given the box itself without `chartex`).
- [ ] **Stock charts (22.6, 2026-10-26)** — a High-Low-Close and an Open-High-Low-Close chart saved from the app open
      in Word as stock charts (Change Chart Type shows Stock) with the same lines, ticks and up/down bars; a Word
      stock chart opens in the app as Stock.
- [ ] **Tall header pushes the body (2026-10-26)** — a Word document whose header is taller than the top margin starts
      its body text at the same place in the app as in Word, and has the same number of pages.
- [ ] **Page border Options check boxes (22.4, 2026-10-26)** — Surround header off, Always display in front off and
      Align on, set in the app, open in Word's Options window the same; a border measured from text reaches round
      the header in both.
- [ ] **Page border on some sides (22.4, 2026-10-26)** — a page border set in the app to top and bottom only opens in
      Word the same (Page Border preview shows two sides); a Word page border on some sides opens so in the app.
- [ ] **Edited Word cell shading (22.4, 2026-10-26)** — in a Word table with a patterned cell, a new fill set in the
      app saves with Word's pattern kept, and No Color + Clear saves an unshaded cell, as Word shows them.
- [ ] **Table Grid border (22.4, 2026-10-26)** — a table set to Grid at 3 pt in the app opens in Word with the thick
      outside and ½ pt inside lines.
- [ ] **Paragraph 3-D border (22.4, 2026-10-26)** — a paragraph set to 3-D in the app opens in Word with Borders and
      Shading showing 3-D; a Word paragraph set to 3-D keeps it after an edit and save in the app.
- [ ] **Cell shading patterns (22.4, 2026-10-26)** — cells given yellow + red Dk Up Diagonal, 25% and Lt Grid in the
      app open in Word with the same shading (Shading tab shows the pattern); a Word table with patterned cells looks
      the same in the app.
- [ ] **Page borders in Word (22.4, 2026-10-26)** — a dashed red page border set in the app to All except first
      page, 24 pt from the edge of the page, opens in Word the same (Page Border tab shows it); one measured from
      Text sits as far from the text as in the app; a Word page border (and an Art one) is shown or kept after a
      save from the app.
- [ ] **Borders and shading on text (22.4, 2026-10-26)** — a word boxed with Shadow and a yellow fill in the app opens
      in Word the same (Borders and Shading shows Apply to: Text); a Word run with a box and shading looks the same in
      the app and keeps its line after an edit elsewhere in the paragraph.
- [ ] **Paragraph shading patterns (22.4, 2026-10-26)** — a paragraph with yellow fill and red Dk Up Diagonal, one
      with 25% and one with Lt Grid open in Word with the same pattern (Shading tab shows it); a Word paragraph with a
      pattern looks the same in the app (percentages are a flat tint here).
- [ ] **Paragraph border distance from text (22.4, 2026-10-26)** — a paragraph set in Options… to 6 / 12 pt opens in
      Word with the same gap (Options shows it); a Word paragraph's box sits as far from its text in the app as in
      Word.
- [ ] **Paragraph border pen and Shadow in Word (22.4, 2026-10-26)** — a paragraph given Shadow, Dotted, 1.5 pt,
      red in the app opens in Word with the same box (Borders and Shading shows Shadow); a Word paragraph with a
      shadowed border keeps it after a save from the app.
- [ ] **Native shapes (20.9 / 22.11 / "Native Word shapes")** — partly checked 2026-10-24 with Document1.docx: Lightning
      and Explosion: 8 Points round-trip (fixed, see next-todo); the other presets still unchecked. — a shape drawn in the app saves as `wps:wsp`
      (preset geometry, fill, outline, size, rotation, flips, wrap, place, `a:prstDash` dashes, two-stop
      `a:gradFill` gradients, `a:effectLst` shadow / glow / soft edges / reflection, and the 2026-10 preset
      batch: arrows, moon, cloud, donut, lightning bolt, can, smiley, sun, flowchart shapes, wave, plaque,
      block arc, no symbol). Open in Word: each preset is the right shape, right colour, right size and place.
      The drawing has no `mc:AlternateContent` VML fallback, so also confirm current Word does not complain.
- [ ] **Charts as real Word charts (20.8 #8)** — save a chart, open in Word, edit it there, save, reopen in
      the app: the chart matches in light and dark. Includes error bars, drop lines, high-low lines, up/down
      bars (`c:errBars` / `c:dropLines` / `c:hiLowLines` / `c:upDownBars`), which were not checked in Word.
- [ ] **SmartArt (22.1)** — SmartArt made in the app saves as its picture with the graphic inside; after save
      and reopen, the new levels, direction and style come back.
- [ ] **Paragraph dialog flags (22.8)** — Suppress line numbers, Don't hyphenate, Textbox Tight wrap, Keep
      lines together, Page break before, Collapsed by default: each round-trips to .docx
      (`w:suppressLineNumbers`, `w:suppressAutoHyphens`, `w:textboxTightWrap`) and Word shows the same.

- [ ] **Shape text WordArt Styles (2026-11-12)** — give a shape text, then Shape Format → Text Fill red, Text
      Outline blue, Text Effects → Shadow. Saved, Word shows the text red with a blue outline and a shadow, and no
      repair prompt.

- [ ] **Adjustment handles (2026-11-12)** — Insert a Rounded Rectangle and drag its yellow handle; insert (or open)
      a Division sign and drag its three handles. Saved, Word opens the shapes with the same corners, dots and bar,
      and its own yellow handles start where the app's were.

- [ ] **Space after at the page foot (2026-11-12)** — a document of one-line paragraphs with 50 pt after each:
      the same paragraph is the last on page 1 in Word and in the app (its space after runs past the foot).

- [ ] **Sections of other columns as blocks (2026-11-12)** — a document of two sections each starting a page, two
      columns then three: opened, edited (a paragraph added in each) and saved, Word shows the same two sections
      with two and three columns, no extra continuous section, and paragraphs split between columns at the same
      places.

## Needs Chrome (the web build in a browser)

- [x] **Stock Images (2026-11-16; headless Chrome, light and dark)** — categories, a search, More pictures, two photos
      inserted with their alt text; no overflow.
- [x] **Quick Tables (2026-11-16; headless Chrome, light and dark)** — the gallery opens upward with one scrollbar;
      a click inserts the table.
- [x] **Insert > Table > Excel Spreadsheet (2026-11-16; headless Chrome, light and dark)** — inserts the sheet;
      typing with Enter fills cells and formulas show their values.
- [x] **Excel Spreadsheet in the desktop app (WebKitGTK)** — insert, type, Add Row / Add Column, save and reopen.
      Checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check: 5, 7 and =A1+B1 (12) typed, a row and a column added, saved (embedded workbook and
      preview, 0 validator errors), reopened from Recent with the values and formula. On reopening the sheet shows only
      the cells in use (the empty row and column added are not kept); noted in `next-todo.md`.
- [ ] **Edit in Cells on Windows and macOS** — the button opens the sheet in Cells and Cells' changes come back
      (checked on Linux only; Windows shows its own "find an app" prompt when Cells is not installed).
- [x] **Drop Cap menu and Drop Cap Options… (2026-11-16; checked in headless Chrome, light and dark)** — tiles show
      the current position; the dialog sets lines, font and distance; None clears; In margin keeps the text edge.
- [x] **Drop caps in the desktop app (WebKitGTK)** — drawn with `initial-letter` (and `-webkit-initial-letter`):
      check a 3-line drop cap draws over three lines in the Tauri build. Checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check: Insert > Drop
      Cap > Dropped draws over three lines and line 4 starts at the margin. Found there and fixed: Enter at the end of
      a drop-capped paragraph gave the new paragraph a drop cap too (`block-format.ts`).

- [x] **Select Objects and the Selection pane (2026-11-16; checked in headless Chrome, light and dark)** — Home >
      Select lists Select Objects and Selection Pane…; the pane shows Word's names, top of the stack first; click
      selects, double-click renames, Hide All / Show All, Send Backward and Undo; Select Objects drags a rectangle
      that picks both shapes, and Esc ends it. The pane never scrolls sideways.
- [ ] **Selection pane drag to reorder (2026-11-16)** — drag a row onto another: the object moves to that place in
      the stack (only checked through the function; drag and drop is not driven in the headless check).

- [x] **List right-click menu (2026-11-15; checked 2026-11-15 in headless Chrome, light and dark)**: right-click a numbered list item: Adjust List Indents…, Restart at 1,
      Continue Numbering (greyed out on the first list), Set Numbering Value…; on a bullet only Adjust List Indents….
      Both dialogs fit without scrolling and read well in light and dark; the Preview number matches the list's format.

- [ ] **Multiple Pages with columns (2026-11-11)** — a two-column document long enough to reach the second column on
      its last page, in View > Multiple Pages: each column's text is in its own column, and typing there keeps it so.

- [ ] **Basic Cycle with many items (2026-11-11)** — in a real document, add shapes to a Basic Cycle up to 10 and
      type long text in some: the shapes shrink apart, arrows stay between them, and the text shrinks together while
      typing, in light and dark mode.
- [ ] **Word list markers (2026-10-29)** — open Word files with `a)`, `i.`, `1.1` and bullet lists (Symbol,
      Wingdings, `o` in Courier New) next to Word: each marker reads and sits as Word's. Add, delete and Tab an item:
      the numbers follow.
- [ ] **Word list levels' own look (2026-10-29)** — next to Word: a list with right-aligned roman numbers, a long
      `Article 1.` marker, a level with a space after its number, a legal `1.1` under a roman level, and a marker in
      its own size and colour. Export to HTML and PDF: the same markers.
- [ ] **Footer cloud (2026-10-29)** — the contract's agreement pages: the page number sits inside the flipped cloud
      as in Word; open and save, then open in Word: the cloud is still flipped.

- [ ] **No pill over a table's last row (2026-10-27)** — in the desktop app, hover over the last row of a table as
      wide as the text, and of one widened past the margin: no scrollbar shows.
- [x] **Tables text wraps around, Table Positioning, dragging a table (22.10, 2026-10-27)** — checked 2026-10-27 in
      headless Chrome.
- [x] **Same, in the desktop app** — drag a table by its move handle at 150% zoom; a floating table near the foot of
      a page, and on page 2. The drag at 150% checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check: the handle ends where the mouse is let go
      and the text wraps beside the table. Near the foot of a page and on page 2 not tried.
- [x] **Right-click keeps a selected table, column or row (2026-10-27)** — checked 2026-10-27 in headless Chrome.
- [x] **Table Properties dialog and right-click (22.10, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Table Properties, in the desktop app** — right-click a selected table: one menu, Table Properties... opens
      with the selection kept. Checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check. Found there and fixed: a right-click low in the window
      ran the table menu off the bottom of the window (Table Properties out of reach); it now opens upward
      (`object-context-menu.tsx`).
- [x] **Stock charts and Insert Chart previews (22.6, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Box & Whisker chart (22.6, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Treemap and Sunburst charts (22.6, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Surface chart previews (22.6, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Table column auto-fit, steady cell marks, live row resize (22.10, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [ ] **Header and footer tables (2026-10-26)** — in the desktop app, insert a table in the header and in the footer, type in its cells, drag its row and column borders, close and reopen.
- [ ] **Same, in the desktop app** — double-click a column border, click in and out of a table with long cell text, drag a row border at 150% zoom; select the whole table and double-click a column border and a row border.
- [x] **Treemap / Sunburst data sheet (22.6, 2026-10-26)** — checked 2026-10-28 in headless Chrome: the rows run branch, stem, leaf, size (only Size has a header in row 1; compare Word's sample sheet); retyping B2 regroups the data. Fixed on the way: text in the sheet was right-aligned like numbers (now left, numbers right, as in Excel).
- [x] **Header & Footer Previous / Next (2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Tall header or footer pushes the body (2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Page border Options check boxes (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **View Gridlines under drawn borders (2026-10-26)** — checked 2026-10-26 in headless Chrome (light).
- [x] **Page Border sides from the preview (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Word cell shading in Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Grid setting in Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **3-D setting in Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Cell shading patterns (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome (light).
- [x] **Right-click in a table keeps to the cell (2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Page Border Apply to and Options (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome (light).
- [x] **Apply to Text in Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Shading Patterns in Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless Chrome.
- [x] **Paragraph box gap and Border and Shading Options (22.4, 2026-10-26)** — checked 2026-10-26 in headless
      Chrome, light and dark.
- [x] **Paragraph Shadow border from Borders and Shading (22.4, 2026-10-26)** — checked 2026-10-26 in headless
      Chrome, light and dark.
- [x] **Chart side buttons level with the chart's top (2026-10-26)** — checked 2026-10-28 in headless Chrome: the three buttons start level with the chart's top, 8 px to its right, and each opens its panel.
- [x] **3D Model Views gallery (22.15, 2026-10-26)** — checked 2026-10-26 in Chrome with a cube and a cone: named
      tiles drawn from each side, Top applied, paging and the full menu.
- [x] **Comment anchor line and red active range (22.18, 2026-10-26)** — checked 2026-10-26 in Chrome, light and
      dark, wide and 1000 px windows.
- [x] **Online 3D model inserts the model picked (2026-10-26)** — checked 2026-10-26 in Chrome (Arm Chair 01 loads live with its texture) — Insert > 3D Models > Online, pick a model: the
      footer counts the download, the library closes, the model (not a cube) appears and turns.
- [x] **3-D model whose file has nothing to draw keeps Word's picture (2026-10-24)** — checked 2026-10-24 in Chrome
      with f24 (stub `.glb`) and `123.docx` (live model).
- [x] **Chart error bars / drop lines / high-low lines / up-down bars (20.8)** — checked 2026-10-28 in headless Chrome on a line chart: Error Bars, Lines (drop lines) and Up/Down Bars are offered in Add Chart Element and the Chart Elements pane, and drawn.
- [x] **Chart axis labels never collide (21.25)** — checked 2026-10-28 in headless Chrome: twelve long category names shorten to "A very…" with no two labels overlapping.
- [x] **Selection context menu removed (21.31)** — checked 2026-10-28 in headless Chrome: selecting a word shows only the Mini Toolbar; right-click opens the editor's menu (Cut, Copy, Paste Options, Font…, Paragraph…, …).
- [x] **Embedded chart data sheet (21.32)** — checked 2026-10-28 in headless Chrome, dark mode, docked right. Left / below / above come from `placeChartSheet` (unit-tested); with no room on any side the sheet overlaps the chart's lower part.
- [x] **Permanent crop / Compress Pictures (21.47)** — checked 2026-10-28 in headless Chrome: a 2400×1600 picture cropped 25% each side and shown at 300×200, Email + Delete cropped areas: 300×200 px, crop gone, 328 KB → 69 KB.
- [x] **Paragraph dialog (22.8)** — checked 2026-10-28 in headless Chrome: Keep with next moves the paragraph at a page foot to the next page with the one after it; Page break before starts a new page. Fixed on the way: OK wrote every field, so Keep with next alone also set Line Spacing 1.15 (tighter than the editor's default) and the paragraph then stayed behind; now only the fields changed are written.
- [ ] **Shape Format tab (22.11)** — Insert Shapes rows, Edit Shape menu, Draw Text Box, Text group (Create
      Link greyed with nothing selected), Alt Text, Size launcher: each present and enabled / disabled as in
      Word; WordArt row greys out when the shape has no text; every gallery shape has its yellow adjustment
      handles (Division sign shows three).
      Checked 2026-10-28 in headless Chrome for a shape without text: Edit Shape, Draw Text Box and Alt Text on;
      Text Direction, Align Text, Create Link and the WordArt row off. Still open: a shape with text keeps the
      WordArt row off (only text boxes turn it on), and the yellow adjustment handles do not exist yet.
- [x] **Layout Options pane (22.12)** — no longer applies: the pane was removed on 2026-10-26.
- [ ] **Chart side panels (22.14)** — Chart Elements (+), Chart Styles (brush), Chart Filters (funnel): every
      item and the Apply button behave as in Word.
- [x] **Align menu for objects (22.17)** — checked 2026-10-28 in headless Chrome: two shapes picked in the Selection Pane, Align Selected Objects, then Align Right, Center and Bottom line up their right edges, centres and bottoms. Seen: only the last picked shape shows handles on the page.
- [ ] **Comments (22.18)** — card layout against Word's (screenshot 082922).
- [ ] **Breaks menu (22.20)** and **Columns menu (22.21)** — layout against screenshots 082750 / 082741.
- [ ] **Dialog chrome (22.22)** — spin-field widths, tab strip height and preview box sizes of the Columns,
      Paragraph, Borders and Shading and Options dialogs against the screenshots.
- [ ] **Native shapes (see Word section)** — also not looked at in Chrome after the preset batch.

- [ ] **Drag a picture under its crop (2026-11-12)** — crop a picture from two sides, then drag the picture in crop
      mode: the crop frame stays and the picture slides under it, stopping at its edge; Enter applies, Ctrl+Z undoes
      the crop and the slide together.

- [ ] **Picture Layout (2026-11-12)** — select a picture, Picture Format → Picture Layout → Picture Caption List: the
      picture becomes a SmartArt with the picture in its shape and the alt text under it. Saved and reopened in the
      app it is the same.

- [ ] **Remove Background (2026-11-12)** — on a photo with a plain backdrop, Picture Format → Remove Background: the
      backdrop shows magenta; strokes with Mark Areas to Keep and to Remove correct it; Keep Changes leaves the
      backdrop transparent on the page; Reset Picture brings it back. Saved, the picture opens in Word without its
      backdrop.

- [ ] **Text to an equation (2026-11-12)** — type `(a+b)/2` in a line, select it and press Alt+=: it becomes a
      built-up fraction. In the desktop app check Alt+= is not taken by the system.

- [ ] **Adjustment handles in the browser (2026-11-12)** — select a shape with handles (rounded rectangle, callout,
      arrow, Division sign): the yellow diamonds show; a drag reshapes it smoothly, Esc mid-drag puts it back, Ctrl+Z
      undoes the whole drag at once. A rotated or flipped shape's handles follow the pointer too.

- [ ] **Shift+click several objects (2026-11-12)** — select a shape, Shift+click a picture and a text box: each is
      framed with its handles; Shift+click one again drops it; Shape Format → Group groups them; a click in the text
      lets go. Shift+click inside a text box being typed in still extends its text selection.

- [ ] **This section as a block of columns (2026-11-12)** — in a document of one column then two (each section
      starting a page), caret in the first, Layout → Columns → More Columns, Three, This section: the first section
      flows in three columns, the second keeps two; Ctrl+Z puts it back.

- [ ] **Multiple Pages with a landscape section (2026-11-12)** — a document of portrait pages with a landscape
      section: View → Multiple Pages → 4 pages draws the landscape pages wide, centred in their cells; typing on one
      wraps at its width; a floating picture on a landscape page stays on it.

## Needs the desktop app (Tauri build)

- [ ] **1.3.1 on Windows (desktop app, a signed-in session)** — the core items: open, type, format, a table, a
      picture, save and print. The Word VM runs programs as SYSTEM, where WebView2 cannot open the app's window.

- [ ] **1.2.0 in the desktop app and on the tablet** — a document with a dirty table of contents fills it on opening
      and splits it across pages; a footer with a right tab shows the page number at the right margin.

- [ ] **1.1.0 in the desktop app (2026-11-24)** — WebKitGTK: a document with pictures among its words shows them in
      their lines; click one, drag a corner and crop it; Insert > Pictures with the caret mid-sentence puts the
      picture there; Format Picture's sliders drag smoothly; the mini toolbar's Styles and New Comment boxes take
      typing. Checked in Chrome on 2026-11-24 (light, dark and a phone); the desktop app is still to do.

- [x] **Core work in the Linux desktop app (2026-11-20)** — the Tauri release build on a private Xvfb (window made
      opaque for the check; with the shipped transparent window WebKitGTK paints nothing there): open a .docx through
      the system file dialog, type, Ctrl+S (0 validator errors), reopen from Recent.

- [x] **Line numbers (2026-11-20)** — Layout > Line Numbers > Continuous on a document with a table and a comment:
      no numbers inside the table, one number per line, none stacked. Checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check (a .docx with
      continuous line numbering, a 2×2 table and a comment).
- [ ] **Feature hints (2026-11-20, v0.11.0)** — desktop and phone: about 20 s after start, open View: a blue "New: Read
      Mode" hint points at Read Mode; a tap removes it; about 2 minutes later the next feature's hint shows where its
      control is. On the phone (ribbon at the bottom) the hint sits above the control. Options > General turns them
      off; Show hints again brings them back.
- [ ] **Default tab stops (2026-11-20)** — a tab after text in a paragraph without custom stops lands on the next
      half-inch mark (ruler 0.5, 1, 1.5 in …), as in Word.
- [ ] **A document opened in two columns (2026-11-20)** — WebKitGTK: open a two-column Word file of several pages:
      each page's columns end at its bottom margin, none running on through the page's end.
- [ ] **A triple-spaced table cell at the page's foot (2026-11-20)** — WebKitGTK: a one-cell table of 30
      triple-spaced lines breaks after line 16, as Word does.
- [ ] **A picture in an exact line (2026-11-19)** — WebKitGTK: a picture alone in a paragraph at exact 15 pt: only
      its bottom strip shows, the next line 15 pt below; selecting it shows its handles.
- [ ] **Pictures among a paragraph's text (2026-11-19)** — open `w16_pictures_among_text.docx` in the desktop app,
      type a word in the text after a picture, save, open in Word: each paragraph whole with its picture in the line.
- [x] **A line holding a taller font (2026-11-19)** — WebKitGTK: Calibri text with a Segoe UI word, single and
      double spacing: that line a little taller than the others, the text not clipped, the cursor on the letters.
      Checked 2026-11-20 in the Tauri release build on a private Xvfb, window made opaque for the check.
- [ ] **A multiple's last line at the page's foot (2026-11-19)** — WebKitGTK: 30 triple-spaced Calibri 11 pt lines on a
      page with 14.5 pt left after 16 of them: line 17 stays on page 1 (as in Word), its text whole, and page 2 starts at
      its top margin.
- [x] **Lines mixing text sizes (2026-11-19)** — WebKitGTK: a paragraph at double spacing with a 24 pt word in 12 pt
      text: the big word's line is as tall as two of its lines with the text at its top, the text not clipped or shifted,
      the cursor on the letters while typing in it.
- [x] **v0.10.0 on the Pixel (2026-11-17)** — checked by the user: the font list shows the system's fonts; Save
      As, then reopened from Recent after a restart and saved again; rename from the title; Design > Page Borders at
      full size; a tapped table of contents' Update Table tab; dates in Recent. Left below: the cursor at the top
      after opening a .docx ending in a table, the picture toolbar in Read Mode, the tablet, and Linux's dates.
- [ ] **v0.10.0 on the tablet (2026-11-17)** — Font list shows the system's fonts (sans-serif, serif,
      monospace, arial, times …) and they draw; Save As a new .docx in Documents, close Inkspire, reopen it from
      Recent and save again; rename an opened document from the title (in Documents: renamed; from Downloads or a
      mail attachment: the message); open a .docx that ends in a table: the cursor is at the top, no table toolbar;
      select a picture, Read Mode: no picture toolbar over the text; File > Home and Open > Recent show each
      document's date modified (also on Linux: today a time, this year a day and month, before a full date — Linux
      part checked 2026-11-20 in the Tauri build on Xvfb: 2:17 PM, Mar 14, 7/2/2024);
      Design > Page Borders fits the phone at full size; tap a table of contents: Update Table under it, tap it.
- [x] **v0.9.1 on the Pixel (2026-11-17, checked with v0.10.0)** — hold a finger on a word: it is selected and Android's
      Cut / Copy / Paste bar shows, not Inkspire's menu; with a mouse on Linux, right-click still opens the menu.
- [ ] **v0.9.0 on the Pixel and the tablet (2026-11-17)** — the new launcher icon (round, squircle, and themed icons
      on); Read Mode in the Urdu novel: drag and tap turns, smooth, the copy's text matches the page under it, light,
      dark and sepia; Read Mode on the phone shows only the read bar, the text and the page number; Back from Read
      Mode to editing; the narrower margins around the page and the ribbon line.

- [ ] **v0.8.0 on the Pixel (2026-11-17)** — open the 593-page novel: time to the first page and whether the app
      stays usable while it lays out; Read Mode: drag a page from low and from high (the curl from the bottom and top
      corner), let go early (falls back), tap the edge, and check the turn is smooth; Back from Read Mode (to editing),
      from a pane, a menu, the File view, and from the editor (the quit prompt: Save and Quit saves, Cancel stays).
- [ ] **Phone touch (2026-11-17)** — on the Pixel: Read Mode's page turn by swipe and edge tap in a long document
      (smooth?); select text, tap the round button, format; tap in a table, open its tools; swipe a pane down.
- [ ] **Android print, share, open with (2026-11-17)** — print a page to a real printer; save a PDF and open it;
      share a document into Gmail and open the attachment; open a .docx from Gmail with "Open with Inkspire" and save
      it back (a one-time grant may not allow saving there: Save As should then be offered).
- [ ] **Phone layout (2026-11-17)** — on the Pixel: open a real .docx from Files, edit a table and a picture by
      touch, open Insert > Pictures and a dialog with the keyboard up; turn the phone sideways (landscape phone layout
      not checked).
- [ ] **TOC end line (2026-11-17)** — open `f12_fields_toc.docx` in the desktop app: an empty line below the table
      of contents, as in Word; update the table (Update Table…) and save: Word still shows the line (checked in
      Chrome and the unit tests only).
- [ ] **Line spacing (2026-11-17)** — open a Word document with double-spaced and 1.15-spaced text in the desktop
      app: the text sits at the top of each line, as in Word (checked in Chrome and in WebKitGTK's MiniBrowser only).
- [ ] **New documents in Aptos, and core edits (2026-11-17)** — in the desktop app: File > New > Blank document
      shows Aptos (or its stand-in) at 12 pt; type, make text bold, red, Heading 2, a list and a table; save, reopen,
      and open the file in Word: the same lines and spacing. Not run in the desktop build: it cannot be driven on a
      private display here (its transparent window stays blank under Xvfb and a headless KWin).
- [ ] **Draw tools with a pen or touch (2026-11-17)** — the pen gallery, Eraser, Lasso Select and Ruler with a real
      stylus or finger (checked with a mouse in Chrome only); pressure shows in pen strokes.
- [ ] **Stock Images in the desktop app** — the dialog finds and inserts photos (the content policy now lists
      api.openverse.org, live.staticflickr.com and upload.wikimedia.org; tried only in Chrome).
- [ ] **Optional fonts in the desktop app (2026-11-16)** — Options > Fonts > Download in the Tauri build (CSP: raw
      GitHub, blob: fonts). The fonts should draw after a restart, and "Get Aptos from Microsoft" should open the
      browser.

- [ ] **Smart editing options (2026-11-16)**: in the desktop app, paste something from a web page: the "(Ctrl)" button
      shows at its end, and Ctrl then T pastes it again as plain text. Type "Sept" and press Enter: "September". Double
      click low in the middle of an empty page: the cursor lands there, centred. Drag from the middle of one word into
      the next: both whole words are selected.

- [ ] **Proofing options (2026-11-16)**: in the desktop app, File > Options > Proofing > Custom Dictionaries…: New…, add
      a word in Edit Word List, Add… a .dic file Word made (it lists its words); after a restart they are still there and
      the words are not underlined. Hide spelling errors in this document only, save, and open the file in Word on
      Windows: Word shows no red underlines in it either.

- [ ] **Protect Document and History (2026-11-16)**: in the desktop app: - Encrypt a document with a password, save, close and reopen it: it asks for the password, and a wrong one
      says so. Open the saved file in Word on Windows with the same password. - Always Open Read-Only: reopening asks. Mark as Final: it saves, and reopening shows the MARKED AS FINAL bar. - Save a few times, then File > History: the versions are listed (and still there after a restart). Open
      version opens a new window, and Restore brings the old text back into the file.

- [ ] **Quick Parts (2026-11-16)**: in the desktop app, Insert > Quick Parts: save a selection to the gallery and to
      AutoText (they are still there after a restart), insert them, and open the Field… dialog and the Building
      Blocks Organizer; the Document Property flyout opens to the left when the menu is at the window's right edge.

- [ ] **Symbol dialog (2026-11-15)**: on Windows (fonts installed), Insert > Symbol > More Symbols… with Wingdings:
      the grid shows Wingdings' pictures, and an inserted one shows as that picture in the page. Ctrl+Alt+C types ©,
      and a key assigned with Shortcut Key… types its symbol after a restart.

- [ ] **KeyTips (2026-11-15)**: in the desktop app (WebKitGTK, and on Windows), press and release Alt: badges on
      File, the tabs and the Quick Access Toolbar, and the window manager does not take the Alt key; H, then 1 bolds;
      Alt+H opens Home directly; Esc steps back. Compare the letters with Word's own on the Home and Insert tabs.

- [ ] **Outline view in the desktop webview (2026-11-14)** — the symbols, the wave under a collapsed heading and Show
      First Line Only's ellipsis draw in WebKitGTK; a click and a double click on a symbol select and collapse.

- [ ] **Paste Special in the desktop app (2026-11-14)** — in the Tauri app on Linux, copy formatted text from Word
      (or a browser) and use Paste Special: the list shows HTML Format, Unformatted Text, Unformatted Unicode Text and
      Picture (PNG); Picture pastes a sharp picture of the text at its size (WebKitGTK may refuse to draw it, in which
      case nothing is pasted); a copied screenshot offers Picture (PNG) only.

- [ ] **Word 97–2003 files (2026-11-14)** — in the desktop app, File > Open a real .doc with LibreOffice installed
      (opens as an unsaved .docx; Save asks where), and once without it (the older-Word-file message). Until 2026-11-16 Tauri refused the command (missing from `build.rs`), so this could not work in the desktop app before.
- [ ] **New splash screen (2026-11-14)** — start the desktop app with the system in light, then dark: the card matches, the bar fills smoothly with no jump or stale frame, and the start screen shows at once after it, with no blend.
- [ ] **Google Docs form (2026-11-12)** — open a .docx exported from Google Docs whose tables are wider than the
      text and pulled into the left margin: the page has the file's margins (not 1 in) and every table ends inside
      the paper, as in Word.
- [ ] **Options in dark mode; SmartArt layouts (2026-10-29)** — in the desktop app in dark mode open File → Options:
      every page reads light on dark. Insert → SmartArt → Basic Cycle, Organization Chart, Basic Relationship: a ring
      with arrows, a tree, overlapping circles; no dashed frame until hovered.

- [x] **Stock 3D models (2026-10-28)** — each of the 42 models in Electronics, Anatomy, Furniture and Symbols draws in
      the WebKitGTK webview as in Chrome (lit screens, see-through cornea and bulb glass); Format › Matte / Metal and a
      colour tint change a stock model; one saved to .docx and opened again is the same model.
- [ ] **Built-in engine on a discrete GPU (21.26, 2026-10-26)** — on a computer with an NVIDIA card or a Radeon with
      4 GB or more, AI Settings says the engine uses the graphics card, and a Hebrew translation is real text that
      ends (not "????"). On integrated graphics it says "Uses your processor".
- [ ] **Built-in engine context (21.26, 2026-10-26)** — with the built-in engine downloaded, rewrite a long section
      (about 20,000 characters): it answers instead of failing; `engine.log` shows `n_ctx = 16384`.
- [ ] **AI reply in Hebrew or with accents (21.26, 2026-10-26)** — ask any provider to rewrite a paragraph in Hebrew
      (or French): the inserted text has no "�" in it.
- [ ] **3D Model Views tiles in the desktop webview (22.15, 2026-10-26)** — the tiles are drawn with WebGL; check
      they appear (and fall back to the tilted picture without WebGL).
- [ ] **Online 3D models and icons in the desktop webview (2026-10-26)** — Insert > 3D Models > Online lists
      Poly Haven with thumbnails and inserts the model picked; Insert > Icons lists Iconify. Both hosts were missing
      from the desktop CSP before.
- [ ] **3-D model from Word loads in the desktop webview (2026-10-24)** — open `123.docx` in the desktop app: the
      creature loads live and turns with the orbit handle (CSP `connect-src` now allows `blob:`; before, only Word's
      picture showed and a turn blanked it). Also open `f24_paragraph_exceptions.docx` (stub `.glb`): Word's picture
      stays after a turn.

- [ ] **Rotated shape from Word (2026-10-24)** — a Lightning turned 185° in Word and reopened was reported cut off;
      fully visible in Chrome after the shape fixes, so check the desktop webview.

- [ ] **Ribbon tab animations (18.7)** — no flicker in the desktop webview.
- [ ] **Launch and ribbon in the desktop app (2026-10-27)** — launch: the splash shows with its picture (never an
      empty card), then the start screen at once with no ghosting or stale frames. Blank document: File closes at
      once. File again: it is opaque from the first frame and its pane slides in. Click through the ribbon tabs: each
      switches at once with no blink at the end of the slide. Since: no blank ribbon frame and no late jump on a
      switch, the underline moves with the tab. Menus, tooltips, dialogs and File slide or fade in visibly and never
      jump after settling (checked in WebKitGTK on a software display; confirm with the GPU).
      Every tab slides in, not only Home; the scroll arrows follow the tab in front on a narrow window.
- [ ] **Open Containing Folder (21.34)** — the file manager actually opens (`ShowItems`); macOS and Windows
      branches untested. Until 2026-11-16 Tauri refused the command (missing from `build.rs`), so this could not work in the desktop app before.
- [ ] **Share by email attaches the document (2026-11-16)** — in the desktop app, Share > Email opens the mail
      client with the .docx attached (it fell back to a plain message while Tauri refused `email_document`).
- [ ] **First-run setup wizard (21.42)** — `system_defaults` returns the real author and locale live. Until 2026-11-16 Tauri refused the command (missing from `build.rs`), so this could not work in the desktop app before.

- [ ] **Narrow / Wide cell margins in Word (2026-10-27)** — set Wide on a table, save, open in Word: Table
      Properties → Options shows 0.26 cm top/bottom and 0.37 cm left/right; reopened in the app, Cell Margins is Wide.

- [ ] **Word's gradients on shapes (2026-10-27)** — a shape Word filled with a multi-stop or theme gradient
      (Shape Styles' lower rows, or Format Shape → Gradient) opens with the same colours and direction; change its
      outline in the app, save, and Word still shows the same gradient.

- [ ] **Tables across pages (2026-10-27)** — a long table breaks between rows at the page end, no row cut by the
      page edge; with Repeat as header row its first row shows again on the next page; typing in a row near the end
      of a page moves rows over. A long floating table breaks the same way, at its place across. Two floating
      tables, the second with Allow overlap off, do not cover each other. Checked in Chrome; check the desktop app
      and against Word with a .docx.

- [ ] **Formatting keys (2026-10-27)** — in the desktop app: Ctrl+Shift+D / K / H, Ctrl+T / Ctrl+Shift+T, Ctrl+Q,
      and Ctrl+Shift+C then Ctrl+Shift+V on another selection. Checked in Chrome by pressing them.

- [ ] **Line numbering options (2026-10-27)** — Start at 5, Count by 5, From text 1 cm in Word, open in the app:
      numbers 5, 10… at the same distance; change them in the app, save, and Word's Line Numbers dialog shows the same.

## Draw Table and Eraser (2026-10-27)

- Desktop app: Table Layout → Draw Table shows the pencil cursor (WebKitGTK may fall back to the crosshair).
  Drag a box below a paragraph and a table that size appears, set in as far as the box started. Drag a line down
  and across a cell and the cell splits. Escape puts the pencil down.
- Eraser: clicking the line between two cells merges them, and one Ctrl+Z splits them again.
- Save a document with a drawn and split table, open it in Word: the column widths, the row height, the indent and
  the merged cells are as drawn.
- A table from Word with an indent (Table Properties → Indent from left) now shows set in. Check one in Chrome
  and in the desktop app.

## Equations in Word (2026-10-27)

- Save a document with an inline equation (A=πr²), a display one (the Quadratic Formula), a matrix, cases, a sum
  with limits and an integral. Open it in Word: each should be a real Word equation that Word can edit, drawn as
  in the app, with inline equations in the line and display ones centred.
- Open a Word document with equations, change none of them, and save: Word shows them unchanged. Change one and
  save: Word shows the change.
- Desktop app: equations draw (KaTeX fonts load in WebKitGTK), and Change to Display / Inline works.

## Crop to Shape, Aspect Ratio, Fill and Fit (2026-10-27)

- Save pictures cropped to a heart, a star and an oval, one cropped 16:9, and one set to Fit. Open the file in Word:
  - Each shows the same shape and crop.
  - Fit shows empty room beside the picture.
  - A picture border follows the shape.
- Open a Word document with a picture already cropped to a shape. It shows that shape here and is saved unchanged.
- Desktop app: the shape mask and the border along it draw in WebKitGTK.

## Edit Points and Convert to Freeform (2026-10-27)

- Edit the points of a triangle, a rounded rectangle and a heart (move, add and delete points), and convert a star
  to a freeform. Save and open the file in Word: each shape is the same outline, and Word's Edit Points shows the
  same points.
- Open a Word document with a freeform drawn in Word (Insert → Shapes → Freeform). It shows the same outline here,
  and Edit Points shows its points.
- Edit Points on a rotated and a flipped shape: the handles sit on the shape and drag the right way. Drag a point
  out of a floating, rotated shape: the box grows and the other points stay where they were.
- Desktop app: the handles show, drag, and Ctrl+click adds and deletes in WebKitGTK.

## Quick Access Toolbar with ribbon commands (2026-10-27)

- Desktop app: right-click a ribbon button → Add to Quick Access Toolbar, then use it from the title bar: a plain
  command (Page Break), one with a menu (Table, Columns) and one from a tool tab (Crop with a picture selected).
- Move the toolbar below the ribbon and turn on command labels; check light and dark mode and the Simplified ribbon.
- Dark mode: icons added in light mode keep their accent colours; check they still read on the dark title bar.

## 3-D charts, Pie of Pie and Bar of Pie (2026-10-27)

- Save one of each new chart and open the file in Word: each is the same kind (Change Chart Type shows it), with
  the same data. Pie of Pie and Bar of Pie put the same last points in the second plot.
- Compare each with Word's own chart of the same data, side by side.
- Open Word's 3-D charts and an of-pie chart split by value: what each opens as here.
- Desktop app: the 3-D drawing in WebKitGTK.
- Chart templates in the desktop app: save one, restart the app, and it is still under Templates.
- Save Volume-High-Low-Close and Volume-Open-High-Low-Close and open them in Word: the same variants, the volume on
  the left axis and the prices on the right. Open Word's own Volume stock chart here.
- Chart thumbnails (Chart menu, Chart Styles, Quick Layout, Insert Chart tiles) in dark mode and in the desktop app.

## 3-D Rotation for 3-D charts (2026-10-27)

- Turn a 3-D Column and a 3-D Pie in Format Chart Area → 3-D Rotation, save, and open in Word: Word's Format
  Chart Area shows the same X and Y and draws the chart turned the same way.
- Open a Word chart turned to X 40° / Y 60° here: the pane shows 40 and 60. Compare the drawing with Word's.
- Word's view from below (negative X) or from the left (Y over 180°): drawn straight on here, saved as it was.

## Edit Points curve handles and menus (2026-10-27)

- Compare with Word on the same shape: Smooth Point on a rectangle's corner bends it the way Word does; dragging
  a Smooth, Straight and Corner point's handles behaves the same.
- Open Path, Delete Segment and Close Path, then save: Word opens the shape with the same open or closed outline.
- Desktop app: right-click a point and a segment (WebKitGTK), and the curve handles on a turned and flipped shape.

## Histogram bins and of-pie splits (2026-10-27)

- Compare the same data in Word's histogram: Automatic gives the same bin width and count; Overflow and Underflow
  labels read the same (">x", "≤x").
- Save a Pie of Pie split by value, by percentage and custom, and a Bar of Pie at Second Plot Size 120%: Word
  shows the same split and size in Format Data Series. Open Word's own of-pie chart split by value here.

## chartex charts and Pareto (2026-10-27)

- Save a Histogram (each bin setting), a Pareto, Waterfall, Funnel, Box & Whisker, Treemap and Sunburst; open
  in Word: each is Word's own chart of that kind (Change Chart Type shows it), with the same bins, totals and
  levels; Edit Data opens the typed data.
- Make each in Word and open it here: same kind, data, bins and title.
- Word 2013 or LibreOffice: the fallback chart shows.

## Bending segments, of-pie gap, 3-D view (2026-10-27)

- Edit Points in Word and here on the same shape: drag a straight edge and a curve; the bend should match.
- Save a 3-D Column with Depth 250%, Perspective 40° and a Pie of Pie with Gap Width 250%: Word's Format pane
  shows the same values.

## Waterfall totals, Box & Whisker options, chartex colours (2026-10-27)

- Save a Waterfall with a middle point set as total and one bar recoloured; open in Word: the same points are
  totals (Format Data Point → Set as total), rises green, falls red, the recoloured bar its colour.
- Set totals in Word and open here: the same points come back as totals.
- Save a Box & Whisker with inner points, mean line and inclusive median: Word's Format Data Series shows them.

## Edit Points box grows while dragging (2026-10-27)

- Desktop app: drag a floating shape's point out of its box; the box and text wrap follow during the drag, and
  one Ctrl+Z undoes it.

## 3-D Height and Autoscale (2026-10-27)

- Save a 3-D Clustered Column with Autoscale off and Height 150%, and a 3-D Column with Height 40%; open in Word:
  the Format pane shows the same, and the charts look about as tall as here.

## Linked text boxes (2026-10-27)

- Desktop app: link two text boxes, type past the first, save as .docx and reopen. The boxes are still linked and
  the text flows. In Word each box shows its share of the text (as a picture).
- With bold or larger text, and at 150% zoom: the break between the boxes is where the line ends.
- Desktop app: delete the middle box of three; its text stays in the chain. Ctrl+Z brings the box back.
- Desktop app: type quickly past the end of the first box, then Ctrl+Z once: all the typing goes.
- Copy a linked box and paste it: the copy is not linked. Right-click a box: Create Text Box Link, or Break
  Forward Link when it is linked to the next one.

## Customization Import/Export (2026-10-27)

- Desktop app: Export all customizations to a folder with a non-ASCII name, then Reset, then Import the file. Until 2026-11-16 Tauri refused the command (missing from `build.rs`), so this could not work in the desktop app before.
  The toolbar and tabs come back after OK.
- Desktop app: choosing a non-.json file is refused with a message.

## Filled Map (2026-10-27)

- Desktop app (WebKitGTK): insert a Filled Map. The outlines load, and the map, legend and labels draw as in
  Chrome.
- Save and open the file in Word: a picture of the map. Reopen it here: an editable map with the same options.
- Open a Word file with a map chart: the same countries and values, drawn here.

## Chart cleanup (2026-10-27)

- Word: a 3-D pie saved with Height 250% looks as thick there, and the Format pane shows 250%.
- LibreOffice or an older Word (the fallback chart): a Waterfall with one bar given its own colour shows that colour.
- Compare Add Chart Element for each 2016 kind with Word's.

## Filled Map round 2 (2026-10-27)

- Desktop app (WebKitGTK): a map of US states draws on Albers with Alaska and Hawaii below the others.
- Type text values (for example West, South) in Edit Data: each text gets a colour and the legend lists them;
  reopen the saved file and the texts are still there.
- Open a Word file with a diverging (3-color) map and a midpoint set as a percentage: the midpoint lands where
  Word puts it.

## Customize Ribbon tabs and groups (2026-10-27)

- Desktop app: New Tab after Insert, add a few commands (one from a tool tab such as Table Design), rename it, OK.
  Restart: the tab is still there; a tool tab's command is greyed until its object is selected.
- Single line ribbon: a group added to Home shows and its buttons work.
- Export all customizations, Reset, Import: the tabs and groups come back.

## Word's text boxes (2026-10-27)

- Open a Word file with a text box anchored in a paragraph of text: it opens as a text box with Word's fill,
  outline, margins and text; save without touching it and open it in Word: unchanged, still in its paragraph.
- Edit the box's text and centre it, save, open in Word: a Word text box (not a picture), centred, with the
  new text; Word's Shape Format tab works on it.
- Link two boxes here, fill them, save, open in Word: Word shows them linked (Break Link offered) with the text
  flowing from the first into the second.
- Make linked boxes in Word, open here: the chain flows the same way; type in the first and the overflow moves on.

## Customize Ribbon round 2 (2026-10-27)

- Desktop app: on Home, move Font after Paragraph and remove Editing; OK; narrow the window until groups collapse:
  the order holds and Editing stays gone. Restart: still so.
- Reset ▾ > Reset only selected Ribbon tab with Home selected: Home is as it came; a renamed Insert keeps its name.
- Single line ribbon: a group added to Home shows its commands on the row; a tab you made shows as a single line.

## Charts against Word's menus (2026-10-27)

- Insert a Funnel, open Add Chart Element: Axes offers only Primary Vertical; Axis Titles and Gridlines are off,
  as in Word.
- Insert a Pareto, Axes > Secondary Vertical off, save, open in Word: the right axis (percentages) is gone and the
  Axes menu shows Secondary Vertical unticked.
- Column chart, Gridlines > Primary Minor Vertical, save, open in Word: the minor vertical gridlines are there.
- Histogram with axis titles and gridlines, save, open in Word: the titles and gridlines show; reopen here, same.

## Maps round 3 (2026-10-27)

- Insert a Filled Map with Ontario, Quebec, Alberta and BC: Canada's provinces are drawn, the rest of Canada round
  them; Bayern, Berlin, Hamburg: Germany's states; NSW, Victoria, QLD: Australia's.
- Make a map in Word (Excel data), open it here: it opens as a map (not a picture); change a value and the colours,
  save, open in Word: still Word's map (Chart Design and the Format Data Series pane offer the map's options), with
  the new colours and values.
- Same file, add a region Word did not have, save, open in Word: a picture of the map.

## Columns as in Word (2026-10-28)

- Layout → Columns → Left on a page of text: a narrow column at the left, a wide one beside it, both starting at the
  top of each page; Right the other way round. Type in each column and select across them.
- Columns dialog: clear Equal column width, change column 1's width: column 2 gives the room. Save, open in Word:
  Word's Columns dialog shows the same widths and spacing.
- Make Left columns in Word, open here: drawn narrow and wide; save untouched and reopen in Word: unchanged.
- This point forward with Start new column: the rest of the document starts on a new page in columns.

## Word's shapes, every preset (2026-10-28)

- In Word insert a Cloud callout, a Rounded Rectangular callout with its tail dragged, a Divide sign, a Scroll and a
  Gear, one of them floating in a paragraph with text; open here: each shape as in Word, the paragraph whole.
- Save without touching them, open in Word: the same presets, the tail where it was, the shape among the same words.
- Edit Points on the callout here, save, open in Word: the changed outline.

## Line numbers per section (2026-10-28)

- Layout → Line Numbers → Restart Each Section with a section break in the text: the numbers start at 1 again
  after the break.
- Cursor in a paragraph, Line Numbers → Suppress for Current Paragraph: that paragraph's lines have no numbers and
  the item shows as on; again: the numbers come back.
- In Word set Restart Each Section, open here: the menu shows Restart Each Section; save and open in Word: the same.

## Table rows across pages, Fit text (2026-10-28)

- A table whose row has more text than the room left on the page: the row breaks, the rest of each cell at the top
  of the next page; the cell borders end at the page's foot and start again at the top; nothing crosses the grey.
- Table Properties → Row → untick Allow row to break across pages: the row moves whole to the next page.
- A cell with a few hundred lines: it runs over several pages and the text after the table follows it.
- Cell Options → Fit text on a cell with one word: the letters spread across the cell; on a long sentence: it is
  narrowed onto one line inside the cell.

## 3-D models in Word's pose (2026-10-28)

- Open `123.docx`: the creature is turned and posed as in Word (legs apart, eye open), not square to the camera.
- Turn it with the orbit handle, save, open in Word: still a 3-D model (Format 3D Model tab), at the new turn.
- Save without turning it, open in Word: the same model as before.

## SmartArt Format tab and Hierarchy tree (2026-10-28)

- Insert a Hierarchy, Demote two items under the second: they hang below it, joined by lines; Promote puts them back.
- Click a shape, select the graphic, Format → Change Shape → Oval, Shape Fill, Text Fill, Larger: only that shape
  changes; Add Shape After and Move Down keep its look with it.
- Format → Size → Width: the graphic gets that width; Wrap Text → Square: text flows beside it.

## Broken rows under a repeated header (2026-10-28)

- A table with Repeat as header row whose second row breaks across pages: the header row is drawn again at the top
  of the next page, full width, above the rest of the row; compare the same file in Word.
- A cell holding a picture in that row: the break comes before or after the picture, never through it.
- A vertically centred cell in a broken row: compare with Word where its text lands.

## Shape text look (2026-10-28)

- Select a shape with text, Ctrl+I, Ctrl+U, Home → Underline menu → Double, Text Highlight Color → Yellow, Align
  Right: each shows on the text; save, open in Word: italic, double underline, yellow highlight, right-aligned.
- In Word give a shape's text a theme colour (Accent 2, Lighter 40%) and the Headings font; open here: the same
  colour and font.

## Edit Wrap Points (2026-10-28)

- A floating picture with Tight wrap, Wrap Text → Edit Wrap Points: a red dashed outline with black handles. Drag a
  corner in: the text follows the new outline. Drag the line: a new point. Ctrl+click a point: it goes. Esc ends.
- Save, open in Word, Wrap Text → Edit Wrap Points: Word shows the same outline, and the text wraps the same.
- In Word edit a picture's wrap points, open here: the text wraps by Word's outline; save and reopen in Word: kept.

## SmartArt as Word's diagram (2026-10-28)

- Insert a Basic Process and a Hierarchy with a demoted item, save, open in Word: each is SmartArt (the SmartArt
  Design tab and Text Pane work), with the same text and levels; note how Word lays each out.
- In Word change a word of the graphic's text, save, open here: the graphic shows the changed word and can be edited.
- A Word file with a Basic Block List: opens here as an editable graphic; change a word, save, open in Word: still
  Word's Basic Block List, with the change.
- Open a saved file in LibreOffice: the graphic is drawn as in the app.

## SmartArt Format: effects, text outline, several shapes (2026-10-28)

- Insert a Hierarchy, click a shape, Ctrl+click two more: all three show the selection outline.
- Format > Shape Effects > Shadow, Glow and Soft Edges each change only the picked shapes; No Effect clears it.
- Format > Text Outline gives the picked shapes' text an outline; No Outline clears it.
- Larger twice on three picked shapes of different sizes grows each from its own size.
- A plain click on another shape drops the picks.
- Single-line ribbon: Shape Effects and Text Outline are there and work the same.
- Save and reopen in the app: the effects and outline come back.

## Fonts from Google Fonts and fonts in the document (2026-11-20, v0.12.0)

- [ ] Desktop app: open a document in a free font you don't have (e.g. Lato): the yellow FONTS bar offers it;
      Download fetches it (the app's security policy allows Google Fonts) and the text redraws in it.
- [ ] Desktop app: restart: the downloaded font is still used; File > Options > Fonts lists it and Remove takes it out.
- [x] Android tablet (OnePlus Pad, 2026-11-20): download, redraw, kept after a restart. Phone not yet.
- [x] (tablet 2026-11-20; Word's reopen of a save checked in the VM) A document saved by Word with "Embed fonts in the file" shows in its fonts without any bar, and Word opens
      Inkspire's save with the fonts still embedded.

## Missing fonts and Arial Nova Cond (2026-11-26, v1.1.1)

- [ ] Desktop app: a document in Arial Nova Cond: the FONTS bar offers Roboto Condensed; after Download its text
      redraws narrower and wraps as in Word (checked in Chrome with the font loaded, not through the bar).
- [ ] Android phone or tablet: the same document without the download shows in the system's condensed Roboto
      (`sans-serif-condensed`).
- [ ] Windows desktop app: a document in a font the machine lacks (e.g. Avenir) shows in Calibri, as Word does there.
- [x] Android tablet (OnePlus Pad, 1.1.1 APK, WebView 157, 2026-11-26): a test page on an 18 pt line grid shows 8–14 pt
      lines 20.9 pt apart and 16 pt and up two pitches (36 pt), page 1 ending where Word's does.
- [x] Desktop app (WebKitGTK 2.54, 1.1.3 opaque build on a private display, 2026-11-26): the same grid page, 8–14 pt
      lines 28 px (21 pt) apart and 16 pt and up 48 px (36 pt), as on the tablet.

## Justified lines and page drift (2026-11-26, v1.1.3)

- [x] Desktop app (WebKitGTK 2.54, 2026-11-26): 12 justified Arial paragraphs: 11 broke as in Word, one line a word
      early. Cause: at a device pixel ratio of 1 WebKitGTK rounds glyph advances (the line 0.7% wider than at 2x).
      Fixed in 1.1.5: 12 of 12, and 92 of 120 on the long test (Chrome 96).
- [x] Android tablet (OnePlus Pad, 1.1.4 APK, 2026-11-26): with Arimo downloaded all 12 paragraphs break as in Word;
      a long press on a line's last word selects it with the handles on it. (Before 1.1.4 Arial was drawn in Roboto
      and nothing was offered: see changes.)
- [x] Desktop app and tablet: a document ending in a heading has 2 pages as in Word (heading on page 2), no extra
      page; typing after it goes on the editor's line below the heading.

## Pixel phone checks (2026-11-20, 1.0.1–1.0.2)

- [x] Open, type, Bold, table, picture resize and crop, Save, Print (to Android's print service), Undo, 3D model
      turning, spelling by long press, no keyboard over a selected object, What's New after the update.
- [x] **1.0.3–1.0.4 (2026-11-20):** the tab row opens with Home in sight; the folded Unsaved Documents strip rests
      above the ribbon; no hint over the open Unsaved Documents sheet; a spelling suggestion tapped replaces the word;
      saved edits (Bold, crop, table) reopen.
- [x] The embedded-font document on the phone (2026-11-20): drawn in its embedded handwriting font.
- [ ] **1.0.6 on the Pixel (2026-11-24):** the Font and Paragraph dialogs open at
      the phone's width without shrinking; every tab fits; the font list highlights one row and a finger hits a row.
      On the Pad too: the Font dialog's lists highlight a single row.
- [ ] **1.1.0 on the Pixel (2026-11-24):** a document with pictures among its words shows them in their lines;
      long-press one: Format Picture opens the pane as a sheet, its sliders follow a finger and the sheet stays; the
      mini toolbar (behind its chip) opens Styles, Line Spacing and New Comment on screen.
- [ ] **1.0.7 on the Pixel (2026-11-24):** the Urdu novel in Read Mode: turns by swipe, tap and finger-drag are smooth
      with no hitch after each turn; the turning page matches the page under it when the turn starts (no jump); its
      back shows the text faintly and reversed; in dark mode the text is light.

## Needs the Android tablet (the APK on a touch screen)

- [x] **Spelling menu below the handles (v0.12.1, Pad 2026-11-20):** a long press on a misspelling opens the suggestions below the
      word, with no handle over the first one.

- [x] **v0.12.1 on the Pad (2026-11-20):** long press on a misspelling shows the suggestions without a search box; selecting a
      picture or 3D model leaves the keyboard down; after an edit below it, a line with a big word keeps its height.
- [x] **3D model turning (v0.12.1, Pad 2026-11-20; a saved document reopens with the model as it was left):** on the Pad, tap a model, then drag on it for several seconds: it keeps turning
      with the finger; a flick spins on and settles; a swipe over an unselected model scrolls the page; reopening the
      saved document shows the model as it was left.

- [x] **Lines mixing text sizes (2026-11-19)** — the same paragraph on the Pixel and the tablet: the text at the top
      of the big word's line, selection handles on the letters.
- [x] **Spelling suggestions by long press (2026-11-15)**: a long press on a red-underlined word opens the menu
      with its suggestions at the top (a tap no longer does); choosing one replaces the word.

- [x] **Stock 3D models (2026-10-28)** — the 3D Models library's Electronics, Anatomy, Furniture and Symbols tiles
      show their pictures on the tablet; an inserted model turns smoothly with a finger.
- [x] **Resize and crop with a finger (2026-10-28)** — dragging a picture's or shape's resize handle, a crop handle,
      or a selected object itself follows the finger to the end without the page scrolling, and the size is kept on
      release; a swipe that starts on an unselected picture still scrolls the page.

## Known gaps noted alongside (not checks, listed so they are not mistaken for ones)

- Native shapes: a gradient's transparency per stop, path gradients other than a circle (shown as radial) and
  Word's custom dashes (shown as a plain dash) are approximated.
- Error bars are one setting for all series, Y direction only; no More Options panes.
- Chart data sheet is held at the top of the window, over the ribbon, when the chart scrolls under it.

## Table heights (2026-11-26, v1.2.4)

- [ ] Desktop app (WebKitGTK): a Word table with 1/2 pt Table Grid lines and one with 1 pt cell borders are as tall
      as Word's (the margins take back what the screen draws thicker or thinner; it needs CSS `round()`, which
      WebKitGTK 2.54 has). Compare with the same file in Word.
- [ ] A "resize to contents" Word table with a long unbreakable word in one column: that column widens as in Word.

## Line heights (2026-11-27, v1.2.5)

- [ ] Desktop app (WebKitGTK): 40 single-spaced lines of Arial 10 pt end where Word's do (Word 15.335 px a line; the
      app's correction of 0.002 of the font size was measured in Chrome, WebKit may round differently).

## Updates (2026-12-01, v1.3.0)

Needs two published releases with the updater (1.3.0 installed by hand, then the next one).

- [ ] Windows setup: the update downloads by itself, the bar says it is ready, Restart Now asks to save an unsaved
      document, the setup runs in passive mode and the new version starts; What's New opens once.
- [ ] macOS app: the same; and an update left downloaded goes in when Inkspire quits.
- [ ] Linux AppImage: the same as macOS.
- [ ] Linux .deb and Flatpak: Account says a newer version is out and that the system updates this copy; nothing
      is downloaded.
- [ ] Android (Pixel, OnePlus Pad): downloads on Wi-Fi only (Account offers Download on mobile data), Install Now
      asks to allow installs from Inkspire the first time, Android installs it and Inkspire opens at the new version.
- [ ] Restart Now with a second document window open asks to close it first.
