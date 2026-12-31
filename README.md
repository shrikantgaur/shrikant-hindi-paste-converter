<p align="center">
  <img src="wporg-assets/banner-1544x500.png" alt="Shrikant Hindi Paste Converter: Kruti Dev to Unicode Hindi in WordPress">
</p>

# Shrikant Hindi Paste Converter

[![WordPress.org version](https://img.shields.io/wordpress/plugin/v/shrikant-hindi-paste-converter?label=WordPress.org)](https://wordpress.org/plugins/shrikant-hindi-paste-converter/)
[![Tested up to](https://img.shields.io/wordpress/plugin/tested/shrikant-hindi-paste-converter)](https://wordpress.org/plugins/shrikant-hindi-paste-converter/)
[![Requires PHP](https://img.shields.io/wordpress/plugin/required-php/shrikant-hindi-paste-converter)](https://wordpress.org/plugins/shrikant-hindi-paste-converter/)
[![License: GPL v2 or later](https://img.shields.io/badge/license-GPLv2%2B-blue)](https://www.gnu.org/licenses/gpl-2.0.html)

Paste Kruti Dev text from Word into WordPress and it becomes Unicode Hindi. It also converts back to Kruti Dev for the print desk. Everything runs in your browser.

**[Install from WordPress.org](https://wordpress.org/plugins/shrikant-hindi-paste-converter/)** · **[Try the live demo](https://playground.wordpress.net/?mode=seamless&blueprint-url=https://wordpress.org/plugins/wp-json/plugins/v1/plugin/shrikant-hindi-paste-converter/blueprint.json)** · **[Watch the video (3 min, Hindi)](https://youtu.be/Vr0L6861gLs)** · **[Get support](https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/)**

## Why

Many Hindi newspapers still type their news in Kruti Dev 010 or DevLys 010, old fonts that draw Hindi letters on English keys. Pasted into WordPress, such a story is unreadable, for people and for Google:

| Kruti Dev text in WordPress | With this plugin |
|---|---|
| `fnYyh esa ckfj'k` | दिल्ली में बारिश |
| `eq[;ea=h us BJP dk;ZØe esa dgk` | मुख्यमंत्री ने BJP कार्यक्रम में कहा |
| `i{k@fooj.k` | पक्ष/विवरण |

![A Kruti Dev story pasted from Word, converted to Unicode Hindi in the block editor, with an Undo button](wporg-assets/screenshot-1.png)

## Features

- **Paste from Word, Google Docs, WPS Office or LibreOffice:** only the parts set in Kruti Dev or DevLys are converted. Headings, bold, lists and links are kept.
- **Paste from WhatsApp, Notepad or a PDF:** there is no font name, so the plugin recognises Kruti Dev by its letter patterns and asks first.
- **Undo** for every automatic conversion.
- **Title, URL and other fields:** excerpt, tags, image captions, Yoast SEO and Rank Math. The URL of a published post is never changed.
- **Text already in a post:** convert a selection or a whole block, in both directions.
- **Tools → Hindi Converter:** a page for any text, which lists the characters Kruti Dev does not have.
- **Block editor and Classic Editor.**
- **Private:** your text is never sent to a server.

Chanakya, Shusha, Walkman-Chanakya and some other old Hindi fonts are recognised but not converted yet. The plugin leaves that text as it is and tells you.

<details>
<summary><strong>More screenshots</strong></summary>

**Text from WhatsApp: the plugin asks first**
![The Convert question for text without a font name](wporg-assets/screenshot-2.png)

**The Hindi Converter popup in the editor**
![The converter popup, with both directions](wporg-assets/screenshot-4.png)

**Classic Editor**
![Converted text in the Classic Editor](wporg-assets/screenshot-5.png)

**Tools → Hindi Converter: Unicode to Kruti Dev**
![The Tools page, with the characters Kruti Dev cannot show](wporg-assets/screenshot-6.png)

**Settings → Writing**
![The paste settings](wporg-assets/screenshot-7.png)

</details>

## Install

In your WordPress admin, go to **Plugins → Add New**, search for "Shrikant Hindi Paste Converter", then install and activate it. Open a post and paste. You need WordPress 6.3 and PHP 7.4 or newer.

## A word came out wrong?

Open **Tools → Hindi Converter**, paste the original Kruti Dev text and click **Report a wrong conversion**. It copies the text, the result and the plugin version. Paste that into the [support forum](https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/) or a [GitHub issue](https://github.com/shrikantgaur/shrikant-hindi-paste-converter/issues), with the right word.

Both are public, so please leave out private or unpublished text.

## Development

The plugin is plain PHP and JavaScript, with no build step for the scripts. To work on it, clone this repository into `wp-content/plugins/`.

| Path | What it is |
|---|---|
| `assets/js/converter.js` | The converter: key table, rules, detection, font names |
| `assets/js/paste-html.js` | Finds the Kruti Dev parts of pasted HTML |
| `assets/js/editor.js`, `classic.js`, `tools.js` | Block editor, Classic Editor and Tools page |
| `tests/` | Conversion tests, and browser tests in `tests/paste/` |
| `readme.txt` | The WordPress.org page and the full changelog |

```sh
node tests/run.js        # conversion tests, needs only Node.js
sh bin/build-zip.sh      # release zip in dist/, needs Python 3 and gettext
```

The converter also works on its own in Node.js:

```js
const { krutiToUnicode, unicodeToKruti } = require( './assets/js/converter.js' );

krutiToUnicode( "fnYyh esa ckfj'k" ); // दिल्ली में बारिश
unicodeToKruti( 'दिल्ली में बारिश' ); // fnYyh esa ckfj'k
```

If you fix a word, add it to `tests/rules.js` so that it stays fixed.

## License

[GPLv2 or later](https://www.gnu.org/licenses/gpl-2.0.html). Made by [Shri Kant Gaur](https://profiles.wordpress.org/shrikantgaur/).
