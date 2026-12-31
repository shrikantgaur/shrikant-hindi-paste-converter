// Real keyboard paste (Ctrl/⌘+V from the system clipboard) for two matrix cases,
// in the block editor, the Classic Visual tab and the Text tab. Chrome cleans HTML written by the Clipboard API, so Word's <style> rules can't be tested this way.
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip WPV=7.2 PHPV=8.3 NODE_PATH=node_modules node tests/paste/real-paste.js
// The zip must contain the shrikant-hindi-paste-converter folder (without tests/).
// The HTML files follow the clipboard formats of each program; they are written
// by us, not copied from a real desk. Real files are still needed.
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const path = require( 'path' );
const DIR = path.join( __dirname, 'matrix' );
const cases = JSON.parse( fs.readFileSync( path.join( DIR, 'matrix.json' ), 'utf8' ) ).map( ( c ) => ( {
	...c,
	data: c.html ? { 'text/html': fs.readFileSync( path.join( DIR, c.html ), 'utf8' ), 'text/plain': c.plain } : { 'text/plain': fs.readFileSync( path.join( DIR, c.text ), 'utf8' ) },
} ) );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const MU = "<?php add_filter( 'use_block_editor_for_post', function ( $use ) { return empty( $_GET['classic'] ) ? $use : false; } );";
const steps = [
	{ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true } },
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close(); @mkdir( '/wordpress/wp-content/mu-plugins' ); file_put_contents( '/wordpress/wp-content/mu-plugins/classic.php', base64_decode( '" + Buffer.from( MU ).toString( 'base64' ) + "' ) );" },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_user_meta( 1, 'wp_persisted_preferences', array( 'core/edit-post' => array( 'welcomeGuide' => false ), 'core' => array( 'welcomeGuide' => false ), '_modified' => '2026-01-01T00:00:00.000Z' ) );" },
];
const blueprint = { landingPage: '/wp-admin/', preferredVersions: { php: process.env.PHPV || '8.3', wp: process.env.WPV || 'latest' }, login: true, steps };
const LEFTOVER = /ekSle|foHkkx|iqfyl|;krk;kr|ckfj|vkbZVhvks|fnYyh/;
let fails = 0;
const rows = [];

