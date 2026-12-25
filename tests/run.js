#!/usr/bin/env node
/**
 * Conversion tests: node tests/run.js
 *
 * 1. Every rule in tests/rules.js must pass.
 * 2. Every story pair in tests/corpus (name.kruti.txt + name.unicode.txt) is
 *    converted and compared character by character. Overall accuracy must be
 *    at least 99.5 %.
 */
'use strict';
const fs = require( 'fs' );
const path = require( 'path' );
const { krutiToUnicode } = require( '../assets/js/converter.js' );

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
process.exit( failed ? 1 : 0 );
