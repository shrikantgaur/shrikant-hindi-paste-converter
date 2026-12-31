/**
 * English in text without a font name (keepEnglish): [ Kruti Dev, Unicode, what it checks ].
 */
module.exports = [
	[ 'eq[;ea=h us BJP dk;ZØe esa dgk', 'मुख्यमंत्री ने BJP कार्यक्रम में कहा', 'short form' ],
	[ 'dksjksuk COVID-19 ds ekeys', 'कोरोना COVID-19 के मामले', 'short form with a number' ],
	[ 'PM eksnh us G20 esa dgkA', 'PM मोदी ने G20 में कहा।', 'PM, G20' ],
	[ 'WhatsApp] Facebook vkSj YouTube ij', 'WhatsApp, Facebook और YouTube पर', 'names, Kruti Dev comma' ],
	[ 'JNU ds Nk=', 'JNU के छात्र', 'short form that is not in the list' ],
	[ 'usrk BJPA', 'नेता BJP।', 'danda after a short form' ],
	[ '¼BJP½ dk', '(BJP) का', 'Kruti Dev brackets' ],
	[ 'BJP&dkaxzsl', 'BJP-कांग्रेस', 'Kruti Dev hyphen' ],
	[ 'MSM ?kaVs', 'डैड घंटे', 'capitals that make a Hindi word are converted' ],
];
