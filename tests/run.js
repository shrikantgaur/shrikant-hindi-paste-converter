#!/usr/bin/env node
/**
 * Conversion tests: node tests/run.js
 *
 * 1. Every rule in tests/rules.js must pass.
 * 2. Every story pair in tests/corpus (name.kruti.txt + name.unicode.txt) is
 *    converted and compared character by character. Overall accuracy must be
 *    at least 99.5 %.
 * 3. Unicode → Kruti Dev cases (tests/reverse.js), including what is reported
 *    as missing.
 * 4. Round trip: each corpus story, Unicode → Kruti Dev → Unicode, unchanged.
 * 5. Detection (tests/detect.js) and font names (tests/fonts.js).
 * 6. English kept in text without a font name (tests/english.js), and no Hindi
 *    word of the corpus or the word list taken for English.
 */
'use strict';
const fs = require( 'fs' );
const path = require( 'path' );
const { krutiToUnicode, toKruti, unicodeToKruti, looksLikeKruti, fontKind } = require( '../assets/js/converter.js' );

const GATE = 99.5;
let failed = false;

// Levenshtein distance over code points.
function distance( a, b ) {
	a = Array.from( a );
	b = Array.from( b );
	let prev = Array.from( { length: b.length + 1 }, ( _, j ) => j );
	for ( let i = 1; i <= a.length; i++ ) {
		const cur = [ i ];
		for ( let j = 1; j <= b.length; j++ ) {
			cur[ j ] = Math.min( prev[ j ] + 1, cur[ j - 1 ] + 1, prev[ j - 1 ] + ( a[ i - 1 ] === b[ j - 1 ] ? 0 : 1 ) );
		}
		prev = cur;
	}
	return prev[ b.length ];
}

function firstDiff( got, want ) {
	const g = got.split( /\s+/ );
	const w = want.split( /\s+/ );
	for ( let i = 0; i < Math.max( g.length, w.length ); i++ ) {
		if ( g[ i ] !== w[ i ] ) {
			return `word ${ i + 1 }: got "${ g[ i ] }" want "${ w[ i ] }"`;
		}
	}
	return '';
}

// 1. Rules.
const rules = require( './rules.js' );
let ruleFails = 0;
rules.forEach( ( [ kruti, want, note ] ) => {
	const got = krutiToUnicode( kruti );
	if ( got !== want.normalize( 'NFC' ) && got !== want ) {
		ruleFails++;
		console.log( `  FAIL rule "${ note }": ${ kruti } -> ${ got } (want ${ want })` );
	}
} );
console.log( `Rules: ${ rules.length - ruleFails }/${ rules.length } pass` );
if ( ruleFails ) {
	failed = true;
}

// 2. Corpus.
const dir = path.join( __dirname, 'corpus' );
const stories = fs.readdirSync( dir ).filter( ( f ) => f.endsWith( '.kruti.txt' ) ).sort();
let chars = 0;
let errors = 0;
stories.forEach( ( f ) => {
	const name = f.replace( '.kruti.txt', '' );
	const kruti = fs.readFileSync( path.join( dir, f ), 'utf8' ).trim();
	const want = fs.readFileSync( path.join( dir, name + '.unicode.txt' ), 'utf8' ).trim();
	const got = krutiToUnicode( kruti );
	const d = distance( got, want );
	const n = Array.from( want ).length;
	chars += n;
	errors += d;
	const pct = ( ( 1 - d / n ) * 100 ).toFixed( 2 );
	console.log( `  ${ d ? 'DIFF' : 'ok  ' } ${ name }: ${ pct } %${ d ? '  ' + firstDiff( got, want ) : '' }` );
} );
const total = chars ? ( 1 - errors / chars ) * 100 : 0;
console.log( `Corpus: ${ stories.length } stories, ${ chars } characters, accuracy ${ total.toFixed( 2 ) } % (gate ${ GATE } %)` );
if ( total < GATE ) {
	failed = true;
}

