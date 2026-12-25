// Takes the WordPress.org screenshots (wporg-assets/screenshot-N.png) in Playground.
//   ZIP=dist/…zip OUT=wporg-assets WPV=7.2 NODE_PATH=node_modules node tests/screenshots.js
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const path = require( 'path' );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const OUT = process.env.OUT;
// ?classic=1 opens the Classic Editor (only for the screenshot).
const MU = "<?php add_filter( 'use_block_editor_for_post', function ( $u ) { return isset( $_GET['classic'] ) || ( isset( $_GET['post'] ) && get_post_meta( (int) $_GET['post'], 'shot_classic', true ) ) ? false : $u; } );";
const steps = [
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close(); @mkdir( '/wordpress/wp-content/mu-plugins' ); file_put_contents( '/wordpress/wp-content/mu-plugins/shot.php', base64_decode( '" + Buffer.from( MU ).toString( 'base64' ) + "' ) );" },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_user_meta( 1, 'show_welcome_panel', 0 ); update_option( 'blogname', 'Dainik Samachar' ); global $wpdb; update_user_meta( 1, $wpdb->get_blog_prefix() . 'persisted_preferences', array( 'core/edit-post' => array( 'welcomeGuide' => false ), 'core' => array( 'fixedToolbar' => false ), '_modified' => gmdate( 'c' ) ) );" },
];
const blueprint = { landingPage: '/wp-admin/', preferredVersions: { php: '8.3', wp: process.env.WPV || 'latest' }, login: true, steps };

const K = {
	title: "fnYyh esa vxys nks fnu ckfj'k ds vklkj",
	p1: "ekSle foHkkx ds vuqlkj vxys 48 ?kaVksa esa fnYyh vkSj vklikl ds bykdksa esa gYdh ls e/;e ckfj'k gks ldrh gSA",
	p2: ";krk;kr iqfyl us yksxksa ls ?kj ls fudyus ls igys jkLrksa dh tkudkjh ysus dks dgk gSA",
	p3: 'uxj fuxe us tyHkjko okys 35 LFkkuksa ij iai yxk, gSaA',
	wa: "dy lqcg ls iwjs 'kgj esa ckny Nk, jgsaxs vkSj gYdh ckfj'k gks ldrh gSA",
};
const kd = ( t ) => `<span style="font-family:'Kruti Dev 010';font-size:14pt">${ t }</span>`;
const en = ( t ) => `<span style="font-family:Calibri">${ t }</span>`;
const WORD = `<html><body><p class=MsoNormal>${ kd( K.p1 ) } ${ en( '(IMD)' ) }</p><p class=MsoNormal>${ kd( K.p2 ) } ${ en( 'Delhi Traffic Police' ) } ${ kd( 'us' ) } ${ en( '@dtptraffic' ) } ${ kd( 'ij lwpuk nhA' ) }</p><p class=MsoNormal>${ kd( K.p3 ) }</p></body></html>`;

