/**
 * Block editor: Kruti Dev text pasted from Word or Google Docs becomes Unicode Hindi.
 *
 * The paste is caught before the editor sees it. If the copied HTML has text
 * in a Kruti Dev font, only that text is converted, and the same paste is
 * handed back to the editor with the converted HTML. The editor then does
 * what it always does (headings, lists, bold, the title field), so nothing
 * about pasting changes except the Hindi.
 *
 * Text without a font name (WhatsApp, Notepad) is left to Day 4's "ask first".
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, settings ) {
	'use strict';

	if ( ! wp || ! converter ) {
		return;
	}

	const { __, sprintf } = wp.i18n;
	const { select, dispatch } = wp.data;
	const opts = settings || {};
	const DIGITS = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep' };

	// Paste events this script made itself, so it doesn't catch them again.
	const ours = new WeakSet();
	const SKIP_TAGS = { CODE: 1, PRE: 1, KBD: 1, SAMP: 1, SCRIPT: 1, STYLE: 1 };
	const BLOCK_TAGS = /^(P|DIV|LI|H[1-6]|TD|TH|TR|BLOCKQUOTE|TABLE|UL|OL)$/;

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
	 * @return {{html: string, plain: string, converted: number, unsupported: string[]}} Result.
	 */
	function convertHtml( html ) {
		const doc = new window.DOMParser().parseFromString( html, 'text/html' );
		const rules = styleRules( doc );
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
				node.nodeValue = converter.krutiToUnicode( node.nodeValue, DIGITS );
			}
		} );

		return {
			html: kruti.length ? doc.documentElement.outerHTML : html,
			plain: textOf( doc.body ).replace( /\n{3,}/g, '\n\n' ).trim(),
			converted: kruti.filter( ( n ) => n.nodeValue.trim() ).length,
			unsupported: Array.from( unsupported ),
		};
	}

	/**
	 * True if no other text lies between text nodes a and b.
	 *
	 * @param {Node} a Earlier text node.
	 * @param {Node} b Later text node.
	 * @return {boolean} Whether b directly follows a.
	 */
	function follows( a, b ) {
		const walker = a.ownerDocument.createTreeWalker( a.ownerDocument.body, 4 );
		walker.currentNode = a;
		for ( let n = walker.nextNode(); n; n = walker.nextNode() ) {
			if ( n === b ) {
				return true;
			}
			if ( n.nodeValue ) {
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
				out += n.nodeValue;
			} else if ( n.nodeType === 1 && n.tagName !== 'STYLE' && n.tagName !== 'SCRIPT' ) {
				const inner = textOf( n );
				out += BLOCK_TAGS.test( n.tagName ) ? '\n' + inner + '\n' : inner;
			}
		} );
		return out.replace( /\u00A0/g, ' ' );
	}

	/*
	 * Title and slug.
	 */

	/**
	 * After the title changed from Kruti Dev text, make sure the URL follows.
	 * Drafts: a slug made from the old title is cleared, so WordPress makes a
	 * new one from the Unicode title. Published posts: the URL never changes;
	 * the person is told instead.
	 *
	 * @param {string[]} oldTexts Kruti Dev texts the slug may have been made from.
	 * @return {void}
	 */
	function fixSlug( oldTexts ) {
		const editor = select( 'core/editor' );
		const slug = editor.getEditedPostAttribute( 'slug' );
		if ( ! slug ) {
			return;
		}
		const clean = wp.url.cleanForSlug;
		const fromOld = oldTexts.some( function ( t ) {
			return t && clean( t ) && decodeURIComponent( slug ) === clean( t );
		} );
		if ( ! fromOld ) {
			return;
		}
		const status = editor.getEditedPostAttribute( 'status' );
		if ( [ 'draft', 'auto-draft', 'pending' ].indexOf( status ) !== -1 ) {
			dispatch( 'core/editor' ).editPost( { slug: '' } );
			return;
		}
		dispatch( 'core/notices' ).createNotice(
			'warning',
			__( 'This post’s URL was made from the Kruti Dev title. It was not changed, so old links keep working. You can edit it under URL in the post settings.', 'shrikant-hindi-paste-converter' ),
			{ id: 'shpc-slug', isDismissible: true }
		);
	}

	/*
	 * Paste.
	 */

	/**
	 * Hand a paste back to the editor with different clipboard data.
	 *
	 * @param {Event}  original The paste event that was stopped.
	 * @param {string} html     HTML to paste.
	 * @param {string} plain    Plain text to paste.
	 * @return {void}
	 */
	function repaste( original, html, plain ) {
		const view = original.target.ownerDocument.defaultView;
		const data = new view.DataTransfer();
		data.setData( 'text/html', html );
		data.setData( 'text/plain', plain );
		Array.from( original.clipboardData.files || [] ).forEach( function ( file ) {
			data.items.add( file );
		} );
		const event = new view.ClipboardEvent( 'paste', { clipboardData: data, bubbles: true, cancelable: true } );
		ours.add( event );
		original.target.dispatchEvent( event );
	}

	/**
	 * Catch a paste in the editor.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @return {void}
	 */
	function onPaste( event ) {
		if ( ours.has( event ) || ! event.clipboardData || opts.paste === 'off' ) {
			return;
		}
		const target = event.target && event.target.nodeType === 1 ? event.target : event.target && event.target.parentElement;
		if ( ! target || target.closest( 'pre, code, .wp-block-code, .wp-block-preformatted, textarea, input' ) ) {
			return;
		}
		const html = event.clipboardData.getData( 'text/html' );
		if ( ! html ) {
			return;
		}
		const result = convertHtml( html );
		if ( ! result.converted ) {
			if ( result.unsupported.length ) {
				dispatch( 'core/notices' ).createNotice(
					'warning',
					sprintf(
						/* translators: %s: font name, e.g. Chanakya. */
						__( 'Text in the %s font was pasted as it is. This font is not supported yet.', 'shrikant-hindi-paste-converter' ),
						result.unsupported.join( ', ' )
					),
					{ type: 'snackbar', id: 'shpc-unsupported' }
				);
			}
			return;
		}

		event.preventDefault();
		event.stopImmediatePropagation();

		const blockEditor = select( 'core/block-editor' );
		const editor = select( 'core/editor' );
		const before = { blocks: blockEditor.getBlocks(), title: editor.getEditedPostAttribute( 'title' ) };
		const krutiText = event.clipboardData.getData( 'text/plain' );

		repaste( event, result.html, result.plain );

		// Let the editor finish the paste, then offer Undo and check the URL.
		window.setTimeout( function () {
			const after = blockEditor.getBlocks();
			const titleNow = editor.getEditedPostAttribute( 'title' );
			if ( titleNow !== before.title ) {
				fixSlug( [
					before.title,
					editor.getCurrentPostAttribute( 'title' ),
					krutiText.split( '\n' )[ 0 ],
				] );
			}
			dispatch( 'core/notices' ).createNotice(
				'success',
				__( 'Kruti Dev text converted to Unicode Hindi.', 'shrikant-hindi-paste-converter' ),
				{
					type: 'snackbar',
					id: 'shpc-converted',
					actions: [
						{
							label: __( 'Undo', 'shrikant-hindi-paste-converter' ),
							onClick() {
								if ( blockEditor.getBlocks() === after ) {
									dispatch( 'core/editor' ).resetEditorBlocks( before.blocks );
									dispatch( 'core/editor' ).editPost( { title: before.title } );
								} else {
									// Something was typed since: step back the normal way.
									dispatch( 'core/editor' ).undo();
								}
							},
						},
					],
				}
			);
		}, 0 );
	}

	/**
	 * Listen in a document (the editor page, or the editor canvas iframe).
	 *
	 * @param {Document} doc Document.
	 * @return {void}
	 */
	function listen( doc ) {
		if ( doc && ! doc.shpcListening ) {
			doc.shpcListening = true;
			doc.addEventListener( 'paste', onPaste, true );
		}
	}

	/**
	 * The block editor's canvas may be an iframe, which can be created later.
	 *
	 * @return {void}
	 */
	function watchCanvas() {
		const attach = function () {
			document.querySelectorAll( 'iframe[name="editor-canvas"]' ).forEach( function ( frame ) {
				const hook = function () {
					listen( frame.contentDocument );
				};
				hook();
				if ( ! frame.shpcLoadHook ) {
					frame.shpcLoadHook = true;
					frame.addEventListener( 'load', hook );
				}
			} );
		};
		attach();
		new window.MutationObserver( attach ).observe( document.body, { childList: true, subtree: true } );
	}

	wp.domReady( function () {
		listen( document );
		watchCanvas();
	} );

	// For tests and other scripts.
	window.shpcEditor = { convertHtml };
}( window.wp, window.shpcConverter, window.shpcSettings ) );
