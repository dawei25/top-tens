// Curated "what the player meant" layer, applied by build.ts after the automatic aliases.
//
// same:   extra aliases for one entry: what a person who knows the answer would type (abbreviations,
//         nicknames, everyday names, former names, names with or without a country prefix).
// groups: one name a player would sincerely type that covers several entries; the game asks which one.
//
// Rule: never hand a player a top-10 answer they did not actually name. "Japan" is not Honshu, "Indonesia"
// is not Borneo. Entry names must match the built JSON exactly; the build fails on a name it can't find.

export interface Intent {
  same?: Record<string, string[]>;
  groups?: Record<string, string[]>;
}

/**
 * What people call a country's people, typed on a country list to mean the country: "american" is the United
 * States, not American Samoa; "chinese" is China, not Chinese Taipei; "indian" is India, not the British Indian
 * Ocean Territory. Keyed by a name in COUNTRY_FORMS (or the country's usual name). A demonym two countries share is
 * left out ("Dominican" is the Dominican Republic, the far likelier reading), except Congolese (both Congos, see
 * build.ts).
 */
export const DEMONYMS: Record<string, string[]> = {
  "United States": ["American", "Americans", "Team USA"],
  "United Kingdom": ["English", "Scottish", "Welsh", "Brits"],
  China: ["Chinese"],
  Taiwan: ["Taiwanese"],
  India: ["Indian"],
  Japan: ["Japanese"],
  Germany: ["German"],
  France: ["French"],
  Italy: ["Italian"],
  Spain: ["Spanish", "Spaniard"],
  Portugal: ["Portuguese"],
  Russia: ["Russian"],
  Canada: ["Canadian"],
  Mexico: ["Mexican"],
  Brazil: ["Brazilian"],
  Australia: ["Australian"],
  "South Korea": ["South Korean", "Korean"],
  "North Korea": ["North Korean"],
  Switzerland: ["Swiss"],
  Netherlands: ["Dutch"],
  Sweden: ["Swedish", "Swede"],
  Norway: ["Norwegian"],
  Denmark: ["Danish", "Dane"],
  Finland: ["Finnish"],
  Iceland: ["Icelandic"],
  Ireland: ["Irish"],
  Turkey: ["Turkish"],
  Greece: ["Greek"],
  Austria: ["Austrian"],
  Belgium: ["Belgian"],
  Poland: ["Polish"],
  "Czech Republic": ["Czech"],
  Slovakia: ["Slovak", "Slovakian"],
  Hungary: ["Hungarian"],
  Romania: ["Romanian"],
  Bulgaria: ["Bulgarian"],
  Serbia: ["Serbian"],
  Croatia: ["Croatian"],
  Slovenia: ["Slovenian", "Slovene"],
  "Bosnia and Herzegovina": ["Bosnian"],
  Albania: ["Albanian"],
  "North Macedonia": ["Macedonian"],
  Montenegro: ["Montenegrin"],
  Ukraine: ["Ukrainian"],
  Belarus: ["Belarusian"],
  Lithuania: ["Lithuanian"],
  Latvia: ["Latvian"],
  Estonia: ["Estonian"],
  Moldova: ["Moldovan"],
  Luxembourg: ["Luxembourgish"],
  Malta: ["Maltese"],
  Cyprus: ["Cypriot"],
  Georgia: ["Georgian"],
  Armenia: ["Armenian"],
  Azerbaijan: ["Azerbaijani", "Azeri"],
  Kazakhstan: ["Kazakh", "Kazakhstani"],
  Uzbekistan: ["Uzbek"],
  // "kyrgyz" found Kyrgyzstan and "tajik" nothing (coldest-countries' judge, Nov 20).
  Tajikistan: ["Tajik", "Tajikistani"],
  Turkmenistan: ["Turkmen"],
  Afghanistan: ["Afghan"],
  Pakistan: ["Pakistani"],
  Bangladesh: ["Bangladeshi"],
  "Sri Lanka": ["Sri Lankan"],
  Nepal: ["Nepali", "Nepalese"],
  Mongolia: ["Mongolian"],
  Vietnam: ["Vietnamese"],
  Thailand: ["Thai"],
  Cambodia: ["Cambodian"],
  Laos: ["Laotian"],
  Myanmar: ["Burmese"],
  Malaysia: ["Malaysian"],
  Singapore: ["Singaporean"],
  Indonesia: ["Indonesian"],
  Philippines: ["Filipino", "Philippine"],
  "New Zealand": ["New Zealander"],
  Fiji: ["Fijian"],
  Samoa: ["Samoan"],
  Tonga: ["Tongan"],
  Iran: ["Iranian", "Persian"],
  Iraq: ["Iraqi"],
  Syria: ["Syrian"],
  Lebanon: ["Lebanese"],
  Israel: ["Israeli"],
  Palestine: ["Palestinian"],
  Jordan: ["Jordanian"],
  "Saudi Arabia": ["Saudi Arabian"],
  Yemen: ["Yemeni"],
  Oman: ["Omani"],
  "United Arab Emirates": ["Emirati"],
  Qatar: ["Qatari"],
  Bahrain: ["Bahraini"],
  Kuwait: ["Kuwaiti"],
  Egypt: ["Egyptian"],
  Libya: ["Libyan"],
  Tunisia: ["Tunisian"],
  Algeria: ["Algerian"],
  Morocco: ["Moroccan"],
  Sudan: ["Sudanese"],
  "South Sudan": ["South Sudanese"],
  Ethiopia: ["Ethiopian"],
  Eritrea: ["Eritrean"],
  Somalia: ["Somali"],
  Kenya: ["Kenyan"],
  Uganda: ["Ugandan"],
  Tanzania: ["Tanzanian"],
  Rwanda: ["Rwandan"],
  Angola: ["Angolan"],
  Zambia: ["Zambian"],
  Zimbabwe: ["Zimbabwean"],
  Malawi: ["Malawian"],
  Mozambique: ["Mozambican"],
  Namibia: ["Namibian"],
  "South Africa": ["South African"],
  Madagascar: ["Malagasy"],
  Nigeria: ["Nigerian"],
  Niger: ["Nigerien"],
  Ghana: ["Ghanaian"],
  "Ivory Coast": ["Ivorian"],
  Senegal: ["Senegalese"],
  Mali: ["Malian"],
  Cameroon: ["Cameroonian"],
  Liberia: ["Liberian"],
  "Sierra Leone": ["Sierra Leonean"],
  Guinea: ["Guinean"],
  Gambia: ["Gambian"],
  Chad: ["Chadian"],
  Guatemala: ["Guatemalan"],
  Honduras: ["Honduran"],
  "El Salvador": ["Salvadoran", "Salvadorean"],
  Nicaragua: ["Nicaraguan"],
  "Costa Rica": ["Costa Rican"],
  Panama: ["Panamanian"],
  Cuba: ["Cuban"],
  Jamaica: ["Jamaican"],
  Haiti: ["Haitian"],
  "Dominican Republic": ["Dominican"],
  "Puerto Rico": ["Puerto Rican"],
  Bahamas: ["Bahamian"],
  Barbados: ["Barbadian", "Bajan"],
  "Trinidad and Tobago": ["Trinidadian"],
  Colombia: ["Colombian"],
  Venezuela: ["Venezuelan"],
  Ecuador: ["Ecuadorian"],
  Peru: ["Peruvian"],
  Bolivia: ["Bolivian"],
  Chile: ["Chilean"],
  Argentina: ["Argentine", "Argentinian"],
  Uruguay: ["Uruguayan"],
  Paraguay: ["Paraguayan"],
  Guyana: ["Guyanese"],
  Suriname: ["Surinamese"],
  Greenland: ["Greenlandic"],
};

/**
 * Everyday names for countries, applied to every topic whose universe includes countries. Each line is one
 * country; the build finds the entry whose name is one of the forms and gives it all the others. Demonyms
 * (DEMONYMS) join their country's line.
 */
const BASE_COUNTRY_FORMS: string[][] = [
  ["United States", "USA", "US", "U.S.", "U.S.A.", "America", "United States of America", "the States"],
  // Northern Ireland is part of the UK, as England, Scotland and Wales are: "northern ireland" found nothing on every
  // country list (coverage audit, Nov 8). Lists where the home nations play as themselves skip the whole line.
  [
    "United Kingdom", "UK", "U.K.", "Britain", "Great Britain", "GB", "England", "Scotland", "Wales", "Northern Ireland",
    "Team GB", "British",
  ],
  ["China", "PRC", "People's Republic of China", "Mainland China", "Zhongguo"],
  // "aus" and "oz" found nothing (builder's fan run on life expectancy, Nov 13).
  ["Australia", "Aussie", "Aussies", "Aus", "Oz"],
  // "helvetia", its Latin name (the CH on its cars and coins), found nothing (coverage audit, Jan 11 lists).
  ["Switzerland", "Swiss", "Swiss Confederation", "Helvetia"],
  // "lux" found nothing on life-expectancy-countries (coverage audit, Nov 13); happiest-countries had it alone.
  ["Luxembourg", "Lux"],
  // "hindustan" was offered as Honduras on languages-countries (coverage audit, Nov 20).
  ["India", "Bharat", "Hindustan"],
  ["Japan", "Nippon", "Nihon"],
  ["South Africa", "RSA"],
  ["Taiwan", "Republic of China", "ROC", "Chinese Taipei", "Formosa"],
  ["Russia", "Russian Federation"],
  ["Soviet Union", "USSR", "U.S.S.R.", "Soviet", "CCCP"],
  ["South Korea", "Korea", "Republic of Korea", "ROK", "S. Korea"],
  ["North Korea", "DPRK", "Democratic People's Republic of Korea", "N. Korea"],
  // Its French initials and its colonial name, as players write them (coverage audit, Dec 14: africa-area).
  [
    "DR Congo", "Democratic Republic of the Congo", "DRC", "Congo-Kinshasa", "Zaire", "Congo DR", "DR of Congo", "RDC",
    "Belgian Congo",
  ],
  ["Republic of the Congo", "Congo-Brazzaville", "Congo Republic", "Republic of Congo"],
  ["Ivory Coast", "Côte d'Ivoire", "Cote d'Ivoire"],
  ["Czech Republic", "Czechia", "Czech"],
  ["Turkey", "Türkiye", "Turkiye"],
  ["Netherlands", "Holland", "The Netherlands"],
  ["United Arab Emirates", "UAE", "Emirates"],
  ["Myanmar", "Burma"],
  ["Eswatini", "Swaziland"],
  ["North Macedonia", "Macedonia", "FYROM", "Former Yugoslav Republic of Macedonia"],
  ["Cape Verde", "Cabo Verde"],
  ["East Timor", "Timor-Leste"],
  ["Vatican City", "Vatican", "Holy See"],
  ["Iran", "Persia"],
  ["Sri Lanka", "Ceylon"],
  ["Thailand", "Siam"],
  ["Saudi Arabia", "KSA", "Saudi"],
  ["Germany", "Deutschland"],
  ["West Germany", "FRG"],
  ["East Germany", "GDR", "DDR"],
  ["Bosnia and Herzegovina", "Bosnia"],
  ["Trinidad and Tobago", "Trinidad"],
  ["Papua New Guinea", "PNG"],
  ["New Zealand", "NZ", "Aotearoa"],
  ["Philippines", "The Philippines", "Phillipines", "Philipines"],
  ["Bahamas", "The Bahamas"],
  ["Gambia", "The Gambia"],
  ["Hong Kong", "HK"],
  ["Macau", "Macao"],
  ["Vietnam", "Viet Nam"],
  ["Laos", "Lao PDR", "Lao"],
  ["Micronesia", "Federated States of Micronesia"],
  ["Palestine", "State of Palestine", "Palestinian territories"],
  ["São Tomé and Príncipe", "Sao Tome and Principe", "Sao Tome"],
  ["Kyrgyzstan", "Kyrgyz Republic", "Kyrgyz", "Kirghizia"],
  // Coverage audit (landlocked countries): initials and former names ("car" was corrected to the Czech Republic by
  // its "ČR"); Liechtenstein's misspelling is with the others below.
  ["Central African Republic", "CAR", "C.A.R.", "Central African Rep"],
  // The islands table's name for the kingdom (Greenland, Zealand, Funen).
  ["Denmark", "Kingdom of Denmark", "Danish Realm"],
  ["Belarus", "Byelorussia", "Belorussia"],
  // The countries' own names that a ranked row's redirects lack: "latvija" and "eesti" landed, "lietuva" didn't
  // (coverage audit, Nov 20).
  ["Lithuania", "Lietuva"],
  ["Burkina Faso", "Upper Volta", "Burkina"],
  ["Ireland", "Republic of Ireland", "Eire"],
  // Two-island states are named by their main island, and "Saint" is written "St" ("st kitts" found nothing on the
  // smallest countries).
  ["Saint Kitts and Nevis", "St Kitts and Nevis", "St. Kitts and Nevis", "Saint Kitts", "St Kitts", "St. Kitts"],
  [
    "Saint Vincent and the Grenadines", "St Vincent and the Grenadines", "St. Vincent and the Grenadines", "Saint Vincent",
    "St Vincent", "St. Vincent",
  ],
  ["Saint Lucia", "St Lucia", "St. Lucia"],
  ["Antigua and Barbuda", "Antigua"],
  // Coverage audit, Jan 11 lists (americas-population): the names people use for these found nothing. St. Barts is
  // what everyone calls Saint Barthélemy; British Honduras is Belize's old name, as British Guiana is Guyana's; "Dominican
  // Rep." is how tables shorten the country.
  ["Saint Barthélemy", "St Barthélemy", "St. Barts", "St. Barths", "St. Barth"],
  ["Belize", "British Honduras"],
  ["Dominican Republic", "Dominican Rep."],
  // Coverage audit, Jan 11 new lists (diamond-countries, population-2100): "zim" and "pak" are how people shorten
  // Zimbabwe and Pakistan; the colonial names of two diamond countries, each the same land as today's country, as
  // British Honduras is Belize's. Rhodesia alone stays a former state of its own (lexicon.ts), free. Not Bechuanaland
  // or Basutoland yet: a line for Botswana or Lesotho makes the retrained lexicon read "botswana" and "lesotho" as free
  // country names on traded-currencies (Jan 1's daily), where they asked for the pula and the loti.
  ["Zimbabwe", "Zim", "Southern Rhodesia"],
  ["Namibia", "South West Africa"],
  ["Pakistan", "Pak"],
  // The usual misspellings (coverage audit, Nov 8). Each is a real name somewhere else ("Columbia" the river and
  // the university, Roy Lichtenstein) or an alias on another list, so the matcher won't correct it as a typo: on a
  // country list it is that country. "Brasil" is how Brazil writes itself.
  ["Colombia", "Columbia"],
  ["Liechtenstein", "Lichtenstein"],
  ["Afghanistan", "Afganistan"],
  ["Guatemala", "Guatamala"],
  ["Kazakhstan", "Kazakstan"],
  ["Libya", "Lybia"],
  ["Brazil", "Brasil"],
  // "hati" said Haiti (#13 on americas-population) isn't in the ranking: it is a moon of Saturn (coverage audit, Jan 11
  // lists). Two letters from Mali, so the lexicon won't spread it (`countryAliases`); each list gets it at its build.
  ["Haiti", "Hati"],
];

export const COUNTRY_FORMS: string[][] = [
  ...BASE_COUNTRY_FORMS.map((line) => [...line, ...line.flatMap((form) => DEMONYMS[form] ?? [])]),
  ...Object.entries(DEMONYMS)
    .filter(([country]) => !BASE_COUNTRY_FORMS.some((line) => line.includes(country)))
    .map(([country, demonyms]) => [country, ...demonyms]),
];

/**
 * Everyday names for cities, applied to every city list. Each line is one city, its usual English name first; the
 * build gives the others to the entry with that name (or, failing that, the one entry with another of the names).
 * A form that is another entry's name stays that entry's ("Frisco", Texas).
 */
