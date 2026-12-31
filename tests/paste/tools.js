// Day 6 check: Tools → Hindi Converter, Settings → Writing, Plugins "Settings" link,
// Contributor access, Hindi (hi_IN) translations, uninstall.
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip FX=tests/paste I18N=bin/i18n/build WPV=7.2 PHPV=8.3 NODE_PATH=node_modules node tests/paste/tools.js
// The zip must contain the shrikant-hindi-paste-converter folder (without tests/).
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const path = require( 'path' );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const FX = process.env.FX;
const fx = ( f ) => fs.readFileSync( path.join( FX, f ), 'utf8' );
const I18N = process.env.I18N;
const lang = fs.readdirSync( I18N ).filter( ( f ) => /\.(mo|json)$/.test( f ) ).map( ( f ) => [ f, fs.readFileSync( path.join( I18N, f ) ).toString( 'base64' ) ] );

// Test-only helpers: read the option, log in as another user, run uninstall.
const MU = `<?php
add_action( 'init', function () {
	if ( isset( $_GET['shpc_t'] ) ) {
		$t = $_GET['shpc_t'];
		if ( 'opt' === $t ) { wp_send_json( get_option( 'shpc_settings', 'GONE' ) ); }
		if ( 'as' === $t ) { $u = get_user_by( 'login', $_GET['u'] ); wp_clear_auth_cookie(); wp_set_current_user( $u->ID ); wp_set_auth_cookie( $u->ID ); wp_safe_redirect( admin_url( $_GET['to'] ) ); exit; }
		if ( 'meta' === $t ) { global $wpdb; wp_send_json( (int) $wpdb->get_var( "SELECT COUNT(*) FROM $wpdb->usermeta WHERE meta_key = 'shpc_hide_epaper_note'" ) ); }
		if ( 'lang' === $t ) { update_user_meta( get_current_user_id(), 'locale', $_GET['l'] ); wp_send_json( 'ok' ); }
	}
}, 1 );`;
let langPhp = "@mkdir( '/wordpress/wp-content/languages' ); @mkdir( '/wordpress/wp-content/languages/plugins' );";
lang.forEach( ( [ f, b ] ) => { langPhp += ` file_put_contents( '/wordpress/wp-content/languages/plugins/${ f }', base64_decode( '${ b }' ) );`; } );
const steps = [
	{ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true } },
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close(); @mkdir( '/wordpress/wp-content/mu-plugins' ); file_put_contents( '/wordpress/wp-content/mu-plugins/shpc-test.php', base64_decode( '" + Buffer.from( MU ).toString( 'base64' ) + "' ) ); " + langPhp },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_user_meta( 1, 'show_welcome_panel', 0 ); wp_insert_user( array( 'user_login' => 'reporter', 'user_pass' => 'reporter-pass-123', 'user_email' => 'reporter@example.org', 'role' => 'contributor' ) );" },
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
	const phpErr = [];
	page.on( 'pageerror', ( e ) => jsErr.push( e.message ) );
	page.on( 'console', ( m ) => m.type() === 'error' && ! /favicon|Failed to load|ERR_|Permissions policy violation/.test( m.text() ) && jsErr.push( m.text().slice( 0, 300 ) ) );
	await page.goto( 'https://playground.wordpress.net/?mode=seamless#' + encodeURIComponent( JSON.stringify( blueprint ) ), { timeout: 120000 } );
	let wp;
	for ( let i = 0; i < 300 && ! wp; i++ ) {
		wp = page.frames().find( ( f ) => /\/scope:[^/]+\/wp-admin\//.test( f.url() ) );
		if ( ! wp ) await page.waitForTimeout( 500 );
	}
	const base = wp.url().replace( /\/wp-admin\/.*$/, '' );
	const go = async ( p ) => {
		await wp.goto( base + p );
		await wp.waitForLoadState( 'domcontentloaded' );
		await page.waitForTimeout( 600 );
		const notices = await wp.evaluate( () => ( document.body.innerText.match( /(Warning|Notice|Deprecated|Fatal error): [^\n]+/g ) || [] ) );
		notices.forEach( ( n ) => phpErr.push( p + ': ' + n ) );
	};
	const opt = async () => JSON.parse( await wp.evaluate( async ( u ) => ( await fetch( u ) ).text(), base + '/?shpc_t=opt' ) );
	const tools = '/wp-admin/tools.php?page=shrikant-hindi-paste-converter';

	await go( tools );
	console.log( 'WordPress', await wp.evaluate( () => ( document.body.className.match( /branch-[0-9-]+/ ) || [ '?' ] )[ 0 ] ) );
	await wp.waitForFunction( () => window.shpcConverter && document.getElementById( 'shpc-input' ), null, { timeout: 60000 } );

	// --- Tools page as admin ---
	let r = await wp.evaluate( () => ( {
		menu: !! document.querySelector( '#menu-tools a[href*="page=shrikant-hindi-paste-converter"]' ),
		settingsLink: !! document.querySelector( '.shpc-tools a[href*="options-writing.php#shpc-settings"]' ),
		h1: document.querySelector( '.shpc-tools h1' ).textContent,
	} ) );
	check( 'Tools menu item, page title, link to Settings → Writing for admin', r.menu && r.settingsLink && r.h1 === 'Hindi Converter', JSON.stringify( r ) );

	r = await wp.evaluate( () => { const n = document.querySelector( '.shpc-epaper-note' ); return n && { text: n.textContent.replace( /\s+/g, ' ' ).trim(), href: n.querySelector( 'p a' ).getAttribute( 'href' ), x: !! n.querySelector( '.notice-dismiss' ) }; } );
	check( 'SK ePaper note on the Tools page, with Add Plugins link and ×', r && /SK ePaper Manager/.test( r.text ) && /plugin-install\.php\?s=sk-epaper-manager/.test( r.href ) && r.x, JSON.stringify( r ) );
	await wp.click( '.shpc-epaper-note .notice-dismiss' );
	await page.waitForTimeout( 1500 );
	await go( tools );
	r = await wp.evaluate( () => !! document.querySelector( '.shpc-epaper-note' ) );
	check( 'closed note stays closed after reload', ! r, r );
	r = await wp.evaluate( async () => ( await fetch( ajaxurl, { method: 'POST', credentials: 'same-origin', body: new URLSearchParams( { action: 'shpc_dismiss_epaper_note', _ajax_nonce: 'bad' } ) } ) ).status );
	check( 'closing without a valid nonce is refused', r === 403, r );

	await wp.fill( '#shpc-input', KRUTI + '\n\nnwljk iSjkxzkQ' );
	r = await wp.evaluate( () => ( { out: document.getElementById( 'shpc-output' ).value, count: document.getElementById( 'shpc-count' ).textContent } ) );
	check( 'Kruti → Unicode live, paragraph count', r.out.split( '\n' )[ 0 ] === 'मौसम विभाग के अनुसार अगले 48 घंटों में हल्की बारिश हो सकती है।' && /2 paragraphs/.test( r.count ), JSON.stringify( r ) );

	await wp.click( 'button[data-dir="u2k"]' );
	r = await wp.evaluate( () => ( {
		in: document.getElementById( 'shpc-input' ).value,
		out: document.getElementById( 'shpc-output' ).value,
		label: document.querySelector( 'label[for="shpc-input"]' ).textContent,
		pressed: document.querySelector( 'button[data-dir="u2k"]' ).getAttribute( 'aria-pressed' ),
	} ) );
	check( 'switch direction: result moves to the input, reverse gives Kruti back', r.in.startsWith( UNI ) && r.out.startsWith( KRUTI ) && r.label === 'Unicode Hindi' && r.pressed === 'true', JSON.stringify( r ) );

	await wp.fill( '#shpc-input', 'कीमत ₹ 500' );
	r = await wp.evaluate( () => { const m = document.getElementById( 'shpc-missing' ); return { hidden: m.hidden, text: m.textContent }; } );
	check( 'character with no Kruti Dev form is listed', ! r.hidden && /1 character has no Kruti Dev form/.test( r.text ) && /₹/.test( r.text ), JSON.stringify( r ) );

	await wp.click( '#shpc-swap' );
	r = await wp.evaluate( () => ( { pressed: document.querySelector( 'button[data-dir="k2u"]' ).getAttribute( 'aria-pressed' ), hint: document.getElementById( 'shpc-hint' ).textContent, in: document.getElementById( 'shpc-input' ).value } ) );
	check( '⇄ swaps back to Kruti → Unicode, hint follows', r.pressed === 'true' && /For the website/.test( r.hint ) && r.in.startsWith( 'dher' ), JSON.stringify( r ) );
	await wp.click( '#shpc-clear' );
	r = await wp.evaluate( () => document.getElementById( 'shpc-copy' ).disabled );
	check( 'Copy is disabled while there is no result', r === true, r );
	r = await wp.evaluate( () => ( { in: document.getElementById( 'shpc-input' ).value, out: document.getElementById( 'shpc-output' ).value, count: document.getElementById( 'shpc-count' ).textContent } ) );
	check( 'Clear empties both boxes', r.in === '' && r.out === '' && r.count === '', JSON.stringify( r ) );

	await wp.click( '#shpc-report' );
	r = await wp.evaluate( () => document.getElementById( 'shpc-status' ).textContent );
	check( 'Report with empty box asks for the text', /Paste the text that came out wrong first/.test( r ), r );

	// Word HTML with English words in Calibri: font-aware, English stays.
	r = await wp.evaluate( async ( h ) => {
		const el = document.getElementById( 'shpc-input' );
		el.focus();
		const plain = 'ekSle foHkkx Police';
		const dt = new DataTransfer();
		dt.setData( 'text/html', h );
		dt.setData( 'text/plain', plain );
		const ev = new ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
		el.dispatchEvent( ev );
		if ( ! ev.defaultPrevented ) document.execCommand( 'insertText', false, plain );
		await new Promise( ( res ) => setTimeout( res, 300 ) );
		return { in: el.value, out: document.getElementById( 'shpc-output' ).value };
	}, '<p><span style="font-family:\'Kruti Dev 010\'">ekSle foHkkx</span> <span style="font-family:Calibri">Police</span></p>' );
	check( 'Word paste: Kruti Dev part converted, English kept (font names)', r.out === 'मौसम विभाग Police', JSON.stringify( r ) );

	await wp.click( '#shpc-report' );
	r = await wp.evaluate( () => { const s = document.getElementById( 'shpc-status' ); const a = s.querySelector( 'a' ); return { text: s.textContent, href: a && a.href, target: a && a.target }; } );
	check( 'Report: copied message + support forum link (new tab)', /Copied the text/.test( r.text ) && r.href === 'https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/' && r.target === '_blank', JSON.stringify( r ) );

	await wp.click( '#shpc-copy' );
	r = await wp.evaluate( () => document.getElementById( 'shpc-status' ).textContent );
	check( 'Copy says Copied.', r === 'Copied.', r );

	// --- Plugins page link ---
	await go( '/wp-admin/plugins.php' );
	r = await wp.evaluate( () => { const a = document.querySelector( 'tr[data-slug="shrikant-hindi-paste-converter"] .row-actions a[href*="options-writing.php"]' ); return a ? a.getAttribute( 'href' ) + ' ' + a.textContent : ''; } );
	check( 'Plugins page has a Settings link', /options-writing\.php#shpc-settings Settings/.test( r ), r );

	// --- Settings → Writing ---
	await go( '/wp-admin/options-writing.php' );
	r = await wp.evaluate( () => ( {
		section: !! document.querySelector( '#shpc-settings h2' ),
		paste: ( document.querySelector( 'input[name="shpc_settings[paste]"]:checked' ) || {} ).value,
		plain: ( document.querySelector( 'input[name="shpc_settings[plain]"]:checked' ) || {} ).value,
		digits: ( document.querySelector( 'input[name="shpc_settings[digits]"]:checked' ) || {} ).value,
		who: /Contributor and up/.test( document.getElementById( 'shpc-settings' ).textContent ),
	} ) );
	check( 'Writing section with defaults convert / ask / keep', r.section && r.paste === 'convert' && r.plain === 'ask' && r.digits === 'keep' && r.who, JSON.stringify( r ) );

	await wp.check( 'input[name="shpc_settings[paste]"][value="off"]' );
	await wp.check( 'input[name="shpc_settings[digits]"][value="devanagari"]' );
	// A value that is not one of the choices must not be saved.
	await wp.evaluate( () => { document.querySelector( 'input[name="shpc_settings[plain]"][value="off"]' ).value = '<script>x</script>'; document.querySelector( 'input[name="shpc_settings[plain]"]:not([value="ask"])' ).checked = true; const f = document.querySelector( 'form[action="options.php"]' ); const extra = document.createElement( 'input' ); extra.type = 'hidden'; extra.name = 'shpc_settings[evil]'; extra.value = '1'; f.appendChild( extra ); } );
	await Promise.all( [ wp.waitForNavigation(), wp.click( '#submit' ) ] );
	await page.waitForTimeout( 600 );
	r = await opt();
	check( 'save: paste=off, digits=devanagari, bad value → default, unknown key dropped', JSON.stringify( r ) === JSON.stringify( { paste: 'off', plain: 'ask', digits: 'devanagari' } ), JSON.stringify( r ) );
	r = await wp.evaluate( () => ( {
		paste: ( document.querySelector( 'input[name="shpc_settings[paste]"]:checked' ) || {} ).value,
		digits: ( document.querySelector( 'input[name="shpc_settings[digits]"]:checked' ) || {} ).value,
	} ) );
	check( 'saved choices are shown after reload', r.paste === 'off' && r.digits === 'devanagari', JSON.stringify( r ) );

	// Effect of the settings.
	await go( tools );
	await wp.fill( '#shpc-input', 'vxys 48 ?kaVs' );
	r = await wp.evaluate( () => document.getElementById( 'shpc-output' ).value );
	check( 'digits=devanagari on the Tools page', r === 'अगले ४८ घंटे', r );
	await go( '/wp-admin/post-new.php' );
	await wp.waitForFunction( () => window.shpcSettings, null, { timeout: 120000 } );
	r = await wp.evaluate( () => window.shpcSettings );
	check( 'editor gets the saved settings', r.paste === 'off' && r.digits === 'devanagari', JSON.stringify( r ) );

	// --- Hindi ---
	await wp.evaluate( async ( u ) => ( await fetch( u ) ).text(), base + '/?shpc_t=lang&l=hi_IN' );
	await go( tools );
	await wp.waitForFunction( () => document.getElementById( 'shpc-count' ), null, { timeout: 60000 } );
	await wp.fill( '#shpc-input', 'ekSle\nfoHkkx' );
	r = await wp.evaluate( () => ( { h1: document.querySelector( '.shpc-tools h1' ).textContent, clear: document.getElementById( 'shpc-clear' ).textContent, count: document.getElementById( 'shpc-count' ).textContent, menu: ( document.querySelector( '#menu-tools a[href*="page=shrikant-hindi-paste-converter"]' ) || {} ).textContent } ) );
	check( 'hi_IN: PHP strings (title, button, menu) in Hindi', r.h1 === 'हिंदी कन्वर्टर' && r.clear === 'साफ़ करें' && r.menu === 'हिंदी कन्वर्टर', JSON.stringify( r ) );
	check( 'hi_IN: JS strings (paragraph count) in Hindi', /2 पैराग्राफ़/.test( r.count ), r.count );
	await go( '/wp-admin/options-writing.php' );
	r = await wp.evaluate( () => document.querySelector( '#shpc-settings h2' ).textContent );
	check( 'hi_IN: Writing section in Hindi', r === 'हिंदी पेस्ट कन्वर्टर', r );
	await wp.evaluate( async ( u ) => ( await fetch( u ) ).text(), base + '/?shpc_t=lang&l=' );

	// --- Contributor ---
	await go( '/?shpc_t=as&u=reporter&to=' + encodeURIComponent( 'tools.php?page=shrikant-hindi-paste-converter' ) );
	await page.waitForTimeout( 800 );
	r = await wp.evaluate( () => ( {
		user: ( document.querySelector( '#wp-admin-bar-my-account .display-name' ) || {} ).textContent,
		tool: !! document.getElementById( 'shpc-input' ),
		settingsLink: !! document.querySelector( '.shpc-tools a[href*="options-writing"]' ),
		note: ( document.querySelector( '.shpc-epaper-note p a' ) || {} ).href,
	} ) );
	check( 'Contributor: note links to WordPress.org (cannot install plugins)', r.note === 'https://wordpress.org/plugins/sk-epaper-manager/', r.note );
	await wp.click( '.shpc-epaper-note .notice-dismiss' );
	await page.waitForTimeout( 1500 );
	check( 'Contributor: Tools page works, no Settings link', r.user === 'reporter' && r.tool && ! r.settingsLink, JSON.stringify( r ) );
	await wp.fill( '#shpc-input', 'ekSle' );
	r = await wp.evaluate( () => document.getElementById( 'shpc-output' ).value );
	check( 'Contributor: converts', r === 'मौसम', r );
	await go( '/wp-admin/options-writing.php' );
	r = await wp.evaluate( () => ( { section: !! document.getElementById( 'shpc-settings' ), body: document.body.innerText.slice( 0, 200 ) } ) );
	check( 'Contributor: no access to Settings → Writing', ! r.section && /not allowed/i.test( r.body ), JSON.stringify( r ) );

	// --- Uninstall ---
	await go( '/?shpc_t=as&u=admin&to=plugins.php' );
	await page.waitForTimeout( 800 );
	await Promise.all( [ wp.waitForNavigation(), wp.click( 'tr[data-slug="shrikant-hindi-paste-converter"] .deactivate a' ) ] );
	await page.waitForTimeout( 600 );
	wp.once( 'dialog', ( d ) => d.accept() );
	page.once( 'dialog', ( d ) => d.accept() );
	await wp.click( 'tr[data-slug="shrikant-hindi-paste-converter"] .delete a' );
	await wp.waitForFunction( () => document.querySelector( 'tr.plugin-deleted-tr' ) || /deleted/i.test( document.body.innerText ), null, { timeout: 60000 } ).catch( () => {} );
	await page.waitForTimeout( 1000 );
	r = await opt();
	check( 'delete plugin removes shpc_settings', r === 'GONE', JSON.stringify( r ) );
	r = JSON.parse( await wp.evaluate( async ( u ) => ( await fetch( u ) ).text(), base + '/?shpc_t=meta' ) );
	check( 'delete plugin removes the "note closed" user meta (2 users had it)', r === 0, r );

	console.log( '\nPHP notices:', phpErr.length, phpErr.slice( 0, 5 ) );
	console.log( 'JS errors:', jsErr.length, jsErr.slice( 0, 5 ) );
	console.log( fails || phpErr.length ? `${ fails } FAILED` : 'ALL PASSED' );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