// 3. Unicode → Kruti Dev.
const reverse = require( './reverse.js' );
let revFails = 0;
reverse.forEach( ( [ uni, want, miss, note ] ) => {
	const src = uni.replace( /\\u([0-9A-F]{4})/g, ( _, h ) => String.fromCharCode( parseInt( h, 16 ) ) );
	const r = toKruti( src );
	const gotMiss = r.missing.map( ( m ) => m.char ).join( '' );
	if ( r.text !== want || gotMiss !== miss ) {
		revFails++;
		console.log( `  FAIL reverse "${ note }": ${ uni } -> ${ r.text } [${ gotMiss }] (want ${ want } [${ miss }])` );
	}
} );
console.log( `Unicode → Kruti Dev: ${ reverse.length - revFails }/${ reverse.length } pass` );
if ( revFails ) {
	failed = true;
}

// 4. Round trip over the corpus.
let tripFails = 0;
stories.forEach( ( f ) => {
	const name = f.replace( '.kruti.txt', '' );
	const uni = fs.readFileSync( path.join( dir, name + '.unicode.txt' ), 'utf8' ).trim();
	const kruti = unicodeToKruti( uni );
	const back = krutiToUnicode( kruti );
	const typed = fs.readFileSync( path.join( dir, f ), 'utf8' ).trim();
	const same = kruti === typed ? 'same keys as typed' : `keys differ from typed: ${ firstDiff( kruti, typed ) }`;
	if ( back !== uni ) {
		tripFails++;
		console.log( `  FAIL round trip ${ name }: ${ firstDiff( back, uni ) }` );
	} else {
		console.log( `  ok   round trip ${ name } (${ same })` );
	}
} );
// Single words (Hindi UI strings): Unicode → Kruti Dev → Unicode.
const words = fs.readFileSync( path.join( __dirname, 'roundtrip-words.txt' ), 'utf8' ).split( '\n' ).filter( Boolean );
const badWords = words.filter( ( w ) => krutiToUnicode( unicodeToKruti( w ) ) !== w );
console.log( `Round trip, single words: ${ words.length - badWords.length }/${ words.length }${ badWords.length ? '  e.g. ' + badWords.slice( 0, 5 ).join( ' ' ) : '' }` );
if ( tripFails || badWords.length ) {
	failed = true;
}

// 5. Detection and fonts.
const detect = require( './detect.js' );
let detFails = 0;
detect.cases.forEach( ( [ text, want, note ] ) => {
	const score = looksLikeKruti( text );
	const got = score >= detect.ASK ? 'kruti' : 'not';
	if ( got !== want ) {
		detFails++;
		console.log( `  FAIL detect "${ note }": ${ score } for ${ text }` );
	}
} );
console.log( `Detection: ${ detect.cases.length - detFails }/${ detect.cases.length } pass (ask at ${ detect.ASK })` );
const fonts = require( './fonts.js' );
let fontFails = 0;
fonts.forEach( ( [ family, want ] ) => {
	const r = fontKind( family );
	if ( ( r ? r.kind : null ) !== want ) {
		fontFails++;
		console.log( `  FAIL font ${ family }: ${ JSON.stringify( r ) } (want ${ want })` );
	}
} );
console.log( `Font names: ${ fonts.length - fontFails }/${ fonts.length } pass` );
if ( detFails || fontFails ) {
	failed = true;
}

// 6. English in text without a font name.
const english = require( './english.js' );
const keep = { keepEnglish: true };
let engFails = 0;
english.forEach( ( [ kruti, want, note ] ) => {
	const got = krutiToUnicode( kruti, keep );
	if ( got !== want ) {
		engFails++;
		console.log( `  FAIL english "${ note }": ${ kruti } -> ${ got } (want ${ want })` );
	}
} );
const hindi = stories.reduce(
	( all, f ) => all.concat( fs.readFileSync( path.join( dir, f.replace( '.kruti.', '.unicode.' ) ), 'utf8' ).match( /[\u0900-\u097F]+/g ) ),
	words
);
const taken = hindi.map( unicodeToKruti ).filter( ( k ) => krutiToUnicode( k, keep ) !== krutiToUnicode( k ) );
console.log( `English kept: ${ english.length - engFails }/${ english.length } pass, Hindi words taken for English: ${ taken.length } of ${ hindi.length }` );
if ( engFails || taken.length ) {
	failed = true;
}

process.exit( failed ? 1 : 0 );