export const CITY_FORMS: string[][] = [
  ["New York City", "New York", "NYC", "NY", "Big Apple", "The Big Apple"],
  ["Los Angeles", "LA", "L.A."],
  ["San Francisco", "SF", "San Fran", "Frisco"],
  ["Washington, D.C.", "Washington", "Washington DC", "DC", "D.C."],
  ["Philadelphia", "Philly"],
  ["Las Vegas", "Vegas", "Sin City"],
  ["New Orleans", "NOLA", "Big Easy", "The Big Easy"],
  ["Indianapolis", "Indy"],
  ["St. Louis", "Saint Louis", "St Louis", "STL"],
  ["Chicago", "Chi-Town", "Chitown", "Windy City", "The Windy City"],
  ["Detroit", "Motor City", "Motown"],
  ["Houston", "H-Town"],
  ["Boston", "Beantown"],
  // "eternal city" found nothing on italy-cities (coverage audit, Dec 14).
  ["Rome", "Eternal City", "The Eternal City"],
  ["Atlanta", "ATL"],
  ["Oklahoma City", "OKC"],
  ["Salt Lake City", "SLC"],
  ["Jacksonville", "Jax"],
  ["Rio de Janeiro", "Rio", "RJ"],
  ["São Paulo", "SP", "Sampa"],
  ["Belo Horizonte", "BH"],
  ["Florianópolis", "Floripa"],
  ["Mexico City", "CDMX", "Ciudad de México"],
  ["Kuala Lumpur", "KL"],
  ["Ho Chi Minh City", "HCMC", "Saigon"],
  ["Hong Kong", "HK"],
  ["Saint Petersburg", "St Petersburg", "St. Petersburg", "Leningrad"],
  ["Toronto", "The 6ix", "The Six"],
  ["Montreal", "Montréal", "MTL"],
  ["Calgary", "YYC"],
  ["Edmonton", "YEG"],
  ["Vancouver", "YVR"],
  // Australia's, as Australians shorten them (australia-cities, Nov 13).
  ["Sydney", "Syd"],
  ["Melbourne", "Melb", "Melbs"],
  ["Brisbane", "Brissie", "Brisvegas", "Bris"],
  ["Adelaide", "Radelaide"],
  ["Gold Coast", "Goldie"],
  ["Sunshine Coast", "Sunny Coast"],
  // As everyone says them (coverage audit, Nov 13: "wagga" and "coffs" were only offered).
  ["Wagga Wagga", "Wagga"],
  ["Coffs Harbour", "Coffs"],
  ["Delhi", "New Delhi", "Dilli"],
  ["Mumbai", "Bombay"],
  ["Chennai", "Madras"],
  ["Kolkata", "Calcutta"],
  ["Bengaluru", "Bangalore"],
  ["Pune", "Poona"],
  // India's renamed cities by the names players still use, and the new official ones where the table has the old
  // (coverage audit, Nov 8: "allahabad" was corrected to Ahmedabad, "calicut" to Kolkata, "mangaluru" to Bengaluru).
  ["Prayagraj", "Allahabad", "Prayag"],
  ["Kozhikode", "Calicut"],
  ["Mangalore", "Mangaluru"],
  ["Vadodara", "Baroda"],
  ["Visakhapatnam", "Vizag", "Vishakhapatnam", "Vishakapatnam"],
  ["Thiruvananthapuram", "Trivandrum"],
  ["Gurgaon", "Gurugram"],
  ["Kochi", "Cochin"],
  ["Varanasi", "Benares", "Banaras", "Benaras"],
  ["Tiruchirappalli", "Trichy", "Tiruchi"],
  ["Kalaburagi", "Gulbarga"],
  ["Navi Mumbai", "New Bombay"],
  ["Mysore", "Mysuru"],
  ["Belgaum", "Belagavi"],
  ["Bellary", "Ballari"],
  ["Bijapur", "Vijayapura"],
  ["Shivamogga", "Shimoga"],
  ["Tumkur", "Tumakuru"],
  ["Hospet", "Hosapete"],
  ["Puducherry", "Pondicherry", "Pondy"],
  ["Thoothukudi", "Tuticorin"],
  ["Guwahati", "Gauhati"],
  ["Bhubaneswar", "Bhubaneshwar"],
  ["Rajamahendravaram", "Rajahmundry"],
  ["Vijayanagaram", "Vizianagaram"],
  ["Ahilyanagar", "Ahmednagar"],
  ["Osmanabad", "Dharashiv"],
  ["Kancheepuram", "Kanchipuram"],
  ["Morvi", "Morbi"],
  ["Mahesana", "Mehsana"],
  // Kerala's and Tamil Nadu's old names ("trichur" was corrected to Tiruchirappalli), Karnataka's new ones.
  ["Thrissur", "Trichur"],
  ["Thanjavur", "Tanjore"],
  ["Alappuzha", "Alleppey"],
  ["Kollam", "Quilon"],
  ["Hubli–Dharwad", "Hubballi", "Hubballi-Dharwad"],
  ["Vijayawada", "Bezawada"],
  ["Kanpur", "Cawnpore"],
  ["Mira-Bhayandar", "Mira Road", "Mira Bhayandar"],
  ["Beijing", "Peking"],
  ["Guangzhou", "Canton"],
  ["Xi'an", "Xian"],
  ["Chongqing", "Chungking"],
  ["Tianjin", "Tientsin"],
  ["Qingdao", "Tsingtao"],
  // China's cities in the old postal spellings ("nanking" offered Nanjing or Nanning; "amoy" found nothing).
  ["Nanjing", "Nanking"],
  ["Xiamen", "Amoy"],
  ["Suzhou", "Soochow"],
  ["Fuzhou", "Foochow"],
  ["Shenyang", "Mukden"],
  ["Hangzhou", "Hangchow"],
  ["Shantou", "Swatow"],
  ["Guilin", "Kweilin"],
  ["Chengdu", "Chengtu"],
  ["Jinan", "Tsinan"],
  ["Ningbo", "Ningpo"],
  ["Lanzhou", "Lanchow"],
  ["Dalian", "Dairen"],
  ["Xining", "Sining"],
  ["Guiyang", "Kweiyang"],
  ["Baotou", "Paotow"],
  ["Kyiv", "Kiev"],
  // Europe's cities by their own names and their older English ones ("praha" was corrected to Praia, Cape Verde:
  // "Praia isn't in Europe."; "munchen", "wien" and "odessa" found nothing).
  ["Prague", "Praha"],
  ["Vienna", "Wien"],
  ["Munich", "München", "Muenchen"],
  ["Cologne", "Köln", "Koeln"],
  // Its old English name ("Frankfort-on-the-Main"): once Frankfort, Kentucky was a known name (state-capitals),
  // "frankfort" read as that city, not a slip of Frankfurt (judge, Dec 14). A city list with Frankfort, Kentucky and
  // no Frankfurt would give it these names; none has it (state-capitals' noun is "state capitals", not "cities").
  ["Frankfurt", "Frankfurt am Main", "Frankfort"],
  ["Nuremberg", "Nürnberg"],
  ["Hanover", "Hannover"],
  ["Naples", "Napoli"],
  ["Turin", "Torino"],
  ["Milan", "Milano"],
  ["Florence", "Firenze"],
  ["Venice", "Venezia"],
  ["Genoa", "Genova"],
  ["Brussels", "Bruxelles", "Brussel"],
  ["The Hague", "Den Haag"],
  ["Lisbon", "Lisboa"],
  ["Seville", "Sevilla"],
  ["Copenhagen", "København", "Kobenhavn"],
  ["Warsaw", "Warszawa"],
  ["Kraków", "Cracow"],
  ["Gdańsk", "Danzig"],
  // The matcher drops letters with no plain-letter base (ł, ø, ß): "Łódź" reads as "odz", so "lodz" found nothing.
  ["Wrocław", "Breslau", "Wroclaw"],
  ["Łódź", "Lodz"],
  ["Geneva", "Genève", "Geneve", "Genf"],
  ["Vilnius", "Vilna"],
  ["Odesa", "Odessa"],
  ["Kharkiv", "Kharkov"],
  ["Lviv", "Lvov"],
  ["Dnipro", "Dnipropetrovsk", "Dnepropetrovsk"],
  ["Zaporizhzhia", "Zaporozhye", "Zaporizhia"],
  ["Istanbul", "Constantinople"],
  // "dakha", the usual slip, found nothing on capitals (coverage audit, Nov 17).
  ["Dhaka", "Dacca", "Dakha"],
  ["Yangon", "Rangoon"],
  ["Mecca", "Makkah"],
  ["Macau", "Macao"],
  ["Dar es Salaam", "Dar"],
  ["Johannesburg", "Joburg", "Jozi", "Jo'burg"],
  // Renamed in 2021.
  ["Gqeberha", "Port Elizabeth"],
  // Its names since 1961 ("akmola" was corrected to Asmara).
  ["Astana", "Nur-Sultan", "Nursultan", "Akmola", "Tselinograd"],
  ["Pretoria", "Tshwane"],
  ["Jakarta", "Batavia"],
  // South Korea's cities in the older romanization (metro-cities coverage audit, Nov 13: "pusan" and "taegu" found
  // nothing).
  ["Busan", "Pusan"],
  ["Daegu", "Taegu"],
  ["Incheon", "Inchon"],
  ["Gwangju", "Kwangju"],
  ["Daejeon", "Taejon"],
];

/**
 * Famous nicknames of athletes, applied on every list of people where the athlete is an entry (ranked or not).
 * Only names fans really use (most are Wikipedia redirects); a nickname two players share is left out. The build
 * also leaves out one that is a single plain word ("The Glove" is "glove"): it would catch that word typed for anything
 * else.
 */
export const NICKNAMES: Record<string, string[]> = {
  // Basketball
  "LeBron James": ["King James", "LBJ", "Bron"],
  "Kareem Abdul-Jabbar": ["Lew Alcindor"],
  "Kobe Bryant": ["Black Mamba"],
  "Michael Jordan": ["MJ", "Air Jordan", "His Airness"],
  "Kevin Durant": ["KD", "Slim Reaper"],
  "Wilt Chamberlain": ["Wilt the Stilt", "The Big Dipper"],
  "Shaquille O'Neal": ["Shaq", "The Diesel", "The Big Aristotle"],
  "Stephen Curry": ["Steph", "Steph Curry", "Chef Curry"],
  "Allen Iverson": ["AI", "The Answer"],
  "Giannis Antetokounmpo": ["Giannis", "Greek Freak", "The Greek Freak"],
  "Carmelo Anthony": ["Melo"],
  "Dwyane Wade": ["D-Wade", "Flash"],
  "Kevin Garnett": ["KG", "The Big Ticket"],
  "Tim Duncan": ["The Big Fundamental"],
  "Hakeem Olajuwon": ["The Dream", "Hakeem the Dream", "Akeem Olajuwon"],
  "David Robinson": ["The Admiral"],
  "Charles Barkley": ["Sir Charles", "Chuck"],
  "Julius Erving": ["Dr. J"],
  "Jerry West": ["The Logo", "Mr. Clutch"],
  "George Gervin": ["The Iceman", "Iceman"],
  "Pete Maravich": ["Pistol Pete"],
  "Magic Johnson": ["Magic", "Earvin Johnson"],
  "Oscar Robertson": ["The Big O", "Big O"],
  "Isiah Thomas": ["Zeke"],
  "Chris Paul": ["CP3", "Point God"],
  "Russell Westbrook": ["Russ"],
  "Paul Pierce": ["The Truth"],
  "Damian Lillard": ["Dame", "Dame Time"],
  "Kyrie Irving": ["Kyrie", "Uncle Drew"],
  "Nikola Jokić": ["Joker", "The Joker"],
  "Larry Bird": ["Larry Legend"],
  "Dennis Rodman": ["The Worm"],
  "Elvin Hayes": ["The Big E"],
  "Dwight Howard": ["Superman", "D12"],
  "Vince Carter": ["Vinsanity", "Air Canada", "Half Man Half Amazing"],
  "Tracy McGrady": ["T-Mac"],
  "Gary Payton": ["The Glove"],
  // "The Brow" is one plain word, so the rule below leaves it out here; the NBA lists give it in INTENT ("the brow"
  // was corrected to LeBron's "Bron").
  "Anthony Davis": ["The Brow", "AD"],
  "Victor Wembanyama": ["Wemby"],
  "Anthony Edwards": ["Ant-Man", "Ant Edwards"],
  "Kawhi Leonard": ["The Claw"],
  "Dominique Wilkins": ["The Human Highlight Film", "Nique"],
  "Paul George": ["PG13"],
  "Shai Gilgeous-Alexander": ["SGA", "Shai"],
  // American football
  "Tom Brady": ["TB12", "Tom Terrific"],
  "Peyton Manning": ["The Sheriff"],
  "Ben Roethlisberger": ["Big Ben"],
  "Matt Ryan": ["Matty Ice"],
  "Joe Montana": ["Joe Cool"],
  "Brett Favre": ["The Gunslinger"],
  "Adrian Peterson": ["All Day"],
  "LaDainian Tomlinson": ["LT"],
  "Derrick Henry": ["King Henry"],
  "Marshawn Lynch": ["Beast Mode"],
  "O. J. Simpson": ["The Juice", "OJ", "OJ Simpson"],
  "Calvin Johnson": ["Megatron"],
  "Deion Sanders": ["Prime Time", "Neon Deion"],
  "Dak Prescott": ["Dak"],
  // Baseball
  "Babe Ruth": ["The Babe", "The Bambino", "Sultan of Swat"],
  "Hank Aaron": ["Hammerin' Hank"],
  "Willie Mays": ["Say Hey Kid", "The Say Hey Kid"],
  "Alex Rodriguez": ["A-Rod", "ARod"],
  "Albert Pujols": ["The Machine", "Prince Albert"],
  "Ken Griffey Jr.": ["Junior Griffey", "The Kid"],
  "Sammy Sosa": ["Slammin' Sammy"],
  "Mark McGwire": ["Big Mac"],
  "David Ortiz": ["Big Papi"],
  "Mickey Mantle": ["The Mick"],
  "Reggie Jackson": ["Mr. October"],
  "Pete Rose": ["Charlie Hustle"],
  "Ty Cobb": ["The Georgia Peach"],
  "Stan Musial": ["Stan the Man"],
  "Derek Jeter": ["The Captain", "Mr. November"],
  "Carl Yastrzemski": ["Yaz"],
  "Tony Gwynn": ["Mr. Padre"],
  "Ichiro Suzuki": ["Ichiro"],
  "Rickey Henderson": ["Man of Steal"],
  "Cal Ripken Jr.": ["Iron Man", "Cal Ripken"],
  "Lou Gehrig": ["The Iron Horse"],
  "Joe DiMaggio": ["Joltin' Joe", "The Yankee Clipper"],
  "Ted Williams": ["The Splendid Splinter", "Teddy Ballgame"],
  "Frank Thomas": ["The Big Hurt"],
  "Miguel Cabrera": ["Miggy"],
  "Honus Wagner": ["The Flying Dutchman"],
  "Shohei Ohtani": ["Shotime"],
  "Ernie Banks": ["Mr. Cub"],
  "Jimmie Foxx": ["Double X"],
  "Nelson Cruz": ["Boomstick"],
  "Pete Alonso": ["Polar Bear"],
  // Hockey
  "Wayne Gretzky": ["The Great One"],
  "Gordie Howe": ["Mr. Hockey"],
  "Mario Lemieux": ["Super Mario", "Le Magnifique"],
  "Sidney Crosby": ["Sid the Kid", "Sid"],
  "Alexander Ovechkin": ["Ovi", "Alex Ovechkin", "The Great Eight"],
  "Steve Yzerman": ["Stevie Y"],
  "Brett Hull": ["The Golden Brett"],
  "Bobby Hull": ["The Golden Jet"],
  "Maurice Richard": ["The Rocket", "Rocket Richard"],
  "Phil Esposito": ["Espo"],
  "Teemu Selänne": ["The Finnish Flash"],
  "Joe Sakic": ["Burnaby Joe"],
  "Jarome Iginla": ["Iggy"],
  "Joe Thornton": ["Jumbo Joe"],
  "Evgeni Malkin": ["Geno", "Geno Malkin"],
  "Luc Robitaille": ["Lucky Luc"],
  // Football (soccer)
  "Wayne Rooney": ["Wazza", "Roo"],
  "Sergio Agüero": ["Kun Agüero", "Kun"],
  "Frank Lampard": ["Lamps", "Super Frank"],
  "Thierry Henry": ["Titi"],
  "Mohamed Salah": ["Mo Salah", "Egyptian King"],
  "Robin van Persie": ["RVP"],
  "Les Ferdinand": ["Sir Les"],
  "Steven Gerrard": ["Stevie G"],
  "Ian Wright": ["Wrighty"],
  "Cristiano Ronaldo": ["CR7"],
};

/**
 * Short names for US states beyond their postal codes (which build.ts adds from gazetteer.ts, except the ones that
 * are everyday words: IN, OR, ME, HI, OK, OH).
 */
export const STATE_FORMS: Record<string, string[]> = {
  Massachusetts: ["Mass"],
  California: ["Cali"],
  // "wa state" and "wash." found nothing on state-income (coverage audit, Dec 14); "Wash." is the AP's abbreviation.
  Washington: ["Washington State", "WA State", "Wash."],
  "New York": ["New York State", "NY State"],
  Virginia: ["Virgina"],
  // The direction shortened, as on forms: "n carolina", "w. virginia" (first-states judge, Dec 11), "so carolina" (the
  // week's audit, Dec 11).
  "North Carolina": ["N. Carolina", "No. Carolina"],
  "South Carolina": ["S. Carolina", "So. Carolina"],
  "North Dakota": ["N. Dakota", "No. Dakota"],
  "South Dakota": ["S. Dakota", "So. Dakota"],
  "West Virginia": ["W. Virginia"],
};

/**
 * Every state's usual nickname(s), on every list of states: "first state" and "garden state" found nothing on
 * first-states, where "keystone state" worked only because Pennsylvania's redirects happen to include it (the week's
 * audit, Dec 11). Ranks 11+ get no redirects at all. Without a leading "The": the matcher drops it.
 */
