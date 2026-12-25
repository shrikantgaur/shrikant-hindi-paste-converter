/**
 * Block editor: Kruti Dev text pasted from Word or Google Docs becomes Unicode Hindi.
 *
 * The paste is caught before the editor sees it. If the copied HTML has text
 * in a Kruti Dev font, only that text is converted, and the same paste is
 * handed back to the editor with the converted HTML. The editor then does
 * what it always does (headings, lists, bold, the title field), so nothing
 * about pasting changes except the Hindi.
 *
 * Text without a font name (WhatsApp, Notepad) is pasted as it is; if it
 * looks like Kruti Dev, a card under the block asks before converting it.
 * Other fields on the post screen (excerpt, tags, media caption and alt text,
 * SEO plugins' fields) are never changed silently: a small "Convert" button
 * appears next to the field instead.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, settings ) {
	'use strict';

	if ( ! wp || ! converter ) {
		return;
	}

	const { __, sprintf } = wp.i18n;
	const { select, dispatch, subscribe } = wp.data;
	const { createElement: el, useState } = wp.element;
	const { Popover, Button, CheckboxControl } = wp.components;
	const opts = settings || {};
	const DIGITS = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep' };
	const DOMAIN = 'shrikant-hindi-paste-converter';
	const ASK_AT = 0.5;
	const CODE_SEL = 'pre, code, .wp-block-code, .wp-block-preformatted, .editor-post-text-editor';
	const CANVAS_SEL = '.editor-styles-wrapper, .block-editor-block-list__layout, .editor-post-title, .editor-post-title__input, .wp-block-post-title';
	const TITLE_SEL = '.editor-post-title, .editor-post-title__input, .wp-block-post-title';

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

	/**
	 * Hand a paste back to the editor with different clipboard data.
	 *
	 * @param {Element} target Element to paste into.
	 * @param {string}  html   HTML to paste ('' for plain text only).
	 * @param {string}  plain  Plain text to paste.
	 * @param {Array}   files  Files from the original paste.
	 * @return {void}
	 */
	function repaste( target, html, plain, files ) {
		const view = target.ownerDocument.defaultView;
		const data = new view.DataTransfer();
		if ( html ) {
			data.setData( 'text/html', html );
		}
		data.setData( 'text/plain', plain );
		( files || [] ).forEach( function ( file ) {
			data.items.add( file );
		} );
		const event = new view.ClipboardEvent( 'paste', { clipboardData: data, bubbles: true, cancelable: true } );
		ours.add( event );
		target.dispatchEvent( event );
	}

	/**
	 * What a paste holds, for this plugin.
	 *
	 * @param {DataTransfer} data Clipboard data.
	 * @return {Object|null} { kind: 'font'|'unsupported'|'looks', ... } or null.
	 */
	function inspect( data ) {
		const html = data.getData( 'text/html' );
		const plain = data.getData( 'text/plain' );
		const result = html ? convertHtml( html ) : null;
		if ( result && result.converted ) {
			return { kind: 'font', html: result.html, plain: result.plain, kruti: plain };
		}
		if ( result && result.unsupported.length ) {
			return { kind: 'unsupported', fonts: result.unsupported };
		}
		if ( plain && plain.trim() && converter.looksLikeKruti( plain ) >= ASK_AT ) {
			return { kind: 'looks', html: '', plain: converter.krutiToUnicode( plain, DIGITS ), kruti: plain };
		}
		return null;
	}

	/**
	 * The person ticked "Always convert text that looks like Kruti Dev".
	 * Kept per user in the editor preferences.
	 *
	 * @return {boolean} Whether to convert without asking.
	 */
	function alwaysConvert() {
		const prefs = select( 'core/preferences' );
		return !! ( prefs && prefs.get( DOMAIN, 'alwaysConvert' ) );
	}

	/**
	 * State of the post that a conversion can go back to.
	 *
	 * @return {{blocks: Array, title: string}} Snapshot.
	 */
	function snapshot() {
		return {
			blocks: select( 'core/block-editor' ).getBlocks(),
			title: select( 'core/editor' ).getEditedPostAttribute( 'title' ),
		};
	}

	/**
	 * True if blocks and title are still as in the snapshot.
	 *
	 * @param {Object} snap From snapshot().
	 * @return {boolean} Unchanged.
	 */
	function unchanged( snap ) {
		const now = snapshot();
		return now.blocks === snap.blocks && now.title === snap.title;
	}

	/**
	 * After a conversion: fix the URL if the title changed, and offer Undo.
	 *
	 * @param {Object} undoTo Snapshot from before the conversion.
	 * @param {string} kruti  The Kruti Dev text that was pasted.
	 * @return {void}
	 */
	function converted( undoTo, kruti ) {
		const after = snapshot();
		if ( after.title !== undoTo.title ) {
			fixSlug( [
				undoTo.title,
				select( 'core/editor' ).getCurrentPostAttribute( 'title' ),
				kruti.split( '\n' )[ 0 ],
			] );
		}
		dispatch( 'core/notices' ).createNotice(
			'success',
			__( 'Kruti Dev text converted to Unicode Hindi.', DOMAIN ),
			{
				type: 'snackbar',
				id: 'shpc-converted',
				actions: [
					{
						label: __( 'Undo', DOMAIN ),
						onClick() {
							if ( unchanged( after ) ) {
								dispatch( 'core/editor' ).resetEditorBlocks( undoTo.blocks );
								dispatch( 'core/editor' ).editPost( { title: undoTo.title } );
							} else {
								// Something was typed since: step back the normal way.
								dispatch( 'core/editor' ).undo();
							}
						},
					},
				],
			}
		);
	}

	/**
	 * Convert while pasting: the editor only ever sees the Unicode text.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @param {Object}         found From inspect().
	 * @return {void}
	 */
	function convertNow( event, found ) {
		event.preventDefault();
		event.stopImmediatePropagation();
		const before = snapshot();
		repaste( event.target.nodeType === 1 ? event.target : event.target.parentElement, found.html, found.plain, Array.from( event.clipboardData.files || [] ) );
		// Let the editor finish the paste first.
		window.setTimeout( function () {
			converted( before, found.kruti );
		}, 0 );
	}

	/*
	 * The "ask first" card.
	 */

	let host = null;
	let root = null;
	let stopWatching = null;

	/**
	 * Show (or, with null, remove) the one card this script can show.
	 *
	 * @param {Object|null} node Element to render.
	 * @return {void}
	 */
	function mount( node ) {
		if ( stopWatching ) {
			stopWatching();
			stopWatching = null;
		}
		if ( ! host ) {
			if ( ! node ) {
				return;
			}
			host = document.createElement( 'div' );
			host.className = 'shpc-host';
			document.body.appendChild( host );
			root = wp.element.createRoot ? wp.element.createRoot( host ) : null;
		}
		if ( root ) {
			root.render( node );
		} else {
			wp.element.render( node, host );
		}
	}

	/**
	 * Card under the pasted block: "This looks like Kruti Dev. Convert it?"
	 *
	 * @param {Object} props Props.
	 * @return {Object} Element.
	 */
	function AskCard( props ) {
		const [ always, setAlways ] = useState( false );
		return el(
			Popover,
			{
				anchor: props.anchor,
				placement: 'bottom-start',
				offset: 12,
				focusOnMount: false,
				className: 'shpc-ask',
				onClose: props.onKeep,
			},
			el(
				'div',
				{ className: 'shpc-ask__body', role: 'dialog', 'aria-label': props.question },
				el( 'p', { className: 'shpc-ask__question' }, props.question ),
				el(
					'div',
					{ className: 'shpc-ask__preview' },
					el( 'div', { className: 'shpc-ask__label' }, __( 'Preview', DOMAIN ) ),
					el( 'div', { className: 'shpc-ask__text', lang: 'hi' }, props.preview )
				),
				el(
					'div',
					{ className: 'shpc-ask__actions' },
					el( Button, { variant: 'primary', onClick: () => props.onConvert( always ) }, __( 'Convert', DOMAIN ) ),
					el( Button, { variant: 'secondary', onClick: props.onKeep }, __( 'Keep as is', DOMAIN ) ),
					props.showAlways &&
						el( CheckboxControl, {
							label: __( 'Always convert text that looks like Kruti Dev', DOMAIN ),
							checked: always,
							onChange: setAlways,
							__nextHasNoMarginBottom: true,
						} )
				)
			)
		);
	}

	/**
	 * Show the card. It goes away when the post changes in any other way.
	 *
	 * @param {Object} args { anchor, question, preview, showAlways, onConvert, watch }.
	 * @return {void}
	 */
	function showAsk( args ) {
		const close = function () {
			mount( null );
		};
		const preview = args.preview.length > 300 ? args.preview.slice( 0, 300 ) + '…' : args.preview;
		mount(
			el( AskCard, {
				anchor: args.anchor,
				question: args.question,
				preview,
				showAlways: args.showAlways,
				onKeep: close,
				onConvert( always ) {
					close();
					if ( always ) {
						dispatch( 'core/preferences' ).set( DOMAIN, 'alwaysConvert', true );
					}
					args.onConvert();
				},
			} )
		);
		if ( wp.a11y ) {
			wp.a11y.speak( args.question );
		}
		if ( args.watch ) {
			stopWatching = subscribe( function () {
				if ( ! args.watch() ) {
					close();
				}
			} );
		}
	}

	/**
	 * Paste as it is, then ask whether to convert.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @param {Element}        target Element pasted into.
	 * @param {Object}         found  From inspect().
	 * @return {void}
	 */
	function askAfterPaste( event, target, found ) {
		const blockEditor = select( 'core/block-editor' );
		const before = snapshot();
		const selStart = blockEditor.getSelectionStart();
		const selEnd = blockEditor.getSelectionEnd();
		const titleEl = target.closest( TITLE_SEL );
		const files = Array.from( event.clipboardData.files || [] );
		if ( ! titleEl && ( ! selStart.clientId || selStart.clientId !== selEnd.clientId ) ) {
			return; // Pasting over several blocks: leave it.
		}
		const doc = target.ownerDocument;

		window.setTimeout( function () {
			const after = snapshot();
			if ( unchanged( before ) ) {
				return;
			}
			let anchor = titleEl;
			if ( ! titleEl ) {
				const end = blockEditor.getSelectionEnd().clientId;
				anchor = doc.querySelector( '[data-block="' + ( end || selStart.clientId ) + '"]' );
			}
			if ( ! anchor || ! anchor.isConnected ) {
				return;
			}
			showAsk( {
				anchor,
				question:
					found.kind === 'font'
						? __( 'The text you pasted is in Kruti Dev. Convert it to Unicode Hindi?', DOMAIN )
						: __( 'The text you pasted looks like Kruti Dev. Convert it to Unicode Hindi?', DOMAIN ),
				preview: found.plain,
				showAlways: found.kind === 'looks',
				watch: () => unchanged( after ),
				onConvert() {
					const done = function () {
						converted( after, found.kruti );
					};
					if ( titleEl ) {
						convertTitlePaste( before, after );
						window.setTimeout( done, 0 );
					} else {
						redoPaste( before, selStart, selEnd, doc, found, files, done );
					}
				},
			} );
		}, 0 );
	}

	/**
	 * Go back to before the paste and paste the Unicode text in the same place.
	 *
	 * @param {Object}   before   Snapshot from before the paste.
	 * @param {Object}   selStart Selection start before the paste.
	 * @param {Object}   selEnd   Selection end before the paste.
	 * @param {Document} doc      Document of the editor canvas.
	 * @param {Object}   found    From inspect().
	 * @param {Array}    files    Pasted files.
	 * @param {Function} done     Called after the new paste.
	 * @return {void}
	 */
	function redoPaste( before, selStart, selEnd, doc, found, files, done ) {
		dispatch( 'core/editor' ).resetEditorBlocks( before.blocks );
		dispatch( 'core/block-editor' ).selectionChange( selStart.clientId, selStart.attributeKey, selStart.offset, selEnd.offset );
		// Let the editor draw the old content again before pasting into it.
		window.setTimeout( function () {
			pasteAt( selStart, doc, found, files );
			window.setTimeout( done, 0 );
		}, 50 );
	}

	/**
	 * Paste into the rich-text field the selection is in.
	 *
	 * @param {Object}   selStart Selection start.
	 * @param {Document} doc      Document of the editor canvas.
	 * @param {Object}   found    From inspect().
	 * @param {Array}    files    Pasted files.
	 * @return {void}
	 */
	function pasteAt( selStart, doc, found, files ) {
		const block = doc.querySelector( '[data-block="' + selStart.clientId + '"]' );
		let field = block;
		if ( block && ! block.isContentEditable ) {
			field =
				( selStart.attributeKey && block.querySelector( '[data-wp-block-attribute-key="' + selStart.attributeKey + '"]' ) ) ||
				block.querySelector( '[contenteditable="true"]' ) ||
				block;
		}
		if ( field ) {
			field.focus();
			repaste( field, found.html, found.plain, files );
		}
	}

	/**
	 * Convert the part of the title that was pasted, and any blocks the
	 * paste added after the title (a title paste with several lines).
	 *
	 * @param {Object} before Snapshot from before the paste.
	 * @param {Object} after  Snapshot right after it.
	 * @return {void}
	 */
	function convertTitlePaste( before, after ) {
		const a = before.title;
		const b = after.title;
		let p = 0;
		while ( p < a.length && p < b.length && a[ p ] === b[ p ] ) {
			p++;
		}
		let s = 0;
		while ( s < a.length - p && s < b.length - p && a[ a.length - 1 - s ] === b[ b.length - 1 - s ] ) {
			s++;
		}
		const middle = b.slice( p, b.length - s );
		dispatch( 'core/editor' ).editPost( { title: b.slice( 0, p ) + converter.krutiToUnicode( middle, DIGITS ) + b.slice( b.length - s ) } );

		const old = {};
		( function mark( blocks ) {
			blocks.forEach( function ( blk ) {
				old[ blk.clientId ] = true;
				mark( blk.innerBlocks );
			} );
		}( before.blocks ) );
		( function walk( blocks ) {
			blocks.forEach( function ( blk ) {
				if ( ! old[ blk.clientId ] ) {
					convertBlockText( blk );
				}
				walk( blk.innerBlocks );
			} );
		}( after.blocks ) );
	}

	/**
	 * Convert the rich-text attributes of one block.
	 *
	 * @param {Object} blk Block.
	 * @return {void}
	 */
	function convertBlockText( blk ) {
		const type = wp.blocks.getBlockType( blk.name );
		if ( ! type || /code|preformatted|html/.test( blk.name ) ) {
			return;
		}
		const changes = {};
		Object.keys( type.attributes || {} ).forEach( function ( key ) {
			const def = type.attributes[ key ];
			const value = blk.attributes[ key ];
			if ( value && ( def.source === 'html' || def.source === 'rich-text' || def.type === 'rich-text' ) ) {
				changes[ key ] = convertTextNodes( String( value ), ( t ) => converter.krutiToUnicode( t, DIGITS ) );
			}
		} );
		if ( Object.keys( changes ).length ) {
			dispatch( 'core/block-editor' ).updateBlockAttributes( blk.clientId, changes );
		}
	}

	/*
	 * Plain fields: excerpt, tags, media caption / alt text, SEO fields.
	 */

	/**
	 * The plain field a paste went into, if it is one this script looks after.
	 *
	 * @param {Element} target Paste target.
	 * @return {Element|null} Field.
	 */
	function fieldOf( target ) {
		if ( target.closest( CANVAS_SEL ) || target.closest( CODE_SEL ) || target.closest( '.shpc-modal' ) ) {
			return null;
		}
		const input = target.closest( 'textarea, input' );
		if ( input ) {
			const type = ( input.getAttribute( 'type' ) || 'text' ).toLowerCase();
			return input.tagName === 'TEXTAREA' || type === 'text' || type === 'search' ? input : null;
		}
		const editable = target.closest( '[contenteditable="true"]' );
		if ( ! editable || editable.ownerDocument !== document ) {
			return null;
		}
		// Draft.js fields can only be changed through their own data; only
		// the ones we know how to change (Yoast SEO) get the button.
		return ! editable.classList.contains( 'public-DraftEditor-content' ) || yoastField( editable ) ? editable : null;
	}

	/*
	 * Yoast SEO's title and description fields (Draft.js): read and written
	 * through Yoast's own data store, the same way its fields do it.
	 */
	const YOAST_FIELDS = [
		{ id: /^yoast-google-preview-title-/, get: 'getSnippetEditorTitle', set: ( v ) => [ 'updateData', { title: v } ] },
		{ id: /^yoast-google-preview-description-/, get: 'getSnippetEditorDescription', set: ( v ) => [ 'updateData', { description: v } ] },
		{ id: /^social-title-input-/, get: 'getFacebookTitle', set: ( v ) => [ 'setFacebookPreviewTitle', v ] },
		{ id: /^social-description-input-/, get: 'getFacebookDescription', set: ( v ) => [ 'setFacebookPreviewDescription', v ] },
		{ id: /^x-title-input-|^twitter-title-input-/, get: 'getTwitterTitle', set: ( v ) => [ 'setTwitterPreviewTitle', v ] },
		{ id: /^x-description-input-|^twitter-description-input-/, get: 'getTwitterDescription', set: ( v ) => [ 'setTwitterPreviewDescription', v ] },
	];

	/**
	 * The Yoast field description for an element, if it is one.
	 *
	 * @param {Element} field Element.
	 * @return {Object|null} Entry of YOAST_FIELDS.
	 */
	function yoastField( field ) {
		const store = select( 'yoast-seo/editor' );
		if ( ! store || ! field.id ) {
			return null;
		}
		const entry = YOAST_FIELDS.find( ( f ) => f.id.test( field.id ) );
		return entry && typeof store[ entry.get ] === 'function' ? entry : null;
	}

	/**
	 * Replace the pasted Kruti Dev text in a Yoast field's stored value.
	 *
	 * @param {Object} entry  From yoastField().
	 * @param {string} kruti  Pasted Kruti Dev text.
	 * @param {string} uni    Its Unicode form.
	 * @return {boolean} Whether it was replaced.
	 */
	function convertYoast( entry, kruti, uni ) {
		const value = String( select( 'yoast-seo/editor' )[ entry.get ]() || '' );
		const at = value.lastIndexOf( kruti );
		if ( at === -1 ) {
			return false;
		}
		const [ action, arg ] = entry.set( value.slice( 0, at ) + uni + value.slice( at + kruti.length ) );
		const actions = dispatch( 'yoast-seo/editor' );
		if ( typeof actions[ action ] !== 'function' ) {
			return false;
		}
		actions[ action ]( arg );
		return true;
	}

	/**
	 * Small card next to a field: "Looks like Kruti Dev. [Convert]".
	 *
	 * @param {Object} props Props.
	 * @return {Object} Element.
	 */
	function FieldCard( props ) {
		const keep = ( e ) => e.preventDefault(); // Keep the focus in the field.
		return el(
			Popover,
			{
				anchor: props.anchor,
				placement: 'bottom-end',
				offset: 6,
				focusOnMount: false,
				className: 'shpc-field',
				onClose: props.onClose,
			},
			el(
				'div',
				{ className: 'shpc-field__body' },
				el( 'span', null, props.message ),
				el( Button, { variant: 'primary', size: 'small', isSmall: true, onMouseDown: keep, onClick: props.onConvert }, __( 'Convert', DOMAIN ) ),
				el( Button, { variant: 'tertiary', size: 'small', isSmall: true, onMouseDown: keep, onClick: props.onClose }, __( 'Keep as is', DOMAIN ) )
			)
		);
	}

	/**
	 * Text of a field.
	 *
	 * @param {Element} field Field.
	 * @return {string} Text.
	 */
	function fieldText( field ) {
		return 'value' in field && field.tagName !== 'DIV' ? field.value : field.textContent;
	}

	/**
	 * Select characters start…end of a field.
	 *
	 * @param {Element} field Field.
	 * @param {number}  start Start offset.
	 * @param {number}  end   End offset.
	 * @return {void}
	 */
	function selectRange( field, start, end ) {
		if ( 'setSelectionRange' in field && field.tagName !== 'DIV' ) {
			field.setSelectionRange( start, end );
			return;
		}
		const range = document.createRange();
		const walker = document.createTreeWalker( field, 4 );
		let pos = 0;
		let startSet = false;
		for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
			const len = node.nodeValue.length;
			if ( ! startSet && start <= pos + len ) {
				range.setStart( node, start - pos );
				startSet = true;
			}
			if ( startSet && end <= pos + len ) {
				range.setEnd( node, end - pos );
				break;
			}
			pos += len;
		}
		const sel = window.getSelection();
		sel.removeAllRanges();
		sel.addRange( range );
	}

	/**
	 * Paste into a plain field: never change it silently, offer a button.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @param {Element}        field Field.
	 * @return {void}
	 */
	function onFieldPaste( event, field ) {
		const found = inspect( event.clipboardData );
		if ( ! found || found.kind === 'unsupported' ) {
			return;
		}
		if ( found.kind === 'font' ? opts.paste === 'off' : opts.plain === 'off' ) {
			return;
		}
		const before = fieldText( field );
		window.setTimeout( function () {
			const after = fieldText( field );
			if ( after === before ) {
				return;
			}
			// What the paste added: the text between the common start and end.
			let p = 0;
			while ( p < before.length && p < after.length && before[ p ] === after[ p ] ) {
				p++;
			}
			let s = 0;
			while ( s < before.length - p && s < after.length - p && before[ before.length - 1 - s ] === after[ after.length - 1 - s ] ) {
				s++;
			}
			const close = function () {
				field.removeEventListener( 'input', close );
				document.removeEventListener( 'mousedown', outside, true );
				window.removeEventListener( 'pointerdown', guard, true );
				window.removeEventListener( 'mousedown', guard, true );
				mount( null );
			};
			// A press on the card belongs to the field: other "click outside"
			// handlers must not see it (WordPress 7.2's tag field empties
			// itself on one), and the field keeps the focus.
			const guard = function ( e ) {
				if ( e.target.closest && e.target.closest( '.shpc-field' ) ) {
					e.stopPropagation();
					e.preventDefault();
				}
			};
			const outside = function ( e ) {
				// The card itself is rendered by Popover outside our host element.
				if ( e.target !== field && ! field.contains( e.target ) && ! ( e.target.closest && e.target.closest( '.shpc-field' ) ) ) {
					close();
				}
			};
			mount(
				el( FieldCard, {
					anchor: field,
					message:
						found.kind === 'font'
							? __( 'This is Kruti Dev text.', DOMAIN )
							: __( 'This looks like Kruti Dev text.', DOMAIN ),
					onClose: close,
					onConvert() {
						close();
						if ( fieldText( field ) !== after ) {
							return;
						}
						const middle = after.slice( p, after.length - s );
						const text = converter.krutiToUnicode( middle, DIGITS );
						const yoast = yoastField( field );
						if ( yoast && convertYoast( yoast, middle, text ) ) {
							return;
						}
						// insertText goes through the browser's editing, so React,
						// Backbone (media modal) and Ctrl+Z all see a normal edit.
						field.focus();
						selectRange( field, p, after.length - s );
						field.ownerDocument.execCommand( 'insertText', false, text );
						field.dispatchEvent( new window.Event( 'change', { bubbles: true } ) );
					},
				} )
			);
			field.addEventListener( 'input', close );
			document.addEventListener( 'mousedown', outside, true );
			window.addEventListener( 'pointerdown', guard, true );
			window.addEventListener( 'mousedown', guard, true );
		}, 0 );
	}

	/*
	 * Paste.
	 */

	/**
	 * Catch a paste in the editor.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @return {void}
	 */
	function onPaste( event ) {
		if ( ours.has( event ) || ! event.clipboardData ) {
			return;
		}
		const target = event.target && event.target.nodeType === 1 ? event.target : event.target && event.target.parentElement;
		if ( ! target || target.closest( CODE_SEL ) ) {
			return;
		}
		const field = fieldOf( target );
		if ( field ) {
			onFieldPaste( event, field );
			return;
		}
		if ( ! target.closest( CANVAS_SEL ) || target.closest( 'textarea, input' ) ) {
			return;
		}
		mount( null );

		const found = inspect( event.clipboardData );
		if ( ! found ) {
			return;
		}
		if ( found.kind === 'unsupported' ) {
			dispatch( 'core/notices' ).createNotice(
				'warning',
				sprintf(
					/* translators: %s: font name, e.g. Chanakya. */
					__( 'Text in the %s font was pasted as it is. This font is not supported yet.', DOMAIN ),
					found.fonts.join( ', ' )
				),
				{ type: 'snackbar', id: 'shpc-unsupported' }
			);
			return;
		}
		if ( found.kind === 'font' ) {
			if ( opts.paste === 'off' ) {
				return;
			}
			if ( opts.paste === 'ask' ) {
				askAfterPaste( event, target, found );
				return;
			}
			convertNow( event, found );
			return;
		}
		// Looks like Kruti Dev, but nothing says so.
		if ( opts.plain === 'off' ) {
			return;
		}
		if ( alwaysConvert() ) {
			convertNow( event, found );
			return;
		}
		askAfterPaste( event, target, found );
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
	window.shpcEditor = { convertHtml, convertTextNodes };
}( window.wp, window.shpcConverter, window.shpcSettings ) );
