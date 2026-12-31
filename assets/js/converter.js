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
 * 3. Signs typed in an order that only looks right are put in Unicode order.
 * 4. Two things are stored in a different order in Kruti Dev and are moved:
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
	// Keys that are "f" plus a sign on top, all typed before the consonant.
	const PRE_IN = '\uE002'; // िं
	const PRE_IR = '\uE003'; // ि + reph
	const PRE_INR = '\uE004'; // िं + reph

	// Kind of each entry: H = half letter (ends in ्, completed by "k").
	const HALF = 'H';

	/**
	 * Kruti Dev sequence → Unicode. Longest sequences win when reading.
	 * Entries marked HALF can be completed by a following "k".
	 */
	const TABLE = [
		// Independent vowels.
		[ 'v‚', 'ऑ' ], [ 'vkS', 'औ' ], [ 'vks', 'ओ' ], [ 'vk', 'आ' ], [ 'v', 'अ' ],
		[ 'b±', 'ईं' ], [ 'bZ', 'ई' ], [ 'Ã', 'ई' ], [ 'b', 'इ' ],
		[ 'm', 'उ' ], [ 'Å', 'ऊ' ], [ '_', 'ऋ' ],
		[ ',s', 'ऐ' ], [ ',', 'ए' ],

		// Consonants: full forms.
		[ 'd', 'क' ], [ '[k', 'ख' ], [ 'x', 'ग' ], [ '?k', 'घ' ], [ 'Ä', 'घ' ], [ '³', 'ङ' ],
		[ 'p', 'च' ], [ 'N', 'छ' ], [ 't', 'ज' ], [ '>', 'झ' ], [ '¥', 'ञ' ],
		[ 'V', 'ट' ], [ 'B', 'ठ' ], [ 'M', 'ड' ], [ '<', 'ढ' ], [ '.k', 'ण' ],
		[ 'r', 'त' ], [ 'Fk', 'थ' ], [ 'n', 'द' ], [ '/k', 'ध' ], [ 'u', 'न' ],
		[ 'i', 'प' ], [ 'Q', 'फ' ], [ 'c', 'ब' ], [ 'Hk', 'भ' ], [ 'Ò', 'भ' ], [ 'e', 'म' ],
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
		[ 'Ç', PRE_IN ], [ 'Æ', PRE_IR ], [ 'É', PRE_INR ], [ 'Ê', 'ी' + REPH ],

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

	// What each "f" key adds after its consonant cluster.
	const PRE_SIGNS = {
		[ PRE_I ]: I_SIGN,
		[ PRE_IN ]: I_SIGN + '\u0902',
		[ PRE_IR ]: I_SIGN + REPH,
		[ PRE_INR ]: I_SIGN + '\u0902' + REPH,
	};
	const PRE_ANY = '[' + Object.keys( PRE_SIGNS ).join( '' ) + ']';
	const PRE_I_RE = new RegExp( '(' + PRE_ANY + ')(' + CLUSTER + ')', 'g' );
	const REPH_RE = new RegExp( '(' + CLUSTER + SIGNS + ')' + REPH, 'g' );

	// Two keys that look like one sign when typed together.
	const JOINED = {
		'ाे': 'ो', 'ेा': 'ो', 'ाै': 'ौ', 'ैा': 'ौ', 'ाॅ': 'ॉ', 'ॅा': 'ॉ',
		'आे': 'ओ', 'आै': 'औ', 'आॅ': 'ऑ', 'अा': 'आ', 'अो': 'ओ', 'अौ': 'औ', 'अॉ': 'ऑ',
	};
	const JOINED_RE = new RegExp( Object.keys( JOINED ).join( '|' ), 'g' );

	/**
	 * Put signs typed in another order into Unicode order. In Kruti Dev
	 * "eas" and "esa" both look like में, but only one is the word में.
	 *
	 * @param {string} text Output of readKruti(), before ि and reph are moved.
	 * @return {string} Text with each letter's signs in Unicode order.
	 */
	function orderSigns( text ) {
		return text
			// Nukta, then ्र / ्य, come before the vowel sign: ड + ा + ़ is ड़ा, प + े + ्र is प्रे.
			.replace( /([\u093E-\u094C\u0945\u0901-\u0903]+)\u093C/g, '\u093C$1' )
			.replace( /([\u093E-\u094C\u0945\u0901-\u0903]+)(\u094D[\u0930\u092F])/g, '$2$1' )
			// A sign typed after the reph belongs to the same syllable: वा + reph + े is र्वो.
			.replace( new RegExp( REPH + '+([\u093E-\u094C\u0945\u0901-\u0903]+)', 'g' ), '$1' + REPH )
			// ं and ँ come after the vowel sign.
			.replace( /([\u0901\u0902])([\u093E-\u094C\u0945]+)/g, '$2$1' )
			.replace( JOINED_RE, ( two ) => JOINED[ two ] );
	}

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

	// Parts of a Kruti Dev run that are never converted: web addresses,
	// email addresses and @handles. (#hashtags cannot be told apart from
	// "#", which is रु in Kruti Dev, so they are not protected here.)
	//
	// "@" is "/" in Kruti Dev and "." is half ण, so "fu;e@dkj.k" is नियम/कारण
	// and not an address. An address must end in something like a real domain
	// ending: ण (".k") and ण् + व/म (".o", ".e") are Hindi.
	const EMAIL = '[A-Za-z0-9._+-]{1,64}@(?:[A-Za-z0-9-]+\\.)+' +
		'(?:(?![koe])[a-z]{2}|eu|(?![koe])(?=[a-z]*[aeiou])[a-z]{3,}|org|online|edu|email|xyz|COM|ORG|NET|IN)(?=A?(?:$|[^A-Za-z0-9;\'{[|=`~}/+]))';
	const PROTECT_RE = new RegExp( '(https?:\\/\\/[^\\s]+|www\\.[^\\s]+|' + EMAIL + '|(?:^|\\s)@[A-Za-z0-9_]{2,})', 'g' );

	/**
	 * Is "@word" a handle such as @narendra, and not a Kruti Dev word after "/"?
	 *
	 * @param {string} name The letters after "@".
	 * @param {string} rest What follows them, up to the next space.
	 * @return {boolean} True for a handle.
	 */
	function isHandle( name, rest ) {
		// "@fooj.k" (/विवरण) goes on with Kruti Dev keys; a handle ends here.
		if ( /[A-Za-z0-9;'"[{|=`~}/+\u00A1-\u00FF]/.test( rest.replace( /[\u00BD\u00DF]/g, '' ) ) || KRUTI_WORDS.has( name ) ) {
			return false;
		}
		return /[aeiou]/i.test( name ) ? ! /bZ|kk|[a-z]Z$/.test( name ) : ! krutiShape( name );
	}

	/**
	 * Cut text into parts to convert and parts to keep (addresses, handles).
	 *
	 * @param {string} src Text.
	 * @return {Array<{text: string, keep: boolean}>} Parts, in order.
	 */
	function splitProtected( src ) {
		const parts = [];
		let last = 0;
		src.replace( PROTECT_RE, function ( match, _group, offset ) {
			const at = match.search( /@/ );
			let kept = match;
			if ( at !== -1 && /^\s*@/.test( match ) ) {
				// A final "A" is the danda: "@narendraA".
				kept = match.replace( /([a-z0-9])A$/, '$1' );
				const rest = src.slice( offset + match.length ).match( /^\S*/ )[ 0 ];
				if ( ! isHandle( kept.slice( at + 1 ), rest ) ) {
					return match;
				}
			}
			parts.push( { text: src.slice( last, offset ), keep: false }, { text: kept, keep: true } );
			last = offset + kept.length;
			return match;
		} );
		parts.push( { text: src.slice( last ), keep: false } );
		return parts.filter( ( p ) => p.text );
	}

	// English in text without a font name. Short forms are kept by their shape;
	// other words only from this list, because most letters are also Kruti Dev
	// keys. No word here may be a Hindi word in Kruti Dev (tests/run.js checks this with its word lists).
	const KEEP_WORDS = new Set( (
		'whatsapp facebook instagram twitter youtube google telegram linkedin internet online offline website mobile android ' +
		'iphone windows microsoft amazon flipkart netflix paytm video photo email gmail covid corona lockdown vaccine cricket ' +
		'football olympics world team india indian news live times report update breaking exclusive school college university ' +
		'hospital police station minister government company limited bank airport metro railway express'
	).split( ' ' ) );
	// Short forms that could also be Hindi by their keys (TV is ज्ट), and common
	// ones that may be followed by the danda key "A" ("BJPA" is "BJP।").
	const KEEP_SHORT = new Set( (
		'BJP PM CM MP MLA MLC DM SP SDM DGP DSP CBI ED NIA IAS IPS IMD RBI SBI BSP TMC RSS NDRF CRPF BSF FIR GST PMO CMO ' +
		'KG GB MB KB TV IPL ODI BCCI ICC NGO CCTV ATM UPI OTP SMS GPS AIIMS ICU WHO UN US UK EVM NEET JEE CBSE UPSC SSC BBC CNN NDTV ANI PTI ' +
		'MBBS HIV DNA MNS BNS NCB RCB PNB CNG PNG LPG JMM NSG NSA NDA UPA USA CAA CRPC IPC JDU RJD AAP GDP MSP LIC VIP OBC EWS PWD'
	).split( ' ' ) );

	/**
	 * Could these capitals be a Hindi word? MSM is डैड, but BJP would be ठश्रच्:
	 * no word ends in a half letter, starts with a sign or has a danda inside.
	 *
	 * @param {string} w Capital letters.
	 * @return {boolean} True if the keys make a possible word.
	 */
	function couldBeHindi( w ) {
		const signs = '[\\u093E-\\u094C\\u0945\\u0901-\\u0903]';
		return new RegExp( '^(?:[\\u0905-\\u0914]|' + CLUSTER + ')(?:' + CLUSTER + '|[\\u0905-\\u0914]|(?!' + signs + '{2})' + signs + ')*।?$' ).test( convertKrutiPart( w ) );
	}

	/**
	 * Is this run of Latin letters and digits English, not Kruti Dev keys?
	 *
	 * @param {string} w Letters, digits and inner hyphens.
	 * @return {boolean} True to keep it.
	 */
	function isEnglishWord( w ) {
		if ( KEEP_SHORT.has( w ) || KEEP_WORDS.has( w.toLowerCase() ) ) {
			return true;
		}
		// JNU; COVID-19, G20; 5G.
		return ( /^[A-Z]{2,}$/.test( w ) && ! couldBeHindi( w ) ) || /^(?:[A-Z]{2,}|[B-Z])-?\d+$/.test( w ) || /^\d[GK]$/.test( w );
	}

	/**
	 * Cut text without a font name into Kruti Dev and English parts.
	 *
	 * @param {string} src Text with nothing to protect.
	 * @return {Array<{text: string, keep: boolean}>} Parts, in order.
	 */
	function splitEnglish( src ) {
		const parts = [];
		const add = ( text, keep ) => text && parts.push( { text, keep } );
		// "&" and "@" are the hyphen and the slash: BJP&dkaxzsl.
		src.split( /([\s&@]+)/ ).forEach( function ( piece ) {
			const m = piece.match( /^([¼Þ^]*)([("“‘']*)([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)([,.:!?)"”’']*)([\]½ß*\\-]*)$/ );
			let word = m && m[ 3 ];
			let danda = '';
			if ( m && /.A$/.test( word ) && ! KEEP_SHORT.has( word ) ) {
				const base = word.slice( 0, -1 );
				if ( isEnglishWord( base ) && ( KEEP_SHORT.has( base ) || /[a-z0-9]$/.test( base ) ) ) {
					word = base;
					danda = 'A';
				}
			}
			if ( ! m || ! isEnglishWord( word ) ) {
				add( piece, false );
				return;
			}
			add( m[ 1 ], false );
			// English punctuation around an English word is kept with it.
			add( m[ 2 ] + word + ( danda ? '' : m[ 4 ] ), true );
			add( danda + ( danda ? m[ 4 ] : '' ) + m[ 5 ], false );
		} );
		// Join neighbours of the same kind: ि and the reph need their whole word.
		return parts.reduce( function ( out, p ) {
			const prev = out[ out.length - 1 ];
			if ( prev && prev.keep === p.keep ) {
				prev.text += p.text;
			} else {
				out.push( p );
			}
			return out;
		}, [] );
	}

	/**
	 * Convert one stretch of Kruti Dev text.
	 *
	 * @param {string} text Kruti Dev text with nothing to protect.
	 * @return {string} Unicode Hindi.
	 */
	function convertKrutiPart( text ) {
		let out = readKruti( normalizeKruti( text ) );

		// Half letter + ्र typed as two signs gives one halant.
		out = out.split( HALANT + HALANT ).join( HALANT );
		// Half letter + nukta (¶+ for फ़्): Unicode puts the nukta first.
		out = out.split( HALANT + '\u093C' ).join( '\u093C' + HALANT );

		out = orderSigns( out );

		// ि goes after its consonant cluster.
		out = out.replace( PRE_I_RE, ( _all, key, cluster ) => cluster + PRE_SIGNS[ key ] );
		// A ि with no consonant after it stays as typed.
		out = out.replace( new RegExp( PRE_ANY, 'g' ), ( key ) => PRE_SIGNS[ key ] );

		// A doubled reph key is one reph.
		out = out.replace( new RegExp( REPH + '{2,}', 'g' ), REPH );
		// र् goes before the syllable it was typed after.
		out = out.replace( REPH_RE, 'र्$1' );
		// A reph with no syllable before it stays a plain र्.
		out = out.split( REPH ).join( 'र्' );

		// Leftover half letter + ा (from unusual typing) is the full letter.
		return out.split( HALANT + '\u093E' ).join( '' );
	}

	/**
	 * Convert Kruti Dev 010 text to Unicode Hindi.
	 *
	 * @param {string} text    Text typed in Kruti Dev 010 or DevLys 010.
	 * @param {Object} options Optional. digits: 'keep' (default) or 'devanagari'.
	 *                         keepEnglish: true for text without a font name, where
	 *                         BJP or WhatsApp is English and not Kruti Dev keys.
	 * @return {string} Unicode Hindi.
	 */
	function krutiToUnicode( text, options ) {
		if ( ! text ) {
			return '';
		}
		const opts = options || {};
		const convert = function ( s ) {
			const out = convertKrutiPart( s );
			return opts.digits === 'devanagari' ? out.replace( /[0-9]/g, ( d ) => String.fromCharCode( 0x0966 + Number( d ) ) ) : out;
		};
		return splitProtected( String( text ) ).map( function ( part ) {
			if ( part.keep ) {
				return part.text;
			}
			if ( ! opts.keepEnglish ) {
				return convert( part.text );
			}
			return splitEnglish( part.text ).map( ( p ) => p.keep ? p.text : convert( p.text ) ).join( '' );
		} ).join( '' );
	}

	/*
	 * Unicode → Kruti Dev.
	 */

	// Full consonant → Kruti Dev keys.
	const FULL = {
		'क': 'd', 'ख': '[k', 'ग': 'x', 'घ': '?k', 'ङ': '³', 'च': 'p', 'छ': 'N', 'ज': 't', 'झ': '>', 'ञ': '¥',
		'ट': 'V', 'ठ': 'B', 'ड': 'M', 'ढ': '<', 'ण': '.k', 'त': 'r', 'थ': 'Fk', 'द': 'n', 'ध': '/k', 'न': 'u',
		'प': 'i', 'फ': 'Q', 'ब': 'c', 'भ': 'Hk', 'म': 'e', 'य': ';', 'र': 'j', 'ल': 'y', 'ळ': 'G', 'व': 'o',
		'श': "'k", 'ष': '"k', 'स': 'l', 'ह': 'g',
	};
	// Half consonant → Kruti Dev key (others are written full + ~).
	const HALF_KEY = {
		'क': 'D', 'ख': '[', 'ग': 'X', 'घ': '?', 'च': 'P', 'ज': 'T', 'झ': '÷', 'ण': '.', 'त': 'R', 'थ': 'F',
		'ध': '/', 'न': 'U', 'प': 'I', 'फ': '¶', 'ब': 'C', 'भ': 'H', 'म': 'E', 'य': '¸', 'ल': 'Y', 'व': 'O',
		'श': "'", 'ष': '"', 'स': 'L', 'ह': 'º',
	};
	// Ready-made conjuncts: [ full, half or null ].
	const CONJ = {
		'क्ष': [ '{k', '{' ], 'त्र': [ '=', '«' ], 'ज्ञ': [ 'K', null ], 'श्र': [ 'J', null ],
		'द्ध': [ ')', null ], 'द्य': [ '|', null ], 'द्व': [ '}', null ], 'द्र': [ 'æ', null ], 'द्द': [ 'í', null ],
		'क्र': [ 'Ø', null ], 'फ्र': [ 'Ý', null ], 'क्त': [ 'ä', null ], 'क्क': [ 'ô', null ],
		'न्न': [ 'é', '™' ], 'त्त': [ 'Ùk', 'Ù' ],
		'ह्न': [ 'à', null ], 'ह्य': [ 'á', null ], 'ह्म': [ 'ã', null ], 'ह्र': [ 'ºz', null ],
		'ट्ट': [ 'ê', null ], 'ट्ठ': [ 'ë', null ], 'ड्ड': [ 'ì', null ], 'ड्ढ': [ 'ï', null ],
		'ट्र': [ 'Vª', null ], 'ड्र': [ 'Mª', null ], 'ढ्र': [ '<ª', null ], 'छ्र': [ 'Nª', null ],
		'ट्य': [ 'Vî', null ], 'ठ्य': [ 'Bî', null ], 'ड्य': [ 'Mî', null ], 'ढ्य': [ '<î', null ], 'छ्य': [ 'Nî', null ],
	};
	const VOWELS = {
		'अ': 'v', 'आ': 'vk', 'इ': 'b', 'ई': 'bZ', 'उ': 'm', 'ऊ': 'Å', 'ऋ': '_', 'ए': ',', 'ऐ': ',s',
		'ओ': 'vks', 'औ': 'vkS', 'ऑ': 'v‚',
	};
	const SIGN_KEYS = {
		'ा': 'k', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'ृ': '`', 'े': 's', 'ै': 'S', 'ो': 'ks', 'ौ': 'kS', 'ॉ': '‚',
		'ं': 'a', 'ँ': '¡', 'ः': '%', 'ॅ': 'W', '़': '+', '्': '~',
	};
	const PUNCT = {
		'।': 'A', ',': ']', '.': '-', '-': '&', '–': '&', '—': '&', '…': '---', '/': '@', '?': '\\', ';': '(', '(': '¼', ')': '½',
		'{': '¿', '}': 'À', '=': '¾', '‘': '^', '’': '*', '“': 'Þ', '”': 'ß', '॰': 'Œ', 'ऽ': '·',
		'०': 'å', '१': 'ƒ', '२': '„', '३': '…', '४': '†', '५': '‡', '६': 'ˆ', '७': '‰', '८': 'Š', '९': '‹',
	};
	// No Kruti Dev form: the closest one is used, and the character is reported.
	const CLOSEST = { ':': '%', '₹': '#-', '÷': '@', 'ॐ': 'vkse~', 'ऍ': ',W', 'ॆ': 's', 'ॊ': 'ks', 'ऎ': ',', 'ऒ': 'vks', 'ॄ': '`', 'ऌ': 'y`', 'ॠ': '_' };
	// Keys that mean something else in Kruti Dev, so the character cannot be kept.
	const CLASHING = /[A-Za-z%+&*#@_[\]<>|~`^$:₹]/;

	const IS_CONS = /[\u0915-\u0939]/;
	const NUKTA_SPLIT = {
		'\u0929': 'न\u093C', '\u0931': 'र\u093C', '\u0934': 'ळ\u093C',
		'\u0958': 'क\u093C', '\u0959': 'ख\u093C', '\u095A': 'ग\u093C', '\u095B': 'ज\u093C',
		'\u095C': 'ड\u093C', '\u095D': 'ढ\u093C', '\u095E': 'फ\u093C', '\u095F': 'य\u093C',
	};
	const SIGN_RE = /[\u093E-\u094D\u0901-\u0903\u0945\u093C]/;
	const RAKAR_TALL = { 'ट': 1, 'ठ': 1, 'ड': 1, 'ढ': 1, 'छ': 1 };
	const RI_GLYPH = { 'क': '—', 'द': '–', 'ह': 'â' };

	/**
	 * Kruti Dev keys for one consonant cluster (no reph, no ि).
	 *
	 * @param {string[]} units Consonants, each with an optional nukta.
	 * @return {string} Kruti Dev keys.
	 */
	function clusterToKruti( units ) {
		let out = '';
		let i = 0;
		while ( i < units.length ) {
			let done = false;
			for ( let j = Math.min( units.length - 1, i + 2 ); j > i; j-- ) {
				const conj = CONJ[ units.slice( i, j + 1 ).join( HALANT ) ];
				if ( ! conj ) {
					continue;
				}
				const isLast = j === units.length - 1;
				out += isLast ? conj[ 0 ] : ( conj[ 1 ] || conj[ 0 ] + '~' );
				i = j + 1;
				done = true;
				break;
			}
			if ( done ) {
				continue;
			}
			const unit = units[ i ];
			const base = unit[ 0 ];
			const nukta = unit.length > 1 ? '+' : '';
			const isLast = i === units.length - 1;
			if ( units[ i + 1 ] === 'र' && i + 1 === units.length - 1 ) {
				// Consonant + ्र (प्र, ग्र, ब्र…).
				out += FULL[ base ] + nukta + ( RAKAR_TALL[ base ] ? 'ª' : 'z' );
				i += 2;
				continue;
			}
			if ( isLast ) {
				out += FULL[ base ] + nukta;
			} else if ( HALF_KEY[ base ] ) {
				out += HALF_KEY[ base ] + nukta;
			} else {
				out += FULL[ base ] + nukta + '~';
			}
			i++;
		}
		return out;
	}

	/**
	 * Convert Unicode Hindi to Kruti Dev 010, and list what Kruti Dev cannot show.
	 *
	 * @param {string} text Unicode Hindi.
	 * @return {{text: string, missing: Array<{char: string, index: number, replacement: string}>}} Result.
	 */
	function toKruti( text ) {
		const src = Array.from( String( text || '' ).normalize( 'NFC' ) ).map( function ( ch ) {
			return NUKTA_SPLIT[ ch ] || ch;
		} ).join( '' );
		const chars = Array.from( src );
		const missing = [];
		let out = '';
		let i = 0;

		const readSigns = function () {
			let signs = '';
			while ( i < chars.length && SIGN_RE.test( chars[ i ] ) ) {
				signs += chars[ i ];
				i++;
			}
			return signs;
		};
		const signsToKruti = function ( signs ) {
			let k = '';
			Array.from( signs ).forEach( function ( ch ) {
				if ( ch !== I_SIGN ) {
					k += SIGN_KEYS[ ch ] !== undefined ? SIGN_KEYS[ ch ] : ch;
				}
			} );
			return k;
		};

		while ( i < chars.length ) {
			const ch = chars[ i ];
			const at = i;

			if ( IS_CONS.test( ch ) ) {
				// Read the cluster: consonant (+ nukta), then ् + consonant, and so on.
				const units = [];
				for ( ;; ) {
					let unit = chars[ i ];
					i++;
					if ( chars[ i ] === '\u093C' ) {
						unit += chars[ i ];
						i++;
					}
					units.push( unit );
					if ( chars[ i ] === HALANT && chars[ i + 1 ] && IS_CONS.test( chars[ i + 1 ] ) ) {
						i++;
						continue;
					}
					break;
				}
				// Zero-width joiners only change the look; Kruti Dev has no use for them.
				while ( chars[ i ] === '\u200C' || chars[ i ] === '\u200D' ) {
					i++;
				}
				const signs = readSigns();
				const reph = units.length > 1 && units[ 0 ] === 'र';
				const core = reph ? units.slice( 1 ) : units;
				let rest = signs;
				let body;
				if ( core.length === 1 && core[ 0 ] === 'र' && ( rest[ 0 ] === 'ु' || rest[ 0 ] === 'ू' ) ) {
					body = rest[ 0 ] === 'ु' ? '#' : ':';
					rest = rest.slice( 1 );
				} else if ( rest[ 0 ] === 'ृ' && RI_GLYPH[ core[ core.length - 1 ] ] && clusterToKruti( core ).slice( -1 ) === FULL[ core[ core.length - 1 ] ] ) {
					// कृ, दृ and हृ have their own glyphs (also at the end of a cluster: स्कृ).
					body = clusterToKruti( core ).slice( 0, -1 ) + RI_GLYPH[ core[ core.length - 1 ] ];
					rest = rest.slice( 1 );
				} else {
					body = clusterToKruti( core );
				}
				out += ( rest.indexOf( I_SIGN ) !== -1 ? 'f' : '' ) + body + signsToKruti( rest ) + ( reph ? 'Z' : '' );
				continue;
			}

			if ( VOWELS[ ch ] ) {
				i++;
				let signs = readSigns();
				if ( ch === 'ई' && signs[ 0 ] === 'ं' ) {
					out += 'b±';
					signs = signs.slice( 1 );
				} else {
					out += VOWELS[ ch ];
				}
				out += signsToKruti( signs );
				continue;
			}

			i++;
			if ( ch === '\u200C' || ch === '\u200D' ) {
				continue;
			}
			if ( PUNCT[ ch ] ) {
				out += PUNCT[ ch ];
			} else if ( ch === '"' || ch === "'" ) {
				const opening = ! out || /\s$/.test( out );
				out += ch === '"' ? ( opening ? 'Þ' : 'ß' ) : ( opening ? '^' : '*' );
			} else if ( CLOSEST[ ch ] !== undefined ) {
				missing.push( { char: ch, index: at, replacement: CLOSEST[ ch ] } );
				out += CLOSEST[ ch ];
			} else if ( CLASHING.test( ch ) || MAP.has( ch ) || /[\u0900-\u097F]/.test( ch ) ) {
				missing.push( { char: ch, index: at, replacement: ch } );
				out += ch;
			} else {
				out += ch;
			}
		}
		return { text: out, missing };
	}

	/**
	 * Convert Unicode Hindi to Kruti Dev 010.
	 *
	 * @param {string} text Unicode Hindi.
	 * @return {string} Kruti Dev keys.
	 */
	function unicodeToKruti( text ) {
		return toKruti( text ).text;
	}

	/*
	 * Is this Kruti Dev?
	 */

	// Very common Hindi words as typed in Kruti Dev.
	const KRUTI_WORDS = new Set( (
		'ds dh dk esa gS gSa us ls ij dks fd vkSj Hkh ;g og rks gks x;k fd;k Fkk Fks Fkh ugha ,d bl ml mu ;s os tks fy, ckn ' +
		'lkFk rd vc dqN dbZ igys ckj tc rc ;fn fdlh dksbZ crk;k dgk vius viuh viuk gh gq, gqvk gqbZ jgk jgh jgs ldrk ldrh ' +
		'gksxk gksxh x, xbZ tk,xk tk,xh ftl ftlds mlds mUgksaus ge vki ;gka ogka'
	).split( ' ' ) );
	// Very common English words.
	const ENGLISH_WORDS = new Set( (
		'the of and to in is for on that with as was it by be are at this from or an have not but has his her they ' +
		'you we will can all its which their one more been were said also after new about who than other into some them ' +
		'mein hai hain ke ki ka ko se aur par bhi ye yeh wo woh nahi kya kaise'
	).split( ' ' ) );

	/**
	 * How much one word looks like Kruti Dev keys: 1, 0.6 or 0.
	 *
	 * @param {string} w A word with letters in it.
	 * @return {number} Score for the word.
	 */
	function krutiShape( w ) {
		// Kruti Dev signs between letters: ' " ; [ { ? | } = ` ~ or a "." inside a word.
		// "/" is half ध, nearly always followed by k, ; or z (ध, ध्य, ध्र); "and/or" is English.
		if ( /[A-Za-z][;'"[{?|}=`~]|[;'"[{?|}=`~][A-Za-z]|\/[k;z]|[a-z]\.[a-z]/.test( w ) ) {
			return 1;
		}
		// ा/ो/ौ keys, ई, a reph at the end.
		if ( /kk|k[sS]|bZ|[a-z]Z$/.test( w ) ) {
			return 1;
		}
		// No English vowel, not an acronym, and Kruti Dev's matra keys in it.
		if ( w.length >= 4 && ! /[aeiou]/i.test( w ) && w !== w.toUpperCase() && /[kfqwhsS]/.test( w ) ) {
			return 0.6;
		}
		return 0;
	}

	/**
	 * How likely it is that text is Kruti Dev typed without its font.
	 *
	 * @param {string} text Text to check.
	 * @return {number} 0 (surely not) to 1 (surely Kruti Dev).
	 */
	function looksLikeKruti( text ) {
		const src = splitProtected( String( text || '' ) ).map( ( p ) => p.keep ? ' ' : p.text ).join( '' );
		if ( /[\u0900-\u097F]/.test( src ) ) {
			// Already Unicode Hindi (or mixed): leave it to the person.
			const dev = ( src.match( /[\u0900-\u097F]/g ) || [] ).length;
			const lat = ( src.match( /[A-Za-z]/g ) || [] ).length;
			if ( dev >= lat ) {
				return 0;
			}
		}
		const words = src.split( /\s+/ ).map( function ( w ) {
			return w.replace( /[A\]\-]+$/, '' );
		} ).filter( function ( w ) {
			return /[A-Za-z]/.test( w );
		} );
		if ( ! words.length ) {
			return 0;
		}
		let kruti = 0;
		let english = 0;
		let shaped = 0;
		words.forEach( function ( w ) {
			if ( KRUTI_WORDS.has( w ) ) {
				kruti++;
			}
			if ( ENGLISH_WORDS.has( w.toLowerCase() ) ) {
				english++;
			}
			shaped += krutiShape( w );
		} );
		const n = words.length;
		const dandas = ( src.match( /[a-zA-Z]A(\s|$)/g ) || [] ).length;
		let score = 0.7 * ( shaped / n ) + 1.2 * ( kruti / n ) + ( dandas ? 0.15 : 0 );
		if ( english > kruti ) {
			score *= 0.3;
		}
		if ( n === 1 && ! kruti ) {
			// One word alone is weak evidence.
			score = Math.min( score, 0.45 );
		}
		return Math.max( 0, Math.min( 1, Math.round( score * 100 ) / 100 ) );
	}

	/*
	 * Font names.
	 */

	const KRUTI_FONT_RE = /^(kruti\s*dev|dev\s*lys)/i;
	const LEGACY_FONTS = [
		[ /chanakya/i, 'Chanakya' ], [ /shusha/i, 'Shusha' ], [ /^agra\b/i, 'Agra' ], [ /aps[\s-]*dv/i, 'APS-DV' ],
		[ /^dv[\s-]*tt/i, 'DV-TT' ], [ /kundli/i, 'Kundli' ], [ /akruti/i, 'Akruti' ], [ /^shivaji/i, 'Shivaji' ],
		[ /^kruti\s*dev\s*[5-9]\d\d/i, 'Kruti Dev (Marathi/other layout)' ],
	];

	/**
	 * What a CSS font-family value says about the text in it.
	 *
	 * @param {string} family A font-family value, e.g. `"Kruti Dev 010", serif`.
	 * @return {{kind: string, name: string}|null} kind 'kruti' or 'unsupported'; null for normal fonts.
	 */
	function fontKind( family ) {
		const first = String( family || '' ).split( ',' )[ 0 ].trim().replace( /^['"]|['"]$/g, '' ).trim();
		if ( ! first ) {
			return null;
		}
		for ( let i = 0; i < LEGACY_FONTS.length; i++ ) {
			if ( LEGACY_FONTS[ i ][ 0 ].test( first ) ) {
				return { kind: 'unsupported', name: LEGACY_FONTS[ i ][ 1 ] };
			}
		}
		if ( KRUTI_FONT_RE.test( first ) ) {
			return { kind: 'kruti', name: first };
		}
		return null;
	}

	return {
		version: '1.0.1',
		krutiToUnicode,
		unicodeToKruti,
		toKruti,
		looksLikeKruti,
		fontKind,
	};
} ) );
