# Shrikant Hindi Paste Converter – plan

Display name (readme): **Shrikant Hindi Paste Converter** for the submission (Plugin Check warns when it differs from the header); "Kruti Dev to Unicode" is in the short description and tags. Add " – Kruti Dev to Unicode" to the readme title after approval if wanted.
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

### Also in 1.0 (from the "what can still go wrong" review, 2026-12-25)

1. **Slug fix.** If a draft was saved before the title was converted, WordPress built the URL from the Kruti Dev title (`/fnyyh-esa-ckfj'k/`). When the title is converted and the slug still matches the old Kruti title, make a new slug from the Unicode title. Drafts only: a published post's URL is never changed.
2. **Every text field on the post screen.** Reporters also paste into the excerpt, tags, image caption and alt text (media modal), and Yoast / Rank Math SEO title and description. Detect Kruti Dev on paste in these plain fields too and show a small "Convert?" button next to the field (never change them silently).
3. **Missing characters in Unicode → Kruti Dev.** Some characters have no Kruti Dev form: ₹, the colon, %, ॐ, rare vowels (ऍ ऎ ऒ ॄ ऌ ॠ) and English letters (their keys are Hindi letters in Kruti Dev). Nukta letters (क़ ज़ फ़ ड़…) are fine: Kruti Dev has a nukta key. Never drop anything silently: use the closest form (₹ → रु., : → ः, ॐ → ओम्), then say "3 characters have no Kruti Dev form; the closest one was used" and highlight them in the output.
4. **Other legacy fonts.** Recognise Chanakya, Walkman-Chanakya, Shusha and other known legacy Hindi fonts by name. Do not convert them as Kruti Dev: show "Chanakya is not supported yet" and leave the text as it is.
5. **"Report a wrong conversion".** On the Tools page and in the popup: copies the input, the output and the plugin version to the clipboard, with the support-forum link. The plugin sends nothing by itself, so the "nothing leaves the browser" promise stays true.
6. **Never convert code, links or addresses.** Skip code blocks, `<code>`, `<pre>`, URLs, email addresses and @handles, even when the detection says Kruti Dev. #hashtags inside a Kruti Dev run cannot be protected: `#` is रु in Kruti Dev (`#i;s` = रुपये). In plain text they lower the detection score instead.

### Not in 1.0

- **Chanakya / Walkman-Chanakya, Shusha** and other legacy fonts (1.0 only recognises them and says so).
- **Remington (Kruti) typing mode.** Many older typists only know the Kruti/Remington layout and will type straight into WordPress. Probably the most common support question; a candidate paid feature. In 1.0: FAQ pointing to Windows' "Hindi Traditional (Remington)" keyboard or Google Input Tools.
- **Bulk conversion of old posts** (preview, revision for undo). Some sites load a Kruti Dev web font in their theme, so old posts look right on screen while Google and site search see gibberish. Probably the most valuable v2 feature. After converting, the theme's Kruti Dev font has to go, or Unicode text shows wrong: the tool must say so.
- **Page builders** (Elementor, tagDiv Composer, WPBakery) have their own text editors; 1.0 does not hook into them.
- A front-end converter block/shortcode.

Decide after 1.0 based on support requests and downloads.

## How it works

