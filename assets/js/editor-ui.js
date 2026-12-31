/**
 * Block editor: the toolbar items and the Hindi Converter popup.
 *
 * Toolbar ▾ menu: "Kruti Dev → Unicode" and "Unicode → Kruti Dev", for the
 * selected text, or the whole block when nothing is selected.
 * Editor ⋮ menu: "Hindi Converter" opens a popup with both directions,
 * Copy, "Insert into post" and "Report a wrong conversion". WordPress 7.2
 * moved plugin items into ⋮ → Panels, so the popup can also be opened from
 * the toolbar ▾ menu and the command palette (Ctrl+K).
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( wp, converter, settings, editor ) {
	'use strict';

	if ( ! wp || ! converter || ! editor ) {
		return;
	}

	const { __, _n, sprintf } = wp.i18n;
	const { select, dispatch } = wp.data;
	const { createElement: el, Fragment, useState } = wp.element;
	const { Button, Modal, ExternalLink } = wp.components;
	const opts = settings || {};
	const CONVERT = { digits: opts.digits === 'devanagari' ? 'devanagari' : 'keep', keepEnglish: true };
	const DOMAIN = 'shrikant-hindi-paste-converter';
	const FORUM = 'https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/';

	const icon = el( 'span', { className: 'shpc-icon', 'aria-hidden': 'true' }, 'क' );
	const OPEN_EVENT = 'shpc-open-converter';

	/**
	 * Open the Hindi Converter popup.
	 *
	 * @return {void}
	 */
	function openConverter() {
		window.dispatchEvent( new window.CustomEvent( OPEN_EVENT ) );
	}

	/**
	 * Unicode → Kruti Dev for a text, counting characters with no Kruti Dev form.
	 *
	 * @param {string} text  Unicode text.
	 * @param {Array}  found Missing characters are added here.
	 * @return {string} Kruti Dev text.
	 */
	function toKruti( text, found ) {
		const result = converter.toKruti( text );
		result.missing.forEach( ( m ) => found.push( m ) );
		return result.text;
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

	/*
	 * Toolbar items.
	 */

	/**
	 * Convert the selected part of a rich-text value, or all of it.
	 *
	 * @param {Object}   value Rich-text value.
	 * @param {Function} fn    Text → text.
	 * @return {Object} New value.
	 */
	function convertValue( value, fn ) {
		const rt = wp.richText;
		let start = value.start;
		let end = value.end;
		if ( start === undefined || start === end ) {
			start = 0;
			end = value.text.length;
		}
		const html = rt.toHTMLString( { value: rt.slice( value, start, end ) } );
		const out = editor.convertTextNodes( html, fn );
		return rt.insert( value, rt.create( { html: out } ), start, end );
	}

	/**
	 * A toolbar item.
	 *
	 * @param {string}   name  Format name.
	 * @param {string}   title Menu label.
	 * @param {Function} run   ( value ) → new value.
	 * @return {void}
	 */
	function registerItem( name, title, run ) {
		wp.richText.registerFormatType( name, {
			title,
			tagName: 'span',
			className: name.replace( '/', '-' ),
			edit( props ) {
				return el( wp.blockEditor.RichTextToolbarButton, {
					icon,
					title,
					onClick() {
						props.onChange( run( props.value ) );
					},
				} );
			},
		} );
	}

	registerItem( 'shpc/kruti-to-unicode', __( 'Kruti Dev → Unicode', DOMAIN ), function ( value ) {
		return convertValue( value, ( t ) => converter.krutiToUnicode( t, CONVERT ) );
	} );

	registerItem( 'shpc/unicode-to-kruti', __( 'Unicode → Kruti Dev', DOMAIN ), function ( value ) {
		const missing = [];
		const next = convertValue( value, ( t ) => toKruti( t, missing ) );
		if ( missing.length ) {
			dispatch( 'core/notices' ).createNotice( 'warning', missingMessage( missing ), {
				type: 'snackbar',
				id: 'shpc-missing',
			} );
		}
		return next;
	} );

	wp.richText.registerFormatType( 'shpc/open-converter', {
		title: __( 'Open Hindi Converter…', DOMAIN ),
		tagName: 'span',
		className: 'shpc-open-converter',
		edit() {
			return el( wp.blockEditor.RichTextToolbarButton, {
				icon,
				title: __( 'Open Hindi Converter…', DOMAIN ),
				onClick: openConverter,
			} );
		},
	} );

	/*
	 * Hindi Converter popup.
	 */

	/**
	 * Copy text to the clipboard.
	 * The old way first: it works inside the click everywhere, also where the
	 * Clipboard API is blocked (wp-admin inside an iframe).
	 *
	 * @param {string} text Text.
	 * @return {Promise} Resolves when copied.
	 */
	function copy( text ) {
		const area = document.createElement( 'textarea' );
		area.value = text;
		area.setAttribute( 'readonly', '' );
		area.style.position = 'fixed';
		area.style.top = '0';
		area.style.opacity = '0';
		const back = document.activeElement;
		( document.querySelector( '.shpc-modal' ) || document.body ).appendChild( area );
		area.select();
		let done = false;
		try {
			done = document.execCommand( 'copy' );
		} catch ( e ) {
			done = false;
		}
		area.remove();
		if ( back && back.focus ) {
			back.focus();
		}
		if ( done || ! window.navigator.clipboard ) {
			return Promise.resolve();
		}
		return window.navigator.clipboard.writeText( text ).catch( function () {} );
	}

	/**
	 * Paragraph blocks from plain text: blank lines split paragraphs.
	 *
	 * @param {string} text Text.
	 * @return {Array} Blocks.
	 */
	function paragraphs( text ) {
		const esc = ( t ) => t.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' );
		return text
			.split( /\n\s*\n/ )
			.map( ( p ) => p.trim() )
			.filter( Boolean )
			.map( ( p ) => wp.blocks.createBlock( 'core/paragraph', { content: esc( p ).replace( /\n/g, '<br>' ) } ) );
	}

	/**
	 * Insert blocks after the selected block, or at the end of the post.
	 *
	 * @param {Array} blocks Blocks.
	 * @return {void}
	 */
	function insertAfterSelection( blocks ) {
		const be = select( 'core/block-editor' );
		const selected = be.getSelectedBlockClientId() || be.getBlockSelectionEnd();
		if ( selected ) {
			const rootId = be.getBlockRootClientId( selected );
			dispatch( 'core/block-editor' ).insertBlocks( blocks, be.getBlockIndex( selected, rootId ) + 1, rootId || undefined );
		} else {
			dispatch( 'core/block-editor' ).insertBlocks( blocks );
		}
	}

	/**
	 * The popup.
	 *
	 * @param {Object} props { onClose }.
	 * @return {Object} Element.
	 */
	function ConverterModal( props ) {
		const [ dir, setDir ] = useState( 'k2u' );
		const [ input, setInput ] = useState( '' );
		const [ status, setStatus ] = useState( '' );
		const missing = [];
		const output = dir === 'k2u' ? converter.krutiToUnicode( input, CONVERT ) : toKruti( input, missing );
		const k2u = dir === 'k2u';
		const hasSelection = !! select( 'core/block-editor' ).getSelectedBlockClientId();

		const switchTo = function ( value ) {
			if ( dir === value ) {
				return;
			}
			// Carry the result over, so a text can be checked both ways.
			setDir( value );
			setInput( output );
			setStatus( '' );
		};
		const tab = ( value, label ) =>
			el(
				'button',
				{
					type: 'button',
					className: 'shpc-tools__tab' + ( dir === value ? ' is-active' : '' ),
					'aria-pressed': dir === value,
					onClick: () => switchTo( value ),
				},
				label
			);

		const report = function () {
			const text = [
				'Shrikant Hindi Paste Converter ' + converter.version,
				k2u ? 'Kruti Dev → Unicode' : 'Unicode → Kruti Dev',
				'',
				'Input:',
				input,
				'',
				'Output:',
				output,
				'',
				'Expected (the right text):',
				'',
			].join( '\n' );
			copy( text ).then( () => setStatus( 'report' ) );
		};

		const paras = input.split( /\n/ ).filter( ( l ) => l.trim() ).length;
		const inLabel = k2u ? __( 'Kruti Dev text', DOMAIN ) : __( 'Unicode Hindi', DOMAIN );
		const outLabel = k2u ? __( 'Unicode Hindi', DOMAIN ) : __( 'Kruti Dev text', DOMAIN );

		return el(
			Modal,
			{
				title: __( 'Hindi Converter', DOMAIN ),
				onRequestClose: props.onClose,
				className: 'shpc-modal',
			},
			el(
				'div',
				{ className: 'shpc-conv' },
				el(
					'div',
					{ className: 'shpc-tools__bar' },
					el( 'div', { className: 'shpc-tools__tabs', role: 'group', 'aria-label': __( 'Direction', DOMAIN ) }, tab( 'k2u', __( 'Kruti Dev → Unicode', DOMAIN ) ), tab( 'u2k', __( 'Unicode → Kruti Dev', DOMAIN ) ) ),
					el(
						'p',
						{ className: 'shpc-tools__hint' },
						k2u
							? __( 'For the website: text typed in Kruti Dev becomes Unicode Hindi that Google and your readers can read.', DOMAIN )
							: __( 'For the print desk: copy the result into a document set in the Kruti Dev 010 font.', DOMAIN )
					)
				),
				el(
					'div',
					{ className: 'shpc-tools__panes' },
					el(
						'section',
						{ className: 'shpc-card' },
						el(
							'div',
							{ className: 'shpc-card__head' },
							el( 'label', { className: 'shpc-tools__label', htmlFor: 'shpc-modal-input' }, inLabel ),
							el(
								Button,
								{
									variant: 'link',
									disabled: ! input,
									onClick() {
										setInput( '' );
										setStatus( '' );
									},
								},
								__( 'Clear', DOMAIN )
							)
						),
						el( 'textarea', {
							id: 'shpc-modal-input',
							className: 'shpc-card__text' + ( k2u ? '' : ' is-hindi' ),
							rows: 6,
							spellCheck: false,
							value: input,
							placeholder: __( 'Paste from Word, WhatsApp or anywhere', DOMAIN ) + '\n\n' + ( k2u ? "fnYyh esa ckfj'k" : 'दिल्ली में बारिश' ),
							onChange( e ) {
								setInput( e.target.value );
								setStatus( '' );
							},
						} ),
						el(
							'div',
							{ className: 'shpc-card__foot' },
							paras
								? sprintf(
									/* translators: %d: number of paragraphs. */
									_n( '%d paragraph', '%d paragraphs', paras, DOMAIN ),
									paras
								)
								: ''
						)
					),
					el(
						'button',
						{
							type: 'button',
							className: 'shpc-tools__swap',
							title: __( 'Swap: convert the result back', DOMAIN ),
							'aria-label': __( 'Swap: convert the result back', DOMAIN ),
							onClick: () => switchTo( k2u ? 'u2k' : 'k2u' ),
						},
						'⇄'
					),
					el(
						'section',
						{ className: 'shpc-card shpc-card--result' },
						el(
							'div',
							{ className: 'shpc-card__head' },
							el( 'label', { className: 'shpc-tools__label', htmlFor: 'shpc-modal-output' }, outLabel ),
							el(
								Button,
								{
									variant: 'secondary',
									size: 'compact',
									disabled: ! output.trim(),
									onClick: () => copy( output ).then( () => setStatus( 'copied' ) ),
								},
								__( 'Copy', DOMAIN )
							)
						),
						el( 'textarea', {
							id: 'shpc-modal-output',
							className: 'shpc-card__text' + ( k2u ? ' is-hindi' : '' ),
							rows: 6,
							readOnly: true,
							value: output,
							placeholder: __( 'The result appears here as you type.', DOMAIN ),
						} ),
						el(
							'div',
							{ className: 'shpc-card__foot' },
							missing.length > 0 && el( 'span', { className: 'shpc-tools__missing shpc-modal__missing' }, missingMessage( missing ) ),
							status === 'copied' && el( 'span', { className: 'shpc-modal__status', role: 'status' }, __( 'Copied.', DOMAIN ) ),
							status === 'report' &&
								el(
									'span',
									{ className: 'shpc-modal__status', role: 'status' },
									__( 'Copied the text, the result and the plugin version. Paste it into a new topic on the support forum and write the right text: ', DOMAIN ),
									el( ExternalLink, { href: FORUM }, __( 'Support forum', DOMAIN ) )
								)
						)
					)
				),
				el(
					'div',
					{ className: 'shpc-conv__foot' },
					el(
						Button,
						{
							variant: 'link',
							disabled: ! input.trim(),
							onClick: report,
							className: 'shpc-conv__report',
						},
						__( 'Report a wrong conversion', DOMAIN )
					),
					k2u && el( 'span', { className: 'shpc-conv__where' }, hasSelection ? __( 'Goes after the selected block.', DOMAIN ) : __( 'Goes at the end of the post.', DOMAIN ) ),
					k2u &&
						el(
							Button,
							{
								variant: 'primary',
								disabled: ! output.trim(),
								onClick() {
									insertAfterSelection( paragraphs( output ) );
									props.onClose();
								},
							},
							__( 'Insert into post', DOMAIN )
						)
				)
			)
		);
	}

	const MoreMenuItem = ( wp.editor && wp.editor.PluginMoreMenuItem ) || ( wp.editPost && wp.editPost.PluginMoreMenuItem );

	wp.plugins.registerPlugin( 'shrikant-hindi-paste-converter', {
		render() {
			const [ open, setOpen ] = useState( false );
			wp.element.useEffect( function () {
				const show = () => setOpen( true );
				window.addEventListener( OPEN_EVENT, show );
				return () => window.removeEventListener( OPEN_EVENT, show );
			}, [] );
			if ( wp.commands && wp.commands.useCommand ) {
				wp.commands.useCommand( {
					name: 'shrikant-hindi-paste-converter/open',
					label: __( 'Hindi Converter (Kruti Dev ↔ Unicode)', DOMAIN ),
					icon,
					callback( { close } ) {
						close();
						setOpen( true );
					},
				} );
			}
			return el(
				Fragment,
				null,
				MoreMenuItem && el( MoreMenuItem, { icon, onClick: () => setOpen( true ) }, __( 'Hindi Converter', DOMAIN ) ),
				open && el( ConverterModal, { onClose: () => setOpen( false ) } )
			);
		},
	} );
}( window.wp, window.shpcConverter, window.shpcSettings, window.shpcEditor ) );
