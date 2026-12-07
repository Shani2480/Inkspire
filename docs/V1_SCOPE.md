# Inkspire 1.0 — scope and release-candidate criteria

2026-11-20. Released as **1.0.1** (version chosen 2026-11-20). What 1.0 promises, what it does not, and what must be true before a release candidate is marked.

## The promise

Open, edit and save the Word documents people meet every day (letters, contracts, forms, CVs, reports and theses
up to a few hundred pages) on the desktop (Linux, Windows, macOS) and on Android phones and tablets. They look as
they do in Word, and Word opens Inkspire's saves as they were.

## In scope for 1.0

- **Opening and saving .docx** without losing anything Word wrote (untouched parts kept as they were); Word opens
  every save. Also .dotx, .rtf, .odt, .txt and .md to open; .pdf to export.
- **Layout as in Word** for text, fonts, paragraph spacing and line rules, lists and numbering, tabs, tables,
  sections, columns, headers and footers, footnotes and endnotes, page breaks, pictures and shapes, text boxes,
  charts, TOC and the common fields.
- **Editing like Word 365**: the ribbon's Home, Insert, Layout, References, Review and View, the Font, Paragraph and
  Page Setup dialogs, styles, find and replace, comments and tracked changes, spelling and grammar, Read Mode,
  printing.
- **Android** phone layout (ribbon at the bottom, sheets, fit to width) and tablet layout (full ribbon).
- **First-run setup, What's New, feature hints**, optional local AI (opt-in).

## Not in 1.0

- Word UI wave 3 (U30–U38): Draw's eraser and lasso, custom watermark dialog, equation input modes, the Editing /
  Reviewing / Viewing switch, table markers on the ruler, Format Picture pane, rare shortcuts.
- A picture drawn inside its line of text (it shows on its own line; saving keeps the paragraph whole).
- A paragraph split between unequal columns.
- .doc (Word 97–2003), macros, iOS, real-time co-authoring, cloud accounts.
- Commercial fonts the device does not have (Aptos, Arial Nova, Avenir): shown in a similar font, so lines can wrap
  differently; the bar says so. Free fonts are offered from Google Fonts, same-width stand-ins cover Calibri, Cambria,
  Arial and Times, and fonts embedded in the document are used.

## Release-candidate criteria

1. **No known data loss:** every fixture and every document in the real-document set saves, and Word renders the
   save as the original. _Met on 2026-11-20 (77 of 77)._
2. **Real documents look as in Word:** a set of at least 20 real, varied documents (letters, forms, contracts,
   reports, a thesis, a CV, documents from Google Docs and LibreOffice) is compared page by page with Word. Every
   difference is fixed or listed under known limits. _Met on 2026-12-01: 20 real documents (seven public ones added:
   a government form and two letters, a CV, a Google Docs résumé, a thesis and a LibreOffice manual); all but the manual
   have Word's page count (the manual too since 1.3.5); what is left is listed under "Known limits" below._
3. **Checked where it runs:** the core items of `verify-list.md` (open, type, format, table, picture, save, print)
   are ticked in the desktop app on Linux and Windows and on an Android phone and tablet. _Partly met: the Android tablet (OnePlus Pad), the phone (Pixel) and the Linux desktop app pass (2026-11-20); Windows is open. The Word VM runs
   its programs as SYSTEM, where the app's WebView2 window cannot start: the check needs a signed-in Windows session._
4. **Tests, typecheck, lint and the Open XML validator are clean.** _Met._

## Open bugs found on real documents (2026-11-20)

- ~~A list whose bullet is a dash shows no bullet (a contract).~~ Fixed 2026-11-20: lists numbered by their style.
- ~~Line numbers are drawn inside a table's cells and counted on through it; Word leaves tables out.~~ Fixed
  2026-11-20 (and a line in pieces numbered once); a picture's or chart's line is numbered too since 2026-11-24.
- ~~A chart's series take a default palette instead of the document's theme colours.~~ Fixed 2026-11-20; chart
  line widths as Word's since 2026-11-24 (they were points taken as pixels).

## Open differences found on real documents (2026-11-26)

- ~~Word squeezes a justified line's spaces to fit a word; the app only stretches them (one line on a contract moves
  to the next page).~~ Mostly fixed in 1.1.3: an allowance of two spaces a line (96 of 120 test paragraphs break as
  Word's; Word's own limit varies with the text), and the contract's pages all hold Word's lines.

## Known limits from the 20-document set (2026-12-01)

- Running headers (STYLEREF) follow each page since 1.4.1; their switches for a heading's number (`\n`, `\r`, `\w`)
  still show its text.
- The manual has Word's 129 pages and its layout settles (1.3.5); its text is up to about 20 px lower than planned on
  some pages (small steps near pages 31, 50 and 73, causes not found yet). Its EMF shapes and frames of pictures are
  drawn since 1.4.0.
- Text boxes hold paragraphs and lists since 1.5.0 (each paragraph's spacing, indent, style and numbering drawn).
  A Word text box holding a table, or a picture among its text, does not open as the app's text box. The thesis
  cover's in-line title box floats in the app, and the lines under it are missing.
- Shapes in line with text are drawn since 1.4.2, as pictures in their line (moved and sized as pictures, not
  edited as shapes); one holding text shows its text only. The thesis's List of Figures is rebuilt by the app, without
  the boxes Word's stored result has.
- Fonts that are not installed use metric stand-ins (Verdana in DejaVu Sans, Calibri Light in Carlito): titles can
  wrap a word differently.
- Table borders thinner than a pixel are drawn a pixel wide: about 0.7 px a bordered box, so a page full of boxes
  can end one paragraph differently from Word (the form's pages 8 and 9; Word fits that paragraph with 2 px to spare).
- Saving the manual: a floating picture in a paragraph with equations goes back at the start of its paragraph, and
  one picture group moves; Word shows the saved file in 130 pages (pages 1 to 29 the same as the original).
