/**
 * Kruti Dev 010 / DevLys 010 → Unicode Hindi.
 *
 * Plain functions with no WordPress dependency, so the same file runs in the
 * editor (window.shpcConverter) and in Node for the tests (module.exports).
 *
 * How it works:
 * 1. Word's AutoCorrect turns ' and " into curly quotes. In Kruti Dev those
 *    keys are letters (श् and ष्), so the curly forms are turned back first.
 * 2. The text is read left to right, always taking the longest Kruti Dev
 *    sequence that has a meaning (so "vks" is ओ, not अ + ो).
 *    A half letter followed by the danda key "k" is the full letter
 *    (Kruti Dev draws ख as "[k", स as "L" + "k", and so on).
 * 3. Two things are stored in a different order in Kruti Dev and are moved:
 *    - "f" (the ि sign) is typed before its consonant cluster; it goes after it.
 *    - "Z" (the reph, र् on top) is typed after its syllable; it goes before it.
 *
 * The character table follows the Kruti Dev 010 keyboard layout. Sequences
 * are grouped by what they produce; see tests/rules.js for worked examples.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
( function ( root, factory ) {
	if ( typeof module === 'object' && module.exports ) {
		module.exports = factory();
	} else {
		root.shpcConverter = factory();
	}
}( typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	const HALANT = '\u094D';
	const I_SIGN = '\u093F'; // ि
	const PRE_I = '\uE001'; // Placeholder for "f" until its consonant is known.
	const REPH = '\uE000'; // Placeholder for "Z" until its syllable is known.

	// Kind of each entry: H = half letter (ends in ्, completed by "k").
	const HALF = 'H';

	/**
	 * Kruti Dev sequence → Unicode. Longest sequences win when reading.
	 * Entries marked HALF can be completed by a following "k".
	 */
	const TABLE = [
		// Independent vowels.
		[ 'v‚', 'ऑ' ], [ 'vkS', 'औ' ], [ 'vks', 'ओ' ], [ 'vk', 'आ' ], [ 'v', 'अ' ],
		[ 'b±', 'ईं' ], [ 'bZ', 'ई' ], [ 'b', 'इ' ],
		[ 'm', 'उ' ], [ 'Å', 'ऊ' ], [ '_', 'ऋ' ],
		[ ',s', 'ऐ' ], [ ',', 'ए' ],

		// Consonants: full forms.
		[ 'd', 'क' ], [ '[k', 'ख' ], [ 'x', 'ग' ], [ '?k', 'घ' ], [ '³', 'ङ' ],
		[ 'p', 'च' ], [ 'N', 'छ' ], [ 't', 'ज' ], [ '>', 'झ' ], [ '¥', 'ञ' ],
		[ 'V', 'ट' ], [ 'B', 'ठ' ], [ 'M', 'ड' ], [ '<', 'ढ' ], [ '.k', 'ण' ],
		[ 'r', 'त' ], [ 'Fk', 'थ' ], [ 'n', 'द' ], [ '/k', 'ध' ], [ 'u', 'न' ],
		[ 'i', 'प' ], [ 'Q', 'फ' ], [ 'c', 'ब' ], [ 'Hk', 'भ' ], [ 'e', 'म' ],
		[ ';', 'य' ], [ 'j', 'र' ], [ 'y', 'ल' ], [ 'G', 'ळ' ], [ 'o', 'व' ],
		[ "'k", 'श' ], [ '"k', 'ष' ], [ 'l', 'स' ], [ 'g', 'ह' ],

		// Consonants: half forms (each also becomes full with a following "k").
		[ 'D', 'क्', HALF ], [ '[', 'ख्', HALF ], [ 'X', 'ग्', HALF ], [ '?', 'घ्', HALF ],
		[ 'P', 'च्', HALF ], [ 'T', 'ज्', HALF ], [ '÷', 'झ्', HALF ], [ '.', 'ण्', HALF ],
		[ 'R', 'त्', HALF ], [ 'F', 'थ्', HALF ], [ '/', 'ध्', HALF ], [ 'è', 'ध्', HALF ],
		[ 'U', 'न्', HALF ], [ 'I', 'प्', HALF ], [ '¶', 'फ्', HALF ], [ 'C', 'ब्', HALF ],
		[ 'H', 'भ्', HALF ], [ 'E', 'म्', HALF ], [ '¸', 'य्', HALF ], [ 'Y', 'ल्', HALF ],
		[ 'O', 'व्', HALF ], [ "'", 'श्', HALF ], [ 'Ü', 'श्', HALF ], [ '"', 'ष्', HALF ],
		[ 'L', 'स्', HALF ], [ 'º', 'ह्', HALF ], [ '{', 'क्ष्', HALF ], [ '«', 'त्र्', HALF ],
		[ 'Ù', 'त्त्', HALF ], [ '™', 'न्न्', HALF ], [ 'Ö', 'झ्', HALF ],

		// Conjuncts and other ready-made letters.
		[ '{k', 'क्ष' ], [ '=', 'त्र' ], [ 'K', 'ज्ञ' ], [ 'J', 'श्र' ],
		[ '#', 'रु' ], [ ':', 'रू' ],
		[ ')', 'द्ध' ], [ '|', 'द्य' ], [ '}', 'द्व' ], [ 'æ', 'द्र' ], [ 'í', 'द्द' ], [ 'Ì', 'द्द' ],
		[ 'ç', 'प्र' ], [ 'Á', 'प्र' ], [ 'Ø', 'क्र' ], [ 'Ý', 'फ्र' ],
		[ 'ä', 'क्त' ], [ 'ô', 'क्क' ], [ '—', 'कृ' ], [ 'Ñ', 'कृ' ], [ '–', 'दृ' ],
		[ 'é', 'न्न' ], [ 'Ùk', 'त्त' ],
		[ 'à', 'ह्न' ], [ 'á', 'ह्य' ], [ 'â', 'हृ' ], [ 'ã', 'ह्म' ],
		[ 'ê', 'ट्ट' ], [ 'Í', 'ट्ट' ], [ 'ë', 'ट्ठ' ], [ 'Î', 'ट्ठ' ],
		[ 'ì', 'ड्ड' ], [ 'Ï', 'ड्ड' ], [ 'ï', 'ड्ढ' ], [ 'Ô', 'ड्ढ' ],

		// Signs after a consonant.
		[ 'kS', 'ौ' ], [ 'ks', 'ो' ], [ 'k', 'ा' ], [ '‚', 'ॉ' ],
		[ 'h', 'ी' ], [ 'È', 'ीं' ], [ 'q', 'ु' ], [ 'w', 'ू' ], [ '`', 'ृ' ],
		[ 's', 'े' ], [ 'S', 'ै' ],
		[ 'a', 'ं' ], [ '¡', 'ँ' ], [ '%', 'ः' ], [ 'W', 'ॅ' ], [ '~', HALANT ], [ '+', '\u093C' ],
		[ 'z', '्र' ], [ 'ª', '्र' ], [ 'î', '्य' ], [ 'Ó', '्य' ],
		[ 'f', PRE_I ], [ 'Z', REPH ], [ '±', 'ं' + REPH ],

		// Punctuation and digits.
		[ 'A', '।' ], [ ']', ',' ], [ '-', '.' ], [ '&', '-' ], [ '@', '/' ], [ '\\', '?' ],
		[ '(', ';' ], [ '¼', '(' ], [ '½', ')' ], [ '¿', '{' ], [ 'À', '}' ], [ '¾', '=' ],
		[ '^', '‘' ], [ '*', '’' ], [ 'Þ', '“' ], [ 'ß', '”' ], [ 'Œ', '॰' ], [ '·', 'ऽ' ],
		[ 'å', '०' ], [ 'ƒ', '१' ], [ '„', '२' ], [ '…', '३' ], [ '†', '४' ],
		[ '‡', '५' ], [ 'ˆ', '६' ], [ '‰', '७' ], [ 'Š', '८' ], [ '‹', '९' ],
	];

	const MAP = new Map();
	let longest = 1;
	TABLE.forEach( function ( row ) {
		MAP.set( row[ 0 ], { to: row[ 1 ], half: row[ 2 ] === HALF } );
		longest = Math.max( longest, row[ 0 ].length );
	} );

	// A consonant, with an optional nukta: क–ह (and ळ), then ़.
	const C = '[\\u0915-\\u0939]\\u093C?';
	// A cluster: half consonants, then one full consonant (क्ष, स्थ, प्र…).
	const CLUSTER = '(?:' + C + HALANT + ')*' + C;
	// Signs that follow a cluster in Unicode order.
	const SIGNS = '[\\u093E-\\u094C\\u0945\\u0901-\\u0903]*';

	const PRE_I_RE = new RegExp( PRE_I + '(' + CLUSTER + ')', 'g' );
	const REPH_RE = new RegExp( '(' + CLUSTER + SIGNS + ')' + REPH, 'g' );

	/**
	 * Undo Word's AutoCorrect and other clipboard changes inside Kruti Dev text.
	 *
	 * @param {string} text Kruti Dev text.
	 * @return {string} Text with the keys as typed.
	 */
	function normalizeKruti( text ) {
		return text
			.replace( /[\u2018\u2019]/g, "'" )
			.replace( /[\u201C\u201D]/g, '"' )
			.replace( /\u00A0/g, ' ' );
	}

	/**
	 * Read Kruti Dev text into Unicode, with placeholders still in Kruti order.
	 *
	 * @param {string} text Normalised Kruti Dev text.
	 * @return {string} Unicode with PRE_I and REPH placeholders.
	 */
	function readKruti( text ) {
		let out = '';
		let i = 0;
		while ( i < text.length ) {
			let hit = null;
			let len = Math.min( longest, text.length - i );
			for ( ; len > 0; len-- ) {
				hit = MAP.get( text.substr( i, len ) );
				if ( hit ) {
					break;
				}
			}
			if ( ! hit ) {
				out += text[ i ];
				i++;
				continue;
			}
			i += len;
			if ( hit.half && text[ i ] === 'k' ) {
				// Half letter + danda = the full letter.
				out += hit.to.slice( 0, -1 );
				i++;
				continue;
			}
			out += hit.to;
		}
		return out;
	}

	/**
	 * Convert Kruti Dev 010 text to Unicode Hindi.
	 *
	 * @param {string} text    Text typed in Kruti Dev 010 or DevLys 010.
	 * @param {Object} options Optional. digits: 'keep' (default) or 'devanagari'.
	 * @return {string} Unicode Hindi.
	 */
	function krutiToUnicode( text, options ) {
		if ( ! text ) {
			return '';
		}
		const opts = options || {};
		let out = readKruti( normalizeKruti( String( text ) ) );

		// ि goes after its consonant cluster.
		out = out.replace( PRE_I_RE, '$1' + I_SIGN );
		// A ि with no consonant after it stays as typed.
		out = out.split( PRE_I ).join( I_SIGN );

		// A doubled reph key is one reph.
		out = out.replace( new RegExp( REPH + '{2,}', 'g' ), REPH );
		// र् goes before the syllable it was typed after.
		out = out.replace( REPH_RE, 'र्$1' );
		// A reph with no syllable before it stays a plain र्.
		out = out.split( REPH ).join( 'र्' );

		// Leftover half letter + ा (from unusual typing) is the full letter.
		out = out.split( HALANT + '\u093E' ).join( '' );

		if ( opts.digits === 'devanagari' ) {
			out = out.replace( /[0-9]/g, function ( d ) {
				return String.fromCharCode( 0x0966 + Number( d ) );
			} );
		}
		return out;
	}

	return {
		version: '0.1.0',
		krutiToUnicode,
	};
} ) );
