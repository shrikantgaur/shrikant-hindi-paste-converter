/**
 * Tools → Hindi Converter: both directions, Copy, Clear, "Report a wrong
 * conversion". Everything runs in the browser.
 *
 * When text is pasted from Word or Google Docs into the empty box, the font
 * names in the copied HTML say which parts are Kruti Dev, so English words
 * in the same text stay as they are.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, shared, settings ) {
	'use strict';

	const root = document.querySelector( '.shpc-tools' );
	if ( ! wp || ! converter || ! root ) {
		return;
	}

	const { __, _n, sprintf } = wp.i18n;
	const opts = settings || {};
	const CONVERT = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep', keepEnglish: true };
	const DOMAIN = 'shrikant-hindi-paste-converter';
	const FORUM = 'https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/';

	const input = document.getElementById( 'shpc-input' );
	const output = document.getElementById( 'shpc-output' );
	const count = document.getElementById( 'shpc-count' );
	const missingP = document.getElementById( 'shpc-missing' );
	const status = document.getElementById( 'shpc-status' );
	const tabs = root.querySelectorAll( '.shpc-tools__tabs button' );
	const hint = document.getElementById( 'shpc-hint' );
	const copyBtn = document.getElementById( 'shpc-copy' );
	const labels = root.querySelectorAll( '.shpc-tools__label' );

	let dir = 'k2u';
	// Output worked out from the pasted HTML (font names known), valid while
	// the box still holds exactly what was pasted.
	let fromHtml = null;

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
	 * Work out the output and the small texts.
	 *
	 * @return {void}
	 */
	function update() {
		const k = dir === 'k2u';
		const missing = [];
		if ( k ) {
			output.value = fromHtml && fromHtml.input === input.value ? fromHtml.output : converter.krutiToUnicode( input.value, CONVERT );
		} else {
			const r = converter.toKruti( input.value );
			output.value = r.text;
			r.missing.forEach( ( m ) => missing.push( m ) );
		}
		const paras = input.value.split( /\n/ ).filter( ( l ) => l.trim() ).length;
		count.textContent = paras
			? sprintf(
				/* translators: %d: number of paragraphs. */
				_n( '%d paragraph', '%d paragraphs', paras, DOMAIN ),
				paras
			)
			: '';
		copyBtn.disabled = ! output.value;
		missingP.textContent = missingMessage( missing );
		missingP.hidden = ! missing.length;
		output.classList.toggle( 'is-hindi', k );
		input.classList.toggle( 'is-hindi', ! k );
	}

	/**
	 * Switch direction; the result moves to the input, so a text can be
	 * checked both ways.
	 *
	 * @param {string} next 'k2u' or 'u2k'.
	 * @return {void}
	 */
	function setDir( next ) {
		if ( next === dir ) {
			return;
		}
		input.value = output.value;
		fromHtml = null;
		dir = next;
		tabs.forEach( function ( t ) {
			const on = t.dataset.dir === dir;
			t.classList.toggle( 'is-active', on );
			t.setAttribute( 'aria-pressed', String( on ) );
		} );
		labels.forEach( function ( l ) {
			l.textContent = l.dataset[ dir ];
		} );
		hint.textContent = hint.dataset[ dir ];
		input.placeholder = input.dataset[ dir ];
		status.textContent = '';
		update();
	}

	/**
	 * Copy text to the clipboard (the old way first; it works everywhere
	 * inside a click).
	 *
	 * @param {string} text Text.
	 * @return {void}
	 */
	function copy( text ) {
		const area = document.createElement( 'textarea' );
		area.value = text;
		area.setAttribute( 'readonly', '' );
		area.style.position = 'fixed';
		area.style.top = '0';
		area.style.opacity = '0';
		document.body.appendChild( area );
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
	 * Show a status line (also read out by screen readers).
	 *
	 * @param {string} text Text.
	 * @return {void}
	 */
	function say( text ) {
		status.textContent = text;
	}

	tabs.forEach( ( t ) => t.addEventListener( 'click', () => setDir( t.dataset.dir ) ) );
	document.getElementById( 'shpc-swap' ).addEventListener( 'click', () => setDir( dir === 'k2u' ? 'u2k' : 'k2u' ) );

	input.addEventListener( 'input', function () {
		status.textContent = '';
		update();
	} );

	input.addEventListener( 'paste', function ( event ) {
		fromHtml = null;
		if ( dir !== 'k2u' || input.value !== '' || ! event.clipboardData || ! shared ) {
			return;
		}
		const html = event.clipboardData.getData( 'text/html' );
		const result = html ? shared.convertHtml( html, CONVERT ) : null;
		if ( ! result ) {
			return;
		}
		if ( ! result.converted && result.unsupported.length ) {
			say(
				sprintf(
					/* translators: %s: font name, e.g. Chanakya. */
					__( 'This text is in the %s font, which is not supported yet. It is converted as if it were Kruti Dev and will not be right.', DOMAIN ),
					result.unsupported.join( ', ' )
				)
			);
			return;
		}
		if ( result.converted ) {
			// After the browser has put the plain text in the box.
			window.setTimeout( function () {
				fromHtml = { input: input.value, output: result.plain };
				update();
			}, 0 );
		}
	} );

	document.getElementById( 'shpc-clear' ).addEventListener( 'click', function () {
		input.value = '';
		fromHtml = null;
		status.textContent = '';
		update();
		input.focus();
	} );

	document.getElementById( 'shpc-copy' ).addEventListener( 'click', function () {
		if ( output.value ) {
			copy( output.value );
			say( __( 'Copied.', DOMAIN ) );
		}
	} );

	document.getElementById( 'shpc-report' ).addEventListener( 'click', function () {
		if ( ! input.value.trim() ) {
			say( __( 'Paste the text that came out wrong first.', DOMAIN ) );
			return;
		}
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
			].join( '\n' )
		);
		say( __( 'Copied the text, the result and the plugin version. Paste it into a new topic on the support forum and write the right text: ', DOMAIN ) );
		const link = document.createElement( 'a' );
		link.href = FORUM;
		link.target = '_blank';
		link.rel = 'noopener noreferrer';
		link.textContent = __( 'Support forum', DOMAIN );
		status.appendChild( link );
	} );

	// The SK ePaper Manager note: WordPress adds the × button; remember the choice.
	const note = root.querySelector( '.shpc-epaper-note' );
	if ( note && window.ajaxurl ) {
		note.addEventListener( 'click', function ( event ) {
			if ( ! event.target.closest( '.notice-dismiss' ) ) {
				return;
			}
			const body = new window.URLSearchParams( { action: note.dataset.action, _ajax_nonce: note.dataset.nonce } );
			window.fetch( window.ajaxurl, { method: 'POST', credentials: 'same-origin', body } ).catch( function () {} );
		} );
	}

	update();
}( window.wp, window.shpcConverter, window.shpcPasteHtml, window.shpcSettings ) );