export const STATE_NICKNAMES: Record<string, string[]> = {
  Alabama: ["Yellowhammer State", "Heart of Dixie", "Cotton State"],
  Alaska: ["Last Frontier"],
  Arizona: ["Grand Canyon State"],
  Arkansas: ["Natural State"],
  California: ["Golden State"],
  Colorado: ["Centennial State"],
  Connecticut: ["Constitution State", "Nutmeg State"],
  Delaware: ["First State", "Diamond State", "Blue Hen State"],
  Florida: ["Sunshine State"],
  Georgia: ["Peach State", "Empire State of the South"],
  Hawaii: ["Aloha State"],
  Idaho: ["Gem State"],
  Illinois: ["Prairie State", "Land of Lincoln"],
  Indiana: ["Hoosier State"],
  Iowa: ["Hawkeye State"],
  Kansas: ["Sunflower State"],
  Kentucky: ["Bluegrass State"],
  Louisiana: ["Pelican State", "Bayou State"],
  Maine: ["Pine Tree State"],
  Maryland: ["Old Line State", "Free State"],
  Massachusetts: ["Bay State"],
  Michigan: ["Great Lakes State", "Wolverine State"],
  Minnesota: ["North Star State", "Gopher State"],
  Mississippi: ["Magnolia State"],
  Missouri: ["Show-Me State"],
  Montana: ["Treasure State", "Big Sky Country"],
  Nebraska: ["Cornhusker State"],
  Nevada: ["Silver State", "Battle Born State"],
  "New Hampshire": ["Granite State"],
  "New Jersey": ["Garden State"],
  "New Mexico": ["Land of Enchantment"],
  "New York": ["Empire State"],
  "North Carolina": ["Tar Heel State", "Old North State"],
  "North Dakota": ["Peace Garden State"],
  Ohio: ["Buckeye State"],
  Oklahoma: ["Sooner State"],
  Oregon: ["Beaver State"],
  Pennsylvania: ["Keystone State", "Quaker State"],
  "Rhode Island": ["Ocean State", "Little Rhody"],
  "South Carolina": ["Palmetto State"],
  "South Dakota": ["Mount Rushmore State"],
  Tennessee: ["Volunteer State"],
  Texas: ["Lone Star State"],
  Utah: ["Beehive State"],
  Vermont: ["Green Mountain State"],
  Virginia: ["Old Dominion", "Mother of Presidents"],
  Washington: ["Evergreen State"],
  "West Virginia": ["Mountain State"],
  Wisconsin: ["Badger State"],
  Wyoming: ["Equality State", "Cowboy State"],
};

