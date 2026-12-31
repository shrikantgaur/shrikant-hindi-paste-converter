// Rank Math: Kruti Dev pasted into the snippet title and description. Installs Rank Math inside Playground.
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip SEO=seo-by-rank-math NODE_PATH=node_modules node tests/paste/seo-rankmath.js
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
	{ step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug: process.env.SEO || 'wordpress-seo' } },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_option( 'rank_math_wizard_completed', true ); update_option( 'rank_math_registration_skip', 1 ); update_option( 'rank_math_is_configured', true );" },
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
				if ( b ) b.click();
				return !! b;
			},
		};
	} );

	await page.waitForTimeout( 3000 );
	const out = {};
	out.pinned = await wp.evaluate( () => Array.from( document.querySelectorAll( '.interface-pinned-items button, .editor-header__settings button' ) ).map( ( b ) => b.getAttribute( 'aria-label' ) ).join( ' | ' ) );
	console.log( 'pinned:', out.pinned, '\nplugins:', await wp.evaluate( () => wp.plugins.getPlugins().map( ( p ) => p.name ).join( ',' ) ), '\nrank-math store:', await wp.evaluate( () => !! wp.data.select( 'rank-math' ) ), '\nrm scripts:', await wp.evaluate( () => Array.from( document.querySelectorAll( 'script[src*="rank-math"], script[src*="seo-by-rank-math"]' ) ).length ) );
	await wp.locator( '.interface-pinned-items button[aria-label*="Rank Math"], .editor-header__settings button[aria-label*="Rank Math"]' ).first().click();
	await page.waitForTimeout( 2000 );
	console.log( 'visible buttons:', await wp.evaluate( () => Array.from( document.querySelectorAll( '.interface-complementary-area button, .editor-sidebar button, [class*=rank-math] button' ) ).filter( ( b ) => b.offsetWidth ).map( ( b ) => ( b.textContent.trim() || b.getAttribute( 'aria-label' ) || '' ).slice( 0, 40 ) ).join( ' | ' ) ) );
	await wp.locator( 'button:has-text("Edit Snippet") >> visible=true' ).first().click();
	await page.waitForTimeout( 1500 );
	out.fields = await wp.evaluate( () => Array.from( document.querySelectorAll( '.components-modal__content input[type=text], .components-modal__content textarea, .components-modal__content [contenteditable=true]' ) ).map( ( e ) => e.tagName + '#' + e.id + '.' + String( e.className ).slice( 0, 50 ) + ' ph=' + e.getAttribute( 'placeholder' ) ) );
	const fieldSel = [ '.components-modal__content input[type=text]:not([disabled]) >> visible=true', '.components-modal__content textarea:not([disabled]) >> visible=true' ];
	for ( const sel of fieldSel ) {
		const loc = wp.locator( sel ).first();
		await loc.click();
		await page.keyboard.press( 'End' );
		await wp.evaluate( () => T.pasteField( document.activeElement, ' ekSle foHkkx dh psrkouh' ) );
		await page.waitForTimeout( 600 );
		const card = await wp.locator( '.shpc-field button:has-text("Convert")' ).count();
		if ( card ) await wp.locator( '.shpc-field button:has-text("Convert")' ).click();
		await page.waitForTimeout( 800 );
		out[ sel ] = { card, after: await loc.inputValue() };
	}
	out.store = await wp.evaluate( () => { const s = wp.data.select( 'rank-math' ); return s ? { title: s.getSerpTitle && s.getSerpTitle(), desc: s.getSerpDescription && s.getSerpDescription() } : 'no store'; } );
	console.log( JSON.stringify( out, null, 1 ) );
	console.log( 'errors', jsErr.slice( 0, 3 ) );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