| Part | File | Notes |
|---|---|---|
| Converter core | `assets/js/converter.js` | Pure functions, no WordPress: `krutiToUnicode()`, `unicodeToKruti()`, `looksLikeKruti()` (score 0–1). Works in the browser (`window.shpcConverter`) and in Node for tests. |
| Block editor paste | `assets/js/editor.js` | Paste listener in the capture phase on the editor canvas (inside the iframe too). Reads `text/html`; converts only text inside runs whose `font-family` matches Kruti Dev / DevLys; then inserts the result through `wp.blocks.pasteHandler()` so lists, headings and bold survive. Post title field handled separately. |
| Toolbar button + undo | `assets/js/editor.js` | `wp.richText.registerFormatType` + `RichTextToolbarButton`; snackbar via `core/notices` with an Undo action. |
| Shared paste code | `assets/js/paste-html.js`, `assets/js/fields.js` | No WordPress editor code, used by both editors: Kruti Dev text inside pasted HTML (`convertHtml`, `inspect`), and the "Convert" card next to plain fields (plain DOM, Yoast through its store). |
| Classic Editor | `assets/js/classic.js` + `assets/js/tinymce.js` | TinyMCE plugin via `mce_external_plugins` + `mce_buttons`: a "क ▾" menu button (Kruti Dev → Unicode, Unicode → Kruti Dev, Open Hindi Converter…), `PastePreProcess` for Word paste, a notice inside the editor with Undo (TinyMCE undo level, so Ctrl+Z works too). Text tab: a "Kruti → Unicode" quicktag (`QTags.addButton`) and the same ask-first notice for plain text. |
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
| Converter popup | Editor ⋮ menu → Hindi Converter (WordPress 7.2: ⋮ → Panels → Hindi Converter), toolbar ▾ → "Open Hindi Converter…", command palette (Ctrl+K) | Same |
| Toolbar items | Block toolbar ▾ menu: Kruti Dev → Unicode, Unicode → Kruti Dev, Open Hindi Converter… | Same |
| Settings | Settings → Writing, "Hindi Paste Converter" section | Administrators only |
| SK ePaper Manager link | Tools → Hindi Converter only, dismissible | Everyone on that page |

UI design (8 screens, Classic Editor included): https://claude.ai/artifact/TJLeA3vzyfuakVrC3ca2Ha

## Accuracy is the product

- `tests/corpus/`: pairs `name.kruti.txt` + `name.unicode.txt`. Goal: 30–50 real news stories (politics, crime, sport, names, places, numbers, dates).
- `tests/run.js` (Node, no dependencies): converts each story, reports character accuracy and the first differences. Gate: **≥ 99.5 %** overall, 100 % on the rules list above.
- Round-trip check: Unicode → Kruti Dev → Unicode must give the same text (apart from the characters Kruti Dev cannot show, which must be reported).
- **Sources to test the paste from** (the clipboard HTML differs): MS Word (Windows + Mac), **WPS Office**, **LibreOffice Writer**, Google Docs (a .docx uploaded with Kruti Dev text), WhatsApp Web/Desktop, Notepad, and **PDFs made in PageMaker/CorelDraw** (usually no font name, sometimes broken matra order: treat as plain text and keep such samples in the corpus).
- **Font versions:** check that Kruti Dev 010, 011, 016 and 040 and DevLys 010 really share one layout before treating them the same; add each name found to the detection list.
- **Must stay untouched:** code, URLs, emails, @handles, #hashtags, and text in English or Unicode Hindi in the same paragraph.
- Real files from a newspaper desk are the best test data; synthetic text alone is not enough.

## Days

| Day | Work | Done when |
|---|---|---|
| 1 | Plugin skeleton; `converter.js` Kruti Dev → Unicode; test runner; first corpus | Corpus ≥ 99.5 %, rules list passes |
| 2 | Unicode → Kruti Dev with the missing-character report; `looksLikeKruti()`; legacy-font names (Kruti versions, DevLys, Chanakya, Shusha…); skip code/URLs/emails/handles; curly quotes, dashes, digits; round-trip tests | Round trip clean; detection right on Kruti, normal Hindi and English; unsupported fonts left alone |
| 3 | Block editor: Word/Docs paste with font runs, mixed English, title field, slug fix, Undo snackbar | Word file pasted → correct Unicode, English untouched, slug follows the converted title, Undo restores |
| 4 | Plain-text ask notice; other post-screen fields (excerpt, tags, media caption/alt, Yoast/Rank Math) with "Convert?"; toolbar items; editor ⋮ popup | Every field a reporter pastes into is covered |
| 5 | Classic Editor: "क ▾" button, paste, notice with Undo, Text-tab quicktag, ask-first for plain text; the paste-source matrix (Word, WPS, LibreOffice, Docs, WhatsApp, PDF) | All sources tested in both editors |
| 6 | Tools page (both directions, Copy, "Report a wrong conversion"); Settings → Writing section + Plugins "Settings" link; Hindi translation; PHPCS; Plugin Check; WP 6.3 → 7.2, PHP 7.4 → 8.4 with WP_DEBUG | All checks clean; a Contributor sees the converter but not the settings |
| 7 | readme with privacy (no outbound requests) and FAQ (below), screenshots, banner + icon, the dismissible SK ePaper Manager link on the Tools page, zip, submit | Submitted to WordPress.org |

