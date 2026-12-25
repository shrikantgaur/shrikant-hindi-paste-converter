/**
 * Unicode → Kruti Dev: [ Unicode, Kruti Dev, characters reported as missing, what it checks ].
 */
module.exports = [
	[ 'स्थिति', 'fLFkfr', '', 'ि goes first' ],
	[ 'कार्य', 'dk;Z', '', 'reph goes last' ],
	[ 'वार्डों', 'okMksaZ', '', 'reph after signs' ],
	[ 'कीर्ति', 'dhfrZ', '', 'ि and reph together' ],
	[ 'प्रिय', 'fiz;', '', 'consonant + ्र' ],
	[ 'क्रिया', 'fØ;k', '', 'ready-made क्र' ],
	[ 'राष्ट्रपति', 'jk"Vªifr', '', 'ट्र uses the tall ्र' ],
	[ 'स्त्री', 'L=h', '', 'half स + त्र' ],
	[ 'अर्थव्यवस्था', 'vFkZO;oLFkk', '', 'reph, half व, half स' ],
	[ 'ईंट', 'b±V', '', 'ईं' ],
	[ 'हृदय', 'ân;', '', 'हृ' ],
	[ 'कृषि', '—f"k', '', 'कृ' ],
	[ 'रुपये', '#i;s', '', 'रु' ],
	[ 'रूप', ':i', '', 'रू' ],
	[ 'ज़रूरत', 't+:jr', '', 'nukta' ],
	[ 'क़ानून', 'd+kuwu', '', 'precomposed क़ (U+0958) is split' ],
	[ 'नई दिल्ली।', 'ubZ fnYyhA', '', 'ई and danda' ],
	[ 'हाँ, “ठीक” है।', 'gk¡] ÞBhdß gSA', '', 'comma, quotes, danda' ],
	[ '२०२६', '„å„ˆ', '', 'Devanagari digits' ],
	[ '₹500', '#-500', '₹', 'rupee sign: रु. is used and reported' ],
	[ 'नोट: 25%', 'uksV% 25%', ':%', 'colon and percent have no Kruti Dev form' ],
	[ 'मैं IMD', 'eSa IMD', 'IMD', 'English letters are reported' ],
	[ 'ॐ', 'vkse~', 'ॐ', 'ॐ is written ओम्' ],
	[ 'क्ष\u200Dत्र', '{k=', '', 'zero-width joiner is dropped' ],
];
