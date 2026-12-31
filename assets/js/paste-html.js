/**
 * Kruti Dev text inside pasted HTML, for both editors.
 *
 * Finds the text set in a Kruti Dev font (inline styles, <font face>, Word's
 * <style> rules), joins runs that Word split inside a word, and converts
 * only that text. No WordPress code here: used by the block editor
 * (editor.js) and the Classic Editor (classic.js).
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( converter ) {
	'use strict';

	if ( ! converter ) {
		return;
	}

	const SKIP_TAGS = { CODE: 1, PRE: 1, KBD: 1, SAMP: 1, SCRIPT: 1, STYLE: 1 };
	const BLOCK_TAGS = /^(P|DIV|LI|H[1-6]|TD|TH|TR|BLOCKQUOTE|TABLE|UL|OL)$/;
	// looksLikeKruti() score from which a paste without a font name is asked about.
	const ASK_AT = 0.5;

	/**
	 * Font rules from <style> in Word's HTML: selector → font-family.
	 *
	 * @param {Document} doc Parsed clipboard HTML.
	 * @return {Array<{tag: string, cls: string, family: string}>} Rules.
	 */
	function styleRules( doc ) {
		const rules = [];
		doc.querySelectorAll( 'style' ).forEach( function ( style ) {
			const css = style.textContent
				.replace( /<!--|-->/g, '' )
				.replace( /\/\*[\s\S]*?\*\//g, '' )
				.replace( /@(font-face|page|list)[^{]*\{[^}]*\}/gi, '' );
			const re = /([^{}]+)\{([^}]*)\}/g;
			let m;
			while ( ( m = re.exec( css ) ) ) {
				const family = fontFromDeclarations( m[ 2 ] );
				if ( ! family ) {
					continue;
				}
				m[ 1 ].split( ',' ).forEach( function ( sel ) {
					const s = sel.trim().match( /^([a-z0-9]*)(?:\.([\w-]+))?$/i );
					if ( s && ( s[ 1 ] || s[ 2 ] ) ) {
						rules.push( { tag: ( s[ 1 ] || '' ).toUpperCase(), cls: s[ 2 ] || '', family } );
					}
				} );
			}
		} );
		return rules;
	}

	/**
	 * The font used for Latin keys in a CSS declaration list.
	 * Word writes mso-ascii-font-family when it differs from font-family.
	 *
	 * @param {string} css Declarations, e.g. `font-family:"Kruti Dev 010";mso-...`.
	 * @return {string} Font family, or ''.
	 */
	function fontFromDeclarations( css ) {
		const ascii = css.match( /(?:^|;)\s*mso-ascii-font-family\s*:\s*([^;]+)/i );
		if ( ascii ) {
			return ascii[ 1 ].trim();
		}
		const family = css.match( /(?:^|;)\s*font-family\s*:\s*([^;]+)/i );
		if ( family ) {
			return family[ 1 ].trim();
		}
		const font = css.match( /(?:^|;)\s*font\s*:[^;]*?(["'][^"']+["']|[\w -]+)\s*$/i );
		return font ? font[ 1 ].trim() : '';
	}

	/**
	 * The font an element's text is shown in, as far as the HTML says.
	 *
	 * @param {Element} el    Element.
	 * @param {Array}   rules From styleRules().
	 * @return {Object|null} converter.fontKind() result for the first font found.
	 */
	function fontOf( el, rules ) {
		for ( let node = el; node && node.nodeType === 1; node = node.parentNode ) {
			const inline = node.getAttribute( 'style' );
			let family = inline ? fontFromDeclarations( inline ) : '';
			if ( ! family && node.tagName === 'FONT' && node.getAttribute( 'face' ) ) {
				family = node.getAttribute( 'face' );
			}
			if ( ! family && rules.length ) {
				const tag = node.tagName;
				const classes = ( node.getAttribute( 'class' ) || '' ).split( /\s+/ ).filter( Boolean );
				for ( let i = rules.length - 1; i >= 0; i-- ) {
					const r = rules[ i ];
					if ( ( ! r.tag || r.tag === tag ) && ( ! r.cls || classes.indexOf( r.cls ) !== -1 ) ) {
						family = r.family;
						break;
					}
				}
			}
			if ( family ) {
				return converter.fontKind( family ) || { kind: 'other', name: family };
			}
		}
		return null;
	}

	/**
	 * Is the node inside code, or another element whose text must stay as it is?
	 *
	 * @param {Node} node Text node.
	 * @return {boolean} True to skip it.
	 */
	function insideCode( node ) {
		for ( let el = node.parentNode; el && el.nodeType === 1; el = el.parentNode ) {
			if ( SKIP_TAGS[ el.tagName ] ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * The nearest block element (p, li, h1…) around a node.
	 *
	 * @param {Node} node Node.
	 * @return {Node} Block element, or the body.
	 */
	function blockOf( node ) {
		let el = node.parentNode;
		while ( el && el.nodeType === 1 && ! BLOCK_TAGS.test( el.tagName ) && el.tagName !== 'BODY' ) {
			el = el.parentNode;
		}
		return el;
	}

	/**
	 * Convert the Kruti Dev text in pasted HTML.
	 *
	 * @param {string} html Clipboard HTML.
	 * @param {Object} opts Options for krutiToUnicode(), e.g. { digits }.
	 * @return {{html: string, plain: string, converted: number, blocks: number, unsupported: string[]}} Result.
	 */
	function convertHtml( html, opts ) {
		const doc = new window.DOMParser().parseFromString( html, 'text/html' );
		const rules = styleRules( doc );
		// The font says what is Kruti Dev here, so nothing in it is taken for English.
		const fontOpts = Object.assign( {}, opts, { keepEnglish: false } );
		const walker = doc.createTreeWalker( doc.body, 4 /* NodeFilter.SHOW_TEXT */ );
		const kruti = [];
		const unsupported = new Set();
		for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
			if ( ! node.nodeValue.trim() && ! kruti.length ) {
				continue;
			}
			if ( insideCode( node ) ) {
				continue;
			}
			const font = fontOf( node.parentNode, rules );
			if ( font && font.kind === 'kruti' ) {
				kruti.push( node );
			} else if ( font && font.kind === 'unsupported' && node.nodeValue.trim() ) {
				unsupported.add( font.name );
			}
		}

		// Word splits runs in the middle of words (spell-check marks, edits).
		// ि and the reph move across letters, so a word must be converted whole:
		// join a run into the one before it when the split falls inside a word.
		for ( let i = kruti.length - 1; i > 0; i-- ) {
			const a = kruti[ i - 1 ];
			const b = kruti[ i ];
			if ( blockOf( a ) === blockOf( b ) && /\S$/.test( a.nodeValue ) && /^\S/.test( b.nodeValue ) && follows( a, b ) ) {
				a.nodeValue += b.nodeValue;
				b.nodeValue = '';
			}
		}
		kruti.forEach( function ( node ) {
			if ( node.nodeValue ) {
				node.nodeValue = converter.krutiToUnicode( node.nodeValue, fontOpts );
			}
		} );

		const blocks = new Set();
		kruti.forEach( function ( node ) {
			if ( node.nodeValue.trim() ) {
				blocks.add( blockOf( node ) );
			}
		} );
		return {
			html: kruti.length ? doc.documentElement.outerHTML : html,
			body: doc.body.innerHTML,
			blocks: blocks.size,
			plain: textOf( doc.body ).replace( /\n{3,}/g, '\n\n' ).trim(),
			converted: kruti.filter( ( n ) => n.nodeValue.trim() ).length,
			unsupported: Array.from( unsupported ),
		};
	}

	/**
	 * Run fn on every text node of an HTML fragment, except inside code.
	 * Used by the toolbar items and when converting blocks after a title paste.
	 *
	 * @param {string}   html HTML fragment.
	 * @param {Function} fn   Text → text.
	 * @return {string} HTML.
	 */
	function convertTextNodes( html, fn ) {
		const doc = new window.DOMParser().parseFromString( '<body>' + html + '</body>', 'text/html' );
		const walker = doc.createTreeWalker( doc.body, 4 );
		const nodes = [];
		for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
			if ( node.nodeValue.trim() && ! insideCode( node ) ) {
				nodes.push( node );
			}
		}
		nodes.forEach( function ( node ) {
			node.nodeValue = fn( node.nodeValue );
		} );
		return doc.body.innerHTML;
	}

	/**
	 * True if no other text and no line break lies between text nodes a and b.
	 *
	 * @param {Node} a Earlier text node.
	 * @param {Node} b Later text node.
	 * @return {boolean} Whether b directly follows a.
	 */
	function follows( a, b ) {
		const walker = a.ownerDocument.createTreeWalker( a.ownerDocument.body, 5 /* elements and text */ );
		walker.currentNode = a;
		for ( let n = walker.nextNode(); n; n = walker.nextNode() ) {
			if ( n === b ) {
				return true;
			}
			if ( n.nodeValue || n.nodeName === 'BR' ) {
				return false;
			}
		}
		return false;
	}

	/**
	 * Plain text of converted HTML, one line per block.
	 *
	 * @param {Node} root Body.
	 * @return {string} Text.
	 */
	function textOf( root ) {
		let out = '';
		root.childNodes.forEach( function ( n ) {
			if ( n.nodeType === 3 ) {
				// The source line break Word writes after <br> is not a second one.
				const afterBr = n.previousSibling && n.previousSibling.nodeName === 'BR';
				out += afterBr ? n.nodeValue.replace( /^[ \t]*\r?\n[ \t]*/, '' ) : n.nodeValue;
			} else if ( n.nodeName === 'BR' ) {
				out += '\n';
			} else if ( n.nodeType === 1 && n.tagName !== 'STYLE' && n.tagName !== 'SCRIPT' ) {
				const inner = textOf( n );
				out += BLOCK_TAGS.test( n.tagName ) ? '\n' + inner + '\n' : inner;
			}
		} );
		return out.replace( /\u00A0/g, ' ' );
	}

	/**
	 * What a paste holds, for this plugin.
	 *
	 * - font: HTML with text in a Kruti Dev font (converted html + plain).
	 * - unsupported: text in a legacy font we don't convert (Chanakya…).
	 * - looks: no font name, but the plain text looks like Kruti Dev.
	 *
	 * @param {DataTransfer} data Clipboard data.
	 * @param {Object}       opts Options for krutiToUnicode(), e.g. { digits }.
	 * @return {Object|null} { kind, html, body, plain, kruti, blocks, fonts } or null.
	 */
	function inspect( data, opts ) {
		const html = data.getData( 'text/html' );
		const plain = data.getData( 'text/plain' );
		const result = html ? convertHtml( html, opts ) : null;
		if ( result && result.converted ) {
			return { kind: 'font', html: result.html, body: result.body, plain: result.plain, kruti: plain, blocks: result.blocks };
		}
		if ( result && result.unsupported.length ) {
			return { kind: 'unsupported', fonts: result.unsupported };
		}
		if ( plain && plain.trim() && converter.looksLikeKruti( plain ) >= ASK_AT ) {
			const uni = converter.krutiToUnicode( plain, opts );
			return { kind: 'looks', html: '', body: '', plain: uni, kruti: plain, blocks: uni.split( /\n\s*\n/ ).filter( ( t ) => t.trim() ).length };
		}
		return null;
	}

	window.shpcPasteHtml = { convertHtml, convertTextNodes, inspect, fontOf, styleRules, ASK_AT };
}( window.shpcConverter ) );
