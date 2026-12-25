# Shrikant Hindi Paste Converter – plan

Display name (readme): **Shrikant Hindi Paste Converter – Kruti Dev to Unicode**
Plugin header name: **Shrikant Hindi Paste Converter** (so the slug the reviewers assign stays short)
Slug / folder / text domain: `shrikant-hindi-paste-converter` (free on WordPress.org, checked 2026-12-25)
Prefix: `SHPC_` / `shpc_` · Requires at least 6.3 · Requires PHP 7.4 · GPLv2 or later · free on WordPress.org

## The problem

Small Hindi newspapers and news portals still type news in **Kruti Dev 010** (or DevLys 010) in MS Word, because their print desk (PageMaker, CorelDraw, InDesign without Unicode Hindi) needs it. Kruti Dev is a legacy font: it draws Hindi glyphs on English letter codes. When a reporter pastes that text into WordPress, the website shows nonsense like `fnYyh esa ckfj'k` instead of `दिल्ली में बारिश`. Today they copy each story into an online converter, then copy it back.

## What the plugin does

1. **Paste and it's fixed.** Paste from Word or Google Docs into the block editor (or Classic Editor). The Kruti Dev parts become Unicode Hindi on the spot. English words, numbers and links in the same story stay as they are.
2. **Plain text too.** Text from WhatsApp or Notepad has no font name. The plugin recognises Kruti Dev by its letter patterns and asks: "This looks like Kruti Dev. Convert it?"
3. **Undo.** After an automatic conversion a snackbar says "Converted from Kruti Dev · Undo".
4. **Fix text already in a post.** "Kruti Dev → Unicode" (and back) in the block toolbar's ▾ menu, for the selected text or the whole block.
5. **Converter without leaving the post.** Editor ⋮ menu → Hindi Converter opens a popup: both directions, Copy, and "Insert into post" (after the selected block).
6. **Converter page.** Tools → Hindi Converter, for everyone who can write posts: Kruti Dev → Unicode, and Unicode → Kruti Dev for the print desk, with Copy buttons.
7. **Nothing leaves the browser.** Conversion is plain JavaScript in the editor: no server calls, no external services, no tracking.

### Not in 1.0

Chanakya / Walkman-Chanakya, Shusha and other legacy fonts; bulk conversion of old posts (preview + revision for undo); a front-end converter block/shortcode. Decide after 1.0 based on support requests and downloads.

## How it works

| Part | File | Notes |
|---|---|---|
| Converter core | `assets/js/converter.js` | Pure functions, no WordPress: `krutiToUnicode()`, `unicodeToKruti()`, `looksLikeKruti()` (score 0–1). Works in the browser (`window.shpcConverter`) and in Node for tests. |
| Block editor paste | `assets/js/editor.js` | Paste listener in the capture phase on the editor canvas (inside the iframe too). Reads `text/html`; converts only text inside runs whose `font-family` matches Kruti Dev / DevLys; then inserts the result through `wp.blocks.pasteHandler()` so lists, headings and bold survive. Post title field handled separately. |
| Toolbar button + undo | `assets/js/editor.js` | `wp.richText.registerFormatType` + `RichTextToolbarButton`; snackbar via `core/notices` with an Undo action. |
| Classic Editor | `assets/js/tinymce.js` | TinyMCE plugin via `mce_external_plugins` + `mce_buttons`: a "क ▾" menu button (Kruti Dev → Unicode, Unicode → Kruti Dev, Open Hindi Converter…), `PastePreProcess` for Word paste, a notice inside the editor with Undo (TinyMCE undo level, so Ctrl+Z works too). Text tab: a "Kruti → Unicode" quicktag (`QTags.addButton`) and the same ask-first notice for plain text. |
| Editor popup | `assets/js/editor.js` | `PluginMoreMenuItem` in the ⋮ menu opens a `Modal` with the converter; "Insert into post" uses `pasteHandler()` and inserts after the selected block. |
| Converter page | `includes/class-shpc-tools-page.php` | `add_management_page()`, capability `edit_posts` (Contributor and up). Both directions, Copy buttons. No settings here: administrators see a link to Settings → Writing. The dismissible SK ePaper Manager link lives only on this page. |
| Settings | `includes/class-shpc-settings.php`, option `shpc_settings` | One section on the core **Settings → Writing** page (`add_settings_section` on `writing`, capability `manage_options`); no new menu. Pasted from Word/Docs: convert with Undo / ask / off. Plain text: ask / off. Digits: keep 0–9 / ०–९. "Settings" action link on the Plugins screen. No promotion on this page. |

