// Day 5 check: Classic Editor (Visual tab, Text tab, title, excerpt, popup, "always convert", published post URL).
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip FX=tests/paste WPV=7.2 PHPV=8.3 NODE_PATH=node_modules node tests/paste/classic.js
// The zip must contain the shrikant-hindi-paste-converter folder (without tests/).
// Day 5: Classic Editor (Visual tab, Text tab, title, fields, popup) in WordPress Playground.
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const path = require( 'path' );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const FX = process.env.FX;
const fx = ( f ) => fs.readFileSync( path.join( FX, f ), 'utf8' );
const MU = "<?php add_filter( 'use_block_editor_for_post', '__return_false' ); add_shortcode( 'shpc_test', '__return_empty_string' );";
const steps = [
	{ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true } },
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close(); @mkdir( '/wordpress/wp-content/mu-plugins' ); file_put_contents( '/wordpress/wp-content/mu-plugins/classic.php', base64_decode( '" + Buffer.from( MU ).toString( 'base64' ) + "' ) );" },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_option( 'permalink_structure', '/%postname%/' ); update_user_meta( 1, 'show_welcome_panel', 0 ); update_option( 'shpc_test_pub', wp_insert_post( array( 'post_title' => 'ekSle foHkkx', 'post_status' => 'publish', 'post_author' => 1 ) ) );" },
];
const blueprint = { landingPage: '/wp-admin/', preferredVersions: { php: process.env.PHPV || '8.3', wp: process.env.WPV || 'latest' }, login: true, steps };
const KRUTI = "ekSle foHkkx ds vuqlkj vxys 48 ?kaVksa esa gYdh ckfj'k gks ldrh gSA";
const UNI = 'मौसम विभाग के अनुसार अगले 48 घंटों में हल्की बारिश हो सकती है।';
let fails = 0;
const check = ( label, ok, extra ) => { if ( ! ok ) fails++; console.log( ( ok ? '  ok   ' : '  FAIL ' ) + label + ( extra !== undefined ? '  → ' + String( extra ).slice( 0, 400 ) : '' ) ); };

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
	await wp.waitForFunction( () => window.tinymce && tinymce.get( 'content' ) && tinymce.get( 'content' ).initialized && window.shpcClassic, null, { timeout: 120000 } );
	await page.waitForTimeout( 1000 );
	console.log( 'WordPress', await wp.evaluate( () => ( document.body.className.match( /branch-[0-9-]+/ ) || [ '?' ] )[ 0 ] ), '| classic:', await wp.evaluate( () => ! document.body.classList.contains( 'block-editor-page' ) ) );

	await wp.evaluate( () => {
		const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );
		window.T = {
			sleep,
			ed: () => tinymce.get( 'content' ),
			fire( el, data ) {
				const win = el.ownerDocument.defaultView;
				const dt = new win.DataTransfer();
				Object.keys( data ).forEach( ( k ) => dt.setData( k, data[ k ] ) );
				const ev = new win.ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
				el.dispatchEvent( ev );
				return ev.defaultPrevented;
			},
			// Paste the way a browser does: event, then the default insert if nobody took it.
			pasteText( el, data ) {
				if ( ! T.fire( el, data ) ) el.ownerDocument.execCommand( 'insertText', false, data[ 'text/plain' ] );
			},
			async visual( html, data ) {
				const ed = T.ed();
				if ( window.switchEditors && document.getElementById( 'wp-content-wrap' ).classList.contains( 'html-active' ) ) switchEditors.go( 'content', 'tmce' );
				ed.setContent( html || '' );
				ed.undoManager.clear();
				ed.undoManager.add();
				ed.focus();
				ed.selection.select( ed.getBody(), true );
				ed.selection.collapse( false );
				await sleep( 200 );
				T.fire( ed.getBody(), data );
				await sleep( 700 );
				return T.state();
			},
			state() {
				const n = document.querySelector( '.shpc-notice' );
				return { content: T.ed().getContent().replace( /\s*\n\s*/g, ' ' ), notice: n ? n.textContent.replace( /\s+/g, ' ' ).trim() : '' };
			},
			click( sel, re ) {
				const b = Array.from( document.querySelectorAll( sel ) ).find( ( x ) => re.test( x.textContent ) );
				if ( b ) {
					const o = { bubbles: true, cancelable: true, view: window };
					b.dispatchEvent( new PointerEvent( 'pointerdown', o ) );
					b.dispatchEvent( new MouseEvent( 'mousedown', o ) );
					b.dispatchEvent( new MouseEvent( 'mouseup', o ) );
					b.click();
				}
				return !! b;
			},
		};
	} );

	console.log( '\n# Visual tab' );
	let r = await wp.evaluate( async ( h ) => T.visual( '', { 'text/html': h, 'text/plain': 'x' } ), fx( 'word-spans.html' ) );
	check( 'Word paste → Unicode, headings/lists/bold kept', r.content.includes( '<h1>दिल्ली में बारिश से मौसम सुहाना</h1>' ) && r.content.includes( '<strong>हल्की</strong>' ) && r.content.includes( '<li>आईटीओ पर जाम</li>' ) && r.content.includes( 'स्थिति नियंत्रण में है। ट्रैफिक पुलिस ने @dtptraffic पर जानकारी दी।' ) && r.content.includes( '(IMD)' ), r.content );
	check( 'notice "converted (5 paragraphs)", Undo, Ctrl+Z hint', /converted to Unicode Hindi \(5 paragraphs\)/.test( r.notice ) && /Undo/.test( r.notice ) && /Ctrl\+Z|⌘Z/.test( r.notice ), r.notice );
	r = await wp.evaluate( async () => { T.click( '.shpc-notice button', /^Undo$/ ); await T.sleep( 300 ); return T.state(); } );
	check( 'Undo → back to before the paste', r.content === '' && ! r.notice, r.content );

	r = await wp.evaluate( async ( K ) => T.visual( '', { 'text/plain': K } ), KRUTI );
	check( 'plain text: pasted as it is, notice asks with preview', r.content.includes( 'ekSle foHkkx' ) && /looks like Kruti Dev/.test( r.notice ) && r.notice.includes( 'मौसम विभाग' ), r.notice );
	r = await wp.evaluate( async () => { T.click( '.shpc-notice button', /^Convert$/ ); await T.sleep( 600 ); return T.state(); } );
	check( 'Convert → Unicode', r.content === '<p>' + '' + r.content.replace( /^<p>|<\/p>$/g, '' ) + '</p>' && r.content.includes( 'मौसम विभाग के अनुसार' ) && ! r.content.includes( 'ekSle' ), r.content );
	check( 'then "converted" notice', /converted to Unicode Hindi/.test( r.notice ), r.notice );
	r = await wp.evaluate( async () => { T.click( '.shpc-notice button', /^Undo$/ ); await T.sleep( 300 ); return T.state(); } );
	check( 'Undo after Convert → the Kruti Dev text again', r.content.includes( 'ekSle' ), r.content );

	r = await wp.evaluate( async ( K ) => { await T.visual( '<p>नई दिल्ली।</p>', { 'text/plain': K } ); T.click( '.shpc-notice button', /Keep as is/ ); await T.sleep( 300 ); return T.state(); }, KRUTI );
	check( 'Keep as is → unchanged, notice gone', r.content.includes( 'ekSle' ) && r.content.includes( 'नई दिल्ली।' ) && ! r.notice, r.content );

	r = await wp.evaluate( async ( h ) => T.visual( '', { 'text/html': h, 'text/plain': "fnYyh esa ckfj'k" } ), fx( 'chanakya.html' ) );
	check( 'Chanakya → pasted as it is, warning', r.content.includes( "fnYyh" ) && /Chanakya font was pasted as it is/.test( r.notice ), r.notice );
	r = await wp.evaluate( async ( h ) => T.visual( '', { 'text/html': h, 'text/plain': 'Police said' } ), fx( 'english.html' ) );
	// (the Chanakya warning from before must go away with the new paste)
	check( 'English → no notice', ! r.notice && r.content.includes( 'Police said' ), r.content );

	r = await wp.evaluate( async ( K ) => {
		const ed = T.ed();
		ed.setContent( '<p>Delhi Police said this on Friday.</p><p>' + K + ' [shpc_test id="ekSle"]</p>[caption id="attachment_5" align="alignnone" width="300"]<img class="size-medium wp-image-5" src="https://example.com/a.png" alt="" width="300" height="200" /> QksVks% vkbZVhvks ij tke[/caption]<p>पुराना यूनिकोड पैराग्राफ।</p>' );
		ed.selection.select( ed.getBody().firstChild, true ); ed.selection.collapse( true );
		window.shpcClassic && ed.buttons; // menu exists
		const btn = document.querySelector( '.mce-shpc-mce-button button, .mce-shpc-mce-button' );
		return { hasButton: !! btn };
	}, KRUTI );
	check( '"क ▾" button in the toolbar', r.hasButton );
	await wp.locator( '.mce-shpc-mce-button button' ).first().click();
	await page.waitForTimeout( 300 );
	const menu = await wp.$$eval( '.mce-menu-item .mce-text', ( x ) => x.map( ( e ) => e.textContent ) );
	check( 'menu: 3 items', menu.join( '|' ) === 'Kruti Dev → Unicode|Unicode → Kruti Dev|Open Hindi Converter…', menu.join( '|' ) );
	await wp.locator( '.mce-menu-item:has-text("Kruti Dev → Unicode")' ).click();
	await page.waitForTimeout( 400 );
	r = await wp.evaluate( () => T.state() );
	check( 'nothing selected → only the Kruti Dev paragraph converted; English, Unicode and [caption] kept', r.content.includes( 'Delhi Police said this on Friday.' ) && r.content.includes( UNI + ' [shpc_test id="ekSle"]' ) && r.content.includes( '[caption id="attachment_5" align="alignnone" width="300"]' ) && r.content.includes( 'फोटोः आईटीओ पर जाम[/caption]' ) && r.content.includes( 'पुराना यूनिकोड पैराग्राफ।' ), r.content );
	await wp.evaluate( () => { const ed = T.ed(); const t = ed.getBody().lastChild.firstChild; const rng = ed.dom.createRng(); rng.setStart( t, 0 ); rng.setEnd( t, 6 ); ed.selection.setRng( rng ); } );
	await wp.locator( '.mce-shpc-mce-button button' ).first().click();
	await page.waitForTimeout( 300 );
	await wp.locator( '.mce-menu-item:has-text("Unicode → Kruti Dev")' ).click();
	await page.waitForTimeout( 400 );
	r = await wp.evaluate( () => T.state() );
	check( 'selection "पुराना" → Kruti Dev, rest unchanged', r.content.includes( '<p>iqjkuk यूनिकोड पैराग्राफ।</p>' ), r.content );

	console.log( '\n# Popup' );
	await wp.locator( '.mce-shpc-mce-button button' ).first().click();
	await page.waitForTimeout( 300 );
	await wp.locator( '.mce-menu-item:has-text("Open Hindi Converter")' ).click();
	await page.waitForTimeout( 400 );
	check( 'opens from "क ▾"', await wp.evaluate( () => document.getElementById( 'shpc-dialog' ).open ) );
	await wp.locator( '#shpc-dialog-input' ).fill( ';krk;kr iqfyl us vkbZVhvks vkSj /kkSyk dqvka ij oSdfYid jkLrs crk,A' );
	r = await wp.locator( '#shpc-dialog-output' ).inputValue();
	check( 'Kruti Dev → Unicode', r === 'यातायात पुलिस ने आईटीओ और धौला कुआं पर वैकल्पिक रास्ते बताए।', r );
	await wp.evaluate( () => { const ed = T.ed(); ed.setContent( '<p>पहला।</p>' ); ed.selection.select( ed.getBody(), true ); ed.selection.collapse( false ); } );
	await wp.locator( '#shpc-dialog button:has-text("Insert into post")' ).click();
	await page.waitForTimeout( 400 );
	r = await wp.evaluate( () => ( { c: T.state().content, open: document.getElementById( 'shpc-dialog' ).open } ) );
	check( 'Insert into post → new paragraph, popup closed', r.c.includes( '<p>यातायात पुलिस ने आईटीओ और धौला कुआं पर वैकल्पिक रास्ते बताए।</p>' ) && ! r.open, r.c );
	await wp.evaluate( () => window.shpcClassic.openDialog() );
	await wp.locator( '#shpc-dialog button:has-text("Unicode → Kruti Dev")' ).click();
	await wp.locator( '#shpc-dialog-input' ).fill( '₹50 का टिकट: ॐ' );
	r = { out: await wp.locator( '#shpc-dialog-output' ).inputValue(), msg: await wp.locator( '.shpc-dialog__missing' ).textContent(), ins: await wp.locator( '#shpc-dialog button:has-text("Insert into post")' ).isVisible() };
	check( 'Unicode → Kruti Dev, missing characters listed, no Insert', r.out === '#-50 dk fVdV% vkse~' && /3 characters/.test( r.msg ) && ! r.ins, r.out + ' | ' + r.msg );
	await wp.locator( '#shpc-dialog button:has-text("Report a wrong conversion")' ).click();
	r = await wp.locator( '.shpc-dialog__status' ).textContent();
	check( 'Report → copied + forum link', /support forum/i.test( r ), r );
	await page.keyboard.press( 'Escape' );

	console.log( '\n# Text tab' );
	r = await wp.evaluate( async ( K ) => {
		switchEditors.go( 'content', 'html' );
		await T.sleep( 300 );
		const a = document.getElementById( 'content' );
		a.value = ''; a.focus();
		T.pasteText( a, { 'text/plain': K } );
		await T.sleep( 500 );
		const n = document.querySelector( '.shpc-notice' );
		return { v: a.value, notice: n ? n.textContent : '' };
	}, KRUTI );
	check( 'plain text: pasted as it is, notice asks', r.v === KRUTI && /looks like Kruti Dev/.test( r.notice ), r.notice );
	r = await wp.evaluate( async () => { T.click( '.shpc-notice button', /^Convert$/ ); await T.sleep( 300 ); return document.getElementById( 'content' ).value; } );
	check( 'Convert → Unicode', r === UNI, r );
	r = await wp.evaluate( async ( h ) => {
		const a = document.getElementById( 'content' );
		a.value = 'Intro.\n\n'; a.focus(); a.setSelectionRange( a.value.length, a.value.length );
		T.pasteText( a, { 'text/html': h, 'text/plain': "iqfyl us crk;k fd nq?kZVuk esa rhu yksx ?kk;y gq,A" } );
		await T.sleep( 400 );
		const n = document.querySelector( '.shpc-notice' );
		return { v: a.value, notice: n ? n.textContent : '' };
	}, fx( 'gdocs.html' ) );
	check( 'Google Docs paste → converted at once, notice with Undo', r.v === 'Intro.\n\nपुलिस ने बताया कि दुर्घटना में तीन लोग घायल हुए।' && /converted/.test( r.notice ), JSON.stringify( r ) );
	const qt = await wp.locator( '#qt_content_shpc_k2u' ).count();
	check( 'quicktag "Kruti → Unicode" present', qt === 1 );
	await wp.evaluate( ( K ) => { const a = document.getElementById( 'content' ); a.value = '<p>Delhi <a href="https://example.com/ekSle">link</a></p>\n\n<p><strong>ekSle</strong> foHkkx ds vuqlkj</p>\n\n[gallery ids="1,2"]'; a.setSelectionRange( 0, 0 ); }, KRUTI );
	await wp.locator( '#qt_content_shpc_k2u' ).click();
	r = await wp.evaluate( () => document.getElementById( 'content' ).value );
	check( 'quicktag: Kruti Dev paragraph converted, tags/links/shortcode kept', r === '<p>Delhi <a href="https://example.com/ekSle">link</a></p>\n\n<p><strong>मौसम</strong> विभाग के अनुसार</p>\n\n[gallery ids="1,2"]', r );

	console.log( '\n# Title and fields' );
	r = await wp.evaluate( async ( h ) => {
		const t = document.getElementById( 'title' );
		t.value = ''; t.focus();
		T.pasteText( t, { 'text/html': h, 'text/plain': "fnYyh esa ckfj'k ls ekSle lqgkuk" } );
		await T.sleep( 300 );
		t.blur();
		await T.sleep( 3000 );
		return { v: t.value, slug: ( document.getElementById( 'editable-post-name-full' ) || {} ).textContent || '', box: ( document.getElementById( 'sample-permalink' ) || {} ).textContent || '' };
	}, fx( 'title.html' ) );
	check( 'title: Word paste → Unicode', r.v === 'दिल्ली में बारिश से मौसम सुहाना', r.v );
	check( 'title: permalink made from the Unicode title', /दिल्ली|%e0%a4/i.test( r.slug + r.box ) && ! /fnyyh/.test( r.slug + r.box ), r.slug + ' | ' + r.box );
	r = await wp.evaluate( async () => {
		const t = document.getElementById( 'title' );
		t.focus(); t.setSelectionRange( t.value.length, t.value.length );
		T.pasteText( t, { 'text/plain': ' ekSle foHkkx dh psrkouh' } );
		await T.sleep( 300 );
		const card = !! document.querySelector( '.shpc-field' );
		T.click( '.shpc-field button', /^Convert$/ );
		await T.sleep( 300 );
		return { card, v: t.value };
	} );
	check( 'title: plain text → card → Convert (pasted part only)', r.card && r.v === 'दिल्ली में बारिश से मौसम सुहाना मौसम विभाग की चेतावनी', r.v );
	r = await wp.evaluate( async ( K ) => {
		const x = document.getElementById( 'excerpt' );
		if ( ! x ) return { err: 'no excerpt box' };
		const show = document.getElementById( 'postexcerpt-hide' );
		if ( show && ! show.checked ) { show.click(); await T.sleep( 300 ); }
		x.value = ''; x.focus();
		T.pasteText( x, { 'text/plain': K } );
		await T.sleep( 300 );
		const card = !! document.querySelector( '.shpc-field' );
		T.click( '.shpc-field button', /^Convert$/ );
		await T.sleep( 300 );
		return { card, v: x.value };
	}, KRUTI );
	check( 'excerpt: card → Convert', r.card && r.v === UNI, r.err || r.v );

	console.log( '\n# "Always convert"' );
	r = await wp.evaluate( async ( K ) => {
		await T.visual( '', { 'text/plain': K } );
		const box = document.querySelector( '.shpc-notice input[type=checkbox]' );
		box.checked = true;
		T.click( '.shpc-notice button', /^Convert$/ );
		await T.sleep( 2000 );
		const second = await T.visual( '', { 'text/plain': K } );
		const user = await wp.apiFetch( { path: '/wp/v2/users/me?context=edit' } );
		return { second, saved: user.meta.persisted_preferences[ 'shrikant-hindi-paste-converter' ] };
	}, KRUTI );
	check( 'ticked → saved for the user, next paste converted without asking', r.saved && r.saved.alwaysConvert === true && r.second.content.includes( 'मौसम विभाग' ) && /converted/.test( r.second.notice ), JSON.stringify( r.saved ) + ' | ' + r.second.notice );

	console.log( '\n# Published post' );
	const pubId = await wp.evaluate( async () => ( await wp.apiFetch( { path: '/wp/v2/posts?per_page=5&status=publish&context=edit' } ) ).find( ( x ) => x.title.raw === 'ekSle foHkkx' ).id );
	await wp.goto( base + '/wp-admin/post.php?action=edit&post=' + pubId );
	await wp.waitForFunction( () => window.tinymce && tinymce.get( 'content' ) && window.shpcClassic, null, { timeout: 120000 } );
	await page.waitForTimeout( 800 );
	r = await wp.evaluate( async () => {
		const t = document.getElementById( 'title' );
		t.select();
		const dt = new DataTransfer();
		dt.setData( 'text/html', '<span style="font-family:\'Kruti Dev 010\'">ekSle foHkkx</span>' );
		dt.setData( 'text/plain', 'ekSle foHkkx' );
		const ev = new ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
		t.dispatchEvent( ev );
		if ( ! ev.defaultPrevented ) document.execCommand( 'insertText', false, 'ekSle foHkkx' );
		await new Promise( ( r ) => setTimeout( r, 500 ) );
		const n = document.querySelector( '#titlediv .shpc-notice' );
		return { title: t.value, slug: ( document.getElementById( 'post_name' ) || {} ).value, notice: n ? n.textContent : '' };
	} );
	check( 'published post: title converted, URL kept, notice says so', r.title === 'मौसम विभाग' && r.slug === 'eksle-fohkkx' && /URL was made from the Kruti Dev title/.test( r.notice ), JSON.stringify( r ) );

	console.log( '\nJS errors:', jsErr.length, jsErr.slice( 0, 5 ) );
	console.log( fails ? `${ fails } FAILED` : 'ALL PASSED' );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