### Day 1 notes (2026-12-25)

- `assets/js/converter.js`: `krutiToUnicode( text, { digits } )`. Longest-match reading, half letter + `k` = full letter, ि moved after its cluster, reph moved before its syllable, Word's curly quotes turned back into the ' and " keys. Works in Node and the browser (checked in Playground: WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4, WP_DEBUG, no errors).
- `node tests/run.js`: 55 rules pass; corpus 4 stories, 1,028 characters, 100 %.
- **The corpus is written by us, from the same layout knowledge as the code.** It proves the rules and the reordering, not the table itself. Real desk files are needed before release.
- To confirm with real files: `=` vs `=k` for त्र; the extended glyphs (`Ì Í Î Ï Ñ Ô Ö Ü È ±`); the Kruti Dev digit keys (`å ƒ „ …`); `(` as `;`; whether `–` and `—` really mean दृ and कृ (Word also uses them as dashes).
- Risk found: Word's "Capitalize first letter of sentences" also works in Kruti Dev text and changes letters (`esa` → `Esa`, म्ें). It cannot be undone reliably; the FAQ should tell desks to switch it off, and the corpus should include such a file.

### Day 2 notes (2026-12-25)

- `toKruti( text )` → `{ text, missing: [ { char, index, replacement } ] }`, and `unicodeToKruti( text )` for the text alone. Reads Unicode cluster by cluster: ि goes first, reph last, ready-made conjuncts (क्ष त्र ज्ञ श्र द्ध द्य द्व क्र ट्र…), the tall ्र after ट ठ ड ढ छ, कृ दृ हृ glyphs, रु रू, ईं, quotes by position, Devanagari digits. Zero-width joiners are dropped.
- `looksLikeKruti( text )` → 0–1, prompt at 0.5: common Kruti Dev words, Kruti Dev signs inside words, ा/ो keys, words without English vowels, the danda key; English and Hinglish words pull it down; one word alone stays under 0.5. Mostly Unicode Hindi → 0.
- `fontKind( family )` → `kruti` (Kruti Dev / DevLys, any spelling) or `unsupported` (Chanakya, Walkman-Chanakya, Shusha, Agra, APS-DV, DV-TT, Kundli, Akruti, Shivaji, Kruti Dev 5xx–9xx) or null.
- Kruti → Unicode keeps URLs, emails and @handles as they are.
- Fixed: a half nukta letter (`¶+`, फ़्) came out halant-then-nukta; Unicode wants nukta first (found by the round-trip test).
- `node tests/run.js`: 62 rules, corpus 100 %, 24 reverse cases, round trip of the 4 stories (same keys as typed) and of 192 single words (unique words from the SK ePaper Pro Hindi translation), 25 detection cases, 14 font names: all pass.

### Day 3 notes (2026-12-25)