export const INTENT: Record<string, Intent> = {
  islands: {
    same: {
      "Great Britain": ["UK", "United Kingdom", "Britain", "England", "Scotland", "Wales", "GB"],
      "New Guinea": ["Papua New Guinea", "PNG", "Papua"],
      Borneo: ["Kalimantan"],
      "Baffin Island": ["Baffin"],
      Honshu: ["Honshū"],
      "Victoria Island": ["Victoria"],
      "Ellesmere Island": ["Ellesmere"],
      Ireland: ["Republic of Ireland", "Northern Ireland", "Eire"],
      Hispaniola: ["Haiti", "Dominican Republic"],
      Spitsbergen: ["Svalbard"],
      "Isla Grande de Tierra del Fuego": ["Tierra del Fuego"],
      Sulawesi: ["Celebes"],
      Newfoundland: ["Newfoundland and Labrador"],
    },
    groups: {
      "New Zealand": ["North Island", "South Island"],
    },
  },
  mountains: {
    same: {
      "Mount Everest": ["Everest", "Sagarmatha", "Chomolungma", "Qomolangma", "Mt Everest"],
      K2: ["Mount Godwin-Austen", "Chogori"],
      Kangchenjunga: ["Kanchenjunga", "Khangchendzonga"],
      "Dhaulagiri I": ["Dhaulagiri"],
      "Annapurna I": ["Annapurna"],
      "Gasherbrum I": ["Hidden Peak"],
      Denali: ["Mount McKinley", "McKinley", "Mt McKinley"],
      // Missed guesses, Nov 18: its Italian name ("Le nevi del Kilimangiaro") found nothing.
      "Mount Kilimanjaro": ["Kilimangiaro"],
    },
  },
  rivers: {
    same: {
      Yenisey: ["Yenisei", "Yenisei River", "Yenisey River"],
      Yangtze: ["Chang Jiang", "Yangtze River", "Yangzi"],
      "Yellow River": ["Huang He", "Huanghe"],
      Ob: ["Ob River", "Irtysh", "Ob-Irtysh"],
      "Río de la Plata": ["Parana", "Paraná", "River Plate", "Parana River"],
      Congo: ["Congo River", "Zaire River"],
      // The three usual misspellings, names elsewhere (redirects on the state lists), so never corrected as typos.
      Mississippi: ["Mississippi River", "Mississippi-Missouri", "Missouri", "Missouri River", "Missisippi", "Mississipi", "Missisipi"],
      Ganges: ["Padma", "Ganga", "Ganges River", "River Ganges"],
      "Saint Lawrence": ["St. Lawrence", "St Lawrence", "Saint Lawrence River", "St. Lawrence River"],
      "Shatt al-Arab": ["Euphrates"],
      Murray: ["Murray-Darling", "Darling"],
      Amur: ["Amur River", "Heilong Jiang"],
      Nile: ["Nile River", "River Nile", "White Nile"],
      // Its Brazilian name, a state's name elsewhere, so the matcher won't correct it (coverage audit, Nov 8).
      Amazon: ["Amazon River", "River Amazon", "Amazonas"],
      // The matcher drops the dotless ı: "Kızıl" reads as "k z l".
      "Kızıl River": ["Kizil River", "Kizilirmak", "Kizil Irmak"],
    },
  },
  lakes: {
    same: {
      "Caspian Sea": ["Caspian", "Caspian Lake", "Lake Caspian"],
      "Lake Superior": ["Superior"],
      "Lake Victoria": ["Victoria"],
      "Lake Huron": ["Huron"],
      "Lake Michigan": ["Michigan"],
      "Lake Tanganyika": ["Tanganyika"],
      "Lake Baikal": ["Baikal", "Baykal"],
      "Great Bear Lake": ["Great Bear"],
      "Lake Malawi": ["Malawi", "Lake Nyasa", "Nyasa"],
      "Great Slave Lake": ["Great Slave"],
    },
    groups: {
      // One lake hydrologically: the game asks which of the two the player means.
      "Michigan-Huron": ["Lake Michigan", "Lake Huron"],
      "Lake Michigan-Huron": ["Lake Michigan", "Lake Huron"],
    },
  },
  "world-cities": {
    same: {
      // The source counts Delhi's and Manila's metropolitan regions.
      Delhi: ["New Delhi", "Dilli", "Delhi NCR"],
      Manila: ["Metro Manila"],
      Kolkata: ["Calcutta"],
      Mumbai: ["Bombay"],
      Chennai: ["Madras"],
      Guangzhou: ["Canton"],
      Beijing: ["Peking"],
      "Ho Chi Minh City": ["Saigon", "HCMC"],
      Dhaka: ["Dacca"],
      Bengaluru: ["Bangalore"],
    },
  },
  "youtube-channels": {
    same: {
      BANGTANTV: ["BTS", "Bangtan Boys", "Bangtan"],
      "UR · Cristiano": ["Cristiano Ronaldo", "Cristiano", "Ronaldo", "CR7", "UR Cristiano"],
      "Eminem Music": ["Eminem"],
      "SET India": ["Sony Entertainment Television", "Sony TV", "SET"],
      "김프로KIMPRO": ["Kimpro", "Kim Pro"],
      "Kids Diana Show": ["Diana and Roma", "Kids Diana"],
      "Like Nastya": ["Nastya"],
      "Cocomelon - Nursery Rhymes": ["CoComelon"],
      MrBeast: ["Mr Beast", "Jimmy Donaldson"],
      // What fans call them (coverage audit, Nov 8: "mkbhd" read as junk, "pewds" and "ryan kaji" found nothing).
      "Marques Brownlee": ["MKBHD"],
      PewDiePie: ["Pewds", "Felix Kjellberg"],
      "Ryan's World": ["Ryan Kaji", "Ryan ToysReview", "Ryan Toys Review"],
    },
    groups: {
      // SET India's name doesn't say Sony, so "sony" offered only Sony's smaller channels.
      Sony: ["SET India", "Sony SAB", "Sony Music India", "Sony Pal"],
    },
  },
  "youtube-videos": {
    same: {
      // Uploaders and artists who name the video: "psy" is Gangnam Style. "baby shark song" was read as Bieber's Baby.
      "Baby Shark Dance": ["Baby Shark", "Baby Shark Pinkfong", "Pinkfong", "Baby Shark Song"],
      Despacito: ["Luis Fonsi", "Fonsi"],
      "See You Again": ["Wiz Khalifa"],
      "Uptown Funk": ["Mark Ronson", "Bruno Mars"],
      "Dame Tu Cosita": ["El Chombo"],
      "Waka Waka": ["Shakira"],
      "Counting Stars": ["OneRepublic", "One Republic"],
      "Learning Colors – Colorful Eggs on a Farm": ["Miroshka TV"],
      Baby: ["Justin Bieber Baby"],
      "Bad Romance": ["Lady Gaga"],
      Dynamite: ["BTS"],
      Friday: ["Rebecca Black"],
      "Party Rock Anthem": ["LMFAO"],
      Faded: ["Alan Walker"],
      "Johny Johny Yes Papa": ["Johnny Johnny Yes Papa", "Johnny Johnny", "LooLoo Kids"],
      "Axel F": ["Crazy Frog", "Crazy Frog Axel F"],
      "Phonics Song with Two Words": ["Phonics Song", "ChuChu TV Phonics Song"],
      "Gangnam Style": ["Gangnam", "Oppa Gangnam Style", "Psy"],
      "Wheels on the Bus": ["The Wheels on the Bus"],
    },
    groups: {
      Cocomelon: ["Wheels on the Bus", "Bath Song", "Baa Baa Black Sheep", "Baby Shark (Cocomelon)"],
      "Ed Sheeran": ["Shape of You", "Perfect"],
      "Katy Perry": ["Roar", "Dark Horse"],
      "Maroon 5": ["Sugar", "Girls Like You"],
      "Justin Bieber": ["Sorry", "Baby"],
    },
  },
  "video-games": {
    same: {
      "Sonic the Hedgehog": ["Sonic", "Sonic 1"],
      "Call of Duty: Black Ops III": ["Black Ops 3", "BO3", "CoD Black Ops 3"],
      "Call of Duty: Modern Warfare": ["CoD Modern Warfare", "Modern Warfare 2019"],
      "Call of Duty: Black Ops Cold War": ["Cold War", "Black Ops Cold War", "BOCW"],
      "Call of Duty: Modern Warfare 3": ["MW3", "CoD MW3"],
      "Call of Duty: Black Ops": ["Black Ops 1", "BO1"],
      "Call of Duty 4: Modern Warfare": ["CoD 4", "CoD4"],
      "Mario Kart 8": ["Mario Kart 8 Deluxe", "MK8", "MK8D"],
      "Grand Theft Auto V": ["GTA 5", "GTA V"],
      "Grand Theft Auto Online": ["GTA Online"],
      "Red Dead Redemption 2": ["RDR2", "Red Dead 2"],
      "PUBG: Battlegrounds": ["PlayerUnknown's Battlegrounds", "PUBG"],
      "The Elder Scrolls V: Skyrim": ["Skyrim", "Elder Scrolls Skyrim"],
      "The Witcher 3: Wild Hunt": ["Witcher 3", "The Witcher 3"],
      // Coverage audit: as GTA V has "GTA V".
      "Grand Theft Auto IV": ["GTA IV", "GTA 4"],
      "Red Dead Redemption": ["RDR", "Red Dead 1"],
      "Super Mario Bros. 3": ["SMB3", "Mario 3"],
      "Brain Age: Train Your Brain in Minutes a Day!": ["Brain Age", "Brain Training"],
    },
    groups: {
      CoD: ["Call of Duty: Black Ops III", "Call of Duty: Modern Warfare", "Call of Duty: Black Ops Cold War", "Call of Duty: Modern Warfare 3"],
      "Call of Duty": ["Call of Duty: Black Ops III", "Call of Duty: Modern Warfare", "Call of Duty: Black Ops Cold War", "Call of Duty: Modern Warfare 3"],
      GTA: ["Grand Theft Auto V", "Grand Theft Auto: San Andreas", "Grand Theft Auto IV", "Grand Theft Auto VI"],
      "Grand Theft Auto": ["Grand Theft Auto V", "Grand Theft Auto: San Andreas", "Grand Theft Auto IV", "Grand Theft Auto VI"],
      Zelda: [
        "The Legend of Zelda: Breath of the Wild",
        "The Legend of Zelda: Tears of the Kingdom",
        "The Legend of Zelda: Ocarina of Time",
      ],
    },
  },
  consoles: {
    same: {
      "Nintendo 3DS": ["3DS", "New Nintendo 3DS", "New 3DS", "3DS XL", "Nintendo 2DS", "2DS"],
      // Missed guesses, Dec 25-29: "x box" found nothing. normalize() reads a lone "x" as the numeral ("10 box"), so
      // "X Box" matches only an alias spelt that way; each Xbox gets one.
      "Xbox Series X/S": [
        "Xbox Series X", "Xbox Series S", "Xbox Series X and Series S", "Series X", "Series S", "XSX", "X Box Series X",
        "X Box Series S", "X Box Series X/S",
      ],
      // Missed guesses, Nov 18: "xbox1" found nothing (the page's redirects aren't read below #10, and normalize()
      // only spells a number word as a digit when it stands alone). The short forms fans write, and its models.
      "Xbox One": ["Xbox1", "XB1", "Xbone", "X Box One", "Xbox One S", "Xbox One X", "X Box One S", "X Box One X"],
      "Nintendo Switch 2": ["Switch 2"],
      "Quest 2": ["Meta Quest 2", "Oculus Quest 2"],
      "Sega Mark III/Master System": ["Master System", "Sega Master System"],
      PlayStation: ["PS1", "PSX", "PS One", "PlayStation 1"],
      "PlayStation 2": ["PS2"],
      "PlayStation 3": ["PS3"],
      "PlayStation 4": ["PS4"],
      "PlayStation 5": ["PS5"],
      // Models of a console are that console.
      "Nintendo DS": ["DS", "DSi", "Nintendo DSi", "DS Lite"],
      "Nintendo Switch": ["Switch"],
      "Game Boy": ["Gameboy", "Game Boy Color", "GBC", "Gameboy Color"],
      Wii: ["Nintendo Wii"],
      "Xbox 360": ["X360", "360", "X Box 360"],
      Xbox: ["Original Xbox", "Xbox Original", "X Box", "Original X Box"],
      "PlayStation Vita": ["PS Vita", "PSV"],
      "Family Computer/Nintendo Entertainment System": ["NES", "Famicom", "Nintendo Entertainment System"],
      "Super Famicom/Super Nintendo Entertainment System": ["SNES", "Super Nintendo", "Super Famicom"],
      "Nintendo 64": ["N64"],
      "Game Boy Advance": ["GBA", "Game Boy Advance SP", "GBA SP"],
      "PlayStation Portable": ["PSP"],
      // "Mega Drive" alone is Sega's console, not the Brazil-only Tectoy row.
      "Mega Drive/Genesis": ["Sega Genesis", "Genesis", "Sega Mega Drive", "Mega Drive"],
      "Nintendo GameCube": ["GameCube"],
    },
  },
  // The same gap as consoles' Xbox (missed guesses, Dec 25-29): "x box" reads as "10 box".
  brands: { same: { Xbox: ["X Box"] } },
  "switch-games": {
    // Missed guesses, Dec 25-29: "legend of zelda botw" found nothing ("zelda botw" works). The series' full name, or
    // its short form, with the game's.
    same: {
      "The Legend of Zelda: Breath of the Wild": ["Legend of Zelda BOTW", "LoZ BOTW"],
      "The Legend of Zelda: Tears of the Kingdom": ["Legend of Zelda TOTK", "LoZ TOTK"],
    },
  },
  books: {
    same: {
      "And Then There Were None": ["Ten Little Indians", "Ten Little Soldiers"],
      "The Alchemist": ["Alchemist"],
      "Dream of the Red Chamber": ["Red Chamber", "The Story of the Stone"],
      "Harry Potter and the Philosopher's Stone": ["Harry Potter and the Sorcerer's Stone", "Philosopher's Stone", "Sorcerer's Stone"],
      "Alice's Adventures in Wonderland": ["Alice in Wonderland"],
      "The Little Prince": ["Le Petit Prince"],
      // All digits, so the automatic aliases drop it as a number.
      "Nineteen Eighty-Four": ["1984"],
    },
    groups: {
      HP: ["Harry Potter and the Philosopher's Stone", "Harry Potter and the Chamber of Secrets"],
    },
  },
  languages: {
    same: {
      "Iranian Persian": ["Farsi", "Persian"],
      "Yue Chinese": ["Cantonese", "Yue"],
      Tagalog: ["Filipino"],
      "Wu Chinese": ["Shanghainese"],
      "Standard German": ["German", "Deutsch"],
      "Mandarin Chinese": ["Mandarin", "Chinese", "Putonghua"],
      // "arab" found nothing (launch week, Nov 12). Not built yet: at the list's next rebuild (docs/REBUILD_QUEUE.md).
      "Modern Standard Arabic": ["Arabic", "Arab"],
      Bengali: ["Bangla"],
      // Not built yet: languages is protected until after Nov 10 16:00 HKT (docs/REBUILD_QUEUE.md). "bahasa" was
      // corrected to Bengali (coverage audit, Nov 8); "deutsch" and "yue" found nothing.
      Indonesian: ["Bahasa Indonesia", "Bahasa"],
      Spanish: ["Castilian", "Español"],
    },
  },
  buildings: {
    same: {
      "Willis Tower": ["Sears Tower", "Sears"],
      // Coverage audit: "tower" is a generic word, so "merdeka tower" and "ping an tower" need their own.
      "Merdeka Maybank Tower": ["Merdeka 118", "PNB 118", "Merdeka PNB118", "Merdeka Tower", "PNB Tower"],
      // Every spelling of Mecca follows (build.ts SPELLINGS: "makkah clock tower").
      "Mecca Royal Clock Tower": ["Abraj Al Bait", "Abraj Al-Bait", "Mecca Clock Tower", "Mecca Tower"],
      "Ping An Finance Centre": ["Ping An Finance Center", "Ping An", "Ping An Tower"],
      "One World Trade Center": ["Freedom Tower", "One WTC", "World Trade Center", "WTC"],
      "Trump International Hotel and Tower": ["Trump Tower Chicago", "Trump Chicago"],
      "Jeddah Tower": ["Kingdom Tower"],
      "Guangzhou CTF Finance Centre": ["Chow Tai Fook Centre"],
      "CITIC Tower": ["China Zun"],
      "Lotte World Tower": ["Lotte Tower"],
    },
    groups: {
      "Petronas Towers": ["Petronas Tower 1", "Petronas Tower 2"],
      "Petronas Twin Towers": ["Petronas Tower 1", "Petronas Tower 2"],
    },
  },
  "nba-points": {
    same: {
      "Magic Johnson": ["Magic", "Earvin Johnson"],
      "LeBron James": ["LeBron", "King James", "LBJ"],
      "Kareem Abdul-Jabbar": ["Kareem", "Lew Alcindor"],
      "Kobe Bryant": ["Kobe", "Black Mamba"],
      "Kevin Durant": ["KD", "Durant"],
      "Michael Jordan": ["MJ", "Air Jordan"],
      "Dirk Nowitzki": ["Dirk"],
      "Wilt Chamberlain": ["Wilt", "Wilt the Stilt"],
      "Shaquille O'Neal": ["Shaq", "Shaquille"],
      "Victor Wembanyama": ["Wemby"],
      // A plain word, but "the brow" was corrected to LeBron (#1) through "Bron" (data agent B, Nov 8).
      "Anthony Davis": ["The Brow"],
    },
  },
  stadiums: {
    same: {
      "Narendra Modi Stadium": ["Motera Stadium", "Motera"],
      "Michigan Stadium": ["The Big House", "Big House"],
      // Not "The Shoe": it caught "shop".
      "Ohio Stadium": ["The Horseshoe", "Ohio State"],
      "Tiger Stadium": ["Death Valley", "LSU Tiger Stadium", "LSU"],
      "Darrell K Royal–Texas Memorial Stadium": ["Texas Memorial Stadium", "DKR"],
      "Beaver Stadium": ["Penn State", "Happy Valley"],
      // "texas am" (the & dropped) found nothing.
      "Kyle Field": ["Texas A&M", "Texas AM"],
      "Neyland Stadium": ["Tennessee"],
      "Bryant–Denny Stadium": ["Alabama"],
      "Melbourne Cricket Ground": ["MCG"],
      "Camp Nou": ["Nou Camp", "Spotify Camp Nou"],
      "Bernabéu": ["Santiago Bernabéu", "Santiago Bernabeu", "Estadio Santiago Bernabéu"],
      // Its name from 2009 to 2013, and its nickname (coverage audit, Nov 8).
      "AT&T Stadium": ["ATT Stadium", "AT and T Stadium", "Cowboys Stadium", "Jerry World"],
      // Former names and nicknames fans still use. Not "The Swamp" (Ben Hill Griffin): "swamp" is a plain word.
      "FNB Stadium": ["Soccer City"],
      "Signal Iduna Park": ["Westfalenstadion"],
      "Rungrado 1st of May Stadium": ["Rungrado May Day"],
      "Beijing National Stadium": ["Bird's Nest", "The Bird's Nest"],
      "Millennium Stadium": ["Principality Stadium"],
      // River Plate's, in Buenos Aires: "monumental" alone offers the four Monumentales.
      "Estadio Monumental": ["El Monumental", "Monumental de Núñez", "Estadio Más Monumental"],
    },
  },
  "companies-revenue": {
    same: {
      "CVS Health": ["CVS"],
      Shell: ["Royal Dutch Shell"],
      "Samsung Electronics": ["Samsung"],
      "China National Petroleum Corporation": ["Petro China", "PetroChina", "CNPC"],
      Alphabet: ["Google"],
      "China Petrochemical Corporation": ["Sinopec"],
      "Berkshire Hathaway": ["Berkshire"],
      "State Grid Corporation of China": ["State Grid"],
      "Saudi Aramco": ["Aramco"],
      ExxonMobil: ["Exxon", "Exxon Mobil", "Mobil"],
      // Coverage audit: the short forms of the answers past the ranking, which have no redirects.
      "Volkswagen Group": ["VW", "Volkswagen"],
      "Johnson & Johnson": ["J&J"],
      "Procter & Gamble": ["P&G"],
      "General Electric": ["GE"],
      "Walt Disney": ["Disney", "The Walt Disney Company", "Walt Disney Company"],
      "United Parcel Service": ["UPS"],
      "Ingka Group": ["IKEA"],
      "Verizon Communications": ["Verizon"],
      "Coca-Cola": ["Coke", "Coca Cola Company"],
    },
  },
  "super-bowl-wins": {
    same: {
      "Tampa Bay Buccaneers": ["Bucs", "Tampa Bay"],
      "New England Patriots": ["Pats", "Boston Patriots", "New England"],
      "Washington Commanders": ["Washington Redskins", "Redskins", "Washington Football Team", "Washington"],
      "Las Vegas Raiders": ["Oakland Raiders", "Los Angeles Raiders", "LA Raiders"],
      "San Francisco 49ers": ["Niners", "SF 49ers", "Forty Niners"],
      "Kansas City Chiefs": ["KC Chiefs", "KC"],
      "Green Bay Packers": ["Green Bay"],
      "Pittsburgh Steelers": ["Pittsburgh"],
      "Dallas Cowboys": ["Dallas", "America's Team"],
      "Denver Broncos": ["Denver"],
      // The only NFL team in Philadelphia, and former names fans still say (coverage audit, Nov 8).
      "Philadelphia Eagles": ["Philly", "Philly Eagles"],
      "Tennessee Titans": ["Houston Oilers", "Oilers", "Tennessee Oilers"],
      "Indianapolis Colts": ["Baltimore Colts"],
      "Los Angeles Rams": ["St. Louis Rams", "St Louis Rams"],
      "Los Angeles Chargers": ["San Diego Chargers", "San Diego"],
      // Fans' nicknames that are no plain word (data agent B, Nov 8).
      "New York Giants": ["G-Men", "Big Blue"],
      "Miami Dolphins": ["Phins"],
      "Minnesota Vikings": ["Vikes"],
      "Chicago Bears": ["Da Bears", "Monsters of the Midway"],
      "Atlanta Falcons": ["Dirty Birds"],
    },
    groups: {
      // The city's teams now, Rams first (#11): the Raiders left in 1995, so "los angeles" no longer hands over the
      // Raiders (#9) through their old name in the franchise cell, as "boston" is no longer the Braves.
      "Los Angeles": ["Los Angeles Rams", "Los Angeles Chargers"],
    },
  },
  "world-series-wins": {
    same: {
      // "bums" (Brooklyn's "Dem Bums") was corrected to the Pirates' "Bucs" (data agent B, Nov 8).
      "Los Angeles Dodgers": ["Brooklyn Dodgers", "LA Dodgers", "Dem Bums", "Bums"],
      Athletics: ["Oakland Athletics", "Oakland A's", "A's", "Philadelphia Athletics", "Kansas City Athletics"],
      // "Boston" alone is the Red Sox: the Braves left in 1953, and their franchise cell's "Boston" offered both
      // (judge, cycle 7). "Boston Braves" still reaches the Braves.
      "Boston Red Sox": ["Boston Americans", "BoSox", "Boston"],
      "San Francisco Giants": ["New York Giants", "SF Giants"],
      "Atlanta Braves": ["Boston Braves", "Milwaukee Braves"],
      "St. Louis Cardinals": ["Cards", "St Louis Cardinals"],
      // "yankee" found nothing (coverage audit, Nov 8).
      "New York Yankees": ["Yanks", "Bronx Bombers", "Yankee"],
      "Pittsburgh Pirates": ["Bucs"],
      // The Cardinals' 1880s name redirects to them, but it is the Orioles' (1902-1953) that people mean.
      "Baltimore Orioles": ["St. Louis Browns", "O's"],
      // Former nicknames people still use, so the miss shows the count (judge, cycle 7).
      "Cleveland Guardians": ["Indians"],
      "Washington Nationals": ["Expos"],
      // Names from the last few decades, and nicknames fans write: each was "Not one of the 30 MLB teams", like the A's
      // current name (player report). Current names ("Sacramento Athletics", "NY Mets") are the team universe's
      // (gazetteer.ts TEAM_SHORT).
      "Miami Marlins": ["Florida Marlins"],
      "Tampa Bay Rays": ["Tampa Bay Devil Rays", "Devil Rays"],
      "Los Angeles Angels": ["Anaheim Angels", "California Angels", "Los Angeles Angels of Anaheim"],
      "Chicago Cubs": ["Cubbies", "North Siders"],
      "Milwaukee Brewers": ["Brew Crew"],
      // Fans' nicknames that are no plain word.
      "Chicago White Sox": ["South Siders", "Pale Hose"],
      "New York Mets": ["Amazins", "Amazin' Mets"],
      "Cincinnati Reds": ["Big Red Machine"],
      // The only MLB team in Philadelphia (coverage audit, Nov 8).
      "Philadelphia Phillies": ["Philly", "Philly Phillies"],
    },
    groups: {
      // Two franchises were the Washington Senators: the Twins (until 1960, World Series 1924) and the Rangers
      // (1961-1971). "washington senators" already offers both; the nickname alone does too.
      Senators: ["Minnesota Twins", "Texas Rangers"],
    },
  },
  "premier-league-goals": {
    same: {
      "Son Heung-min": ["Son", "Sonny", "Heung-min Son", "Son Heung Min"],
      "Mohamed Salah": ["Mo Salah", "Salah"],
      "Sergio Agüero": ["Aguero", "Kun Agüero"],
      "Andy Cole": ["Andrew Cole"],
      "Thierry Henry": ["Henry", "Titi"],
      "Alan Shearer": ["Shearer"],
      "Harry Kane": ["Kane"],
      "Wayne Rooney": ["Rooney", "Wazza"],
      // Coverage audit: surnames that are plain words, which a word of a name alone never matches. The famous one
      // of each (Micky Hazard and four other Palmers also played).
      "Eden Hazard": ["Hazard"],
      "Gareth Bale": ["Bale"],
      "Cole Palmer": ["Palmer"],
      "Ivan Toney": ["Toney"],
    },
  },
  "nfl-passing-yards": {
    same: {
      "Tom Brady": ["Brady", "TB12"],
      "Drew Brees": ["Brees"],
      "Peyton Manning": ["Peyton"],
      "Ben Roethlisberger": ["Big Ben", "Roethlisberger"],
      "Matt Ryan": ["Matty Ice"],
      "Dan Marino": ["Marino"],
      "Brett Favre": ["Favre"],
      // "eli" found nothing; "manning" alone is Peyton (#3) first. "russ" was corrected to Russ Grimm, a lineman.
      "Eli Manning": ["Eli"],
      "Russell Wilson": ["Russ", "Russ Wilson"],
    },
  },
  "nfl-rushing-yards": {
    same: {
      "Emmitt Smith": ["Emmitt"],
      "Walter Payton": ["Payton"],
      "Adrian Peterson": ["AP", "All Day"],
      "LaDainian Tomlinson": ["LT", "LaDainian"],
      "Jerome Bettis": ["Bettis"],
      "Derrick Henry": ["King Henry"],
      "Barry Sanders": ["Barry"],
    },
  },
  "nhl-goals": {
    same: {
      "Alexander Ovechkin": ["Ovi", "Alex Ovechkin", "Ovechkin"],
      "Wayne Gretzky": ["The Great One", "Gretzky"],
      "Gordie Howe": ["Mr. Hockey", "Howe"],
      "Jaromir Jagr": ["Jaromír Jágr", "Jagr"],
      "Phil Esposito": ["Espo"],
      "Mark Messier": ["Messier"],
      "Steve Yzerman": ["Stevie Y", "Yzerman"],
    },
  },
  "tiktok-accounts": {
    same: {
      "Charli D'Amelio": ["Charli", "Charli DAmelio"],
      "Khaby Lame": ["Khaby", "Khabane Lame"],
      MrBeast: ["Mr Beast", "Jimmy Donaldson"],
      "Addison Rae": ["Addison"],
      "FIFA World Cup": ["FIFA", "World Cup"],
      "Bella Poarch": ["Bella"],
    },
  },
  albums: {
    same: {
      "Sgt. Pepper's Lonely Hearts Club Band": ["Sgt Pepper", "Sergeant Pepper", "Sgt. Pepper's", "Sergeant Pepper's"],
      "1": ["Beatles 1", "The Beatles 1"],
      "Their Greatest Hits": ["Eagles Greatest Hits", "Their Greatest Hits 1971-1975"],
      "The Bodyguard": ["Bodyguard soundtrack", "The Bodyguard soundtrack"],
      Rumours: ["Rumors"],
      "Saturday Night Fever": ["Saturday Night Fever soundtrack"],
      "Greatest Hits (Queen)": ["Queen Greatest Hits", "Queen's Greatest Hits"],
      "Greatest Hits (Journey)": ["Journey Greatest Hits", "Journey's Greatest Hits"],
      "Greatest Hits (Elton John)": ["Elton John Greatest Hits", "Elton John's Greatest Hits"],
      // What everyone calls them, and short titles with the artist (coverage audit, Nov 8: "black album", "abba gold",
      // "adele 21" and "the fame" found nothing).
      Metallica: ["The Black Album", "Black Album", "Metallica Black Album"],
      "Gold: Greatest Hits": ["ABBA Gold", "ABBA Greatest Hits"],
      "21": ["Adele 21", "21 Adele"],
      Bad: ["Michael Jackson Bad"],
      "Legend: The Best of Bob Marley & The Wailers": ["Bob Marley Legend", "Legend Bob Marley"],
      "The Fame / The Fame Monster": ["The Fame", "The Fame Monster", "Fame Monster"],
      "The Marshall Mathers LP": ["MMLP"],
      "Titanic: Music from the Motion Picture": ["Titanic Soundtrack", "Titanic OST"],
      "Led Zeppelin IV": ["Zeppelin IV", "Led Zep IV", "Led Zeppelin 4"],
    },
  },
  "concert-tours": {
    same: {
      // The usual misspelling: "weekend" is a name elsewhere, so it is never corrected as a typo.
      "After Hours til Dawn Tour": ["The Weekend"],
      "Not in This Lifetime... Tour": ["Guns and Roses", "GNR"],
      // Renaissance is a plain word, which the matcher doesn't read as part of a longer name.
      "Renaissance World Tour": ["Renaissance"],
      // The artist's surname or first name alone ("styles" offered two Rolling Stones tours), and U2's tours with the
      // band's name: "U2" itself already has its four owners (more would drop it from the 360° Tour).
      "Love On Tour": ["Styles"],
      "Farewell Yellow Brick Road": ["Elton"],
      "Elevation Tour": ["Elevation", "U2 Elevation", "U2 Elevation Tour"],
      "Zoo TV Tour": ["U2 Zoo TV", "U2 Zoo TV Tour", "Zoo TV"],
    },
    groups: {
      // Cher's has "The Farewell Tour" in its name, but Elton John's (#4) is the farewell tour most players mean: the
      // more prominent one goes in the box first.
      "Farewell Tour": ["Farewell Yellow Brick Road", "Living Proof: The Farewell Tour"],
      // More than four tours each: the artist offers their four biggest.
      "The Rolling Stones": ["A Bigger Bang Tour", "No Filter Tour", "Voodoo Lounge Tour", "Licks Tour"],
      Stones: ["A Bigger Bang Tour", "No Filter Tour", "Voodoo Lounge Tour", "Licks Tour"],
      U2: ["360° Tour", "The Joshua Tree Tours 2017 & 2019", "Vertigo Tour", "PopMart Tour"],
      Springsteen: ["Springsteen and E Street Band 2023–2025 Tour", "Magic Tour", "The River Tour 2016", "Born in the U.S.A. Tour"],
      // Coverage audit (Nov 13): "swift" and "taylor" said they aren't in the ranking, with the Eras Tour #1.
      Swift: ["The Eras Tour", "The 1989 World Tour"],
      Taylor: ["The Eras Tour", "The 1989 World Tour"],
    },
  },
  "animated-films": {
    same: {
      "Frozen II": ["Frozen 2"],
      "The Super Mario Bros. Movie": [
        "Super Mario Bros Movie", "Mario Movie", "Super Mario Movie", "Super Mario Brothers", "Mario Brothers",
        "Super Mario Bros", "Mario Bros",
      ],
      "Zootopia 2": ["Zootropolis 2"],
      "Ne Zha 2": ["Nezha 2"],
    },
  },
  "media-franchises": {
    same: {
      "Middle-earth": ["The Lord of the Rings", "Lord of the Rings", "LOTR", "The Hobbit"],
      "Despicable Me": ["Minions"],
      "The Railway Series": ["Thomas the Tank Engine", "Thomas & Friends", "Thomas"],
      "Ultra Series": ["Ultraman"],
      "Star Wars": ["SW"],
      "Wizarding World": ["HP", "Harry Potter"],
      "Grand Theft Auto": ["GTA"],
      "Mickey Mouse & Friends": ["Mickey Mouse", "Mickey"],
      "Winnie-the-Pooh": ["Winnie the Pooh", "Pooh"],
      "Disney Princess": ["Disney Princesses"],
      "Call of Duty": ["COD"],
      "Marvel Cinematic Universe": ["MCU", "Marvel", "Marvel Comics"],
      // Short forms and the characters that name them (coverage audit, Nov 8: "007", "dc" and "pikachu" found nothing,
      // "tmnt" read as junk, "sanrio" was corrected to Sanrio Boys). Not "Snoopy" or "Potter": plain words.
      "James Bond": ["007", "Bond 007", "James Bond 007"],
      // Its sub-series, which game-franchises counts in Mario too.
      Mario: ["Mario Kart", "Mario Party", "Super Mario", "Super Mario Bros", "Super Mario Bros."],
      "Teenage Mutant Ninja Turtles": ["TMNT", "Ninja Turtles"],
      Peanuts: ["Charlie Brown", "Charlie Brown and Snoopy"],
      // "dcu" found nothing (missed guesses, Dec 25-29).
      "DC Extended Universe": ["DCEU", "DC", "DC Universe", "DCU"],
      Pokémon: ["Pikachu"],
      "Hello Kitty": ["Sanrio"],
    },
    groups: {
      Disney: ["Mickey Mouse & Friends", "Disney Princess"],
    },
  },
  "game-franchises": {
    // Coverage audit, Nov 17: a famous game of a top-10 series, typed for its series. A title that is a known name
    // elsewhere in the bank ("Pokémon Red", "Super Mario Odyssey", "Assassin's Creed Valhalla") said it "isn't in this
    // ranking", the series at #1 to #10 included; one that isn't went in the box to confirm. The sub-series the page
    // counts in a series (Paper Mario, Black Ops, Mystery Dungeon) were answers of their own, a life each (topics.ts
    // `skip`). A number after a title needs nothing here ("black ops 6", "mario kart 8": franchise lists drop it).
    same: {
      Mario: [
        "Mario Kart", "Mario Party", "Luigi", "Super Mario", "Super Mario Bros", "Super Mario Bros.", "Mario Bros", "Mario Bros.",
        "Super Mario Brothers", "Mario Brothers",
        "Super Mario Odyssey", "Super Mario Galaxy", "Super Mario World", "Super Mario Bros. Wonder", "Super Mario Wonder",
        "Super Mario Sunshine", "Super Mario 3D World", "Super Mario 3D Land", "Super Mario Maker", "Super Mario Party",
        "Super Mario RPG", "Mario Kart Wii", "Mario Kart DS", "Mario Kart World", "Mario Tennis", "Mario Golf",
        "Mario Strikers", "Paper Mario", "Mario & Luigi", "Mario and Luigi", "New Super Mario Bros.", "New Super Mario Bros",
        "Luigi's Mansion", "Super Mario Kart", "Super Mario Land", "Super Mario 3D All-Stars", "Mario Party Superstars",
        "Super Mario Party Jamboree", "Mario + Rabbids", "Paper Mario: The Thousand-Year Door", "Paper Mario: The Origami King",
        "Mario Kart Live", "Mario Tennis Aces", "Mario Golf: Super Rush", "Mario Strikers: Battle League",
      ],
      Wii: ["Wii Sports", "Wii Fit"],
      "Red Dead": ["Red Dead Redemption"],
      "The Elder Scrolls": ["Skyrim", "Elder Scrolls"],
      "Grand Theft Auto": [
        "GTA V", "GTA 5", "GTA", "Grand Theft Auto V", "GTA 6", "GTA VI", "Grand Theft Auto VI",
        "GTA San Andreas", "Grand Theft Auto: San Andreas", "GTA Vice City", "Grand Theft Auto: Vice City", "GTA Online",
        "Grand Theft Auto Online", "GTA Chinatown Wars", "GTA Liberty City Stories", "GTA Vice City Stories", "Liberty City",
        "Grand Theft Auto III", "Grand Theft Auto: Chinatown Wars", "Grand Theft Auto: Liberty City Stories",
        "Grand Theft Auto: Vice City Stories", "Grand Theft Auto IV: The Lost and Damned", "The Ballad of Gay Tony",
        "Grand Theft Auto: The Trilogy", "GTA Trilogy", "Grand Theft Auto Advance",
      ],
      Pokémon: [
        "Pokémon Go", "Pokemon Go",
        "Pokémon Red", "Pokémon Blue", "Pokémon Yellow", "Pokémon Gold", "Pokémon Silver", "Pokémon Crystal", "Pokémon Ruby",
        "Pokémon Sapphire", "Pokémon Emerald", "Pokémon Diamond", "Pokémon Pearl", "Pokémon Platinum", "Pokémon Black",
        "Pokémon White", "Pokémon Sun", "Pokémon Moon", "Pokémon Sword", "Pokémon Shield", "Pokémon Scarlet",
        "Pokémon Violet", "Pokémon Legends: Arceus", "Pokémon Legends Arceus", "Pokémon Legends: Z-A", "Pokémon FireRed",
        "Pokémon LeafGreen", "Pokémon HeartGold", "Pokémon SoulSilver", "Pokémon Let's Go", "Pokémon Mystery Dungeon",
        "Pokémon Stadium", "Pokémon Snap", "Pokémon Unite", "Pokémon Trading Card Game", "Pokémon TCG", "Pokémon TCG Pocket",
        "Pokémon Red and Blue", "Pokémon X and Y", "Pokémon Sword and Shield", "Pokémon Scarlet and Violet",
        "Pokémon Brilliant Diamond", "Pokémon Shining Pearl", "Pokémon Let's Go Pikachu", "Pokémon Let's Go Eevee",
        "Pokémon Ranger", "Pokémon Pinball", "Pokémon Colosseum",
      ],
      "Star Wars": ["SW"],
      "Call of Duty": [
        "COD",
        "Black Ops", "Call of Duty: Black Ops", "COD Black Ops", "Warzone", "Call of Duty: Warzone", "COD Warzone",
        "Call of Duty: Mobile", "COD Mobile", "MW2", "MW3", "MWII", "MWIII", "World at War", "Call of Duty: World at War",
        "Advanced Warfare", "Call of Duty: Advanced Warfare", "Infinite Warfare", "Call of Duty: Infinite Warfare",
        "Call of Duty: Ghosts", "COD Ghosts", "Call of Duty: WWII", "Call of Duty WW2", "COD WW2", "COD WWII",
        "Call of Duty: Vanguard", "Black Ops Cold War", "Call of Duty: Black Ops Cold War", "COD Cold War",
        "Call of Duty 4: Modern Warfare", "COD4",
      ],
      // EA's World Cup games are in the series' article, as Ultimate Team and Street are.
      FIFA: ["EA Sports FC", "EA FC", "FIFA Ultimate Team", "FUT", "FIFA Street", "FC 24", "FC 25", "FC 26", "FIFA World Cup"],
      "Resident Evil": [
        "Biohazard", "Resident Evil 4", "RE4",
        "Resident Evil Village", "RE Village", "Resident Evil Requiem", "Resident Evil Outbreak", "Code Veronica",
        "Resident Evil Code: Veronica", "Resident Evil Revelations", "RE2", "RE3", "RE5", "RE7", "RE8",
        "Resident Evil 7: Biohazard", "Resident Evil: Revelations", "Resident Evil: The Umbrella Chronicles",
      ],
      "Final Fantasy": [
        "FF", "Final Fantasy VII", "FF7", "FFVII",
        "FFX", "FF10", "FFXII", "FF12", "FFXIII", "FF13", "FFXIV", "FF14", "FFXV", "FF15", "FFXVI", "FF16", "FFVI", "FF6",
        "FFIX", "FF9", "FFVIII", "FF8", "Final Fantasy VII Remake", "FF7 Remake", "Final Fantasy VII Rebirth", "FF7 Rebirth",
        "Final Fantasy Tactics", "Crisis Core", "Dissidia", "Dissidia Final Fantasy", "Final Fantasy X-2",
        "Final Fantasy XIII-2", "Final Fantasy XII: The Zodiac Age", "Final Fantasy Type-0", "The Final Fantasy Legend",
      ],
      "Assassin's Creed": [
        "AC",
        "Assassin's Creed Valhalla", "AC Valhalla", "Assassin's Creed Odyssey", "AC Odyssey", "Assassin's Creed Origins",
        "AC Origins", "Assassin's Creed Unity", "AC Unity", "Assassin's Creed Black Flag", "AC Black Flag", "Black Flag",
        "Assassin's Creed Brotherhood", "AC Brotherhood", "Assassin's Creed Syndicate", "Assassin's Creed Mirage",
        "Assassin's Creed Shadows", "Assassin's Creed Revelations", "Assassin's Creed Rogue",
        "Assassin's Creed IV: Black Flag", "Assassin's Creed IV Black Flag", "Assassin's Creed III: Liberation",
        "Assassin's Creed Freedom Cry", "Assassin's Creed: Bloodlines",
      ],
      Minecraft: [
        "Minecraft Java Edition", "Minecraft Java", "Minecraft Bedrock", "Minecraft Bedrock Edition", "Minecraft Pocket Edition",
        "Minecraft PE", "Minecraft Dungeons", "Minecraft Legends", "Minecraft Story Mode", "Minecraft Earth",
        "Minecraft Education Edition", "Minecraft Education",
      ],
      Tetris: ["Tetris DS", "Tetris DX", "Tetris Effect", "Tetris: The Grand Master"],
      // Coverage audit: the names players use ("lol" and "csgo" read as junk, "pes" found nothing).
      Warcraft: ["World of Warcraft", "WoW"],
      Yakuza: ["Like a Dragon"],
      "Counter-Strike": ["CSGO", "CS:GO", "CS GO", "CS2", "Counter Strike"],
      "Pro Evolution Soccer": ["PES", "eFootball", "Winning Eleven"],
      "Tony Hawk's": ["Tony Hawk's Pro Skater", "Tony Hawk", "THPS"],
      "League of Legends": ["LoL"],
      "The Sims": ["Sims 4", "The Sims 4", "Sims"],
      // Near misses (Nov 17): their games and the names fans use (each found nothing, or said it isn't in the ranking).
      "The Legend of Zelda": ["Breath of the Wild", "Tears of the Kingdom", "Ocarina of Time", "Zelda: Breath of the Wild", "LoZ"],
      // Missed guesses, Dec 25-29: "loz" and "silksong" found nothing. Hollow Knight isn't ranked; its sequel is its.
      "Hollow Knight": ["Silksong", "Hollow Knight: Silksong"],
      "Marvel's Spider-Man": ["Spiderman", "Spider-Man"],
      "Tomb Raider": ["Lara Croft"],
      "Need for Speed": ["NFS"],
      Civilization: ["Civ", "Sid Meier's Civilization"],
      "Five Nights at Freddy's": ["FNAF"],
      "Metal Gear": ["Metal Gear Solid", "MGS"],
      "Super Smash Bros.": ["Smash Bros", "Smash Bros."],
    },
    groups: {
      // The page counts Lego Star Wars in Lego (#12), and Star Wars' figure counts it too (#22).
      "Lego Star Wars": ["Lego", "Star Wars"],
    },
  },
  websites: {
    same: {
      "Google Search": ["Google", "google.com"],
      X: ["Twitter", "x.com"],
      ChatGPT: ["OpenAI", "Chat GPT"],
      "Microsoft Bing": ["Bing"],
      Instagram: ["IG", "Insta"],
      WhatsApp: ["Whats App"],
      // Coverage audit: what people call the sites ("office" was corrected to Virtual Office Website, "google
      // gemini" to Google Search).
      "Outlook.com": ["Outlook", "Hotmail", "Microsoft Outlook"],
      "Microsoft 365": ["Office", "Office 365", "office.com", "Microsoft Office"],
      Gemini: ["Google Gemini", "Bard", "Google Bard"],
    },
  },
  "europe-cities": {
    same: {
      Kyiv: ["Kiev"],
      "Saint Petersburg": ["St Petersburg", "St. Petersburg", "Leningrad"],
      Istanbul: ["Constantinople"],
    },
  },
  "india-cities": {
    same: {
      Bengaluru: ["Bangalore"],
      Mumbai: ["Bombay"],
      Chennai: ["Madras"],
      Kolkata: ["Calcutta"],
      Pune: ["Poona"],
      // The Maharashtra city players mean (1.2 million, renamed in 2023), not Bihar's Aurangabad (#339, renamed
      // "Aurangabad, Bihar" in topics.ts). Kashi is Varanasi's old name (and Kashgar's Chinese one, so not shared).
      "Chhatrapati Sambhajinagar": ["Aurangabad", "Aurangabad, Maharashtra"],
      Varanasi: ["Kashi"],
      // "ndmc" read as junk. Faizabad is in Ayodhya's municipal corporation (2017) and district (2018).
      "New Delhi Municipal Council": ["NDMC"],
      Faizabad: ["Ayodhya"],
    },
  },
  "china-cities": {
    same: {
      Beijing: ["Peking"],
      Guangzhou: ["Canton"],
      "Xi'an": ["Xian"],
      Chongqing: ["Chungking"],
      Tianjin: ["Tientsin"],
      // Kashgar's Chinese name (not shared: it is Varanasi's old name on India's lists).
      Kashgar: ["Kashi"],
    },
  },
  "canada-cities": {
    same: {
      Montreal: ["Montréal"],
      "St. John's": ["Saint Johns", "Saint John's"],
    },
  },
  deserts: {
    same: {
      "Great Australian Desert": [
        "Outback", "Australian Outback", "Australian deserts", "The Outback", "Australian Desert", "Australian Outback deserts",
        // Its parts (topics.ts skips them as rows: their area is counted here), as Rub' al Khali is the Arabian
        // Desert's: a player naming Australia's biggest desert means this one (coverage audit, Nov 8).
        "Great Victoria Desert", "Great Victoria", "Great Sandy Desert", "Great Sandy", "Tanami Desert", "Tanami",
        "Simpson Desert", "Gibson Desert", "Little Sandy Desert", "Strzelecki Desert",
      ],
      "Arabian Desert": ["Rub' al Khali", "Rub al Khali", "Empty Quarter", "The Empty Quarter", "Arabia"],
      "Sahara Desert": ["Sahara"],
      "Patagonian Desert": ["Patagonia"],
      // Local names.
      "Great Salt Desert": ["Dasht-e Kavir", "Dasht-i Kavir", "Kavir"],
      "Lut Desert": ["Dasht-e Lut", "Dasht-i Lut"],
      "Thar Desert": ["Great Indian Desert"],
    },
  },
  "city-visitors": {
    same: {
      Mecca: ["Makkah"],
      "Kuala Lumpur": ["KL"],
      Macau: ["Macao"],
      "Hong Kong": ["HK"],
      // Euromonitor counts Bali's arrivals under Denpasar, its capital (coverage audit, Nov 8).
      Denpasar: ["Bali"],
    },
  },
  "national-parks": {
    same: {
      "Great Smoky Mountains": ["Smoky Mountains", "Smokies", "Great Smokies"],
      "Grand Teton": ["Tetons", "Grand Tetons"],
      "Rocky Mountain": ["Rocky Mountain NP", "Rocky Mtn", "Rockies"],
    },
  },
  empires: {
    same: {
      "Xiongnu Empire": ["Xiongnu"],
      "Achaemenid Empire": ["Persian Empire", "Persia", "Persian", "First Persian Empire"],
      // Missed guesses, Nov 18: a people's name is how players name their empire ("english", "japanese" found
      // nothing). The Chinese dynasties come by "chinese" through topics.ts `countries`.
      "Empire of Japan": ["Japanese Empire", "Imperial Japan", "Japanese"],
      "British Empire": ["British", "Britain", "UK", "United Kingdom", "England", "English Empire", "English"],
      // Coverage audit: the usual English spellings and names ("sassanids" was corrected to the Umayyads, #8, and
      // "mogul empire" to the Mongols, #2).
      "Roman Empire": ["Rome", "Ancient Rome"],
      "Sasanian Empire": ["Sassanid", "Sassanid Empire", "Sassanids", "Sassanian Empire", "Sasanians", "Sassanian"],
      "Mughal Empire": ["Mogul Empire", "Moghul Empire", "Mogul", "Moghul", "Moguls", "Mughals"],
      "Byzantine Empire": ["Byzantium", "Eastern Roman Empire", "Byzantines"],
      "Jochi Khanate": ["Golden Horde", "Ulus of Jochi"],
      "Austro-Hungarian Empire": ["Austria-Hungary", "Austria Hungary", "Austro-Hungary"],
      "Soviet Union": ["USSR", "Soviet Empire", "Soviets", "U.S.S.R."],
      "Mongol Empire": ["Mongols", "Mongolian Empire"],
      "Russian Empire": ["Russia", "Tsarist Russia", "Imperial Russia"],
      "Qing dynasty": ["Qing", "Qing Empire", "Qing China"],
      "Spanish Empire": ["Spain"],
      "Second French colonial empire": ["France", "French Empire", "French colonial empire"],
      "Abbasid Caliphate": ["Abbasids"],
      "Umayyad Caliphate": ["Umayyads"],
      "Yuan dynasty": ["Yuan"],
      "United States": ["USA", "US", "America", "American Empire"],
    },
    groups: {
      // Missed guesses, Nov 18: "arab" found nothing. The Arab caliphates, offered to choose from.
      Arab: ["Rashidun Caliphate", "Umayyad Caliphate", "Abbasid Caliphate", "Fatimid Caliphate"],
      Arabs: ["Rashidun Caliphate", "Umayyad Caliphate", "Abbasid Caliphate", "Fatimid Caliphate"],
      "Arab Empire": ["Rashidun Caliphate", "Umayyad Caliphate", "Abbasid Caliphate", "Fatimid Caliphate"],
      "Arab Caliphate": ["Rashidun Caliphate", "Umayyad Caliphate", "Abbasid Caliphate", "Fatimid Caliphate"],
    },
  },
  moons: {
    same: {
      Moon: ["Luna", "The Moon", "Earth's Moon"],
    },
  },
  museums: {
    same: {
      "Museum of Modern Art": ["MoMA"],
      "National Museum of Natural History": ["Smithsonian Natural History", "Smithsonian Museum of Natural History"],
      "National Air and Space Museum": ["Smithsonian Air and Space", "Air and Space Museum"],
      Louvre: ["The Louvre", "Louvre Museum", "Musée du Louvre"],
      "Vatican Museums": ["Vatican Museum", "Musei Vaticani"],
      "Metropolitan Museum of Art": ["The Met", "Met Museum", "The Metropolitan Museum"],
      // Coverage audit: the names visitors use ("science museum" was corrected to China's, #7).
      "London Science Museum": ["Science Museum", "Science Museum London", "Science Museum, London"],
      "Victoria and Albert Museum": ["V&A", "V and A", "V&A Museum", "V&A South Kensington"],
      "Galleria degli Uffizi": ["Uffizi Gallery", "Uffizi Galleries", "The Uffizi"],
      "Prado Museum": ["Museo del Prado", "Museo Nacional del Prado", "The Prado"],
      "Musée d'Orsay": ["Orsay", "Orsay Museum", "Musee d Orsay"],
      // Missed guesses, Nov 18: "museum of natural history of london" found nothing. Its other word orders too; the
      // plain "museum of natural history" stays a choice with New York's and the Smithsonian's (#11, #17).
      "Natural History Museum, South Kensington": [
        "Natural History Museum London", "Natural History Museum, London", "London Natural History Museum", "NHM London",
        "Museum of Natural History of London", "Museum of Natural History, London", "London Museum of Natural History",
        "Natural History Museum of London",
      ],
    },
    groups: {
      Smithsonian: ["National Museum of Natural History", "National Air and Space Museum", "Smithsonian Museum of American History", "Smithsonian American Art Museum"],
    },
  },
  "market-cap-peak": {
    same: {
      PetroChina: ["Petro China"],
      Meta: ["Facebook", "Meta Platforms"],
      Alphabet: ["Google"],
      TSMC: ["Taiwan Semiconductor"],
      "Saudi Aramco": ["Aramco"],
      ExxonMobil: ["Exxon", "Exxon Mobil", "Mobil"],
      Samsung: ["Samsung Electronics"],
      // Tickers and everyday names (coverage audit, Nov 8: each found nothing).
      "General Electric": ["GE"],
      "Johnson & Johnson": ["J&J", "JNJ"],
      "Procter & Gamble": ["P&G"],
      "American International Group": ["AIG"],
      Citigroup: ["Citi", "Citibank"],
      AMD: ["Advanced Micro Devices"],
      Toyota: ["Toyota Motor", "Toyota Motor Corporation"],
      Tesla: ["Tesla Motors"],
    },
  },
  banks: {
    same: {
      Citigroup: ["Citi", "Citibank", "Citicorp"],
      "SMBC Group": ["Sumitomo Mitsui", "Sumitomo Mitsui Banking Corporation", "SMFG", "Sumitomo Mitsui Financial Group"],
      "Mitsubishi UFJ Financial Group": ["MUFG"],
      "Toronto-Dominion Bank": ["TD", "TD Bank"],
      "Royal Bank of Canada": ["RBC"],
      "Banco Bilbao Vizcaya Argentaria": ["BBVA"],
      "U.S. Bancorp": ["US Bank", "U.S. Bank"],
      "PNC Financial Services": ["PNC"],
      "Truist Financial Corp": ["Truist"],
      "Charles Schwab Corporation": ["Schwab"],
      BNY: ["BNY Mellon", "Bank of New York Mellon", "Bank of New York"],
      "Industrial and Commercial Bank of China": ["ICBC"],
      "Agricultural Bank of China": ["ABC", "Agricultural Bank"],
      "China Construction Bank": ["CCB"],
      "Bank of America": ["BofA", "BoA"],
      "JPMorgan Chase": ["JP Morgan", "Chase", "JPMorgan", "JPM"],
      "Deutsche Bank": ["DB"],
      "BNP Paribas": ["BNP"],
      "Postal Savings Bank of China": ["Postal Savings Bank", "PSBC"],
      // Short names and former names (coverage audit, Nov 8): NatWest Group was the RBS Group until 2020.
      "NatWest Group": ["RBS", "Royal Bank of Scotland", "RBS Group"],
      "State Bank of India": ["SBI"],
      "Commonwealth Bank": ["CBA", "CommBank", "Commonwealth Bank of Australia"],
      "National Australia Bank": ["NAB"],
      "Bank of Montreal": ["BMO"],
      "Société Générale": ["SocGen", "Soc Gen"],
      "Lloyds Banking Group": ["Lloyds Bank", "Lloyds TSB"],
      "Bank of China": ["BOC"],
    },
    groups: {
      Sumitomo: ["SMBC Group", "Sumitomo Mitsui Trust Holdings"],
    },
  },
  "richest-people": {
    same: {
      "S. Robson Walton": ["Rob Walton", "Robson Walton"],
      // Coverage audit: the names the West uses.
      "Ma Huateng": ["Pony Ma"],
      "Jack Ma": ["Ma Yun"],
      "Elon Musk": ["Elon"],
      "Mark Zuckerberg": ["Zuck"],
      "Jensen Huang": ["Jensen"],
      "Warren Buffett": ["Buffet"],
      "Françoise Bettencourt Meyers": ["Francoise Bettencourt Meyers", "Bettencourt Meyers", "Bettencourt"],
      "Gautam Adani": ["Adani"],
    },
    groups: {
      // The family isn't ranked (the list ranks people): naming it offers the three Waltons.
      "Walton family": ["Jim Walton", "Alice Walton", "S. Robson Walton"],
      Waltons: ["Jim Walton", "Alice Walton", "S. Robson Walton"],
      "Koch family": ["Charles Koch", "Julia Koch"],
    },
  },
  broadway: {
    same: {
      // Fans' initials ("poto", "tlk", "bom", "deh" found nothing or said it isn't in the ranking: coverage audit, Jan
      // 11 lists), and the street spelt out.
      "The Phantom of the Opera": ["Phantom", "POTO"],
      Chicago: ["Chicago the Musical"],
      "The Lion King": ["TLK"],
      "Les Misérables": ["Les Mis", "Les Miz"],
      "Mamma Mia!": ["Mama Mia"],
      "The Book of Mormon": ["Book of Mormon musical", "BoM"],
      // Coverage audit, Nov 8: "mj" and "six the musical" found nothing.
      "MJ the Musical": ["MJ", "MJ Musical"],
      Six: ["Six the Musical"],
      "Dear Evan Hansen": ["DEH"],
      "42nd Street": ["42nd St.", "Forty-Second Street"],
    },
  },
  manga: {
    same: {
      "Hunter × Hunter": ["Hunter x Hunter", "HxH"],
      "Spy × Family": ["Spy x Family", "Spy Family", "SxF"],
      "Case Closed / Detective Conan": ["Detective Conan", "Case Closed", "Conan"],
      "Demon Slayer: Kimetsu no Yaiba": ["Demon Slayer", "Kimetsu no Yaiba"],
      "Jujutsu Kaisen": ["JJK"],
      "KochiKame: Tokyo Beat Cops": ["KochiKame", "Kochira Katsushika-ku Kameari Kōen-mae Hashutsujo"],
      "Dragon Ball": ["Dragonball", "Dragon Ball Z", "DBZ"],
      // What fans call them: abbreviations and Japanese titles (coverage audit, Nov 8).
      "JoJo's Bizarre Adventure": ["JoJo", "JJBA"],
      "Attack on Titan": ["AoT", "SnK", "Shingeki no Kyojin"],
      "My Hero Academia": ["MHA", "BNHA", "Boku no Hero Academia"],
      "Fullmetal Alchemist": ["FMA", "FMAB", "Fullmetal Alchemist: Brotherhood", "Fullmetal Alchemist Brotherhood"],
      "Ranma ½": ["Ranma 1/2", "Ranma One Half"],
      "Fist of the North Star": ["Hokuto no Ken"],
      "Kuroko's Basketball": ["Kuroko no Basket", "Kuroko no Basuke"],
      "One-Punch Man": ["OPM"],
      "Chainsaw Man": ["CSM"],
    },
  },
  "nba-assists": {
    same: {
      "Nick Van Exel": ["Van Exel"],
      "Chris Paul": ["CP3"],
      "Magic Johnson": ["Magic", "Earvin Johnson"],
      "Oscar Robertson": ["The Big O", "Big O"],
      "Isiah Thomas": ["Zeke"],
      "LeBron James": ["LeBron", "King James", "LBJ"],
      "Russell Westbrook": ["Russ", "Westbrook"],
      "John Stockton": ["Stockton"],
      // Coverage audit, Nov 8. Not "The Glove" (Gary Payton): "glove" is a plain word.
      "Maurice Cheeks": ["Mo Cheeks"],
      "Kevin Johnson": ["KJ"],
      // As on nba-points: "the brow" was corrected to LeBron.
      "Anthony Davis": ["The Brow"],
    },
  },
  "nba-rebounds": {
    same: {
      "Magic Johnson": ["Magic", "Earvin Johnson"],
      "Wilt Chamberlain": ["Wilt", "Wilt the Stilt"],
      "Kareem Abdul-Jabbar": ["Kareem", "Lew Alcindor"],
      "Elvin Hayes": ["The Big E"],
      "Tim Duncan": ["The Big Fundamental", "Duncan"],
      "Kevin Garnett": ["KG", "Garnett"],
      "Bill Russell": ["Russell"],
      // As on nba-points: "the brow" was corrected to LeBron.
      "Anthony Davis": ["The Brow"],
    },
  },
  "nhl-points": {
    same: {
      "Wayne Gretzky": ["The Great One", "Gretzky"],
      "Jaromir Jagr": ["Jaromír Jágr", "Jagr"],
      "Gordie Howe": ["Mr. Hockey", "Howe"],
      "Sidney Crosby": ["Sid the Kid", "Sid", "Crosby"],
      "Mario Lemieux": ["Super Mario", "Lemieux"],
      "Alexander Ovechkin": ["Ovi", "Alex Ovechkin", "Ovechkin"],
      "Mark Messier": ["Messier"],
      "Steve Yzerman": ["Stevie Y", "Yzerman"],
    },
  },
  "mlb-hits": {
    same: {
      "Alex Rodriguez": ["A-Rod", "ARod", "A Rod"],
      "Pete Rose": ["Charlie Hustle"],
      "Hank Aaron": ["Hammerin' Hank"],
      "Stan Musial": ["Stan the Man"],
      "Carl Yastrzemski": ["Yaz"],
      "Derek Jeter": ["Jeter"],
    },
  },
  "mlb-home-runs": {
    same: {
      "Babe Ruth": ["The Babe", "The Bambino", "Bambino"],
      "Alex Rodriguez": ["A-Rod", "ARod"],
      "Willie Mays": ["Say Hey Kid"],
      "Ken Griffey Jr.": ["Griffey", "Junior Griffey"],
      "Barry Bonds": ["Bonds"],
      "Hank Aaron": ["Hammerin' Hank"],
    },
  },
  "car-models": {
    // Model names that are plain words ("mustang", "impala") aren't read as part of a longer name: say them here.
    same: {
      "Ford Model T": ["Model T", "Tin Lizzie"],
      // Coverage audit: the model alone, as people say it (under four letters, it is never read as a word of the
      // name), and the VW Bus ("vw bus" was corrected to the Beetle).
      "Mazda MX-5": ["MX-5", "MX5", "Miata", "Mazda Miata"],
      "Mazda RX-7": ["RX-7", "RX7"],
      "Porsche 911": ["911"],
      "Citroën 2CV": ["2CV", "Citroen 2CV", "Deux Chevaux", "Deux-Chevaux"],
      "Audi A4": ["A4"],
      "Peugeot 206": ["206"],
      // Each key once: a second "BMW 3 Series" and "Mercedes-Benz C-Class" further down (Nov 8 to 17) replaced these,
      // so "bmw 3" and "bmw 3 series" (read as "bmw 3") only reached the 3 Series through a correction. Its
      // generations and the M3 are the 3 Series too (coverage audit, Nov 17: "e30", "m3" found nothing).
      "BMW 3 Series": ["3 Series", "BMW 3", "BMW M3", "M3", "E30", "E36", "E46", "BMW E30", "BMW E46"],
      "Mercedes-Benz C-Class": ["C-Class", "C Class", "Mercedes C-Class", "Mercedes-Benz C Class"],
      "Volkswagen Type 2": [
        "VW Bus", "Volkswagen Bus", "Kombi", "Microbus", "VW Camper", "VW Transporter", "Type 2", "VW Van", "Volkswagen Van",
        "VW Camper Van", "VW Kombi",
      ],
      "Volkswagen Beetle": ["Fusca", "Vocho"],
      "Ford Mustang": ["Mustang"],
      "Chevrolet Impala": ["Impala", "Chevy Impala"],
      "Jeep Wrangler": ["Wrangler"],
      "Toyota Prius": ["Prius"],
      "Tesla Model Y": ["Model Y"],
      // "cutlass" was corrected to the C-Class.
      "Oldsmobile Cutlass Supreme": ["Cutlass", "Oldsmobile Cutlass", "Cutlass Supreme"],
      // Cells that glue several names of one line ("Nissan Sunny/Sentra/Pulsar/Almera"), one name each.
      // And its first name ("datsun sunny" found nothing: coverage audit, Jan 11 lists).
      "Nissan Sunny": ["Nissan Sentra", "Sentra", "Nissan Pulsar", "Nissan Almera", "Almera", "Datsun Sunny"],
      "Land Rover Series": ["Land Rover Defender"],
      // The Soviet name of the line ("zhiguli" said it isn't in the ranking).
      "Lada Riva": ["VAZ-2105", "VAZ-2104", "VAZ-2107", "Lada 2105", "Lada 2107", "Zhiguli", "Lada Zhiguli", "Lada Classic"],
      Isetta: ["BMW Isetta"],
      // Coverage audit, Nov 17: what owners and fans call them, each of which found nothing (or, for "vauxhall
      // corsa", nothing: the row is "Opel/Vauxhall"). The F-Series is Ford's full-size pickup (its heavy ones are
      // the Super Duty); the GTI and Type R are the Golf's and the Civic's sporty versions.
      "Ford F-Series": ["Ford pickup", "Ford pickup truck", "Ford truck", "Super Duty", "Ford Super Duty", "F-350", "F-450"],
      "Volkswagen Golf": ["GTI", "Golf R32"],
      "Honda Civic": ["Civic Type R", "Honda Civic Type R"],
      // "corolla hybrid" found nothing where the Camry's and Accord's hybrids land (coverage audit, Jan 11 lists).
      "Toyota Corolla": ["AE86", "Corolla Levin", "Toyota Corolla Levin", "Corolla Hybrid", "Toyota Corolla Hybrid"],
      "Opel Corsa": ["Vauxhall Corsa", "Corsa"],
      "Volvo 200 Series": ["Volvo 240", "Volvo 200", "Volvo 260"],
      "Mazda Familia": ["Mazda 323", "323", "Mazda Protegé", "Mazda Protege"],
      "Nissan Z-car": ["Nissan Z", "Fairlady Z", "Nissan Fairlady Z", "Datsun 240Z", "240Z", "350Z", "370Z", "Nissan 350Z", "Nissan 370Z"],
      "Trabant 601": ["Trabant", "Trabi", "Trabbi"],
      "Smart Fortwo": ["Smart car", "Smart ForTwo"],
      "Chevrolet Silverado": ["Chevy Silverado"],
      "Chevrolet Corvette": ["Chevy Corvette"],
      "Chevrolet Camaro": ["Chevy Camaro"],
      "Ram Pickup": ["Ram truck", "Ram Trucks", "Dodge Ram 1500"],
      "Honda CR-V": ["Honda CRV"],
      "Toyota RAV4": ["Toyota Rav 4"],
      "Toyota Yaris": ["Toyota Vitz", "Vitz"],
      "Mitsubishi Lancer": ["Lancer Evolution", "Lancer Evo", "Mitsubishi Lancer Evolution"],
      Mini: ["Austin Mini", "Morris Mini", "Classic Mini", "Mini Cooper S"],
      // Coverage audit, Jan 11 lists: the Jetta's European names ("vw bora" found nothing).
      "Volkswagen Jetta": ["VW Bora", "Volkswagen Bora", "VW Vento", "Volkswagen Vento"],
    },
    // "chevy" said it isn't in the ranking while "chevrolet" offers the four (coverage audit, Jan 11 lists).
    groups: { Chevy: ["Chevrolet Impala", "Chevrolet Silverado", "Chevrolet Corvette", "Chevrolet Camaro"] },
  },
  "spotify-artists": {
    same: {
      "Guns N' Roses": ["Guns and Roses", "GNR"],
      "Bruno Mars": ["Bruno"],
      "Lady Gaga": ["Gaga"],
      "Ariana Grande": ["Ariana"],
      "Taylor Swift": ["Taylor", "T-Swift"],
      "Bad Bunny": ["Benito"],
      // "tupac" asked to confirm Tupac Shakur (owner, Nov 18: famous names count).
      "Tupac Shakur": ["Tupac", "2Pac"],
    },
  },
  "grand-slam-titles": {
    // "del potro" asked to confirm Juan Martín del Potro: his surname is "del Potro", not "Potro".
    same: { "Juan Martín del Potro": ["Del Potro", "Delpo"] },
  },
  "car-makers": {
    same: {
      "Hyundai Motor Group": ["Kia", "Kia Motors", "Genesis", "Genesis Motor", "Hyundai Motor Company", "Hyundai", "Hyundai-Kia"],
      "General Motors": ["Chevrolet", "Chevy", "Cadillac", "Buick", "GMC", "GM"],
      Stellantis: ["Jeep", "Dodge", "Ram", "Ram Trucks", "Chrysler", "Fiat", "Peugeot", "Citroën", "Citroen", "Opel", "Vauxhall", "Alfa Romeo", "Maserati", "Lancia", "Fiat Chrysler", "Fiat-Chrysler", "FCA", "PSA", "PSA Group", "Groupe PSA"],
      "Volkswagen Group": ["Audi", "Porsche", "Skoda", "Škoda", "SEAT", "Cupra", "Bentley", "Lamborghini", "VW", "Volkswagen"],
      Toyota: ["Lexus", "Daihatsu"],
      Honda: ["Acura"],
      // China's brands by their group, as Volvo is Geely's (coverage audit, Nov 8: each found nothing). SAIC's count
      // includes SAIC-GM-Wuling (Wuling, Baojun).
      Geely: ["Volvo", "Volvo Cars", "Polestar", "Lotus", "Zeekr", "Lynk & Co", "Lynk and Co", "Lynk"],
      "SAIC Motor": ["MG", "SAIC", "Roewe", "Wuling", "Baojun", "SGMW", "SAIC-GM-Wuling"],
      "Great Wall": ["Great Wall Motor", "Great Wall Motors", "GWM", "Haval"],
      Chery: ["Omoda", "Jaecoo", "Jetour"],
      // The names people say: "proton" and "lucid" are words, so they aren't read as part of the longer name.
      "Proton Holdings": ["Proton"],
      "Lucid Motors": ["Lucid"],
      Ford: ["Lincoln"],
      Nissan: ["Infiniti", "Datsun"],
      Suzuki: ["Maruti Suzuki", "Maruti"],
      "BYD Auto": ["BYD"],
      // Unranked groups, each one entry with its brands.
      // What owners call them: "merc", "beemer" and "bimmer" found nothing (coverage audit, Nov 17).
      "Mercedes-Benz": ["Mercedes", "Benz", "Mercedes-Benz Group", "Merc"],
      Tata: ["Tata Motors", "Tata Motors Passenger Vehicles", "Jaguar", "Jaguar Cars", "Land Rover", "Jaguar Land Rover", "JLR"],
      BMW: ["BMW Group", "Mini", "Rolls-Royce", "Rolls-Royce Motor Cars", "Beemer", "Bimmer"],
      "Tesla, Inc.": ["Tesla", "Tesla Motors"],
    },
  },
  "us-metros": {
    same: {
      "San Francisco–Oakland–Fremont": ["Bay Area", "San Francisco Bay Area", "SF Bay Area", "SF"],
      "Minneapolis–St. Paul–Bloomington": ["Twin Cities"],
      // A player who types Manhattan or a borough means New York (coverage audit, Nov 8: "manhattan" cost a life as
      // Manhattan, Kansas, renamed "Manhattan, Kansas" in topics.ts).
      "New York–Newark–Jersey City": [
        "NYC", "New York City", "New York metro", "Tri-State Area", "NY", "Big Apple", "The Big Apple", "Manhattan",
        "Brooklyn", "The Bronx", "Bronx", "Staten Island", "Long Island",
      ],
      "Riverside–San Bernardino–Ontario": ["Inland Empire"],
      "Tampa–St. Petersburg–Clearwater": ["Tampa Bay", "Tampa Bay Area"],
      "St. Louis": ["Saint Louis", "St Louis", "STL"],
      "San Jose–Sunnyvale–Santa Clara": ["Silicon Valley", "San Jose"],
      "New Orleans–Metairie": ["NOLA", "Big Easy", "The Big Easy"],
      "Salt Lake City–Murray": ["SLC"],
      "Atlanta–Sandy Springs–Roswell": ["Metro Atlanta", "ATL"],
      "Kansas City": ["KC"],
      "Detroit–Warren–Dearborn": ["Motor City", "Metro Detroit"],
      "Las Vegas–Henderson–North Las Vegas": ["Vegas", "Sin City"],
      "Chicago–Naperville–Elgin": ["Chicagoland", "Windy City"],
      "Los Angeles–Long Beach–Anaheim": ["LA", "Greater Los Angeles"],
      "Dallas–Fort Worth–Arlington": ["DFW", "Dallas-Fort Worth", "Metroplex"],
      "Washington–Arlington–Alexandria": ["DC", "Washington DC", "Washington, D.C."],
      "Miami–Fort Lauderdale–West Palm Beach": ["South Florida"],
      "Philadelphia–Camden–Wilmington": ["Philly"],
      "Houston–Pasadena–The Woodlands": ["Greater Houston", "H-Town"],
    },
  },
  "us-box-office": {
    same: {
      "E.T. the Extra-Terrestrial": ["ET", "E.T."],
      "Avatar: Fire and Ash": ["Avatar 3"],
      "Avengers: Infinity War": ["Infinity Wars"],
      "Harry Potter and the Sorcerer's Stone": ["Harry Potter and the Philosopher's Stone", "Philosopher's Stone", "Sorcerer's Stone"],
      // Sequels by number (coverage audit, Nov 8): Brand New Day is Tom Holland's fourth Spider-Man film.
      "Black Panther: Wakanda Forever": ["Black Panther 2"],
      "Spider-Man: Brand New Day": ["Spider-Man 4"],
      "Furious 7": ["Fast & Furious 7", "Fast and Furious 7", "Fast 7"],
      "The Fate of the Furious": ["Fast & Furious 8", "Fast and Furious 8", "Fast 8", "F8", "Furious 8"],
      // A by-year table names it short, and the Nov 17 rebuild lost the full title (free since).
      "Animal House": ["National Lampoon's Animal House"],
    },
    groups: {
      // The franchise's name: its films here (Furious 7 is ranked). The Fellowship of the Ring is an answer since the
      // Nov 17 rebuild (no longer merged into another film).
      "Fast and Furious": ["Furious 7", "The Fate of the Furious"],
      LOTR: ["The Lord of the Rings: The Return of the King", "The Lord of the Rings: The Two Towers", "The Lord of the Rings: The Fellowship of the Ring"],
      "Lord of the Rings": ["The Lord of the Rings: The Return of the King", "The Lord of the Rings: The Two Towers", "The Lord of the Rings: The Fellowship of the Ring"],
      HP: ["Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Sorcerer's Stone", "Harry Potter and the Goblet of Fire"],
      "Harry Potter": ["Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Sorcerer's Stone", "Harry Potter and the Goblet of Fire"],
    },
  },
  "films-gross": {
    same: {
      "Avatar: Fire and Ash": ["Avatar 3"],
      "The Lord of the Rings: The Return of the King": ["LOTR", "Lord of the Rings", "Return of the King", "ROTK"],
      "Harry Potter and the Philosopher's Stone": ["Harry Potter and the Sorcerer's Stone", "Sorcerer's Stone", "Philosopher's Stone"],
      // Coverage audit, Nov 8: "e.t." and "fast 7" found nothing.
      "E.T. the Extra-Terrestrial": ["E.T.", "ET"],
      "Furious 7": ["Fast & Furious 7", "Fast and Furious 7", "Fast 7"],
      "The Fate of the Furious": ["Fast & Furious 8", "Fast and Furious 8", "Fast 8", "F8", "Furious 8"],
    },
    groups: {
      HP: ["Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Philosopher's Stone", "Harry Potter and the Goblet of Fire", "Harry Potter and the Half-Blood Prince"],
      "Harry Potter": ["Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Philosopher's Stone", "Harry Potter and the Goblet of Fire", "Harry Potter and the Half-Blood Prince"],
      SW: ["Star Wars: The Force Awakens", "Star Wars: The Last Jedi", "Star Wars: The Rise of Skywalker", "Rogue One: A Star Wars Story"],
    },
  },
  "expensive-films": {
    same: {
      "Harry Potter and the Philosopher's Stone": ["Harry Potter and the Sorcerer's Stone", "Sorcerer's Stone", "Philosopher's Stone"],
      // As on the box-office lists ("avatar 3" found nothing here).
      "Avatar: Fire and Ash": ["Avatar 3"],
    },
    groups: {
      "Fast and Furious": ["Fast X", "Furious 7", "The Fate of the Furious"],
      "Fast & Furious": ["Fast X", "Furious 7", "The Fate of the Furious"],
      HP: ["Harry Potter and the Half-Blood Prince", "Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Philosopher's Stone", "Harry Potter and the Goblet of Fire"],
      "Harry Potter": ["Harry Potter and the Half-Blood Prince", "Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Philosopher's Stone", "Harry Potter and the Goblet of Fire"],
      LOTR: ["The Lord of the Rings: The Return of the King", "The Lord of the Rings: The Two Towers"],
      "Lord of the Rings": ["The Lord of the Rings: The Return of the King", "The Lord of the Rings: The Two Towers"],
      SW: ["Star Wars: The Force Awakens", "Star Wars: The Rise of Skywalker", "Star Wars: The Last Jedi", "Solo: A Star Wars Story"],
    },
  },
  "ballon-dor-countries": {
    same: {
      Germany: ["West Germany"],
      // England plays as itself here, so the United Kingdom's forms skip this list.
      England: ["English"],
    },
    groups: {
      // The home nations with a winner (Wales has none); the United Kingdom has no team of its own (coverage audit,
      // Nov 8: "uk" and "britain" found nothing).
      "United Kingdom": ["England", "Scotland", "Northern Ireland"],
      UK: ["England", "Scotland", "Northern Ireland"],
      Britain: ["England", "Scotland", "Northern Ireland"],
      "Great Britain": ["England", "Scotland", "Northern Ireland"],
      GB: ["England", "Scotland", "Northern Ireland"],
      British: ["England", "Scotland", "Northern Ireland"],
    },
  },
  "first-satellites": {
    same: {
      // Sputnik's country is what "russia" means here, as players say it; Russia's own first (1992) is no row.
      "Soviet Union": ["Russia", "Russian", "Russians", "Soviets"],
      // Azur (1969) was West Germany's; reunited Germany has no first of its own.
      "West Germany": ["Germany", "German", "Deutschland"],
    },
  },
  "university-endowments": {
    same: {
      // Princeton is the university: Princeton Theological Seminary (#58) took the short form too, so "princeton" asked
      // before counting, and once Princeton was found offered the Seminary for a life (list judge, Jan 1).
      "Princeton University": ["Princeton"],
      // Coverage audit, Jan 11 new lists: each found nothing. Harvard and Yale Colleges are the undergraduate schools.
      // Not "Colombia" for Columbia: the lexicon would store it as a slip of "Columbia", a life on the city lists.
      "Harvard University": ["Harvard College"],
      "Yale University": ["Yale College"],
      "University of Chicago": ["U of Chicago"],
      "Washington University in St. Louis": ["Washington U"],
      "University of Southern California": ["Southern Cal"],
      "George Washington University": ["GW"],
      "Case Western Reserve University": ["CWRU"],
    },
  },
  "nobel-countries": {
    same: {
      Germany: ["West Germany"],
    },
  },
  "olympic-medals": {
    same: {
      // The table's names for Taiwan and the US Virgin Islands; "ROC" there is the Russian Olympic Committee.
      "Chinese Taipei": ["Taiwan", "Taiwanese", "Formosa", "Republic of China"],
      "Virgin Islands": ["U.S. Virgin Islands", "US Virgin Islands", "United States Virgin Islands", "USVI"],
      ROC: ["Russian Olympic Committee"],
    },
  },
  "winter-olympics-countries": {
    same: {
      // Russia's 2022 team, an entry of its own like its 2018 one (Olympic Athletes from Russia): "roc" is not Taiwan's
      // (no Winter medal) nor Russia's. It takes none of Taiwan's other names (topics.ts `notCountries`).
      "Russian Olympic Committee": ["ROC"],
      // Coverage audit (Nov 13): "team canada" found nothing, where "team usa" and "team gb" land.
      Canada: ["Team Canada"],
    },
  },
  "happiest-countries": {
    same: {
      // Builder's fan run (Nov 13): "lux" found nothing.
      Luxembourg: ["Lux"],
    },
  },
  "fast-food-chains": {
    same: {
      "Dunkin' Donuts": ["Dunkin", "Dunkin'"],
      "Chick-fil-A": ["Chickfila"],
      "Chipotle Mexican Grill": ["Chipotle"],
      "Sonic Drive-In": ["Sonic"],
      "Dairy Queen": ["DQ"],
      "Tim Hortons": ["Tims", "Timmies"],
      "Popeyes": ["Popeyes Louisiana Kitchen"],
      "Carl's Jr.": ["Carl's Junior"],
      "A&W Restaurants": ["A&W"],
      "Raising Cane's Chicken Fingers": ["Raising Cane's", "Cane's"],
      "Jersey Mike's Subs": ["Jersey Mike's"],
      "Bojangles' Famous Chicken 'n Biscuits": ["Bojangles"],
      "Church's Texas Chicken": ["Church's Chicken", "Church's", "Texas Chicken"],
      "Checkers and Rally's": ["Checkers", "Rally's"],
      "Freddy's Frozen Custard & Steakburgers": ["Freddy's"],
      "Moe's Southwest Grill": ["Moe's"],
      "Steak 'n Shake": ["Steak and Shake"],
      "Hunt Brothers Pizza": ["Hunt Brothers"],
      "Firehouse Subs": ["Firehouse"],
      "Rita's Italian Ice": ["Rita's"],
      "Shakey's Pizza": ["Shakey's"],
      "Costa Coffee": ["Costa"],
      "Panera Bread": ["Panera"],
      "Hey Tea": ["Heytea"],
      // Coverage audit, Nov 8. "mcdonald" is a surname elsewhere, so the slip isn't corrected. Hungry Jack's is
      // Burger King in Australia, counted in its locations.
      "McDonald's": ["McDonald", "McDo", "Golden Arches"],
      "Burger King": ["Hungry Jack's", "Hungry Jacks"],
    },
  },
  airports: {
    same: {
      "Gatwick Airport":["London Gatwick", "London Gatwick Airport", "Gatwick"],
      "Leonardo da Vinci Rome Fiumicino Airport": ["Fiumicino", "Rome–Fiumicino International Airport", "Leonardo da Vinci–Fiumicino Airport"],
      "Hartsfield–Jackson Atlanta International Airport": ["Atlanta", "Atlanta Airport"],
      "Dubai International Airport": ["Dubai"],
      "Tokyo Haneda Airport": ["Haneda"],
      "Dallas Fort Worth International Airport": ["Dallas", "Fort Worth", "Dallas Fort Worth"],
      "Shanghai Pudong International Airport": ["Pudong"],
      "O'Hare International Airport": ["Chicago", "Chicago O'Hare"],
      "Heathrow Airport": ["London Heathrow"],
      "Guangzhou Baiyun International Airport": ["Guangzhou", "Baiyun"],
      "Denver International Airport": ["Denver"],
      "Indira Gandhi International Airport": ["Delhi", "New Delhi", "Delhi Airport", "IGI"],
      "Seoul Incheon International Airport": ["Incheon"],
      "Los Angeles International Airport": ["Los Angeles", "LA"],
      "Charles de Gaulle Airport": ["Paris CDG", "Roissy", "Paris Charles de Gaulle"],
      "Beijing Capital International Airport": ["Beijing Capital"],
      "Singapore Changi Airport": ["Singapore", "Changi"],
      "Amsterdam Airport Schiphol": ["Amsterdam", "Schiphol"],
      "Shenzhen Bao'an International Airport": ["Shenzhen"],
      "Kuala Lumpur International Airport": ["Kuala Lumpur", "KL", "KLIA"],
      "Frankfurt Airport": ["Frankfurt"],
      "Suvarnabhumi Airport": ["Bangkok"],
      "John F. Kennedy International Airport": ["Kennedy", "JFK Airport"],
      "Hong Kong International Airport": ["Hong Kong", "Chek Lap Kok"],
      "Orlando International Airport": ["Orlando"],
      "Josep Tarradellas Barcelona–El Prat Airport": ["Barcelona", "El Prat"],
      "Chhatrapati Shivaji Maharaj International Airport": ["Mumbai", "Mumbai Airport", "Bombay"],
      "Miami International Airport": ["Miami"],
      "Harry Reid International Airport": ["Las Vegas", "Vegas"],
      "Soekarno–Hatta International Airport": ["Jakarta"],
      "San Francisco International Airport": ["San Francisco", "SF"],
      "Hamad International Airport": ["Doha"],
      "Charlotte Douglas International Airport": ["Charlotte"],
      "King Abdulaziz International Airport": ["Jeddah"],
      "Seattle–Tacoma International Airport": ["Seattle", "Sea-Tac", "SeaTac"],
      "Ninoy Aquino International Airport": ["Manila"],
      "Phoenix Sky Harbor International Airport": ["Phoenix"],
      "Hangzhou Xiaoshan International Airport": ["Hangzhou"],
      "Chongqing Jiangbei International Airport": ["Chongqing"],
      "Kunming Changshui International Airport": ["Kunming"],
      "Xi'an Xianyang International Airport": ["Xi'an", "Xian"],
      "George Bush Intercontinental Airport": ["Houston"],
      "Taoyuan International Airport": ["Taipei", "Taoyuan"],
      "Toronto Pearson International Airport": ["Toronto", "Pearson"],
      "São Paulo/Guarulhos International Airport": ["São Paulo", "Guarulhos"],
      "Logan International Airport": ["Boston"],
      "Munich Airport": ["Munich"],
      "Sydney Kingsford Smith Airport": ["Sydney"],
      "Detroit Metropolitan Airport": ["Detroit"],
      "Mexico City International Airport": ["Mexico City"],
      "El Dorado International Airport": ["Bogotá"],
      "Tan Son Nhat International Airport": ["Ho Chi Minh City", "Saigon"],
      "Noi Bai International Airport": ["Hanoi"],
      "Cancún International Airport": ["Cancún"],
      "Salt Lake City International Airport": ["Salt Lake City"],
      "Minneapolis/St Paul International Airport": ["Minneapolis"],
      "Fort Lauderdale–Hollywood International Airport": ["Fort Lauderdale"],
      "Changsha Huanghua International Airport": ["Changsha"],
      "Zhengzhou Xinzheng International Airport": ["Zhengzhou"],
      "Nanjing Lukou International Airport": ["Nanjing"],
      "Xiamen Gaoqi International Airport": ["Xiamen"],
      "Guiyang Longdongbao International Airport": ["Guiyang"],
      "Haikou Meilan International Airport": ["Haikou"],
    },
    groups: {
      London: ["Heathrow Airport", "Gatwick Airport"],
      Paris: ["Charles de Gaulle Airport", "Orly Airport"],
      "New York": ["John F. Kennedy International Airport", "Newark Liberty International Airport", "LaGuardia Airport"],
      "New York City": ["John F. Kennedy International Airport", "Newark Liberty International Airport", "LaGuardia Airport"],
      NYC: ["John F. Kennedy International Airport", "Newark Liberty International Airport", "LaGuardia Airport"],
      Tokyo: ["Tokyo Haneda Airport", "Narita International Airport"],
      Shanghai: ["Shanghai Pudong International Airport", "Shanghai Hongqiao International Airport"],
      Beijing: ["Beijing Capital International Airport", "Beijing Daxing International Airport"],
      Seoul: ["Seoul Incheon International Airport", "Gimpo International Airport"],
      Istanbul: ["Istanbul Airport", "Istanbul Sabiha Gökçen International Airport"],
      Chengdu: ["Chengdu Tianfu International Airport", "Chengdu Shuangliu International Airport"],
      Moscow: ["Sheremetyevo International Airport", "Moscow Domodedovo Airport"],
    },
  },
  "dog-breeds": {
    // What owners call the breeds outside the top 10 (only ranked rows get redirects). Several are plain words
    // ("husky", "maltese", "corgi", "collie") that the matcher wouldn't read as part of the longer name.
    same: {
      "Yorkshire Terrier": ["Yorkie", "Yorkies"],
      "Siberian Husky": ["Husky", "Huskies", "Huskie"],
      "Pembroke Welsh Corgi": ["Corgi", "Corgis", "Welsh Corgi"],
      "Doberman Pinscher": ["Doberman", "Dobie"],
      "Australian Shepherd": ["Aussie"],
      // "amstaff" and "mini aussie" found nothing (coverage audit, Nov 17); the AKC renamed the Miniature Australian
      // Shepherd in 2015.
      "American Staffordshire Terrier": ["AmStaff", "Am Staff"],
      "Miniature American Shepherd": ["Mini Aussie", "Miniature Australian Shepherd", "Mini Australian Shepherd"],
      "Shetland Sheepdog": ["Sheltie"],
      "Bernese Mountain Dog": ["Berner", "Bernese"],
      "Miniature Schnauzer": ["Mini Schnauzer"],
      "Bichon Frisé": ["Bichon"],
      "West Highland White Terrier": ["Westie", "West Highland Terrier", "Westy", "Westies"],
      "Cavalier King Charles Spaniel": ["Cavalier", "Cavalier King Charles"],
      Dalmatian: ["Dalmatians"],
      Pomeranian: ["Pom", "Poms", "Pomeranians"],
      Newfoundland: ["Newfie"],
      "St. Bernard": ["Saint Bernard", "St Bernards", "St. Bernards", "Saint Bernards"],
      // Coverage audit, Nov 8: each found nothing.
      "Scottish Terrier": ["Scottie", "Scotty", "Scotties"],
      "Irish Wolfhound": ["Wolfhound", "Wolfhounds"],
      "Border Collie": ["Border Collies"],
      "Belgian Shepherd": ["Belgian Malinois", "Malinois", "Belgian Sheepdog", "Belgian Tervuren", "Tervuren"],
      "Staffordshire Bull Terrier": ["Staffy", "Staffie"],
      "Chow Chow": ["Chow"],
      "Shiba Inu": ["Shiba"],
      "Jack Russell Terrier": ["Jack Russell"],
      "English Mastiff": ["Mastiff"],
      "Rhodesian Ridgeback": ["Ridgeback"],
      Pug: ["Pugs"],
      // Spelled the way it sounds (players, Nov 26: "chiwawa" found nothing), four edits away, past any slip;
      // "chihuahau" changes the last letter, which a slip of an unranked name keeps.
      Chihuahua: ["Chihuahuas", "Chiwawa", "Chiwawas", "Chiwauwa", "Chihuahau"],
      Boxer: ["Boxers"],
      "Great Dane": ["Great Danes"],
      // The AKC's names for them.
      "American Cocker Spaniel": ["Cocker Spaniel"],
      "Rough Collie": ["Collie"],
      "King Charles Spaniel": ["English Toy Spaniel"],
      "Brittany Spaniel": ["Brittany"],
      Kooikerhondje: ["Nederlandse Kooikerhondje"],
      "Shar Pei": ["Chinese Shar-Pei"],
      Xoloitzcuintli: ["Xolo", "Mexican Hairless Dog"],
      "Australian Cattle Dog": ["Blue Heeler", "Red Heeler", "Queensland Heeler"],
      "Alaskan Malamute": ["Malamute"],
    },
    groups: {
      Schnauzer: ["Miniature Schnauzer", "Standard Schnauzer", "Giant Schnauzer"],
      "Fox Terrier": ["Wire Fox Terrier", "Smooth Fox Terrier"],
      // "cocker" and "springer" found nothing: the game asks which (coverage audit, Nov 8).
      Cocker: ["American Cocker Spaniel", "English Cocker Spaniel"],
      Cockers: ["American Cocker Spaniel", "English Cocker Spaniel"],
      Springer: ["English Springer Spaniel", "Welsh Springer Spaniel"],
      "Springer Spaniel": ["English Springer Spaniel", "Welsh Springer Spaniel"],
    },
  },
  passwords: {
    // Coverage audit: spacing never matters elsewhere ("i love you" reads its "i" as the numeral 1).
    same: { iloveyou: ["i love you", "I love u", "iloveu"] },
  },
  retailers: {
    // All digits, so the automatic aliases drop them as numbers (coverage audit: "7 11" was not 7-Eleven).
    same: { "Seven & I Holdings": ["7-11", "711", "7/11"] },
  },
  "athletes-earnings": {
    // The usual spelling of the name, and a typo of it (judge, cycle 5).
    same: {
      "Jon Rahm": ["John Rahm", "Jhon Rahm"],
      // Coverage audit: how fans write them.
      Neymar: ["Neymar Jr", "Neymar Jr."],
      "Dak Prescott": ["Dak"],
    },
  },
  // Coverage audit, Nov 8: what players typed that found nothing, or found the wrong answer.
  "pixar-films": {
    same: { Lightyear: ["Buzz Lightyear"] },
  },
  "population-density": {
    // The table counts the Gaza Strip (5,950/km² in the page's note) and the West Bank as Palestine (#13), the
    // famous dense place players name ("gaza" found nothing).
    same: { Palestine: ["Gaza", "Gaza Strip", "West Bank"] },
  },
  instagram: {
    // Only one Kim and one Leo here; three letters are below the matcher's word-of-a-name minimum.
    same: { "Kim Kardashian": ["Kim"], "Lionel Messi": ["Leo"] },
  },
  "football-club-revenue": {
    same: { Lyon: ["Olympique Lyonnais", "OL"], Marseille: ["OM"] },
  },
  "smallest-countries": {
    // Monaco's best-known district, which players name for the country.
    same: { Monaco: ["Monte Carlo"] },
  },
  "music-artists": {
    // Not built yet: music-artists is protected until after Nov 10 16:00 HKT (docs/REBUILD_QUEUE.md). His legal
    // name since 2021.
    same: { "Kanye West": ["Ye"], "Tupac Shakur": ["Tupac", "2Pac"] },
  },
  // Nov 20, second round.
  "populous-islands": {
    same: {
      // As on islands: the kingdom and its nations are Great Britain ("uk" offered Cyprus and Portsea Island), a
      // country that shares an island names it.
      "Great Britain": ["UK", "United Kingdom", "Britain", "England", "Scotland", "Wales", "GB"],
      "New Guinea": ["Papua New Guinea", "PNG", "Papua"],
      Borneo: ["Kalimantan"],
      Ireland: ["Republic of Ireland", "Northern Ireland", "Eire"],
      Hispaniola: ["Haiti", "Dominican Republic"],
      Sulawesi: ["Celebes"],
      // The city on it, as "Mumbai Island" (a redirect to Salsette) and as the old Bombay Island, merged into it.
      Salsette: ["Mumbai", "Bombay", "Bombay Island"],
      "Singapore Island": ["Singapore"],
      "Manhattan Island": ["Manhattan"],
    },
    groups: {
      // "usa" offers the country's islands, but "united states" is two words the game reads as generic ("united",
      // "states"), so it said it isn't an answer (list judge, Nov 20). The same four "usa" offers first.
      "United States": ["Long Island", "Puerto Rico", "Manhattan Island", "Oʻahu"],
    },
  },
  "golf-countries": {
    // The nations count as themselves, so the United Kingdom's forms skip this list (as on world-cup-wins).
    same: { England: ["English"], Scotland: ["Scottish"] },
    groups: {
      // No United Kingdom row: its names offer the two nations in the count ("uk" found nothing).
      "United Kingdom": ["England", "Scotland"],
      UK: ["England", "Scotland"],
      Britain: ["England", "Scotland"],
      "Great Britain": ["England", "Scotland"],
      GB: ["England", "Scotland"],
      British: ["England", "Scotland"],
    },
  },
  // Nov 20 candidates.
  "world-cup-wins": {
    same: {
      // The home nations play as themselves, so the United Kingdom's forms skip this list (as on ballon-dor-countries).
      England: ["English", "Three Lions"],
      Scotland: ["Scottish"],
      Wales: ["Welsh"],
      // FIFA credits each team with its predecessor's record (the table's own breakdown): West Germany's wins are
      // Germany's, the Soviet Union's Russia's, Yugoslavia's Serbia's.
      Germany: ["West Germany"],
      Russia: ["Soviet Union", "USSR", "Soviets"],
      Serbia: ["Yugoslavia", "Serbia and Montenegro"],
      Netherlands: ["Holland", "Dutch"],
      "United States": ["USMNT"],
    },
    groups: {
      // No United Kingdom team: its names offer the four home nations (the game asks which).
      "United Kingdom": ["England", "Scotland", "Northern Ireland", "Wales"],
      UK: ["England", "Scotland", "Northern Ireland", "Wales"],
      Britain: ["England", "Scotland", "Northern Ireland", "Wales"],
      "Great Britain": ["England", "Scotland", "Northern Ireland", "Wales"],
      GB: ["England", "Scotland", "Northern Ireland", "Wales"],
      British: ["England", "Scotland", "Northern Ireland", "Wales"],
      // Both successors carry Czechoslovakia's record.
      Czechoslovakia: ["Czech Republic", "Slovakia"],
    },
  },
  "film-series": {
    // A name of digits is dropped as a table's number (build.ts `usableAlias`); curated here, it ships ("007" read
    // "isn't an answer for this list": list judge, Nov 20).
    same: { "James Bond": ["007"] },
    // DC's two series in the top 10 ("dc" found nothing): the game asks which.
    groups: { DC: ["DC Extended Universe", "Batman"], "DC Comics": ["DC Extended Universe", "Batman"] },
  },
  "f1-wins-by-country": {
    // Von Trips and Mass raced for West Germany; the table counts their wins as Germany's (list judge, Nov 20).
    same: { Germany: ["West Germany"] },
  },
  // Coverage audit, Jan 11 lists: what players and fans type that found nothing, said it isn't in the ranking, or
  // asked "did you mean" for a name the film goes by.
  "anime-films": {
    same: {
      "Demon Slayer: Kimetsu no Yaiba – The Movie: Infinity Castle": ["Infinity Castle Part 1", "Demon Slayer: Infinity Castle Part 1"],
      // The TV cut of the film.
      "Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train": ["Mugen Train Arc"],
      "Chainsaw Man – The Movie: Reze Arc": ["Chainsaw Man: Reze Arc"],
      // normalize() reads a lone "x" as 10: "spy x family" meets only an alias spelt so.
      "Spy x Family Code: White": ["Spy x Family"],
      "Jujutsu Kaisen 0": ["Jujutsu Kaisen Zero", "Jujutsu Kaisen"],
      "Pokémon: The First Movie": ["Pokémon: Mewtwo Strikes Back"],
      "Dragon Ball Z: Battle of Gods": ["DBZ: Battle of Gods"],
      "Dragon Ball Z: Resurrection 'F'": ["DBZ: Resurrection F"],
      "Dragon Ball Super: Broly": ["DBS: Broly"],
      "Dragon Ball Super: Super Hero": ["DBS: Super Hero"],
      // Ghibli's Japanese titles, and the names fans use (the top 10 have theirs from redirects; these rank below).
      "Castle in the Sky": ["Laputa", "Laputa: Castle in the Sky", "Tenkū no Shiro Laputa"],
      "Kiki's Delivery Service": ["Kiki", "Majo no Takkyūbin"],
      "Grave of the Fireflies": ["Hotaru no Haka"],
      "Porco Rosso": ["Kurenai no Buta"],
      "Nausicaä of the Valley of the Wind": ["Nausicaä", "Kaze no Tani no Naushika"],
      "Sword Art Online the Movie: Ordinal Scale": ["SAO: Ordinal Scale", "Sword Art Online: Ordinal Scale"],
    },
    groups: {
      DBZ: ["Dragon Ball Z: Battle of Gods", "Dragon Ball Z: Resurrection 'F'"],
      DBS: ["Dragon Ball Super: Broly", "Dragon Ball Super: Super Hero"],
      // Detective Conan's US title: the game offers the films "conan" does, the four highest-grossing.
      "Case Closed": [
        "Detective Conan: One-eyed Flashback", "Detective Conan: The Million-dollar Pentagram",
        "Detective Conan: The Fist of Blue Sapphire", "Detective Conan: Black Iron Submarine",
      ],
    },
  },
  "universe-elements": {
    // An isotope is its element: the page's table of the Solar System's commonest nuclides names them so.
    same: {
      Hydrogen: ["Deuterium", "Protium", "Tritium", "Hydrogen-1", "Hydrogen-2"],
      Helium: ["Helium-4", "Helium-3"],
      Oxygen: ["Oxygen-16"],
      Carbon: ["Carbon-12", "Carbon-13"],
      Neon: ["Neon-20"],
      Iron: ["Iron-56"],
      Nitrogen: ["Nitrogen-14"],
      Silicon: ["Silicon-28"],
      Magnesium: ["Magnesium-24"],
      Sulfur: ["Sulfur-32", "Sulphur-32"],
    },
  },
  "state-capitals": { same: { "Jefferson City": ["Jeff City"] } },
};
