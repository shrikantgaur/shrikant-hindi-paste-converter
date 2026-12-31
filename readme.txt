=== Shrikant Hindi Paste Converter ===
Contributors: shrikantgaur
Tags: hindi, kruti dev, unicode, devanagari, converter
Requires at least: 6.3
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Kruti Dev to Unicode: paste Kruti Dev text from Word and it becomes Unicode Hindi. Converts back to Kruti Dev for the print desk too.

== Description ==

Many Hindi newspapers and news portals still type their news in **Kruti Dev 010** (or DevLys 010) in MS Word, because the print desk needs it. Kruti Dev is an old font that draws Hindi letters on English keys. Pasted into WordPress, the story shows up as `fnYyh esa ckfj'k` instead of `दिल्ली में बारिश`, and Google and your site search see the same nonsense.

With this plugin the reporter just pastes. The Kruti Dev text becomes proper Unicode Hindi on the spot, and English words, numbers and links in the same story stay as they are.

**[Try the live demo](https://playground.wordpress.net/?mode=seamless&blueprint-url=https://wordpress.org/plugins/wp-json/plugins/v1/plugin/shrikant-hindi-paste-converter/blueprint.json)** - a temporary WordPress site in your browser with sample Kruti Dev text ready to paste. No install and no signup.

Watch how it works (3 minutes, in Hindi):

https://youtu.be/Vr0L6861gLs

= Paste and it's fixed =

* **Word, Google Docs, WPS Office, LibreOffice:** the copied text carries the font name, so only the parts set in Kruti Dev or DevLys are converted. Headings, bold, lists and links are kept.
* **WhatsApp, Notepad, PDF:** text without a font name is recognised by its letter patterns. The plugin asks first: "The text you pasted looks like Kruti Dev. Convert it to Unicode Hindi?" Tick "Always convert" and it stops asking.
* **Undo:** every automatic conversion can be undone with one click, or with Ctrl+Z.
* **Title and URL:** the post title is converted too. If WordPress already made the URL of a draft from the Kruti Dev title, it gets a new one from the Hindi title. A published post keeps its URL, so old links keep working.
* **Every field on the post screen:** excerpt, tags, image caption and alt text, Yoast SEO and Rank Math titles and descriptions. These are never changed silently: a small "Convert" button appears next to the field.

= Fix text that is already in a post =

* Block editor: block toolbar ▾ → **Kruti Dev → Unicode** or **Unicode → Kruti Dev**, for the selected text or the whole block.
* Classic Editor: the **क ▾** button does the same; in the Text tab, the **Kruti → Unicode** button.

= Hindi Converter =

* **Tools → Hindi Converter**, and a popup inside the editor (toolbar ▾ → "Open Hindi Converter…", or Ctrl+K and type "Hindi").
* Both directions: Kruti Dev → Unicode for the website, Unicode → Kruti Dev for the print desk. Copy, and "Insert into post" in the editor.
* Some characters have no Kruti Dev form (₹, the colon, ॐ…). The converter uses the closest one and tells you which, so nothing is lost silently.
* "Report a wrong conversion" copies the text, the result and the plugin version, ready to paste on the support forum.

= Safe by design =

* Everything runs in your browser. Your text is never sent to any server, ours or anyone else's.
* Code blocks, URLs, email addresses and @handles are never converted.
* Other old Hindi fonts (Chanakya, Shusha, Walkman-Chanakya and more) are recognised and left as they are, with a message, instead of being turned into wrong text.
* Works with the block editor and the Classic Editor plugin.
* Everyone who can write posts (Contributor and up) can use it. Only administrators can change the settings.

= Settings =

**Settings → Writing → Hindi Paste Converter**:

* Pasted from Word or Google Docs: convert at once, with Undo (default), ask first, or do nothing.
* Text without a font name (WhatsApp, Notepad): ask when it looks like Kruti Dev (default), or do nothing.
* Digits: keep 0–9 (default), or write Hindi digits ०–९.

== Installation ==

1. In your WordPress admin go to **Plugins → Add New**, search for "Shrikant Hindi Paste Converter" and click **Install Now**, then **Activate**.
2. Open a post and paste a Kruti Dev story from Word. That's all.
3. Optional: change what happens on paste under **Settings → Writing**.

== Frequently Asked Questions ==

= Can I try it before installing? =

Yes. [Open the live demo](https://playground.wordpress.net/?mode=seamless&blueprint-url=https://wordpress.org/plugins/wp-json/plugins/v1/plugin/shrikant-hindi-paste-converter/blueprint.json). It opens a temporary WordPress site with sample Kruti Dev text and short steps in English and Hindi, and disappears when you close the tab. It takes about half a minute to load and works best on a computer.

= Does my text go to any server? =

No. The conversion is JavaScript that runs in your browser. The plugin makes no requests to other sites and has no tracking.

= Which fonts does it convert? =

Kruti Dev 010 and DevLys 010, which share one keyboard layout, whatever way Word writes the name (for example `Kruti Dev 010` or `KrutiDev010`). Other Kruti Dev 0xx versions are treated the same way. If one of them comes out wrong, please report it.

= My newspaper uses Chanakya or another font. =

Chanakya, Walkman-Chanakya, Shusha and several other old Hindi fonts are recognised but not converted yet: the text is pasted as it is, with a message. Please tell us on the support forum which font you use.

= I pasted from WhatsApp and nothing happened. =

WhatsApp text has no font name, so the plugin only recognises it when it clearly looks like Kruti Dev. A very short text may not. Select it and use block toolbar ▾ → "Kruti Dev → Unicode" (Classic Editor: the क ▾ button).

= A word came out wrong. =

Open Tools → Hindi Converter, paste the original Kruti Dev text and click "Report a wrong conversion". It copies the text, the result and the plugin version. Paste that into a new topic on the support forum and write the right word. Nothing is sent by the plugin itself.

= Some words come out with a broken first letter. =

Word's AutoCorrect capitalised the first letter of a sentence, and in Kruti Dev a capital letter is a different Hindi letter. In Word go to File → Options → Proofing → AutoCorrect Options and untick "Capitalize first letter of sentences".

= Where is the Hindi Converter in the editor? =

Block toolbar ▾ → "Open Hindi Converter…", or press Ctrl+K (⌘K on a Mac) and type "Hindi". It is also in the editor's ⋮ menu; on WordPress 7.2 that is ⋮ → Panels. In the Classic Editor: the क ▾ button. Outside the editor: Tools → Hindi Converter.

= Hindi looks odd on my site after converting. =

Your theme's font probably has no Hindi letters, so the browser uses a fallback. Add a Devanagari font such as Noto Sans Devanagari to your theme.

= My old posts are in Kruti Dev and look fine on my site. Should I convert them? =

Yes, if you want Google and your site search to read them: they look fine only because the theme loads a Kruti Dev font. Converting all old posts at once is not in this version yet; you can fix single posts with the toolbar ▾ menu. After converting, remove the Kruti Dev font from the theme, or the Unicode text will show wrong.

= I type in the Kruti Dev (Remington) layout. Can I type straight into WordPress? =

Not with this plugin yet. Use Windows' "Hindi Traditional (Remington)" keyboard or Google Input Tools, which type Unicode Hindi with the same keys.

= It doesn't work in the WordPress mobile app. =

The app does not run plugin code in its editor. Open your site's wp-admin in the phone's browser instead.

= Does it work with Elementor or my theme's page builder? =

Not in this version. It works in the WordPress block editor and in the Classic Editor. The Tools → Hindi Converter page works for any text: convert there and copy.

= What should the print desk do with Unicode → Kruti Dev? =

Convert, click Copy, and paste into a document set in the Kruti Dev 010 font.

= What is removed when I delete the plugin? =

Its settings, and the "closed" mark of its one note. Your posts are never touched: converted text is your content.

== Privacy ==

This plugin does not send any data anywhere, does not use cookies and does not track anyone. All conversion happens in the browser of the person who is writing.

It stores:

* its settings, in the `shpc_settings` option;
* per user, the "Always convert" choice, in WordPress's own editor preferences;
* per user, whether the SK ePaper Manager note on the Tools page was closed.

The "Support forum" and "See it on WordPress.org" links open WordPress.org only when you click them.

== Screenshots ==

1. Block editor: a story pasted from Word in Kruti Dev becomes Unicode Hindi, with Undo. English words stay as they are.
2. Block editor: text from WhatsApp has no font name, so the plugin asks first.
3. Block toolbar ▾: Kruti Dev → Unicode and back for text already in a post.
4. The Hindi Converter popup in the editor: both directions, Copy and Insert into post.
5. Classic Editor: pasted and converted, with Undo, and the क ▾ button.
6. Tools → Hindi Converter: Unicode → Kruti Dev for the print desk, with the characters Kruti Dev cannot show.
7. Settings → Writing: what happens on paste.

== Changelog ==

= 1.0.1 =
* Fixed: words typed with the ready-made keys Ç, Ê, Æ, É, Ã, Ä and Ò (हिंदू, गर्मी, आर्थिक, गई, घर, भी) are now converted.
* Fixed: signs typed in another order now give the right Unicode (ऑफिस, सर्वोच्च, में, प्रेस, लड़ाई), so search finds these words.
* Fixed: words with a slash, such as पक्ष/विवरण and नियम/कारण, are no longer taken for an email address.
* Fixed: two lines separated by Shift+Enter in Word stay on two lines.
* Fixed: Unicode → Kruti Dev writes – and — as a hyphen and … as three dots, and tells you about ÷ and other characters that Kruti Dev does not have.
* Fixed: with the "Hindi digits" setting, digits inside web addresses are no longer changed.
* Improved: in text from WhatsApp or Notepad, short forms (BJP, PM, COVID-19) and common English words (WhatsApp, YouTube) stay in English.
* Improved: English text with slashes ("and/or", "his/her") no longer brings up the "Convert?" question.

= 1.0.0 =
* First release: paste conversion in the block editor and the Classic Editor, ask-first for plain text, Undo, title and URL fix, Convert buttons for post screen fields (excerpt, tags, media, Yoast SEO, Rank Math), toolbar items, Hindi Converter popup and Tools page in both directions, Settings → Writing section.

== Upgrade Notice ==

= 1.0.1 =
More Kruti Dev words convert correctly, line breaks from Word are kept, and BJP, PM or COVID-19 in WhatsApp text stay in English.

= 1.0.0 =
First release.
