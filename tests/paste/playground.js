// Day 3 check: pastes the files in this folder into the real block editor in WordPress Playground.
// Run from a folder that has playwright in node_modules, for example:
//   ZIP=/path/plugin.zip FX=tests/paste WPV=7.2 PHPV=8.3 NODE_PATH=node_modules node tests/paste/playground.js
// The zip must contain the shrikant-hindi-paste-converter folder (without tests/).
// Day 3: paste into the real block editor in Playground.
const { chromium } = require( 'playwright' );
const fs = require( 'fs' );
const path = require( 'path' );
const zip = fs.readFileSync( process.env.ZIP ).toString( 'base64' );
const FX = process.env.FX;
const fx = ( f ) => fs.readFileSync( path.join( FX, f ), 'utf8' );
const steps = [
	{ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true } },
	{ step: 'runPHP', code: "<?php $z = new ZipArchive(); file_put_contents( '/tmp/p.zip', base64_decode( '" + zip + "' ) ); $z->open( '/tmp/p.zip' ); $z->extractTo( '/wordpress/wp-content/plugins/' ); $z->close();" },
	{ step: 'activatePlugin', pluginPath: 'shrikant-hindi-paste-converter/shrikant-hindi-paste-converter.php' },
	{ step: 'runPHP', code: "<?php require_once '/wordpress/wp-load.php'; update_option( 'permalink_structure', '/%postname%/' ); $d = wp_insert_post( array( 'post_title' => \"fnYyh esa ckfj'k\", 'post_name' => 'fnyyh-esa-ckfjk', 'post_status' => 'draft', 'post_author' => 1 ) ); $p = wp_insert_post( array( 'post_title' => 'ekSle foHkkx', 'post_status' => 'publish', 'post_author' => 1 ) ); update_option( 'shpc_ids', array( $d, $p ) ); update_user_meta( 1, 'wp_persisted_preferences', array( 'core/edit-post' => array( 'welcomeGuide' => false ), 'core' => array( 'welcomeGuide' => false ), '_modified' => '2026-01-01T00:00:00.000Z' ) );" },
];
const blueprint = { landingPage: '/wp-admin/', preferredVersions: { php: process.env.PHPV || '8.3', wp: process.env.WPV || 'latest' }, login: true, steps };
( async () => {
	const browser = await chromium.launch();
	const page = await ( await browser.newContext( { viewport: { width: 1400, height: 1000 } } ) ).newPage();
	const jsErr = [];
	page.on( 'pageerror', ( e ) => jsErr.push( e.message ) );
	page.on( 'console', ( m ) => m.type() === 'error' && ! /favicon|Failed to load/.test( m.text() ) && jsErr.push( m.text().slice( 0, 200 ) ) );
	await page.goto( 'https://playground.wordpress.net/?mode=seamless#' + encodeURIComponent( JSON.stringify( blueprint ) ), { timeout: 120000 } );
	let wp;
	for ( let i = 0; i < 300 && ! wp; i++ ) {
		wp = page.frames().find( ( f ) => /\/scope:[^/]+\/wp-admin\//.test( f.url() ) );
		if ( ! wp ) await page.waitForTimeout( 500 );
	}
	const base = wp.url().replace( /\/wp-admin\/.*$/, '' );
	const ids = await ( async () => {
		await wp.goto( base + '/wp-admin/edit.php?post_status=all&post_type=post' );
		return wp.$$eval( '#the-list tr', ( rows ) => rows.map( ( r ) => [ r.id.replace( 'post-', '' ), r.querySelector( '.row-title' ).textContent ] ) );
	} )();
	const open = async ( url ) => {
		await wp.goto( base + url );
		await wp.waitForFunction( () => window.wp && wp.data && wp.data.select( 'core/editor' ).getCurrentPostId() && window.shpcEditor, null, { timeout: 120000 } );
		await wp.evaluate( () => { try { wp.data.dispatch( 'core/preferences' ).set( 'core/edit-post', 'welcomeGuide', false ); } catch ( e ) {} } );
		await page.waitForTimeout( 1500 );
	};
	// Paste HTML into a fresh paragraph (or the title, or a given block type).
	const paste = ( html, where ) => wp.evaluate( async ( [ html, where ] ) => {
		const { dispatch, select } = wp.data;
		const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );
		const canvas = document.querySelector( 'iframe[name="editor-canvas"]' );
		const doc = canvas ? canvas.contentDocument : document;
		let el;
		if ( where === 'title' ) {
			dispatch( 'core/editor' ).editPost( { title: '' } );
			await sleep( 300 );
			el = doc.querySelector( '.editor-post-title__input, .wp-block-post-title' );
		} else {
			const block = wp.blocks.createBlock( where || 'core/paragraph' );
			dispatch( 'core/editor' ).resetEditorBlocks( [ block ] );
			await sleep( 300 );
			dispatch( 'core/block-editor' ).selectBlock( block.clientId );
			await sleep( 300 );
			el = doc.querySelector( `[data-block="${ block.clientId }"]` );
			el = el.matches( '[contenteditable]' ) ? el : el.querySelector( '[contenteditable]' ) || el;
		}
		el.focus();
		const sel = doc.defaultView.getSelection();
		const range = doc.createRange();
		range.selectNodeContents( el );
		if ( where !== 'title' ) range.collapse( false );
		sel.removeAllRanges();
		sel.addRange( range );
		const win = doc.defaultView;
		const data = new win.DataTransfer();
		data.setData( 'text/html', html );
		data.setData( 'text/plain', new win.DOMParser().parseFromString( html, 'text/html' ).body.textContent );
		el.dispatchEvent( new win.ClipboardEvent( 'paste', { clipboardData: data, bubbles: true, cancelable: true } ) );
		await sleep( 800 );
		const notices = select( 'core/notices' ).getNotices().map( ( n ) => n.id + ': ' + n.content );
		return {
			title: select( 'core/editor' ).getEditedPostAttribute( 'title' ),
			slug: select( 'core/editor' ).getEditedPostAttribute( 'slug' ),
			blocks: select( 'core/block-editor' ).getBlocks().map( ( b ) => b.name.replace( 'core/', '' ) + ( b.innerBlocks.length ? '[' + b.innerBlocks.length + ']' : '' ) ).join( ' ' ),
			content: select( 'core/editor' ).getEditedPostContent().replace( /<!--[^>]*-->/g, '' ).replace( /\s*\n\s*/g, ' ' ).trim(),
			notices,
		};
	}, [ html, where ] );
	const clearNotices = () => wp.evaluate( () => wp.data.select( 'core/notices' ).getNotices().forEach( ( n ) => wp.data.dispatch( 'core/notices' ).removeNotice( n.id ) ) );
	const show = ( label, r ) => console.log( `\n== ${ label }\n blocks: ${ r.blocks }\n content: ${ r.content.slice( 0, 700 ) }\n notices: ${ r.notices.join( ' | ' ) || '(none)' }` );

	await open( '/wp-admin/post-new.php' );
	console.log( 'WP', await wp.evaluate( () => document.querySelector( '#footer-upgrade' )?.textContent || wp.data.select( 'core' ).getSite?.()?.version || '' ), '| canvas iframe:', await wp.evaluate( () => !! document.querySelector( 'iframe[name="editor-canvas"]' ) ) );
	show( 'Word: Kruti + English spans, heading, bold, list, split word', await paste( fx( 'word-spans.html' ) ) );
	await clearNotices();
	show( 'Word: whole document in Kruti Dev (style rule only)', await paste( fx( 'word-default-font.html' ) ) );
	await clearNotices();
	show( 'Google Docs', await paste( fx( 'gdocs.html' ) ) );
	// Undo
	const undo = await wp.evaluate( async () => {
		const n = wp.data.select( 'core/notices' ).getNotices().find( ( x ) => x.id === 'shpc-converted' );
		n.actions[ 0 ].onClick();
		await new Promise( ( r ) => setTimeout( r, 500 ) );
		return wp.data.select( 'core/editor' ).getEditedPostContent().replace( /<!--[^>]*-->/g, '' ).trim() || '(empty paragraph)';
	} );
	console.log( '\n== Undo after Google Docs paste -> content:', undo );
	await clearNotices();
	show( 'Chanakya font (not supported)', await paste( fx( 'chanakya.html' ) ) );
	await clearNotices();
	show( 'English only', await paste( fx( 'english.html' ) ) );
	await clearNotices();
	show( 'Into a code block', await paste( fx( 'gdocs.html' ), 'core/code' ) );
	await clearNotices();

	// Title + slug on a draft that already has a slug made from the Kruti title.
	const draft = ids.find( ( r ) => /fnYyh/.test( r[ 1 ] ) )[ 0 ];
	await open( `/wp-admin/post.php?post=${ draft }&action=edit` );
	let r = await paste( fx( 'title.html' ), 'title' );
	console.log( `\n== Title paste on a draft: title "${ r.title }", slug "${ r.slug }" (was fnyyh-esa-ckfjk) | notices: ${ r.notices.join( ' | ' ) }` );
	await clearNotices();
	const pub = ids.find( ( r ) => /ekSle/.test( r[ 1 ] ) )[ 0 ];
	await open( `/wp-admin/post.php?post=${ pub }&action=edit` );
	r = await paste( '<span style="font-family:\'Kruti Dev 010\'">ekSle foHkkx</span>', 'title' );
	console.log( `\n== Title paste on a published post: title "${ r.title }", slug "${ r.slug }" | notices: ${ r.notices.join( ' | ' ) }` );

	console.log( '\nJS errors:', jsErr.length, jsErr.slice( 0, 4 ) );
	await browser.close();
} )().catch( ( e ) => { console.error( e ); process.exit( 1 ); } );
