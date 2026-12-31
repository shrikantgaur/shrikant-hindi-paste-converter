/**
 * Plain fields on the post screen, in both editors: excerpt, tags, media
 * caption and alt text, SEO plugins' fields, any text field or textarea.
 *
 * They are never changed silently. After a paste that is (or looks like)
 * Kruti Dev, a small card next to the field offers "Convert"; only the
 * pasted part of the field is converted.
 *
 * Plain DOM, no React, so the Classic Editor screen can use it too.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, shared, settings ) {
	'use strict';

	if ( ! wp || ! converter || ! shared ) {
		return;
	}

	const { __ } = wp.i18n;
	const opts = settings || {};
	const CONVERT = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep', keepEnglish: true };
	const DOMAIN = 'shrikant-hindi-paste-converter';

	/*
	 * Yoast SEO's title and description fields are Draft.js editors: they
	 * ignore the browser's editing commands, so they are read and written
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
	 * Yoast's data store, if Yoast is active.
	 *
	 * @return {Object|null} Selectors.
	 */
	function yoastStore() {
		return wp.data && wp.data.select( 'yoast-seo/editor' ) ? wp.data.select( 'yoast-seo/editor' ) : null;
	}

	/**
	 * The Yoast field description for an element, if it is one.
	 *
	 * @param {Element} field Element.
	 * @return {Object|null} Entry of YOAST_FIELDS.
	 */
	function yoastField( field ) {
		const store = yoastStore();
		if ( ! store || ! field.id ) {
			return null;
		}
		const entry = YOAST_FIELDS.find( ( f ) => f.id.test( field.id ) );
		return entry && typeof store[ entry.get ] === 'function' ? entry : null;
	}

	/**
	 * Replace the pasted Kruti Dev text in a Yoast field's stored value.
	 *
	 * @param {Object} entry From yoastField().
	 * @param {string} kruti Pasted Kruti Dev text.
	 * @param {string} uni   Its Unicode form.
	 * @return {boolean} Whether it was replaced.
	 */
	function convertYoast( entry, kruti, uni ) {
		const value = String( yoastStore()[ entry.get ]() || '' );
		const at = value.lastIndexOf( kruti );
		if ( at === -1 ) {
			return false;
		}
		const actions = wp.data.dispatch( 'yoast-seo/editor' );
		const [ action, arg ] = entry.set( value.slice( 0, at ) + uni + value.slice( at + kruti.length ) );
		if ( typeof actions[ action ] !== 'function' ) {
			return false;
		}
		actions[ action ]( arg );
		return true;
	}

	/**
	 * The plain field a paste went into, if it is one this script looks after.
	 *
	 * @param {Element} target  Paste target.
	 * @param {string}  exclude Selector of places the editor handles itself.
	 * @return {Element|null} Field.
	 */
	function fieldOf( target, exclude ) {
		if ( ( exclude && target.closest( exclude ) ) || target.closest( 'pre, code, .shpc-modal, .shpc-dialog' ) ) {
			return null;
		}
		const input = target.closest( 'textarea, input' );
		if ( input ) {
			const type = ( input.getAttribute( 'type' ) || 'text' ).toLowerCase();
			return ! input.readOnly && ( input.tagName === 'TEXTAREA' || type === 'text' || type === 'search' ) ? input : null;
		}
		const editable = target.closest( '[contenteditable="true"]' );
		if ( ! editable || editable.ownerDocument !== document ) {
			return null;
		}
		// Draft.js fields can only be changed through their own data; only
		// the ones we know how to change (Yoast SEO) get the button.
		return ! editable.classList.contains( 'public-DraftEditor-content' ) || yoastField( editable ) ? editable : null;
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
	 * Where two texts differ: the part of `after` that is new.
	 *
	 * @param {string} before Text before.
	 * @param {string} after  Text after.
	 * @return {{start: number, end: number}} Range in `after`.
	 */
	function changedRange( before, after ) {
		let p = 0;
		while ( p < before.length && p < after.length && before[ p ] === after[ p ] ) {
			p++;
		}
		let s = 0;
		while ( s < before.length - p && s < after.length - p && before[ before.length - 1 - s ] === after[ after.length - 1 - s ] ) {
			s++;
		}
		return { start: p, end: after.length - s };
	}

	/**
	 * Replace characters start…end of a field with text, as a normal edit.
	 *
	 * @param {Element} field Field.
	 * @param {number}  start Start offset.
	 * @param {number}  end   End offset.
	 * @param {string}  text  New text.
	 * @return {void}
	 */
	function replaceRange( field, start, end, text ) {
		// insertText goes through the browser's editing, so React, Backbone
		// (media modal) and Ctrl+Z all see a normal edit.
		field.focus();
		selectRange( field, start, end );
		field.ownerDocument.execCommand( 'insertText', false, text );
		field.dispatchEvent( new window.Event( 'change', { bubbles: true } ) );
	}

	/*
	 * The card.
	 */

	let hideCard = null;

	/**
	 * Show the card next to a field. Only one card at a time.
	 *
	 * @param {Element}  field     Field.
	 * @param {string}   message   Text on the card.
	 * @param {Function} onConvert Called when Convert is pressed.
	 * @return {void}
	 */
	function showCard( field, message, onConvert ) {
		if ( hideCard ) {
			hideCard();
		}
		const card = document.createElement( 'div' );
		card.className = 'shpc-field';
		card.setAttribute( 'role', 'group' );
		card.setAttribute( 'aria-label', message );
		const text = document.createElement( 'span' );
		text.textContent = message;
		const convert = document.createElement( 'button' );
		convert.type = 'button';
		convert.className = 'button button-primary button-small';
		convert.textContent = __( 'Convert', DOMAIN );
		const keep = document.createElement( 'button' );
		keep.type = 'button';
		keep.className = 'button button-small';
		keep.textContent = __( 'Keep as is', DOMAIN );
		card.append( text, convert, keep );
		document.body.appendChild( card );

		const place = function () {
			if ( ! field.isConnected ) {
				close();
				return;
			}
			const r = field.getBoundingClientRect();
			card.style.top = Math.round( r.bottom + 6 ) + 'px';
			card.style.left = Math.round( Math.max( 8, Math.min( r.right, window.innerWidth - 8 ) - card.offsetWidth ) ) + 'px';
		};
		// A press on the card belongs to the field: other "click outside"
		// handlers must not see it (WordPress 7.2's tag field empties itself
		// on one), and the field keeps the focus.
		const guard = function ( e ) {
			if ( card.contains( e.target ) ) {
				e.stopPropagation();
				e.preventDefault();
			}
		};
		const outside = function ( e ) {
			if ( e.target !== field && ! field.contains( e.target ) && ! card.contains( e.target ) ) {
				close();
			}
		};
		const onKey = function ( e ) {
			if ( e.key === 'Escape' ) {
				close();
			}
		};
		const close = function () {
			card.remove();
			field.removeEventListener( 'input', close );
			document.removeEventListener( 'mousedown', outside, true );
			document.removeEventListener( 'keydown', onKey, true );
			window.removeEventListener( 'pointerdown', guard, true );
			window.removeEventListener( 'mousedown', guard, true );
			window.removeEventListener( 'scroll', place, true );
			window.removeEventListener( 'resize', place );
			hideCard = null;
		};
		convert.addEventListener( 'click', function () {
			close();
			onConvert();
		} );
		keep.addEventListener( 'click', close );
		field.addEventListener( 'input', close );
		document.addEventListener( 'mousedown', outside, true );
		document.addEventListener( 'keydown', onKey, true );
		window.addEventListener( 'pointerdown', guard, true );
		window.addEventListener( 'mousedown', guard, true );
		window.addEventListener( 'scroll', place, true );
		window.addEventListener( 'resize', place );
		hideCard = close;
		place();
	}

	/**
	 * Paste into a plain field: never change it silently, offer a button.
	 *
	 * @param {ClipboardEvent} event       Paste event.
	 * @param {Element}        field       Field.
	 * @param {Function}       [converted] Called after Convert changed the field.
	 * @return {void}
	 */
	function onPaste( event, field, converted ) {
		const found = shared.inspect( event.clipboardData, CONVERT );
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
			const range = changedRange( before, after );
			showCard(
				field,
				found.kind === 'font' ? __( 'This is Kruti Dev text.', DOMAIN ) : __( 'This looks like Kruti Dev text.', DOMAIN ),
				function () {
					if ( fieldText( field ) !== after ) {
						return;
					}
					const middle = after.slice( range.start, range.end );
					const text = converter.krutiToUnicode( middle, CONVERT );
					const yoast = yoastField( field );
					if ( yoast && convertYoast( yoast, middle, text ) ) {
						return;
					}
					replaceRange( field, range.start, range.end, text );
					if ( converted ) {
						converted();
					}
				}
			);
		}, 0 );
	}

	window.shpcFields = { fieldOf, onPaste, changedRange, replaceRange, fieldText, hide: () => hideCard && hideCard() };
}( window.wp, window.shpcConverter, window.shpcPasteHtml, window.shpcSettings ) );