### Conversion rules to get right (Day 1–2)

- Character map for Kruti Dev 010 (DevLys 010 uses the same layout). Written from the font layout ourselves, not copied from other converters (licence).
- Re-ordering: `f` (ि matra) comes before the consonant in Kruti Dev and must go after it (also after half-letter clusters: `fLFkfr` → `स्थिति`). Reph `Z` comes after the syllable and becomes `र्` before it.
- Half letters, conjuncts (क्ष त्र ज्ञ श्र द्ध द्व ह्म …), nukta, chandrabindu, visarga, `A` → `।`.
- **Word autocorrect:** Word turns `'` and `"` into curly quotes and `-` into dashes. In Kruti Dev those keys are letters (`'` = श, `"` = ष), so the curly versions must be mapped too.
- Font name variants in pasted HTML: `Kruti Dev 010`, `KrutiDev010`, `Kruti Dev 011`, `DevLys 010`, quoted or not, inside `mso-` styles.

## Where things live

| What | Where | Who sees it |
|---|---|---|
| Converter page | Tools → Hindi Converter | Everyone who can write posts |
| Converter popup | Editor ⋮ menu → Hindi Converter | Same |
| Toolbar items | Block toolbar ▾ menu | Same |
| Settings | Settings → Writing, "Hindi Paste Converter" section | Administrators only |
| SK ePaper Manager link | Tools → Hindi Converter only, dismissible | Everyone on that page |

UI design (8 screens, Classic Editor included): https://claude.ai/artifact/TJLeA3vzyfuakVrC3ca2Ha

## Accuracy is the product

- `tests/corpus/`: pairs `name.kruti.txt` + `name.unicode.txt`. Goal: 30–50 real news stories (politics, crime, sport, names, places, numbers, dates).
- `tests/run.js` (Node, no dependencies): converts each story, reports character accuracy and the first differences. Gate: **≥ 99.5 %** overall, 100 % on the rules list above.
- Round-trip check: Unicode → Kruti Dev → Unicode must give the same text.
- Real files from a newspaper desk are the best test data; synthetic text alone is not enough.

## Days

| Day | Work | Done when |
|---|---|---|
| 1 | Plugin skeleton; `converter.js` Kruti Dev → Unicode; test runner; first corpus | Corpus ≥ 99.5 %, rules list passes |
| 2 | Unicode → Kruti Dev; `looksLikeKruti()`; curly quotes, dashes, digits; round-trip tests | Round trip clean; detection right on Kruti and on normal Hindi/English |
| 3 | Block editor: paste from Word/Docs HTML with font runs, mixed English, title field, Undo snackbar | Word file pasted → correct Unicode, English untouched, Undo restores |
| 4 | Plain-text detection notice; toolbar items; editor ⋮ popup; Classic Editor (Visual + Text) | All paths work in both editors |
| 5 | Tools page (both directions, Copy); Settings → Writing section + Plugins "Settings" link; Hindi translation; PHPCS; Plugin Check; WP 6.3 → 7.2, PHP 7.4 → 8.4 with WP_DEBUG | All checks clean; a Contributor sees the converter but not the settings |
| 6 | readme (privacy: no outbound requests), screenshots, banner + icon, a dismissible SK ePaper Manager link on the plugin's own page only, zip, submit | Submitted to WordPress.org |

## Ground rules

- Follow `WPORG-REVIEW-CHECKLIST.md` (lessons from the Newsglot review rounds).
- Text domain = slug exactly. Before uploading, check the slug on the review page; if the reviewers assign a different one, rename folder, main file, text domain and .pot before anything else.
- Notices only on the Plugins screen and the plugin's own page, always dismissible.
- Never change post content without the user doing something (paste, button, or confirming the notice).
- Local git only until the user asks to push. Commits as Shri Kant Gaur, no co-author lines.

## Open questions for the user

- Real Kruti Dev Word files from a newspaper desk for the test corpus (with their Unicode versions, if any).
- Kruti Dev digits: does the desk expect 0–9 or ०–९ on the website? (Default: keep 0–9.)
- Submit to WordPress.org only after the Newsglot theme review settles, or in parallel? (Plugin and theme queues are separate, so parallel is allowed.)
