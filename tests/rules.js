/**
 * Worked examples for each conversion rule: [ Kruti Dev, Unicode, what it checks ].
 * These must all pass; the corpus in tests/corpus checks whole stories.
 */
module.exports = [
	// ि is typed before its cluster.
	[ 'fd', 'कि', 'ि before one consonant' ],
	[ 'fLFkfr', 'स्थिति', 'ि before a half + full cluster, twice' ],
	[ 'fiz;', 'प्रिय', 'ि before a ्र conjunct' ],
	[ 'fØ;k', 'क्रिया', 'ि before a ready-made conjunct' ],
	[ 'f\'k{kk', 'शिक्षा', 'ि before श from \' + k' ],
	[ 'izfrfuf/k', 'प्रतिनिधि', 'several ि in one word' ],
	// Reph is typed after its syllable.
	[ 'dk;Z', 'कार्य', 'reph after a plain consonant' ],
	[ '/keZ', 'धर्म', 'reph after म' ],
	[ 'nqxkZ', 'दुर्गा', 'reph after a matra' ],
	[ 'okMksaZ', 'वार्डों', 'reph after ो and ं' ],
	[ 'dhfrZ', 'कीर्ति', 'reph after ि' ],
	[ 'nq?kZVuk', 'दुर्घटना', 'reph after घ made of ? + k' ],
	[ 'HkrhZ', 'भर्ती', 'reph after ी' ],
	// ई is b + Z, not a reph.
	[ 'bZ', 'ई', 'ई' ],
	[ 'dbZ', 'कई', 'ई after a consonant' ],
	[ 'cqykbZ', 'बुलाई', 'ई at the end of a word' ],
	// Half letter + k = the full letter, and k then belongs to it.
	[ 'Hkkjr', 'भारत', 'भ = H + k' ],
	[ 'Hks', 'भे', 'H + k + s is भे, not भो' ],
	[ 'Hkkstu', 'भोजन', 'भ + ो' ],
	[ 'Fks', 'थे', 'F + k + s is थे' ],
	[ 'Dks', 'के', 'D + k + s is के' ],
	[ 'LokLF;', 'स्वास्थ्य', 'half स and थ' ],
	[ '?kks"k.kk', 'घोषणा', 'घ, ष, ण from half + k' ],
	// Vowels.
	[ 'vk', 'आ', 'आ' ], [ 'vks', 'ओ', 'ओ' ], [ 'vkS', 'औ', 'औ' ], [ ',s', 'ऐ', 'ऐ' ],
	[ 'v‚LVªsfy;k', 'ऑस्ट्रेलिया', 'ऑ and ट्र' ],
	[ 'm|ksx', 'उद्योग', 'द्य' ],
	[ 'fo}ku', 'विद्वान', 'द्व' ],
	[ 'izfrc)', 'प्रतिबद्ध', 'द्ध' ],
	[ 'Kku', 'ज्ञान', 'ज्ञ' ],
	[ 'J)k', 'श्रद्धा', 'श्र' ],
	[ '#i;s', 'रुपये', 'रु' ],
	[ ':i', 'रूप', 'रू' ],
	[ 've`r', 'अमृत', 'ृ' ],
	[ 'lkaL—frd', 'सांस्कृतिक', 'कृ' ],
	[ 'egksRlo', 'महोत्सव', 'half त' ],
	[ 'mÙkj', 'उत्तर', 'त्त' ],
	[ 'czkã.k', 'ब्राह्मण', 'ब्र and ह्म' ],
	// Nukta.
	[ 'ut+j', 'नज़र', 'ज़ (decomposed, as NFC keeps it)' ],
	[ '[k+jhn', 'ख़रीद', 'ख़' ],
	[ 'iM+us', 'पड़ने', 'ड़' ],
	[ 'eq¶+r', 'मुफ़्त', 'half फ़: nukta before halant' ],
	// Marks.
	[ 'esa', 'में', 'ं after े' ],
	[ 'gSa', 'हैं', 'ं after ै' ],
	[ 'pk¡n', 'चाँद', 'ँ after ा' ],
	[ 'iqu%', 'पुनः', 'visarga' ],
	// Punctuation, quotes, digits.
	[ 'gSA', 'है।', 'danda' ],
	[ 'gq,]', 'हुए,', 'comma' ],
	[ 'Þgkß', '“हा”', 'Kruti Dev quote keys' ],
	[ 'ckfj’k', 'बारिश', 'Word turned \' into ’: still श' ],
	[ '‘k', 'श', 'Word turned \' into ‘ at a word start' ],
	[ 'nksf”k;ksa', 'दोषियों', 'Word turned " into ”: still ष' ],
	[ '48 ?kaVs', '48 घंटे', 'digits stay 0–9 by default' ],
	[ '¼ns[ksa½', '(देखें)', 'brackets' ],
	// Never converted inside a Kruti Dev run.
	[ 'ns[ksa https://example.com/a-b', 'देखें https://example.com/a-b', 'a web address' ],
	[ 'ns[ksa www.example.com', 'देखें www.example.com', 'www address' ],
	[ 'esy djsa news@example.com ij', 'मेल करें news@example.com पर', 'an email address' ],
	[ 'VªSfQd @dtptraffic us', 'ट्रैफिक @dtptraffic ने', 'an @handle' ],
	[ '#i;s', 'रुपये', '# is रु, not a hashtag' ],
	// Half letter typed with ्र.
	[ 'ºz', 'ह्र', 'half ह + ्र gives one halant' ],
	// ॉ: the ‚ key (looks like a comma), or typed as ा + ॅ.
	[ "d‚iksZjs'ku", 'कॉर्पोरेशन', 'ॉ key' ],
	[ "dkWiksZjs'ku", 'कॉर्पोरेशन', 'kW (ा + ॅ) becomes one ॉ' ],
	[ 'MkWDVj', 'डॉक्टर', 'kW after another letter' ],
];
