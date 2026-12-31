// Day 4 check: plain-text ask card, other fields (excerpt, tags, media alt/caption), toolbar items, the Hindi Converter popup.
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip WPV=7.2 PHPV=8.3 NODE_PATH=node_modules node tests/paste/editor-ui.js
// The zip must contain the shrikant-hindi-paste-converter folder (without tests/).
// Day 4: plain-text ask, fields, toolbar items, ⋮ popup, in WordPress Playground.
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const steps = [
	{ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true } },
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close();" },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; require_once ABSPATH . 'wp-admin/includes/image.php'; $u = wp_upload_dir(); file_put_contents( $u['path'] . '/dot.png', base64_decode( '" + PNG + "' ) ); $id = wp_insert_attachment( array( 'post_title' => 'dot', 'post_mime_type' => 'image/png', 'post_status' => 'inherit' ), $u['path'] . '/dot.png' ); update_option( 'shpc_test_att', $id ); update_user_meta( 1, 'wp_persisted_preferences', array( 'core/edit-post' => array( 'welcomeGuide' => false ), 'core' => array( 'welcomeGuide' => false ), '_modified' => '2026-01-01T00:00:00.000Z' ) );" },
];
const blueprint = { landingPage: '/wp-admin/', preferredVersions: { php: process.env.PHPV || '8.3', wp: process.env.WPV || 'latest' }, login: true, steps };
const KRUTI = "ekSle foHkkx ds vuqlkj vxys 48 ?kaVksa esa gYdh ckfj'k gks ldrh gSA";
const UNI = 'मौसम विभाग के अनुसार अगले 48 घंटों में हल्की बारिश हो सकती है।';
let fails = 0;
const check = ( label, ok, extra ) => { if ( ! ok ) fails++; console.log( ( ok ? '  ok   ' : '  FAIL ' ) + label + ( extra ? '  → ' + extra : '' ) ); };

