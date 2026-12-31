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

	if ( ! wp || ! converter || ! window.shpcPasteHtml ) {
		return;
	}

	const { __, sprintf } = wp.i18n;
	const { select, dispatch, subscribe } = wp.data;
	const { createElement: el, useState } = wp.element;
	const { Popover, Button, CheckboxControl } = wp.components;
	const opts = settings || {};
	const CONVERT = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep', keepEnglish: true };
	const DOMAIN = 'shrikant-hindi-paste-converter';
		const CODE_SEL = 'pre, code, .wp-block-code, .wp-block-preformatted, .editor-post-text-editor';
	const CANVAS_SEL = '.editor-styles-wrapper, .block-editor-block-list__layout, .editor-post-title, .editor-post-title__input, .wp-block-post-title';
	const TITLE_SEL = '.editor-post-title, .editor-post-title__input, .wp-block-post-title';

	// Paste events this script made itself, so it doesn't catch them again.
	const ours = new WeakSet();
	const shared = window.shpcPasteHtml;
	const convertHtml = ( html ) => shared.convertHtml( html, CONVERT );
	const convertTextNodes = shared.convertTextNodes;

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
	 * What a paste holds, for this plugin (see paste-html.js).
	 *
	 * @param {DataTransfer} data Clipboard data.
	 * @return {Object|null} Result.
	 */
	function inspect( data ) {
		return shared.inspect( data, CONVERT );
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
		dispatch( 'core/editor' ).editPost( { title: b.slice( 0, p ) + converter.krutiToUnicode( middle, CONVERT ) + b.slice( b.length - s ) } );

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
				changes[ key ] = convertTextNodes( String( value ), ( t ) => converter.krutiToUnicode( t, CONVERT ) );
			}
		} );
		if ( Object.keys( changes ).length ) {
			dispatch( 'core/block-editor' ).updateBlockAttributes( blk.clientId, changes );
		}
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
		const field = window.shpcFields && window.shpcFields.fieldOf( target, CANVAS_SEL + ', ' + CODE_SEL );
		if ( field ) {
			window.shpcFields.onPaste( event, field );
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