( async () => {
	const browser = await chromium.launch();
	const page = await ( await browser.newContext( { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } ) ).newPage();
	await page.goto( 'https://playground.wordpress.net/?mode=seamless#' + encodeURIComponent( JSON.stringify( blueprint ) ), { timeout: 120000 } );
	let wp;
	for ( let i = 0; i < 300 && ! wp; i++ ) {
		wp = page.frames().find( ( f ) => /\/scope:[^/]+\/wp-admin\//.test( f.url() ) );
		if ( ! wp ) await page.waitForTimeout( 500 );
	}
	const base = wp.url().replace( /\/wp-admin\/.*$/, '' );
	const shot = async ( n ) => { await page.waitForTimeout( 500 ); await page.screenshot( { path: path.join( OUT, `screenshot-${ n }.png` ) } ); console.log( 'screenshot', n ); };
	const helpers = () => {
		const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );
		const canvasDoc = () => { const f = document.querySelector( 'iframe[name="editor-canvas"]' ); return f ? f.contentDocument : document; };
		window.T = {
			sleep, canvasDoc,
			fire( el, data ) {
				const win = el.ownerDocument.defaultView;
				const dt = new win.DataTransfer();
				Object.keys( data ).forEach( ( k ) => dt.setData( k, data[ k ] ) );
				const ev = new win.ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
				el.dispatchEvent( ev );
				if ( ! ev.defaultPrevented && data[ 'text/plain' ] && ! data[ 'text/html' ] ) el.ownerDocument.execCommand( 'insertText', false, data[ 'text/plain' ] );
				return ev.defaultPrevented;
			},
			async pasteBlock( clientId, data ) {
				wp.data.dispatch( 'core/block-editor' ).selectionChange( clientId, 'content', 0, 0 );
				await sleep( 300 );
				let el = canvasDoc().querySelector( `[data-block="${ clientId }"]` );
				el = el.isContentEditable ? el : el.querySelector( '[contenteditable="true"]' );
				el.focus();
				await sleep( 100 );
				T.fire( el, data );
			},
		};
	};
	const editor = async () => {
		await wp.goto( base + '/wp-admin/post-new.php' );
		await wp.waitForFunction( () => window.wp && wp.data && wp.data.select( 'core/editor' ).getCurrentPostId() && window.shpcEditor, null, { timeout: 120000 } );
		await page.waitForTimeout( 1500 );
		await wp.evaluate( helpers );
	};

	// 1. Word paste in the block editor.
	await editor();
	await wp.evaluate( async ( { WORD, K, kd } ) => {
		const t = T.canvasDoc().querySelector( '.editor-post-title__input, .wp-block-post-title' );
		t.focus();
		T.fire( t, { 'text/html': `<p>${ kd }</p>`, 'text/plain': K.title } );
		await T.sleep( 800 );
		wp.data.dispatch( 'core/notices' ).removeAllNotices && wp.data.dispatch( 'core/notices' ).removeAllNotices( 'snackbar' );
		const b = wp.blocks.createBlock( 'core/paragraph' );
		wp.data.dispatch( 'core/block-editor' ).resetBlocks( [ b ] );
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/html': WORD, 'text/plain': 'x' } );
		await T.sleep( 1200 );
		wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock();
		document.activeElement && document.activeElement.blur();
	}, { WORD, K, kd: `<span style="font-family:'Kruti Dev 010'">${ K.title }</span>` } );
	await shot( 1 );

	// 2. Plain text from WhatsApp: the ask card.
	await wp.evaluate( async ( K ) => {
		wp.data.select( 'core/notices' ).getNotices().forEach( ( n ) => wp.data.dispatch( 'core/notices' ).removeNotice( n.id ) );
		const b = wp.blocks.createBlock( 'core/paragraph' );
		wp.data.dispatch( 'core/block-editor' ).insertBlocks( [ b ] );
		await T.sleep( 300 );
		await T.pasteBlock( b.clientId, { 'text/plain': K.wa } );
		await T.sleep( 900 );
	}, K );
	await shot( 2 );

	// 3. Toolbar ▾ menu.
	await editor();
	await wp.evaluate( async ( K ) => {
		const blocks = wp.blocks.parse( `<!-- wp:paragraph --><p>${ K.p3 }</p><!-- /wp:paragraph --><!-- wp:paragraph --><p>${ K.p2 }</p><!-- /wp:paragraph -->` );
		wp.data.dispatch( 'core/block-editor' ).resetBlocks( blocks );
		await T.sleep( 300 );
		wp.data.dispatch( 'core/block-editor' ).selectionChange( blocks[ 0 ].clientId, 'content', 3, 3 );
		await T.sleep( 300 );
		T.canvasDoc().querySelector( `[data-block="${ blocks[ 0 ].clientId }"]` ).focus();
	}, K );
	await page.waitForTimeout( 500 );
	await wp.locator( '.block-editor-block-toolbar button[aria-label="More"], .block-editor-block-toolbar .block-editor-rich-text__toolbar-controls button, .block-editor-format-toolbar button[aria-label="More"]' ).last().click( { timeout: 10000 } );
	await page.waitForTimeout( 500 );
	await wp.locator( '[role="menuitem"]:has-text("Kruti Dev → Unicode")' ).hover();
	await shot( 3 );
	await page.keyboard.press( 'Escape' );

	// 4. The popup.
	await wp.evaluate( () => window.dispatchEvent( new CustomEvent( 'shpc-open-converter' ) ) );
	await page.waitForTimeout( 800 );
	await wp.locator( '.shpc-modal textarea' ).first().fill( K.p1 + '\n\n' + K.p2 );
	await shot( 4 );

	// 5. Classic Editor.
	await wp.goto( base + '/wp-admin/post-new.php?classic=1' );
	await wp.waitForFunction( () => window.tinymce && tinymce.get( 'content' ) && tinymce.get( 'content' ).initialized && window.shpcClassic, null, { timeout: 120000 } );
	await page.waitForTimeout( 1000 );
	await wp.evaluate( helpers );
	await wp.evaluate( async ( { WORD } ) => {
		document.getElementById( 'title' ).value = 'दिल्ली में अगले दो दिन बारिश के आसार';
		document.getElementById( 'title-prompt-text' ).classList.add( 'screen-reader-text' );
		const ed = tinymce.get( 'content' );
		ed.focus();
		T.fire( ed.getBody(), { 'text/html': WORD, 'text/plain': 'x' } );
		await T.sleep( 1000 );
		window.scrollTo( 0, 0 );
	}, { WORD } );
	await shot( 5 );

	// 6. Tools page, Unicode → Kruti Dev.
	await wp.goto( base + '/wp-admin/tools.php?page=shrikant-hindi-paste-converter' );
	await wp.waitForFunction( () => window.shpcConverter && document.getElementById( 'shpc-input' ), null, { timeout: 60000 } );
	await wp.evaluate( () => { const n = document.querySelector( '.shpc-epaper-note' ); if ( n ) n.remove(); } );
	await wp.click( 'button[data-dir="u2k"]' );
	await wp.fill( '#shpc-input', 'नगर निगम ने जलभराव वाले 35 स्थानों पर पंप लगाए हैं।\n\nपंप लगाने पर ₹ 12 लाख खर्च हुए।' );
	await shot( 6 );

	// 7. Settings → Writing.
	await wp.goto( base + '/wp-admin/options-writing.php' );
	await wp.evaluate( () => document.getElementById( 'shpc-settings' ).scrollIntoView() );
	await shot( 7 );

	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