( async () => {
	const browser = await chromium.launch( { channel: process.env.CHANNEL } );
	const ctx = await browser.newContext( { viewport: { width: 1400, height: 1000 } } );
	await ctx.grantPermissions( [ 'clipboard-read', 'clipboard-write' ] );
	const page = await ctx.newPage();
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
	const helpers = () => {
		window.T = {
			sleep: ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) ),
			fire( el, data ) {
				const win = el.ownerDocument.defaultView;
				const dt = new win.DataTransfer();
				Object.keys( data ).forEach( ( k ) => dt.setData( k, data[ k ] ) );
				const ev = new win.ClipboardEvent( 'paste', { clipboardData: dt, bubbles: true, cancelable: true } );
				el.dispatchEvent( ev );
				return ev.defaultPrevented;
			},
			click( root, re ) {
				const b = root && Array.from( root.querySelectorAll( 'button' ) ).find( ( x ) => re.test( x.textContent ) );
				if ( b ) {
					const o = { bubbles: true, cancelable: true, view: window };
					b.dispatchEvent( new MouseEvent( 'mousedown', o ) );
					b.dispatchEvent( new MouseEvent( 'mouseup', o ) );
					b.click();
				}
				return !! b;
			},
		};
	};

	const KEY = process.platform === 'darwin' ? 'Meta+V' : 'Control+V';
	const setClip = ( data ) => page.evaluate( async ( data ) => {
		const item = {};
		Object.keys( data ).forEach( ( k ) => ( item[ k ] = new Blob( [ data[ k ] ], { type: k } ) ) );
		await navigator.clipboard.write( [ new ClipboardItem( item ) ] );
	}, data );
	const gd = cases.find( ( c ) => /Google/.test( c.source ) );
	const wa = cases.find( ( c ) => /WhatsApp/.test( c.source ) );
	await wp.goto( base + '/wp-admin/post-new.php' );
	await wp.waitForFunction( () => window.wp && wp.data && wp.data.select( 'core/editor' ).getCurrentPostId() && window.shpcEditor, null, { timeout: 120000 } );
	await page.waitForTimeout( 1500 );
	const branch = await wp.evaluate( () => ( document.body.className.match( /branch-[0-9-]+/ ) || [ '?' ] )[ 0 ] );
	const canvas = wp.frameLocator( 'iframe[name="editor-canvas"]' );
	for ( const c of [ gd, wa ] ) {
		await wp.evaluate( () => { const b = wp.blocks.createBlock( 'core/paragraph' ); wp.data.dispatch( 'core/editor' ).resetEditorBlocks( [ b ] ); } );
		await page.waitForTimeout( 400 );
		await canvas.locator( 'p[data-block]' ).first().click();
		await setClip( c.data );
		await page.keyboard.press( KEY );
		await page.waitForTimeout( 900 );
		if ( c.ask ) { await wp.locator( '.shpc-ask button:has-text("Convert")' ).click().catch( () => {} ); await page.waitForTimeout( 900 ); }
		rows.push( [ c, 'Block editor', await wp.evaluate( () => wp.data.select( 'core/editor' ).getEditedPostContent() ) ] );
	}
	await wp.goto( base + '/wp-admin/post-new.php?classic=1' );
	await wp.waitForFunction( () => window.tinymce && tinymce.get( 'content' ) && tinymce.get( 'content' ).initialized && window.shpcClassic, null, { timeout: 120000 } );
	await page.waitForTimeout( 800 );
	for ( const c of [ gd, wa ] ) {
		await wp.evaluate( () => { if ( document.getElementById( 'wp-content-wrap' ).classList.contains( 'html-active' ) ) switchEditors.go( 'content', 'tmce' ); tinymce.get( 'content' ).setContent( '' ); } );
		await wp.frameLocator( '#content_ifr' ).locator( 'body' ).click();
		await setClip( c.data );
		await page.keyboard.press( KEY );
		await page.waitForTimeout( 900 );
		if ( c.ask ) { await wp.locator( '.shpc-notice button:has-text("Convert")' ).click().catch( () => {} ); await page.waitForTimeout( 900 ); }
		rows.push( [ c, 'Classic, Visual', await wp.evaluate( () => tinymce.get( 'content' ).getContent() ) ] );
		await wp.evaluate( () => { switchEditors.go( 'content', 'html' ); document.getElementById( 'content' ).value = ''; } );
		await wp.locator( '#content' ).click();
		await setClip( c.data );
		await page.keyboard.press( KEY );
		await page.waitForTimeout( 700 );
		if ( c.ask ) { await wp.locator( '.shpc-notice button:has-text("Convert")' ).click().catch( () => {} ); await page.waitForTimeout( 500 ); }
		rows.push( [ c, 'Classic, Text', await wp.evaluate( () => document.getElementById( 'content' ).value ) ] );
	}
	cases.splice( 0, cases.length, gd, wa );
	console.log( 'WordPress', branch, '\n' );
	console.log( '| Source | Block editor | Classic, Visual | Classic, Text |' );
	console.log( '|---|---|---|---|' );
	for ( const c of cases ) {
		const cells = [ 'Block editor', 'Classic, Visual', 'Classic, Text' ].map( ( where ) => {
			const out = rows.find( ( r ) => r[ 0 ] === c && r[ 1 ] === where )[ 2 ];
			const text = out.replace( /<[^>]+>/g, ' ' ).replace( /&nbsp;/g, ' ' ).replace( /\s+/g, ' ' );
			const missing = c.expect.filter( ( e ) => ! text.includes( e ) );
			const left = LEFTOVER.test( text );
			const ok = ! missing.length && ! left;
			if ( ! ok ) {
				fails++;
				console.error( `FAIL ${ c.source } / ${ where }: missing ${ JSON.stringify( missing ) }${ left ? ', Kruti Dev left' : '' }\n     ${ text.slice( 0, 300 ) }` );
			}
			return ok ? 'ok' : 'FAIL';
		} );
		console.log( `| ${ c.source } | ${ cells.join( ' | ' ) } |` );
	}
	console.log( '\nJS errors:', jsErr.length, jsErr.slice( 0, 5 ) );
	console.log( fails ? `${ fails } FAILED` : 'ALL PASSED' );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
