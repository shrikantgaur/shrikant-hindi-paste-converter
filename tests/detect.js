/**
 * Detection cases: [ text, 'kruti' | 'not', what it is ].
 * 'kruti' must score at least ASK (the "Convert?" prompt shows);
 * 'not' must score below it.
 */
module.exports = {
	ASK: 0.5,
	cases: [
		[ "fnYyh esa ckfj'k ls ekSle lqgkuk", 'kruti', 'Kruti headline' ],
		[ 'ekSle foHkkx ds vuqlkj vxys 48 ?kaVksa esa gYdh ckfj\'k gks ldrh gSA', 'kruti', 'Kruti sentence' ],
		[ 'iqfyl us crk;k fd nq?kZVuk esa rhu yksx ?kk;y gq,A', 'kruti', 'Kruti crime story' ],
		[ 'iz/kkuea=h us dgk fd ljdkj izfrc) gSA', 'kruti', 'Kruti politics' ],
		[ 'vkt ds ekSle dk gky', 'kruti', 'short Kruti phrase' ],
		[ 'ljdkj us u;h ;kstuk "kq: dhA', 'kruti', 'Kruti with a typo' ],
		[ 'The weather department has predicted light rain in Delhi over the next 48 hours.', 'not', 'English sentence' ],
		[ 'Police said three people were injured in the accident.', 'not', 'English news' ],
		[ 'Delhi mein aaj baarish ho rahi hai aur mausam suhana hai', 'not', 'Hinglish' ],
		[ 'kya aap kal aa rahe ho?', 'not', 'Hinglish question' ],
		[ 'दिल्ली में बारिश से मौसम सुहाना', 'not', 'Unicode Hindi' ],
		[ 'Read more at https://example.com/news/delhi-rain', 'not', 'English with a link' ],
		[ 'IMD, NDRF, CRPF', 'not', 'acronyms' ],
		[ 'iPhone 16 Pro Max launch', 'not', 'product name' ],
		[ 'OK', 'not', 'one English word' ],
		[ 'fLFkfr rukoiw.kZ', 'kruti', 'two Kruti words, no common ones' ],
		[ 'eq[;ea=h ;ksxh', 'kruti', 'Kruti name with a title' ],
		[ 'jkgqy xka/kh', 'kruti', 'Kruti name only' ],
		[ 'Rahul Gandhi', 'not', 'English name' ],
		[ 'npm install react', 'not', 'command' ],
		[ 'html css js', 'not', 'tech words without vowels' ],
		[ '#Delhi #Rain', 'not', 'hashtags' ],
		[ 'Thanks!', 'not', 'one English word with "ks"' ],
		[ 'Mr. Sharma said', 'not', 'abbreviation with a dot' ],
		[ "St. Stephen's College", 'not', 'apostrophe in English' ],
		[ 'either/or and/or his/her input/output', 'not', 'English with slashes' ],
	],
};
