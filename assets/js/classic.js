/**
 * Classic Editor: paste, the "क ▾" button, the Text tab, the title, and the
 * Hindi Converter popup.
 *
 * Visual tab (TinyMCE): Kruti Dev pasted from Word becomes Unicode Hindi;
 * a notice inside the editor says so, with Undo (Ctrl+Z works too). Text
 * without a font name that looks like Kruti Dev: the notice asks first.
 * Text tab: the same, plus a "Kruti → Unicode" quicktag.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, shared, fields, settings ) {
	'use strict';

	if ( ! wp || ! converter || ! shared ) {
		return;
	}

	const { __, _n, sprintf } = wp.i18n;
	const opts = settings || {};
	const CONVERT = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep', keepEnglish: true };
	const DOMAIN = 'shrikant-hindi-paste-converter';
	const FORUM = 'https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/';
	const UNDO_KEY = /Mac|iPhone|iPad/.test( window.navigator.platform || '' ) ? '⌘Z' : 'Ctrl+Z';
	const ours = new WeakSet();
	let always = !! opts.always;

	const k2u = ( t ) => converter.krutiToUnicode( t, CONVERT );

	// Registered shortcodes are never converted ([caption], [gallery]…).
	// Only known names: in Kruti Dev "[" is a letter key ([k = ख).
	const SHORTCODE_RE = opts.shortcodes && opts.shortcodes.length
		? new RegExp( '\\[\\/?(?:' + opts.shortcodes.map( ( t ) => t.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) ).join( '|' ) + ')\\b[^\\]]*\\]', 'g' )
		: null;

	/**
	 * Wrap a text converter so registered shortcodes stay as they are.
	 *
	 * @param {Function} fn Text → text.
	 * @return {Function} Text → text.
	 */
	function keepShortcodes( fn ) {
		if ( ! SHORTCODE_RE ) {
			return fn;
		}
		return function ( text ) {
			let out = '';
			let last = 0;
			text.replace( SHORTCODE_RE, function ( match, offset ) {
				out += fn( text.slice( last, offset ) ) + match;
				last = offset + match.length;
				return match;
			} );
			return out + fn( text.slice( last ) );
		};
	}

	/**
	 * Unicode → Kruti Dev for a text, collecting characters with no Kruti Dev form.
	 *
	 * @param {Array} missing Missing characters are added here.
	 * @return {Function} Text → text.
	 */
	function u2k( missing ) {
		return function ( t ) {
			const r = converter.toKruti( t );
			r.missing.forEach( ( m ) => missing.push( m ) );
			return r.text;
		};
	}

	/**
	 * Message for characters that have no Kruti Dev form.
	 *
	 * @param {Array} missing From converter.toKruti().
	 * @return {string} Message, or ''.
	 */
	function missingMessage( missing ) {
		if ( ! missing.length ) {
			return '';
		}
		const seen = {};
		const list = missing
			.filter( ( m ) => ( seen[ m.char ] ? false : ( seen[ m.char ] = true ) ) )
			.map( ( m ) => ( m.replacement === m.char ? m.char : m.char + ' → ' + m.replacement ) )
			.join( ', ' );
		return sprintf(
			/* translators: 1: number of characters, 2: list such as "₹ → #-, ॐ → vkse~". */
			_n(
				'%1$d character has no Kruti Dev form; the closest one was used: %2$s',
				'%1$d characters have no Kruti Dev form; the closest one was used: %2$s',
				missing.length,
				DOMAIN
			),
			missing.length,
			list
		);
	}

	/**
	 * Remember "Always convert text that looks like Kruti Dev" for this user,
	 * in the same per-user preferences the block editor uses.
	 *
	 * @return {void}
	 */
	function saveAlways() {
		always = true;
		if ( ! wp.apiFetch ) {
			return;
		}
		wp.apiFetch( { path: '/wp/v2/users/me?context=edit' } )
			.then( function ( user ) {
				const prefs = ( user.meta && user.meta.persisted_preferences ) || {};
				prefs[ DOMAIN ] = Object.assign( {}, prefs[ DOMAIN ], { alwaysConvert: true } );
				prefs._modified = new Date().toISOString();
				return wp.apiFetch( { path: '/wp/v2/users/me', method: 'POST', data: { meta: { persisted_preferences: prefs } } } );
			} )
			.catch( function () {} );
	}

	/*
	 * Notices inside the editor.
	 */

	let closeNotice = null;

	/**
	 * Show a notice. Only one at a time.
	 *
	 * @param {Function} place Puts the notice element into the page.
	 * @param {Object}   o     { type, message, preview, actions: [{label, primary, run}], hint, always }.
	 * @return {Function} Closes the notice.
	 */
	function showNotice( place, o ) {
		if ( closeNotice ) {
			closeNotice();
		}
		const box = document.createElement( 'div' );
		box.className = 'shpc-notice notice inline is-dismissible notice-' + ( o.type || 'success' );
		box.setAttribute( 'role', o.actions && o.actions.length > 1 ? 'alertdialog' : 'status' );
		const msg = document.createElement( 'p' );
		msg.className = 'shpc-notice__message';
		msg.textContent = o.message;
		box.appendChild( msg );
		if ( o.preview ) {
			const pre = document.createElement( 'div' );
			pre.className = 'shpc-notice__preview';
			const label = document.createElement( 'span' );
			label.className = 'shpc-notice__label';
			label.textContent = __( 'Preview', DOMAIN );
			const text = document.createElement( 'span' );
			text.className = 'shpc-notice__text';
			text.lang = 'hi';
			text.textContent = o.preview.length > 200 ? o.preview.slice( 0, 200 ) + '…' : o.preview;
			pre.append( label, text );
			box.appendChild( pre );
		}
		let box2 = null;
		if ( o.actions && o.actions.length ) {
			const row = document.createElement( 'p' );
			row.className = 'shpc-notice__actions';
			o.actions.forEach( function ( a ) {
				const b = document.createElement( 'button' );
				b.type = 'button';
				b.className = 'button' + ( a.primary ? ' button-primary' : '' );
				b.textContent = a.label;
				b.addEventListener( 'mousedown', ( e ) => e.preventDefault() );
				b.addEventListener( 'click', function () {
					close();
					a.run( box2 && box2.checked );
				} );
				row.appendChild( b );
			} );
			if ( o.hint ) {
				const hint = document.createElement( 'span' );
				hint.className = 'shpc-notice__hint';
				hint.textContent = o.hint;
				row.appendChild( hint );
			}
			if ( o.always ) {
				const label = document.createElement( 'label' );
				label.className = 'shpc-notice__always';
				box2 = document.createElement( 'input' );
				box2.type = 'checkbox';
				label.append( box2, document.createTextNode( ' ' + __( 'Always convert text that looks like Kruti Dev', DOMAIN ) ) );
				row.appendChild( label );
			}
			box.appendChild( row );
		}
		const x = document.createElement( 'button' );
		x.type = 'button';
		x.className = 'notice-dismiss';
		const sr = document.createElement( 'span' );
		sr.className = 'screen-reader-text';
		sr.textContent = __( 'Dismiss this notice.', DOMAIN );
		x.appendChild( sr );
		x.addEventListener( 'click', () => close() );
		box.appendChild( x );

		const close = function () {
			box.remove();
			if ( closeNotice === close ) {
				closeNotice = null;
			}
		};
		place( box );
		closeNotice = close;
		if ( wp.a11y ) {
			wp.a11y.speak( o.message );
		}
		return close;
	}

	/**
	 * A function that puts a notice at the top of an editor (both tabs).
	 *
	 * @param {string} id Editor id, e.g. "content".
	 * @return {Function} place() for showNotice().
	 */
	function atEditor( id ) {
		return function ( box ) {
			const wrap = document.getElementById( 'wp-' + id + '-editor-container' ) || document.getElementById( 'wp-' + id + '-wrap' );
			if ( wrap ) {
				wrap.insertBefore( box, wrap.firstChild );
			}
		};
	}

	/**
	 * "Kruti Dev text converted to Unicode Hindi (n paragraphs)."
	 *
	 * @param {number} n Paragraphs.
	 * @return {string} Message.
	 */
	function convertedMessage( n ) {
		return n > 0
			? sprintf(
				/* translators: %d: number of paragraphs. */
				_n( 'Kruti Dev text converted to Unicode Hindi (%d paragraph).', 'Kruti Dev text converted to Unicode Hindi (%d paragraphs).', n, DOMAIN ),
				n
			)
			: __( 'Kruti Dev text converted to Unicode Hindi.', DOMAIN );
	}

	/**
	 * The question for a paste that is, or looks like, Kruti Dev.
	 *
	 * @param {Object} found From inspect().
	 * @return {string} Question.
	 */
	function askMessage( found ) {
		return found.kind === 'font'
			? __( 'The text you pasted is in Kruti Dev. Convert it to Unicode Hindi?', DOMAIN )
			: __( 'This text looks like Kruti Dev. Convert it to Unicode Hindi?', DOMAIN );
	}

	/**
	 * Warning for legacy fonts we do not convert.
	 *
	 * @param {Array} fonts Font names.
	 * @return {string} Message.
	 */
	function unsupportedMessage( fonts ) {
		return sprintf(
			/* translators: %s: font name, e.g. Chanakya. */
			__( 'Text in the %s font was pasted as it is. This font is not supported yet.', DOMAIN ),
			fonts.join( ', ' )
		);
	}

	/*
	 * Visual tab (TinyMCE).
	 */

	/**
	 * Insert pasted content through TinyMCE's own paste code, so Word's
	 * markup is cleaned up exactly as in a normal paste.
	 *
	 * @param {Object} editor TinyMCE editor.
	 * @param {Object} found  From inspect().
	 * @return {void}
	 */
	function insertVisual( editor, found ) {
		const value = found.kind === 'font' ? { content: found.body } : { text: found.plain };
		if ( editor.queryCommandSupported && editor.queryCommandSupported( 'mceInsertClipboardContent' ) ) {
			editor.execCommand( 'mceInsertClipboardContent', false, value );
		} else if ( value.content ) {
			editor.insertContent( value.content );
		} else {
			editor.insertContent( paragraphsHtml( value.text ) );
		}
	}

	/**
	 * After a conversion in the Visual tab: notice with Undo.
	 *
	 * @param {Object}   editor TinyMCE editor.
	 * @param {number}   blocks Paragraphs converted.
	 * @param {Function} [undo] What Undo does (default: one undo step).
	 * @return {void}
	 */
	function doneVisual( editor, blocks, undo ) {
		const close = showNotice( atEditor( editor.id ), {
			message: convertedMessage( blocks ),
			actions: [ { label: __( 'Undo', DOMAIN ), primary: false, run: undo || ( () => editor.undoManager.undo() ) } ],
			/* translators: %s: keyboard shortcut, Ctrl+Z or ⌘Z. */
			hint: sprintf( __( 'or press %s', DOMAIN ), UNDO_KEY ),
		} );
		editor.once( 'keydown', close );
	}

	/**
	 * Paste into the Visual tab.
	 *
	 * @param {Object}         editor TinyMCE editor.
	 * @param {ClipboardEvent} event  Paste event.
	 * @return {void}
	 */
	function onVisualPaste( editor, event ) {
		if ( ours.has( event ) || ! event.clipboardData ) {
			return;
		}
		const target = event.target && event.target.nodeType === 1 ? event.target : event.target && event.target.parentElement;
		if ( target && target.closest( 'pre, code' ) ) {
			return;
		}
		if ( closeNotice ) {
			closeNotice();
		}
		const found = shared.inspect( event.clipboardData, CONVERT );
		if ( ! found ) {
			return;
		}
		if ( found.kind === 'unsupported' ) {
			const close = showNotice( atEditor( editor.id ), { type: 'warning', message: unsupportedMessage( found.fonts ) } );
			editor.once( 'keydown', close );
			return;
		}
		const ask = found.kind === 'font' ? opts.paste === 'ask' : ! always;
		if ( found.kind === 'font' ? opts.paste === 'off' : opts.plain === 'off' ) {
			return;
		}
		if ( ! ask ) {
			event.preventDefault();
			event.stopImmediatePropagation();
			insertVisual( editor, found );
			doneVisual( editor, found.blocks );
			return;
		}
		// Paste as it is, then ask. Convert = undo the paste, paste the Unicode text.
		window.setTimeout( function () {
			const close = showNotice( atEditor( editor.id ), {
				type: 'info',
				message: askMessage( found ),
				preview: found.plain,
				always: found.kind === 'looks',
				actions: [
					{
						label: __( 'Convert', DOMAIN ),
						primary: true,
						run( tick ) {
							if ( tick ) {
								saveAlways();
							}
							editor.undoManager.undo();
							insertVisual( editor, found );
							// Undo goes back to the pasted Kruti Dev text, not to before the paste.
							doneVisual( editor, found.blocks, function () {
								editor.undoManager.undo();
								insertVisual( editor, { kind: 'looks', plain: found.kruti } );
							} );
						},
					},
					{ label: __( 'Keep as is', DOMAIN ), run() {} },
				],
			} );
			editor.once( 'keydown', close );
		}, 0 );
	}

	/**
	 * Convert the selection, or (nothing selected) every paragraph that is in
	 * the other script: Kruti Dev for → Unicode, Devanagari for → Kruti Dev.
	 *
	 * @param {Object} editor TinyMCE editor.
	 * @param {string} dir    'k2u' or 'u2k'.
	 * @return {void}
	 */
	function convertVisual( editor, dir ) {
		const missing = [];
		const fn = keepShortcodes( dir === 'k2u' ? k2u : u2k( missing ) );
		editor.undoManager.transact( function () {
			if ( ! editor.selection.isCollapsed() ) {
				editor.selection.setContent( shared.convertTextNodes( editor.selection.getContent(), fn ) );
				return;
			}
			const body = editor.getBody();
			let count = 0;
			body.querySelectorAll( 'p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, figcaption, dt, dd' ).forEach( function ( block ) {
				if ( block.querySelector( 'p, li, h1, h2, h3, h4, h5, h6, td, blockquote' ) ) {
					return; // Its inner blocks are handled on their own.
				}
				const text = block.textContent;
				const wanted = dir === 'k2u' ? converter.looksLikeKruti( text ) >= shared.ASK_AT : /[\u0900-\u097F]/.test( text );
				if ( wanted ) {
					block.innerHTML = shared.convertTextNodes( block.innerHTML, fn );
					count++;
				}
			} );
			if ( count ) {
				editor.nodeChanged();
			}
		} );
		if ( missing.length ) {
			const close = showNotice( atEditor( editor.id ), { type: 'warning', message: missingMessage( missing ) } );
			editor.once( 'keydown', close );
		}
	}

	/**
	 * Set up an editor: the "क ▾" button and the paste listener.
	 * Called by the TinyMCE plugin (tinymce.js).
	 *
	 * @param {Object} editor TinyMCE editor.
	 * @return {void}
	 */
	function attach( editor ) {
		editor.addButton( 'shpc', {
			type: 'menubutton',
			text: 'क',
			tooltip: __( 'Hindi: works on the selection, or on everything if nothing is selected', DOMAIN ),
			classes: 'shpc-mce-button',
			menu: [
				{ text: __( 'Kruti Dev → Unicode', DOMAIN ), onclick: () => convertVisual( editor, 'k2u' ) },
				{ text: __( 'Unicode → Kruti Dev', DOMAIN ), onclick: () => convertVisual( editor, 'u2k' ) },
				{ text: __( 'Open Hindi Converter…', DOMAIN ), onclick: () => openDialog() },
			],
		} );
		editor.on( 'init', function () {
			editor.getDoc().addEventListener( 'paste', ( e ) => onVisualPaste( editor, e ), true );
		} );
	}

	/*
	 * Text tab and title.
	 */

	/**
	 * Paste into the Text tab.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @param {Element}        area  The textarea.
	 * @return {void}
	 */
	function onTextPaste( event, area ) {
		if ( closeNotice ) {
			closeNotice();
		}
		const found = shared.inspect( event.clipboardData, CONVERT );
		const id = area.id;
		if ( ! found ) {
			return;
		}
		if ( found.kind === 'unsupported' ) {
			showNotice( atEditor( id ), { type: 'warning', message: unsupportedMessage( found.fonts ) } );
			return;
		}
		if ( found.kind === 'font' ? opts.paste === 'off' : opts.plain === 'off' ) {
			return;
		}
		const done = function ( n ) {
			const close = showNotice( atEditor( id ), {
				message: convertedMessage( n ),
				actions: [
					{
						label: __( 'Undo', DOMAIN ),
						run() {
							area.focus();
							document.execCommand( 'undo' );
						},
					},
				],
				/* translators: %s: keyboard shortcut, Ctrl+Z or ⌘Z. */
				hint: sprintf( __( 'or press %s', DOMAIN ), UNDO_KEY ),
			} );
			area.addEventListener( 'keydown', close, { once: true } );
		};
		const ask = found.kind === 'font' ? opts.paste === 'ask' : ! always;
		if ( ! ask ) {
			event.preventDefault();
			document.execCommand( 'insertText', false, found.plain );
			done( found.blocks );
			return;
		}
		const before = area.value;
		window.setTimeout( function () {
			const after = area.value;
			if ( after === before ) {
				return;
			}
			const range = fields.changedRange( before, after );
			const close = showNotice( atEditor( id ), {
				type: 'info',
				message: askMessage( found ),
				preview: found.plain,
				always: found.kind === 'looks',
				actions: [
					{
						label: __( 'Convert', DOMAIN ),
						primary: true,
						run( tick ) {
							if ( tick ) {
								saveAlways();
							}
							if ( area.value !== after ) {
								return;
							}
							fields.replaceRange( area, range.start, range.end, k2u( after.slice( range.start, range.end ) ) );
							done( found.blocks );
						},
					},
					{ label: __( 'Keep as is', DOMAIN ), run() {} },
				],
			} );
			area.addEventListener( 'keydown', close, { once: true } );
		}, 0 );
	}

	/**
	 * Convert the text parts of HTML source (Text tab), leaving tags,
	 * shortcodes and entities as they are.
	 *
	 * @param {string}   source HTML source.
	 * @param {Function} fn     Text → text.
	 * @param {Function} want   ( plain text of a paragraph ) → convert it?
	 * @return {string} Source.
	 */
	function convertSource( source, fn, want ) {
		const text = keepShortcodes( fn );
		return source
			.split( /(\n\s*\n)/ )
			.map( function ( para ) {
				if ( ! para.trim() || ( want && ! want( para.replace( /<[^>]*>/g, '' ) ) ) ) {
					return para;
				}
				return para.replace( /(<[^>]*>|&#?\w+;)|([^<&]+|[<&])/g, ( m, keep, txt ) => ( keep ? keep : text( txt ) ) );
			} )
			.join( '' );
	}

	/**
	 * The "Kruti → Unicode" quicktag: the selection, or every paragraph that
	 * looks like Kruti Dev.
	 *
	 * @param {Element} area Textarea.
	 * @return {void}
	 */
	function quicktag( area ) {
		const s = area.selectionStart;
		const e = area.selectionEnd;
		if ( s !== e ) {
			fields.replaceRange( area, s, e, convertSource( area.value.slice( s, e ), k2u ) );
			return;
		}
		const next = convertSource( area.value, k2u, ( t ) => converter.looksLikeKruti( t ) >= shared.ASK_AT );
		if ( next !== area.value ) {
			fields.replaceRange( area, 0, area.value.length, next );
		}
	}

	/**
	 * After the title was converted: make the URL follow on drafts.
	 * Published posts keep their URL; a notice says so.
	 *
	 * @param {string[]} oldTexts Kruti Dev texts the URL may have been made from.
	 * @return {void}
	 */
	function fixSlug( oldTexts ) {
		const status = ( document.getElementById( 'original_post_status' ) || {} ).value || '';
		const nameInput = document.getElementById( 'post_name' );
		const slug = decodeURIComponent( ( nameInput && nameInput.value ) || ( document.getElementById( 'editable-post-name-full' ) || {} ).textContent || '' );
		const clean = wp.url && wp.url.cleanForSlug;
		if ( ! slug || ! clean || ! oldTexts.some( ( t ) => t && clean( t ) && clean( t ) === slug ) ) {
			return;
		}
		if ( [ 'draft', 'auto-draft', 'pending' ].indexOf( status ) !== -1 ) {
			if ( nameInput ) {
				nameInput.value = '';
			}
			refreshPermalink();
			return;
		}
		showNotice( afterTitle, {
			type: 'warning',
			message: __( 'This post’s URL was made from the Kruti Dev title. It was not changed, so old links keep working. You can edit it with the Edit button next to the permalink.', DOMAIN ),
		} );
	}

	/**
	 * Ask WordPress for a new sample permalink from the converted title, the
	 * same request the Edit / OK buttons of the permalink make.
	 *
	 * @return {void}
	 */
	function refreshPermalink() {
		const box = document.getElementById( 'edit-slug-box' );
		const nonce = document.getElementById( 'samplepermalinknonce' );
		const postId = document.getElementById( 'post_ID' );
		if ( ! box || ! nonce || ! postId || ! window.ajaxurl ) {
			return;
		}
		const body = new window.URLSearchParams( {
			action: 'sample-permalink',
			post_id: postId.value,
			new_slug: '',
			new_title: document.getElementById( 'title' ).value,
			samplepermalinknonce: nonce.value,
		} );
		window.fetch( window.ajaxurl, { method: 'POST', body, credentials: 'same-origin' } )
			.then( ( r ) => ( r.ok ? r.text() : '' ) )
			.then( function ( html ) {
				if ( html && html !== '-1' ) {
					box.innerHTML = html;
				}
			} )
			.catch( function () {} );
	}

	/**
	 * Put a notice right under the title field.
	 *
	 * @param {Element} box Notice.
	 * @return {void}
	 */
	function afterTitle( box ) {
		const wrap = document.getElementById( 'titlewrap' );
		if ( wrap ) {
			wrap.parentNode.insertBefore( box, wrap.nextSibling );
		}
	}

	/**
	 * Paste into the title.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @param {Element}        input Title field.
	 * @return {void}
	 */
	function onTitlePaste( event, input ) {
		const found = shared.inspect( event.clipboardData, CONVERT );
		if ( ! found || found.kind === 'unsupported' ) {
			return;
		}
		if ( found.kind === 'font' ? opts.paste === 'off' : opts.plain === 'off' ) {
			return;
		}
		const old = input.value;
		const saved = ( document.getElementById( 'original_post_title' ) || {} ).value || '';
		const kruti = found.kruti.replace( /\s+/g, ' ' ).trim();
		if ( found.kind === 'font' ? opts.paste !== 'ask' : always ) {
			event.preventDefault();
			document.execCommand( 'insertText', false, found.plain.replace( /\s+/g, ' ' ).trim() );
			const close = showNotice( afterTitle, {
				message: __( 'Kruti Dev text converted to Unicode Hindi.', DOMAIN ),
				actions: [
					{
						label: __( 'Undo', DOMAIN ),
						run() {
							input.focus();
							document.execCommand( 'undo' );
						},
					},
				],
			} );
			input.addEventListener( 'keydown', close, { once: true } );
			fixSlug( [ old, saved, kruti ] );
			return;
		}
		// Ask: the small card next to the field, as for other fields.
		fields.onPaste( event, input, () => fixSlug( [ old, saved, kruti ] ) );
	}

	/*
	 * Hindi Converter popup.
	 */

	/**
	 * Paragraphs of HTML from plain text: blank lines split paragraphs.
	 *
	 * @param {string} text Text.
	 * @return {string} HTML.
	 */
	function paragraphsHtml( text ) {
		const esc = ( t ) => t.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' );
		return text
			.split( /\n\s*\n/ )
			.map( ( p ) => p.trim() )
			.filter( Boolean )
			.map( ( p ) => '<p>' + esc( p ).replace( /\n/g, '<br />' ) + '</p>' )
			.join( '\n' );
	}

	/**
	 * Copy text to the clipboard (the old way first; it works everywhere
	 * inside a click).
	 *
	 * @param {string}  text Text.
	 * @param {Element} near Element to put the helper textarea in.
	 * @return {void}
	 */
	function copy( text, near ) {
		const area = document.createElement( 'textarea' );
		area.value = text;
		area.setAttribute( 'readonly', '' );
		area.style.position = 'fixed';
		area.style.top = '0';
		area.style.opacity = '0';
		( near || document.body ).appendChild( area );
		area.select();
		let ok = false;
		try {
			ok = document.execCommand( 'copy' );
		} catch ( e ) {
			ok = false;
		}
		area.remove();
		if ( ! ok && window.navigator.clipboard ) {
			window.navigator.clipboard.writeText( text ).catch( function () {} );
		}
	}

	/**
	 * Insert HTML where the cursor is, in whichever tab is open.
	 *
	 * @param {string} html HTML.
	 * @return {void}
	 */
	function insertIntoPost( html ) {
		const editor = window.tinymce && window.tinymce.get( 'content' );
		if ( editor && ! editor.isHidden() ) {
			editor.focus();
			editor.insertContent( html );
		} else if ( window.QTags ) {
			window.QTags.insertContent( '\n' + html + '\n' );
		}
	}

	/**
	 * Open the Hindi Converter popup.
	 *
	 * @return {void}
	 */
	function openDialog() {
		let dialog = document.getElementById( 'shpc-dialog' );
		if ( ! dialog ) {
			dialog = buildDialog();
		}
		dialog.shpcReset();
		if ( dialog.showModal ) {
			dialog.showModal();
		} else {
			dialog.setAttribute( 'open', '' );
		}
		dialog.querySelector( '.shpc-dialog__input' ).focus();
	}

	/**
	 * Build the popup once.
	 *
	 * @return {Element} The dialog.
	 */
	function buildDialog() {
		const d = document.createElement( 'dialog' );
		d.id = 'shpc-dialog';
		d.className = 'shpc-dialog';
		d.setAttribute( 'aria-labelledby', 'shpc-dialog-title' );
		const make = function ( tag, cls, text ) {
			const e = document.createElement( tag );
			if ( cls ) {
				e.className = cls;
			}
			if ( text ) {
				e.textContent = text;
			}
			return e;
		};
		const head = make( 'div', 'shpc-dialog__head' );
		const title = make( 'h2', '', __( 'Hindi Converter', DOMAIN ) );
		title.id = 'shpc-dialog-title';
		const closeBtn = make( 'button', 'shpc-dialog__close button-link' );
		closeBtn.type = 'button';
		closeBtn.setAttribute( 'aria-label', __( 'Close', DOMAIN ) );
		closeBtn.textContent = '×';
		head.append( title, closeBtn );

		const body = make( 'div', 'shpc-conv' );
		const bar = make( 'div', 'shpc-tools__bar' );
		const tabs = make( 'div', 'shpc-tools__tabs' );
		tabs.setAttribute( 'role', 'group' );
		tabs.setAttribute( 'aria-label', __( 'Direction', DOMAIN ) );
		const tabK = make( 'button', 'shpc-tools__tab', __( 'Kruti Dev → Unicode', DOMAIN ) );
		const tabU = make( 'button', 'shpc-tools__tab', __( 'Unicode → Kruti Dev', DOMAIN ) );
		tabK.type = 'button';
		tabU.type = 'button';
		tabs.append( tabK, tabU );
		const hint = make( 'p', 'shpc-tools__hint' );
		bar.append( tabs, hint );

		const card = function ( result ) {
			const c = make( 'section', 'shpc-card' + ( result ? ' shpc-card--result' : '' ) );
			const h = make( 'div', 'shpc-card__head' );
			const label = make( 'label', 'shpc-tools__label' );
			const text = make( 'textarea', 'shpc-card__text ' + ( result ? 'shpc-dialog__output' : 'shpc-dialog__input' ) );
			text.id = result ? 'shpc-dialog-output' : 'shpc-dialog-input';
			text.rows = 6;
			text.spellcheck = false;
			label.htmlFor = text.id;
			h.append( label );
			const f = make( 'div', 'shpc-card__foot' );
			c.append( h, text, f );
			return { c, h, label, text, f };
		};
		const inCard = card( false );
		const outCard = card( true );
		const inLabel = inCard.label;
		const outLabel = outCard.label;
		const input = inCard.text;
		const output = outCard.text;
		output.readOnly = true;
		output.placeholder = __( 'The result appears here as you type.', DOMAIN );
		const clearBtn = make( 'button', 'button-link shpc-card__action', __( 'Clear', DOMAIN ) );
		const copyBtn = make( 'button', 'button shpc-card__action', __( 'Copy', DOMAIN ) );
		inCard.h.append( clearBtn );
		outCard.h.append( copyBtn );
		const count = make( 'span', '' );
		inCard.f.append( count );
		const missingP = make( 'span', 'shpc-tools__missing shpc-dialog__missing' );
		const status = make( 'span', 'shpc-dialog__status' );
		status.setAttribute( 'role', 'status' );
		outCard.f.append( missingP, status );
		const swap = make( 'button', 'shpc-tools__swap' );
		swap.type = 'button';
		swap.title = __( 'Swap: convert the result back', DOMAIN );
		swap.setAttribute( 'aria-label', swap.title );
		swap.textContent = '⇄';
		const panes = make( 'div', 'shpc-tools__panes' );
		panes.append( inCard.c, swap, outCard.c );

		const actions = make( 'div', 'shpc-conv__foot' );
		const report = make( 'button', 'button-link shpc-conv__report', __( 'Report a wrong conversion', DOMAIN ) );
		const where = make( 'span', 'shpc-conv__where', __( 'Goes where the cursor is.', DOMAIN ) );
		const insert = make( 'button', 'button button-primary', __( 'Insert into post', DOMAIN ) );
		[ clearBtn, copyBtn, report, insert ].forEach( ( b ) => ( b.type = 'button' ) );
		actions.append( report, where, insert );

		body.append( bar, panes, actions );
		d.append( head, body );
		document.body.appendChild( d );

		let dir = 'k2u';
		const update = function () {
			const k = dir === 'k2u';
			const missing = [];
			output.value = k ? k2u( input.value ) : u2k( missing )( input.value );
			output.classList.toggle( 'is-hindi', k );
			input.classList.toggle( 'is-hindi', ! k );
			inLabel.textContent = k ? __( 'Kruti Dev text', DOMAIN ) : __( 'Unicode Hindi', DOMAIN );
			hint.textContent = k
				? __( 'For the website: text typed in Kruti Dev becomes Unicode Hindi that Google and your readers can read.', DOMAIN )
				: __( 'For the print desk: copy the result into a document set in the Kruti Dev 010 font.', DOMAIN );
			input.placeholder = __( 'Paste from Word, WhatsApp or anywhere', DOMAIN ) + '\n\n' + ( k ? "fnYyh esa ckfj'k" : 'दिल्ली में बारिश' );
			const paras = input.value.split( /\n/ ).filter( ( l ) => l.trim() ).length;
			/* translators: %d: number of paragraphs. */
			count.textContent = paras ? sprintf( _n( '%d paragraph', '%d paragraphs', paras, DOMAIN ), paras ) : '';
			outLabel.textContent = k ? __( 'Unicode Hindi', DOMAIN ) : __( 'Kruti Dev text', DOMAIN );
			missingP.textContent = missingMessage( missing );
			missingP.hidden = ! missing.length;
			tabK.classList.toggle( 'is-active', k );
			tabU.classList.toggle( 'is-active', ! k );
			tabK.setAttribute( 'aria-pressed', String( k ) );
			tabU.setAttribute( 'aria-pressed', String( ! k ) );
			insert.hidden = ! k;
			where.hidden = ! k;
			const empty = ! output.value.trim();
			copyBtn.disabled = empty;
			insert.disabled = empty;
			report.disabled = ! input.value.trim();
		};
		const setDir = function ( next ) {
			if ( next === dir ) {
				return;
			}
			// Carry the result over, so a text can be checked both ways.
			input.value = output.value;
			dir = next;
			status.textContent = '';
			update();
		};
		const close = function () {
			if ( d.close ) {
				d.close();
			} else {
				d.removeAttribute( 'open' );
			}
		};
		tabK.addEventListener( 'click', () => setDir( 'k2u' ) );
		tabU.addEventListener( 'click', () => setDir( 'u2k' ) );
		swap.addEventListener( 'click', () => setDir( dir === 'k2u' ? 'u2k' : 'k2u' ) );
		clearBtn.addEventListener( 'click', function () {
			input.value = '';
			status.textContent = '';
			update();
			input.focus();
		} );
		input.addEventListener( 'input', function () {
			status.textContent = '';
			update();
		} );
		closeBtn.addEventListener( 'click', close );
		copyBtn.addEventListener( 'click', function () {
			copy( output.value, d );
			status.textContent = __( 'Copied.', DOMAIN );
		} );
		insert.addEventListener( 'click', function () {
			const html = paragraphsHtml( output.value );
			close();
			insertIntoPost( html );
		} );
		report.addEventListener( 'click', function () {
			copy(
				[
					'Shrikant Hindi Paste Converter ' + converter.version,
					dir === 'k2u' ? 'Kruti Dev → Unicode' : 'Unicode → Kruti Dev',
					'',
					'Input:',
					input.value,
					'',
					'Output:',
					output.value,
					'',
					'Expected (the right text):',
					'',
				].join( '\n' ),
				d
			);
			status.textContent = __( 'Copied the text, the result and the plugin version. Paste it into a new topic on the support forum and write the right text: ', DOMAIN );
			const link = make( 'a', '', __( 'Support forum', DOMAIN ) );
			link.href = FORUM;
			link.target = '_blank';
			link.rel = 'noopener noreferrer';
			status.appendChild( link );
		} );
		d.shpcReset = function () {
			dir = 'k2u';
			input.value = '';
			status.textContent = '';
			update();
		};
		return d;
	}

	/*
	 * Wiring.
	 */

	/**
	 * Paste anywhere on the page outside TinyMCE.
	 *
	 * @param {ClipboardEvent} event Paste event.
	 * @return {void}
	 */
	function onPagePaste( event ) {
		if ( ours.has( event ) || ! event.clipboardData ) {
			return;
		}
		const target = event.target && event.target.nodeType === 1 ? event.target : null;
		if ( ! target ) {
			return;
		}
		if ( target.id === 'title' ) {
			onTitlePaste( event, target );
			return;
		}
		if ( target.matches( 'textarea.wp-editor-area' ) ) {
			onTextPaste( event, target );
			return;
		}
		const field = fields && fields.fieldOf( target, '.wp-editor-wrap, #shpc-dialog' );
		if ( field ) {
			fields.onPaste( event, field );
		}
	}

	document.addEventListener( 'paste', onPagePaste, true );

	if ( window.QTags ) {
		window.QTags.addButton(
			'shpc_k2u',
			__( 'Kruti → Unicode', DOMAIN ),
			function ( button, area ) {
				quicktag( area );
			},
			'',
			'',
			__( 'Convert Kruti Dev text to Unicode Hindi: the selection, or every paragraph that looks like Kruti Dev', DOMAIN ),
			200
		);
	}

	window.shpcClassic = { attach, openDialog, convertSource };
}( window.wp, window.shpcConverter, window.shpcPasteHtml, window.shpcFields, window.shpcSettings ) );