- `assets/js/editor.js`, loaded only on the post edit screen (`enqueue_block_editor_assets` + screen base `post`). It listens for paste in the capture phase, on the page and inside the editor iframe (WP 7.x).
- Reads the pasted HTML and finds each piece of text set in Kruti Dev: inline style, `<font face>`, and Word's `<style>` rules (MsoNormal, headings, classes; `mso-ascii-font-family` wins). Only those pieces are converted; English in Calibri/Arial stays as it is. A word that Word splits across two spans is joined first.
- Then it hands the changed HTML back to the editor as a new paste, so headings, bold, lists and links are made by WordPress itself.
- Skipped: code and preformatted blocks, inputs, setting "paste" = off. Chanakya and other legacy fonts: pasted as they are, with a warning snackbar.
- Title: converted like the content. If the URL slug was made from the Kruti Dev title (compared with the title before the paste, the saved title, and the pasted text), a draft or pending post gets a fresh slug; a published post keeps its URL and shows a notice.
- Snackbar "Kruti Dev text converted to Unicode Hindi." with Undo (puts back the blocks and title from before the paste; falls back to the editor's undo if something changed since).
- Fixed: the slug was not cleared when the title was emptied before pasting; the saved title is now one of the candidates.
- `tests/paste/playground.js` with fixtures (Word with Kruti + English spans, Word with Kruti as the default font, Google Docs, Chanakya, English, title). Passed on WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4 with WP_DEBUG, no JS errors.

### Day 4 notes (2026-12-25)

- **Plain text** (WhatsApp, Notepad, any paste without a Kruti Dev font name): pasted as it is; if `looksLikeKruti()` ≥ 0.5, a card under the block asks "The text you pasted looks like Kruti Dev. Convert it to Unicode Hindi?" with a preview, Convert, Keep as is and "Always convert text that looks like Kruti Dev" (saved per user in the editor preferences, `core/preferences`). Convert puts the post back as it was before the paste and pastes the Unicode text in the same place, so only the pasted part changes (also when it was pasted inside a Unicode paragraph). The card goes away as soon as the post changes in any other way. Same card for Word pastes when the setting is "ask". Title pastes: only the pasted part of the title is converted.
- **Other fields**: excerpt, tags, media modal alt text and caption, any text field or textarea in the sidebar and the media modal. Never changed silently: a small card "This looks like Kruti Dev text. [Convert] [Keep as is]" next to the field. Convert replaces only the pasted part, through the browser's own editing (`insertText`), so React, the media modal and Ctrl+Z see a normal edit; alt text and caption are saved by the media modal as usual.
- **Yoast SEO** fields are Draft.js editors that ignore `insertText` and keep their own selection: the SEO title, meta description and social title/description are changed through Yoast's own data store (`updateData`, `setFacebookPreview…`, `setTwitterPreview…`), replacing only the pasted text; Yoast variables (`%%title%%`…) stay. Other Draft.js fields get no button. **Rank Math** fields are normal text fields: covered by the generic path; variables (`%title%`…) stay.
- **Toolbar ▾**: "Kruti Dev → Unicode", "Unicode → Kruti Dev" (selected text, or the whole block when nothing is selected; bold/links kept; missing characters → snackbar), "Open Hindi Converter…".
- **Popup**: both directions (switching carries the result over), Copy, "Insert into post" (Kruti → Unicode only, after the selected block, or at the end), the list of characters with no Kruti Dev form and their closest form, "Report a wrong conversion" (copies version + input + output, links to the support forum; nothing is sent).
- **WordPress 7.2 moved plugin items of the ⋮ menu into ⋮ → Panels**, which reporters won't find; so the popup also opens from the toolbar ▾ menu and the command palette (Ctrl+K → "Hindi Converter").
- Found by testing with real mouse clicks: the cards are drawn by Popover outside our own element, so the "click outside closes the card" check closed it before Convert ran. Fixed; the test helper now sends mousedown/mouseup/click like a real click.
- Also found with real clicks: WordPress 7.2's new tag field (a combobox) empties itself when the mouse is pressed outside it, so pressing Convert lost the text. While the card is open, presses on it are kept away from other "click outside" handlers (capture listener on window) and the field keeps the focus.
- Test runner mistake found: a zsh loop (`set -- $v`) passed "6.3 7.4" as one value, so Playground silently used the latest WordPress; the scripts now print the real `branch-*` body class. Day 3 and Day 4 tests were rerun on a confirmed WP 6.3 / PHP 7.4 and pass.
- Copy: `execCommand('copy')` first, Clipboard API only if that fails (the API is blocked when wp-admin runs inside an iframe).
- Tests: `tests/paste/editor-ui.js` (27 checks) passed on WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4 with WP_DEBUG, no JS errors; Day 3's `tests/paste/playground.js` still passes. `tests/paste/seo-yoast.js` and `tests/paste/seo-rankmath.js` install the SEO plugin inside Playground (Rank Math needs its setup wizard marked done) and pass on WP 7.2.

### Day 5 notes (2026-12-25)

- Refactor: the HTML conversion (`paste-html.js`) and the field card (`fields.js`, now plain DOM instead of a React Popover) are shared by both editors. Block editor tests rerun after the move: pass.
- **Classic Editor, Visual tab**: TinyMCE plugin `shpc` (`mce_external_plugins` + `mce_buttons`, only on the post screen with the Classic Editor). Paste is caught in the capture phase on the editor document; the converted HTML goes back through TinyMCE's own paste code (`mceInsertClipboardContent`), so Word markup is cleaned exactly as in a normal paste. Notice at the top of the editor: "Kruti Dev text converted to Unicode Hindi (5 paragraphs). Undo or press Ctrl+Z" (⌘Z on Mac). Plain text: pasted as it is, the notice asks with a preview, Convert = undo the paste and paste the Unicode text; Undo after that goes back to the Kruti Dev text. A new paste closes the old notice.
- **"क ▾" button**: Kruti Dev → Unicode, Unicode → Kruti Dev, Open Hindi Converter…. With a selection: the selection. Without: only the paragraphs in the other script (looks like Kruti Dev / has Devanagari), so English paragraphs are never touched. Registered shortcodes are never converted (only known names: in Kruti Dev `[` is a letter key, `[k` = ख).
- **Text tab**: Word/Docs paste converted at once (plain text, which is what a textarea takes), notice with Undo; plain text asks first; "Kruti → Unicode" quicktag converts the selection or every paragraph that looks like Kruti Dev, leaving tags, attributes, entities and shortcodes alone.
- **Title**: Word paste converted at once with Undo; plain text gets the field card. Drafts: the sample permalink is fetched again from the Unicode title (WordPress's own `sample-permalink` request). Published posts: URL kept, notice says so.
- **Excerpt, tags, media modal, Yoast** on the Classic screen: the same field card as in the block editor.
- **"Always convert"** is saved in the user's `persisted_preferences` (REST `users/me`), the same place the block editor keeps it, so the choice is shared by both editors.
- **Popup** in the Classic Editor: an HTML `<dialog>` with the same features as the block editor popup. Found: WordPress's `.button` class beats the `hidden` attribute (Insert was visible for Unicode → Kruti Dev); fixed with CSS.
- **Paste-source matrix** (`tests/paste/matrix.js`, fixtures in `tests/paste/matrix/`): Word (Windows), Word (Mac, PostScript font name `KrutiDev010`, curly ’), WPS Office, LibreOffice (`<font face="Kruti Dev 010, serif">`), Google Docs, WhatsApp (plain), PDF (plain, lines broken mid-sentence) × block editor, Classic Visual, Classic Text: 21/21 on WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4, no JS errors, no PHP notices on the page with WP_DEBUG. **The fixtures follow each program's clipboard format but are written by us**: real files from a desk are still the real test.
- **Real keyboard paste** (`tests/paste/real-paste.js`): text put on the system clipboard, then Ctrl/⌘+V, for Google Docs and WhatsApp in all three places: pass. (Chrome cleans HTML written by the Clipboard API, so Word's `<style>` rules can only be tested with synthetic paste events.)
- `tests/paste/classic.js` (30 checks): pass on WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4.

### Day 6 notes (2026-12-25)

- **Tools → Hindi Converter** (`edit_posts`, so Contributor and up): both directions (switching carries the result over), live paragraph count, list of characters with no Kruti Dev form, Clear, Copy, "Report a wrong conversion" (copies version + input + output, then links to the support forum; nothing is sent). Word/Docs HTML pasted into the empty box is converted by font name, so English stays. Admins see a link to the paste settings.
- **Settings → Writing** section "Hindi Paste Converter" (`#shpc-settings`): Word/Docs paste = convert at once / ask / do nothing; text without a font name = ask / do nothing; digits = keep 0–9 / ०–९; who can use it. `register_setting` with `SHPC_Plugin::sanitize` (known keys only, `sanitize_key`, unknown value → default). Plugins screen "Settings" link for `manage_options`.
- `uninstall.php` deletes `shpc_settings`. The per-user "always convert" flag lives in core's `persisted_preferences` and is left alone (it is the user's editor preferences, shared with core).
- **Translation**: `python3 bin/i18n/build.py` → `languages/shrikant-hindi-paste-converter.pot` (shipped, 68 strings) and, from `bin/i18n/hi_IN.py`, a checked `.po` / `.mo` / per-script JSON in `bin/i18n/build/` (not shipped: WordPress.org serves translations; the `.po` is what gets imported on translate.wordpress.org). No `load_plugin_textdomain` (WordPress loads it just in time).
- Found and fixed: an earlier scripted edit had pasted the same code block between every character of `class-shpc-plugin.php` (3.7 MB; PHPCS hung on it). Restored from git and redone with a normal edit.
- Tests: `tests/paste/tools.js` (22 checks: Tools page, Settings save + sanitize + effect, Plugins link, hi_IN PHP + JS strings, Contributor access, delete → option gone): pass on WP 7.2 / PHP 8.3 and WP 6.3 / PHP 7.4, 0 PHP notices, 0 JS errors. Regressions after the changes: classic.js and editor-ui.js on 7.2, matrix 21/21 on WP 7.2 / PHP 8.4 and WP 6.3 / PHP 7.4: all pass. PHPCS (WordPress, PHPCompatibilityWP 7.4-) clean; unit tests pass.
- Plugin Check (local site): no code findings. Only dev files (`.gitignore`, PLAN.md, the checklist; not in the zip) and the missing readme.txt (Day 7).
- Zip now also leaves out `bin/`.

### Day 7 notes (2026-12-25)

- Version **1.0.0** (header, `SHPC_VERSION`, `converter.version`, .pot).
- `readme.txt`: description, settings, installation, 14 FAQ items (all from the list below plus server/fonts/print desk/uninstall), Privacy (no requests, no cookies; what is stored), 7 screenshots, changelog. Short description 133 characters.
- **SK ePaper Manager note** on Tools → Hindi Converter only: `notice inline is-dismissible`, hidden when SK ePaper Manager is active (`SK_EPAPER_VERSION`). Admins get the Add Plugins search link, others the WordPress.org page. × saves `shpc_hide_epaper_note` user meta through AJAX with nonce + `edit_posts`; uninstall removes that meta for all users.
- `sh bin/build-zip.sh` → `dist/shrikant-hindi-paste-converter-1.0.0.zip` (31 files; rebuilds the .pot; stops if Version ≠ Stable tag; leaves out bin, tests, wporg-assets, plan files).
- `wporg-assets/`: screenshot-1…7.png (taken in Playground on WP 7.2 by `tests/screenshots.js`, 2560×1600), banner-772x250 / 1544x500, icon-128 / 256 (`tests/art.js`). These go to SVN `/assets` after approval, not into the zip.
- Plugin Check on a clean Playground site (WP 7.2) with only the zip installed: **no errors, no warnings** (after the readme name was made the same as the header).
- `tests/paste/tools.js` now 29 checks (note shown, closed for good, bad nonce refused, Contributor link, meta removed on delete): pass on WP 7.2 / PHP 8.4 and WP 6.3 / PHP 7.4.
- **Found while taking screenshots:** a 9-word WhatsApp line without the danda (`dy lqcg ls iwjs 'kgj esa ckny Nk, jgsaxs`) scores 0.44, under the 0.5 ask threshold; with a full sentence and `A` it is 0.93. Covered by the FAQ ("very short text may not"), but worth tuning in 1.0.1 with real WhatsApp messages from a desk.
- Seen: WordPress core cuts long Hindi slugs at 200 encoded bytes (`दिल्ली-में-अगले-दो-दिन-बार`). Core behaviour, not ours; a possible FAQ item.

- **Tools page redesign** (after the user's first look on the local site): direction as a segmented control with a one-line hint per direction, two cards (head with Clear / Copy, text, foot with paragraph count / missing characters / status), ⇄ swap button between them (turns 90° on narrow screens), placeholder with an example, Copy disabled while empty, "Paste settings" as the page-title button, report link + tip under the cards. Tools test now 31 checks: pass on 7.2 and 6.3.
- Found while checking the user's screenshot: Kruti Dev types ॉ with the `‚` key (U+201A), which looks like a comma; a real comma is ए. Text where `‚` became `,` (retyped, some apps) gives कए. Can't be told apart. Also fixed: ॉ typed as `kW` (ा + ॅ) is now joined into one ॉ (3 new rules, 65/65).

- **Editor UI redesign** (same look as the Tools page): the block editor popup and the Classic dialog now use the shared segmented control, hint line, two cards (Clear / Copy in the head, count / missing / status in the foot), ⇄ swap, example placeholders, and a footer with Report on the left and "Goes after the selected block." + Insert into post on the right. 920 px wide, grey background so the cards stand out. Ask card, field card and Classic notice got the "क" badge and an accent border, so it is clear which plugin is asking. editor-ui, classic and tools tests pass on 7.2 and 6.3; Plugin Check on the zip: no errors.

- **Settings section redesign**: the section is a card (क badge in the title, highlighted when opened from the Plugins "Settings" link), each choice is a box with a title, one line on what it does and a "Recommended" badge, digits show a sample (अगले 48 घंटे / अगले ४८ घंटे), and "Who can use the converter" lists the site's roles that have `edit_posts` as chips. common.css is loaded on options-writing.php only. Tools test passes on 7.2 and 6.3.

### 1.0.1 (2026-12-31, from the team's task list)

- Ready-made sign keys Ç Ê Æ É Ã Ä Ò; signs typed in another order (`orderSigns()`); addresses told apart from "/" words (`EMAIL`, `isHandle()`); English kept in text without a font name (`keepEnglish`: `KEEP_WORDS`, `KEEP_SHORT`, `isEnglishWord()`); `<br>` never joins two lines; – — … ÷ in Unicode → Kruti Dev.
- `keepEnglish` is off for text with a font name: there the font says what is Kruti Dev.
- Tests: `tests/english.js` is new; `tests/paste/matrix` has a Shift+Enter case and a WhatsApp case with English words.
- Still needed: a real Word file from a newspaper desk.

### Submitting (the user does this)

1. https://wordpress.org/plugins/developers/add/ → upload `dist/shrikant-hindi-paste-converter-1.0.0.zip`.
2. Check the slug shown on the review page is `shrikant-hindi-paste-converter`. If it differs, rename folder, main file, text domain and .pot before anything else (see the checklist).
3. After approval: SVN trunk + tags/1.0.0 from the zip contents, `wporg-assets/*` into `/assets`; import `bin/i18n/build/shrikant-hindi-paste-converter-hi_IN.po` on translate.wordpress.org.

### readme FAQ to write (Day 7)

- I type in the Kruti / Remington layout. Can I type straight into WordPress? (Not yet: use Windows' "Hindi Traditional (Remington)" keyboard or Google Input Tools.)
- My old posts are in Kruti Dev and look fine on my site. Should I convert them? (Yes for Google and search; bulk conversion is planned; remove the theme's Kruti Dev font afterwards.)
- It doesn't work in the WordPress mobile app. (The app doesn't run plugin code in the editor: open wp-admin in the phone's browser.)
- Hindi looks odd on my site after converting. (The theme's font has no Hindi letters: add a Devanagari font such as Noto Sans Devanagari.)
- My newspaper uses Chanakya or another font. (Recognised, not converted yet; tell us on the forum.)
- A word came out wrong. (Use "Report a wrong conversion" and paste it on the support forum.)
- Does it work with Elementor / my news theme's builder? (Not in 1.0; it works in the block editor and Classic Editor.)
- Does my text go to any server? (No. Everything runs in your browser.)
- Where is the Hindi Converter? (Block toolbar ▾ → "Open Hindi Converter…", or Ctrl+K and type "Hindi". The ⋮ menu has it too; on WordPress 7.2 it is under ⋮ → Panels.)
- I pasted from WhatsApp and nothing happened. (Text without a font name is only recognised when it looks like Kruti Dev; very short text may not. Use the toolbar ▾ → "Kruti Dev → Unicode".)
- Some words come out with a broken first letter. (Word's AutoCorrect capitalised the first letter of a sentence: File → Options → Proofing → AutoCorrect Options, untick "Capitalize first letter of sentences".)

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