( async () => {
	const browser = await chromium.launch( { channel: process.env.CHANNEL } );
	const page = await ( await browser.newContext( { viewport: { width: 1400, height: 1000 } } ) ).newPage();
	const jsErr = [];
	page.on( 'pageerror', ( e ) => jsErr.push( e.message ) );
	page.on( 'console', ( m ) => m.type() === 'error' && ! /favicon|Failed to load|ERR_|Permissions policy violation/.test( m.text() ) && jsErr.push( m.text().slice( 0, 300 ) ) );
	await page.goto( 'https://playground.wordpress.net/?mode=seamless#' + encodeURIComponent( JSON.stringify( blueprint ) ), { timeout: 120000 } );
	let wp;
	for ( let i = 0; i < 300 && ! wp; i++ ) {
		wp = page.frames().find( ( f ) => /\/scope:[^/]+\/wp-admin\//.test( f.url() ) );
		if ( ! wp ) await page.waitForTimeout( 500 );
	}
	const base = wp.url().replace( /\/wp-admin\/.*$/, '' );
	await wp.goto( base + '/wp-admin/post-new.php' );
	await wp.waitForFunction( () => window.wp && wp.data && wp.data.select( 'core/editor' ).getCurrentPostId() && window.shpcEditor, null, { timeout: 120000 } );
	await page.waitForTimeout( 2000 );
	const ver = await wp.evaluate( () => ( document.body.className.match( /branch-[0-9-]+/ ) || [ '?' ] )[ 0 ] + ' php ' + ( document.body.className.match( /php-[0-9-]+/ ) || [ '' ] )[ 0 ] );
	console.log( 'WordPress', ( ver || '' ).trim() );

	// Helpers inside the page.
	await wp.evaluate( () => {
		const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );
		const canvasDoc = () => { const f = document.querySelector( 'iframe[name="editor-canvas"]' ); return f ? f.contentDocument : document; };
		const strip = ( h ) => h.replace( /<!--[^>]*-->/g, '' ).replace( /\s*\n\s*/g, ' ' ).trim();
		window.T = {
			sleep, canvasDoc,
			content: () => strip( wp.data.select( 'core/editor' ).getEditedPostContent() ),
			reset( html ) {
				const blocks = html ? wp.blocks.parse( html ) : [ wp.blocks.createBlock( 'core/paragraph' ) ];
				wp.data.dispatch( 'core/editor' ).resetEditorBlocks( blocks );
				return blocks;
			},
			// Paste into a paragraph: caret at `at` characters (default: end).
			async pasteBlock( clientId, data, at ) {
				const sel = wp.data.dispatch( 'core/block-editor' );
				const block = wp.data.select( 'core/block-editor' ).getBlock( clientId );
				const len = ( block.attributes.content || '' ).toString().replace( /<[^>]+>/g, '' ).length;
				const off = at === undefined ? len : at;
				sel.selectionChange( clientId, 'content', off, off );
				await sleep( 300 );
				const doc = canvasDoc();
				let el = doc.querySelector( `[data-block="${ clientId }"]` );
				el = el.isContentEditable ? el : el.querySelector( '[contenteditable="true"]' );
				el.focus();
				await sleep( 100 );
				return T.fire( el, data );
			},
			fire( el, data ) {
				const win = el.ownerDocument.defaultView;
				const dt = new win.DataTransfer();
				Object.keys( data ).forEach( ( k ) => dt.setData( k, data[ k ] ) );
				const ev = new win.ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
				el.dispatchEvent( ev );
				return ev.defaultPrevented;
			},
			// Paste into a plain field the way a browser does.
			async pasteField( el, text ) {
				el.focus();
				if ( 'setSelectionRange' in el ) el.setSelectionRange( el.value.length, el.value.length );
				if ( ! T.fire( el, { 'text/plain': text } ) ) el.ownerDocument.execCommand( 'insertText', false, text );
				await sleep( 400 );
				return !! document.querySelector( '.shpc-field' );
			},
			ask: () => document.querySelector( '.shpc-ask' ),
			notices: () => wp.data.select( 'core/notices' ).getNotices().map( ( n ) => n.id ),
			clear: () => wp.data.select( 'core/notices' ).getNotices().forEach( ( n ) => wp.data.dispatch( 'core/notices' ).removeNotice( n.id ) ),
			clickText( root, sel, re ) {
				const b = Array.from( root.querySelectorAll( sel ) ).find( ( x ) => re.test( x.textContent ) );
				if ( b ) {
					// Like a real click: mousedown, mouseup, click.
					const opt = { bubbles: true, cancelable: true, view: window };
					b.dispatchEvent( new PointerEvent( 'pointerdown', opt ) );
					b.dispatchEvent( new MouseEvent( 'mousedown', opt ) );
					b.dispatchEvent( new MouseEvent( 'mouseup', opt ) );
					b.click();
				}
				return !! b;
			},
		};
	} );

	console.log( '\n# Plain text (WhatsApp, Notepad)' );
	let r = await wp.evaluate( async ( K ) => {
		const [ b ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': K } );
		await T.sleep( 600 );
		const card = T.ask();
		return { card: !! card, text: card && card.textContent, content: T.content() };
	}, KRUTI );
	check( 'pasted as it is', r.content.includes( 'ekSle foHkkx' ), r.content );
	check( 'card asks under the block', r.card && /looks like Kruti Dev/.test( r.text ) && r.text.includes( 'मौसम विभाग' ), r.text );
	r = await wp.evaluate( async () => {
		T.clickText( T.ask(), 'button', /^Convert$/ );
		await T.sleep( 800 );
		return { card: !! T.ask(), content: T.content(), notices: T.notices() };
	} );
	check( 'Convert → Unicode', r.content === '<p>' + UNI + '</p>', r.content );
	check( 'card gone, snackbar shown', ! r.card && r.notices.includes( 'shpc-converted' ), r.notices.join() );
	r = await wp.evaluate( async () => {
		wp.data.select( 'core/notices' ).getNotices().find( ( n ) => n.id === 'shpc-converted' ).actions[ 0 ].onClick();
		await T.sleep( 400 );
		T.clear();
		return T.content();
	} );
	check( 'Undo → back to the Kruti Dev text', r.includes( 'ekSle foHkkx' ), r );

	r = await wp.evaluate( async ( K ) => {
		const [ b ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': K } );
		await T.sleep( 600 );
		T.clickText( T.ask(), 'button', /Keep as is/ );
		await T.sleep( 300 );
		return { card: !! T.ask(), content: T.content() };
	}, KRUTI );
	check( 'Keep as is → unchanged, card gone', ! r.card && r.content.includes( 'ekSle foHkkx' ), r.content );

	r = await wp.evaluate( async ( K ) => {
		const [ b ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': K } );
		await T.sleep( 600 );
		const had = !! T.ask();
		wp.data.dispatch( 'core/block-editor' ).updateBlockAttributes( b.clientId, { content: 'typed something else' } );
		await T.sleep( 300 );
		return { had, card: !! T.ask() };
	}, KRUTI );
	check( 'card closes when the post is edited', r.had && ! r.card );

	r = await wp.evaluate( async ( K ) => {
		const blocks = T.reset( '<!-- wp:paragraph --><p>नई दिल्ली। राजधानी में बारिश।</p><!-- /wp:paragraph -->' );
		await T.sleep( 300 );
		// Two paragraphs pasted in the middle of a Unicode paragraph.
		await T.pasteBlock( blocks[ 0 ].clientId, { 'text/plain': K + '\n\n' + 'ty Hkjko' }, 10 );
		await T.sleep( 600 );
		const had = !! T.ask();
		T.clickText( T.ask(), 'button', /^Convert$/ );
		await T.sleep( 800 );
		T.clear();
		return { had, content: T.content() };
	}, KRUTI );
	check( 'paste inside a Unicode paragraph: only the pasted part converted', r.had && r.content.includes( 'नई दिल्ली।' ) && r.content.includes( UNI ) && r.content.includes( 'जल भराव' ) && r.content.includes( 'राजधानी में बारिश।' ) && ! /[a-z]{3}/.test( r.content.replace( /<[^>]+>/g, '' ) ), r.content );

	r = await wp.evaluate( async () => {
		const [ b ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': 'Police said three people were injured near the market.' } );
		await T.sleep( 600 );
		return { card: !! T.ask(), notices: T.notices() };
	} );
	check( 'English plain text: no card, no notice', ! r.card && ! r.notices.length );

	r = await wp.evaluate( async ( K ) => {
		const [ b ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': K } );
		await T.sleep( 600 );
		const card = T.ask();
		const box = card.querySelector( 'input[type=checkbox]' );
		box.click();
		await T.sleep( 200 );
		T.clickText( card, 'button', /^Convert$/ );
		await T.sleep( 800 );
		T.clear();
		const [ c ] = T.reset();
		await T.sleep( 300 );
		await T.pasteBlock( c.clientId, { 'text/plain': K } );
		await T.sleep( 800 );
		const out = { card: !! T.ask(), content: T.content(), pref: wp.data.select( 'core/preferences' ).get( 'shrikant-hindi-paste-converter', 'alwaysConvert' ) };
		wp.data.dispatch( 'core/preferences' ).set( 'shrikant-hindi-paste-converter', 'alwaysConvert', false );
		T.clear();
		return out;
	}, KRUTI );
	check( '"Always convert" → next paste converted without asking', r.pref === true && ! r.card && r.content === '<p>' + UNI + '</p>', r.content );

	r = await wp.evaluate( async () => {
		T.reset();
		wp.data.dispatch( 'core/editor' ).editPost( { title: '' } );
		await T.sleep( 300 );
		const t = T.canvasDoc().querySelector( '.editor-post-title__input, .wp-block-post-title' );
		t.focus();
		T.fire( t, { 'text/plain': "fnYyh esa ckfj'k ls ekSle lqgkuk" } );
		await T.sleep( 600 );
		const had = !! T.ask();
		T.clickText( T.ask(), 'button', /^Convert$/ );
		await T.sleep( 600 );
		T.clear();
		return { had, title: wp.data.select( 'core/editor' ).getEditedPostAttribute( 'title' ) };
	} );
	check( 'title: ask, then convert', r.had && r.title === 'दिल्ली में बारिश से मौसम सुहाना', r.title );

	console.log( '\n# Other fields' );
	r = await wp.evaluate( async ( K ) => {
		const ed = wp.data.select( 'core/editor' ).isEditorPanelOpened ? 'core/editor' : 'core/edit-post';
		wp.data.dispatch( 'core/edit-post' ).openGeneralSidebar( 'edit-post/document' );
		await T.sleep( 500 );
		[ 'post-excerpt', 'taxonomy-panel-post_tag' ].forEach( ( p ) => {
			if ( ! wp.data.select( ed ).isEditorPanelOpened( p ) ) wp.data.dispatch( ed ).toggleEditorPanelOpened( p );
		} );
		await T.sleep( 500 );
		let area = document.querySelector( '.editor-post-excerpt textarea, .editor-post-excerpt__textarea textarea, .components-popover textarea' );
		if ( ! area ) {
			const btn = document.querySelector( 'button[aria-label="Edit Excerpt"], button[aria-label="Edit excerpt"]' );
			if ( btn ) btn.click(); else T.clickText( document, 'button', /excerpt/i );
			await T.sleep( 600 );
			area = document.querySelector( '.editor-post-excerpt textarea, .editor-post-excerpt__textarea textarea, .components-popover textarea' );
		}
		if ( ! area ) return { err: 'no excerpt field; sidebar buttons: ' + Array.from( document.querySelectorAll( '.interface-complementary-area button, .editor-sidebar button' ) ).map( ( b ) => b.textContent.trim() || b.getAttribute( 'aria-label' ) ).filter( Boolean ).join( ' | ' ) + ' ; textareas: ' + document.querySelectorAll( 'textarea' ).length };
		const shown = await T.pasteField( area, K );
		const label = shown && document.querySelector( '.shpc-field' ).textContent;
		T.clickText( document.querySelector( '.shpc-field' ), 'button', /^Convert$/ );
		await T.sleep( 500 );
		return { shown, label, value: area.value, excerpt: wp.data.select( 'core/editor' ).getEditedPostAttribute( 'excerpt' ) };
	}, KRUTI );
	check( 'excerpt: button shown, not changed silently', r.shown && /looks like Kruti Dev/.test( r.label ), r.err || r.label );
	check( 'excerpt: Convert → Unicode saved in the post', r.excerpt === UNI, r.excerpt );
	r = await wp.evaluate( async () => {
		const area = document.querySelector( '.editor-post-excerpt textarea, .editor-post-excerpt__textarea textarea, .components-popover textarea' );
		const shown = await T.pasteField( area, ' Delhi police said.' );
		return { shown };
	} );
	check( 'excerpt: English paste → no button', ! r.shown );
	await page.keyboard.press( 'Escape' );
	await page.waitForTimeout( 300 );

	r = await wp.evaluate( async () => {
		if ( true ) {
			const tb = Array.from( document.querySelectorAll( 'button.components-panel__body-toggle' ) ).find( ( b ) => /^Tags$/.test( b.textContent.trim() ) );
			if ( tb && tb.getAttribute( 'aria-expanded' ) !== 'true' ) tb.click();
		}
		const tagInput = () => {
			const tb = Array.from( document.querySelectorAll( 'button.components-panel__body-toggle' ) ).find( ( b ) => /^Tags$/.test( b.textContent.trim() ) );
			return tb && tb.closest( '.components-panel__body' ).querySelector( 'input[type=text]:not([aria-hidden=true])' );
		};
		for ( let i = 0; i < 10 && ! tagInput(); i++ ) await T.sleep( 300 );
		const input = tagInput();
		if ( ! input ) return { err: 'no tags field; ' + Array.from( document.querySelectorAll( 'button' ) ).filter( ( b ) => /tag/i.test( b.textContent + b.getAttribute( 'aria-label' ) ) ).map( ( b ) => b.className + ':' + b.textContent.trim() ).join( ' | ' ) };
		const shown = await T.pasteField( input, 'fnYyh ckfj\'k' );
		T.clickText( document.querySelector( '.shpc-field' ), 'button', /^Convert$/ );
		await T.sleep( 400 );
		return { shown, value: input.value };
	} );
	check( 'tags: Convert before the tag is added', r.shown && r.value === 'दिल्ली बारिश', r.err || r.value );

	r = await wp.evaluate( async () => {
		const id = await wp.apiFetch( { path: '/wp/v2/media?per_page=1' } ).then( ( m ) => m[ 0 ].id );
		const frame = wp.media( { multiple: false } );
		frame.open();
		await T.sleep( 500 );
		frame.content.mode( 'browse' );
		let att;
		for ( let i = 0; i < 20 && ! att; i++ ) {
			await T.sleep( 300 );
			att = document.querySelector( `.media-modal li.attachment[data-id="${ id }"]` );
		}
		if ( ! att ) { frame.close(); return { err: 'no attachment in modal' }; }
		att.click();
		await T.sleep( 800 );
		const alt = document.querySelector( '#attachment-details-alt-text' );
		const cap = document.querySelector( '#attachment-details-caption' );
		const shown = await T.pasteField( alt, "ckfj'k esa Hkhxrs yksx" );
		T.clickText( document.querySelector( '.shpc-field' ), 'button', /^Convert$/ );
		await T.sleep( 300 );
		const shown2 = await T.pasteField( cap, 'QksVks% vkbZVhvks ij tke' );
		T.clickText( document.querySelector( '.shpc-field' ), 'button', /^Convert$/ );
		await T.sleep( 2500 );
		const saved = await wp.apiFetch( { path: `/wp/v2/media/${ id }?context=edit` } );
		frame.close();
		return { shown, shown2, alt: alt.value, cap: cap.value, savedAlt: saved.alt_text, savedCap: saved.caption.raw };
	} );
	check( 'media alt text: converted and saved', r.shown && r.savedAlt === 'बारिश में भीगते लोग', r.err || r.alt + ' / saved ' + r.savedAlt );
	check( 'media caption: converted and saved', r.shown2 && r.savedCap === 'फोटोः आईटीओ पर जाम', r.err || r.cap + ' / saved ' + r.savedCap );

	console.log( '\n# Toolbar ▾ items' );
	const clientId = await wp.evaluate( async () => {
		const blocks = T.reset( "<!-- wp:paragraph --><p>uxj fuxe <strong>pquko</strong> esa 62 izfr'kr ernku</p><!-- /wp:paragraph -->" );
		await T.sleep( 300 );
		wp.data.dispatch( 'core/block-editor' ).selectionChange( blocks[ 0 ].clientId, 'content', 3, 3 );
		await T.sleep( 300 );
		const el = T.canvasDoc().querySelector( `[data-block="${ blocks[ 0 ].clientId }"]` );
		el.focus();
		return blocks[ 0 ].clientId;
	} );
	await page.waitForTimeout( 500 );
	const more = wp.locator( '.block-editor-block-toolbar button[aria-label="More"], .block-editor-block-toolbar .block-editor-rich-text__toolbar-controls button, .block-editor-format-toolbar button[aria-label="More"]' ).last();
	await more.click( { timeout: 10000 } );
	await page.waitForTimeout( 400 );
	const items = await wp.$$eval( '[role="menuitem"], .components-dropdown-menu__menu button', ( b ) => b.map( ( x ) => x.textContent.trim() ) );
	check( 'both items in the ▾ menu', items.some( ( t ) => t.endsWith( 'Kruti Dev → Unicode' ) ) && items.some( ( t ) => t.endsWith( 'Unicode → Kruti Dev' ) ), items.filter( ( t ) => /Kruti/.test( t ) ).join( ' | ' ) );
	await wp.locator( '[role="menuitem"]:has-text("Kruti Dev → Unicode")' ).click();
	await page.waitForTimeout( 500 );
	r = await wp.evaluate( () => T.content() );
	check( 'no selection → whole block converted, bold kept', r === '<p>नगर निगम <strong>चुनाव</strong> में 62 प्रतिशत मतदान</p>', r );
	await wp.evaluate( async ( id ) => {
		wp.data.dispatch( 'core/block-editor' ).selectionChange( id, 'content', 0, 8 );
		await T.sleep( 300 );
	}, clientId );
	await more.click();
	await page.waitForTimeout( 300 );
	await wp.locator( '[role="menuitem"]:has-text("Unicode → Kruti Dev")' ).click();
	await page.waitForTimeout( 500 );
	r = await wp.evaluate( () => T.content() );
	check( 'selection "नगर निगम" → Kruti Dev, rest unchanged', r === '<p>uxj fuxe <strong>चुनाव</strong> में 62 प्रतिशत मतदान</p>', r );

	console.log( '\n# ⋮ Hindi Converter popup' );
	const openFromMenu = async () => {
		await wp.locator( '.editor-header__settings button[aria-label="Options"], .edit-post-header__settings button[aria-label="Options"]' ).first().click();
		await page.waitForTimeout( 500 );
		if ( ! await wp.locator( '[role="menuitem"]:has-text("Hindi Converter")' ).count() ) {
			await wp.locator( '[role=menuitem]:has-text("Panels")' ).click(); // WordPress 7.2
			await page.waitForTimeout( 500 );
		}
		await wp.locator( '[role="menuitem"]:has-text("Hindi Converter")' ).click();
		await page.waitForTimeout( 600 );
	};
	await wp.evaluate( () => document.activeElement && document.activeElement.blur() );
	await openFromMenu();
	const modal = wp.locator( '.shpc-modal' );
	check( 'popup opens from the ⋮ menu', await modal.count() === 1 );
	await modal.locator( 'textarea' ).first().fill( ';krk;kr iqfyl us vkbZVhvks vkSj /kkSyk dqvka ij oSdfYid jkLrs crk,A' );
	r = await modal.locator( 'textarea' ).nth( 1 ).inputValue();
	check( 'Kruti Dev → Unicode output', r === 'यातायात पुलिस ने आईटीओ और धौला कुआं पर वैकल्पिक रास्ते बताए।', r );
	await wp.evaluate( ( id ) => wp.data.dispatch( 'core/block-editor' ).selectBlock( id ), clientId );
	await modal.locator( 'button:has-text("Insert into post")' ).click();
	await page.waitForTimeout( 500 );
	r = await wp.evaluate( () => ( { blocks: wp.data.select( 'core/block-editor' ).getBlocks().length, content: T.content(), modal: !! document.querySelector( '.shpc-modal' ) } ) );
	check( 'Insert into post → new paragraph after the selected block, popup closed', r.blocks === 2 && r.content.endsWith( '<p>यातायात पुलिस ने आईटीओ और धौला कुआं पर वैकल्पिक रास्ते बताए।</p>' ) && ! r.modal, r.content );
	// Second time from the toolbar ▾ menu.
	await wp.evaluate( async ( id ) => {
		wp.data.dispatch( 'core/block-editor' ).selectionChange( id, 'content', 0, 0 );
		await T.sleep( 300 );
		T.canvasDoc().querySelector( `[data-block="${ id }"]` ).focus();
	}, clientId );
	await page.waitForTimeout( 400 );
	await more.click();
	await page.waitForTimeout( 300 );
	await wp.locator( '[role="menuitem"]:has-text("Open Hindi Converter")' ).click();
	await page.waitForTimeout( 500 );
	check( 'popup also opens from the toolbar ▾ menu', await modal.count() === 1 );
	await modal.locator( 'button:has-text("Unicode → Kruti Dev")' ).click();
	await modal.locator( 'textarea' ).first().fill( '₹50 का टिकट: ॐ' );
	r = { out: await modal.locator( 'textarea' ).nth( 1 ).inputValue(), msg: await modal.locator( '.shpc-modal__missing' ).textContent().catch( () => '' ), insert: await modal.locator( 'button:has-text("Insert into post")' ).count() };
	check( 'Unicode → Kruti Dev output, missing characters listed, no Insert', r.out === '#-50 dk fVdV% vkse~' && /3 characters have no Kruti Dev form.*₹ → #-/.test( r.msg ) && r.insert === 0, r.out + ' | ' + r.msg );
	await modal.locator( 'button:has-text("Report a wrong conversion")' ).click();
	await page.waitForTimeout( 500 );
	r = await modal.locator( '.shpc-modal__status' ).textContent().catch( () => '' );
	check( 'Report a wrong conversion → copied + forum link', /support forum/i.test( r ), r );
	await page.keyboard.press( 'Escape' );
	await page.waitForTimeout( 300 );
	const cmd = await wp.evaluate( () => wp.data.select( 'core/commands' ).getCommands().some( ( c ) => c.name === 'shrikant-hindi-paste-converter/open' ) );
	check( 'command palette has "Hindi Converter"', cmd );

	console.log( '\nJS errors:', jsErr.length, jsErr.slice( 0, 5 ) );
	console.log( fails ? `${ fails } FAILED` : 'ALL PASSED' );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
