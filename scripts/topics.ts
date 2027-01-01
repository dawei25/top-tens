import { UNIVERSES, US_STATE_CODES, type DivisionCountry, type Region, type Universe } from "./gazetteer";
import type { ValueKind } from "./values";

export interface Topic {
  /** When the table's numbers are from, if the page doesn't say in a way scripts/dates.ts can read. */
  dataAsOf?: string;
  /**
   * A new list that runs first as a daily (owner, Nov 4): its index entry says `debut`, and random play (list and
   * Blitz) never offers it until its first day as Today's list or Today's Blitz has run (src/game/daily.ts
   * `heldDebuts`). The day after, it is in random play like any other. Every new topic gets it. A list a judge sends
   * to free play only would be held for good: drop the flag (any build refreshes the index's flags; validate.ts
   * checks they agree).
   */
  debut?: boolean;
  id: string;
  category: "Geography" | "Entertainment" | "Sports" | "Business" | "Culture" | "Science" | "Oddball";
  /** Says what kind of thing the answers are: "Countries emitting the most CO2", not "Biggest CO2 emitters". */
  title: string;
  /**
   * What the player names, plural, lower case except proper nouns: "countries", "NBA players", "YouTube channels".
   * The game says it wherever a guess could be the wrong kind of thing.
   */
  noun: string;
  /** "Name the 10 ...", naming the noun. */
  prompt: string;
  page: string;
  /** Which wikitable(s) on the page, by index. Rows are concatenated. */
  tables: number[];
  /**
   * Other pages whose tables continue the same ranking, with the same columns: UNESCO's states parties are split by
   * region, one page each. Their rows join the page's before ranking. The source link is `page`, which can be an
   * index of those pages with no table of its own (`tables: []`, and a `dataAsOf`).
   */
  pages?: { page: string; tables: number[] }[];
  /** Header text (case-insensitive substring) or column index for the answer name. */
  name: string | number;
  /** Header text or column index for the ranked value. */
  value: string | number;
  /**
   * Another column that breaks ties in `value` (higher first), for a source that gives a range: fiction authors rank
   * by their low sales estimate and the high one decides between equals. The shown value is the range
   * ("400–600 million"); `value` alone is what Blitz scores.
   */
  tiebreak?: string | number;
  metric: string;
  /** Appended to the displayed value, e.g. " km²". */
  unit?: string;
  /** The table writes figures with no thousands separator ("8849 m"): show them with one ("8,849 m"). */
  commas?: boolean;
  /**
   * Header text or column index saying which part of the named thing a row is ("Season 2"): the rows are parts,
   * named "Squid Game (Season 2)". The thing's own name and article go to its highest-ranked part only, so
   * "squid game" is the season that ranks highest; the others are typed with their number ("squid game 2"). A part
   * that isn't numbered ("Limited Series") is named like the thing. `rename` takes "Monster (Season 1)" too.
   */
  part?: string | number;
  /**
   * Header text or column index naming the country (or countries) each ranked row is in. It becomes the entry's
   * `country`, as the country lists name it ("Japan"; ["Brunei", "Indonesia", "Malaysia"] for Borneo), so a typed
   * country can offer its islands to choose from (owner, on islands: "typing japan should offer Honshu, Okinawa").
   */
  countryCol?: string | number;
  /**
   * The country rows are of, by hand, where the table names none: `{ China: ["Qing dynasty", ...] }` gives those
   * entries `country`, as `countryCol` does, so the country or its people ("chinese") offer them to choose from, the
   * most prominent few first (missed guesses, Nov 18: "chinese" on empires found nothing). Names must be entries.
   */
  countries?: Record<string, string[]>;
  /**
   * Countries in `countryCol` whose name means one of the list's free landmasses, not their islands: typing one offers
   * no choices. On populous-islands "australia" is mainland Australia, which the table leaves unranked, so it is free,
   * not Tasmania (#78) in the box to confirm (list judge, Nov 20). Their islands keep every other country they're in.
   */
  landmassCountries?: string[];
  /**
   * Rows that share a name with another row are told apart by their article title's part after a comma, as a
   * qualifier: "Kansas City, Missouri" and "Kansas City, Kansas" become "Kansas City (Missouri)" and "Kansas City
   * (Kansas)", each an answer, the plain name offering both. Without it the second is dropped as the same thing listed
   * twice (build.ts `distinctRows`).
   */
  commaTags?: boolean;
  /** Take names from cell text instead of the first link's text. */
  nameFromText?: boolean;
  /** Take names from the first link's article title ("Nokia 1100" for a cell showing "1100"). */
  nameFromLink?: boolean;
  /** Removed from names, e.g. the ", NY-NJ MSA" suffix of a metro area. */
  nameStrip?: RegExp;
  /** Prepended to the displayed value, e.g. "#". */
  prefix?: string;
  /**
   * Words to strip for an extra short-form alias, e.g. /\b(desert)\b/gi turns "Gobi Desert" into "Gobi". Several
   * patterns give one short form each ("M72 Tour" and "M72" from "M72 World Tour").
   */
  stripWords?: RegExp | RegExp[];
  /** Keep the table's order instead of sorting by value (descending). */
  keepOrder?: boolean;
  /**
   * Rank only this many rows; the rest keep their figure and show it with no rank. For a table whose rows past it may
   * be passed by an unranked answer's figure: switch-games ranks the rows with a September 2026 figure, and Super Mario
   * Bros. Wonder's 17.44 million in March 2026 beats every one past #10 (coordinator, Dec 14). validate.ts fails a rank
   * past 10 below an unranked figure (`rankedBelowUnranked`). A tie at the cut fails the build.
   */
  rankedTop?: number;
  /** Skip rows whose first column is not a number (unranked rows like "World"). */
  rankedOnly?: boolean;
  /**
   * Rows the ranking leaves out (no rank with `rankedOnly`, or no figure in the ranked column) are not answers, so
   * guessing one is free: Monaco has no IMF figure, Hong Kong no rank among Asian countries.
   */
  unrankedRowsFree?: boolean;
  /**
   * Not answers at all, so guessing one is free: table rows, rows of `also` tables and universe members with these
   * names ("World"; DC and the territories on the state lists).
   */
  skip?: string[];
  /** Extra alias sources: other columns whose text/link text also names the row. */
  aliasCols?: (string | number)[];
  /**
   * Every table row also answers to its name, and to its `aliases` that shorten it ("Home Alone 2"), with the year
   * from the table's year column after it: "Elf 2003", which "Elf (2003)" reads as (christmas-films, the week's audit,
   * Dec 11). A name that already has a year keeps it alone. validate.ts reads such an alias as curated, not as a
   * redirect that names an edition.
   */
  titleYears?: boolean;
  /**
   * Words typed for an answer that are a slip of one of its names, but an English word of their own, so no alias
   * ("lily" for Eli Lilly's "Lilly": an alias would turn the flower into the company on every reading). Keyed by the
   * name or alias they slip from; the lexicon stores each pair (`Lexicon.slips`), as it does a misspelling alias.
   */
  slips?: Record<string, string[]>;
  /** Add surnames as aliases (when unique within the list). */
  people?: boolean;
  /** Also accept every member of these sets as a real (life-costing) answer, even ones missing from the table. */
  universe?: Universe | Universe[];
  /**
   * The list covers one continent or country ("Europe", "China"), shown to the player by that name. Its universe and
   * its other pages' tables add answers from there; their places outside it are `elsewhere` entries: "japan" costs
   * a life on European countries and says "Japan isn't in Europe." (the owner: a guess from outside the region is on
   * the player). A transcontinental country follows the source page: in where its table lists it (Turkey on
   * Europe), else free, as are its cities (Egypt on Asia, Ankara on Europe): its region is debatable. So is a place
   * outside whose name Wikipedia also gives a place inside (Toledo, Ohio: Toledo, Spain; build.ts regionalNamesake).
   * Members of the region the table leaves out (Vatican City) stay answers. scripts/validate.ts checks all of this.
   */
  region?: Region;
  /**
   * The answers are places, so every top-10 fact says where the place is (owner, national parks: "could improve by
   * including what state each national park was in"). "world": its country (a US state or a continent will do; a
   * place on a border names both sides); a country's name: its state or province, as scripts/gazetteer.ts
   * DIVISIONS lists them; "planets": the planet a moon orbits. Take the location from the source table. scripts/
   * validate.ts warns on a fact that names none, and on a list of places (by its noun) without `placesIn`.
   */
  placesIn?: "world" | "planets" | DivisionCountry;
  /**
   * The universe only names the rows (country forms, demonyms, the country junk list): members the tables leave out
   * are free, not answers. A country McDonald's never opened in costs nothing.
   */
  universeNamesOnly?: boolean;
  /** Name rows after the universe member they match ("Boston / Milwaukee / Atlanta Braves" → "Atlanta Braves"). */
  canonical?: boolean;
  /** Only keep rows whose `col` cell matches. */
  where?: { col: string | number; match: RegExp };
  /** More accepted answers, unranked: names from other tables on this page or another page. */
  also?: Also[];
  /**
   * Wikipedia categories (without "Category:") whose article titles all become unranked accepted answers,
   * e.g. every YouTube channel with an article. Subcategories are followed `categoryDepth` levels (default 0: the category itself).
   */
  universeCategories?: string[];
  categoryDepth?: number;
  /**
   * Most titles taken from each of the topic's categories (default build.ts CATEGORY_CAP). A category reads in
   * alphabetical order, so a cap it reaches cuts the pool off at a letter ("Premier League players" stopped at "Mb":
   * no Rashford, Saka or Solskjaer); the build warns when one does.
   */
  categoryCap?: number;
  /** Display names for category members, by article title ("Dalmatian dog" is shown as "Dalmatian"); the title stays an alias. */
  categoryRename?: Record<string, string>;
  /** Extra aliases by entry name, for well-known short forms Wikipedia has no redirect for. */
  aliases?: Record<string, string[]>;
  /**
   * Give the likeliest unranked answers (scripts/likely.ts) a value read from their article's infobox, so a miss
   * can say "Matterhorn: 4,478 m". Only where the infobox number means the same as the list's metric.
   * `scale` turns the infobox number into the table's unit (1e6 for a table in millions). A value must be below
   * #10's (`below: "last"`: below the last ranked row's, for tables that rank everyone above a cutoff); one that
   * isn't measures something else and is dropped.
   */
  values?: { kind: ValueKind; scale?: number; below?: "tenth" | "last" };
  /**
   * Why a miss outside a short ranking (25 rows or fewer) shows no figure: no other table or infobox has one
   * ("every other country has none"). Without it, scripts/validate.ts fails such a list when none of its unranked
   * answers has a value (give them one with `also` and `dated`, or `values`).
   */
  noFigures?: string;
  /**
   * #1 has the smallest number (a rank such as Similarweb's, the smallest country's area): rows rank smallest first
   * (unless `keepOrder`). Such a list is never Blitz: a bigger n isn't better.
   */
  lowerIsBetter?: boolean;
  /**
   * The figures can be below zero (temperatures in °C): a minus sign right before a cell's number counts, so Canada's
   * "−4.03 °C" is −4.03, not 4.03. Elsewhere a dash there is no sign (scripts/build.ts `parseValue`).
   */
  signed?: boolean;
  /**
   * The figure is an age or a span written "78 years, 220 days": it ranks to the day and shows as written. Read as a
   * number it would be 78, and every president inaugurated at 61 would tie.
   */
  yearsDays?: boolean;
  /**
   * The figure is a date, "4 October 1957" or "October 4, 1957": it ranks to the day (the earliest first with
   * `lowerIsBetter`) and shows as written. Read as a number it would be the day of the month.
   */
  dates?: boolean;
  /**
   * Divides the table's figures into the unit the list shows (`unit`): 1000 shows a column in thousands of TEU,
   * "51,506", as "51.5" with `unit` " million TEU". Overrides are in the table's unit.
   */
  scale?: number;
  /**
   * Another column that says the same in another unit: a `value` cell that disagrees with it × `factor` by more
   * than 2% is replaced by the converted number (shown rounded). The US states' km² column has misread cells
   * ("382.936" for Nevada); their square miles × 2.589988 are right.
   */
  fallback?: { from: string | number; factor: number };
  /** Creative works (books, shows, films, albums, games): redirects sharing no word with the title are songs or characters. */
  works?: boolean;
  /**
   * Why a short list of people or works already has every one there is ("every Pixar feature film"): scripts/
   * validate.ts warns on such a list under 60 answers otherwise, since famous names left out read "isn't in this
   * ranking" (owner, Nov 18).
   */
  fullPool?: string;
  /** The table writes every word capitalized ("Shape Of You"): small words go lower case ("Shape of You"). */
  titleCase?: boolean;
  /** Web addresses are names here ("x.com", "Amazon.com"); elsewhere a redirect like "Dallascowboys.com" is dropped. */
  webNames?: boolean;
  /**
   * The name cell joins several things with dashes, and only the first is the answer: a river system
   * ("Saint Lawrence–Niagara–Detroit–...") is not also Detroit. No aliases from the other parts.
   */
  noParts?: boolean;
  /** Display names for rows, by the name the table gives ("Padma" is shown as "Ganges"). */
  rename?: Record<string, string>;
  /**
   * A row's figure when the table's is stale or unreadable, by the name the table gives, with where it comes from:
   * Dhaka's 2022 census where the table still has 2011's. `value` is read like a table cell ("10,278,882"); one
   * that is no figure ("–") leaves the row an answer without a rank (Malaysia's potatoes: FAO has none).
   */
  overrides?: Record<string, { value: string; source: string }>;
  /**
   * Entries (by name) that are no country though one of their names is a country's: they take none of that country's
   * other forms. "ROC" is the Russian Olympic Committee on the Winter medals, and also Taiwan, whose names it took.
   */
  notCountries?: string[];
  /**
   * Shared country forms (scripts/intent.ts COUNTRY_FORMS) that mean something else on this list: no country takes
   * them, from any source, so typing one is free. On languages-countries a language's name ("english", "russian") is
   * the language, not the United Kingdom or Russia, as "hindi" and "arabic" always were (list judge, Nov 20).
   */
  notCountryForms?: string[];
  /** Aliases to drop by exact text (after normalize): junk the rules in scripts/aliases.ts can't tell from a name. */
  junkAliases?: string[];
  /** The Wikipedia article for an entry, by name, when the table links the wrong one (or none). */
  articles?: Record<string, string>;
  /** Unranked accepted answers no source lists, with their aliases (a famous name that only misses the cut). */
  more?: Record<string, string[]>;
  /**
   * Unranked accepted answers whose figure only an article's text gives, with where it says so: Netflix's ranking
   * stops at 10, but Bridgerton's article gives Season 3's 106 million views. `value` is shown as written; `n` is the
   * same number in the ranked rows' unit, below #10's.
   */
  cited?: Record<string, { value: string; n: number; aliases: string[]; source: string }>;
  /**
   * Ranked rows the table leaves out whose figure the page's own text gives: the UN's life expectancy table drops
   * places under 50,000 people, and its note says "Monaco (LE 86.37 years". `says` is quoted from the page and gives
   * `value`; the build fails once the page no longer says it. The row ranks like a table row (build.ts `textRow`).
   */
  textRows?: TextRow[];
  /**
   * A word on an entry's figure, by name, where the source says it: added in brackets to a figure ("7,314 km
   * (without Greenland)": the CIA counts Denmark's coast apart from Greenland's), or, on an unranked answer no table
   * gives a figure, shown in its place ("not in any report": Monaco on the World Happiness Report). Never scored;
   * the build fails on a name that is no entry.
   */
  notes?: Record<string, string>;
  /**
   * Shown in place of a figure on every unranked answer that has none, where the table lists every one that has any:
   * "none" on nuclear-countries (no power reactor in use), so "North Korea" reads "power reactors in use: none" rather
   * than a bare "outside the top 28" that sounds like a near miss (list judge, Nov 20). `notes` say more where the page
   * does ("none since 1990"). Never scored.
   */
  unlistedValue?: string;
  /**
   * The value cell's other way of giving the figure, as a pattern whose first group is shown instead of the figure
   * and `unit`, on rows where the cell has it: elements-crust shows "46.1%" for "461,000 (46.1%)" (list judge: "46.1%"
   * reads at a glance, "461,000 ppm" doesn't), and "0.004 ppm" where the cell's percent lost its exponent. The figure
   * still ranks and scores in the table's own unit.
   */
  shownAs?: RegExp;
  /**
   * The column `shownAs` reads, when it isn't the value cell: the US states rank by their order of joining (the
   * table's "#" column) and show the date beside it ("December 7, 1787" for Delaware, not "#1").
   */
  shownCol?: string | number;
  /**
   * Names of the list's kind that are not answers, read like `also`: free to guess (no figure to learn from), but
   * still real names to the game. The build records them in scripts/known/<id>.json and the lexicon learns them, so
   * typed in full one is never junk nor corrected into an answer, and their words still count as plain words.
   */
  knownOnly?: Also[];
  /**
   * More known names no table lists, as `knownOnly` (free, real names): the usual spellings of crossbreeds the
   * crossbreed page leaves out ("Aussiedoodle", "Yorkipoo").
   */
  knownNames?: string[];
  /** Category members to leave out of the pool (titles that aren't the kind of thing the list is about). */
  categorySkip?: RegExp;
  /**
   * Keep only category members that look like names: no sentence-case concept titles ("Search engine bias") and
   * no plain dictionary words ("Display", "Universe").
   */
  categoryNames?: boolean;
  /**
   * No redirect aliases: the rows link name articles ("Smith (surname)", "Mary (name)"), whose redirects are other
   * names ("Smithson", "Blacksmith", "Mae"), not ways of typing this one.
   */
  noRedirects?: boolean;
  /** Names can be numbers ("123456" on passwords): no row is dropped for its digits. */
  numberNames?: boolean;
  /**
   * The names are keyboard mash on purpose (passwords: "qwerty", "1qaz2wsx"): they stay out of the lexicon, so such
   * input still reads as junk on every other list.
   */
  notWords?: boolean;
}

/** A source of unranked accepted answers: one name column of some tables on a page (default: the topic's). */
export interface Also {
  page?: string;
  tables: number[];
  name: string | number;
  nameFromText?: boolean;
  nameFromLink?: boolean;
  /** Removed from names, as on a topic: the S&P 500's ", Inc." */
  nameStrip?: RegExp;
  /** The name cell gives several names for one row ("Catalan, Valencian"): each part is an alias, not one glued string. */
  nameSplit?: RegExp;
  skip?: string[];
  /** Other columns that also name the row (the artist of a tour), as on a topic. */
  aliasCols?: (string | number)[];
  /** Only keep rows whose `col` cell matches, as on a topic. */
  where?: { col: string | number; match: RegExp };
  /**
   * Skip rows whose first column is not a rank, as on a topic: the animated franchises' table puts each franchise's
   * sub-series (" | Minions series") and its films under it, unranked or ranked within it ("1 | Minions (2015)").
   */
  rankedOnly?: boolean;
  /** Names for these tables' rows, by the name the table gives: "Mercedes" is the pool's "Mercedes-Benz". */
  rename?: Record<string, string>;
  /**
   * The country every row of these tables is in, for a regional topic (`region`): a table of another country's
   * cities adds only `elsewhere` entries there. Without it, another page's table needs a Country (or Member state)
   * column.
   */
  country?: string;
  /**
   * A column with the list's own stat, in the ranked rows' unit: each answer from these tables shows it and scores
   * it in Blitz, unranked. Titanic is in the inflation table's nominal column ($200 million) but not in the ranking,
   * which stops above $200 million. A number at or above the last ranked row's means something else and is dropped.
   */
  value?: string | number;
  /**
   * The `name` column lists several answers, each with its own figure in the list's unit: "New York City (324),
   * Jersey City (22), Fort Lee (2)" (a metro area's cities). Each one named there is an unranked answer showing its
   * figure (below the last ranked row's, as with `value`); the row itself adds nothing. List such a source before
   * the others, so its figures win over a namesake with none.
   */
  counts?: boolean;
  /**
   * These tables rank the same thing for another year or by another source (the 2024 top 10 on a 2025 list, a 2016
   * survey): an unranked answer shows its latest rank and figure from them, labelled so it can't pass for the
   * list's own: "#6 in 2024 (16.5 million)", a rank alone "#3 in 2019", a figure alone "2.98 million (2016)". It
   * stays unranked and never scores in Blitz (no `n`); the figure isn't capped at #10's, since another year's can
   * be higher. An answer with the list's own stat (a `value` source without `dated`) keeps that instead.
   */
  dated?: Dated;
}

export interface Dated {
  /** Column with the row's rank in that table. */
  rank?: string | number;
  /**
   * When the ranking is from. Default: the year in the value, rank or name column's header ("Arrivals 2024"), else
   * in the table's caption or heading ("1987–1989"). "{year}" in it stands for that year ("Q4 {year}").
   */
  label?: string;
  /** Who ranked it, when that isn't the list's own source: "#43 in 2016 (Mastercard, 2.98 million)". */
  source?: string;
  /** Divides the cell's number into the shown unit: 1e6 with `unit` " million" shows 16,500,000 as "16.5 million". */
  scale?: number;
  /** Shown before the figure ("$"); default: the cell's own currency sign. */
  prefix?: string;
  /** Shown after the figure (default: the topic's unit). */
  unit?: string;
  /**
   * The figure every row shows, for a table that only lists who passed a mark: "$100 million+" on the athletes who
   * earned that much in some year ("Joe Burrow: $100 million+ (2024)").
   */
  figure?: string;
  /** The name cell ends with the figure ("Tencent 688,000"): the number is the figure, the rest the name. */
  figureInName?: boolean;
  /**
   * Between this table's figure and one of the same year from another `largest` table, the bigger wins, not the
   * first listed: a game's own platform, not a re-release ("Super Mario Bros. 3": NES, not the Wii's 1.0 million).
   */
  largest?: boolean;
  /**
   * A table with one row per year (each year's top tour, the record as it grew): `col` holds the row's year (the
   * latest, if it lists several), which fills "{year}" in the label row by row, and `rank` is the rank every row
   * held that year: "#1 in 2025
   * ($407,600,113)" for the year's highest-grossing tour.
   */
  perYear?: {
    col: string | number;
    rank?: number;
    /** Label each row with the month and year its cell names ("March 2026"), not the year alone (build.ts `monthYear`). */
    month?: boolean;
  };
}

/** A ranked row from the page's text (`textRows`): its name, its figure as the page writes it, and the words saying so. */
export interface TextRow {
  name: string;
  value: string;
  says: string;
  /**
   * The article whose text says it, when that isn't the topic's page: a famous painter's record sale, which the
   * ranking's table leaves out (it starts at $85 million in today's money), told in the painting's own article.
   */
  page?: string;
  /** Divides the figure into the ranked rows' unit: 1e6 for a table in millions, so "$54.7 million" ranks as 54.7. */
  scale?: number;
  /**
   * The figure in the ranked rows' unit and currency, when the text gives it in another one: "£30.3m" (2014) ranks
   * as 49.9 (million US dollars, at that year's average rate) and is shown as the text writes it.
   */
  n?: number;
  /** When the figure is from, shown after it: "$54.7 million (2025)". */
  year?: string;
  /**
   * Words showing the figure is the most there is, not just a sale: "a record for the artist", or the record it beats
   * ("This surpassed the 2019 record for a Caillebotte work"). On a list ranked by a record (painters: their priciest
   * painting sold) every row needs one (scripts/aliases.test.ts). Checked like `says`, on `recordPage` (default: the
   * row's page): the build fails once the page no longer says it. A record Wikipedia names that we know was beaten
   * later counts as no record (Kandinsky's 2016 one, beaten in 2017 and 2023): the row goes, and the name is free.
   */
  record?: string;
  recordPage?: string;
  /**
   * Below a table that stops at its top N (the directors' top 50): an answer with the figure and no rank, since others
   * may come between ("Quentin Tarantino is #53" was made up). validate.ts warns on a ranked text row below the table.
   */
  unranked?: boolean;
}

/** Redirects to US states that are jokes, documents, agencies or teams, found by the list judges. */
const STATE_JUNK = [
  "America's Wang", "Florida map", "Myflorida.com", "Phoenix Scorpions", "Tucson Javelinas", "Arizona State Government",
  "Arizona State Board of Education", "Colorado military facilities", "Colorado protected areas", "Nevada Annulment",
  "Montana Folk Festival", "Wyoming State Constitution", "Alaska borough", "Idaho Constitution", "Idaho State Constitution",
  "Idaho State Tax Commission", "Idaho government", "Rockford Academy", "Illinois demographics",
  "Eastern vs Western North Carolina barbecue", "Michigan.org", "California–Guangdong relations", "Flowery Easter",
  "Texas-sized",
  // Laws, an agency, statistics, essays, a song, a website, a motto, a town, a region and a joke (builder, Dec 11).
  "Delaware alcohol law", "Delaware alcohol laws", "Delaware Division of Revenue", "Race and ethnicity and Delaware",
  "Delaware as a corporate haven", "Connecticut locations by per capita income", "Inland Connecticut",
  "Maryland gross state product", "Catholic immigration to Maryland", "Strong Deeds, Gentle Words", "Huntington, SC",
  "New Jersey State Song", "State.nj.us", "Southern New Hampshire", "Upside-down Vermont", "Pennsylvania, PA",
  // Postal codes that are everyday words, among the redirects ("oh" was Ohio).
  "IN", "OR", "ME", "HI", "OK", "OH",
  // The country, a police force, a people and its residents, a newcomer's nickname, an agency and places, found by the
  // us-coastline judge (Dec 11): "U.S." put Hawaii in the box (validate.ts `countryAliasOnState`).
  "U.S.", "Hawaii State Police", "Hawaiian Population", "Hawaii people", "Hawai'i Resident", "From Away",
  "Maine Forest Service", "Casco Terrace", "Maine Lake Country", "Maine lakes",
  // A law, a team and jokes among ranks 11+ once their redirects were cached (first-states, Dec 11).
  "Utah law", "Salt Lake Seagulls", "Taxifornia", "Haweewee", "Montucky",
];

/**
 * Redirects to capitals that are the category and a country: "capital of russia" scored Moscow (#3) and "capital of
 * ecuador" Quito (#2 on high-capitals) without knowing them (validate.ts `nounPlaceAliases`, after the state-capitals
 * judge, Dec 14). Dropped from capitals and high-capitals.
 */
const CAPITAL_OF = [
  "Canada capital city", "Capital city of England", "Capital city of Ethiopia", "Capital city of Ukraine",
  "Capital city of azerbaijan", "Capital city of bangladesh", "Capital city of canada", "Capital city of italy",
  "Capital city of peru", "Capital city of philippines", "Capital city of the UK",
  "Capital city of the United Kingdom", "Capital of Angola", "Capital of Australia", "Capital of Azerbaijan",
  "Capital of Bangladesh", "Capital of Bhutan", "Capital of Canada", "Capital of Colombia", "Capital of Ecuador",
  "Capital of England", "Capital of Eritrea", "Capital of Ethiopia", "Capital of Ghana", "Capital of Italy",
  "Capital of Kenya", "Capital of Lazio", "Capital of Malaysia", "Capital of Peru", "Capital of Russia",
  "Capital of South Korea", "Capital of Spain", "Capital of Sudan", "Capital of Thailand", "Capital of Ukraine",
  "Capital of brazil", "Capital of philippines", "Capital of the UK", "Capital of the United Kingdom",
  "Capitals of South Korea", "England capital", "England capital city", "England's capital", "England's capital city",
  "Italian capital", "Philippine capital", "UK capital", "UK capital city", "United Kingdom capital",
  "United Kingdom capital city", "United Kingdom's capital", "United Kingdom's capital city",
  // The same, for places the gazetteer doesn't name (a former state) or with a word before the noun.
  "Capital of the Soviet Union", "Capital of Soviet Union", "Capital of East Germany", "Administrative capital of Bolivia",
  "Constitutional capital of Bolivia", "Provincial capital of East Bengal",
];

/** People among the earlier years' richest who have died: naming one is free. */
const DECEASED_BILLIONAIRES = [
  "Taikichiro Mori", "Sam Walton", "Salim Ahmed Bin Mahfouz", "Hans Rausing", "Paul Reichmann", "Shin Kyuk-ho",
  "Kenneth Thomson", "Erivan Haub", "Minoru Mori", "Samuel Newhouse", "Paul Sacher", "Tsai Wan-lin", "Karl Albrecht",
  "Chung Ju-yung", "Paul Allen", "Forrest Mars Sr.", "Jay Pritzker", "John Walton", "Helen Walton", "Ingvar Kamprad",
  "Sheldon Adelson", "Theo Albrecht", "David Koch", "Liliane Bettencourt",
];

/** Families among the earlier years' top 10s: the list ranks people, so naming a family is free. */
const BILLIONAIRE_FAMILIES = [
  "Walton family", "Mars family", "Du Pont family", "Haas family", "Kwok brothers", "Oeri, Hoffman & Sacher families",
  "Haniel family",
];

/** DC and the territories: not states, so naming one on a state list is free (and they take no rank). */
const NOT_STATES = ["District of Columbia", "Puerto Rico", "Guam", "U.S. Virgin Islands", "American Samoa", "Northern Mariana Islands"];

/**
 * Rows of the market cap tables that are no company of their own: the country column, and other names of ranked
 * companies ("Petro China" is PetroChina, "Royal Dutch Shell" is Shell).
 */
const MARKET_CAP_SKIP = [
  ...UNIVERSES.countries().map((c) => c.name),
  "United States", "United Kingdom", "South Korea", "Netherlands United Kingdom", "Petro China", "Royal Dutch Shell",
  "Samsung",
];

/**
 * Big city tables, so any sincere city guess on a city list is an accepted answer. A regional list takes its
 * region's rows as answers and the rest as `elsewhere` entries: by `country`, or by the table's Country column.
 */
const CITIES: Also[] = [
  { page: "List of largest cities", tables: [0], name: "City" },
  { page: "List of United States cities by population", tables: [1], name: "Municipality", country: "United States" },
  { page: "List of national capitals by population", tables: [0], name: "Capital" },
  { page: "List of European cities by population within city limits", tables: [0], name: "City" },
  { page: "List of cities in India by population", tables: [0], name: "Name", skip: ["India"], country: "India" },
  { page: "List of cities in China by population", tables: [2, 3], name: "City", country: "China" },
  { page: "List of cities in Brazil by population", tables: [1], name: "Municipality", country: "Brazil" },
  { page: "List of the 100 largest municipalities in Canada by population", tables: [0], name: "Municipality", country: "Canada" },
  { page: "List of cities by international visitors", tables: [0, 1, 2, 3], name: "City" },
];

/** The coastline table's names written the CIA's way, by the names the countries universe uses. */
const COASTLINE_NAMES: Record<string, string> = {
  "Congo, Democratic Republic of the": "Democratic Republic of the Congo",
  "Congo, Republic of the": "Republic of the Congo",
  Swaziland: "Eswatini",
};

/**
 * The countries universe's dependencies and other places that are no sovereign state (those the area page gives no
 * rank), by the universe's names. On a list of sovereign states only, naming one is free. Taiwan and Kosovo are left
 * in: most lists rank them as countries.
 */
const DEPENDENCIES = [
  "Ascension Island", "Anguilla", "Antarctica", "American Samoa", "Aruba", "Aland", "Saint Barthelemy", "Bermuda",
  "Bonaire", "Bouvet Island", "Cocos (Keeling) Islands", "Cook Islands", "Curacao", "Christmas Island", "Western Sahara",
  "Falkland Islands", "Faroe Islands", "French Guiana", "Guernsey", "Gibraltar", "Greenland", "Guadeloupe",
  "South Georgia and the South Sandwich Islands", "Guam", "Hong Kong", "Heard Island and McDonald Islands",
  "Isle of Man", "British Indian Ocean Territory", "Jersey", "Cayman Islands", "Saint Martin", "Macao",
  "Northern Mariana Islands", "Martinique", "Montserrat", "New Caledonia", "Norfolk Island", "Niue",
  "French Polynesia", "Saint Pierre and Miquelon", "Pitcairn Islands", "Puerto Rico", "Reunion", "Saint Helena",
  "Svalbard and Jan Mayen", "Sint Maarten", "Tristan da Cunha", "Turks and Caicos Islands",
  "French Southern Territories", "Tokelau", "U.S. Minor Outlying Islands", "British Virgin Islands",
  "U.S. Virgin Islands", "Wallis and Futuna", "Mayotte",
  // The tables' own spellings of three of them.
  "Macau", "Réunion", "Curaçao",
];

/**
 * The women's champions-by-year cells write a champion by her full married name: the all-time table's name, so the
 * cell is the ranked answer, not a second one.
 */
const SLAM_NAMES: Record<string, string> = {
  "Margaret Smith Court": "Margaret Court",
  "Billie Jean Moffitt King": "Billie Jean King",
};

/**
 * Elements in the crust only in traces, by the abundance table: xenon and the radioactive ones, whose figures the table
 * writes as powers of ten (3×10⁻⁵ ppm and less), and plutonium and neptunium, with none.
 */
const CRUST_TRACES = [
  "Xenon", "Protactinium", "Radium", "Actinium", "Polonium", "Radon", "Technetium", "Promethium", "Francium", "Astatine",
  "Plutonium", "Neptunium",
];

/**
 * Elements of the human body whose mass the composition table writes as a power of ten (8×10⁻⁷ kg and less), which its
 * text loses: each a trace, under a milligram in a 70 kg person. Germanium has no mass at all and shows just "a trace".
 */
const BODY_TRACES = [
  "Lanthanum", "Tellurium", "Yttrium", "Bismuth", "Thallium", "Indium", "Gold", "Scandium", "Tantalum", "Thorium",
  "Uranium", "Samarium", "Tungsten", "Beryllium", "Radium", "Helium", "Neon", "Argon", "Krypton",
];

/**
 * The chemical symbol of every element on body-elements, whose table has no symbol column (elements-crust reads its
 * own: `aliasCols`). Players type them ("fe", "mg"): a symbol of two letters is an alias, unless it is a word
 * (`WORD_SYMBOLS`); one letter is too short for one (the week's audit, Dec 11: "mg" cost a life where "si" was free).
 */
export const ELEMENT_SYMBOLS: Record<string, string> = {
  Oxygen: "O", Carbon: "C", Hydrogen: "H", Nitrogen: "N", Calcium: "Ca", Phosphorus: "P", Potassium: "K", Sulfur: "S",
  Sodium: "Na", Chlorine: "Cl", Magnesium: "Mg", Iron: "Fe", Fluorine: "F", Zinc: "Zn", Silicon: "Si", Gallium: "Ga",
  Rubidium: "Rb", Strontium: "Sr", Bromine: "Br", Lead: "Pb", Copper: "Cu", Aluminium: "Al", Cadmium: "Cd",
  Cerium: "Ce", Barium: "Ba", Tin: "Sn", Iodine: "I", Titanium: "Ti", Vanadium: "V", Boron: "B", Selenium: "Se",
  Nickel: "Ni", Chromium: "Cr", Manganese: "Mn", Arsenic: "As", Lithium: "Li", Ruthenium: "Ru", Mercury: "Hg",
  Caesium: "Cs", Molybdenum: "Mo", Cobalt: "Co", Antimony: "Sb", Silver: "Ag", Niobium: "Nb", Zirconium: "Zr",
  Lanthanum: "La", Tellurium: "Te", Yttrium: "Y", Bismuth: "Bi", Thallium: "Tl", Indium: "In", Gold: "Au",
  Scandium: "Sc", Tantalum: "Ta", Thorium: "Th", Uranium: "U", Samarium: "Sm", Tungsten: "W", Beryllium: "Be",
  Radium: "Ra", Helium: "He", Neon: "Ne", Argon: "Ar", Krypton: "Kr", Germanium: "Ge",
};

/**
 * Symbols that are English words a player types for other reasons ("in", "as", "be", "he", "no", "am"), or name
 * something else first ("co", "la"): no alias on either list of elements.
 */
export const WORD_SYMBOLS = ["In", "As", "At", "Be", "He", "Ho", "Re", "Pa", "Bi", "La", "Co", "No", "Am"];

/** A list's own aliases, with each element's symbol of two letters first, unless it is a word (`WORD_SYMBOLS`). */
function withSymbols(aliases: Record<string, string[]>): Record<string, string[]> {
  const out = { ...aliases };
  for (const [name, symbol] of Object.entries(ELEMENT_SYMBOLS)) {
    if (symbol.length === 2 && !WORD_SYMBOLS.includes(symbol)) out[name] = [symbol, ...(out[name] ?? [])];
  }
  return out;
}

/**
 * container-ports' 51 ranked ports, by their names there. Each also goes by "Port of <name>" (list judge, Dec 11:
 * "port of rotterdam" found nothing), except the two whose name already says port.
 */
const RANKED_PORTS = [
  "Shanghai", "Singapore", "Ningbo-Zhoushan", "Shenzhen", "Qingdao", "Guangzhou", "Busan", "Tianjin", "Jebel Ali",
  "Port Klang", "Rotterdam", "Hong Kong", "Antwerp", "Xiamen", "Tanjung Pelepas", "Los Angeles", "Tanger-Med", "Taicang",
  "Long Beach", "Laem Chabang", "Kaohsiung", "Ho Chi Minh City", "Beibu Gulf", "New York and New Jersey", "Mundra",
  "Tanjung Priok", "Hamburg", "Colombo", "Haiphong", "Cai Mep", "Jawaharlal Nehru Port", "Rizhao", "Lianyungang",
  "Yingkou", "Savannah", "Manila", "Santos", "Valencia", "Abu Dhabi", "Dalian", "Colón", "Yantai", "Piraeus",
  "Algeciras", "Tokyo", "Bremen", "Tanjung Perak", "Houston", "Dongguan", "Balboa", "Gioia Tauro",
];

/** `aliases` with "Port of <name>" added for every ranked port. */
function withPortOf(aliases: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = { ...aliases };
  for (const name of RANKED_PORTS) if (!/\bPort\b/.test(name)) out[name] = [...(out[name] ?? []), `Port of ${name}`];
  return out;
}

/**
 * The 84 men's teams that have played at a World Cup through 2026 (the records table's rows), by their names on
 * world-cup-wins. Every other country shows that it never played there, instead of no figure.
 */
const WORLD_CUP_TEAMS = [
  "Brazil", "Germany", "Argentina", "Italy", "France", "England", "Spain", "Netherlands", "Uruguay", "Belgium", "Mexico",
  "Sweden", "Russia", "Portugal", "Serbia", "Switzerland", "Poland", "Croatia", "Hungary", "Austria", "United States",
  "Slovakia", "Czech Republic", "Colombia", "Chile", "Denmark", "Paraguay", "South Korea", "Morocco", "Japan", "Romania",
  "Costa Rica", "Ghana", "Norway", "Senegal", "Ecuador", "Nigeria", "Turkey", "Cameroon", "Scotland", "Australia", "Peru",
  "Ivory Coast", "Algeria", "Saudi Arabia", "Bulgaria", "Iran", "South Africa", "Northern Ireland", "Tunisia",
  "Republic of Ireland", "East Germany", "Greece", "Ukraine", "Bosnia and Herzegovina", "Canada", "Egypt", "Wales",
  "Slovenia", "Cuba", "DR Congo", "North Korea", "Jamaica", "United Arab Emirates", "Angola", "Bolivia", "China",
  "Cabo Verde", "Curacao", "Honduras", "Haiti", "Indonesia", "Israel", "Iraq", "Iceland", "Jordan", "Kuwait",
  "New Zealand", "Panama", "Qatar", "El Salvador", "Togo", "Trinidad and Tobago", "Uzbekistan",
];

/** Famous accounts on the big social platforms, shared by the follower-count lists. */
const CELEBRITIES: Also[] = [
  { page: "List of most-followed X accounts", tables: [0, 1], name: "Owner" },
  { page: "List of most-followed TikTok accounts", tables: [0, 1], name: "Owner" },
  { page: "List of most-followed Instagram accounts", tables: [1], name: "Owner" },
  { page: "List of most-followed Facebook pages", tables: [0], name: "Page name" },
  { page: "List of most-subscribed YouTube channels", tables: [0], name: "Name" },
];

/**
 * The test set: 10 lists that between them exercise every feature, for fast iteration
 * (`npm run build:puzzles -- --test`). Run a full build before launch.
 */
export const TEST_SET = [
  "countries-population", // every-country pool, country aliases
  "islands", // UK -> Great Britain, New Zealand group, Faroe Islands
  "mountains", // Matterhorn, article values
  "nba-points", // first names
  "video-games", // numbers in titles, big category pool
  "youtube-channels", // Smosh, category pool
  "films-gross", // titles
  "airports", // codes and cities
  "us-states-population", // every-state pool
  "spotify-artists", // long metric label, data date
];

/** The AKC tables' links and cells, by the breed's article name ("French Bulldogs" is the French Bulldog). */
const DOG_NAMES: Record<string, string> = {
  "French Bulldogs": "French Bulldog",
  Poodles: "Poodle",
  Bulldogs: "Bulldog",
  "English Bulldog": "Bulldog",
  Beagles: "Beagle",
  Rottweilers: "Rottweiler",
  "Laborador Retriever": "Labrador Retriever",
};

/**
 * The notable hedge fund firms "List of hedge funds" lists in bullets (Americas, Asia-Pacific, EMEA), with the short
 * forms people say, less the 17 its ranked table already has. Unranked accepted answers on hedge-funds (the build
 * reads tables only). Names are the article titles without ", LLC". A one-word short form that is a plain word
 * ("Sculptor", "Fortress", "Greenlight") is listed too: the matcher never reads a plain word as a word of an
 * unranked name with no figure (coverage audit). So is the founder people name the firm by ("Michael Burry").
 */
const HEDGE_FUND_FIRMS: Record<string, string[]> = {
  // Americas
  "Acadian Asset Management": [], "Adage Capital Management": ["Adage Capital"], "Alphadyne Asset Management": [],
  "AlphaSimplex Group": ["AlphaSimplex"], "Altimeter Capital": [], "Angelo Gordon": ["Angelo, Gordon & Co."],
  "Appaloosa Management": ["Appaloosa", "David Tepper"], "Archegos Capital Management": ["Archegos", "Archegos Capital"],
  "Assured Investment Management": [], "Atlantic Investment Management": [], "Aurelius Capital Management": [],
  "Avenue Capital Group": ["Avenue Capital"], "Baker Brothers Advisors": [], "Balyasny Asset Management": ["Balyasny"],
  "Beach Point Capital Management": [], "Bracebridge Capital": [], "Canyon Capital Advisors": [],
  "Capstone Investment Advisors": [], "Coatue Management": ["Coatue"], "Deerfield Management": [],
  "Discovery Capital Management": [], "Dragoneer Investment Group": ["Dragoneer"], "Ellington Management Group": [],
  "Engineers Gate": [], "ESL Investments": [], "ExodusPoint Capital Management": ["ExodusPoint"],
  "Farallon Capital": ["Farallon", "Farallon Capital Management"], "Fortress Investment Group": ["Fortress"],
  "Garda Capital Partners": [], "GCM Grosvenor": [], "Glenview Capital Management": ["Glenview Capital"],
  "Graham Capital Management": ["Graham Capital"], "Gramercy Funds Management": [], "Greenlight Capital": ["Greenlight", "David Einhorn"],
  "Harbinger Capital": [], "HBK Investments": ["HBK"], "Highbridge Capital Management": ["Highbridge Capital", "Highbridge"],
  "Highfields Capital Management": [], "Himalaya Capital": [], "Hudson Bay Capital Management": ["Hudson Bay Capital"],
  "Jain Global": [], "JANA Partners": ["JANA Partners LLC"], "K2 Advisors": [],
  "King Street Capital Management": ["King Street Capital"], "Lighthouse Investment Partners": [], "Lone Pine Capital": ["Lone Pine"],
  "Magnetar Capital": [], "Marathon Asset Management": [], "Maverick Capital": ["Maverick"], "Moore Capital Management": ["Moore Capital"],
  OrbiMed: [], "Ospraie Management": ["Ospraie Management, LLC"], "PanAgora Asset Management": [], "Pantera Capital": [],
  "Paulson & Co.": ["Paulson & Company"], "PDT Partners": [], "Perceptive Advisors": [],
  "Pershing Square Capital Management": ["Pershing Square", "Bill Ackman"],
  "Quantum Fund": ["Quantum Group of Funds", "Soros Fund Management", "Soros", "Soros Fund", "George Soros"], "RA Capital Management": [],
  "Revere Capital Advisors": [], "Saba Capital Management": ["Saba Capital"], "Schonfeld Strategic Advisors": ["Schonfeld"],
  "Scion Asset Management": ["Scion Capital", "Scion", "Michael Burry"], "Sculptor Capital Management": ["Sculptor Capital", "Och-Ziff", "Och-Ziff Capital Management", "Sculptor"],
  "Silver Point Capital": [], "SkyBridge Capital": ["SkyBridge"], "SPX Capital": [], "Squarepoint Capital": ["Squarepoint"],
  "Statar Capital": [], "Sylebra Capital": [], "TGS Management": [], "Third Point Management": ["Third Point"],
  "Tiger Global Management": ["Tiger Global"], "Touradji Capital Management": [], "Trian Partners": [],
  "Tudor Investment Corporation": ["Tudor Investment"], "Tsai Capital": [], "Universa Investments": ["Universa"],
  "ValueAct Capital": ["ValueAct"], "Verition Fund Management": ["Verition"], "Viking Global Investors": ["Viking Global"],
  "Voloridge Investment Management": ["Voloridge"], "Walleye Capital": [], "Waterfall Asset Management": [],
  WorldQuant: [], "Wynnefield Capital": [], "Voleon Group": ["Voleon"], "York Capital Management": ["York Capital"],
  // Famous hedge funds the page leaves out (player notes on Point72; coverage audit): answers, unranked. SAC Capital
  // became Point72 in 2014.
  "Point72 Asset Management": ["Point72", "Point 72", "S.A.C. Capital Advisors", "SAC Capital", "SAC Capital Advisors", "Steve Cohen"],
  "Baupost Group": ["Baupost", "Seth Klarman"], "Tiger Management": ["Tiger Management Corp", "Julian Robertson"],
  "Long-Term Capital Management": ["LTCM", "Long Term Capital Management"], "Melvin Capital": ["Melvin Capital Management", "Melvin"],
  "Starboard Value": ["Starboard"],
  // Asia-Pacific
  "BFAM Partners": [], "Dymon Asia": [], "Greenwoods Asset Management": [], "High-Flyer": [],
  "Hillhouse Capital Group": ["Hillhouse Capital", "Hillhouse"], "Lingjun Investment": [], "Maso Capital": [],
  "Minghong Investment": [], "Navigator Global Investments": [], "Oasis Management": [], "Perseverance Asset Management": [],
  "Pinpoint Asset Management": [], "Platinum Asset Management": [], Quantedge: [], "Segantii Capital Management": ["Segantii"],
  "SPARX Group": ["SPARX"], "Tybourne Capital Management": [], Ubiquant: [], "Value Partners": [], "Yanfu Investments": [],
  // EMEA
  "AKO Capital": [], "Aspect Capital": [], "BlueCrest Capital Management": ["BlueCrest"], "Capital Fund Management": ["CFM"],
  "Caxton Associates": ["Caxton"], "Cheyne Capital": [], CQS: ["CQS (Asset Manager)"], "Egerton Capital": [],
  "Eisler Capital": [], "G-Research": [], "GSA Capital": [], "Lansdowne Partners": [],
  "LMR Partners": [], "Pharo Management": [], "Qube Research & Technologies": ["QRT", "Qube"],
  "Rokos Capital Management": ["Rokos"], "Scipion Capital": [], "Systematica Investments": ["Systematica"],
  "The Children's Investment Fund Management": ["The Children's Investment Fund", "TCI Fund Management", "TCI"],
  "Toscafund Asset Management": ["Toscafund"], "Winton Group": ["Winton Capital", "Winton"],
};

/**
 * Finance firms a player may name on hedge-funds that aren't hedge funds there: free, and real names, so none is ever
 * read as one ("citadel securities" is not Citadel, "two sigma securities" not Two Sigma). The proprietary trading
 * firms and market makers first (what finance people type), then holding companies, the big asset managers and
 * banks. Real hedge funds the page doesn't list (Point72, Baupost, Tiger Management) are answers: HEDGE_FUND_FIRMS.
 */
const NOT_HEDGE_FUNDS = [
  "Two Sigma Ventures", "Jane Street", "Jane Street Capital", "Citadel Securities", "Citadel Securities LLC", "Jump Trading", "Hudson River Trading", "HRT", "Optiver",
  "Susquehanna International Group", "SIG", "Virtu Financial", "Virtu", "IMC Trading", "IMC", "DRW", "DRW Trading",
  "Tower Research Capital", "Tower Research", "XTX Markets", "XTX", "Flow Traders", "Akuna Capital", "Five Rings",
  "Wolverine Trading", "Old Mission Capital", "Peak6", "Two Sigma Securities", "Jump Crypto",
  "Icahn Enterprises", "Berkshire Hathaway",
  "Blackstone", "KKR", "Apollo Global Management", "Carlyle Group", "Bain Capital", "Brookfield Asset Management",
  "Vanguard", "Fidelity Investments", "State Street", "JPMorgan Chase", "Morgan Stanley",
];

/**
 * Big on Spotify (the lead artists of the most-streamed songs, among others), and on no table of the Spotify page.
 * Its song tables' artist cells glue several names together ("Mark Ronson and Bruno Mars"), so they are listed by
 * hand: spotify-artists, and music-artists' chart artists (coverage audit, Nov 8).
 */
const SPOTIFY_MORE: Record<string, string[]> = {
  "Twenty One Pilots": ["21 Pilots"], "The Neighbourhood": [], "Lewis Capaldi": [], "Vance Joy": [], "Glass Animals": [],
  "Tom Odell": [], "James Arthur": [], "The Killers": [], "Tones and I": [], "John Legend": [], Toto: [], "A-ha": [],
  Passenger: [], "Kate Bush": [], Joji: [], "Lil Nas X": [], Måneskin: ["Maneskin"], "DJ Snake": [], "Major Lazer": [],
  Khalid: [], "Daft Punk": [], "Lord Huron": [], "Goo Goo Dolls": [], "Luis Fonsi": [], "Mark Ronson": [],
  "Morgan Wallen": ["Wallen"], Future: [], "Chappell Roan": [], "Benson Boone": [], "Peso Pluma": [],
  "Metro Boomin": [], "21 Savage": [], "J. Cole": ["J Cole"], "Tyler, the Creator": ["Tyler the Creator"],
  "Frank Ocean": [], "Playboi Carti": ["Carti"], "Rosé": ["Rose"], Radiohead: [], "Marshmello": [], Kygo: [],
  "Cardi B": [], "Charlie Puth": [], "Camila Cabello": [], Hozier: [], OneRepublic: [],
  "Tate McRae": [], "Teddy Swims": [], "Sabrina Carpenter": [], "Avicii": [], "The Chainsmokers": ["Chainsmokers"],
  // Famous names that read "not one of the artists here" or "isn't in this ranking" (owner, Nov 18: famous names count).
  "Rosalía": ["Rosalia"], "Dolly Parton": [], Lorde: [], "Zach Bryan": [], "Snoop Dogg": ["Snoop"], "50 Cent": ["Fifty Cent"],
};

/**
 * military-personnel's rows the ranking leaves out: the 47 forces whose figure the page takes from the IISS's 2024
 * edition (every other row cites 2025's), which show it dated, and the countries with no army or no figure.
 */
const MILITARY_ASIDE = [
  "Albania", "Algeria", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Bangladesh",
  "Belarus", "Brunei", "Burkina Faso", "Cambodia", "Cameroon", "Central African Republic", "Chad", "Cuba", "Cyprus",
  "Djibouti", "Iraq", "Israel", "Jordan", "Laos", "Lebanon", "Libya", "Malaysia", "Maldives", "Mali", "Mauritius",
  "Mongolia", "Montenegro", "Morocco", "Mozambique", "Nigeria", "Oman", "Palestine", "Paraguay", "Peru", "Portugal",
  "Senegal", "Singapore", "Somalia", "South Sudan", "Switzerland", "Tunisia", "Venezuela", "Yemen",
  // IISS 2025 rows with no active force (Costa Rica, Iceland, Panama) or no figure (Syria).
  "Costa Rica", "Iceland", "Panama", "Syria",
];

/** The 50 state capitals, as state-capitals names them, and their states. */
const STATE_CAPITALS: Record<string, string> = {
  Phoenix: "Arizona", Austin: "Texas", Columbus: "Ohio", Indianapolis: "Indiana", Denver: "Colorado",
  Nashville: "Tennessee", "Oklahoma City": "Oklahoma", Boston: "Massachusetts", Sacramento: "California",
  Atlanta: "Georgia", Raleigh: "North Carolina", Honolulu: "Hawaii", "Saint Paul": "Minnesota", Lincoln: "Nebraska",
  Madison: "Wisconsin", Boise: "Idaho", "Baton Rouge": "Louisiana", Richmond: "Virginia", "Des Moines": "Iowa",
  "Little Rock": "Arkansas", Montgomery: "Alabama", "Salt Lake City": "Utah", Tallahassee: "Florida",
  Providence: "Rhode Island", Salem: "Oregon", Jackson: "Mississippi", Columbia: "South Carolina", Topeka: "Kansas",
  Hartford: "Connecticut", Springfield: "Illinois", Lansing: "Michigan", Albany: "New York", Trenton: "New Jersey",
  "Santa Fe": "New Mexico", Bismarck: "North Dakota", Cheyenne: "Wyoming", "Carson City": "Nevada",
  Olympia: "Washington", Harrisburg: "Pennsylvania", Charleston: "West Virginia", Concord: "New Hampshire",
  "Jefferson City": "Missouri", Annapolis: "Maryland", Dover: "Delaware", Juneau: "Alaska", Helena: "Montana",
  Frankfort: "Kentucky", Augusta: "Maine", Pierre: "South Dakota", Montpelier: "Vermont",
};

/**
 * A capital with its state, as addresses write it: "Honolulu, Hawaii", "Honolulu, HI" ("honolulu hi" too: the comma is
 * no letter). The top 10 have these among their redirects; ranks 11+ get none (coverage audit, Dec 14: "raleigh, nc"
 * and "honolulu, hawaii" were only offered). `short` adds a capital's other names: "ATX", "St. Paul".
 */
function capitalAliases(short: Record<string, string[]>): Record<string, string[]> {
  const code = new Map(US_STATE_CODES);
  return Object.fromEntries(
    Object.entries(STATE_CAPITALS).map(([city, state]) => {
      const names = [city, ...(city === "Saint Paul" ? ["St. Paul"] : [])];
      return [city, [...(short[city] ?? []), ...names.flatMap((n) => [`${n}, ${state}`, `${n}, ${code.get(state)}`])]];
    }),
  );
}

export const TOPICS: Topic[] = [
  // Geography
  {
    id: "countries-population",
    category: "Geography",
    title: "Most populous countries",
    noun: "countries",
    prompt: "Name the 10 most populous countries in the world",
    page: "List of countries and dependencies by population",
    tables: [0],
    name: "Location",
    value: "Population",
    metric: "Population",
    skip: ["World"],
    universe: "countries",
  },
  {
    id: "countries-area",
    category: "Geography",
    title: "Largest countries by area",
    noun: "countries",
    prompt: "Name the 10 largest countries by total area",
    page: "List of countries and dependencies by area",
    tables: [0],
    name: "Country",
    value: "Total",
    metric: "Total area",
    unit: " km²",
    rankedOnly: true,
    universe: "countries",
  },
  {
    id: "countries-gdp",
    category: "Geography",
    title: "Countries with the largest economies",
    noun: "countries",
    prompt: "Name the 10 countries with the largest GDP (nominal, IMF)",
    page: "List of countries by GDP (nominal)",
    tables: [0],
    name: "Country",
    value: "IMF",
    metric: "GDP (US$ millions)",
    skip: ["World"],
    universe: "countries",
  },
  {
    id: "africa-population",
    category: "Geography",
    title: "Most populous African countries",
    noun: "countries",
    prompt: "Name the 10 most populous countries in Africa",
    page: "List of African countries by population",
    tables: [0],
    name: "Country",
    value: "Population",
    metric: "Population",
    rankedOnly: true,
    universe: "countries",
    region: "Africa",
    // "Congo" is the Republic of the Congo here; the bare name offers both Congos (build.ts). "DR Congo" goes by its
    // full name, as on the other country lists: the matcher reads "congo" as the one whose name it is once
    // qualifiers are dropped, and "dr" is none (coverage audit, Nov 8: "congo" cost a life as the Republic).
    rename: { Congo: "Republic of the Congo", "DR Congo": "Democratic Republic of the Congo" },
  },
  {
    id: "asia-population",
    category: "Geography",
    title: "Most populous Asian countries",
    noun: "countries",
    prompt: "Name the 10 most populous countries in Asia",
    page: "List of Asian countries by population",
    tables: [0],
    name: "Country",
    value: "Totalpopulation",
    metric: "Population",
    rankedOnly: true,
    universe: "countries",
    region: "Asia",
    // UN 2023 estimates; Hong Kong and Macau have no rank in the table, so naming them is free.
    dataAsOf: "2023",
    unrankedRowsFree: true,
  },
  {
    id: "europe-population",
    category: "Geography",
    title: "Most populous European countries",
    noun: "countries",
    prompt: "Name the 10 most populous countries in Europe (transcontinental countries included)",
    page: "List of European countries by population",
    tables: [0],
    name: "Location",
    value: "UN estimate",
    metric: "Population (UN 2025)",
    skip: ["Europe"],
    universe: "countries",
    region: "Europe",
  },
  {
    id: "us-states-population",
    category: "Geography",
    title: "Most populous US states",
    noun: "US states",
    prompt: "Name the 10 most populous US states",
    page: "List of U.S. states and territories by population",
    tables: [0],
    name: "State",
    value: "2025",
    metric: "Population (2025 est.)",
    rankedOnly: true,
    skip: NOT_STATES,
    universe: "us-states",
    junkAliases: STATE_JUNK,
  },
  {
    id: "us-states-area",
    category: "Geography",
    title: "Largest US states",
    noun: "US states",
    prompt: "Name the 10 largest US states by total area",
    page: "List of U.S. states and territories by area",
    tables: [0],
    name: "State",
    value: "Total area / km",
    // The km² column has misread cells (Nevada "382.936", Idaho 275,213 for 216,443): square miles are clean.
    fallback: { from: "Total area / mi", factor: 2.589988 },
    metric: "Total area",
    unit: " km²",
    skip: ["United States", "50 States and DC", "50 States", "Contiguous US", "Minor Outlying Islands", ...NOT_STATES],
    universe: "us-states",
    junkAliases: STATE_JUNK,
  },
  {
    id: "us-cities",
    category: "Geography",
    title: "Most populous US cities",
    noun: "cities",
    placesIn: "United States",
    prompt: "Name the 10 most populous cities in the United States (city proper)",
    page: "List of United States cities by population",
    tables: [1],
    name: "Municipality",
    value: "2025",
    metric: "Population (2025 est.)",
    junkAliases: [
      "Monroe May Elementary", "Monroe may", "San diego beaches", "Fort Worth United Soccer Club", "Sister Cities Chicago",
      "Land of smelly onions", "Houstonians", "New York Shitty",
    ],
  },
  {
    id: "world-cities",
    category: "Geography",
    title: "Largest cities in the world",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 largest cities in the world (UN 2025 estimates)",
    page: "List of largest cities",
    tables: [0],
    name: "City",
    value: "UN 2025",
    metric: "Population (UN 2025)",
    also: CITIES,
    universe: "capitals",
    junkAliases: [
      "Western Grammar School", "Agradut Bidyanikaton High School", "Guangzhou No.7 High school", "Momin High School",
      "Dainik Vishwamitra", "Sangwon Middle School", "Five Grand Palaces of Joseon-Dynasty Seoul", "Five Grand Palaces",
      "6-resurrection", "Tokyo in pop culture", "Jūjō, Tokyo", "Qinglong, Shanghai", "West Bund", "Abdeen", "Fatehpur beri",
      "Fuxingmen Inner Street", "Fuxingmen Outer Street", "Fuxing Road", "St. Xavier's High School Loyola Hall",
      "Prakash Higher Secondary School", "Prakash school", "Phss", "SJK Lai Meng", "Sichuanese teahouse",
      "Mexican Federal District Transit System", "Sister Cities Chicago",
      // Parks, temples, a stadium, bridges and a people among the redirects.
      "Jai Prakash Narayan National Park", "Jayaprakash Narayan National Park", "JP Narain park", "JP Park",
      "Ambika Niketan Temple", "Chintamani Jain Temple", "Khsetrapal Temple", "Kantareshwar Mahadev Temple",
      "Ambaji- Balaji Temple", "Rang Upvan Stadium", "Althan National Park", "Bharthana National Park", "Lake Cliff Park",
      "Four bridges on three lines", "Four bridges on three support", "Shenzhen Software Park", "Shanghai people",
    ],
  },
  {
    id: "mountains",
    category: "Geography",
    title: "Highest mountains",
    noun: "mountains",
    placesIn: "world",
    prompt: "Name the 10 highest mountains on Earth",
    page: "List of highest mountains on Earth",
    tables: [0],
    name: "Mountain",
    value: "Height",
    metric: "Height",
    unit: " m",
    values: { kind: "elevation" },
    universeCategories: ["Eight-thousanders", "Eight-thousanders of the Himalayas", "Seven Summits", "Alpine four-thousanders", "Great north faces of the Alps", "Mountains of the Alps", "Stratovolcanoes of Japan"],
    // Climbing lore the categories carry along: peak lists, challenges, huts, routes, expeditions.
    categorySkip: /\b(summits|eight-thousanders?|death zone|grand slam|expedition|hut|huts|route|refuge|cable car|railway|glacier|tunnel|ski)\b/i,
    junkAliases: ["Kazi Sherpa", "Kanchenjunga 2", "Mount Hymalaya", "Diamer face", "Rupal face"],
    // Famous peaks the tables and categories miss; values come from their articles (likely.ts).
    more: {
      "Mount Rainier": ["Rainier", "Mt Rainier"], "Mount Whitney": ["Whitney"], "Mount Kenya": [], "Ben Nevis": [],
      "Mount Olympus": ["Olympus"], "Aoraki / Mount Cook": ["Aoraki", "Mount Cook", "Mt Cook"], "Mount Shasta": ["Shasta"],
      "Mount Hood": ["Hood"], "Mount Etna": ["Etna"], "Mount Vesuvius": ["Vesuvius"], "Mount Ararat": ["Ararat"],
      "Mount Logan": [], "Table Mountain": [], "Snowdon": ["Yr Wyddfa"], "Teide": ["Mount Teide", "Pico del Teide"],
      "Mount St. Helens": ["St. Helens", "Mount Saint Helens"], "Pikes Peak": [], "Mount Washington": [],
      "Mount Sinai": [], "Mount Kinabalu": ["Kinabalu"], "Mount Damavand": ["Damavand"], "Mount Kazbek": ["Kazbek"],
      "Mount Erebus": ["Erebus"],
    },
  },
  {
    id: "rivers",
    category: "Geography",
    title: "Longest rivers",
    noun: "rivers",
    placesIn: "world",
    prompt: "Name the 10 longest rivers in the world",
    page: "List of rivers by length",
    tables: [1],
    name: "River",
    value: "Length (km)",
    metric: "Length",
    unit: " km",
    keepOrder: true,
    // Cells name whole systems ("Saint Lawrence–Niagara–Detroit–..."): the other rivers are not this one.
    noParts: true,
    // The table names the Ganges system by its lowest stretch; players know it as the Ganges.
    rename: { Padma: "Ganges" },
    values: { kind: "length" },
    universeCategories: ["International rivers of Asia", "International rivers of Europe", "International rivers of Africa", "International rivers of South America", "International rivers of North America", "Sacred rivers", "Rivers of London"],
    // Famous rivers under 1,000 km that the table and the categories leave out; their length comes from the article.
    more: {
      Seine: ["River Seine"],
      "Hudson River": ["Hudson"],
      "Potomac River": ["Potomac"],
      Tiber: ["River Tiber"],
      "Po River": ["Po"],
      "River Shannon": ["Shannon"],
      "River Severn": ["Severn"],
      Arno: ["River Arno"],
      Ebro: ["Ebro River"],
      "River Liffey": ["Liffey"],
      "River Clyde": ["Clyde"],
      "Charles River": [],
      "Delaware River": [],
      "Sacramento River": [],
      "Chao Phraya River": ["Chao Phraya"],
      "Snake River": [],
    },
    // Real names that read like the category and a place (validate.ts `nounPlaceAliases`): the Congo was the Zaire
    // from 1971 to 1997, and Heilongjiang ("Black Dragon River") is the Amur's Chinese name.
    aliases: { Congo: ["Zaire River", "River Zaire"], Amur: ["Heilongjiang River"] },
    junkAliases: ["Piaro"],
  },
  {
    id: "islands",
    category: "Geography",
    title: "Largest islands",
    noun: "islands",
    placesIn: "world",
    prompt: "Name the 10 largest islands in the world",
    page: "List of islands by area",
    tables: [1],
    name: "Island",
    value: "Area",
    metric: "Area",
    unit: " km²",
    // Each island's country, for the matcher: "japan" offers Honshu, Hokkaido, Okinawa to choose from (owner).
    countryCol: "Nation",
    // Coverage audit: what Hawaii's people call the island.
    aliases: { "Hawaiʻi": ["Big Island", "Hawaii Island", "Big Island of Hawaii"] },
    values: { kind: "area" },
    universe: "countries",
    also: [{ page: "List of archipelagos", tables: [0], name: 0 }],
    universeCategories: ["Archipelagoes of the Pacific Ocean", "Archipelagoes of the Atlantic Ocean", "Archipelagoes of the Indian Ocean"],
    // Continents and island countries are not islands: a guess at Australia or Japan is free (the UK means Great
    // Britain, see intent.ts).
    skip: ["Australia", "Antarctica", "Japan", "Indonesia", "Philippines"],
    junkAliases: [
      "Borneo flags", "New Guinea Man", "Sumatera Celebes", "ID-SM", "Eastern Sumatra", "Kangat Bay", "Lupanglunti",
      "Lupanlunti", "Nunavut", "China",
    ],
  },
  {
    id: "lakes",
    category: "Geography",
    title: "Largest lakes",
    noun: "lakes",
    placesIn: "world",
    prompt: "Name the 10 largest lakes in the world by area",
    page: "List of lakes by area",
    tables: [1],
    name: "Name",
    value: "Area",
    metric: "Area",
    unit: " km²",
    // "Lake Superior", not "Superior" (a word, and Michigan is a state); the table's short names stay aliases.
    nameFromLink: true,
    // Famous lakes past the table (likely.ts) show their infobox surface area.
    values: { kind: "area" },
    also: [{ tables: [3], name: "Name", skip: ["Michigan–Huron", "Lake Michigan–Huron"] }],
    // Famous lakes the tables and categories miss; their area comes from the article (likely.ts).
    more: {
      "Great Salt Lake": [], "Lake Como": [], "Lake Garda": [], "Lake Balaton": [], "Lake Okeechobee": [], "Lake Mead": [],
      "Lake Powell": [], "Crater Lake": [], "Lake Bled": [],
    },
    categoryNames: true,
    // Bays, a wind, a river and an agency among the redirects to the top 10.
    junkAliases: [
      "Misery Bay", "Lakehead Region Conservation Authority", "Hammond Bay", "Lake Huron, Ontario", "Lake Illinois",
      "Good Harbor Bay", "Sleeping Bear Bay", "Platte Bay", "Caspian Sea bordering countries", "Sarma", "Sarma wind",
      "The Galapagos of Russia", "Dease River", "Lake Niassa and its Coastal Zone", "Boadzulu island", "Caspian area",
    ],
    // The Great Lakes categories hold the region's history, ships and festivals rather than lakes.
    categorySkip: /\b(dispute|crisis|festival|storm|commission|company|lines|program|agreement|compact|charter|conference|clan|people|basin|region|states|surfing|tour|datum|patrol|group|suite|laboratory|alliance|refugee|carp|expedition|shipwrecks?|flood|monster|fishery)\b/i,
    universeCategories: ["Rift lakes", "Ancient lakes", "Lakes of Russia", "International lakes of Europe", "International lakes of Asia", "International lakes of Africa", "International lakes of North America", "International lakes of South America", "Saline lakes of Asia", "Endorheic lakes of Asia", "Freshwater lochs of Scotland", "Lakes of Switzerland", "Lakes of Italy", "Glacial lakes"],
  },
  {
    id: "tourism",
    category: "Geography",
    title: "Most visited countries",
    noun: "countries",
    prompt: "Name the 10 countries with the most international tourist arrivals in 2024",
    page: "World Tourism rankings",
    tables: [0],
    name: "Destination",
    value: "2024",
    metric: "Arrivals (millions, 2024)",
    // Regional top 10s give near misses a 2024 figure (Thailand 35.5). They are no world ranking past #10, so no
    // ranks; a figure above #10's (China 64.9, Hong Kong 45.0, missing from the world table) is left out.
    also: [{ tables: [1, 2, 3, 4], name: "Destination", value: "2024" }],
    universe: "countries",
  },
  {
    id: "billionaire-countries",
    category: "Business",
    title: "Countries with the most billionaires",
    noun: "countries",
    // Hong Kong (#8) is a territory: the source column is "Country/Territory".
    prompt: "Name the 10 countries or territories with the most billionaires (Forbes 2026)",
    page: "List of countries by number of billionaires",
    tables: [0],
    name: "Country",
    value: "2026",
    metric: "Billionaires",
    skip: ["World"],
    universe: "countries",
  },

  // Entertainment
  {
    id: "films-gross",
    category: "Entertainment",
    title: "Highest-grossing films",
    noun: "films",
    prompt: "Name the 10 highest-grossing films of all time (worldwide, not adjusted)",
    page: "List of highest-grossing films",
    tables: [0],
    name: "Title",
    value: "Worldwide gross",
    metric: "Worldwide box office (US$)",
    works: true,
    also: [
      { tables: [1, 2, 3], name: "Title" },
      { page: "List of highest-grossing animated films", tables: [0, 1, 2, 3], name: "Title" },
      { page: "List of highest-grossing films in the United States and Canada", tables: [0, 1], name: "Title" },
      { page: "List of most expensive films", tables: [0, 2], name: "Title" },
    ],
    // Other films' names (Spider-Man 3 is a 2007 film, not No Way Home) and home-video editions.
    junkAliases: [
      "Spider-Man 3", "Avatar IV", "Zootopia Three", "Top Gun 3", "Untitled third Top Gun film", "Star Wars 10",
      "Inside Out 3", "The Lion King 4", "Frozen IIII", "Jikŋon 2", "Frozen fandom", "Frozen Reo Māori", "Titanic DVD releases",
      "Titanic DVD Release", "Titanic DVD", "Titanic VHS", "Titanic 5 Disc", "Titanic Blu-ray", "Titanic 3D",
      "The Super Mario Bros. Movie 3", "Pratt Mario",
      // Infinity War's redirect reads as "war" without its symbol (validate.ts `symbolAliases`; from the next rebuild).
      "∞ War",
    ],
    // The cost table's short title for #50, Rogue One: A Star Wars Story (whose cell links a redirect).
    skip: ["Harry Potter and the Sorcerer's Stone", "Rogue One"],
  },
  {
    id: "youtube-channels",
    category: "Entertainment",
    title: "Most-subscribed YouTube channels",
    noun: "YouTube channels",
    prompt: "Name the 10 most-subscribed YouTube channels",
    page: "List of most-subscribed YouTube channels",
    tables: [0],
    name: "Name",
    value: "Subscribers",
    metric: "Subscribers (millions)",
    values: { kind: "subscribers", scale: 1e6 },
    also: [{ tables: [1, 2], name: 0 }],
    universeCategories: ["YouTube channels", "YouTubers"],
    categoryDepth: 2,
    // Articles about YouTube and YouTubers, not channels ("youtube" offered three of them, coverage audit, Nov 8).
    categorySkip: /^(YouTube (in education|Original Channel Initiative)|(Beauty )?YouTubers?( film)?)$/,
    junkAliases: ["Hindi", "Nursery Rhymes", "Track 5"],
    // A table footnote ("As of October 2026 UTC").
    skip: ["UTC"],
  },
  {
    id: "youtube-videos",
    category: "Entertainment",
    title: "Most-viewed YouTube videos",
    noun: "YouTube videos",
    prompt: "Name the 10 most-viewed YouTube videos",
    page: "List of most-viewed YouTube videos",
    tables: [0],
    name: "Video name",
    value: "Views",
    metric: "Views (billions)",
    works: true,
    also: [
      { tables: [1], name: "Video name" },
      { page: "List of most-liked YouTube videos", tables: [0, 1], name: "Video name" },
    ],
    universeCategories: ["Viral videos", "YouTube videos"],
    // Category members that are a person, a channel, a web series, a device, a film or a trend, not a video.
    skip: [
      "Ronaldinho", "I/O Brush", "Myspace – The Movie", "Viral video", "Donald Trump",
      "Donald Trump (Last Week Tonight with John Oliver)", "Geoffrey Baron", "Tom Brier",
      "Stuart Chaifetz", "Vic DiBitetto", "Irene Esser", "Robert Greenwald", "Connor Michalek", "Germano Mosconi",
      "Hansell Riojas", "Janina San Miguel", "Israa Seblani", "Martin Ssempa", "Chuck Testa", "Pita Taufatofua",
      "Piotr Szczerek", "Ricardo Milos", "Deltalina", "Grindmother", "Moymoy Palaboy", "Kratu", "Joueur du Grenier",
      "Mrwhosetheboss", "Good Mythical Morning", "Nostalgia Critic", "Red Letter Media", "Red vs. Blue", "Annoying Orange",
      "The Juice Media", "Primitive Technology", "Mo Mountain Mutts", "Skibidi Toilet", "The Show with No Name",
      "Rickrolling", "Bottle flipping", "Mannequin Challenge", "Silhouette Challenge", "Golden retriever egg challenge",
      "Soda geyser", "Battle of Buulo Mareer", "Norfolk Southern–Gregson Street Overpass", "St. Patrick's Day beating",
      "Montgomery Riverfront brawl", "Mitt Romney's 47 percent comments",
    ],
    // Killings and other incidents filmed and shared: events, not videos a player names.
    categorySkip: /^(killing|killing and dismemberment|murder|torture|firing) of\b|\bincident$/i,
    // Cocomelon's own upload of the song; "Baby Shark" means Pinkfong's #1 (intent.ts).
    rename: { "Baby Shark": "Baby Shark (Cocomelon)" },
    // Famous videos below the table's line (owner, Nov 18, on painters: famous names count): ranked by the views their
    // song's article gives, with when. Videos with no count on Wikipedia stay known names (free, said plainly).
    textRows: [
      { name: "Thinking Out Loud", page: "Thinking Out Loud", value: "3.9 billion", says: "As of September 2025, it has 3.9 billion views,", scale: 1e9, year: "2025" },
      { name: "Lean On", page: "Lean On", value: "3.8 billion", says: "has over 3.8 billion views on YouTube as of September 2025", scale: 1e9, year: "2025" },
      { name: "Bailando", page: "Bailando (Enrique Iglesias song)", value: "3.7 billion", says: "the Spanish version of the video has been viewed over 3.7 billion times", scale: 1e9, year: "2025" },
      { name: "Mi Gente", page: "Mi Gente", value: "3.6 billion", says: "As of February 2026, the music video has over 3.6 billion views on YouTube.", scale: 1e9, year: "2026" },
      { name: "Baby", page: "Baby (Justin Bieber song)", value: "3.5 billion", says: "As of January 2026, the video has received over 3.5 billion views", scale: 1e9, year: "2026" },
      { name: "Hello", page: "Hello (Adele song)", value: "2.8 billion", says: "having earned over 2.8 billion views", scale: 1e9, year: "2020" },
      { name: "Thunder", page: "Thunder (Imagine Dragons song)", value: "2.4 billion", says: "As of October 2026, the video has over 2.4 billion views on YouTube", scale: 1e9, year: "2026" },
      { name: "Señorita", page: "Señorita (Shawn Mendes and Camila Cabello song)", value: "2 billion", says: "As of August 2026, it has received over 2 billion views on YouTube.", scale: 1e9, year: "2026" },
      { name: "Cheap Thrills", page: "Cheap Thrills (song)", value: "1.9 billion", says: "has been viewed more than 1.9 billion times as of February 2026", scale: 1e9, year: "2026" },
      { name: "Never Gonna Give You Up", page: "Never Gonna Give You Up", value: "1.7 billion", says: "the video has received over 1.7 billion views and 18 million likes", scale: 1e9 },
      { name: "Love Yourself", page: "Love Yourself", value: "1.7 billion", says: "As of June 2025, the music video has received over 1.7 billion views on YouTube.", scale: 1e9, year: "2025" },
      { name: "Gentleman", page: "Gentleman (Psy song)", value: "1.6 billion", says: "As of August 2025, it has received over 1.6 billion views.", scale: 1e9, year: "2025" },
      { name: "Havana", page: "Havana (Camila Cabello song)", value: "1.11 billion", says: "As of January 2025, the video has received more than 1.11 billion views on YouTube", scale: 1e9, year: "2025" },
    ],
    // Their own articles, not the word's ("Hello" the greeting, "Baby" the infant).
    articles: {
      "Thinking Out Loud": "Thinking Out Loud", "Lean On": "Lean On", Bailando: "Bailando (Enrique Iglesias song)",
      "Mi Gente": "Mi Gente", Baby: "Baby (Justin Bieber song)", Hello: "Hello (Adele song)",
      Thunder: "Thunder (Imagine Dragons song)", "Señorita": "Señorita (Shawn Mendes and Camila Cabello song)",
      "Cheap Thrills": "Cheap Thrills (song)", "Never Gonna Give You Up": "Never Gonna Give You Up",
      "Love Yourself": "Love Yourself", Gentleman: "Gentleman (Psy song)", Havana: "Havana (Camila Cabello song)",
    },
    aliases: {
      // "temu ad" found nothing (coverage audit, Nov 17).
      "Temu's Big Game Ad": ["Temu ad", "Temu Super Bowl ad", "Temu commercial"],
      Baby: ["Justin Bieber Baby", "Justin Bieber"],
      "Never Gonna Give You Up": ["Rick Astley", "Rickroll"],
      Hello: ["Adele Hello", "Adele"],
      "Lean On": ["Major Lazer"],
      "Mi Gente": ["J Balvin"],
      Bailando: ["Enrique Iglesias"],
    },
    // Kids' songs and memes with billions of views that the page doesn't rank, free but real names: they read as
    // "not one of the YouTube videos here" (coverage audit, Nov 17).
    knownNames: [
      "Twinkle Twinkle Little Star", "Five Little Ducks", "Finger Family", "Head Shoulders Knees and Toes", "ABC Song",
      "Five Little Monkeys", "Old MacDonald", "Itsy Bitsy Spider", "Humpty Dumpty", "Rickroll",
    ],
  },
  {
    id: "instagram",
    category: "Entertainment",
    title: "Most-followed Instagram accounts",
    noun: "Instagram accounts",
    prompt: "Name the 10 most-followed Instagram accounts",
    page: "List of most-followed Instagram accounts",
    tables: [1],
    name: "Owner",
    value: "Followers",
    metric: "Followers (millions)",
    aliasCols: ["Username"],
    people: true,
    also: CELEBRITIES,
    // A famous account with no figure here: free, not junk (coverage audit, Nov 8).
    knownNames: ["9GAG"],
    // Instagram's own features, users and studies (Stories, Live, "Instagrammer") and the stars' relatives and songs
    // are in CELEBRITY_JUNK (scripts/aliases.ts), shared with the Facebook list, which has an Instagram page too.
  },
  {
    id: "video-games",
    category: "Entertainment",
    title: "Best-selling video games",
    noun: "video games",
    prompt: "Name the 10 best-selling video games of all time",
    page: "List of best-selling video games",
    tables: [0],
    name: "Title",
    value: "Sales",
    metric: "Copies sold (millions)",
    works: true,
    // Coverage audit: the table stops near 25 million and the categories skip classic best-sellers (Nintendogs,
    // Brain Age, Super Mario World, Diablo III). Each platform's best-seller list gives them its figure, saying
    // which platform it counts ("24.0 million (on Nintendo DS)"); the platform with the most wins.
    also: (
      [
        ["List of best-selling Nintendo Switch video games", 0, "Title", "Copies sold", "Nintendo Switch"],
        ["List of best-selling Nintendo DS video games", 0, "Game", "Copies sold", "Nintendo DS"],
        ["List of best-selling Wii video games", 1, "Game", "Copies sold", "Wii"],
        ["List of best-selling PlayStation 4 video games", 0, "Game", "Copies sold", "PlayStation 4"],
        ["List of best-selling PlayStation 2 video games", 0, "Game", "Copies sold", "PlayStation 2"],
        ["List of best-selling PC games", 0, "Game", "Total copies sold", "PC"],
        ["List of best-selling Xbox 360 video games", 0, "Game", "Copies sold", "Xbox 360"],
        ["List of best-selling Nintendo Entertainment System video games", 1, "Game", "Sales", "NES"],
        ["List of best-selling Super Nintendo Entertainment System video games", 1, "Game", "Sales", "SNES"],
        ["List of best-selling Game Boy video games", 1, "Game", "Sales", "Game Boy"],
      ] as const
    ).map(([page, t, name, value, on]) => ({ page, tables: [t], name, value, dated: { label: `on ${on}`, scale: 1e6, unit: " million", largest: true } })),
    universeCategories: ["The Game Awards winners", "Golden Joystick Award for Game of the Year winners", "Spike Video Game Awards Game of the Year winners", "Video games adapted into films", "Open-world video games", "Namco arcade games", "Arcade video games"],
    // The 1997 game by its year: "grand theft auto" means the series (intent.ts offers its games).
    categoryRename: { "Grand Theft Auto (video game)": "Grand Theft Auto (1997)" },
    // People, teams, studios and a show among the award categories; the Grand Theft Auto series' article.
    skip: [
      "Grand Theft Auto", "Ludwig Ahgren", "Laura Bailey", "Greg Miller", "Amir Satvat", "Carol Shaw", "Boogie2988", "Bugha", "Chovy", "SonicFox",
      "Cloud9", "G2 Esports", "Ninjas in Pyjamas", "CD Projekt Red", "Arcane",
    ],
    junkAliases: [
      "Deluxe", "Human", "Plus", "Blue", "Yellow", "Silver", "Crystal", "Shield", "Pearl", "Platinum", "Violet",
      "Pokémon Red, Blue, Yellow", "Tetris music", "Controversies surrounding Grand Theft Auto V",
      "Controversies surrounding GTA V", "Controversies surrounding Minecraft", "Minecraft chat report",
      "Minecraft chat reporting", "Minecraft and LGBT", "Minecraft and LGBTQ", "Minecraft and LGBTQIA+",
      "Minecraft's cultural impact",
    ],
  },
  {
    id: "consoles",
    category: "Entertainment",
    title: "Best-selling game consoles",
    noun: "game consoles",
    prompt: "Name the 10 best-selling video game consoles (home and handheld)",
    page: "List of best-selling game consoles",
    tables: [0],
    name: "Platform",
    value: "Units sold",
    metric: "Consoles sold",
    universeCategories: ["Home video game consoles", "Handheld game consoles"],
    categorySkip: /\bgenerations?\b/i,
    // Models of a ranked console are that console (intent.ts); Brazil-only Tectoy rows get their own names, so "Mega
    // Drive" and "Master System" mean Sega's.
    skip: ["Game Boy Color", "New Nintendo 3DS", "Game Boy Advance SP", "Xbox Series X and Series S"],
    rename: { "Mega Drive": "Mega Drive (Tectoy)", "Master System": "Master System (Tectoy)" },
    junkAliases: [
      "Touching is good", "Tag mode", "Memory Pak", "Download Play", "DS Option Pak", "Yellow Light of Death", "YLOD",
      "ApocalyPS3", "Ring-con", "PlayGo", "Shareplay", "Pulse 3D", "SoundScope", "Dot matrix with stereo sound", "PartnerNet",
      "Nintendo DS launch titles", "Nintendo DS launch", "Nintendo DS Download Play",
    ],
  },
  {
    id: "books",
    category: "Culture",
    title: "Best-selling books",
    noun: "books",
    prompt: "Name the 10 best-selling single books of all time (no religious or political texts, no multi-volume works)",
    page: "List of best-selling books",
    tables: [0, 1, 2, 3],
    name: "Book",
    value: "sales",
    metric: "Copies sold (approx.)",
    // A half-translated Japanese title with a stray parenthesis.
    also: [{ tables: [9, 10, 11, 12], name: "Book", skip: ["六星占術によるあなたの運命 Tells Your Fortune)"] }],
    // Coverage audit: players who find Philosopher's Stone try the rest of the series, and the page lists only the
    // first two. Single books no table here has: answers, unranked.
    more: {
      "Harry Potter and the Prisoner of Azkaban": ["Prisoner of Azkaban"],
      "Harry Potter and the Goblet of Fire": ["Goblet of Fire"],
      "Harry Potter and the Order of the Phoenix": ["Order of the Phoenix"],
      "Harry Potter and the Half-Blood Prince": ["Half-Blood Prince", "Half Blood Prince"],
      "Harry Potter and the Deathly Hallows": ["Deathly Hallows"],
      "The Lion, the Witch and the Wardrobe": ["The Lion the Witch and the Wardrobe"],
      "Animal Farm": [], "Nineteen Eighty-Four": ["1984"], "The Great Gatsby": [], "To Kill a Mockingbird": [],
      "Pride and Prejudice": [], "The Hunger Games": [], "Twilight": [], "The Fault in Our Stars": [],
    },
    // Series and religious or political texts are outside the prompt: free, and still real names.
    knownOnly: [{ tables: [4, 5, 6, 7, 8], name: "Book series" }],
    knownNames: [
      "The Bible", "Bible", "Quran", "Koran", "Quotations from Chairman Mao Tse-tung", "Little Red Book",
      "The Lord of the Rings", "LOTR", "Narnia", "Harry Potter series",
      // Famous books no table here has a figure for (owner, Nov 18: famous names count): said plainly, not "not one of
      // the books here". Don Quixote's "500 million" is a claim the page leaves out.
      "Don Quixote", "Moby-Dick", "Moby Dick", "Think and Grow Rich", "Percy Jackson", "Percy Jackson and the Olympians",
    ],
    // "the diary of a young girl", its English title, was "not one of the books here".
    aliases: { "The Diary of Anne Frank": ["The Diary of a Young Girl", "Diary of a Young Girl", "Anne Frank's diary"] },
    works: true,
    junkAliases: [
      "The Da Vinci Code paintings", "Lord of the Rings Prequel", "Vengeance", "Roger Cly", "Mrs. Cruncher",
      "Théophile Gabelle", "Emily Brent", "Vera Claythorne", "Sophie Neveu", "Bezu Fache", "Leigh Teabing", "Cryptex",
      "Arkenstone", "Asteroid B", "B 612", "Tale of Two Cities, A",
    ],
  },
  {
    id: "fiction-authors",
    category: "Culture",
    title: "Best-selling fiction authors",
    noun: "authors",
    prompt: "Name the 10 best-selling fiction authors of all time (low estimate of copies sold)",
    page: "List of best-selling fiction authors",
    tables: [0],
    name: "Author",
    // The high estimates tie at #10/#11 (500 million), and so do the low ones (400 million): ranked by the low
    // estimate, the high one breaks ties (Enid Blyton, 400-600 million, is #10; Jackie Collins, 400-500, #11).
    value: "Min. estimated sales",
    tiebreak: "Max. estimated sales",
    metric: "Estimated copies sold (low–high)",
    people: true,
    // Authors with only a high estimate (Lewis Carroll, David Baldacci, Patricia Cornwell) are answers without a
    // rank: a miss shows that figure.
    also: [{ tables: [0], name: "Author", value: "Max. estimated sales", dated: { label: "high estimate only" } }],
    // Coverage audit: the page leaves these out "because no exact figures could be found, although it is possible
    // that they too have more than 100 million copies" (its own words), then famous authors it doesn't name. Answers,
    // unranked, by surname too ("dickens").
    more: {
      "Jane Austen": ["Austen"], "Miguel de Cervantes": ["Cervantes"], "Alexandre Dumas": ["Dumas"],
      "Charles Dickens": ["Dickens"], "Arthur Conan Doyle": ["Conan Doyle"], "Victor Hugo": ["Hugo"],
      "Jules Verne": ["Verne"], "Ernest Hemingway": ["Hemingway"], "Jack Higgins": ["Higgins"],
      "Isaac Asimov": ["Asimov"], "Leon Uris": ["Uris"], "Mark Twain": ["Twain"],
      "Fyodor Dostoevsky": ["Dostoevsky", "Dostoyevsky"], "Leo Tolstoy": ["Tolstoy"], "Edgar Allan Poe": ["Poe"],
      "Suzanne Collins": [], "George R. R. Martin": ["George RR Martin", "GRRM"], "Rick Riordan": ["Riordan"],
      "Neil Gaiman": ["Gaiman"], "Terry Pratchett": ["Pratchett"],
    },
    aliases: { "Eiichiro Oda": ["Oda"] },
    // Books, relatives, companies and studies among the redirects (pen names stay: Mary Westmacott, Robert Galbraith).
    junkAliases: [
      "William Shakespeare biography", "Shakespearean theatre", "Shakespearean scholar", "Shakespearian studies",
      "Shakespeare studies", "Shakespeareana", "Tropes in Agatha Christie's novels", "Plot devices in Agatha Christie's novels",
      "Agatha Christie Ltd.", "Christie Estate", "Frederick Alvah Miller", "Clarissa Miller", "Margaret Watts",
      "Louis Montant Miller", "Frederick Boehmer", "Nathaniel Frary Miller", "Jorge Arantes", "Neil Murray",
      "Mackenzie Jean Rowling Murray", "Mackenzie Murray", "Mackenzie Rowling", "Jessica Rowling Arantes",
      "Harry Potter encyclopaedia", "Harry Potter encyclopedia", "J k rowling books", "The Elephant House",
      "Volant Charitable Trust", "Very Good Lives", "Accidental Heroes", "Dirty Snow", "Trixie Koontz", "Relentless",
      "Buried Alive", "Voice of Thunder", "Little lost hen", "The Little lose hen", "The Three Golliwogs",
    ],
    // Famous authors the table leaves out (owner, Nov 18, on painters: famous names count): ranked by the sales their
    // own article gives. The rest have no figure on Wikipedia and are known names: free, and said plainly ("George
    // Orwell isn't in this ranking"), not "not one of the authors here".
    textRows: [
      { name: "Jeff Kinney", page: "Jeff Kinney", value: "300 million", says: "Over 300 million copies of the Diary of a Wimpy Kid books have sold globally as of late 2025", year: "2025" },
      { name: "Eric Carle", page: "Eric Carle", value: "170 million", says: "His books have sold more than 170 million copies around the world." },
      { name: "Sarah J. Maas", page: "Sarah J. Maas", value: "75 million", says: "As of 2024, she has sold more than 75 million copies of her books", year: "2024" },
      { name: "Harper Lee", page: "Harper Lee", value: "40 million", says: "It remains a bestseller, with more than 40 million copies in print." },
      { name: "Colleen Hoover", page: "Colleen Hoover", value: "20 million", says: "As of October 2022, Hoover had sold approximately 20 million books.", year: "2022" },
    ],
    knownNames: [
      "George Orwell", "Orwell", "Haruki Murakami", "Murakami", "Hans Christian Andersen", "Judy Blume", "Lee Child",
      "Brandon Sanderson", "Sanderson", "Dav Pilkey", "Gabriel García Márquez", "García Márquez", "Toni Morrison",
      "Margaret Atwood", "Atwood", "Ray Bradbury", "Bradbury", "Kurt Vonnegut", "Vonnegut", "John Steinbeck",
      "Steinbeck", "F. Scott Fitzgerald", "Virginia Woolf", "James Joyce", "Homer", "Dante Alighieri", "Dante",
      "Franz Kafka", "Kafka", "Oscar Wilde", "Charlotte Brontë", "Emily Brontë", "Mary Shelley", "Bram Stoker",
      "H. P. Lovecraft", "Lovecraft", "Philip K. Dick", "Arthur C. Clarke", "Frank Herbert", "Douglas Adams",
      "Cormac McCarthy", "Salman Rushdie", "Kazuo Ishiguro", "Chinua Achebe", "Vladimir Nabokov", "Nabokov",
    ],
  },
  {
    id: "languages",
    category: "Culture",
    title: "Most spoken languages",
    noun: "languages",
    prompt: "Name the 10 most spoken languages (first + second language speakers)",
    page: "List of languages by total number of speakers",
    tables: [0],
    name: "Language",
    value: "Total",
    metric: "Speakers (millions)",
    nameFromText: true,
    also: [
      { page: "List of languages by number of native speakers", tables: [0, 1], name: "Language", nameFromText: true },
      // Coverage audit (Nov 8): the ranked table stops near #38, so Polish, Dutch, Greek and 60 more well-known
      // languages were unknown, and Sindhi and Catalan were corrected into Hindi and Spanish. Every language with an
      // ISO 639-1 code, by its article's title less " language" ("Catalan language" for "Catalan, Valencian"); the
      // cell's other names are aliases (Valencian, Flemish, Moldovan, Sinhalese, Uyghur).
      {
        page: "List of ISO 639 language codes",
        tables: [0],
        name: "ISO language names",
        nameFromLink: true,
        nameStrip: / language$/,
        nameSplit: /,\s*/,
        // Punjabi is the ranked Western Punjabi, as before (a second, figureless Punjabi took "punjabi"); the usual
        // names for two more.
        rename: { Punjabi: "Western Punjabi", Oriya: "Odia", "Central Khmer": "Khmer" },
      },
    ],
    // No ISO 639-1 code: "aramaic" was corrected into Arabic.
    more: { Aramaic: [] },
    universeCategories: ["Languages of India", "Languages of Europe"],
    // Overview articles and peoples in the categories, and pool entries that hijack a ranked language's name.
    categorySkip: /^(languages|classical languages|multilingualism|indian states)\b|\b(people|peoples|dialects|macaronic language)$/i,
    // "Maldivian language" in the categories is the ISO table's Dhivehi.
    skip: ["Hijra Farsi", "Punjabi dialects", "German-Russian macaronic language", "Maldivian language"],
    // "Greek, Modern (1453–)" and "Interlingue, Occidental" in the ISO table: plain words, not names to type. "Indian
    // language" on Hindi is the category and a country (validate.ts `nounPlaceAliases`).
    junkAliases: ["Frenches", "Modern", "Occidental", "Indian language"],
  },
  {
    id: "buildings",
    category: "Culture",
    title: "Tallest buildings",
    noun: "buildings",
    placesIn: "world",
    prompt: "Name the 10 tallest completed buildings in the world",
    page: "List of tallest buildings",
    tables: [1],
    name: "Name",
    value: "Height / m",
    metric: "Height",
    unit: " m",
    also: [
      { tables: [3, 5, 6, 7], name: "Building" },
      { page: "List of tallest buildings in New York City", tables: [0], name: "Name" },
    ],
    universeCategories: ["Skyscrapers"],
    // The table links CITIC Tower to its article, China Zun; the plain title is a 33-storey Hong Kong office block.
    articles: { "CITIC Tower": "China Zun" },
    // The plane that hit China Zun in 2026; the park; a name cut short.
    junkAliases: ["B-12PP", "Central Park", "Trump International Hotel and", "Signiel"],
    // Famous, completed, and missing from the tables (it would otherwise be corrected to Burj Almasa).
    more: { "Burj Al Arab": ["Burj al-Arab"] },
    // Towers that aren't buildings (no floors to live or work on): free, and real names ("skytree" read as junk).
    knownNames: [
      "Tokyo Skytree", "Skytree", "CN Tower", "Canton Tower", "Oriental Pearl Tower", "Ostankino Tower", "Eiffel Tower",
      "Space Needle", "Tokyo Tower", "Milad Tower", "Kuala Lumpur Tower", "KL Tower", "Berliner Fernsehturm",
      "Sky Tower", "Stratosphere", "Strat",
    ],
  },

  // Sports
  {
    id: "olympic-medals",
    category: "Sports",
    title: "Countries with the most Olympic medals",
    noun: "countries",
    prompt: "Name the 10 countries with the most Olympic medals of all time (Summer + Winter)",
    page: "All-time Olympic Games medal table",
    tables: [0, 2],
    name: 0,
    value: 15,
    metric: "Total medals",
    universe: "countries",
    junkAliases: [
      "Swedish sin", "Folkland", "Britain's languages", "Great Britain's languages", "Council Union", "Soviet order",
      "People's republic of russia", "United states of soviet russia", "European USSR", "De", "Modern day China",
    ],
  },
  {
    id: "nba-points",
    category: "Sports",
    title: "NBA career scoring leaders",
    noun: "NBA players",
    prompt: "Name the 10 NBA players with the most career points (regular season)",
    page: "List of National Basketball Association career scoring leaders",
    tables: [1],
    name: "Player",
    value: "Total points",
    metric: "Points",
    values: { kind: "nba-points", below: "last" },
    people: true,
    also: [
      { page: "List of National Basketball Association career assists leaders", tables: [1], name: "Player" },
      { page: "List of National Basketball Association career rebounding leaders", tables: [1], name: "Player" },
    ],
    universeCategories: ["NBA All-Stars"],
    junkAliases: [
      "Gloria James", "Bronny's dad", "LeBron's son", "Bronny James Sr.", "Natalia Diamante Bryant", "Natalia Diamante",
      "Kobe bryant philanthropy", "Mamba Sports Academy", "Deloris Jordan", "Juanita Vanoy", "James R. Jordan, Jr.",
      "Silke Nowitzki", "Helga Nowitzki", "Helga Bredenbröcker", "Joe Toney", "Joseph Toney", "The Big Podcast with Shaq",
      "Shaqtoberfest", "Shaq's Size", "My Next Chapter", "You the real MVP", "Triple-double cocaine bear",
    ],
  },
  {
    id: "stadiums",
    category: "Sports",
    title: "Largest stadiums",
    noun: "stadiums",
    placesIn: "world",
    prompt: "Name the 10 largest stadiums in the world by capacity (any sport, college stadiums included)",
    page: "List of stadiums by capacity",
    tables: [0, 1, 2, 3, 4, 5, 6],
    name: "Stadium",
    value: "Capacity",
    metric: "Capacity",
    // Camp Nou keeps the page's pre-renovation 99,354 (#12). Its article (October 2026) gives 62,652 while stands
    // reopen in phases and 105,000 only as expected for 2028-29 (that would be #5): no override until it's built.
    // Events, TV shows and scoreboards named after the stadiums.
    junkAliases: [
      "Buckeye Country Superfest", "12th Man TV", "Walk of Champions", "Godzillatron", "Adzillatron", "Salt", "Australia",
      "Lincoln", "The Shoe",
    ],
  },

  // Business
  {
    id: "companies-revenue",
    category: "Business",
    title: "Largest companies by revenue",
    noun: "companies",
    prompt: "Name the 10 largest companies in the world by revenue",
    page: "List of largest companies by revenue",
    tables: [0],
    name: "Name",
    value: "Revenue",
    metric: "Revenue (US$ billions)",
    also: [
      // The country column of these tables is no company; "Petro China", "Royal Dutch Shell" and "Samsung" are
      // ranked entries by other names (intent.ts).
      { page: "List of public corporations by market capitalization", tables: [0], name: "Company", skip: MARKET_CAP_SKIP },
      { page: "List of public corporations by market capitalization", tables: range(1, 27), name: 2, skip: MARKET_CAP_SKIP },
      { page: "List of public corporations by market capitalization", tables: range(1, 27), name: 4, skip: MARKET_CAP_SKIP },
      // Coverage audit: only 75 companies were answers, so Home Depot, Coca-Cola and Sony were "not one of the
      // companies here". The US (Fortune 500) and European (Fortune Global 500) revenue rankings give misses a dated
      // figure, without their regional rank (it would read as the world's); the S&P 500 adds the household names.
      {
        page: "List of largest companies in the United States by revenue",
        tables: [0],
        name: "Name",
        value: "Revenue",
        dated: { label: "2025", source: "Fortune 500", scale: 1e3, prefix: "$", unit: " billion" },
      },
      {
        page: "List of largest companies in the United States by revenue",
        tables: [1],
        name: "Name",
        value: "Revenue",
        dated: { label: "2025", source: "Forbes, private", prefix: "$", unit: " billion" },
      },
      {
        page: "List of largest companies in Europe by revenue",
        tables: [1],
        name: "Company",
        value: "Revenue",
        dated: { label: "2026", source: "Fortune Global 500", scale: 1, prefix: "$", unit: " billion" },
      },
      {
        page: "List of S&P 500 companies",
        tables: [0],
        name: "Security",
        nameStrip: /,?\s+(Inc\.?|Incorporated|Corporation|Corp\.|plc|N\.V\.)$/,
        // The revenue table's names for the same companies; and full names for those a plain word names ("ball").
        rename: {
          "TJX Companies": "TJX", "Capital One": "Capital One Financial", Verizon: "Verizon Communications",
          Ball: "Ball Corporation", Dover: "Dover Corporation", Waters: "Waters Corporation", Coherent: "Coherent Corp",
          Block: "Block Inc", Tapestry: "Tapestry Inc",
        },
      },
    ],
    // Famous companies no table here lists (coverage audit): answers, unranked. Siemens is in the European table.
    more: {
      Huawei: [], Honda: ["Honda Motor"], "Hyundai Motor Company": ["Hyundai", "Hyundai Motor"], Sony: ["Sony Group"],
      Pemex: [], "JD.com": ["JD"], BYD: ["BYD Auto"], LVMH: ["Louis Vuitton Moët Hennessy"], Xiaomi: [], Nintendo: [],
      Nissan: [], Panasonic: [], Hitachi: [], "Tata Group": ["Tata"], "Reliance Industries": ["Reliance"],
      "Mitsubishi Corporation": ["Mitsubishi"],
    },
    // Junk among the redirects: COMPANY_JUNK in scripts/aliases.ts, shared by every company list.
    webNames: true,
  },
  {
    id: "airports",
    category: "Business",
    title: "Busiest airports",
    noun: "airports",
    placesIn: "world",
    prompt: "Name the 10 busiest airports in the world by passenger traffic (2025)",
    page: "List of busiest airports by passenger traffic",
    tables: [0],
    name: "Airport",
    value: "Totalpassengers",
    metric: "Passengers (2025)",
    values: { kind: "passengers" },
    aliasCols: ["Code"],
    also: [{ tables: [1, 2, 3, 4, 5], name: "Airport" }],
    // Earlier years' tables use old names; without these they come back as unranked duplicates of ranked rows.
    aliases: {
      "Harry Reid International Airport": ["McCarran International Airport", "McCarran"],
      "Adolfo Suárez Madrid–Barajas Airport": ["Madrid Barajas Airport", "Madrid Barajas", "Madrid"],
      "Leonardo da Vinci Rome Fiumicino Airport": ["Rome Fiumicino", "Rome"],
    },
    // Tokyo's other airport, so "Tokyo" can offer both.
    more: { "Narita International Airport": ["Narita", "Tokyo Narita"] },
    junkAliases: [
      "United Airlines Flight 1015", "Atlas Air Flight 6972", "Frontier Airlines Flight 4345", "Shibby",
      "Denver international airport murals", "Atlanta Motordrome", "Heathrow arrival stacks", "London Heathrow Crashes",
      "Bovingdon stack", "Heathrow.com", "Dubai Air wing Hangar", "Dubai Royal Airwing Hangar", "Dubai International Terminal 1",
      "O'Hare Modernization Program", "Dfwairport.com", "Garhoud",
    ],
    // Earlier years' names of ranked or listed airports (intent.ts gives them to the airport).
    skip: ["London Gatwick Airport", 'Rome–Fiumicino International Airport "Leonardo da Vinci'],
  },

  // Batch 2: sports
  {
    id: "super-bowl-wins",
    category: "Sports",
    title: "NFL teams with the most Super Bowl wins",
    noun: "NFL teams",
    prompt: "Name the 10 NFL teams with the most Super Bowl wins",
    page: "List of Super Bowl champions",
    tables: [4],
    name: "Franchise",
    value: "Wins",
    metric: "Super Bowl wins",
    noFigures: "every other team has no Super Bowl win",
    universe: "nfl-teams",
    canonical: true,
    junkAliases: [
      "Pittsburgh Steelers stadiums", "Pittsburgh Pirates", "Dallascowboys.com", "Dallas cowboy players",
      "Dallas Cowboys retired numbers", "Dallas Cowboys Super Bowls", "Kansas City Chiefs Cheerleaders",
      "Kansas City Chiefs Hall of Fame", "Packers Pro Shop", "Packers fan", "New York Giants Depth Chart", "Redskinettes",
      "70 Greatest Redskins", "Command Force", "New England Patriots strategy", "Denver Broncos Ring of Fame",
      "Broncos Ring of Fame", "Denver Broncos retired numbers", "San Francisco 49ers Hall of Fame", "49ers Hall of Fame",
      "Let's Ride", "Just win, baby", "Stillers",
    ],
    // The Cowboys' nickname since the 1970s, a real name though it reads like the category and a place (validate.ts
    // `nounPlaceAliases`).
    aliases: { "Dallas Cowboys": ["America's Team"] },
  },
  {
    id: "world-series-wins",
    category: "Sports",
    title: "MLB teams with the most World Series titles",
    noun: "MLB teams",
    prompt: "Name the 10 MLB teams with the most World Series titles",
    page: "List of World Series champions",
    tables: [1],
    name: "Team",
    value: "Wins",
    metric: "World Series titles",
    universe: "mlb-teams",
    canonical: true,
    junkAliases: [
      "Yankees Suck", "New York Yankees Roster", "Yankees Roster", "Dodgers Roster", "Reds Roster",
      "St. Louis Cardinals roster", "Detroit Tigers roster", "Pittsburgh Pirates roster", "Kruk and Kuip", "Talksox",
      "Piratefest", "Atlanta Braves 1990s pitching rotation", "Philadelphia / Kansas City / Oakland / Athletics",
      // Staff, executives, traditions and a song among the redirects (judge, cycle 6).
      "Lonn A. Trost", "Truck Day", "Win Dance Repeat", "Red Sox Pitching Coach", "Red Sox Hitting Coach",
      "Red Sox Bench Coach", "Red Sox First Base Coach", "Douglas Danforth",
      // Cities with another team too: "new york" was the Giants, "philadelphia" the Athletics.
      "Philadelphia", "Kansas City", "New York", "Milwaukee",
      // A person, a production company and mascots among the redirects (judge, cycle 7).
      "Carlos Ahern", "SFG Productions", "Tessie the Green Monster", "Captain jolly roger",
    ],
  },
  {
    id: "f1-wins-by-country",
    category: "Sports",
    title: "Countries with the most F1 race wins",
    noun: "countries",
    prompt: "Name the 10 countries whose drivers have won the most Formula One Grands Prix",
    page: "List of Formula One Grand Prix winners",
    tables: [3],
    name: "Country",
    value: "Wins",
    metric: "Grand Prix wins",
    // Refetched Jan 1 for the Jan 15 daily: the page's figures are "correct as of the 2026 Abu Dhabi Grand Prix", the
    // season's last. Argentina (#10, 38) still leads Spain (#11, 36): Alonso's 32 and Sainz's 4; Italy (53, with
    // Antonelli's 10) passed Australia (52) for #7.
    dataAsOf: "the end of the 2026 season (Abu Dhabi Grand Prix)",
    noFigures: "every other country has no Grand Prix win",
    // The table lists every nationality that has won: Japan, China and Bahrain show it (list judge, Nov 20). Built at
    // the post-finale refresh (docs/REBUILD_QUEUE.md).
    unlistedValue: "none",
    universe: "countries",
    junkAliases: ["Swedish sin"],
    // Redirects of ranks 11+ in the Nov 8 build, gone once the Wikipedia cache was lost (ranks 11+ only use cached
    // redirects): their names in other languages and their usual misspellings.
    aliases: {
      Spain: [
        "Kingdom of Spain", "Espanya", "Espana", "Reino de España", "Espainiako Erresuma", "Regne d'Espanha",
        "Regne d'Espanya", "Espainia", "Spanish Kingdom", "Espagna", "Spaniens", "Espania", "Spein", "Reiaume d'Espanha",
        "Espanha",
      ],
      "New Zealand": [
        "NewZealand", "Niu Tireni", "Nu Tirani", "New zeeland", "New zeland", "New zelanad", "New Zaeland", "NEW Z", "N z",
        "New Zealnd", "N. Zealand", "Kiwiland", "New Zealnad", "Mew Zealand", "New Xealand", "New Zealend", "Neo Zealand",
        "Nova Zelandia", "Commonwealth of New Zealand", "Aotearoa-New Zealand", "New Zea land", "New zealad",
      ],
      Sweden: [
        "Konungariket Sverige", "Sverige", "Sveden", "Kingdom of Sweden", "Schweden", "Zweden", "Ruotsi", "Swedish Kingdom",
        "Ruoŧŧa", "Ruotti", "Svierik", "Swedne",
      ],
      "South Africa": [
        "Zuid Africa", "Republic of South Africa", "Suid-Afrika", "Ningizimu Afrika", "Zuidafrika", "S. Africa",
        "Zuid-Afrika", "Southafrica", "Suid Africa", "Mzansi", "Republiek van Suid-Afrika", "S Afr", "Republic South Africa",
        "Iningizimu Afrika", "Mzantsi Afrika",
      ],
      Monaco: [
        "Munegu", "Principality of Monaco", "Monocco", "Monacco", "Principauté de Monaco", "Principatu de Múnegu",
        "Principat de Mónegue", "Mónegue", "Principato di Monaco", "Monako",
      ],
      Switzerland: [
        "Suisse", "Schweiz", "Svizzera", "Confoederatio Helvetica", "Confederaziun Svizra", "Confederazione Svizzera",
        "Confédération Suisse", "Schweizerische Eidgenossenschaft", "Confederation Helvetica", "Switserland", "Schwitzerland",
        "Confœderatio Helvetica", "Suiza", "Confederatio Helvetica", "Svizra", "Swizterland", "Swizerland",
        "Helvetic Confederation", "Švýcarsko", "Swissland", "Switzeland", "Svissland", "Die Schweiz", "Schweitz",
        "Switzer land", "Swisserland", "Confederation of Switzerland", "Swisterland", "Schwiiz", "Sitzerland",
      ],
      Poland: [
        "Republic of Poland", "Rzeczpospolita Polska", "Polska", "Ploand", "Polnd", "Lenkija", "Polija", "Poleand",
        "Poleland", "Pole land", "Po land", "Polind", "Połska", "Pòlskô", "Poland Republic",
      ],
    },
  },
  {
    id: "premier-league-goals",
    category: "Sports",
    title: "Premier League all-time top scorers",
    noun: "players",
    prompt: "Name the 10 players with the most Premier League goals",
    page: "List of Premier League players with 100 or more goals",
    tables: [0],
    name: "Player",
    value: "Goals",
    metric: "Premier League goals",
    people: true,
    also: [
      { page: "List of footballers with 500 or more goals", tables: [0, 1], name: "Player" },
      { page: "Ballon d'Or", tables: [2], name: "Player" },
    ],
    universeCategories: ["First Division/Premier League top scorers", "Premier League Hall of Fame inductees", "English Football Hall of Fame inductees", "Premier League players"],
    // Every Premier League player: the default cap of 3,000 stopped the category at "Mb" (coverage audit: no
    // Rashford, Saka, Palmer, Solskjaer or Fernando Torres).
    categoryCap: 12000,
    junkAliases: ["Elen Rivas", "Nicole Merry", "Tommy Rooney", "Sergioaguero.com"],
  },
  {
    id: "nfl-passing-yards",
    category: "Sports",
    title: "NFL career passing yards leaders",
    noun: "quarterbacks",
    prompt: "Name the 10 NFL quarterbacks with the most career passing yards (regular season)",
    page: "List of NFL career passing yards leaders",
    tables: [1],
    name: "Player",
    value: "Yds",
    metric: "Passing yards",
    people: true,
    universeCategories: ["Pro Football Hall of Fame inductees"],
    junkAliases: [
      "Brittany Dudchenko", "Brittany Brees", "MVP of Super Bowl XLIV", "Ashley Manning", "Laser rocket arm", "Irvin Favre",
      "Favregate", "Aaron Rodgers Day", "Aaron Rodgers and COVID-19", "Throw Rogan", "Kelly Stafford", "Stephen Rivers",
      "Gunner Rivers", "199 Productions", "Autograph", "Dan Marino Football", "Dan Marino's Touchdown Football",
    ],
    // "johnny u" found nothing (coverage audit, Nov 17).
    aliases: { "Johnny Unitas": ["Johnny U"] },
    // Quarterbacks under the page's top 50 (32,344 yards): today's starters and famous names, free, but they read as
    // "not one of the quarterbacks here" (coverage audit, Nov 17). A ranked one stays an answer (writeKnown drops it).
    knownNames: [
      "Jalen Hurts", "Michael Vick", "Jameis Winston", "Justin Herbert", "Trevor Lawrence", "Baker Mayfield",
      "Tua Tagovailoa", "Kyler Murray", "Jayden Daniels", "Caleb Williams", "Bo Nix", "Drake Maye", "Brock Purdy",
      "C. J. Stroud", "CJ Stroud", "Geno Smith", "Sam Darnold", "Tim Tebow", "Colin Kaepernick", "Johnny Manziel",
      "Deshaun Watson", "Mark Brunell", "Steve McNair", "Randall Cunningham", "Jim Plunkett", "Brian Griese",
      "Daniel Jones", "Mac Jones", "Justin Fields", "Bryce Young", "Jordan Love", "Mark Sanchez", "Robert Griffin III",
      "Carson Wentz", "Joe Burrow", "Lamar Jackson", "Josh Allen", "Andrew Luck", "Shedeur Sanders", "Cam Ward",
      "J. J. McCarthy", "Anthony Richardson",
    ],
  },
  {
    id: "nfl-rushing-yards",
    category: "Sports",
    title: "NFL career rushing yards leaders",
    noun: "NFL players",
    prompt: "Name the 10 NFL players with the most career rushing yards (regular season)",
    page: "List of NFL career rushing yards leaders",
    tables: [1],
    name: "Player",
    value: "Yards",
    metric: "Rushing yards",
    people: true,
    also: [{ page: "List of NFL career passing yards leaders", tables: [1], name: "Player" }],
    universeCategories: ["Pro Football Hall of Fame inductees"],
    junkAliases: ["Emmitt III Smith", "Jerome Bettis Day"],
  },
  {
    id: "mlb-home-runs",
    category: "Sports",
    title: "MLB career home run leaders",
    noun: "MLB players",
    prompt: "Name the 10 MLB players with the most career home runs",
    page: "List of Major League Baseball career home run leaders",
    tables: [1, 2, 3, 4],
    name: "Player",
    value: 2,
    metric: "Home runs",
    people: true,
    // Not the Hall of Fame: it adds managers, umpires and executives with no home runs, each a costly miss.
  },
  {
    id: "nhl-goals",
    category: "Sports",
    title: "NHL career goal leaders",
    noun: "NHL players",
    prompt: "Name the 10 NHL players with the most career goals (regular season)",
    page: "List of NHL players with 500 goals",
    tables: [0],
    name: 2,
    value: "Goals",
    metric: "Goals",
    people: true,
    also: [
      { page: "List of NHL players with 1,000 points", tables: [0], name: 2 },
      { page: "List of NHL players with 1,000 points", tables: [1, 2], name: "Player" },
    ],
    universeCategories: ["Hockey Hall of Fame inductees"],
    junkAliases: [
      "Trevor Gretzky", "Gretzky's Office", "The Trade", "Gretzky trade", "Missus Hockey", "The Howe Family", "Troy Crosby",
      "Cindy Crosby",
    ],
    // The page says "as of the 2025–26 season"; the table's own caption gives no date.
    dataAsOf: "2025–26 season",
  },

  // Batch 2: entertainment
  {
    id: "tiktok-accounts",
    category: "Entertainment",
    title: "Most-followed TikTok accounts",
    noun: "TikTok accounts",
    prompt: "Name the 10 most-followed TikTok accounts",
    page: "List of most-followed TikTok accounts",
    tables: [0],
    name: "Owner",
    value: "Followers",
    metric: "Followers (millions)",
    aliasCols: ["Username"],
    people: true,
    also: [
      { tables: [1], name: "Owner" },
      // The record holders past: Lisa and Lena (no longer ranked) show their count when they took the record,
      // "18.9 million (most-followed in 2017)" (judge, cycle 6). Baby Ariel's row has no date.
      {
        tables: [1],
        name: "Owner",
        where: { col: "Date achieved", match: /\d{4}/ },
        value: "Followers",
        dated: { perYear: { col: "Date achieved" }, label: "most-followed in {year}", unit: " million" },
      },
    ],
    aliases: { IShowSpeed: ["I Show Speed"] },
    junkAliases: [
      "Chandler Hallow", "Ava Kris Tyson", "Chris Tyson", "Nolan Hansen", "Zaira Nucci", "Heidi D'Amelio", "Marc D'Amelio",
      "MrBeast allegations", "T-Series vs MrBeast", "Would You Risk Dying for $500,000?", "Legal issues with TikTok",
      "Project Texas", "TikTok Star", "TikToker", "Tiktokers", "TikTok dance", "TikTok trend", "Dolls", "Dolls EP",
      "FIFA World Cup tiebreakers", "Sports", "League", "The Parades",
      // A first name the surname rule takes from the duo "Lisa and Lena".
      "Lena",
    ],
  },
  {
    id: "spotify-songs",
    category: "Entertainment",
    title: "Most-streamed songs on Spotify",
    noun: "songs",
    prompt: "Name the 10 most-streamed songs on Spotify",
    page: "List of Spotify streaming records",
    tables: [0],
    name: "Song",
    value: "Streams",
    metric: "Streams (billions)",
    works: true,
    // Coverage audit: only Hot 100 number ones were answers, so "levitating", "shivers", "heathens" and most
    // billion-stream hits were "not one of the songs here". The page's other song tables, every Billboard Year-End
    // Hot 100 of the streaming era and the UK and Global 200 number ones widen it.
    also: [
      { tables: [2, 4, 6, 7, 9, 10, 12, 13, 15, 16, 17, 18], name: "Song" },
      ...Array.from({ length: 26 }, (_, i) => ({ page: `Billboard Year-End Hot 100 singles of ${2000 + i}`, tables: [0], name: "Title" })),
    ],
    universeCategories: ["Billboard Hot 100 number-one singles", "UK singles chart number-one singles", "Billboard Global 200 number-one singles"],
    // Classics and streaming staples no chart table here lists.
    more: {
      "Stairway to Heaven": [], "We Will Rock You": [], "Here Comes the Sun": [], "Fix You": [], "Seven Nation Army": [],
      Rasputin: [], "Ocean Eyes": [], "Count on Me": [], Faded: [], Mockingbird: [], "Till I Collapse": [], Nights: [],
      "Do I Wanna Know?": ["Do I Wanna Know"], "Smells Like Teen Spirit": [], "Mr. Brightside": ["Mr Brightside"],
      "Don't Stop Me Now": [], "Wonderwall": [], "Hotel California": [], "Back in Black": [], "Sweet Caroline": [],
      "Don't Stop Believin'": ["Dont Stop Believing", "Don't Stop Believing"], "Riptide": [], "Electric Feel": [],
      "Somebody That I Used to Know": [],
    },
    titleCase: true,
    // A phrasal verb keeps its capital (the article is "Take On Me").
    rename: { "Take on Me": "Take On Me" },
    aliases: { "Sweet Child O' Mine": ["Sweet Child of Mine"], "7 Rings": ["Seven Rings"], "Shape of You": ["Shape of U"] },
  },
  {
    id: "albums",
    category: "Entertainment",
    title: "Best-selling albums",
    noun: "albums",
    prompt: "Name the 10 best-selling albums of all time (claimed sales)",
    page: "List of best-selling albums",
    tables: [1, 2, 3],
    name: "Album",
    value: "sales",
    metric: "Copies sold, claimed (millions)",
    works: true,
    also: [
      { tables: [5], name: "Album" },
      { page: "List of Spotify streaming records", tables: [21], name: "Album" },
    ],
    junkAliases: ["For Crying Out Loud"],
    // Famous albums below the tables' 20 million (owner, Nov 18, on painters: famous names count), with the worldwide
    // sales their articles give. Unranked: the page lists no album under 20 million, so the ones between are unknown.
    cited: {
      Graceland: { value: "16", n: 16, aliases: [], source: "Graceland (album): \"estimated sales of more than 16 million copies worldwide\"" },
      "OK Computer": { value: "7.8", n: 7.8, aliases: [], source: "OK Computer: \"sold at least 7.8 million copies worldwide\"" },
    },
    // Famous albums with no worldwide figure on Wikipedia: free, said plainly ("Revolver isn't in this ranking"), not
    // "not one of the albums here".
    knownNames: [
      "The White Album", "Revolver", "Kind of Blue", "Born to Run", "÷", "Divide", "No Strings Attached",
      "A Night at the Opera", "Physical Graffiti", "Pet Sounds", "Highway 61 Revisited", "Blonde on Blonde",
      "What's Going On", "Exile on Main St.", "Blue", "London Calling", "Ready to Die", "Illmatic",
      "To Pimp a Butterfly", "The Miseducation of Lauryn Hill", "Blonde", "Lover", "Folklore", "Midnights", "Sour",
      "Renaissance", "Un Verano Sin Ti", "Scorpion", "Starboy", "After Hours",
    ],
  },
  {
    id: "music-artists",
    category: "Entertainment",
    // Not "best-selling", nor "sales" alone: that reads as the page's claimed-sales ranking (the Beatles, Elvis,
    // Michael Jackson). This ranks certified units, where streams count and featured artists get full credit (Drake
    // is #1), and the title says so.
    title: "Music artists with the most certified sales and streams",
    noun: "artists",
    prompt: "Name the 10 music artists with the most certified units (sales and streams, from available markets)",
    page: "List of best-selling music artists",
    // The claimed-sales tiers ("Over 250 million", ...). Claimed sales tie a lot; certified units rank cleanly.
    tables: [0, 1, 2, 3, 4, 5],
    name: "Artist",
    value: "Total certified units",
    metric: "Certified units",
    people: true,
    // First names everyone uses ("West" is a plain word, so the surname rule gives Kanye none).
    aliases: {
      "Elvis Presley": ["Elvis"],
      "Kanye West": ["Kanye"],
      "Tupac Shakur": ["2Pac", "Tupac"],
      Rihanna: ["RiRi"],
      "Guns N' Roses": ["Guns and Roses", "GNR"],
      // Shorthand fans type (judge, cycle 4): free in classic either way, but only an alias scores in Blitz.
      "Michael Jackson": ["MJ"],
      "Red Hot Chili Peppers": ["RHCP"],
      "Led Zeppelin": ["Led Zep"],
    },
    // Coverage audit (Nov 8): today's chart artists (BTS, Bad Bunny, Billie Eilish, Kendrick Lamar) were "not one of
    // the artists here". The Spotify page, as spotify-artists reads it: the listener tables, the yearly top fives and
    // the monthly number ones; its hand list; and boy bands and girl groups by hand.
    also: [
      { page: "List of most-streamed artists on Spotify", tables: [4, 5], name: "Artist" },
      ...range(1, 5).map((c) => ({ page: "List of most-streamed artists on Spotify", tables: [0], name: c })),
      ...range(1, 12).map((c) => ({ page: "List of most-streamed artists on Spotify", tables: [6], name: c })),
    ],
    more: {
      ...SPOTIFY_MORE,
      "One Direction": ["1D"], NSYNC: ["*NSYNC", "N Sync", "N'Sync"], TLC: [], "Spice Girls": [], "Little Mix": [],
      "Destiny's Child": [], "Fifth Harmony": [], "Take That": [], Westlife: [], "New Kids on the Block": ["NKOTB"],
      "Boyz II Men": ["Boyz 2 Men"], "Jonas Brothers": [], "The Pussycat Dolls": ["Pussycat Dolls"], "Girls Aloud": [],
      "Sugababes": [], "En Vogue": [], "The Supremes": ["Supremes"], Blackpink: [],
    },
    // Songs, albums, tours, labels, fans and relatives among the redirects: CELEBRITY_JUNK in scripts/aliases.ts.
    // A real rapper the list doesn't have, read as junk (coverage audit, Nov 8).
    knownNames: ["6ix9ine", "Tekashi 6ix9ine"],
  },
  {
    id: "concert-tours",
    category: "Entertainment",
    title: "Highest-grossing concert tours",
    noun: "concert tours",
    prompt: "Name the 10 highest-grossing concert tours of all time (not adjusted for inflation)",
    page: "List of highest-grossing concert tours",
    tables: [1],
    name: "Tour title",
    value: "Actual gross",
    metric: "Gross (US$)",
    // Players name the artist: "taylor swift" is The Eras Tour, "coldplay" offers both of theirs.
    aliasCols: ["Artist"],
    also: [
      // Each decade's top 10, worldwide, with its gross; a tour split across two decades (marked *) has only part of
      // its gross in each table, so it is left out.
      { tables: [3, 4, 5, 6, 7], name: "Tour title", value: "Actual gross", aliasCols: ["Artist"], where: { col: "Year", match: /^[^*]*$/ } },
      // The record as it grew, with the record gross: "Steel Wheels/Urban Jungle Tour: $175,000,000 (the record in
      // 1990)". Before the yearly table, whose spelling ("Steel Wheels Tour") is shorter.
      {
        tables: [2],
        name: "Tour title",
        value: "Record gross",
        aliasCols: ["Artist"],
        dated: { perYear: { col: "Year" }, label: "the record in {year}" },
      },
      // Each year's highest-grossing tour, with that year's gross: "Cowboy Carter Tour: #1 in 2025 ($407,600,113)".
      // A tour in both tables shows the newer figure (Steel Wheels' 1990 record, not its 1989 gross).
      {
        tables: [8],
        name: "Tour title",
        value: "Actual gross",
        aliasCols: ["Artist"],
        dated: { perYear: { col: "Year", rank: 1 } },
      },
    ],
    // Ed Sheeran's tours are written in maths symbols, which read as just "tour"; Springsteen's is named by its years.
    rename: {
      "+−=÷× Tour": "Mathematics Tour",
      "÷ Tour": "Divide Tour",
      "2023–2025 Tour": "Springsteen and E Street Band 2023–2025 Tour",
    },
    // Tours the page only has a year's gross for (One Direction's, Bon Jovi's, McCartney's) take the whole tour's
    // gross from its article, so they score in Blitz.
    values: { kind: "gross", below: "last" },
    numberNames: true,
    // A tour is named with or without "World" and "Tour": "M72 Tour", "M72", "1989 Tour", "Cowboy Carter". A short
    // form that is one plain word ("Renaissance", "Divide") is left to the matcher, which reads a name's words.
    stripWords: [/\bworld\b/gi, /\b(world )?tour\b/gi],
    // The surname alone (shared by both of Sheeran's tours: the game asks which), fans' short forms, the usual
    // spelling of "till".
    aliases: {
      "Mathematics Tour": ["The Mathematics Tour", "Sheeran"],
      "Divide Tour": ["The Divide Tour", "Sheeran"],
      "Music of the Spheres World Tour": ["MOTS"],
      "After Hours til Dawn Tour": ["After Hours till Dawn", "After Hours till Dawn Tour"],
    },
    junkAliases: [
      "Tour", "Bruce Springsteen · E Street Band", "2025 Tour", "Springsteen and E Street Band 2023",
      // Concert films, live albums and an attack plot among the redirects.
      "Attempted Taylor Swift concert terrorist plot", "Live in Ahmedabad", "Coldplay - Live in Ahmedabad", "Tutto Passa",
      "Coldplay – Live in Paris", "The Weeknd Live at SoFi Stadium", "Kiss the future tour",
    ],
    // Not on the page, and real names, said plainly rather than "not one of the tours" (coverage audit, Nov 13).
    knownNames: ["Bono", "ACDC", "Oasis Live '25 Tour", "Oasis Live 25", "Live '25"],
  },
  {
    id: "animated-films",
    category: "Entertainment",
    title: "Highest-grossing animated films",
    noun: "animated films",
    prompt: "Name the 10 highest-grossing animated films of all time (worldwide)",
    page: "List of highest-grossing animated films",
    tables: [0],
    name: "Title",
    value: "Worldwide gross",
    metric: "Worldwide box office (US$)",
    works: true,
    // The computer-animated, stop-motion and traditionally animated top 50s, each with its worldwide gross: Cars 2,
    // Aladdin and Coraline show and score theirs.
    also: [
      { tables: [1, 2, 3], name: "Title", value: "Worldwide gross" },
      // Coverage audit: Toy Story 2, WALL-E, Cars and How to Train Your Dragon were "not one of the animated films
      // here" (or corrected to a sequel), though the page's by-year and franchise tables give their grosses. The
      // franchise tables mix series totals in: only film rows (no film count in column 3).
      { tables: [4], name: "Title", value: "Worldwide gross" },
      { tables: range(9, 47), name: 1, value: 2, nameFromLink: true, where: { col: 3, match: /^$/ } },
    ],
    // The big studios' films, for the famous ones no table above lists (Encanto, Elemental): answers, unranked.
    universeCategories: [
      "Pixar animated films", "Walt Disney Animation Studios films", "DreamWorks Animation films",
      "Illumination (company) animated films", "Sony Pictures Animation films", "Studio Ghibli animated films",
      "Blue Sky Studios films",
    ],
    // Not answers: a blank cell, a gross in euros, and the studios' films not out yet.
    skip: ["—N/a", "The Enchanted Sword", "Coco 2", "Incredibles 3", "Frozen 3", "Shrek 5", "KPop Demon Hunters 2"],
    // "the lion king live action" and "ne zha 1" found nothing (coverage audit, Nov 17).
    aliases: {
      "Minions: The Rise of Gru": ["Minions 2"],
      Zootopia: ["Zootropolis"],
      "The Lion King (2019)": ["Lion King live action", "Live-action Lion King", "Lion King 2019"],
      "Ne Zha": ["Ne Zha 1", "Nezha 1"],
    },
    junkAliases: [
      "Inside Out 3", "Zootopia Three", "Frozen IIII", "Jikŋon 2", "Frozen fandom", "Frozen Reo Māori", "The Lion King 4",
      "The Super Mario Bros. Movie 3", "Pratt Mario",
      // Across the Spider-Verse (#37) is not every Spider-Man film: "spiderman" mostly means Into the Spider-Verse.
      "Spider-Man",
    ],
  },
  {
    id: "media-franchises",
    category: "Entertainment",
    title: "Highest-grossing media franchises",
    noun: "media franchises",
    prompt: "Name the 10 highest-grossing media franchises of all time (all revenue, not just films)",
    page: "List of highest-grossing media franchises",
    tables: [0],
    name: "Franchise",
    value: "Total revenue",
    metric: "Total revenue (US$)",
    // Video game franchises are media franchises too ("zelda", "tetris" and "fifa" found nothing, coverage audit,
    // Nov 8); the sub-series game-franchises counts in Mario and Final Fantasy stay out, as there.
    universeCategories: ["Media franchises", "Video game franchises"],
    skip: [
      "Media franchise", "Educational games in the Sonic the Hedgehog series", "Mario Party", "Mario Kart",
      "Compilation of Final Fantasy VII", "Final Fantasy Crystal Chronicles", "Fabula Nova Crystallis Final Fantasy",
    ],
    // Famous franchises the page and the categories miss, no figure ("one piece" and "game of thrones" found
    // nothing; "bluey" was corrected to Blue's Clues, coverage audit, Nov 8).
    more: {
      "One Piece": [], "A Song of Ice and Fire": ["Game of Thrones", "House of the Dragon"], "Peppa Pig": [], Bluey: [],
      "Doctor Who": [], "The Walking Dead": [], "The Muppets": [], "Attack on Titan": ["AoT"],
      "Detective Conan": ["Case Closed"], Doraemon: [], "Hot Wheels": [],
      // The category has FIFA Manager but not the series itself ("fifa" was corrected to it).
      FIFA: ["EA Sports FC", "EA FC", "FIFA series"],
    },
    junkAliases: [
      "Joe Merrick", "Serebii", "Fubata town", "Foento City", "Japan Pokemon", "Pokemon Fans", "Pokémon Fans", "Winnie- -Pooh",
      "Winnie Sanders", "Nova 6", "Urzikstan", "Russell Adler", "Captain Marvel", "Gamora", "A Mini Marvel",
      "Summer of Heroes", "MPower", "The Women of Black Panther", "Christie Brezault", "Princess Annika", "Mermaidia",
      "Mariposa and the Butterfly Fairy Friends", "Lance Vance", "San Andreas", "Pokey", "Boo",
    ],
  },
  {
    id: "game-franchises",
    category: "Entertainment",
    title: "Best-selling video game franchises",
    noun: "video game franchises",
    prompt: "Name the 10 best-selling video game franchises of all time",
    page: "List of best-selling video game franchises",
    tables: [0],
    name: "Franchise",
    value: "Sales",
    metric: "Copies sold (millions)",
    // Coverage audit: the top category alone missed Warcraft, Fortnite, League of Legends and The Last of Us; its
    // franchises sit in the "introduced in" year categories.
    universeCategories: [
      "Video game franchises",
      // Wikipedia has these years (none for 1970, 1972-1977, 2020, 2021, 2024 or 2025).
      ...[1971, ...range(1978, 2019), 2022, 2023].map((y) => `Video game franchises introduced in ${y}`),
    ],
    // A spin-off article, and sub-series counted in Mario and Final Fantasy (intent.ts gives the series their names).
    // Coverage audit, Nov 17: the year categories add more sub-series of the top 10, each an unranked answer that cost
    // a life ("paper mario", "call of duty black ops", "pokemon mystery dungeon"); the page counts them in their
    // series. Nintendo Mini Classics (keychain LCD games) put "nintendo" in the box.
    skip: [
      "Educational games in the Sonic the Hedgehog series", "Mario Party", "Mario Kart", "Compilation of Final Fantasy VII",
      "Final Fantasy Crystal Chronicles", "Fabula Nova Crystallis Final Fantasy", "Paper Mario", "Mario & Luigi",
      "New Super Mario Bros.", "Mario Artist", "Pokémon Mystery Dungeon", "Tetris: The Grand Master", "Call of Duty: Black Ops",
      "FIFA World Cup video games", "Nintendo Mini Classics",
    ],
    // Famous games that aren't franchises the page or the categories have: they say they aren't in the ranking
    // ("flappy bird" and "undertale" were "not one of the video game franchises here").
    knownNames: [
      "Flappy Bird", "Fruit Ninja", "Subway Surfers", "Undertale", "Team Fortress", "Team Fortress 2", "Cyberpunk",
      "Wordle", "Baldur's Gate", "Hogwarts Legacy", "Palworld", "Helldivers", "Black Myth: Wukong",
    ],
    // Famous franchises the category misses ("uncharted" was corrected to Uncharted Waters, "pacman" to Rayman).
    // Free-to-play series sell no copies, so no category or table here has them (coverage audit): answers, unranked.
    more: {
      Uncharted: [], "Pac-Man": ["Pacman", "Pac Man"], Fortnite: [], "League of Legends": [], Valorant: [],
      "Rocket League": [], "Fall Guys": [], "Among Us": [], "Genshin Impact": ["Genshin"], "Apex Legends": ["Apex"],
      Roblox: [], "Candy Crush": ["Candy Crush Saga"], "Space Invaders": [], "Elden Ring": [], "Dota": ["Dota 2"],
      "PUBG": ["PlayerUnknown's Battlegrounds"], "Clash of Clans": [], "Overwatch": [],
    },
    junkAliases: [
      "Kamek", "King Boo", "Boo", "Boo Diddley", "E. Gadd", "I have fury!", "Caety Sagoian", "Catey Sagoian", "Mario Clock",
      "Mario Calculator", "POW Block", "Pokemon types", "Pokémon types", "Poke Ball", "Poké Ball", "Pokedex", "Pokédex",
      "Gym Badge", "Elite Four", "Giovanni", "Steven Stone", "Noland", "Sakaki", "Arklay forest", "Raccoon Dam",
      "Caliban Cove", "Nova 6", "Urzikstan", "Russell Adler", "Lance Vance", "Wanted level", "Alex Hunter", "Piemonte Calcio",
      "L-Block", "Tetris music", "Tetrimino", "Tetromino", "Abstergo", "Precursor Genome", "Pokey",
      // Characters, enemies, places, mechanics, soundtracks and a film among the redirects (cycle 1 judge).
      "Kamek the Magikoopa", "Toadsworth", "Koopa kid", "Fire Bro", "Fire Brother", "Toad Town", "Professor E. Gadd",
      "Professor Elvin Gadd", "Lord Fawful", "FawfuI", "Cheep-Cheep", "Bob-Omb", "Bobomb", "Bomb-omb", "Dry Bones",
      "Buzzy Beetle", "Snifit", "Lumalee", "Bloober", "Ignatius Koopa", "Petey Piranha", "Petey Piranah", "Petey Pirahana",
      "Peach's Castle", "Mushroom Kingdom", "Mushroom World", "Super Mario Bros film", "SMB Film", "Mario Takes America",
      "Magikoopa", "Magikoopas", "Boss Boo", "Boomerang Bros", "Boomerang Brothers", "Boomerang Brother", "Sledge Bro",
      "Sledge Bros", "Sumo Bros.", "Ice Bros.", "Gerakobits", "Mario Villains", "Mario Bosses", "Super mario bosses",
      "Mario series enemies", "Mario characters", "Characters in Mario games", "Mario series characters",
      "Mario character list", "Mario characters list", "Super Mario Characters", "Mario Bros. characters",
      "Pokémon moves", "Pokémon move", "Pokémon natures", "Pokémon breeding", "Pokémon evolution", "Pokémon abilities",
      "Pokémon ability", "Pokémon battling", "Pokémon game mechanics", "Gym Leader", "Gym Leaders", "Pokemon Gym Leaders",
      "Gym Badges", "Pokémon Gym", "Pokémon Gyms", "Pokéball", "Giovani", "Professor Odamaki", "Yukinari Ôkido-Hakase",
      "Yukinari Ookido-Hakase", "Pokémon crime syndicates", "Pokémon Trainers", "Pokémon Trainer", "Pokemon characters",
      "Pokémon Professors", "Pokemon Professor", "Pokémon Appearances in Super Smash Bros.",
      "Biohazard 4 Original Soundtrack", "Biohazard Orchestra", "Biohazard Sound Chronicle", "Biohazard Outbreak Soundtrack",
      "Biohazard Outbreak Original Soundtrack", "Resident evil 2 soundtrack", "Resident evil outbreak soundtrack",
      "Biohazard 3 Original Soundtrack", "Biohazard 3 soundtrack", "Resident evil 3 soundtrack",
      "Biohazard Original Soundtrack Remix", "Biohazard Outbreak Origonal Soundtrack", "Biohazard 3 Origonal Soundtrack",
      "Biohazard 5 Original Soundtrack", "Resident Evil Orchestra", "Resident Evil list of books", "The Umbrella Conspiracy",
      "Arklay Forrest", "Arklay Mountains", "Raccoon City Outbreak", "Operation Bacillus Terminate", "Bio-Organic Weapon",
      "Drain Demios", "Abstergo Industries", "Creed's Assassin", "L-BIock", "Lists of Grand Theft Auto characters",
      "FIFA leagues",
      // Characters and a list article left on Mario and Resident Evil (coverage audit, Nov 17).
      "The Hammer Brothers", "Ignace Koopa", "Lawrence Koopa", "Laurence Koopa", "King Bob-Omb", "Resident Evil list of games",
      "Resident Evil Comic",
    ],
  },
  {
    id: "websites",
    category: "Entertainment",
    title: "Most-visited websites",
    noun: "websites",
    prompt: "Name the 10 most-visited websites in the world (Similarweb ranking)",
    page: "List of most-visited websites",
    tables: [0],
    name: "Website",
    value: "Similarweb",
    metric: "Similarweb rank",
    prefix: "#",
    keepOrder: true,
    lowerIsBetter: true,
    aliasCols: ["Domain"],
    // Coverage audit: only social networks and search engines were answers, so "snapchat" was corrected to
    // Stripchat and Discord, Spotify and the BBC were "not one of the websites here".
    also: [{ page: "List of social platforms with at least 100 million active users", tables: [0, 1], name: "Name" }],
    more: {
      Snapchat: ["Snap Chat"], Discord: [], Spotify: [], IMDb: [], CNN: ["cnn.com"], BBC: ["BBC News", "bbc.co.uk", "bbc.com"],
      "The New York Times": ["New York Times", "NYT", "nytimes.com"], PayPal: [], AliExpress: [], Shein: [], Quora: [],
      OnlyFans: [], "Walmart.com": ["Walmart"], DeepSeek: [], MSN: ["msn.com"], Gmail: [], Tumblr: [], "4chan": [],
      "9GAG": [], Roblox: [], Steam: [], Etsy: [], Craigslist: [], Airbnb: [], "Booking.com": ["Booking"], Tripadvisor: [],
      "Stack Overflow": [], Imgur: [], Hulu: [], "Disney+": ["Disney Plus"], "Google Maps": [], "Google Translate": [],
      "Google Drive": [], "Google Docs": [], "Yahoo Mail": [], Dropbox: [], Indeed: [], "Fox News": [], "Daily Mail": [],
      "The Guardian": ["Guardian"], "The Washington Post": ["Washington Post"], Threads: [], Perplexity: [],
      "Character.ai": ["Character AI"], "Microsoft Copilot": ["Copilot"], Wordle: [], Duolingo: [], Shopify: [],
      Zillow: [], Grok: [], "Prime Video": ["Amazon Prime Video"], "Apple Music": [], SoundCloud: [], Vimeo: [],
      Medium: [], "WordPress.com": ["WordPress"], Wix: [], Flipkart: [], Rakuten: [], "Mercado Libre": [], Zalando: [],
    },
    universeCategories: ["Social networking services", "Internet search engines"],
    // The categories also hold articles about the field ("Search engine bias", "Anchor text") and protocols.
    categoryNames: true,
    categorySkip: /^(comparison|issues|privacy|criticism|evaluation|clearinghouse)\b|\b(protocol|search engine|engine|software|framework|project|technologies|corporation|inc\.?|library|index|service|communities)$/i,
    webNames: true,
    junkAliases: [
      "The Parades", "Facebooking", "Binges", "Sonic", "X Money", "XMoney",
      "Giigke,cin", "Ghits", "Google videos", "GoogleYouTube", "Youtubing", "Facephiliac", "Mini-feed",
      "Instagram trends", "Layout from Instagram", "Do Anything Now", "Fail Whale", "Twitpocalypse",
      "Twittered revolution", "AMA", "Subreddit", "Reddit gold", "Infogami", "TikTok Review", "Timeline of WhatsApp",
      "Terabyte unlimited", "Bing Bar",
    ],
  },

  // Batch 2: geography
  {
    id: "us-states-gdp",
    category: "Geography",
    title: "US states with the largest economies",
    noun: "US states",
    prompt: "Name the 10 US states with the largest GDP (2025)",
    page: "List of U.S. states and territories by GDP",
    tables: [1],
    name: "State",
    value: "2025",
    metric: "GDP 2025 (US$ millions)",
    universe: "us-states",
    skip: ["United States", ...NOT_STATES],
    junkAliases: STATE_JUNK,
  },
  {
    id: "europe-cities",
    category: "Geography",
    title: "Largest cities in Europe",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 most populous cities in Europe (city limits)",
    page: "List of European cities by population within city limits",
    tables: [0],
    name: "City",
    value: "Official population",
    metric: "Population",
    // EU, UK and Ukrainian cities under 1 million (Lyon, Leeds, Lviv) are answers too, with their population (UK:
    // the city council area, as the main table counts Birmingham). Before CITIES, so Manchester gets its figure.
    also: [
      { page: "List of cities in the European Union by population within city limits", tables: [0], name: "City", value: "Official population" },
      { page: "List of cities in the United Kingdom", tables: [0], name: "City", value: "Population", country: "United Kingdom" },
      { page: "List of cities in Ukraine", tables: [0], name: "Name", value: 3, country: "Ukraine" },
      ...CITIES,
    ],
    universe: "capitals",
    // Europe's cities and capitals are answers; Tokyo or Mumbai costs a life as "Tokyo isn't in Europe.", not
    // "outside the top 38". Turkey's and Russia's cities count where the page lists them (Istanbul, Kazan), as the
    // page counts Europe; the rest are free (Ankara).
    region: "Europe",
    junkAliases: [
      "Immigration to Madrid", "Madrilenian cuisine", "Paris culture", "Paris agglomeration", "Washington Place, Berlin",
      "Cecchignola", "Rumeli", "Kotly, Moscow", "Kotly, Moscow Oblast", "Western Moscow", "Baku Oilfields", "Baku Today",
      "Kyiv vs. Kiev", "Kiev vs. Kyiv", "CityBerlin", "Berlin.de", "Silicon Allee", "Paris.fr", "Paris, Banks of the Seine",
      "Londonise", "Londonize", "Four bridges on three lines", "Four bridges on three support", "Cahkt-Netep6ypr",
      "Kiyeff Kiev", "Gente di roma", "Rome, Republic and Empire",
    ],
    // Real places the tables leave out, free: "salzburg" was corrected to Salisbury and "smyrna" (İzmir) to Samara
    // (data agent B, Nov 8).
    knownNames: ["Salzburg", "Smyrna", "Izmir", "İzmir"],
  },
  {
    id: "india-cities",
    category: "Geography",
    title: "Largest cities in India",
    noun: "cities",
    placesIn: "India",
    prompt: "Name the 10 most populous cities in India (city proper, 2011 census)",
    page: "List of cities in India by population",
    tables: [0],
    name: "Name",
    value: "2011",
    metric: "Population (2011 census)",
    skip: ["India"],
    // The NDMC row is the New Delhi council area; a player typing "New Delhi" means Delhi (#2). "Aurangabad" is
    // the Maharashtra city (#32, Chhatrapati Sambhajinagar since 2023; intent.ts), not Bihar's (#339).
    rename: { "New Delhi": "New Delhi Municipal Council", Aurangabad: "Aurangabad, Bihar" },
    junkAliases: [
      // Grounds, gardens, temples, markets, schools and neighbourhoods among the top 10's redirects (coverage audit,
      // Nov 8: Surat had "Baroda Rayon Corporation Ground").
      "Inderpura", "Ukaidam", "Vaheval", "Vastadevdi", "Ubhrat Beach", "Ubhrat", "Blues Adventures",
      "Rander Islam Gymkhana Ground", "Police Parade Ground", "Maganbhai Thakordas Balmukundas College Ground",
      "Baroda Rayon Corporation Ground", "Sneh Rashmi Botanical Garden", "Ambika Niketan Temple", "Gandhi Buag",
      "Gandhi Baag", "Chwok Bazar", "Navinchandra Mafatlal Garden", "Chintamani Jain Temple", "Hope Pool", "U Turn Surat",
      "Hazrat Khwaja Dana Dargah", "Raam Madhi", "Khsetrapal Temple", "Kantareshwar Mahadev Temple",
      "Ambaji- Balaji Temple", "M.T.B Arts College", "Vanita Vishram Ground",
      "Surat International Exhibition and Convention Centre", "Gandhi Smruti Bhavan", "Sardar Patel Smriti Bhavan",
      "Zampa Bazaar", "Kasturba Garden", "Jawaharlal Nehru Garden", "Althan National Park", "Bharthana National Park",
      "Shabri Dham", "Sifat International", "The Grand Bhagvati", "Sanjeev Kumar Auditorium", "Shaniwari Bazaar",
      "Sarthana", "Sarsana", "Surat City Police", "JP Narain park", "JP Park", "Jayaprakash Narayan National Park",
      "Venkatapathy Nayakudu", "Shasthri Nagar", "Kathirvedu", "Kadhirvedu", "Royapettah College", "Lady Andal",
      "Nutan Bal Shala", "Diwan ballu bhai", "Girdharnagar", "Shri Damubhai Shukla Shaikshanik Sankul",
      "Shri Damubhai Shaikshanik Sankul", "Jamia Moin-ul-Uloom Sarkare Kalan", "Dighi Hills", "Ganeshkhind",
      "Hyderabad M.Corp", "Hyderabadi", "Kolkatan", "South Kolkata", "South Calcutta", "South Kolkata, West Bengal",
      "St. Xavier's High School Loyola Hall", "Prakash Higher Secondary School", "Phss", "Prakash school",
      "Tilak Public School", "Evergreen School", "Rawat Public School", "Rajhans Balvatika",
      "Shri Navinchandra Popatlal Kapadia High School", "Lady Andal Venkatasubbarao MHSS", "Momin High School",
      "Vidyaniketan Public School", "Zydus School", "Hebron High School", "KSLTA Tennis Center",
      "Jai Prakash Narayan National Park", "Ahmedabad Monorail", "Veer Savarkar Sports Complex", "The Gateway Hotel",
      "Lords Plaza", "Hotel Ginger", "Rang Upvan Stadium", "Cold Coco", "Bataka Puri", "Surti Cuisine", "Farmas Biscuit",
      "Adajan", "Athwa", "Kolathur", "Mathikere", "Bibwewadi", "Nanded", "Pune", "Ghouse Nagar Bandlaguda", "Pune weather",
      "Western Presidency", "Kakamuchee", "Galajunkja", "Calixestra", "Dainik Vishwamitra", "Dili", "India", "Delhi",
      "Punjab", "DL", "DEL", "INDEL", "IN-DL", "Eastindians", "Delhiites",
    ],
    // A Kerala city below the table's, free: "kannur" was corrected to Kanpur (data agent B, Nov 8).
    knownNames: ["Kannur", "Cannanore"],
  },
  {
    id: "canada-cities",
    category: "Geography",
    title: "Largest cities in Canada",
    noun: "cities",
    placesIn: "Canada",
    prompt: "Name the 10 most populous cities in Canada (municipalities, 2021 census)",
    page: "List of the 100 largest municipalities in Canada by population",
    tables: [0],
    name: "Municipality",
    value: "Population (2021)",
    metric: "Population (2021 census)",
    junkAliases: [
      "Highways within Greater Toronto Area", "Toronto, ontario Part 2", "Montreal Skyline", "Team990",
      "Foothills Major Baseball Association", "Fmba", "Calgary Cardinals FMBA", "Prairie Winds Park",
      "National Capital Baseball League", "NCBL", "Antrim, Ontario", "Cedardale, Ottawa, Ontario", "Technically Beautiful",
      "18 Street, Edmonton", "159 Street, Edmonton", "18 Street NW, Edmonton", "Canada's Largest Baseball Bat",
      "Neighbourhoods of Churchill, Mississauga, Ontario", "Sommerville Manor School", "Sommerville Manor",
      "Applewood Acres", "St. Jude's Academy", "The Maples Academy", "Greater Vancouver Bridges",
      "Vancouver Christian School", "Vancouver City Centre, British Columbia", "Rowntree Montessori Schools",
      "Beverly Hills 4, Ontario", "MacNab Street Presbyterian Church", "Eastport Drive", "Pleasant Valley, Hamilton, Ontario",
    ],
    // Capitals below the top 100 (coverage audit, Nov 8): unranked, no figure. No capitals table exists ("List of
    // Canadian provincial and territorial capital cities" is no article).
    more: { Charlottetown: [], Whitehorse: [], Yellowknife: [], Iqaluit: [] },
  },
  {
    id: "china-cities",
    category: "Geography",
    title: "Largest cities in mainland China",
    noun: "cities",
    placesIn: "China",
    prompt: "Name the 10 most populous cities in mainland China (2020 census)",
    page: "List of cities in China by population",
    // Cities over a million, then the 100,000 to 1 million table: one ranking by the same 2020 census.
    tables: [2, 3],
    name: "City",
    value: "2020",
    metric: "Population (2020 census)",
    also: [{ tables: [4], name: "City" }],
    junkAliases: ["Fuxingmen Inner Street", "Fuxingmen Outer Street", "Fuxing Road", "Sichuanese teahouse", "Chien Mei village"],
    // Parts of Wuhan and Dalian by their old names, free: "hankow" was corrected to Haikou, "lushun" to Fushun (data
    // agent B, Nov 8).
    knownNames: ["Hankou", "Hankow", "Wuchang", "Hanyang", "Lüshun", "Lushun", "Lüshunkou", "Port Arthur"],
  },
  {
    id: "deserts",
    category: "Geography",
    title: "Largest deserts",
    noun: "deserts",
    placesIn: "world",
    prompt: "Name the 10 largest deserts in the world by area (polar deserts included)",
    page: "List of deserts by area",
    tables: [0],
    name: "Name",
    value: "Area(km",
    metric: "Area",
    unit: " km²",
    stripWords: /\bdesert\b/gi,
    aliases: { "Antarctic Desert": ["Antarctica", "Antarctic"], "Arctic Desert": ["Arctic"] },
    // "Arctic Desert" on Wikipedia is a WWF ecoregion of 161,400 km² (Svalbard and other islands); the list means the
    // whole Arctic polar desert.
    articles: { "Arctic Desert": "Arctic" },
    // Parts of the Great Australian Desert (#5), which already counts their area: not answers of their own.
    skip: [
      "Great Victoria Desert", "Great Sandy Desert", "Tanami Desert", "Simpson Desert", "Gibson Desert",
      "Little Sandy Desert", "Strzelecki Desert",
    ],
    junkAliases: ["Ecoregion PA1314", "Desert of the Gobi", "Arctics"],
    // Real deserts the page leaves out, free: "great salt lake desert" was read as Iran's Great Salt Desert
    // (coverage audit, Nov 8).
    knownNames: [
      "Great Salt Lake Desert", "Black Rock Desert", "Painted Desert", "Death Valley", "Negev", "Negev Desert",
      "Sinai Desert", "Libyan Desert", "Nubian Desert", "Ordos Desert", "Kara Kum",
    ],
  },
  {
    id: "city-visitors",
    category: "Geography",
    title: "Most visited cities",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 cities with the most international visitors in 2025",
    page: "List of cities by international visitors",
    tables: [0],
    name: "City",
    value: "Arrivals",
    metric: "Arrivals (millions, 2025)",
    // The page's earlier rankings give a city outside the 2025 top 10 its latest rank and figure: New York City
    // "#8 in 2023 (11.7 million)", Singapore "#5 in 2018 (18.6 million)", Mexico City from Mastercard's 2016 list.
    also: [
      { tables: [1, 2], name: "City", value: "Arrivals", dated: { rank: "Rank", scale: 1e6, unit: " million" } },
      { tables: [3], name: "City", value: "Arrivals 2018", dated: { rank: "Rank (Euromonitor)", scale: 1e6, unit: " million" } },
      {
        tables: [3],
        name: "City",
        value: "Arrivals 2016",
        dated: { rank: "Rank (Mastercard)", source: "Mastercard", scale: 1e6, unit: " million" },
      },
      ...CITIES,
    ],
    universe: "capitals",
    junkAliases: [
      "SJK Lai Meng", "K.L.C.C.", "Al memzar", "Guzelbag Mahallesi", "Kaleici",
      "Krungthepmahanakornamornratanakosinmahintarayutth", "Noble",
    ],
  },
  {
    id: "national-parks",
    category: "Geography",
    title: "Most visited US national parks",
    noun: "national parks",
    placesIn: "United States",
    prompt: "Name the 10 most visited US national parks in 2025",
    page: "List of national parks of the United States",
    tables: [0],
    name: "Name",
    value: "Recreation visitors",
    metric: "Visitors (2025)",
    stripWords: /\b(national park)\b/gi,
    junkAliases: [
      "Yellowstone Act", "Yellowstone History", "Thunder Hole", "Schoodic Scenic Byway", "Acadia National Park Act of 1919",
      "Gray Wolf Pass", "Graywolf Pass", "Daniel J. Evans Wilderness", "Glacier National Park Act of 1914",
      "Disappearing Glaciers in Glacier National Park", "Crown of the Continent Ecosystem",
      "Establishment of Grand Teton National Park", "Clark",
    ],
    // Park Service sites that aren't national parks: free, but real names, not junk ("statue of liberty" read as
    // junk, coverage audit, Nov 8).
    knownNames: [
      "Statue of Liberty", "Mount Rushmore", "Blue Ridge Parkway", "Golden Gate National Recreation Area", "Golden Gate",
      "Lincoln Memorial", "Washington Monument", "Independence Hall", "Liberty Bell", "Alcatraz", "Muir Woods",
      "Devils Tower", "Lake Mead", "Cape Cod National Seashore", "Natchez Trace Parkway", "Gettysburg",
    ],
  },
  {
    id: "empires",
    category: "Culture",
    title: "Largest empires in history",
    noun: "empires",
    prompt: "Name the 10 largest empires in history by maximum land area",
    page: "List of largest empires",
    tables: [0],
    name: "Empire",
    value: "Million km",
    metric: "Land area (million km²)",
    stripWords: /\b(empire|dynasty|caliphate|colonial|second|first)\b/gi,
    aliases: { "Second French colonial empire": ["French Empire", "French colonial empire"] },
    // Two Xiongnu rows: the smaller is the western state; "Xiongnu" means the empire (intent.ts).
    rename: { Xiongnu: "Western Xiongnu" },
    // Coverage audit: the Soviet Union, a common guess, is only in the page's table of each era's largest state, not
    // ranked as an empire: an answer with that figure, saying it isn't ranked. Nazi Germany has none on the page.
    also: [
      {
        tables: [2],
        name: "Empire",
        value: "Million km",
        where: { col: "Empire", match: /^Soviet Union$/ },
        dated: { source: "not ranked here", unit: " million km²", perYear: { col: "Approximate period" } },
      },
    ],
    more: { "Nazi Germany": ["Third Reich", "Greater German Reich"] },
    junkAliases: ["Empire", "British occupation", "British Asia"],
    // Missed guesses, Nov 18: "chinese" found nothing. The dynasties and states of China's history (conquest dynasties
    // included, as "Dynasties of China" counts them; not the steppe states or the Northern Yuan in Mongolia), so
    // "chinese" or "china" offers the most prominent few: Qing, Yuan, Ming and Eastern Han, then the next.
    countries: {
      China: [
        "Qing dynasty", "Yuan dynasty", "Eastern Han dynasty", "Ming dynasty", "Western Han dynasty", "Tang dynasty",
        "Xin dynasty", "Northern Song dynasty", "Western Jin dynasty", "Sui dynasty", "Eastern Jin dynasty",
        "Liao dynasty", "Later Zhao", "Jin dynasty", "Qin dynasty", "Southern Song dynasty", "Cao Wei", "Former Qin",
        "Former Zhao", "Liu Song dynasty", "Northern Wei", "Eastern Wu", "Northern Qi", "Northern Zhou",
        "Liang dynasty", "Shang dynasty", "Shu Han", "Western Xia", "Chu", "Zhou dynasty", "Xia dynasty",
        "Eastern Zhou",
      ],
    },
  },
  {
    id: "moons",
    category: "Science",
    title: "Largest moons",
    noun: "moons",
    placesIn: "planets",
    prompt: "Name the 10 largest moons in the Solar System by radius",
    page: "List of natural satellites",
    tables: [4],
    name: "Name",
    value: "Mean radius",
    metric: "Mean radius",
    unit: " km",
    aliases: { Moon: ["Luna", "Earth's moon"] },
    junkAliases: [
      "Selenology", "Selenologist", "Lunar Science", "Lunar mass", "Moon mass", "Lunar radius", "Moon radius",
      "Moon distance from earth", "Moon in literature", "Moon in culture", "Earth and moon", "Earth-Moon system",
      "Terran System", "Lunar humanization", "Andvari", "Cantaloupe terrain", "Calphurnia", "Lear", "Titan exploration",
      "Ganymede's magnetosphere", "Magnetosphere of Ganymede", "Ganymede magnetic field",
    ],
  },
  {
    id: "museums",
    category: "Culture",
    title: "Most visited museums",
    noun: "museums",
    placesIn: "world",
    prompt: "Name the 10 most visited museums in the world (latest annual figures)",
    page: "List of most-visited museums",
    tables: [0],
    name: "Name",
    value: "Visitors",
    metric: "Visitors per year",
    // Not the Paris galleries category: commercial galleries with no visitor figures.
    universeCategories: ["Museums in London", "Museums in New York City"],
    // Coverage audit: "palace museum" was corrected to Taipei's National Palace Museum (#46). The source leaves
    // palaces out on purpose (Beijing's Palace Museum, Versailles): answers, unranked, with no figure here.
    more: {
      "Palace Museum": ["Forbidden City", "Palace Museum Beijing", "Beijing Palace Museum"],
      "Palace of Versailles": ["Versailles", "Chateau de Versailles"],
    },
    junkAliases: [
      "Suzanne Brenner", "Sloane library", "British Museum Publications", "The British Museum Press",
      "Www.britishmuseum.org", "Sainsbury African Galleries", "Carre gallery", "Salle des etats", "National 9", "11 Museum",
    ],
  },

  // Batch 2: business
  {
    id: "market-cap-peak",
    category: "Business",
    title: "Most valuable companies ever",
    noun: "companies",
    prompt: "Name the 10 companies with the highest market value ever reached (peak, nominal US$)",
    page: "List of public corporations by market capitalization",
    tables: [0],
    name: "Company",
    value: "Nominal",
    metric: "Peak market cap (US$ billions)",
    // The page's quarterly top 10s (2006-2026, US$ millions, the figure in the name cell) and yearly ones
    // (2000-2005) give a company outside the peak ranking its latest place: "ExxonMobil: #8 in Q4 2022 ($454
    // billion)". That is the market value then, labelled with when, not a peak.
    also: [
      ...[8, 6, 4, 2].map((c, i) => ({
        tables: range(1, 21),
        name: c,
        dated: { rank: "Rank", label: `Q${4 - i} {year}`, figureInName: true, scale: 1e3, prefix: "$", unit: " billion" },
        skip: MARKET_CAP_SKIP,
      })),
      {
        tables: range(22, 27),
        name: "Name",
        value: "Market value",
        dated: { rank: "Rank", scale: 1e3, prefix: "$", unit: " billion" },
        skip: MARKET_CAP_SKIP,
        rename: { "Intel Corporation": "Intel" },
      },
      { page: "List of largest companies by revenue", tables: [0], name: "Name" },
    ],
    // Junk among the redirects: COMPANY_JUNK in scripts/aliases.ts, shared by every company list.
    webNames: true,
    // Companies the page never ranked, free but real names ("asml" read as junk, coverage audit, Nov 8). The Dutch
    // East India Company, the usual trivia answer, has no market value on record.
    knownNames: [
      "ASML", "ASML Holding", "Dutch East India Company", "VOC",
      // Coverage audit (Nov 17): these read as "not one of the companies here": a public company the page doesn't
      // rank, the old trivia answers, and private companies (no market value).
      "Palantir", "Palantir Technologies", "East India Company", "Standard Oil", "xAI", "Anthropic", "ByteDance",
    ],
    // "taiwan semi" found nothing (coverage audit, Nov 17).
    aliases: { TSMC: ["Taiwan Semi"] },
  },
  {
    id: "banks",
    category: "Business",
    title: "Largest banks",
    noun: "banks",
    prompt: "Name the 10 largest banks in the world by total assets",
    page: "List of largest banks",
    tables: [0],
    name: "Bank name",
    value: "Total assets",
    metric: "Total assets (US$ billions)",
    also: [{ tables: [2], name: "Bank name" }],
    junkAliases: [
      "The Bank of East Asia", "Erica", "Blue chip investor", "Bank of opportunity", "Quick Business Deposit",
      "Global Service Centres", "Global Service Centre", "Orchard Bank", "Alphonse Pinard", ".bnpparibas", "Uni-Éditions",
      "Lukas Bank", "Index Bank", "Project Solidgold", "Beacon Group", "Collegiate Funding Services",
      "EMC Mortgage Corporation", "ICBC.com.cn", "ICBC Leasing",
      ...["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"].map((n) => `BAC Capital Trust ${n}`),
    ],
    // BNY's own name until 2007 (validate.ts `nounPlaceAliases` reads it as the category and a place).
    aliases: { BNY: ["Bank of New York"] },
  },
  {
    id: "hedge-funds",
    category: "Business",
    title: "Largest hedge fund firms by assets",
    noun: "hedge fund firms",
    // Pensions & Investments counts only assets in hedge fund strategies: BlackRock and PIMCO are #18 and #17.
    prompt: "Name the 10 hedge fund firms with the most hedge fund assets (June 2025)",
    page: "List of hedge funds",
    tables: [0],
    name: "Firm",
    value: "AUM",
    metric: "Hedge fund assets (US$ millions)",
    dataAsOf: "June 2025",
    rename: {
      "Millennium Management, LLC": "Millennium Management",
      "Citadel LLC": "Citadel",
      "AQR Capital": "AQR Capital Management",
      "Pacific Investment Management Co.": "PIMCO",
      "Wellington Management Group": "Wellington Management",
    },
    aliases: {
      "Bridgewater Associates": ["Bridgewater"],
      "Millennium Management": ["Millennium", "Millennium Management LLC"],
      "Elliott Investment Management": ["Elliott Management", "Elliott", "Elliott Associates", "Elliott Management Corporation"],
      Citadel: ["Citadel LLC", "Citadel Investment Group", "Citadel Advisors"],
      // GLG and AHL have been Man Group's since 2010 and 1989: the parent, not a firm of their own.
      "Man Group": ["Man Group plc", "Man AHL", "Man GLG", "GLG", "GLG Partners", "AHL"],
      "D. E. Shaw & Co.": ["DE Shaw", "D. E. Shaw", "D.E. Shaw", "DE Shaw & Co", "D. E. Shaw Group"],
      "AQR Capital Management": ["AQR", "AQR Capital"],
      "Two Sigma": ["Two Sigma Investments", "2 Sigma"],
      // The natural reading on a hedge fund list: Goldman's hedge fund arm.
      "Goldman Sachs Asset Management": ["Goldman Sachs", "Goldman", "GSAM"],
      "Renaissance Technologies": ["RenTech", "Ren Tech", "Renaissance", "Renaissance Tech", "Medallion Fund", "Medallion", "Renaissance Medallion"],
      PIMCO: ["Pacific Investment Management Company", "Pacific Investment Management"],
      "Wellington Management": ["Wellington Management Company", "Wellington Management Group"],
      "Davidson Kempner Capital Management": ["Davidson Kempner"],
      "Capula Investment Management": ["Capula"],
      "GoldenTree Asset Management": ["GoldenTree"],
      Ruffer: ["Ruffer Investment Company", "Ruffer LLP"],
      "D1 Capital Partners": ["D1 Capital", "D1"],
    },
    // "Man Group" without "Group" is the word. Citadel Securities is a market maker of its own (a free guess), and
    // the other redirects are a co-founder, a venture arm and a fraternity.
    junkAliases: ["Man", "Citadel Securities LLC", "John M. Liew", "Two Sigma Ventures", "Two Sigma Pi"],
    more: HEDGE_FUND_FIRMS,
    noFigures: "the page lists its other notable firms without their assets",
    knownNames: NOT_HEDGE_FUNDS,
  },
  {
    id: "richest-people",
    category: "Business",
    title: "Richest people",
    noun: "people",
    prompt: "Name the 10 richest people in the world (Forbes 2026 list)",
    page: "The World's Billionaires",
    tables: [38],
    name: "Name",
    value: "Net worth",
    metric: "Net worth (US$)",
    people: true,
    // Earlier years' top 10s, latest first (a name is spelled as its latest table spells it); each person shows
    // their last appearance ("Bill Gates: #7 in 2024 ($128 billion)"). Forbes and Bloomberg publish no world ranks
    // past #10 on Wikipedia, so near misses take a newer figure from their country's ranking when it has one
    // ("Michael Dell: #10 in the US, 2025 ($129 billion)"): the newest year wins, the world ranking a tie. People
    // who have died are free, not a costly miss ("karl" was Karl Albrecht), and so are families: the list ranks
    // people ("walton family" offers the three Waltons, intent.ts).
    also: [
      {
        tables: range(1, 37).reverse(),
        name: "Name",
        value: "Net worth",
        dated: { rank: "No." },
        skip: [...DECEASED_BILLIONAIRES, ...BILLIONAIRE_FAMILIES, "Steven Ballmer"],
      },
      // "According to Forbes, as of December 2025, the 25 wealthiest people in the United States".
      {
        page: "List of Americans by net worth",
        tables: [0],
        name: "Name",
        value: "Net worth",
        dated: { rank: "Rank", label: "the US, 2025", prefix: "$", unit: " billion" },
        skip: DECEASED_BILLIONAIRES,
      },
      // "India's richest people as per their net worth published by the Forbes (April 2024)".
      {
        page: "List of Indians by net worth",
        tables: [0],
        name: "Name",
        value: "Net worth",
        dated: { rank: "Rank", label: "India, 2024", prefix: "$" },
        skip: DECEASED_BILLIONAIRES,
      },
      // The 2023 Forbes list for France.
      {
        page: "List of French billionaires by net worth",
        tables: [0],
        name: "Name",
        value: "Net worth",
        dated: { rank: "Ranking in France", label: "France, 2023", prefix: "$" },
        skip: DECEASED_BILLIONAIRES,
        rename: { "Jacques Saadé, jr.": "Jacques Saadé Jr." },
      },
      // Coverage audit: Jack Ma, Ma Huateng and Zhong Shanshan were "not one of the people here". The 2022 Forbes
      // list for China gives each one's world rank that year (its W# column).
      {
        page: "List of Chinese by net worth",
        tables: [0],
        name: "Name",
        value: "Net worth",
        dated: { rank: "W#", label: "2022", prefix: "$", unit: " billion" },
        skip: DECEASED_BILLIONAIRES,
      },
      {
        page: "List of Japanese by net worth",
        tables: [0],
        name: "Name",
        value: "Net Worth",
        dated: { rank: "#", label: "Japan, 2022", prefix: "$" },
        skip: DECEASED_BILLIONAIRES,
      },
    ],
    // The famous living billionaires a casual player names first, on no table here (coverage audit): answers,
    // unranked, with a figure where a country's ranking above has one.
    more: {
      "Donald Trump": ["Trump"], "Oprah Winfrey": ["Oprah"], "Taylor Swift": [], "Jay-Z": ["Jay Z"],
      "Kim Kardashian": [], "Michael Jordan": [], "Phil Knight": [], "MacKenzie Scott": [], "George Soros": ["Soros"],
      "Peter Thiel": ["Thiel"], "Mark Cuban": ["Cuban"], "Rupert Murdoch": ["Murdoch"], Rihanna: [],
      "Steven Spielberg": ["Spielberg"], "George Lucas": [], "Tyler Perry": [], "Magic Johnson": [],
      "Changpeng Zhao": ["CZ"], "Richard Branson": ["Branson"], "Jack Dorsey": [], "Evan Spiegel": [],
    },
    dataAsOf: "2026",
    // Relatives, organizations and jokes among the redirects to the top 10.
    junkAliases: [
      "Gloria Page", "Lucinda Southworth", "Lucy Southworth", "Lucy Page", "Lucinda Page", "Michael Brin",
      "Maxima Chan", "Max Zuckerberg", "Maxima Zuckerberg", "Maxima Chan Zuckerberg", "August Zuckerberg",
      "Chen Mingyu", "Melanie Craft", "Melanie Ellison", "Melanie Ellison Craft", "Lori Huang", "Astrid Buffett",
      "Astrid Menks", "Astrid Menks Buffett", "Flora Oretaga", "Founder of SpaceX", "Elon Musk advisors",
      "Zuckerberg hearing", "Strider Sekhar", "Comet Azure", "Blastar", "RIP Harambe", "Nash Holdings",
      "Bezos Earth Fund", "No thank you, Mr. Pecker", "The Brin Wojcicki Foundation", "Global Support and Development",
      "Philanthopy of Warren Buffett", "Don’t doubt yer vibe", "Don’t Doubt ur Vibe", "First Lady Elonia Musk",
      "First Lady Elonia", "Elonia Musk", "Toddler ceo", "Arnault family",
    ],
  },
  // Batch 3
  {
    id: "oil-production",
    category: "Business",
    title: "Countries producing the most oil",
    noun: "countries",
    prompt: "Name the 10 countries that produce the most crude oil (January 2026)",
    page: "List of countries by oil production",
    tables: [0],
    name: "Country",
    value: "Crude oil",
    metric: "Thousand barrels per day",
    universe: "countries",
    rename: { Congo: "Republic of the Congo" },
  },
  {
    id: "nobel-countries",
    category: "Culture",
    title: "Countries with the most Nobel laureates",
    noun: "countries",
    prompt: "Name the 10 countries with the most Nobel laureates",
    page: "List of countries by Nobel laureates",
    tables: [0],
    name: "Country",
    value: "Number of Nobel",
    metric: "Nobel laureates",
    universe: "countries",
    junkAliases: ["Swedish sin", "Folkland"],
    // The table's "1–6" counts laureates by several definitions; the list ranks by the low end, so it shows that.
    overrides: { Taiwan: { value: "1", source: "the table's 1–6, at its low end" } },
  },
  {
    id: "military-spending",
    category: "Geography",
    title: "Countries with the biggest military budgets",
    noun: "countries",
    prompt: "Name the 10 countries with the highest military spending",
    page: "List of countries by military expenditures",
    tables: [0],
    name: "Country",
    value: "Spending",
    metric: "Spending (US$ billions)",
    // The share-of-GDP table gives spending for countries the top 40 leaves out (Oman, Azerbaijan).
    also: [{ tables: [2], name: "Country", value: "Military spending" }],
    universe: "countries",
    junkAliases: [
      "Project Meridian", "United States military ranks", "US military branches", "Customs and etiquette in the services",
      "Prince Pickles", "Russian Foreign Legion", "Muscovian army", "Swedish sin",
    ],
  },
  {
    id: "co2-emissions",
    category: "Geography",
    title: "Countries emitting the most CO2",
    noun: "countries",
    prompt: "Name the 10 countries with the highest fossil CO2 emissions (2023)",
    page: "List of countries by carbon dioxide emissions",
    tables: [0],
    name: "Location",
    value: "2023",
    metric: "Million tonnes CO2 (2023)",
    skip: ["European Union post-Brexit", "European Union", "International Shipping", "International Aviation"],
    universe: "countries",
    junkAliases: ["Swedish sin"],
  },
  {
    id: "gdp-per-capita",
    category: "Geography",
    title: "Richest countries per person",
    noun: "countries",
    prompt: "Name the 10 countries with the highest GDP per capita (nominal, IMF 2026)",
    page: "List of countries by GDP (nominal) per capita",
    tables: [0],
    name: "Country/Territory",
    value: "IMF",
    metric: "GDP per capita (US$)",
    universe: "countries",
    // Coverage audit: Monaco, Bermuda and the other rows with no IMF figure were free, but Monaco is the guess
    // everyone makes. They are answers now, showing the World Bank's figure (its year, if the cell gives one).
    also: [
      { tables: [0], name: "Country/Territory", value: "World Bank", where: { col: "World Bank", match: /\(\d{4}\)/ }, dated: { source: "World Bank", perYear: { col: "World Bank" } } },
      { tables: [0], name: "Country/Territory", value: "World Bank", where: { col: "World Bank", match: /^[\d,.]+$/ }, dated: { label: "2025", source: "World Bank" } },
    ],
    // An event and a motto among the redirects.
    junkAliases: ["Liberation from the Alberoni Occupation", "Mother Colony of the West Indies"],
  },
  {
    id: "population-density",
    category: "Geography",
    title: "Densest countries and territories",
    noun: "countries and territories",
    prompt: "Name the 10 most densely populated countries and territories",
    page: "List of countries and dependencies by population density",
    tables: [0],
    name: "Location",
    value: "Density",
    metric: "People per km²",
    universe: "countries",
    junkAliases: [
      "France–Monaco border", "Monaco–France border", "Fort-Hercule", "Monegasque culture", "Monegasque geography",
      "HUB in a Singapore context", "Gibraltar Health Authority", "Gibraltar Group Practice Medical Scheme",
      "Vatican City culture", "Vatican City cuisine", "Vatican citizenship", "Roman Catholicism in Rome",
      "St. Joseph's Fountain", "Fushifarurah", "Iru fushi", "Irufushi",
    ],
  },
  {
    id: "broadway",
    category: "Entertainment",
    title: "Longest-running Broadway shows",
    noun: "Broadway shows",
    prompt: "Name the 10 longest-running Broadway shows by number of performances",
    page: "List of the longest-running Broadway shows",
    tables: [0],
    name: "Title",
    value: "Performances",
    metric: "Performances",
    works: true,
    // Single productions, and a song title two shows share.
    // Single productions, songs and characters (typing "Wonderful" or "Mother" is not naming the show).
    junkAliases: [
      "Chicago The Musical Bangalore", "Phantom — The Las Vegas Spectacular", "Hello!", "Masquerade", "Hannibal",
      "Think of Me", "Angel of Music", "Prima Donna", "Il muto", "Wishing You Were Somehow Here Again", "Mr. Cellophane",
      "We Both Reached for the Gun", "The Morning Report", "Chow Down", "One by One", "Thank Goodness", "Wonderful",
      "A Sentimental Man", "What Is This Feeling?", "Dancing Through Life", "I'm Not That Girl", "Dear Old Shiz",
      "No One Mourns the Wicked", "Angel Reda", "Cassandra", "Coricopat", "Griddlebone", "Heaviside Layer",
      "Red and Black", "Mother", "Tits and Ass", "At The Ballet", "Gimme the Ball", "The Music and the Mirror",
      "You and Me", "Elder Price", "Elder Cunningham", "Kalokairi", "Hasa Diga Eebowai", "I Believe", "Turn It Off",
      "Two by Two", "All American Prophet", "Man Up", "Baptize Me", "Tomorrow Is a Latter Day",
    ],
  },
  {
    id: "manga",
    category: "Entertainment",
    title: "Best-selling manga",
    noun: "manga series",
    prompt: "Name the 10 best-selling manga series of all time",
    page: "List of best-selling manga",
    tables: [0, 1, 2, 3],
    name: "Manga series",
    value: "sales",
    metric: "Copies sold (volumes)",
    works: true,
    junkAliases: [
      "Naruto geography", "Naruto summons", "Naruto jutsu", "Naruto films", "Naruto's World", "Narutonic",
      "Naruto Collectible Card Game", "Naruto card game", "Naruto CCG", "One Piece Party", "One Piece Premier Show",
      "One Piece Anime Guide", "One Piece Collectible Card Game", "One Piece card game", "Song of Doraemon 2",
      "Doraemon Theme", "Doraemon 3D Short Movies", "Doraemon 3D Short",
    ],
  },
  {
    id: "nba-assists",
    category: "Sports",
    title: "NBA career assists leaders",
    noun: "NBA players",
    prompt: "Name the 10 NBA players with the most career assists (regular season)",
    page: "List of National Basketball Association career assists leaders",
    tables: [1],
    name: "Player",
    value: "Total assists",
    metric: "Assists",
    people: true,
    also: [
      { page: "List of National Basketball Association career scoring leaders", tables: [1], name: "Player" },
      { page: "List of National Basketball Association career rebounding leaders", tables: [1], name: "Player" },
    ],
    universeCategories: ["NBA All-Stars"],
    junkAliases: [
      "Khelcey Barrs III", "Khelcey Barrs", "Honor the Gift", "The Announcement", "Magic Johnson Entertainment",
      "Gloria James", "Bronny's dad", "LeBron's son", "Bronny James Sr.", "Natalia Diamante Bryant", "Kobe bryant philanthropy",
      "Mamba Sports Academy", "Exel",
    ],
  },
  {
    id: "nba-rebounds",
    category: "Sports",
    title: "NBA career rebounding leaders",
    noun: "NBA players",
    prompt: "Name the 10 NBA players with the most career rebounds (regular season)",
    page: "List of National Basketball Association career rebounding leaders",
    tables: [1],
    name: "Player",
    value: "Total rebounds",
    metric: "Rebounds",
    people: true,
    also: [
      { page: "List of National Basketball Association career scoring leaders", tables: [1], name: "Player" },
      { page: "List of National Basketball Association career assists leaders", tables: [1], name: "Player" },
    ],
    universeCategories: ["NBA All-Stars"],
    junkAliases: ["Royce Reed", "Dwightmare", "Russell rule", "Bill Russell's rule", "Rim Duncan"],
  },
  {
    id: "nhl-points",
    category: "Sports",
    title: "NHL career points leaders",
    noun: "NHL players",
    prompt: "Name the 10 NHL players with the most career points (regular season)",
    page: "List of NHL players with 1,000 points",
    tables: [0],
    name: 2,
    value: "Pts",
    metric: "Points",
    people: true,
    also: [{ tables: [1, 2], name: "Player", value: "Pts" }, { page: "List of NHL players with 500 goals", tables: [0], name: 2 }],
    universeCategories: ["Hockey Hall of Fame inductees"],
    // Stars below 1,000 points a player names ("eichel" was corrected to Michel Goulet).
    more: { "Auston Matthews": ["Matthews"], "Jack Eichel": ["Eichel"], "Connor McDavid": ["McDavid"] },
    junkAliases: [
      "Trevor Gretzky", "Troy Crosby", "Missus Hockey", "The Howe Family", "Gretzky's Office", "The Trade", "Gretzky trade",
      "Wayne Gretzky Award", "Ovechkin's office", "@ovi8", "Snovechkin", "Cindy Crosby", "Sidney Cry baby", "Sidney Crybaby",
    ],
  },
  {
    id: "mlb-hits",
    category: "Sports",
    title: "MLB career hits leaders",
    noun: "MLB players",
    prompt: "Name the 10 MLB players with the most career hits",
    page: "List of Major League Baseball career hits leaders",
    tables: [1, 2, 3, 4],
    name: "Player",
    value: "Hits",
    metric: "Hits",
    people: true,
    also: [{ page: "List of Major League Baseball career home run leaders", tables: [1, 2, 3, 4], name: "Player" }],
    universeCategories: ["National Baseball Hall of Fame inductees"],
    // Famous unranked hitters (likely.ts) take their career hits from their infoboxes.
    values: { kind: "mlb-hits", below: "last" },
    junkAliases: [
      "Stan Musial Lifetime Achievement Award", "RE2PECT", "Isabella Pujols", "Cynthia Scurtis", "Boli",
      "Barry Bonds 714th home run", "D.Jeter",
    ],
  },
  {
    id: "us-metros",
    category: "Geography",
    title: "Largest US metro areas",
    noun: "metro areas",
    placesIn: "United States",
    prompt: "Name the 10 most populous metropolitan areas in the United States (2025 estimates)",
    page: "Metropolitan statistical area",
    tables: [0],
    name: "Metropolitan statistical area",
    value: "2025",
    metric: "Population (2025 est.)",
    nameFromText: true,
    nameStrip: /,\s*[A-Z]{2}(-[A-Z]{2})*,?\s+MSA$/,
    // "Manhattan" is New York (intent.ts); the Kansas metro (#295) goes by its state.
    rename: { Manhattan: "Manhattan, Kansas" },
  },
  {
    id: "capitals",
    category: "Geography",
    title: "Most populous capital cities",
    noun: "capital cities",
    placesIn: "world",
    prompt: "Name the 10 most populous national capitals (city proper)",
    page: "List of national capitals by population",
    tables: [0],
    name: "Capital",
    value: "Population",
    metric: "Population",
    // Only capitals are answers: Istanbul, Lagos or Sydney is free ("not one of the capital cities here"), not a
    // life. New Delhi stays as the table has it (the New Delhi council area, 249,998), so "delhi" ranks #148.
    universe: "capitals",
    // Hong Kong is no national capital; its "City of Victoria" in the capitals universe isn't either, nor is
    // Tristan da Cunha's village ("edinburgh" was corrected to it, coverage audit, Nov 8).
    skip: ["Hong Kong", "City of Victoria", "Edinburgh of the Seven Seas"],
    // Capitals the table's one-per-country leaves out: Bolivia's seat of government, and South Africa's legislative
    // and judicial capitals (coverage audit, Nov 8: "la paz" was corrected to Equatorial Guinea's Ciudad de la Paz).
    // Answers like the universe's other second capitals (Colombo, Malabo), with no figure.
    more: { "La Paz": ["La Paz, Bolivia"], "Cape Town": [], Bloemfontein: [] },
    // The capitals universe spells these cities its own way: the same city, not a second (unranked) answer.
    aliases: { Ulaanbaatar: ["Ulan Bator"], "Luxembourg City": ["Luxembourg"], "Djibouti City": ["Djibouti"], Tarawa: ["South Tarawa"] },
    // The table still has the 2011 census.
    overrides: { Dhaka: { value: "10,278,882", source: "Dhaka's article, 2022 census (city)" } },
    junkAliases: [
      "Fuxingmen Inner Street", "Fuxingmen Outer Street", "Fuxing Road, Beijing", "Tokyo Plain", "Jūjō, Tokyo",
      "Tokyo in pop culture", "Kotly, Moscow", "Kotly, Moscow Oblast", "Western Moscow", "Abdeen", "Cairo in the middle ages",
      "Sangwon Middle School", "Five Grand Palaces of Joseon-Dynasty Seoul", "Five Grand Palaces", "Seoul castle",
      "South Seoul", "North Seoul", "Mexican Federal District Transit System", "Londonise", "Londonize", "Baku Oilfields",
      ...CAPITAL_OF,
    ],
    // Vietnam's biggest city is no capital, free: "ho chi minh" read as "not one of the capital cities" (coverage
    // audit, Nov 17), where Saigon already said it isn't in the ranking.
    knownNames: ["Ho Chi Minh City", "Ho Chi Minh"],
  },
  {
    id: "brazil-cities",
    category: "Geography",
    title: "Largest cities in Brazil",
    noun: "cities",
    placesIn: "Brazil",
    prompt: "Name the 10 most populous cities in Brazil (2025 estimates)",
    page: "List of cities in Brazil by population",
    tables: [1],
    name: "Municipality",
    value: "2025",
    metric: "Population (2025 est.)",
    junkAliases: [
      "Fazenda Botafogo", "Fazenda Botafogo, Rio de Janeiro", "Boca do Mato", "Boca do Mato, Rio de Janeiro",
      "Consolação, Rio de Janeiro", "Dadur", "Dadur, Rio de Janeiro", "Distrito Industrial", "Distrito Industrial rio de janeiro",
      "Rio Grande, Rio de Janeiro", "Terreirão do Rio Bonito", "Faz Quem Quer", "Higienopolis",
      "São Paulo International Transport Industry Show", "Vista Alegre", "Vista Alegre, Belo Horizonte",
      "Vista Alegre, Mina Gerais", "Feirinha do largo da ordem", "Rua XV de Novembro", "Curitiba Master Plan",
      "Rua das Flores", "The Flower Street", "Escola Americana do Recife", "Rua da Aurora", "Recife cuisine",
      "Praia do Futuro", "Brasília, Taguatinga", "Lugar de Barra do Rio Negro",
    ],
  },
  {
    id: "us-box-office",
    category: "Entertainment",
    title: "Highest-grossing films in the US",
    noun: "films",
    prompt: "Name the 10 highest-grossing films at the US and Canadian box office (not adjusted)",
    page: "List of highest-grossing films in the United States and Canada",
    tables: [0],
    name: "Title",
    value: "Lifetime gross",
    metric: "US box office (US$)",
    works: true,
    also: [
      { tables: [1], name: "Title" },
      { page: "List of highest-grossing films", tables: [0, 1, 2, 3], name: "Title" },
      { page: "List of highest-grossing animated films", tables: [0, 3], name: "Title" },
    ],
    junkAliases: [
      "Part 2", "Avatar IV", "Inside Out 3", "Frozen IIII", "Jikŋon 2", "Star Wars 10", "Last Skywalker", "Top Gun 3",
      "Untitled third Top Gun film", "The Lion King 4", "The Super Mario Bros. Movie 3", "Zootopia Three",
      "Deadpool & Friend", "Titanic DVD releases", "Titanic DVD Release", "Titanic DVD", "Titanic VHS", "Titanic 5 Disc",
      "Titanic Blu-ray", "Spider-Man 3", "Titanic 4 Disc", "Titanic 5-disc Deluxe Limited Edition",
      "Titanic Special Edition DVD", "Titanic Five Disc Deluxe Limited Edition",
      // Infinity War's redirect reads as "war" without its symbol (validate.ts `symbolAliases`; from the next rebuild).
      "∞ War",
    ],
    // The US and UK titles of one film.
    skip: ["Harry Potter and the Philosopher's Stone"],
  },
  {
    id: "spotify-artists",
    category: "Entertainment",
    title: "Artists with the most monthly Spotify listeners",
    noun: "artists",
    prompt: "Name the 10 artists with the most monthly listeners on Spotify",
    page: "List of most-streamed artists on Spotify",
    tables: [4],
    name: "Artist",
    value: "Monthly listeners",
    metric: "Monthly listeners (millions)",
    people: true,
    also: [
      { tables: [5], name: "Artist" },
      { page: "List of best-selling music artists", tables: [0, 1, 2, 3, 4, 5], name: "Artist" },
      // Coverage audit: Sabrina Carpenter, Morgan Wallen, Rosé and Avicii were "not one of the artists here". The
      // page's yearly top fives and monthly number ones widen it.
      ...range(1, 5).map((c) => ({ tables: [0], name: c })),
      ...range(1, 12).map((c) => ({ tables: [6], name: c })),
    ],
    more: SPOTIFY_MORE,
    junkAliases: [
      "Starboy", "King Of The Fall", "We're Alone Together", "Monologue Song", "Lady Gaga as a gay icon",
      "Lady Gaga as gay icon", "Coldplay.com", "Pectoralz", "Los Unidades", "Big Fat Noises", "Shakira Bio",
      "Shakira ft. Wyclef Jean", "Shakira & Alejandro Sanz", "Gypsy Love", "Killa on the Run", "The Hooligans", "Hottest Heart",
      "Insane", "Dolly", "Meow", "Purr", "The Embassy", "Track 5",
    ],
  },
  {
    id: "ballon-dor-countries",
    category: "Sports",
    title: "Countries with the most Ballon d'Or wins",
    noun: "countries",
    prompt: "Name the 10 countries whose players have won the most Ballon d'Or awards",
    page: "Ballon d'Or",
    tables: [3],
    name: "Country",
    value: "Wins",
    metric: "Ballon d'Or wins",
    noFigures: "every other country has no Ballon d'Or",
    universe: "countries",
    // Yashin's win counts for the Soviet Union; "Russia" is half right, so it is free rather than a costly miss. The
    // United Kingdom has no team: its name offers the home nations with winners (intent.ts).
    skip: ["Russia", "United Kingdom"],
  },
  {
    id: "island-countries",
    category: "Geography",
    title: "Countries with the most islands",
    noun: "countries",
    prompt: "Name the 10 countries with the most islands",
    page: "List of countries by number of islands",
    tables: [0],
    name: "Country",
    value: "No. ofislands",
    metric: "Islands",
    universe: "countries",
    // Parts of the United Kingdom and China, which the table counts again.
    skip: ["Scotland", "Hong Kong"],
  },
  {
    id: "expensive-films",
    category: "Entertainment",
    title: "Most expensive films",
    noun: "films",
    prompt: "Name the 10 most expensive films ever made (estimated cost, not adjusted)",
    page: "List of most expensive films",
    tables: [0],
    name: "Title",
    value: "Cost",
    metric: "Estimated budget (US$)",
    works: true,
    unit: " million",
    // The ranking lists budgets over $200 million; the inflation table's nominal column has the rest (Titanic).
    also: [
      { tables: [2], name: "Title", value: "Nominal" },
      // Each era's record holder with its nominal cost (Ben-Hur, Gone with the Wind, Terminator 2).
      { tables: [3], name: "Production", value: "Cost" },
      { page: "List of highest-grossing films", tables: [0, 2], name: "Title" },
    ],
    junkAliases: [
      "Star Wars 10", "Avatar IV", "Untitled eleventh Fast & Furious film", "The Lion King 4", "Mission", "Impossible",
      // Infinity War's redirect reads as "war" without its symbol (validate.ts `symbolAliases`; from the next rebuild).
      "∞ War",
    ],
    skip: ["Harry Potter and the Sorcerer's Stone"],
  },
  {
    id: "car-makers",
    category: "Business",
    // "Biggest" named no measure (docs/UX.md 3): it is vehicles sold, not revenue or market value (Nov 17).
    title: "Car makers that sold the most vehicles (2025)",
    noun: "car makers",
    prompt: "Name the 10 car makers (groups) that sold the most vehicles in 2025",
    page: "List of manufacturers by motor vehicle production",
    tables: [0],
    name: "Group",
    value: "Sold vehicles(2025)",
    metric: "Vehicles sold (2025)",
    stripWords: /\b(group|motor|motors|auto|company|corporation)\b/gi,
    // The page's earlier years give a group outside the 2025 table its latest rank and figure ("BMW: #12 in 2020
    // (2,324,778)"); a rank column belongs to its table's latest year, so earlier years' columns show a figure only.
    also: [
      { tables: [1], name: 1, value: "Sold vehicles (2020)", dated: { rank: 0 }, rename: { Mercedes: "Mercedes-Benz" } },
      { tables: [2], name: 1, value: "Vehicles (2017)", dated: { rank: 0 } },
      { tables: [2], name: 1, value: "Vehicles (2016)", dated: {} },
      { tables: [2], name: 1, value: "Vehicles (2015)", dated: {} },
      { tables: [3, 4, 5, 9], name: 1, value: "Total", dated: { rank: 0 } },
      { tables: [6, 7, 8, 11, 12], name: 1, value: "Vehicles", dated: { rank: 0 } },
      { tables: [10], name: 1, value: "Vehicles (2004)", dated: {} },
    ],
    universeCategories: ["Car brands"],
    // Brands are their group's answer (intent.ts gives the group their names), not answers of their own.
    skip: [
      "Kia", "Genesis Motor", "Hyundai Motor Company", "Ioniq", "Chevrolet", "Cadillac", "Cadillac V series", "Buick",
      "Jeep", "Dodge", "Ram Trucks", "Chrysler", "Fiat", "Abarth", "Peugeot", "Citroën", "Citroën Racing", "Opel",
      "Vauxhall Motors", "Alfa Romeo", "Alfa Romeo Quadrifoglio", "Maserati", "Lancia", "DS Automobiles", "Fiat-Chrysler",
      "FCA", "PSA Group", "Groupe PSA", "PSA Peugeot Citroën", "Audi", "Porsche", "Škoda Auto", "SEAT", "Cupra",
      "Cupra Racing", "Bentley", "Lamborghini", "Lexus", "Daihatsu", "Acura", "Volvo Cars", "Polestar", "Lotus Cars",
      "MG Cars", "Lincoln Motor Company", "Infiniti", "Datsun", "Maruti Suzuki", "Mercedes", "Tata Motors Passenger Vehicles",
      "Jaguar Cars", "Land Rover", "Mini", "Mini (marque)", "Rolls-Royce Motor Cars",
      // The brand's article no longer merges into the group's row (Nov 8 merging rules): "volkswagen" offered both,
      // the brand a life (Nov 17 rebuild).
      "Volkswagen",
    ],
    junkAliases: [
      "Toyota sewing machine", "Shigeru Hayakawa", "Controversies surrounding Toyota", "Toyota automobile collectibles",
      "Toyota Financial Savings Bank", "Zeronise", "Shilpan Amin", "EVerybody in", "Controversies surrounding General Motors",
      "General Motors Pension Trust", "GM Pension Trust", "Driving Skills for Life", "Ford Philanthropy", "Auto Motive Power",
      "Ford bestselling models", "Hero honda passion plus", "Cbr 150", "Honda 300ex", "Honda CL145", "Soltec",
      "Honda Soltec", "Honda Werther", "INNOCEAN", "Hyundai Innocean Communications",
      "Yanfeng Global Automotive Interior Systems", "Yanfeng Automotive Interiors", "Songsan Dolphin", "BYD God's Eye",
      "DiLink", "DiPilot", "E-Platform 2.0", "BYD e-Platform", "DM-i", "BYD J6", "Moia", "CARIAD", "Volkswagen Marine",
      "The Power of Dreams", "Honda Clio", "Honda Primo", "Honda Verno", "Honda Outboard", "Honda Marine Group",
      "Built Ford Tough", "Ford Research and Innovation Center", "Ford Advanced Vehicles", "New Auto",
      "Volkswagen Financial Services", "Volkswagen Financial Services AG", "Toyota Financial Services", "Toyota FTAC",
      "Toyota Baltic", "BYD Toyota EV Technology", "GAC BYD", "BYD TianShen", "BYD Dual Mode", "Geely GC2",
      "Geely-Kandi Panda", "General Motors in motorsport",
    ],
    // Groups the page's tables leave out, free but real names: "gac motor" was corrected to General Motors (coverage
    // audit, Nov 8). They need a figure from their articles to be answers.
    knownNames: ["GAC Group", "GAC", "GAC Motor", "GAC Aion", "Aion", "Nio", "XPeng", "Li Auto", "Xiaomi Auto", "Leapmotor"],
    // The casual player's first miss showed no figure; its article gives 2025's deliveries (coverage audit, Nov 17).
    cited: {
      "Tesla, Inc.": {
        value: "1,636,129",
        n: 1636129,
        aliases: ["Tesla", "Tesla Motors"],
        source: "Tesla, Inc.: \"full year 2025 deliveries were reported by both companies (2,256,714 vs 1,636,129 BEV sales)\"",
      },
    },
  },
  // Oddball: fun lists anyone can throw guesses at, with a surprise or two.
  {
    id: "fast-food-chains",
    category: "Oddball",
    title: "Fast food chains with the most locations",
    noun: "fast food chains",
    prompt: "Name the 10 fast food chains with the most locations worldwide",
    page: "List of the largest fast food restaurant chains",
    tables: [1],
    name: "Name",
    value: "Number of locations",
    metric: "Locations",
    // Each chain's count has its own year; the top 10's are from 2023 to 2026.
    dataAsOf: "2023–2026",
    // Redirects that are products, slogans, promotions, people and places, not names of the chain.
    junkAliases: [
      "QSC&V", "QSCV", "Speedee", "Speedee Service", "Mckinley mac", "McHappy Day", "Big Yellow M", "McDrive", "McBoat",
      "McValue", "McRig", "Franchise Realty Interstate Corp", "Starbucks Mermaid", "Verisimo", "Veristi", "Verista",
      "Verismi", "Starbucks DoubleShot", "Starbucks Entertainment", "Pasqua Coffee", "Trenta", "Race Together", "Cupgate",
      "Cup-gate", "Donte Robinson", "Stars and Bucks Cafe", "Veggie Delite", "Sandwich artist", "BMT", "Five dollar footlong",
      "Subway $5 footlong promotion", "5 dollar footlong", "Eat Fresh", "Colonel Sanders", "Family Feast", "KFC Famous Bowls",
      "KFC in India", "Zinger Burger", "Kentucky Grilled Chicken", "KFC products", "KFC Dipping Platter",
      "Finger lickin' good", "KFC Eleven", "KFC Mashed Potato Bowl", "KFC 11", "KFC11", "KFC Chicken Nuggets",
      "Sanders Court & Café", "KFC in Pakistan", "Kentucky Fried Chicken in Pakistan", "It's Finger Lickin' Good!",
      "Bucket meal", "KFC bucket meal", "Fudgems", "Super Six Mix", "Oreo Pizza", "Leaning Tower of Pizza", "Kristy Hammonds",
      "Michael Setzer", "30 minutes or it's free", "30-minute guarantee", "Domino's pizza tracker", "James Monaghan",
      "Dominick DeVarti", "Tom Monaghan's Leaning Tower of Pizza", "MeatZZa", "Cinnastix", "Thin n Crispy",
      "4-for-all pizza", "Book It", "The Pizza Head Show", "Pizza Head", "Pasta hut", "Pizza Hut P'Zones",
      "Pizza Hut Stuffed Crust Pizza", "Crown Crust Pizza", "Crown Crust Carnival", "No one outpizzas the hut", "PizzaNet",
      "Italian Taco", "The Burger King Kids Club Gang", "Big Kids Meal", "Be Your Way", "King Jr Meal", "King Deals",
      "Zesty sauce", "Taste is king",
    ],
    // Chains the page's table leaves out, free but real names: "chatime" was corrected to Chagee and "harveys" to
    // Hardee's (coverage audit, Nov 8).
    knownNames: [
      "Chatime", "Harvey's", "Harveys", "In-N-Out Burger", "In-N-Out", "In N Out", "Wingstop", "White Castle",
      "Pret a Manger", "Pret", "Gong Cha", "Lotteria", "Jollibee",
    ],
  },
  {
    id: "us-surnames",
    category: "Oddball",
    title: "Most common surnames in the US",
    noun: "surnames",
    prompt: "Name the 10 most common surnames in the United States (2020 census)",
    page: "List of most common surnames in North American countries",
    tables: [9],
    name: "Name",
    value: "Count 2020",
    metric: "People (2020 census)",
    noRedirects: true,
    skip: ["First 20"],
    // Other real surnames a letter or two from a ranked one, which the matcher corrected into it: "johnston" to
    // Johnson (#2), "muller" to Miller (#7), "cohen" to Chen, "harrison" to Harris (coverage audit, Nov 8). Free, as
    // the census past the page's 100 isn't on Wikipedia.
    knownNames: [
      "Johnston", "Johnstone", "Harrison", "Cohen", "Muller", "Mueller", "Müller", "Gonzales", "Andersen", "Petersen",
      "Davies", "Browne", "Jonas", "Grey", "Smyth", "Smythe", "Lopes", "Dias", "Gomes", "Martins", "Stuart", "Reid",
      "Brookes", "Holmes", "Tucker", "Hawkins", "Williamson", "Wilkinson", "Hale", "Morrison", "Nielsen", "Nelsen",
      "Walters", "Jameson", "Whyte", "Parkes", "Rossi", "Lang", "Hull", "Thomson", "Kelley",
    ],
    // Canada's, Mexico's and Central America's common surnames: real surnames, all outside the US top 10.
    also: [
      { tables: [0, 2, 3, 4, 5, 6, 7, 8], name: "Surname" },
      { tables: [1], name: 1 },
      { tables: [1], name: 2 },
      { tables: [1], name: 3 },
      { tables: [1], name: 4 },
      { tables: [1], name: 5 },
    ],
  },
  {
    id: "tea-per-capita",
    category: "Oddball",
    title: "Countries that drink the most tea per person",
    noun: "countries",
    prompt: "Name the 10 countries that drink the most tea per person",
    page: "List of countries by tea consumption per capita",
    tables: [0],
    name: "Country",
    value: "Tea consumption",
    metric: "Kilograms of tea per person per year",
    unit: " kg",
    universe: "countries",
    junkAliases: ["Science in Aotearoa"],
  },
  {
    id: "girls-names",
    category: "Oddball",
    title: "Most common girls' names in the US",
    noun: "girls' names",
    prompt: "Name the 10 most common names for baby girls born in the US from 1926 to 2025",
    page: "Popularity of birth names for females (United States)",
    tables: [0],
    name: "name",
    value: "rank",
    metric: "Rank, 1926-2025 (Social Security records)",
    dataAsOf: "2025",
    prefix: "#",
    keepOrder: true,
    lowerIsBetter: true,
    noRedirects: true,
  },
  {
    id: "boys-names",
    category: "Oddball",
    title: "Most common boys' names in the US",
    noun: "boys' names",
    prompt: "Name the 10 most common names for baby boys born in the US from 1926 to 2025",
    page: "Popularity of birth names for males (United States)",
    tables: [0],
    name: "name",
    value: "rank",
    metric: "Rank, 1926-2025 (Social Security records)",
    dataAsOf: "2025",
    prefix: "#",
    keepOrder: true,
    lowerIsBetter: true,
    noRedirects: true,
  },
  {
    id: "beer-per-capita",
    category: "Oddball",
    title: "Countries that drink the most beer per person",
    noun: "countries",
    prompt: "Name the 10 countries that drink the most beer per person",
    page: "List of countries by beer consumption per capita",
    tables: [0],
    name: "Country",
    value: "Consumption per capita",
    metric: "Litres of beer per person per year",
    unit: " L",
    universe: "countries",
  },
  {
    id: "passwords",
    category: "Oddball",
    title: "Most common passwords",
    noun: "passwords",
    // A player: "did not specify the number of characters, 88888888 is a popular password but its not even a valid
    // guess". The ranking is NordPass's count of accounts in 2025 leaks, and an answer is one exact string: 888888
    // (SplashData) is accepted, 88888888 is on no table here.
    prompt: "Name the 10 passwords found on the most accounts in NordPass's 2025 study of leaks, exactly as typed",
    page: "List of the most common passwords",
    tables: [0],
    name: "Password",
    value: "Count",
    metric: "Accounts using it (NordPass 2025)",
    dataAsOf: "2025",
    numberNames: true,
    notWords: true,
    noRedirects: true,
    // "!@$%&" normalizes to "and".
    skip: ["!@$%&"],
    // The other surveys' lists (Huntress 2026, SplashData by year, NCSC, Keeper): common passwords outside
    // NordPass's top 20, each with its latest rank on one of them ("qwerty: #14 in 2026 (Huntress)").
    also: [
      { tables: [4], name: "Password", dated: { rank: "Rank", label: "2026", source: "Huntress" } },
      ...range(1, 9)
        .reverse()
        .map((c) => ({ tables: [1], name: c, dated: { rank: "Rank", source: "SplashData" } })),
      { tables: [3], name: 1, dated: { rank: "Rank", source: "NCSC" } },
      { tables: [2], name: 1, dated: { rank: "Rank", source: "Keeper" } },
    ],
  },
  // Cycle 3
  {
    id: "athletes-earnings",
    category: "Sports",
    // Forbes ranks a year's earnings, endorsements included: the title says whose list and the measure. The 2026
    // list covers the 12 months to spring 2026, not the calendar year.
    title: "Highest-paid athletes on Forbes' 2026 list",
    noun: "athletes",
    prompt: "Name the 10 highest-paid athletes on Forbes' 2026 list (salary and winnings plus endorsements)",
    page: "Forbes list of the world's highest-paid athletes",
    tables: [0],
    name: "Name",
    value: "Total",
    metric: "Earnings incl. endorsements (US$)",
    dataAsOf: "2026",
    people: true,
    // Only the last two years count against the player. With every top 10 since 2012 accepted, the past stars a
    // casual player tries after the easy four (Tiger, Federer, Mayweather, Brady, Djokovic) each cost a life, and the
    // game ended before Durant or Canelo (judge, cycle 4). Now they are free.
    also: [
      // The 2025 and 2024 top 10s, latest first: a miss shows its last appearance ("Kylian Mbappé: #6 in 2024
      // ($110 million)").
      { tables: [1, 2], name: "Name", value: "Total", dated: { rank: "Rank" } },
      // Athletes who earned $100 million in 2024 or later without making that year's top 10: "Joe Burrow: $100
      // million+ (2024)". Not the ones whose last such year is older (Mayweather, Federer, McGregor).
      {
        tables: [18],
        name: "Name",
        where: { col: "$100 million+", match: /\b202[4-9]\b/ },
        dated: { perYear: { col: "$100 million+" }, figure: "$100 million+" },
      },
    ],
    // Coverage audit: "alcaraz" was corrected to Canelo (#2), and Tiger Woods, Federer and Mayweather were "not one of
    // the athletes here". Past stars stay free on purpose (above), but as known names: every older Forbes top 10 on
    // the page, and today's stars who never made one.
    knownOnly: [{ tables: range(3, 18), name: "Name" }],
    knownNames: [
      "Carlos Alcaraz", "Alcaraz", "Jannik Sinner", "Scottie Scheffler", "Max Verstappen", "Erling Haaland",
      "Patrick Mahomes", "Jake Paul", "Anthony Joshua", "Rory McIlroy", "Serena Williams", "Virat Kohli", "Mohamed Salah",
      "Naomi Osaka", "Aryna Sabalenka", "Coco Gauff", "Iga Świątek", "Shai Gilgeous-Alexander", "Victor Wembanyama",
      "Luka Dončić", "Jayson Tatum", "Caitlin Clark", "Simone Biles", "Usain Bolt", "Kylian Mbappe", "Vinícius Júnior",
      "Jude Bellingham", "Aaron Judge", "Josh Allen", "Joe Burrow", "Travis Kelce", "Novak Djokovic", "Rafael Nadal",
      "Tom Brady", "Michael Jordan", "Kobe Bryant", "Tiger Woods", "Roger Federer", "Floyd Mayweather",
      // Coverage audit, Nov 17: stars and surnames that read "not one of the athletes here" ("mayweather", "verstappen",
      // "vini jr", "mike tyson"). Surnames only where they aren't words; the other Ronaldo is no Cristiano.
      "Mayweather", "Mayweather Jr", "Verstappen", "Scheffler", "Mickelson", "Pacquiao", "Kelce", "Vini Jr", "Vinicius Jr",
      "Vinícius Jr.", "Kevin De Bruyne", "De Bruyne", "Antoine Griezmann", "Griezmann", "Ronaldo Nazário", "R9",
      "Mike Tyson", "Terence Crawford", "Gervonta Davis", "Tank Davis", "Deontay Wilder", "Ryan Garcia", "Naoya Inoue",
      "Jon Jones", "Israel Adesanya", "Lando Norris", "Charles Leclerc", "Leclerc", "Fernando Alonso", "Sergio Pérez",
      "Checo Pérez", "Bryson DeChambeau", "DeChambeau", "Brooks Koepka", "Koepka", "Cameron Smith", "Gerrit Cole",
      "Yoshinobu Yamamoto", "Justin Jefferson", "MS Dhoni", "M. S. Dhoni", "Dhoni", "Rohit Sharma", "Michael Phelps",
      "Phelps",
    ],
    // Fights, relatives, staff, companies, pets and jokes among the redirects: CELEBRITY_JUNK, shared with the
    // career lists, where these stars rank too.
  },
  {
    id: "car-models",
    category: "Business",
    title: "Best-selling car models of all time",
    noun: "car models",
    prompt: "Name the 10 best-selling car models (nameplates) of all time",
    page: "List of best-selling automobiles",
    tables: [0],
    name: "Nameplate",
    value: "Units sold",
    metric: "Units sold",
    // Named "Make Model", the way people say them, like the pool's "Toyota Prius": "toyota" alone then reads as
    // Toyota's models, top 10 first (named by model only, the brand offered only the pool's Toyotas, each costing a
    // life). The model alone ("Corolla") is an alias.
    also: [
      // The record holders (the Model T) and each brand's best seller, current and defunct, with units sold.
      { tables: [1], name: "Automobile", value: "Units sold" },
      {
        tables: [2, 3],
        name: "Automobile",
        value: "Units sold",
        rename: { Series: "Land Rover Series", Metropolitan: "Nash Metropolitan" },
      },
      // Each class's best seller (Mustang, Prius, MX-5).
      { tables: [4], name: "Automobile", value: "Units sold", rename: { "Iso/BMW/VELAM/Romi Isetta": "Isetta" } },
    ],
    // Coverage audit: famous best-sellers the page lists only as their brand's second (RAV4, CR-V, Escort, Focus,
    // Silverado): answers, unranked, no figure here. "rav4" read as junk; "altima" was corrected to the Sunny.
    more: {
      "Toyota RAV4": ["RAV4", "Rav 4"], "Honda CR-V": ["CR-V", "CRV"], "Chevrolet Silverado": ["Silverado"],
      "Ram Pickup": ["Ram 1500", "Dodge Ram"], "Ford Escort": ["Escort"], "Ford Focus": ["Focus"],
      "Toyota Land Cruiser": ["Land Cruiser"], "Toyota Yaris": ["Yaris"], "Ford Explorer": ["Explorer"],
      "Ford Transit": ["Transit"], "Ford Ranger": ["Ranger"], "Tesla Model 3": ["Model 3"], "Tesla Model Y": ["Model Y"],
      "Fiat 500": [], "Opel Astra": ["Vauxhall Astra"], "Volkswagen Polo": ["VW Polo", "Polo"],
      "Volkswagen Jetta": ["VW Jetta", "Jetta"], "Suzuki Swift": [], "Jeep Cherokee": ["Cherokee"],
      "Chevrolet Corvette": ["Corvette"], "Chevrolet Camaro": ["Camaro"], "Nissan Altima": ["Altima"], "Mini": ["Mini Cooper"],
    },
    // Coverage audit, Nov 17: famous nameplates the page has no figure for read "not one of the car models here"
    // ("toyota tacoma", "honda odyssey", "nissan qashqai"). They say they aren't in the ranking, free. The model alone
    // only where it is no ordinary word ("qashqai", not "escape" or "pilot").
    knownNames: [
      "Toyota Tacoma", "Toyota Tundra", "Toyota Highlander", "Toyota 4Runner", "4Runner", "Toyota Sienna", "Toyota Supra",
      "Toyota Celica", "Celica", "Toyota Crown", "Toyota Corona", "Toyota Avalon", 
      "Honda Pilot", "Honda Odyssey", "Honda Fit", "Honda Jazz", "Honda HR-V", "HR-V", "Honda Prelude", "Honda Integra",
      "Honda NSX", "Honda City", "Nissan Rogue", "Nissan Qashqai", "Qashqai", "Nissan Leaf", "Nissan Skyline",
      "Nissan GT-R", "GT-R", "Nissan Patrol", "Nissan Micra", "Nissan Navara", "Nissan Pathfinder", "Datsun 510",
      "Hyundai Sonata", "Hyundai Tucson", "Hyundai Santa Fe", "Hyundai Accent", "Hyundai i10", "Hyundai i20", "Kia Sportage",
      "Sportage", "Kia Rio", "Kia Sorento", "Kia Soul", "Kia Picanto", "Kia Telluride", "Jeep Grand Cherokee",
      "Grand Cherokee", "Jeep Compass", "Jeep Renegade", "Chevrolet Malibu", "Chevy Malibu", "Chevrolet Cruze",
      "Chevy Cruze", "Cruze", "Chevrolet Cavalier", "Chevy Cavalier", "Chevrolet Suburban", "Chevy Suburban",
      "Chevrolet Tahoe", "Chevy Tahoe", "Chevrolet Bel Air", "Chevy Bel Air", "Chevrolet Nova", "Chevy Nova",
      "Chevrolet Equinox", "Chevrolet Chevelle", "Chevelle", "Chevrolet Blazer", "Chevrolet Bolt", "Ford Escape",
      "Ford Taurus", "Ford Ka", "Ford Mondeo", "Mondeo", "Ford Sierra", "Ford Cortina", "Ford Capri", "Ford Bronco",
      "Ford Maverick", "Ford Expedition", "Ford Crown Victoria", "Crown Victoria", "Crown Vic", "Ford Thunderbird",
      "Ford Pinto", "Ford Model A", "Ford Granada", "Ford Anglia", "Ford Fusion", "Ford Kuga", "Ford Puma", "Ford GT",
      "Dodge Charger", "Dodge Challenger", "Dodge Viper", "Dodge Caravan", "Dodge Grand Caravan", "Dodge Durango",
      "Volkswagen Tiguan", "VW Tiguan", "Tiguan", "Volkswagen Touareg", "Volkswagen Scirocco", "Volkswagen Up",
      "Volkswagen ID.4", "Volkswagen Atlas", "Volkswagen New Beetle", "New Beetle", "Volkswagen Amarok", "Fiat Panda",
      "Fiat Punto", "Fiat 126", "Fiat 600", "Fiat 124", "Fiat 127", "Renault 4", "Renault 5", "Renault Megane", "Megane",
      "Renault Twingo", "Renault Captur", "Renault Kangoo", "Renault Scenic", "Renault Espace", "Renault Zoe",
      "Peugeot 205", "Peugeot 208", "Peugeot 306", "Peugeot 307", "Peugeot 308", "Peugeot 405", "Peugeot 504",
      "Peugeot 3008", "Citroën DS", "Citroen DS", "Dacia Duster", "Dacia Logan", "Škoda Fabia", "Skoda Fabia",
      "Škoda Superb", "Skoda Superb", "SEAT León", "Seat Leon", "Opel Kadett", "Opel Vectra", "Opel Insignia",
      "Vauxhall Cavalier", "BMW 5 Series", "BMW 7 Series", "BMW 1 Series", "BMW X5", "BMW X3", "BMW M5", "Mercedes-Benz E-Class",
      "Mercedes E-Class", "E-Class", "Mercedes-Benz S-Class", "Mercedes S-Class", "S-Class", "Mercedes-Benz G-Class",
      "G-Class", "G-Wagon", "Mercedes G-Wagon", "Mercedes-Benz A-Class", "Mercedes-Benz Sprinter", "Mercedes-Benz W123",
      "Audi A3", "Audi A6", "Audi Q5", "Audi Q7", "Audi TT", "Audi R8", "Audi Quattro", "Porsche Cayenne", 
      "Porsche Macan", "Porsche Boxster", "Porsche Taycan", "Lexus RX", "Lexus ES", "Tesla Model S", "Model S",
      "Tesla Model X", "Model X", "Tesla Cybertruck", "Cybertruck", "Tesla Roadster", "Subaru Impreza", "Impreza",
      "Subaru Outback", "Subaru Forester", "Subaru WRX", "Mitsubishi Pajero", "Pajero", "Mitsubishi Outlander",
      "Mitsubishi Eclipse", "Mazda3", "Mazda 3", "Mazda6", "Mazda 6",
      "Mazda CX-5", "CX-5", "Mazda RX-8", "RX-8", "Mazda 626", "Suzuki Alto", "Maruti Alto", "Maruti 800", "Maruti Suzuki 800",
      "Suzuki Wagon R", "Wagon R", "Suzuki Jimny", "Jimny", "Suzuki Vitara", "Range Rover", "Land Rover Discovery",
      "Range Rover Evoque", "Jaguar E-Type", "E-Type", "Jaguar F-Type", "Ferrari Testarossa", "Testarossa", "Ferrari F40",
      "Ferrari Enzo", "LaFerrari", "Lamborghini Countach", "Countach", "Lamborghini Aventador", "Aventador",
      "Lamborghini Huracán", "Lamborghini Diablo", "DeLorean", "DMC DeLorean", "Hummer H1", "Hummer H2", "Cadillac Escalade",
      "Lincoln Navigator", "Chrysler 300", "Chrysler PT Cruiser", "PT Cruiser", "Pontiac Firebird", "Pontiac Trans Am",
      "Pontiac GTO", "Plymouth Barracuda", "AMC Gremlin", "Morris Minor", "Austin Allegro", "Reliant Robin", "Tata Nano",
      "Lada Niva", "Wuling Hongguang", "Wuling Hongguang Mini EV", "Hongguang Mini EV", "BYD Seagull", "BYD Qin",
      "BYD Atto 3", "Volga", "GAZ Volga", "Moskvitch", "Wartburg", "Ford Fairmont",
    ],
    // Platforms, concepts, a lawsuit, maintenance and plain words ("Bug", "Rabbit": "vw bug" still works) among the
    // redirects.
    junkAliases: [
      "GM S platform", "Hybrid Electric Vehicle Technologies", "Ford 6+6 trucks", "Eluminator", "Peters v. Honda", "Dogbot",
      "V2CII", "Ford Verve concepts", "Beetle restoration", "Toyota Truck Maintenance", "Toyota Truck Maintainence",
      "Toyota Hilux platform", "Toyota Hi-Lux platform", "Gyurza patrol vehicle", "Toyota Recreational Vehicles",
      "Toyota Taliban", "TruckMasters OX", "Toyota Hilux FCEV concept", "Bug", "Rabbit", "Beetle car",
      // Plain words left from the brand tables' cells ("Series" cost a life as the Land Rover Series), and cells
      // that glue several models into one string (their models are aliases in scripts/intent.ts).
      "Series", "Metropolitan", "Series/Defender", "Nissan Sunny/Sentra/Pulsar/Almera", "VAZ-2105/04/07",
      "Iso/BMW/VELAM/Romi Isetta",
    ],
    // The model alone, as people also say it; the trucks are sold by their model numbers; the Golf was the Rabbit in
    // North America.
    aliases: {
      "Toyota Corolla": ["Corolla"],
      "Ford F-Series": ["F-Series", "F-150", "Ford F-150", "F-250"],
      "Volkswagen Golf": ["Golf", "VW Golf", "Volkswagen Rabbit", "VW Rabbit"],
      "Volkswagen Passat": ["Passat", "VW Passat"],
      "Honda Civic": ["Civic"],
      "Toyota Camry": ["Camry"],
      "Ford Fiesta": ["Fiesta"],
      "Volkswagen Beetle": ["Beetle", "VW Beetle", "Volkswagen Bug", "VW Bug"],
      "Toyota Hilux": ["Hilux"],
      "Honda Accord": ["Accord"],
    },
  },
  // Cycle 4
  {
    id: "netflix-seasons",
    category: "Entertainment",
    // Netflix ranks seasons (and limited series), English and not, by views in their first 91 days; films are a
    // table of their own and not answers here. The page keeps only the top 10, one combined table.
    title: "Netflix seasons with the most views in their first 91 days",
    noun: "Netflix series",
    prompt: "Name the 10 most-watched seasons of Netflix series (views in their first 91 days; a series can be in it more than once)",
    page: "List of most-watched Netflix original programming",
    tables: [1],
    name: "Title",
    value: "Views",
    metric: "Views in the first 91 days (millions)",
    part: "Season",
    works: true,
    // The anthology's first season has a title of its own, which is how people know it.
    rename: { "Monster (Season 1)": "Monster: The Jeffrey Dahmer Story" },
    articles: { "Monster: The Jeffrey Dahmer Story": "Monster: The Jeffrey Dahmer Story" },
    aliases: {
      "Monster: The Jeffrey Dahmer Story": ["Monster", "Dahmer", "Jeffrey Dahmer"],
      // Fans' shorthand, which found nothing (coverage audit, Nov 17).
      "Stranger Things (Season 4)": ["ST4"],
      "Stranger Things (Season 5)": ["ST5"],
    },
    // Episodes, attractions, shops, characters and the novels among the redirects.
    junkAliases: [
      "One More Game", "Byeori binnaneun bame", "Stranger Things Experience", "Stranger Things Store",
      "Stranger Things popup", "The Duke and I", "Penelope Bridgerton", "Viscount Bridgerton", "Violet Bridgerton",
      "Romancing Mister Bridgerton", "The One About Matthew Perry",
    ],
    // Only seasons with a figure are answers; every other show is free. The pool used to be all 2,372 Netflix
    // originals, each costing a life with no figure to learn from (judge, cycle 5), and their words offered obscure
    // shows (14.3% of the leak audit's wrong guesses: "cars" Comedians in Cars Getting Coffee). Netflix's ranking
    // stops at 10; these two seasons' 91-day views are in their articles. The Queen's Gambit and the others just
    // past the cut have no such figure on Wikipedia. The originals stay known names (`knownOnly`): every Netflix
    // original series, current and ended (scripted, docuseries, reality, continuations, co-productions), named by the
    // title as written.
    knownOnly: (
      [
        ["List of Netflix original programming", range(0, 47)],
        ["List of ended Netflix original programming (2012–2015)", [...range(0, 7), ...range(9, 14)]],
        ["List of ended Netflix original programming (2016–2020)", [...range(0, 21), ...range(23, 30)]],
        ["List of ended Netflix original programming (2021–2025)", [...range(0, 29), ...range(31, 35)]],
        ["List of ended Netflix original programming (2026–present)", [...range(0, 6), ...range(8, 10)]],
      ] as const
    ).map(([page, tables]) => ({ page, tables: [...tables], name: "Title", nameFromText: true })),
    // The anthology's other seasons as people type them, free: "monster menendez" was read as the Dahmer season
    // (judge, cycle 6). Season 2's title says "Monsters", which players drop.
    knownNames: [
      "Monster Menendez", "Monsters Menendez", "Monster: The Lyle and Erik Menendez Story", "Menendez Brothers",
      "Monster Ed Gein", "Monster Gein", "Monster: Ed Gein", "Ed Gein", "Monster Lizzie Borden", "Lizzie Borden",
    ],
    cited: {
      "Money Heist (Part 4)": {
        value: "106 million views",
        n: 106,
        aliases: ["Money Heist", "Money Heist 4", "Money Heist Part 4", "La Casa de Papel", "Casa de Papel", "La Casa de Papel 4"],
        source: "Money Heist: part 4 had \"106 million views\" on Netflix's most popular non-English TV list (TheWrap, Feb 2024)",
      },
      "Bridgerton (Season 3)": {
        value: "106 million views",
        n: 106,
        aliases: ["Bridgerton 3", "Bridgerton S3"],
        source: "Bridgerton: Season 3 sixth on Netflix's all-time top 10, \"846.5 million hours viewed/106 million views\" (Jan 2025)",
      },
    },
  },
  {
    id: "mcdonalds-countries",
    category: "Oddball",
    title: "Countries with the most McDonald's restaurants",
    noun: "countries",
    prompt: "Name the 10 countries with the most McDonald's restaurants",
    page: "List of countries with McDonald's restaurants",
    tables: [0],
    name: "Country/territory",
    value: "No. of operating outlets",
    metric: "McDonald's restaurants",
    dataAsOf: "December 2025",
    universe: "countries",
    // Every country (and territory) with a McDonald's is an answer; one that never had one is free.
    universeNamesOnly: true,
    also: [
      // Countries it has left, with their count at closing: "Russia: 850 (all closed in 2022)".
      {
        tables: [1],
        name: "Country/territory",
        value: "Number of stores",
        dated: { perYear: { col: "Date of closure" }, label: "all closed in {year}" },
      },
    ],
  },
  // Cycle 5
  {
    id: "dog-breeds",
    category: "Oddball",
    // The AKC counts purebred registrations: doodles and pit bulls aren't in it, so the title names the measure.
    title: "Most popular dog breeds in the US (AKC registrations, 2025)",
    noun: "dog breeds",
    prompt: "Name the 10 most popular dog breeds in the US by American Kennel Club registrations in 2025",
    page: "List of most popular dog breeds",
    // "Club registration figures for 2025": the AKC's top 10, ranks only.
    tables: [17],
    name: "Breed",
    value: "Position",
    metric: "AKC rank (registrations, 2025)",
    dataAsOf: "2025",
    prefix: "#",
    keepOrder: true,
    lowerIsBetter: true,
    // The cells say "Laborador Retriever" once, so names come from the links, which say "French Bulldogs" and
    // "Poodles" (redirects): the breeds go by their articles' names.
    nameFromLink: true,
    rename: DOG_NAMES,
    also: [
      // The AKC's earlier top 10s, newest first: a breed that left shows its last rank ("Pembroke Welsh Corgi: #10 in
      // 2019", "Yorkshire Terrier: #2 in 2008"). The 2006-2008 tables sit under headings that also hold the UK's and
      // Canada's, so they are named here.
      ...[16, 15, 14, 13, 12, 11].map((t) => ({ tables: [t], name: "Breed", nameFromLink: true, rename: DOG_NAMES, dated: { rank: "Position" } })),
      ...([[6, "2008"], [3, "2007"], [1, "2006"]] as const).map(([t, label]) => ({
        tables: [t],
        name: "Breed",
        nameFromLink: true,
        rename: DOG_NAMES,
        dated: { rank: "Position", label },
      })),
    ],
    // Other breeds and crosses among the redirects ("Shiloh Shepherd", "Labradog"), the breed type ("Retriever",
    // "Pointer": the game asks which), a nickname of one dog and a lab's beagles. "Golden lab" stays the Labrador's
    // (a yellow lab); "golden" alone is the Golden Retriever.
    junkAliases: [
      "Dudley", "Retriever", "Pointer", "Shiloh Shepherd dog", "Shiloh Shepherds", "Shiloh Shepherd", "King Shepherd",
      "Panda Shepherd", "Czech Shepherd", "East German Shepherd Dog", "Schniebley", "German sheperds in war",
      "Alsatian Wolf Dog", "Russian tracker", "Russian Retriever", "Red Retriever", "Liberty pups", "Laboratory beagle",
      "Weily", "Vorsteh", "Vorsteher", "Lab Mix", "Labradog", "New English Bulldog",
    ],
    // Every breed the FCI recognizes (357), and the AKC's own breeds the FCI doesn't (`more`), so a real breed
    // outside the top 10 costs a life; a crossbreed or a breed neither registry has (goldendoodle, pit bull) is free.
    universeCategories: ["FCI breeds"],
    // The names a US owner knows them by (the AKC's), where the article goes by another.
    categoryRename: {
      "Dalmatian dog": "Dalmatian",
      "Havanese dog": "Havanese",
      "Maltese dog": "Maltese",
      "Newfoundland dog": "Newfoundland",
      "Pomeranian dog": "Pomeranian",
      "Puli dog": "Puli",
      "Pumi dog": "Pumi",
      "Samoyed dog": "Samoyed",
      "Shikoku dog": "Shikoku",
      Dobermann: "Doberman Pinscher",
      "Continental Toy Spaniel": "Papillon",
      "Pyrenean Mountain Dog": "Great Pyrenees",
      "Griffon Bruxellois": "Brussels Griffon",
      "Chinese Crested Dog": "Chinese Crested",
      "Pointer (dog breed)": "English Pointer",
      Xoloitzcuintle: "Xoloitzcuintli",
    },
    // AKC breeds the FCI category leaves out.
    more: {
      "Cardigan Welsh Corgi": ["Cardigan Corgi"],
      "American Eskimo Dog": ["American Eskimo", "Eskie"],
      "American Hairless Terrier": [],
      "American English Coonhound": [],
      "Anatolian Shepherd Dog": ["Anatolian Shepherd"],
      "Biewer Terrier": [],
      "Bluetick Coonhound": ["Bluetick"],
      "Boerboel": [],
      "Boykin Spaniel": [],
      Chinook: [],
      "Plott Hound": ["Plott"],
      "Rat Terrier": [],
      "Redbone Coonhound": ["Redbone"],
      "Toy Fox Terrier": [],
      "Treeing Walker Coonhound": ["Treeing Walker", "Walker Coonhound"],
    },
    // Crossbreeds are free, but real names: "labradoodle" is never read as a typo of Labrador.
    knownOnly: [
      {
        page: "List of dog crossbreeds",
        tables: [0],
        name: "Name",
        // Two names in one cell: each is a name of its own (below).
        rename: { "Cavoodle or Cavapoo": "Cavapoo", "Jackabee or Jack-A-Bee": "Jackabee" },
      },
    ],
    // The usual spellings of the doodles and other designer crosses the page leaves out (judge, cycle 6): with the
    // matcher reading a spaced guess by its spaceless form, "aussie doodle" and "yorkie poo" are these, free.
    knownNames: [
      "Cavoodle", "Jack-A-Bee", "Aussiedoodle", "Aussiepoo", "Bernese Doodle", "Bernesedoodle", "Yorkipoo",
      "Golden Mountain Doodle", "Mini Goldendoodle", "Mini Labradoodle", "Pomsky", "Pitsky", "Shorkie", "Peekapoo",
      "Bordoodle", "Newfypoo", "Saint Berdoodle", "Boxador", "Frenchton", "Cavapoochon", "Maltipom", "Huskydoodle",
      "Doxiepoo", "Shepadoodle",
      // Neither the AKC nor the FCI registers the pit bull or the American Bully, so they are free, but they are the
      // most-typed breeds missing here (coverage audit, Nov 8): real names, never junk or a typo of a listed breed.
      "Pit Bull", "Pitbull", "Pit Bull Terrier", "American Pit Bull Terrier", "Pittie", "Pitty", "American Bully",
      "XL Bully",
      // Coverage audit (Nov 17): these read as "not one of the dog breeds here".
      "Pit Bulls", "Pitbulls", "Pitbull Terrier", "Shepsky",
    ],
    noFigures: "the AKC's ranks past 10 aren't on Wikipedia; breeds from its earlier top 10s show their last rank",
    // How owners say them.
    aliases: {
      "French Bulldog": ["Frenchie", "Frenchies", "French Bulldogs", "Frenchy"],
      "Labrador Retriever": ["Lab", "Labs", "Labrador", "Labradors", "Labrador Retrievers", "Black Lab", "Black Labrador"],
      "Golden Retriever": ["Golden", "Goldens", "Golden Retrievers", "Goldie"],
      "German Shepherd": ["GSD", "German Shepherd Dog", "German Shepherds", "Alsatian"],
      // "dachsie", "rotty" and "teacup poodle" found nothing (coverage audit, Nov 17). Nor did "wiener" (players, Nov 26):
      // the matcher reads a word typed alone as part of a name, not of an alias like "Wiener dog". "Wiener" is a word
      // (the sausage), but on a list of dog breeds it is this breed's own nickname, as "Wiener dog" is, and names nothing
      // else here: no plain word turned into an answer. It stays on this list.
      Dachshund: ["Doxie", "Wiener dog", "Weiner dog", "Wiener", "Weiner", "Sausage dog", "Dachshunds", "Daschund", "Dachsie"],
      Poodle: ["Poodles", "Standard Poodle", "Toy Poodle", "Miniature Poodle", "Mini Poodle", "French Poodle", "Teacup Poodle"],
      Beagle: ["Beagles"],
      Rottweiler: ["Rottie", "Rottweilers", "Rotty"],
      "German Shorthaired Pointer": ["GSP", "Shorthaired Pointer", "German Shorthair"],
      Bulldog: ["English Bulldog", "British Bulldog", "Bulldogs"],
    },
  },
  // Cycle 6
  {
    id: "pixar-films",
    category: "Entertainment",
    title: "Highest-grossing Pixar films",
    noun: "Pixar films",
    prompt: "Name the 10 highest-grossing Pixar films (worldwide box office, not adjusted)",
    page: "List of Pixar films",
    // "Box office": every released feature with its worldwide gross, so every Pixar film is an answer with a figure.
    tables: [2],
    name: "Film",
    value: "Worldwide",
    metric: "Worldwide box office (US$)",
    works: true,
    fullPool: "every released Pixar feature is in the box office table",
    // Lifetime grosses, as the table gives Toy Story's (re-releases included): the table stops at these two films'
    // first runs, before their 2012 3D re-releases (judge, cycle 7). Monsters, Inc.'s text says $577.4 million; the
    // infobox's $579.7 million is the later Box Office Mojo figure.
    overrides: {
      "Finding Nemo": { value: "$940.3 million", source: "Finding Nemo's article: cumulative worldwide total after the 2012 3D re-release" },
      "Monsters, Inc.": { value: "$579.7 million", source: "Monsters, Inc.'s article infobox (Box Office Mojo), with the 2012 3D re-release" },
    },
    // Other studios' famous animated films (Frozen, Shrek, Minions, Zootopia) are free, and still real names: "cars"
    // never reads "Planes" nor "frozen" a Pixar film. Pixar's announced films (Incredibles 3, Coco 2) are free too.
    knownOnly: [
      { page: "List of highest-grossing animated films", tables: [0, 1, 2, 3], name: "Title" },
      { tables: [1], name: "Film" },
    ],
    // The famous ones those tables leave out (first films of franchises, Disney's own studio, DreamWorks,
    // Illumination), and Planes, the Cars spin-off Pixar didn't make.
    knownNames: [
      "Shrek", "Despicable Me", "How to Train Your Dragon", "Madagascar", "Kung Fu Panda 3", "Kung Fu Panda 4",
      "Encanto", "Wreck-It Ralph", "Ralph Breaks the Internet", "Bolt", "Wish", "Raya and the Last Dragon",
      "Meet the Robinsons", "Chicken Little", "Treasure Planet", "Spider-Man: Into the Spider-Verse",
      "Into the Spider-Verse", "Sing 2", "The Lego Movie", "Cloudy with a Chance of Meatballs", "Rio",
      "Hotel Transylvania", "Megamind", "Trolls", "The Boss Baby", "The Bad Guys", "The Wild Robot", "Ferdinand",
      "Planes", "Planes: Fire & Rescue", "The Polar Express", "Happy Feet", "Monsters vs. Aliens", "Shark Tale",
      "Antz", "Over the Hedge", "Bee Movie", "Flushed Away", "Robots", "Ice Age: Collision Course", "Luck",
    ],
    aliases: {
      "Toy Story": ["Toy Story 1"],
      Cars: ["Cars 1"],
      "The Incredibles": ["Incredibles 1", "The Incredibles 1"],
      "Monsters, Inc.": ["Monsters Inc", "Monsters Incorporated"],
      "WALL-E": ["Wall E", "Walle"],
      "A Bug's Life": ["Bugs Life"],
      "Finding Dory": ["Dory"],
    },
    // An announced sequel's name, character pages and a study named for the film.
    junkAliases: ["Inside Out 3", "Finding Nemo Characters", "Nemo effect"],
  },
  // Nov 4: new lists debut as dailies (`debut`), held out of random play until their day has run.
  {
    id: "retailers",
    debut: true,
    category: "Business",
    title: "Largest retailers",
    noun: "retailers",
    prompt: "Name the 10 largest retailers in the world by retail revenue (Deloitte, fiscal 2023)",
    page: "List of largest retail companies",
    // Deloitte's Global Powers of Retailing: 100 companies by revenue from retail operations.
    tables: [0],
    name: "Name",
    value: "Retail revenue",
    metric: "Retail revenue (US$)",
    prefix: "$",
    unit: " billion",
    dataAsOf: "FY2023",
    // The market cap and store count rankings: retailers the revenue table leaves out are answers too.
    also: [{ tables: [1, 2], name: "Name" }],
    webNames: true,
    // Shown by the names people shop at.
    rename: {
      "Alibaba Group New Retail & Direct Sales": "Alibaba",
      "Nike Direct": "Nike",
      "HE Butt Grocery": "H-E-B",
      "Schwarz Gruppe": "Schwarz Group",
      "The Kroger Company": "Kroger",
      "Target Corporation": "Target",
    },
    // Groups are named by their stores: Schwarz is Lidl and Kaufland, Inditex is Zara, Seven & I is 7-Eleven.
    aliases: {
      "Schwarz Group": ["Lidl", "Kaufland", "Schwarz Gruppe", "Schwarz"],
      Kroger: ["The Kroger Company", "Kroger Co"],
      "Walgreens Boots Alliance": ["Walgreens", "Boots", "Walgreens Boots"],
      "CVS Health": ["CVS", "CVS Pharmacy"],
      "JD.com": ["JD", "Jingdong"],
      Target: ["Target Corporation"],
      Inditex: ["Zara"],
      "Seven & I Holdings": ["7-Eleven", "Seven Eleven", "7 Eleven"],
      "Fast Retailing": ["Uniqlo"],
      // Coverage audit: the stores people shop at, under the group Deloitte ranks (Whole Foods is Amazon's, Trader
      // Joe's Aldi Nord's, TJ Maxx TJX's).
      Walmart: ["Sam's Club", "Sams Club", "Flipkart", "Bodega Aurrera"],
      Amazon: ["Whole Foods", "Whole Foods Market", "Wholefoods"],
      Aldi: ["Aldi Nord", "Aldi Süd", "Aldi Sud", "Trader Joe's", "Trader Joes"],
      "TJX Companies": ["TJX", "TJ Maxx", "T.J. Maxx", "TJMaxx", "TK Maxx", "Marshalls", "HomeGoods", "Winners"],
      Albertsons: ["Safeway", "Vons", "Jewel-Osco", "Shaw's"],
      "Ahold Delhaize": ["Food Lion", "Stop & Shop", "Albert Heijn", "Hannaford", "Giant Food", "Delhaize", "Ahold"],
      LVMH: ["Sephora", "Louis Vuitton", "Dior", "Moët Hennessy Louis Vuitton"],
      Kering: ["Gucci", "Saint Laurent", "Yves Saint Laurent", "Balenciaga", "Bottega Veneta"],
      "Marks & Spencer": ["M&S", "Marks and Spencer", "Marks & Sparks"],
      "BJ's Wholesale Club": ["BJ's", "BJs"],
      "O'Reilly Automotive": ["O'Reilly Auto Parts", "O'Reilly"],
      "H&M": ["Hennes & Mauritz", "H and M", "Hennes and Mauritz"],
      "Woolworths Group": ["Woolies"],
      Gap: ["Old Navy", "Banana Republic"],
      "Dollar Tree": ["Family Dollar"],
      "Alimentation Couche-Tard": ["Circle K", "Couche-Tard"],
      "Sainsbury's": ["Argos", "Sainsburys"],
      Wesfarmers: ["Bunnings", "Kmart Australia", "Officeworks"],
      "Loblaw Companies": ["Loblaw", "Loblaws", "Shoppers Drug Mart", "No Frills"],
      Ceconomy: ["MediaMarkt", "Media Markt"],
      "Wm Morrison Supermarkets": ["Morrisons", "Morrison's"],
      "AS Watson Group": ["Watsons", "Superdrug"],
      "Dirk Rossmann GmbH": ["Rossmann"],
      "Dick's Sporting Goods": ["Dick's", "Dicks"],
      "Ross Stores": ["Ross Dress for Less"],
      "Macy’s": ["Macy's", "Macys"],
      "Lowe's": ["Lowes"],
      "Kohl's": ["Kohls"],
      "John Lewis Partnership": ["Waitrose", "John Lewis"],
      "The Home Depot": ["Home Depot"],
    },
    // Programs, subsidiaries' products, imprints, short links, a map line and a saint among the redirects.
    junkAliases: [
      "Distribucion y Servicio", "Wal-Mart Café", "Wal-Mart Music", "Wal-Mart Family Moments", "Walmart Spark",
      "Wal-Mart Tire & Lube Express", "Brilliance Audio", "Brilliance Publishing", "ACI Gift Cards",
      "Amazon Software Download", "Amazon Live", "Amazon Devices", "A.co", "Amzn.to", "Amazon Logistics", "AMZL",
      "AMZL US", "Amazon Affiliates", "AmazonWireless", "Amazon Local", "AmazonLocal", "St. Vitus", "Aldi equator",
      "Aldi-Äquator", "3.cn", "CVS Lookbook",
      // "kmart" was corrected to Walmart by this redirect (coverage audit).
      "WMart",
    ],
    // Famous retailers outside Deloitte's top 100 (marketplaces and brands aren't counted, the rest are under the
    // cut): free, and real names. Kmart is the US chain's (Kmart Australia is Wesfarmers', above).
    knownNames: [
      "Kmart", "eBay", "Temu", "Apple Store", "Adidas", "Primark", "Rite Aid", "Sears", "Lululemon", "Wayfair",
      "Wegmans", "Etsy", "AliExpress", "Rakuten", "Mercado Libre", "Zalando", "Burlington", "Bed Bath & Beyond",
      "Big Lots", "JCPenney", "Dillard's", "Barnes & Noble", "GameStop", "Petco", "PetSmart", "Ulta Beauty",
      "Foot Locker", "Victoria's Secret", "Sports Direct", "Currys",
    ],
  },
  {
    id: "football-club-revenue",
    debut: true,
    category: "Sports",
    title: "Football clubs with the highest revenue",
    noun: "football clubs",
    prompt: "Name the 10 football (soccer) clubs with the highest revenue in the 2024–25 season (Deloitte Football Money League)",
    page: "Deloitte Football Money League",
    tables: [2],
    name: "Club",
    value: "Total",
    metric: "Revenue 2024–25",
    prefix: "€",
    unit: " million",
    rename: { Internazionale: "Inter Milan", Milan: "AC Milan" },
    // How fans say them (the clubs past #10 only have redirects the cache already holds).
    aliases: {
      "Bayern Munich": ["Bayern"],
      "Tottenham Hotspur": ["Tottenham", "Spurs"],
      "Paris Saint-Germain": ["PSG", "Paris SG"],
      "Manchester City": ["Man City"],
      "Manchester United": ["Man United", "Man Utd"],
      "Inter Milan": ["Inter", "Internazionale"],
      "AC Milan": ["Milan"],
      "Borussia Dortmund": ["Dortmund", "BVB"],
      "Atlético Madrid": ["Atletico", "Atleti"],
      Juventus: ["Juve"],
      "Newcastle United": ["Newcastle"],
      "Aston Villa": ["Villa"],
      "West Ham United": ["West Ham"],
      "Brighton & Hove Albion": ["Brighton"],
      "Wolverhampton Wanderers": ["Wolves"],
    },
    // Fans, songs, mottos, kits, staff, squads, an older club ("Everton Athletic" was Liverpool, not Everton) and
    // nicknames another club shares ("The Blues" is Chelsea's) among the redirects.
    junkAliases: [
      "Real Madrid Captains", "Real Madrid C.F. kits", "Real Madrid kit", "Real Madrid kits", "Real Madrid C.F. kit",
      "Real Madrid The Game", "Ultras Sur", "Hala Madrid", "Madridista", "Madridistas", "Carles Vilarrubí Carrió",
      "Johan Cruyff's Dream Team", "Més que un club", "More than a club", "Barcelonistes", "Farsalona",
      "Allez Paris Saint-Germain", "Paris Football Team", "P$G", "Paris Saint-Germain F.C. kits",
      "Everton F.C. and Athletic Grounds Ltd.", "Everton Athletic F.C.", "Everton Athletic", "Liverpool Collective",
      "KOP Choir", "Liverpool F.C. Player of the Season", "John Wardle", "The Blues", "Cityitis", "Typical City",
      "Victoria Concordia Crescit", "Arsenal appreciation", "Gunnersaurus Rex", "Gunnersaurus", "Come On You Gunners",
      "COYG", "Manchester United Treble Reunion Match", "Sing Up for the Champions!", "Manchester United F.C. supporters",
      "Manchester United Football Squad", "Manchester united squad", "Spurs manager", "Audere est facere",
      "To Dare Is to Do", "Chelsea player of the year", "Chelsea FC Squad", "Full Chelsea FC Squad", "Chelsea's",
    ],
    // Famous clubs the Money League has never ranked are free, and still real names ("al hilal" was read as AC Milan).
    knownNames: [
      "Al Hilal", "Al-Hilal", "Al Nassr", "Al-Nassr", "Al Ittihad", "Al-Ittihad", "Al Ahli", "Inter Miami", "LA Galaxy",
      "LAFC", "New York Red Bulls", "Boca Juniors", "River Plate", "Club América", "Chivas", "Santos", "Palmeiras",
      "São Paulo", "Sporting CP", "Sporting Lisbon", "PSV Eindhoven", "PSV", "Feyenoord", "Monaco", "AS Monaco",
      "Athletic Bilbao", "Real Sociedad", "Real Betis", "RB Leipzig", "Red Bull Salzburg", "Shakhtar Donetsk",
      "Dynamo Kyiv", "Olympiacos", "Club Brugge", "Anderlecht", "Lille", "OGC Nice", "Nottingham Forest",
    ],
    // Every earlier season's Money League (1996–97 on): a club outside this season's shows its latest rank and
    // revenue ("Ajax: #27 in 2021–22 (€187.2 million)"), latest season first.
    also: (
      [
        [4, "2023–24"], [6, "2022–23"], [8, "2021–22"], [10, "2020–21"], [12, "2019–20"], [14, "2018–19"],
        [16, "2017–18"], [18, "2016–17"], [20, "2015–16"], [22, "2014–15"], [24, "2013–14"], [26, "2012–13"],
        [28, "2011–12"], [30, "2010–11"], [32, "2009–10"], [33, "2008–09"], [34, "2007–08"], [35, "2006–07"],
        [36, "2005–06"], [37, "2004–05"], [38, "2003–04"], [39, "2002–03"], [40, "2001–02"], [41, "2000–01"],
        [42, "1999–2000"], [43, "1998–99"], [44, "1997–98"], [45, "1996–97"],
      ] as const
    ).map(([table, season]) => ({
      tables: [table],
      name: "Club",
      value: 2,
      dated: { rank: 0, label: season, prefix: "€", unit: " million" },
      rename: { Internazionale: "Inter Milan", Milan: "AC Milan" },
    })),
  },
  {
    id: "longest-running-tv",
    debut: true,
    category: "Entertainment",
    title: "Longest-running US network TV series",
    noun: "TV series",
    prompt: "Name the 10 scripted primetime series on US broadcast networks (ABC, CBS, NBC, Fox, The CW) with the most seasons",
    page: "List of longest-running scripted American primetime television series",
    // Every scripted primetime series with 7+ seasons and 100+ episodes on a broadcast network, by seasons.
    tables: [0],
    name: "Series",
    value: "Seasons",
    metric: "Seasons",
    unit: " seasons",
    works: true,
    // The table's asterisks read as footnote marks.
    rename: { MASH: "M*A*S*H" },
    aliases: {
      "Law & Order: Special Victims Unit": ["SVU", "Law & Order SVU"],
      "M*A*S*H": ["MASH"],
      // Coverage audit: the short forms fans write ("ncis la" was corrected to NCIS, #5).
      "NCIS: Los Angeles": ["NCIS LA", "NCIS Los Angeles"],
      "9-1-1": ["911", "Nine-One-One"],
      "How I Met Your Mother": ["HIMYM"],
      "The Big Bang Theory": ["TBBT", "Big Bang Theory"],
      "The X-Files": ["X Files", "XFiles"],
      "Law & Order": ["Law n Order", "L&O", "Law and Order"],
    },
    // Ads, jokes, coming seasons, characters, a lawsuit, a theme song and DVDs among the redirects; a spin-off's city
    // ("los angeles", "miami") names no series.
    junkAliases: [
      "Simpsons TV ads", "Made up words simpsons", "The Simpsons Catch Phrases", "The Simpsons' impact on television",
      "Simpsons neologism", "Simpsons words", "Simpsons jokes", "Simpsons World", "Simpsons prediction",
      "Simpsons predictions", "Simpsonsmania", "The Simpsons season 39", "The Simpsons season 40",
      "Law and order svu episodes", "Family Guy Movie", "Family Guy Case", "FG", "Family Guy season 26",
      "Family Guy season 27", "NCIS theme song", "NCIS 3D", "Ellis Grey", "Thatcher Grey", "Molly Grey Thompson",
      "Dr. Ellis Grey", "Intern Grey", "Grey Sloan Memorial Hospital", "Grey's Anatomy scrubs", "American Dad! DVDs",
      "AD!", "Los Angeles", "Miami",
    ],
    // Cable shows (South Park, SpongeBob, It's Always Sunny) and unscripted or daytime network shows (Saturday Night
    // Live, Survivor, Jeopardy!, the soaps) are free, and still real names: never read as a series here.
    knownOnly: [
      { page: "List of longest-running American cable television series", tables: [0, 1, 2, 3, 4], name: "Series" },
      { page: "List of longest-running American broadcast network television series", tables: [0, 1, 2, 3, 4], name: "Series" },
    ],
    // The famous long runners those tables leave out: network reality and talent shows ("american idol" was read as
    // American Dad!), streaming and premium dramas, British soaps.
    knownNames: [
      "American Idol", "The Voice", "Dancing with the Stars", "Survivor", "Big Brother", "The Bachelor",
      "The Bachelorette", "The Amazing Race", "America's Got Talent", "Shark Tank", "Hell's Kitchen", "MasterChef",
      "Top Chef", "Project Runway", "RuPaul's Drag Race", "Keeping Up with the Kardashians", "Game of Thrones",
      "Breaking Bad", "Better Call Saul", "The Sopranos", "Stranger Things", "The Crown", "Yellowstone", "Euphoria",
      "Doctor Who", "Coronation Street", "EastEnders", "Emmerdale", "Neighbours", "Home and Away", "Top Gear",
      "Futurama", "Rick and Morty", "Archer", "BoJack Horseman",
      // Coverage audit: shorter spin-offs, which were read as their parent ("law and order criminal intent" was Law &
      // Order, "ncis hawaii" NCIS), and famous cable dramas the cable table leaves out.
      "Law & Order: Criminal Intent", "Law and Order: Criminal Intent", "Law & Order: Organized Crime",
      "Law and Order: Organized Crime", "Law & Order: Trial by Jury", "Law & Order: LA", "Law & Order True Crime",
      "Law & Order Toronto: Criminal Intent", "NCIS: Hawaiʻi", "NCIS Hawaii", "NCIS: Sydney", "NCIS: Origins",
      "NCIS: Tony & Ziva", "CSI: Vegas", "CSI: Cyber", "FBI: Most Wanted", "FBI: International", "Chicago Justice",
      "The Walking Dead", "Pretty Little Liars", "SNL",
    ],
  },
  // Nov 5: the owner's geography picks (docs/OWNER_PICKS.md). Future dailies first, then two for free play only.
  {
    id: "skyscraper-cities",
    debut: true,
    category: "Geography",
    title: "Cities with the most skyscrapers",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 cities with the most skyscrapers (buildings 150 m and taller)",
    page: "List of cities with the most skyscrapers",
    // Cities proper: Metro Manila's 16 cities count apart (Makati is #33), as does Jersey City from New York.
    tables: [0],
    name: "City",
    value: "No. of skyscrapers",
    metric: "Skyscrapers (150 m+)",
    // The metro-area table's "Cities included" give the cities below the main table's cut their own counts (judge:
    // Taipei 16, Tel Aviv 24, Jersey City 22, Sharjah 26 cost a life with no figure). First, so its figures win.
    // Singapore keeps the main table's 140 (the metro and height tables say 100): its linked list of tallest
    // buildings has 141 of 150 m or more.
    // San Juan (Metro Manila) and Anyang (Seoul's) are named like the pool's Puerto Rican and Chinese cities.
    also: [{ tables: [1], name: "Cities included", counts: true, skip: ["San Juan", "Anyang"] }, ...CITIES],
    universe: "capitals",
    // Coverage audit: the island and the borough that hold nearly all of their city's towers.
    aliases: { "New York City": ["Manhattan"], "Hong Kong": ["Kowloon", "Hong Kong Island"] },
    // The source counts Manila's cities one by one, so "manila" names none of them: free, rather than a costly miss
    // for a region whose 16 cities together have 215 (the page's height table).
    skip: ["Manila", "Metro Manila"],
    // The famous towers themselves are free, and still real names: "petronas" was offered as Pelotas.
    knownNames: [
      "Petronas Towers", "Petronas Twin Towers", "Petronas", "Burj Khalifa", "Burj Al Arab", "Empire State Building",
      "Chrysler Building", "One World Trade Center", "World Trade Center", "Willis Tower", "Sears Tower", "CN Tower",
      "Eiffel Tower", "The Shard", "Space Needle", "Merdeka 118", "Jeddah Tower", "Abraj Al Bait", "Lotte World Tower",
      // Skylines under the page's cut of 30 that no city table here lists (coverage audit): free, and real names.
      "Brisbane", "Gold Coast", "Perth", "Adelaide", "Jeddah", "Monterrey", "Kaohsiung", "Taichung", "Rotterdam",
      "Benidorm", "La Défense", "Yekaterinburg", "Cebu City", "Sapporo", "Gurugram", "Brooklyn",
    ],
  },
  {
    id: "metro-cities",
    debut: true,
    category: "Geography",
    title: "Cities with the busiest metro systems",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 cities whose metro system carries the most passengers a year",
    page: "List of metro systems",
    // Systems by annual ridership, each answered by the city it serves. A city with several (Tokyo Metro and Toei)
    // is its busiest one's.
    tables: [0],
    name: "City",
    value: "Annual ridership",
    metric: "Passengers a year",
    unit: " million",
    // Each system reports its own latest year.
    dataAsOf: "2023–2025",
    // The system's name: "tokyo metro", "beijing subway", "london underground".
    aliasCols: ["Name"],
    aliases: {
      // Kowloon is Hong Kong's (as on skyscraper-cities), not "isn't in this ranking".
      "Hong Kong": ["MTR", "Kowloon"],
      Tokyo: ["Toei", "Toei Subway"],
      Seoul: ["Seoul Subway", "Seoul Metro"],
      // Coverage audit (Nov 13): what riders call their systems found nothing ("mta", "wmata", "ttc", "septa", "subte",
      // the systems' own names in Spanish and French, "delhi ncr").
      "New York City": ["NYC Subway", "New York Subway", "MTA", "NYC MTA"],
      Paris: ["Paris Metro", "Paris Métro", "Métro de Paris", "Metro de Paris"],
      Madrid: ["Metro de Madrid"],
      Santiago: ["Metro de Santiago"],
      "Buenos Aires": ["Subte", "Buenos Aires Subte"],
      "Washington, D.C.": ["DC Metro", "WMATA"],
      Toronto: ["TTC"],
      Philadelphia: ["SEPTA"],
      Delhi: ["Delhi NCR"],
      "Mexico City": ["Mexico City Metro"],
    },
    // Systems named by a kind of railway or a colour, not their city: "red line" or "skyline" names no city.
    junkAliases: ["Mass Rapid Transit", "Metropolitan Rapid Transit", "Metro Rail", "Metrorail", "Red Line", "Skyline", "Federal District Metro"],
    also: CITIES,
    universe: "capitals",
    // Tokyo's busiest districts (Shinjuku has the world's busiest station) are no city of their own: free, said plainly.
    knownNames: ["Shinjuku", "Shibuya"],
  },
  {
    id: "landlocked-countries",
    debut: true,
    category: "Geography",
    title: "Largest landlocked countries",
    noun: "countries",
    prompt: "Name the 10 largest landlocked countries by area",
    page: "Landlocked country",
    // Landlocked countries and de facto states; the Caspian is a lake, so Kazakhstan counts.
    tables: [0],
    name: "Country",
    value: "Area",
    metric: "Area",
    unit: " km²",
    skip: ["Percentage of the world"],
    universe: "countries",
    // A country with a coast costs a life and shows why: "Brazil: 7,491 km (coastline)".
    also: [
      {
        page: "List of countries by length of coastline",
        tables: [0],
        name: "Location",
        value: "Coastline (km) / (CIA)",
        dated: { label: "coastline", unit: " km" },
        rename: COASTLINE_NAMES,
      },
    ],
  },
  {
    id: "coastline-countries",
    debut: true,
    category: "Geography",
    title: "Countries with the longest coastlines",
    noun: "countries",
    // The CIA World Factbook's figures, the ones usually quoted (Canada, Norway, Indonesia). The World Resources
    // Institute measures at a finer scale and ranks the US #2, Chile #5 and Finland #10 instead.
    prompt: "Name the 10 sovereign countries with the longest coastlines (CIA World Factbook)",
    page: "List of countries by length of coastline",
    tables: [0],
    name: "Location",
    value: "Coastline (km) / (CIA)",
    metric: "Coastline (CIA World Factbook)",
    unit: " km",
    // Sovereign states only: a territory's cell says whose it is ("Greenland (Denmark)").
    where: { col: "Location", match: /^[^(]*$/ },
    rename: COASTLINE_NAMES,
    also: [
      {
        tables: [0],
        name: "Location",
        value: "Coastline (km) / (CIA)",
        where: { col: "Location", match: /\(/ },
        dated: { label: "not a sovereign state", unit: " km" },
      },
    ],
    // Greenland's 44,087 km would be #4: as a part of Denmark it is free, not a costly miss. Antarctica, no country
    // either, cost a life showing 17,968 km, a top-10 figure (the judge, Nov 5).
    skip: ["World", "European Union", "Greenland", "Antarctica"],
    universe: "countries",
    // A player who reaches Denmark through Greenland sees why it's only #17 (the judge, Nov 5).
    notes: { Denmark: "without Greenland" },
  },
  {
    id: "coffee-countries",
    debut: true,
    category: "Business",
    title: "Countries that produce the most coffee",
    noun: "countries",
    prompt: "Name the 10 countries that grow the most coffee (FAO, 2023)",
    page: "List of countries by coffee production",
    tables: [0],
    name: "Country",
    value: "Production",
    metric: "Green coffee (2023)",
    unit: " tonnes",
    dataAsOf: "2023",
    // FAO's 316,108 tonnes for the Central African Republic (#10 as printed) is an estimate dozens of times what the
    // country exports, which no other source backs: left out, so naming it is free.
    skip: ["World", "Other nations and territories", "Central African Republic"],
    universe: "countries",
    // Coffee words, not countries: "arabica" was offered as Saudi Arabia.
    knownNames: ["Arabica", "Robusta", "Kopi luwak", "Blue Mountain", "Kona", "Espresso"],
  },
  {
    id: "world-heritage-countries",
    debut: true,
    category: "Culture",
    title: "Countries with the most UNESCO World Heritage Sites",
    noun: "countries",
    prompt: "Name the 10 countries with the most UNESCO World Heritage Sites (a shared site counts for each country)",
    page: "Lists of World Heritage Sites",
    // UNESCO's five regions, one page each, each with a table of its states parties' totals.
    tables: [],
    pages: [
      { page: "List of World Heritage Sites in Africa", tables: [0] },
      { page: "List of World Heritage Sites in the Arab States", tables: [0] },
      { page: "List of World Heritage Sites in Asia and the Pacific", tables: [0] },
      { page: "List of World Heritage Sites in Europe and North America", tables: [0] },
      { page: "List of World Heritage Sites in Latin America and the Caribbean", tables: [0] },
    ],
    name: "State",
    value: "Total",
    metric: "World Heritage Sites",
    dataAsOf: "2026",
    rename: { "United States of America": "United States", Türkiye: "Turkey" },
    universe: "countries",
  },
  {
    id: "smallest-countries",
    category: "Geography",
    title: "Smallest countries by area",
    noun: "countries",
    prompt: "Name the 10 smallest sovereign countries by total area",
    page: "List of countries and dependencies by area",
    tables: [0],
    name: "Country",
    value: "Total",
    metric: "Total area",
    unit: " km²",
    lowerIsBetter: true,
    // Sovereign states have a rank; dependencies (Gibraltar, Macau, Bermuda) have none and are free.
    rankedOnly: true,
    unrankedRowsFree: true,
    universe: "countries",
    // Micronations, free but real names: "sealand" offered Eswatini or the United Kingdom (coverage audit, Nov 8).
    knownNames: ["Sealand", "Principality of Sealand", "Liberland", "Seborga", "Hutt River"],
  },
  {
    id: "africa-cities",
    category: "Geography",
    title: "Largest cities in Africa",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 most populous cities in Africa (urban population)",
    page: "List of cities in Africa by population",
    tables: [0],
    name: "City",
    value: "Population",
    metric: "Urban population",
    // The table's "City of Tshwane (Pretoria)" is the city players know as Pretoria (the capitals' Pretoria too).
    rename: { "City of Tshwane": "Pretoria" },
    aliases: { Pretoria: ["Tshwane", "City of Tshwane"] },
    also: CITIES,
    universe: "capitals",
    // Africa's cities and capitals are answers; Mumbai or Rio costs a life as "Mumbai isn't in Africa.". Egypt's
    // cities beyond the page's 100 stay free (Egypt reaches Asia).
    region: "Africa",
    // "saint louis" is Senegal's Saint-Louis here, not a costly "St. Louis isn't in Africa." (the US city's "Saint
    // Louis" is a CITY_FORMS name): the US city is left free on this list (coverage audit, Nov 8).
    skip: ["St. Louis"],
    // African cities below the page's 100, free but real: "constantine" was corrected to Istanbul (through
    // "Constantinople"), "annaba" to Ankara, "soweto" to Sokoto; "oujda" read as junk (coverage audit, Nov 8).
    knownNames: [
      "Constantine", "Annaba", "Soweto", "Oujda", "Bulawayo", "Benghazi", "Bloemfontein", "East London", "Kisumu",
      "Luxor", "Aswan", "Sfax", "Timbuktu",
    ],
  },
  // Nov 6: debut lists of other kinds for the week of Nov 9, which is heavy on geography and business.
  {
    id: "sports-leagues",
    debut: true,
    category: "Sports",
    title: "Sports leagues with the highest revenue",
    noun: "sports leagues",
    prompt: "Name the 10 professional sports leagues that bring in the most revenue in a season",
    page: "List of professional sports leagues by revenue",
    // 117 leagues, each with its latest reported season (the top 10's are 2024–25, 2025 or 2025–26).
    tables: [0],
    name: "League",
    value: "Rev. (€",
    metric: "Revenue in a season",
    prefix: "€",
    unit: " million",
    dataAsOf: "2024–2026",
    // The cells write the full name and its short form ("Fußball-Bundesliga (Bundesliga)"): the article is the
    // name people use (Bundesliga, La Liga, Serie A, Ligue 1).
    nameFromLink: true,
    // North America's leagues go by their initials, which also keeps the sport alone from naming one: "basketball"
    // offers the basketball leagues past #10 to choose from instead of the NBA. MLB's National League is not the
    // Swiss ice hockey league of the same name.
    rename: {
      "National Football League": "NFL",
      "National Basketball Association": "NBA",
      "Major League Baseball": "MLB",
      "National Hockey League": "NHL",
      "Major League Soccer": "MLS",
      "Women's National Basketball Association": "WNBA",
      "National Women's Soccer League": "NWSL",
      "National League": "Swiss National League",
      "National Basketball League": "National Basketball League (Australia)",
    },
    aliases: {
      NFL: ["National Football League"],
      NBA: ["National Basketball Association"],
      MLB: ["Major League Baseball"],
      "Premier League": ["EPL", "English Premier League", "Prem"],
      NHL: ["National Hockey League"],
      "La Liga": ["LaLiga", "Spanish La Liga", "Primera Division"],
      Bundesliga: ["German Bundesliga", "Fussball-Bundesliga"],
      "Serie A": ["Italian Serie A"],
      MLS: ["Major League Soccer"],
      "Ligue 1": ["French Ligue 1", "Ligue Un", "Ligue Une"],
      "Campeonato Brasileiro Série A": ["Brasileirão", "Brasileirao", "Brazilian Serie A", "Serie A Brazil", "Brazil Serie A"],
      // Coverage audit: the names fans use for the leagues past #10 (they have no redirects of their own).
      Eredivisie: ["Dutch Eredivisie"],
      "Primeira Liga": ["Liga Portugal", "Portuguese Primeira Liga", "Liga NOS"],
      "Belgian Pro League": ["Jupiler Pro League", "Jupiler League", "Belgian First Division A"],
      "2. Bundesliga": ["Bundesliga 2", "Second Bundesliga", "German 2. Bundesliga"],
      "Minor League Baseball": ["MiLB"],
      "Chinese Basketball Association": ["CBA"],
      "Indian Super League": ["ISL"],
      "National Basketball League (Australia)": ["NBL", "Australian NBL"],
      "J1 League": ["J1", "J.League", "J-League"],
      "Scottish Premiership": ["SPFL", "Scottish Premier League"],
      // "A-League" reads as "league" (normalize drops a leading "a"): only the forms that keep it.
      "A-League Men": ["Aleague", "Australian A-League"],
      "Indian Premier League": ["IPL"],
      "Nippon Professional Baseball": ["NPB"],
      "Australian Football League": ["AFL", "Aussie rules", "Australian rules football"],
      "EFL Championship": ["English Championship", "EFL"],
      WNBA: ["Women's National Basketball Association"],
      "Kontinental Hockey League": ["KHL"],
      NWSL: ["National Women's Soccer League"],
      "Canadian Football League": ["CFL"],
      "National Rugby League": ["NRL"],
      "KBO League": ["KBO"],
      "Big Bash League": ["Big Bash", "BBL"],
      "Chinese Super League": ["CSL"],
      "Saudi Professional League": ["Saudi Pro League", "SPL", "Roshn Saudi League", "Saudi League"],
      "Women's Super League": ["WSL"],
      "Swiss National League": ["Swiss hockey league"],
    },
    // The sport itself, offices, media, events, players, a dealership where the NFL was founded, clubs ("Big Four",
    // "Sette Sorelle") and generic words for a top division among the redirects.
    junkAliases: [
      "National League", "NL", "Football", "Hupmobile Dealership", "National Football League commissioner",
      "NFL Magazine", "NFL Vault", "NFL Media", "NFL city", "NBA Cares", "NBA rules", "UNK NBA", "NBA president",
      "NBA logo", "NBA MLK Day games", "Major Leaguers", "Major Leaguer", "Major league debut", "MLB debut",
      "Major League Baseballer", "Major League Baseball Productions", "MLB Productions", "MLB TV",
      "Major League Baseball Properties", "Big Four", "Premier League Top Scorers", "Premier League trophy",
      "Premier League Title", "English Premier League relegation", "Campeonato de liga", "All-Time La Liga Table",
      "Spain's first division clubs", "Verdiente Meistervereine", "Bundesliga relegation play-offs",
      "Bundesliga promotion play-offs", "Bundesliga Talent Series", "Sette Sorelle", "MLS Supporters Summit",
      "MLS Disciplinary Committee", "Major League Soccer rights", "Le Championnat", "Division 1", "The premiership",
    ],
    // Tours, series, events and college sports are not leagues of teams: free, and still real names ("f1" was
    // never a league here).
    knownNames: [
      "Formula One", "Formula 1", "F1", "UFC", "NASCAR", "PGA Tour", "LIV Golf", "WWE", "ATP Tour", "WTA Tour",
      "UEFA Champions League", "Champions League", "Europa League", "NCAA", "College football", "March Madness",
      "Super Bowl", "FIFA World Cup", "World Cup", "Olympics", "Olympic Games", "Tour de France", "MotoGP", "IndyCar",
      "Six Nations", "Copa Libertadores", "Ryder Cup", "Wimbledon", "XFL", "UFL", "American League", "National League",
      "Big Ten", "LPGA", "LPGA Tour", "USFL", "NCAA basketball", "College basketball", "SEC", "Premier Lacrosse League",
      "Grand Slam", "World Series", "Stanley Cup", "NBA Finals",
    ],
  },
  {
    id: "painters",
    debut: true,
    category: "Culture",
    title: "Painters with the most expensive paintings sold",
    noun: "painters",
    prompt: "Name the 10 painters whose priciest painting sold for the most (the price paid, not adjusted for inflation)",
    page: "List of most expensive paintings",
    // Every painting sold for about $85 million or more in today's money. A painter ranks by their priciest sale:
    // their other rows merge into it (one article). Any sale missing from the table would rank below #10, since the
    // table takes in everything over its line in today's money.
    tables: [0],
    name: "Artist",
    value: "Original",
    metric: "Their priciest painting sold (price paid)",
    unit: " million",
    // The table has sales up to May 2026.
    dataAsOf: "2026",
    people: true,
    aliases: {
      // "di vinci", the usual slip, found nothing (coverage audit, Nov 13).
      "Leonardo da Vinci": ["Da Vinci", "Leonardo", "Leo da Vinci", "Di Vinci", "Leonardo di Vinci"],
      "Willem de Kooning": ["de Kooning", "DeKooning"],
      "Paul Cézanne": ["Cezanne"],
      "Jackson Pollock": ["Pollock"],
      "Rembrandt": ["Rembrandt van Rijn"],
      "Vincent van Gogh": ["van Gogh"],
      // Gauguin as it sounds ("go-GAN"), the spelling a player who has only heard the name types (judge). Not "Gogin":
      // one letter from "login", which would then be offered as Gauguin.
      "Paul Gauguin": ["Gogan"],
      "Edvard Munch": ["Munch"],
      "Edward Hopper": ["Hopper"],
      "Pierre-Auguste Renoir": ["Renoir", "Auguste Renoir"],
      "Jean-Michel Basquiat": ["Basquiat"],
      "Francis Bacon": ["Bacon"],
      "Hans Holbein": ["Holbein", "Hans Holbein the Younger"],
      "Henri Matisse": ["Matisse"],
      "Peter Paul Rubens": ["Rubens"],
      // "manet" asked to confirm Édouard Manet (owner's list, Nov 18): one letter from Monet, it lost its surname alias.
      "Édouard Manet": ["Manet", "Edouard Manet"],
      "Fernand Léger": ["Léger"],
      // The famous painters below the table's line (`textRows`), as people type them.
      "Frida Kahlo": ["Frida", "Kahlo", "Khalo", "Frida Khalo"],
      "Johannes Vermeer": ["Vermeer", "Jan Vermeer"],
      "Georgia O'Keeffe": ["O'Keeffe", "O'Keefe", "Georgia O'Keefe"],
      // "turner" and "constable" are English words: no surname alias of their own.
      "J. M. W. Turner": ["Turner", "William Turner", "JMW Turner", "Joseph Mallord William Turner"],
      "John Constable": ["Constable"],
      "Diego Velázquez": ["Velázquez", "Velasquez", "Diego Velasquez"],
      "Henri de Toulouse-Lautrec": ["Toulouse-Lautrec", "Lautrec", "Henri Toulouse-Lautrec"],
      "Marc Chagall": ["Chagall"],
      "Joan Miró": ["Miró"],
      "Gerhard Richter": ["Richter"],
      "Yayoi Kusama": ["Kusama"],
      "Diego Rivera": ["Rivera"],
      "Camille Pissarro": ["Pissarro"],
      "Norman Rockwell": ["Rockwell"],
      "Piet Mondrian": ["Mondrian", "Mondriaan"],
      "John Singer Sargent": ["Sargent", "John Sargent"],
      "Winslow Homer": ["Homer"],
      "Gustave Courbet": ["Courbet"],
      "Gustave Caillebotte": ["Caillebotte"],
      "Yoshitomo Nara": ["Nara"],
      "Berthe Morisot": ["Morisot"],
      "Francisco Goya": ["Goya", "Francisco de Goya"],
      "Mary Cassatt": ["Cassatt"],
    },
    // Paintings, a book, a medal, notebooks, relatives, last words and a journal among the redirects ("number 1"
    // was Pollock).
    junkAliases: [
      "Untitled XXV", "Cézanne medal", "Number 1", "Noa Noa", "Dedication to Rothko", "MOSF Journal of Science Fiction",
      "Drink to me.", "María Picasso y López", "Leonardo da Vinci Notebooks", "Paul Picasso", "Paul Warhola",
      "Leonard of Vinci",
    ],
    // Famous painters the table leaves out (owner, Nov 18: "you should allow ppl to guess frida, sorolla, etc"): each
    // ranks by their priciest painting sold, the highest price Wikipedia gives them, and `record` quotes the words that
    // make it their record, not just a sale (coordinator, Nov 18). The table takes in every sale over its line in
    // today's money, so these all rank below #10. A price the text gives in pounds or euros is shown as written and
    // ranks by its dollar value at that year's average rate (`n`: GBP 1.6476 in 2014, 1.2889 in 2017; EUR 1.2848 in
    // 2012). Free, as known names said plainly: painters with no price on Wikipedia (Sorolla, Degas, El Greco, Hokusai's
    // prints, Bob Ross), or only an undisclosed one (Michelangelo's and Caravaggio's disputed panels), or only a sale
    // Wikipedia doesn't call their record: Dalí (£8.31 million in 2020; his 2011 record isn't there), Raphael (the
    // National Gallery's £34.88 million in 2004), Schiele ($40.1 million in 2011), Zhang Daqian (US$15.2 million in
    // 2016), Keith Haring ($3.86 million in 2019). Or only a record we know was beaten: Kandinsky ($23.3 million in
    // 2016 on Wikipedia; Murnau mit Kirche II sold for £37.2 million in March 2023, CNN and the Guardian).
    textRows: [
      { name: "Frida Kahlo", page: "The Dream (The Bed)", value: "$54.7 million", says: "In November 2025, the painting was sold for $54.7 million at Sotheby", scale: 1e6, year: "2025", record: "The price set a new auction record for a work by a woman artist" },
      { name: "Gustave Caillebotte", page: "Boating Party", value: "$53 million", says: "J. Paul Getty Museum in Los Angeles for $53 million", scale: 1e6, year: "2021", record: "This surpassed the 2019 record for a Caillebotte work of $22 million", recordPage: "Young Man at His Window" },
      { name: "Piet Mondrian", value: "$51 million", page: "Piet Mondrian", says: "The most expensive painting by Mondrian was sold for $51 million in 2022.", scale: 1e6, year: "2022", record: "which beat a previous record of US $50.6 million for his work" },
      { name: "Norman Rockwell", page: "Norman Rockwell", value: "$46 million", says: "The 2013 sale of Saying Grace for $46 million", scale: 1e6, year: "2013", record: "established a new record price for Rockwell" },
      { name: "Gerhard Richter", page: "Gerhard Richter", value: "$44.52 million", says: "his 1986 painting Abstraktes Bild (599) sold for $44.52 million", scale: 1e6, year: "2015", record: "This was exceeded in May 2013 when his 1968 piece Cathedral Square, Milan was sold for $37.1 million" },
      { name: "Georgia O'Keeffe", page: "Georgia O'Keeffe", value: "$44,405,000", says: "1932 painting Jimson Weed/White Flower No. 1 sold for $44,405,000", scale: 1e6, year: "2014", record: "by far the largest price paid for any painting by a female artist" },
      { name: "Johannes Vermeer", page: "Steve Wynn", value: "$30 million", says: "auction for $30 million. With the purchase, he became the first art collector to purchase a Vermeer painting", scale: 1e6, year: "2004", record: "he became the first art collector to purchase a Vermeer painting in over 80 years" },
      { name: "Winslow Homer", page: "John Spoor Broome", value: "$30 million", says: "Microsoft Chairman Bill Gates purchased it for a record price, over $30 million.", scale: 1e6, year: "1998", record: "purchased it for a record price" },
      { name: "Marc Chagall", page: "Marc Chagall", value: "$28.5 million", says: "sold for $28.5 million (with fees) at Sotheby", scale: 1e6, year: "2017", record: "27-year-old $14.85 million auction record" },
      { name: "Banksy", page: "Love Is in the Bin", value: "US$25,327,452", says: "(then equivalent to US$25,327,452 or €21.62M), a record for the artist", scale: 1e6, year: "2021", record: "a record for the artist" },
      { name: "Yoshitomo Nara", page: "Yoshitomo Nara", value: "US$25m", says: "in Hong Kong for HK$195.7m (US$25m), nearly five times its record", scale: 1e6, year: "2019", record: "The new record is also a milestone for Nara" },
      { name: "John Singer Sargent", page: "John Singer Sargent", value: "US$23.5 million", says: "In December 2004, Group with Parasols (A Siesta) (1905) sold for US$23.5 million", scale: 1e6, year: "2004", record: "The previous highest price for a Sargent painting was US$11 million." },
      { name: "Henri de Toulouse-Lautrec", page: "La Blanchisseuse (Toulouse-Lautrec)", value: "US$22.4 million", says: "In November 2005, it was sold for US$22.4 million at auction", scale: 1e6, year: "2005", record: "setting a new record for the artist for a price at auction", recordPage: "Henri de Toulouse-Lautrec" },
      { name: "Gustave Courbet", page: "Femme nue couchée", value: "15.3 million U.S. dollars", says: "for 15.3 million U.S. dollars, four times the previous auction record for a Courbet painting", scale: 1e6, year: "2015", record: "four times the previous auction record for a Courbet painting" },
      // The Rivals was his record; sold again in 2022, for more.
      { name: "Diego Rivera", page: "The Rivals (painting)", value: "$14.1 million", says: "subsequently sold for $14.1 million US (with fees) at the auction of his art collection in November 2022", scale: 1e6, year: "2022", record: "Rivera held the record for highest price at auction for a work by a Latin American artist until November 2021, with his 1931 painting The Rivals.", recordPage: "Diego Rivera" },
      { name: "Berthe Morisot", page: "Berthe Morisot", value: "US$10.9 million", says: "sold for US$10.9 million at a Christie", scale: 1e6, year: "2013", record: "Morisot became the highest priced female artist" },
      { name: "Francisco Goya", page: "Bullfight (Goya)", value: "$7.9 million", says: "Bullfight, Suerte de Varas, Price: $7.9 million", scale: 1e6, year: "1992", record: "When the museum bought the painting at auction in 1992, it shattered the artist" },
      { name: "Yayoi Kusama", page: "Yayoi Kusama", value: "US$7.1 million", says: "from her Infinity Nets series sold for US$7.1 million at Christie", scale: 1e6, year: "2014", record: "making Kusama then the most expensive living female artist at auction" },
      { name: "Diego Velázquez", page: "Art auction", value: "$5.5 million", says: "Portrait of Juan de Pareja sold for $5.5 million", scale: 1e6, year: "1970", record: "The sale tripled the previous world record" },
      { name: "Mary Cassatt", page: "Mary Cassatt", value: "$4,072,500", says: "the record price of $4,072,500 being set in 1996", scale: 1e6, year: "1996", record: "the record price of $4,072,500" },
      // In pounds or euros, ranked by their dollar value then.
      { name: "J. M. W. Turner", page: "Harry Primrose, 8th Earl of Rosebery", value: "£30.3m", says: "the painting Rome, From Mount Aventine by J. M. W. Turner for £30.3m", scale: 1e6, n: 49.9, year: "2014", record: "this was later beaten by Rome, From Mount Aventine in December 2014, which sold for £30.3m", recordPage: "Modern Rome – Campo Vaccino" },
      // Above the 2012 record the page names (Peinture (Etoile Bleue), "a record price for the artist at auction").
      { name: "Joan Miró", page: "Joan Miró", value: "24,571,250 GBP", says: "London for 24,571,250 GBP", scale: 1e6, n: 31.7, year: "2017", record: "a record price for the artist at auction" },
      { name: "John Constable", page: "Thyssen-Bornemisza Museum", value: "€25.8 million", says: "was sold in London the following year for €25.8 million", scale: 1e6, n: 33.1, year: "2012", record: "The Lock sells for a record £22.4million" },
      { name: "Camille Pissarro", page: "Camille Pissarro", value: "£19.9M", says: "in London for £19.9M, nearly five times the previous record", scale: 1e6, n: 32.8, year: "2014", record: "nearly five times the previous record" },
    ],
    // The record holders before them (table 1: Correggio, Murillo, van Dyck) and famous painters with no price on
    // Wikipedia are free, and still real names: "michelangelo" or "sorolla" is never read as an answer.
    knownOnly: [{ tables: [1], name: "Artist" }],
    knownNames: [
      "Michelangelo", "Caravaggio", "Hokusai", "Katsushika Hokusai", "Bob Ross", "Edgar Degas", "Degas", "El Greco",
      // No sale Wikipedia calls their record, or only one we know was beaten (coordinator, Nov 18).
      "Salvador Dalí", "Dalí", "Raphael", "Egon Schiele", "Schiele", "Keith Haring", "Haring", "Zhang Daqian",
      "Chang Dai-chien", "Wassily Kandinsky", "Kandinsky", "Vasily Kandinsky",
      "Joaquín Sorolla", "Sorolla", "Jeff Koons", "Damien Hirst", "Fernando Botero", "Paul Klee", "Andrew Wyeth",
      "Wyeth", "Henri Rousseau", "Leonardo DiCaprio", "Sigmund Freud", "Donatello", "Auguste Rodin", "Rodin",
      "Jan van Eyck", "Hieronymus Bosch", "Pieter Bruegel", "Albrecht Dürer", "Artemisia Gentileschi",
      // Coverage audit (Nov 13): these read as "not one of the painters" (surnames alone, and painters left out).
      "James McNeill Whistler", "Whistler", "Bruegel", "Brueghel", "Dürer", "Van Eyck", "Klee", "Botero",
      "Gentileschi", "Koons", "Ai Weiwei",
    ],
  },
  {
    id: "farm-products",
    debut: true,
    category: "Oddball",
    title: "Farm products worth the most worldwide",
    noun: "farm products",
    prompt: "Name the 10 crops and livestock products with the highest production value worldwide (FAO, 2016)",
    page: "List of most valuable crops and livestock products",
    // FAO's gross production value of 50 crops and livestock products, reported for 2016.
    tables: [0],
    name: "Crop or Livestock",
    value: "Value",
    metric: "Production value (2016)",
    unit: " billion",
    dataAsOf: "2016",
    nameFromText: true,
    // A catch-all, not a product: naming vegetables is free.
    skip: ["Vegetables, not elsewhere specified"],
    // FAO's item names, as people say them. Seed cotton and cotton lint are one crop (the better row ranks).
    rename: {
      "Rice, paddy": "Rice",
      "Pig, meat": "Pork",
      "Cattle, meat": "Beef",
      "Cow's milk, whole fresh": "Cow's milk",
      "Chicken, meat": "Chicken",
      Maize: "Corn",
      "Eggs, hen, in shell": "Eggs",
      "Seed cotton": "Cotton",
      "Cotton lint": "Cotton",
      "Buffalo milk, whole fresh": "Buffalo milk",
      "Onions, dry": "Onions",
      "Sheep, meat": "Lamb and mutton",
      "Cucumbers and gherkins": "Cucumbers",
      "Goat, meat": "Goat meat",
      "Mangos, mangosteens, guavas": "Mangoes",
      "Eggs, other bird, in shell": "Other birds' eggs",
      "Groundnuts, with shell": "Peanuts",
      "Chilis and peppers, green": "Chili peppers",
      "Tangerines, mandarins, clementines, satsumas": "Tangerines",
      "Cabbages and other brassicas": "Cabbages",
      "Peaches, nectarines": "Peaches",
      "Tobacco, unmanufactured": "Tobacco",
      "Coffee, green": "Coffee",
      "Lettuce, chicory": "Lettuce",
      "Rubber, natural": "Natural rubber",
      "Peas, green": "Green peas",
    },
    // The food's own article, not the animal's or the plant's: "Chicken" (the bird) has "Rooster" and "Hen".
    articles: {
      Pork: "Pork",
      Beef: "Beef",
      "Cow's milk": "Milk",
      Chicken: "Chicken as food",
      Corn: "Maize",
      Eggs: "Eggs as food",
      Soybeans: "Soybean",
      Potatoes: "Potato",
    },
    // The food articles' redirects are mostly genes, dishes, farming and misspellings ("Lr34", "Knee-high by the
    // fourth of July", "Benefits of Drinking Milk"): the names people say are below.
    noRedirects: true,
    // Article titles and FAO's lists of several fruits in one item.
    junkAliases: [
      "Chicken as food", "Eggs as food", "Peaches, nectarines", "Tangerines, mandarins, clementines, satsumas",
      "Mangos, mangosteens, guavas", "Rubber, natural", "Peas, green",
    ],
    aliases: {
      Rice: ["paddy", "rice paddy", "white rice", "brown rice"],
      Pork: ["pig", "pigs", "pig meat", "pigmeat", "pork meat", "hog", "hogs", "swine", "bacon", "ham"],
      Beef: ["cattle", "cow", "cows", "cattle meat", "cow meat", "bovine meat", "steak", "veal", "beef meat"],
      // Not "dairy" or "poultry": a kind of product alone never hands over the one answer of that kind.
      "Cow's milk": ["milk", "cow milk", "cows milk", "dairy milk", "whole milk"],
      Chicken: ["chicken meat", "chickens", "hen", "hens", "chicken breast"],
      Corn: ["maize", "corn", "indian corn"],
      Wheat: ["wheat grain"],
      // Singular too: "chicken egg" went to Chicken, whose name starts it (judge).
      Eggs: ["egg", "hen eggs", "chicken eggs", "hens eggs", "hen egg", "chicken egg", "hens egg", "chickens egg", "chickens eggs"],
      Soybeans: ["soybean", "soy", "soya", "soy beans", "soya beans"],
      Potatoes: ["potato", "spuds"],
      Tomatoes: ["tomato"],
      Sugarcane: ["sugar cane", "sugar"],
      Grapes: ["grape"],
      "Buffalo milk": ["buffalo"],
      Apples: ["apple"],
      Onions: ["onion"],
      "Lamb and mutton": ["lamb", "mutton", "sheep", "sheep meat"],
      Cucumbers: ["cucumber", "gherkins", "pickles"],
      Bananas: ["banana"],
      "Goat meat": ["goat", "goats"],
      "Oil palm fruit": ["oil palm", "palm fruit"],
      Cassava: ["yuca", "manioc", "tapioca"],
      Watermelons: ["watermelon"],
      Rapeseed: ["canola"],
      Mangoes: ["mango", "mangos", "guava", "guavas", "mangosteen"],
      "Other birds' eggs": ["duck eggs", "quail eggs", "goose eggs", "duck egg", "quail egg", "goose egg"],
      Peanuts: ["peanut", "groundnuts", "groundnut"],
      "Chili peppers": ["chili", "chilli", "chilies", "chillies", "chili pepper", "peppers", "green peppers"],
      "Sweet potatoes": ["sweet potato"],
      Oranges: ["orange"],
      Eggplants: ["eggplant", "aubergine", "aubergines"],
      Olives: ["olive"],
      "Sunflower seeds": ["sunflower", "sunflowers"],
      Tangerines: ["tangerine", "mandarins", "mandarin", "clementines", "satsumas"],
      Cabbages: ["cabbage"],
      Strawberries: ["strawberry"],
      Peaches: ["peach", "nectarines"],
      "Natural rubber": ["rubber"],
      "Green peas": ["peas", "pea"],
    },
    // Fish and seafood are not farm products in FAO's count; the rest are products below the 50. Free, and real
    // names, so "pears" is never read as peas nor "oats" as goat.
    knownNames: [
      "Fish", "Salmon", "Tuna", "Shrimp", "Seafood", "Cocoa", "Cocoa beans", "Cacao", "Chocolate", "Turkey", "Duck",
      "Cheese", "Butter", "Yogurt", "Honey", "Sugar beet", "Carrots", "Lemons", "Limes", "Avocados", "Pineapples",
      "Pears", "Plums", "Cherries", "Blueberries", "Raspberries", "Oats", "Sorghum", "Millet", "Quinoa", "Lentils",
      "Beans", "Chickpeas", "Almonds", "Cashews", "Walnuts", "Pistachios", "Coconuts", "Vanilla", "Cinnamon",
      "Black pepper", "Melons", "Cantaloupe", "Honeydew", "Pumpkins", "Broccoli", "Cauliflower", "Carrot", "Wine",
      "Beer", "Bread", "Pasta", "Tofu", "Hops", "Wool", "Flax", "Hemp", "Grains", "Cereals",
      // Coverage audit: "hay" was corrected to Pork (its "ham"), "sheep milk" to Lamb and mutton, "meat" to Goat meat
      // and "fruit" to Oil palm fruit. Other milks, fodder and kinds of product are real names, free.
      "Hay", "Alfalfa", "Silage", "Sheep milk", "Sheep's milk", "Goat milk", "Goat's milk", "Camel milk", "Meat",
      "Fruit", "Fruits", "Vegetables", "Veg", "Grain", "Dairy", "Poultry", "Livestock", "Crops", "Nuts", "Berries",
      "Avocado", "Coconut", "Lemon", "Pineapple", "Pear", "Cherry", "Pumpkin",
    ],
  },
  // Nov 13: candidates for the week of Nov 16 (Today's lists). Billionaire cities, Grand Slam titles and wine went to
  // free play (the coordinator and the judges, Nov 13), so they carry no `debut`.
  {
    id: "billionaire-cities",
    category: "Business",
    title: "Cities with the most billionaires",
    noun: "cities",
    placesIn: "world",
    prompt: "Name the 10 cities where the most billionaires live (Hurun Global Rich List 2026)",
    page: "List of cities by number of billionaires",
    // Hurun's 2026 count, 32 cities deep. The page's Forbes table (2025) stops at 10, all of them in Hurun's too.
    tables: [1],
    name: "City",
    value: "Billionaires",
    metric: "Billionaires (Hurun 2026)",
    dataAsOf: "2026",
    also: CITIES,
    universe: "capitals",
    // Where New York's rich live, as on skyscraper-cities.
    aliases: { "New York City": ["Manhattan"] },
  },
  {
    id: "winter-olympics-countries",
    debut: true,
    category: "Sports",
    // Ranked by all medals, not golds (the page's own top 10 orders by gold: Canada #4, Finland out).
    title: "Countries with the most Winter Olympic medals (total)",
    noun: "countries",
    prompt: "Name the 10 countries with the most Winter Olympic medals of all time (gold, silver and bronze together)",
    page: "All-time Olympic Games medal table",
    // The Winter Games' total column, of today's teams and the defunct ones (the Soviet Union, East Germany).
    tables: [0, 2],
    name: 0,
    value: 10,
    metric: "Winter Olympic medals",
    universe: "countries",
    // Russia's athletes in 2022 (32 medals) are an entry of their own, as Olympic Athletes from Russia (2018) is: "roc"
    // is theirs (intent.ts) and none of Taiwan's names are, though "ROC" is one of them (the judge, Nov 13). Taiwan's
    // table name, so its miss shows its 0.
    rename: { "Chinese Taipei": "Taiwan", ROC: "Russian Olympic Committee" },
    notCountries: ["Russian Olympic Committee"],
    junkAliases: [
      "Swedish sin", "Folkland", "Britain's languages", "Great Britain's languages", "Council Union", "Soviet order",
      "People's republic of russia", "United states of soviet russia", "European USSR", "De", "Modern day China",
    ],
  },
  {
    id: "grand-slam-titles",
    category: "Sports",
    title: "Tennis players with the most Grand Slam singles titles",
    noun: "tennis players",
    prompt: "Name the 10 tennis players, men or women, with the most Grand Slam singles titles",
    page: "List of Grand Slam and related tennis records",
    // The all-time singles leaders, men's and women's tables together (everyone with 8 or more).
    tables: [11, 12],
    name: "Player",
    value: "Titles",
    metric: "Grand Slam singles titles",
    people: true,
    // The table's name is a redirect to her article.
    articles: { "Helen Wills Moody": "Helen Wills" },
    // The tables' footer row.
    skip: ["Top 10"],
    // Her name for most of her titles, and the nicknames fans use.
    aliases: {
      "Margaret Court": ["Margaret Smith"],
      "Rafael Nadal": ["Rafa"],
      "Roger Federer": ["FedEx"],
      "Pete Sampras": ["Pistol Pete"],
      // Djokovic as it sounds (the judge, Nov 13).
      "Novak Djokovic": ["Jokovic", "Jokovich", "Novak Jokovic"],
    },
    // Relatives, a church, a foundation, an achievement and social handles among the redirects.
    junkAliases: [
      "Jelena Djokovic", "Jelena Ristić", "@DjokerNole", "No1e", "Victory Life Center", "Victory Life Centre",
      "Serena Slam", "@serenawilliams", "Olympia Ohanian", "Fundación Rafa Nadal", "@RafaelNadal", "Charlene Riva Federer",
      "Myla Rose Federer", "Charlene Federer", "Myla Federer", "Darth Federer", "Superduperhuman", "Roger Fedora",
      "@rogerfederer", "Helen Wills Moody Eileen",
    ],
    // Famous players with no Grand Slam singles title: free, and real names.
    knownNames: [
      "Nick Kyrgios", "Anna Kournikova", "Tim Henman", "Casper Ruud", "Stefanos Tsitsipas", "Holger Rune", "Taylor Fritz",
      "Ben Shelton", "Frances Tiafoe", "Tommy Paul", "Jack Draper", "Alex de Minaur", "Andrey Rublev", "Grigor Dimitrov",
      "Gaël Monfils", "Jo-Wilfried Tsonga", "Tomáš Berdych", "David Ferrer", "Milos Raonic", "Kei Nishikori",
      "David Nalbandian", "Tommy Haas", "Marcelo Ríos", "John Isner", "Jessica Pegula", "Ons Jabeur", "Jelena Janković",
      "Dinara Safina", "Agnieszka Radwańska", "Elina Svitolina", "Karolína Plíšková", "Jasmine Paolini",
      "Qinwen Zheng", "Zheng Qinwen", "Amanda Anisimova", "Elena Dementieva", "Bob Bryan", "Mike Bryan",
      "Bryan brothers", "Leander Paes",
    ],
    // Every champion of the four majors is an answer, with the career total the champions-by-year cells count
    // ("John McEnroe (7/7)"): "McEnroe: 7".
    also: [
      ...["Australian Open", "French Open", "Wimbledon", "US Open"].flatMap((col) => [
        { page: "List of Grand Slam men's singles champions", tables: [2], name: col, counts: true },
        { page: "List of Grand Slam women's singles champions", tables: [1], name: col, counts: true, rename: SLAM_NAMES },
      ]),
    ],
  },
  {
    id: "wine-countries",
    category: "Business",
    title: "Countries that produce the most wine",
    noun: "countries",
    prompt: "Name the 10 countries that produce the most wine (2021, by weight)",
    page: "List of wine-producing countries",
    tables: [0],
    name: "Country",
    value: "Production",
    metric: "Wine produced (2021)",
    unit: " tonnes",
    dataAsOf: "2021",
    universe: "countries",
    // The rows link each country's wine article, whose redirects are regions and blends ("Stellenbosch", "Cape
    // blend"): the country's own names come from its own article.
    articles: { Australia: "Australia", Chile: "Chile", "South Africa": "South Africa" },
    junkAliases: ["Wine from the United Kingdom"],
    // Wine words, not countries: free, and real names, so "napa" is never read as Nepal nor "port" as a country.
    knownNames: [
      "Champagne", "Bordeaux", "Burgundy", "Bourgogne", "Napa", "Napa Valley", "Sonoma", "Rioja", "Chianti", "Tuscany",
      "Prosecco", "Port", "Porto", "Sherry", "Madeira", "Tokaji", "Cava", "Barolo", "Mosel", "Alsace", "Provence",
      "Merlot", "Malbec", "Shiraz", "Syrah", "Cabernet", "Cabernet Sauvignon", "Sauvignon Blanc", "Pinot Noir",
      "Pinot Grigio", "Chardonnay", "Riesling", "Zinfandel", "Rosé", "Sake", "Mead", "Cider",
    ],
  },
  // Nov 13: candidates for the week of Nov 23 (Today's lists).
  {
    id: "life-expectancy-countries",
    debut: true,
    category: "Science",
    title: "Countries with the highest life expectancy",
    noun: "countries",
    prompt: "Name the 10 countries with the highest life expectancy at birth (UN, 2023)",
    page: "List of countries by life expectancy",
    // The UN's 2023 figures (World Population Prospects), every country and territory. The WHO table ranks member
    // states only but is from 2019; the UN's is four years newer.
    tables: [1],
    name: "Locations",
    value: "overall / at birth",
    metric: "Life expectancy at birth (UN, 2023)",
    unit: " years",
    dataAsOf: "2023",
    universe: "countries",
    // Sovereign states only: the table's territories (Hong Kong #1, French Polynesia, Réunion, Macau) are free.
    // The table leaves out places under 50,000 people, but its note gives the UN's figures for Monaco and San Marino,
    // both above Japan: they rank from it (the judge, Nov 13: "Monaco isn't in this ranking" told the player who
    // knew the famous answer that they were wrong).
    textRows: [
      { name: "Monaco", value: "86.37", says: "Monaco (LE 86.37 years" },
      { name: "San Marino", value: "85.71", says: "San Marino (LE 85.71 years" },
    ],
    // Liechtenstein has no UN figure on the page (the World Bank's note gives 84.20 for 2024), so it stays free. The
    // UN's own data (WPP 2024, 2023) gives it 83.63, below Spain's 83.67: the top 10 is right without it (checked
    // Nov 13). Vatican City has no figure anywhere.
    skip: [...DEPENDENCIES, "Liechtenstein", "Vatican City"],
    // Monaco's best-known district: "monte carlo" said it isn't in the ranking, with Monaco #1 (coverage audit).
    aliases: { Monaco: ["Monte Carlo"] },
    // The other countries the UN table leaves out, with the CIA's 2024 figure.
    also: [
      {
        tables: [5],
        name: "Country",
        value: "All",
        where: { col: "Country", match: /^(Nauru|Tuvalu|Palau|Marshall Islands|Saint Kitts and Nevis)$/ },
        dated: { label: "2024", source: "CIA", unit: " years" },
      },
    ],
  },
  {
    id: "happiest-countries",
    debut: true,
    category: "Culture",
    title: "Happiest countries (World Happiness Report 2026)",
    noun: "countries",
    prompt: "Name the 10 happiest countries in the 2026 World Happiness Report",
    page: "World Happiness Report",
    // The 2026 report's ranking: people's own rating of their lives, 0 to 10, averaged over 2023 to 2025.
    tables: [0],
    name: "Country or region",
    value: "Life evaluation",
    // The table is in the report's own order, from unrounded scores: Czechia #20 and the UAE #21 both show 6.821
    // (the judge, Nov 13: the UAE read #20).
    keepOrder: true,
    metric: "Life rating, 0 to 10 (2026 report)",
    dataAsOf: "2026",
    universe: "countries",
    // Countries no report has ranked (Gallup doesn't poll them), the rich-and-happy guesses among them: a figure that
    // says so, the way Bhutan's says "#95 in the 2019 report" (the judge, Nov 13). Not every country without a
    // figure: the page has no 2014, 2015 or 2021 table, which may rank one (Djibouti).
    notes: Object.fromEntries(["Monaco", "Liechtenstein", "San Marino", "Vatican City", "North Korea"].map((c) => [c, "not in any report"])),
    // Every country is an answer. A dependency no report ranks is free (Greenland, the Faroe Islands); the two some
    // report ranks stay (Hong Kong #90, Puerto Rico in 2016). An old table's "Europe" row is no country.
    skip: [...DEPENDENCIES.filter((d) => d !== "Hong Kong" && d !== "Puerto Rico"), "Europe"],
    // A country the 2026 report leaves out shows its rank in the latest earlier report that has it (2025 back to
    // 2013): Bhutan, of Gross National Happiness, "#95 in the 2019 report". The page's headings name the years.
    also: ["2025", "2024", "2023", "2022", "2020", "2019", "2018", "2017", "2016", "2013"].map((year, i) => ({
      tables: [i + 1],
      // "Country or region" in the newer tables, "Country" in the older.
      name: "Country",
      rename: { "Somaliland region": "Somaliland" },
      dated: { rank: "Rank", label: `the ${year} report` },
    })),
    // Older tables' names, written as an index sorts them.
    junkAliases: ["Congo, Republic of", "Congo, Democratic Republic of", "Somaliland region"],
  },
  {
    id: "australia-cities",
    debut: true,
    category: "Geography",
    title: "Largest cities in Australia",
    noun: "cities",
    placesIn: "Australia",
    prompt: "Name the 10 most populous cities in Australia (urban areas, 2025)",
    page: "List of cities in Australia by population",
    // The ABS's significant urban areas (June 2025 estimates), 103 of them: a city with the suburbs it has grown into.
    // By this count Melbourne passed Sydney in 2023. Alice Springs (#50) has exactly Mount Gambier's 30,875, and so
    // does the ABS cube the page cites (32180DS0004, Table 2, June 2025): a coincidence, not a slip (checked Nov 13).
    tables: [1],
    name: "Significant Urban Area",
    value: "June 2025",
    metric: "Population (urban area, 2025)",
    dataAsOf: "2025",
    // The areas that join two places by their main one; the other place is an alias ("queanbeyan" is Canberra's).
    rename: {
      "Gold Coast–Tweed Heads": "Gold Coast",
      "Newcastle–Maitland": "Newcastle",
      "Canberra–Queanbeyan": "Canberra",
    },
    // The 50 largest urban centres (2021 census), with their census count. Not the towns the table places inside one
    // city's urban area (its column 9 names it): Melton and Sunbury are Melbourne's, Blue Mountains Sydney's, Gawler
    // Adelaide's, so by this list's own count they are part of #1, #2 and #5 and free, like Fremantle (the judge, Nov
    // 13). The parts of joined areas ("Newcastle–Maitland") stay: they merge into their area.
    also: [{ tables: [3], name: "Urban centre", value: 2, dated: { label: "2021 census" }, where: { col: 9, match: /^$|–/ } }],
    // Builder's fan run (Nov 13): "greater sydney" found nothing; Gosford is the Central Coast's main town. Coverage
    // audit (Nov 13): "newie" found nothing.
    aliases: { Sydney: ["Greater Sydney"], Perth: ["Greater Perth"], "Central Coast": ["Gosford"], Newcastle: ["Newy", "Newie"] },
    // To Australians "south coast" is the NSW South Coast, not the Gold Coast (the judge, Nov 13). "South Coast,
    // Queensland" stays.
    junkAliases: ["South Coast"],
    // Suburbs, towns and sights inside the urban areas, and places that aren't cities: free, and real names.
    knownNames: [
      "Fremantle", "Parramatta", "Surfers Paradise", "Noosa", "Noosa Heads", "Bondi", "Bondi Beach", "St Kilda",
      "Manly", "Uluru", "Ayers Rock", "Great Barrier Reef", "Kakadu", "Whitsundays",
      "Melton", "Sunbury", "Blue Mountains", "Gawler",
      // Coverage audit (Nov 13): towns the urban areas hold, which read as "not one of the cities".
      "Caloundra", "Maroochydore", "Mooloolaba", "Mandurah", "Penrith", "Ipswich", "Frankston", "Dandenong", "Wyong",
      "Mount Barker",
    ],
  },
  // Nov 20, second round: candidates for the last open day of Dec 6-13 and its spares (Geography, Culture, Oddball,
  // Sports). Dropped before building: TV series by Emmy wins (the records page has no such table), countries by
  // Michelin-starred restaurants (the guide's table groups them: "Nordic countries", "Great Britain and Ireland"), the
  // most valuable sports teams (Forbes 2025: the Bears and the Yankees tie at #10), countries by Starbucks stores and
  // by chess grandmasters (no table), English speakers by country (figures of mixed kinds: Egypt's counts "at least an
  // intermediate level"), and the northernmost capitals (two capital lists in one week; high-capitals is the better).
  {
    id: "populous-islands",
    debut: true,
    category: "Geography",
    title: "Most populous islands",
    noun: "islands",
    placesIn: "world",
    prompt: "Name the 10 islands with the most people living on them",
    page: "List of islands by population",
    // Every island with a figure (216), each from its latest census or estimate. Afro-Eurasia, the Americas and
    // mainland Australia have no rank ("–"): landmasses, not islands, so a guess at one is free.
    tables: [0],
    rankedOnly: true,
    name: "Island",
    value: "Population",
    metric: "Population",
    dataAsOf: "2020–2024",
    // Each island's country, as on islands: "japan" offers Honshu and Kyushu to choose from.
    countryCol: "Countries",
    // The names the islands list uses.
    rename: { "Honshū": "Honshu", "Kyūshū": "Kyushu", "Hokkaidō": "Hokkaido" },
    // The table links two of them to their geography articles.
    articles: { Madagascar: "Madagascar", Taiwan: "Taiwan" },
    // Salsette's 23,729,378 is the island article's "(estimated) [citation needed]", more than its whole metropolitan
    // region (seven times the island's area), and it decided #10 (list judge, Nov 20). The latest sourced figure is the
    // 2011 census of the three cities the table's note says it holds ("Composed of Greater Mumbai, Thane and
    // Mira-Bhayandar"), an upper bound, since Thane's area runs onto the mainland. Mumbai: "In the 2011 census, Mumbai
    // had a population of 12,442,373 inhabitants"; Thane: "The population of Thane according to the 2011 census is
    // 1,886,941 people"; Mira-Bhayandar: "The 2011 India census recorded a population of 809,378". 15,138,692 puts it
    // #13, below Sulawesi; Hispaniola (22,278,000) is #10 and Sri Lanka (22,000,000) #11.
    overrides: {
      Salsette: {
        value: "15,138,692",
        source: "2011 census of Greater Mumbai, Thane and Mira-Bhayandar (their articles), the cities on the island",
      },
    },
    notes: { Salsette: "2011 census of its cities" },
    // The table names the row "Unguja (Zanzibar)", whose bracket the name loses: "zanzibar" found nothing.
    // Formosa is Taiwan's historic name, not a word of Kinmen's (audit, Dec 11).
    aliases: { Unguja: ["Zanzibar", "Zanzibar Island"], Taiwan: ["Formosa"] },
    // Mainland Australia is one of the table's unranked landmasses, so "australia" is free, not Tasmania (#78) to
    // confirm (list judge, Nov 20). "tasmania" still is.
    landmassCountries: ["Australia"],
    // Redirects that are no name for the island (flags, province codes, a region, a misnamed pair), as on islands, and
    // Iceland's own name, which Montreal's island had ("island" was the Island of Montreal).
    junkAliases: [
      "Borneo flags", "New Guinea Man", "Sumatera Celebes", "ID-SM", "ID-JW", "Eastern Sumatra", "Ísland", "Politic in eire",
      "Politic of eire", "Daishan County", "Zhongguo",
    ],
  },
  {
    id: "high-capitals",
    debut: true,
    category: "Geography",
    title: "Highest capital cities",
    noun: "capital cities",
    placesIn: "world",
    prompt: "Name the 10 national capitals that sit highest above sea level",
    page: "List of capital cities by elevation",
    // The capitals of the UN's members and observers (197 rows). A country with two capitals has a row for each:
    // Bolivia's seat of government (La Paz) and its constitutional capital (Sucre) both rank. Only capitals are
    // answers: Denver or Cusco is free, as on capitals.
    tables: [0],
    name: "Capital",
    value: "Elevation (m)",
    metric: "Elevation above sea level",
    unit: " m",
    // Baku is 28 m below sea level.
    signed: true,
    // The capitals of places that are no UN member or observer (Taipei, Pristina, Nuuk), from the page's second
    // table: free, and real names.
    knownOnly: [{ tables: [1], name: "Capital" }],
    // Famous high cities that are no national capital: free, and never corrected into one.
    knownNames: ["Denver", "Lhasa", "Cusco", "Cuzco", "El Alto", "Johannesburg", "Shimla", "Potosí", "Potosi", "Leh", "Xining"],
    // The capitals universe's spelling, as on capitals: "ulan bator" found nothing while "ulaanbaatar" was #20 (list
    // judge, Nov 20).
    aliases: { Ulaanbaatar: ["Ulan Bator"] },
    // Redirects that are a museum, a square, a zoo, a mountain, a temple, a district or a code, not the city, and an
    // era ("Asmara under Italy"). Below the top 10, the redirects the list judge named (Nov 20): an event, a migration,
    // a fountain, a citizenship, a suburb, an oil field and other things in or about the city, none of them its name.
    junkAliases: [
      "Addis Ababa Museum", "Tewodros Square", "Asmara under Italy", "Asmara under Italian rule", "Asmara, Ethiopia",
      "Sana'a Zoo", "Jabal Nuqm", "Chocolate santafereño", "Gringolandia", "Changzamthok", "Changangkha", "KE-110",
      "MX-DIF", "Capital District", "Distrito Capital",
      "Liberation from the Alberoni Occupation", "Immigration to Madrid", "Brasília, Taguatinga", "Antrim, Ontario", "NCBL",
      "Technically Beautiful", "Roman Catholicism in Rome", "St. Joseph's Fountain", "Vatican citizenship", "Catholic City",
      "Cecchignola", "6-resurrection", "Baku Oilfields", "Baku Today",
      ...CAPITAL_OF,
    ],
  },
  {
    id: "languages-countries",
    debut: true,
    category: "Culture",
    title: "Countries with the most living languages",
    noun: "countries",
    prompt: "Name the 10 countries with the most living languages (Ethnologue 2019, not counting immigrants' languages)",
    page: "List of countries by number of languages",
    // Ethnologue's 22nd edition (2019), every country and territory: the languages established there, not the ones
    // recent immigrants brought (the US's 116 and Australia's 93 are left out; with them the same ten lead).
    tables: [0],
    name: "Country or territory",
    value: "Established",
    metric: "Living languages established there (Ethnologue, 2019)",
    dataAsOf: "2019",
    universe: "countries",
    // The names the other country lists use.
    rename: {
      "China (mainland only)": "China",
      "Côte d’Ivoire": "Ivory Coast",
      Congo: "Republic of the Congo",
      Czechia: "Czech Republic",
      Vatican: "Vatican City",
      Pitcairn: "Pitcairn Islands",
    },
    // Places where nobody lives: free.
    skip: [
      "Antarctica", "Bouvet Island", "Heard Island and McDonald Islands", "French Southern Territories",
      "South Georgia and the South Sandwich Islands", "U.S. Minor Outlying Islands",
    ],
    // Redirects to Zambia's article about its games, from the country lists.
    junkAliases: ["Zambian sports", "Traditional Zambian games", "Indigenous Zambian games"],
    // On a list about languages a language's name is the language, free as "hindi" and "arabic" always were: "english"
    // and "welsh" cost a life as the United Kingdom (#100), "spanish" as Spain, "chinese" handed over China (list judge,
    // Nov 20). Every country form that names a language with its own Wikipedia (wikipedia-languages; aliases.test.ts
    // checks), and the other usual names of those languages. Demonyms that are no language ("american", "nigerian",
    // "mexican") still name their country.
    notCountryForms: [
      "English", "Welsh", "Irish", "Chinese", "Japanese", "Korean", "German", "French", "Italian", "Spanish", "Portuguese",
      "Russian", "Dutch", "Swedish", "Norwegian", "Danish", "Finnish", "Icelandic", "Luxembourgish", "Maltese", "Greek",
      "Turkish", "Polish", "Czech", "Slovak", "Hungarian", "Romanian", "Bulgarian", "Serbian", "Croatian", "Slovene",
      "Slovenian", "Bosnian", "Albanian", "Macedonian", "Ukrainian", "Belarusian", "Lithuanian", "Latvian", "Estonian",
      "Georgian", "Armenian", "Azerbaijani", "Azeri", "Kazakh", "Uzbek", "Tajik", "Turkmen", "Kyrgyz", "Persian", "Nepali",
      "Mongolian", "Burmese", "Thai", "Lao", "Vietnamese", "Indonesian", "Filipino", "Fijian", "Samoan", "Tongan", "Somali",
      "Malagasy", "Greenlandic",
    ],
  },
  {
    id: "wikipedia-languages",
    debut: true,
    category: "Oddball",
    title: "Languages with the most Wikipedia articles",
    noun: "languages",
    prompt: "Name the 10 languages whose Wikipedia has the most articles",
    page: "List of Wikipedias",
    // Every open language edition (348), by its article count when the page was last updated. Bots wrote most of
    // Cebuano's and Swedish's articles.
    tables: [0],
    // The "Language" column (the one before it is each edition's name in its own language).
    name: 2,
    value: "Articles",
    metric: "Articles in that language's Wikipedia",
    unit: " articles",
    dataAsOf: "December 2026",
    // The edition's own name ("English Wikipedia") is an alias, with its redirects ("enwiki").
    aliasCols: [0],
    // The names players use for a language, which its redirects lack (list judge, Nov 20): "bisaya" was offered as
    // Bislama, "flemish" only as West Flemish (#186), and "farsi", "filipino", "castilian" and "espanol" found nothing.
    // Most Cebuano speakers call it Bisaya or Binisaya (Cebuano language); the Southern Min edition "mainly uses the
    // Taiwanese Hokkien dialect" (Southern Min Wikipedia).
    aliases: {
      Chinese: ["Mandarin", "Mandarin Chinese", "Putonghua", "Zhongwen"],
      Cebuano: ["Bisaya", "Binisaya"],
      Dutch: ["Flemish", "Nederlands"],
      Persian: ["Farsi"],
      Tagalog: ["Filipino"],
      Spanish: ["Castilian", "Castellano", "Español"],
      "Southern Min": ["Hokkien", "Taiwanese Hokkien", "Min Nan", "Minnan"],
      // Their names in the language itself and other common names (the week's audit, Dec 6: "masri" offered Māori,
      // "slovenian", "bahasa indonesia" and "bokmal" found nothing, "svenska" and "polski" weren't answers).
      "Egyptian Arabic": ["Masri", "Masry"],
      Swedish: ["Svenska"],
      Polish: ["Polski"],
      Russian: ["Russkiy"],
      Waray: ["Waray-Waray"],
      Portuguese: ["Português", "Portugues", "Brazilian Portuguese"],
      Indonesian: ["Bahasa Indonesia"],
      Norwegian: ["Bokmål", "Bokmal", "Norwegian Bokmål", "Norsk"],
      Finnish: ["Suomi"],
      Hungarian: ["Magyar"],
      Japanese: ["Nihongo"],
      Czech: ["Čeština", "Cestina"],
      Turkish: ["Türkçe", "Turkce"],
      Catalan: ["Català"],
      Basque: ["Euskara"],
      Galician: ["Galego"],
      Welsh: ["Cymraeg"],
      Irish: ["Gaeilge"],
      Slovene: ["Slovenian"],
      // Their redirects' names and misspellings (ranks 11+ take only cached redirects, and this container's cache has
      // none for them; their other redirects named speakers, a religion and "Indian language").
      Hindi: ["Hindi language", "Hindhi", "Hindee", "Standard Hindi", "Modern Standard Hindi"],
      Urdu: ["Urdu language", "Urdoo", "Standard Urdu"],
    },
    // Three second editions in a language are told apart only in brackets ("Norwegian (Nynorsk)"), which a row's name
    // loses, so they merge into the first (Bokmål's Norwegian, #28). Their own names are free, and never corrected
    // into another language ("sorani" was Somali).
    knownNames: ["Nynorsk", "Norwegian Nynorsk", "Sorani", "Sorani Kurdish", "Central Kurdish", "Taraškievica"],
    // Redirects to the language's article that are about its speakers, words or places, a person's name, and the
    // halves of two names in brackets ("Chinese (written vernacular Chinese)").
    junkAliases: [
      "vernacular Chinese)", "Narkamaŭka orthography)", "English the Global Language", "English speaking",
      "English Language Word Count", "English speakers", "English vocabulary", "Number of English words", "English-speaker",
      "Non-English", "English-language debut", "English lexicon", "English medium", "Blended English", "English vernacular",
      "Vernacular english", "German-speaking", "German-speakers", "Deutschkenntnisse", "German as a foreign language",
      "German-speaking peoples", "German speech", "German language in South Africa", "Germanophones", "German-speaking people",
      "German vocabulary", "French-speaking", "French words and phrases", "French words", "French vocabulary",
      "French language in Europe", "French language in India", "French word", "French speakers", "French numerals", "François",
      "French language in Asia", "French language in Oceania", "French language in Polynesia", "French numbers",
      "Dutch speaking", "Dutch vocabulary", "Dutch-speaking area", "Dutch-speaking world", "Dutch-speaking Europe", "Dutch word",
      "Dutch in South Africa", "Polder Dutch", "Poldernederlands", "Spanish language in Africa", "Spanish language in Asia",
      "Spanish language morphology", "Spanish language etymology", "Spanish language vocabulary", "Spanish in Africa",
      "African Spanish", "Russian words", "Russian term", "Russian speaker", "PYCCKNN R3bIK", "Italian word", "Italianized",
      "Polish word", "Lang-pl", "Polish syntax",
    ],
  },
  {
    id: "golf-countries",
    debut: true,
    category: "Sports",
    title: "Countries with the most golf courses",
    noun: "countries",
    prompt: "Name the 10 countries with the most golf courses (2019 count; the UK's nations count separately)",
    page: "Golf course",
    // The R&A's 2019 count, its top 20: 78% of the world's 38,864 courses are in its top 10. England and Scotland are
    // counted on their own, as golf counts them; the United Kingdom is no answer ("uk" offers them, intent.ts).
    tables: [0],
    name: "Country",
    value: "Golf courses",
    metric: "Golf courses (2019)",
    unit: " golf courses",
    dataAsOf: "2019",
    universe: "countries",
    rename: { USA: "United States" },
    // No UK row (its nations have theirs), and places where nobody lives.
    skip: [
      "United Kingdom", "Antarctica", "Bouvet Island", "Heard Island and McDonald Islands", "French Southern Territories",
      "South Georgia and the South Sandwich Islands", "U.S. Minor Outlying Islands",
    ],
    noFigures: "the R&A's 2019 count gives the top 20 only",
    // Two names glued together, a description, and a redirect to England from Cornwall's languages.
    junkAliases: [
      "England, UK", "England, United Kingdom", "Scotland, UK", "North of Great Britain", "Languages of cornwall",
      "Land of the Scottish",
    ],
  },
  // Nov 20: candidates for Today's list on Sun Dec 6 and the week of Dec 7-13. Dropped before building: F1 drivers by
  // wins (Clark and Lauda tie at #10 on 25), theme parks (the owner, Nov 8), airlines by passengers (the page ranks
  // ten airline groups and stops), oil-producing countries (oil-production has it) and footballers' career goals
  // (Irish League players #8 and #10, and the counts are disputed).
  {
    id: "brands",
    debut: true,
    category: "Business",
    title: "Most valuable brands (Interbrand 2025)",
    noun: "brands",
    prompt: "Name the 10 most valuable brands in Interbrand's Best Global Brands 2025",
    page: "List of most valuable brands",
    // Interbrand's 2025 ranking (published October 2025), 100 brands. The page's other rankings (Kantar BrandZ, Brand
    // Finance, both 2026) put Nvidia, Facebook, Tencent and State Grid in their top 10; Interbrand's is the one with
    // the household names (Coca-Cola, Toyota, McDonald's, Mercedes-Benz) and the longest record.
    tables: [2],
    name: "Brand",
    value: "Brand value",
    metric: "Brand value (Interbrand, 2025)",
    prefix: "$",
    unit: " billion",
    dataAsOf: "2025",
    // Interbrand's own order, its Rank column: values rounded to $0.1 billion tie where Interbrand doesn't (Facebook
    // is #19, not #18 beside SAP; YouTube #13; Ferrari #54).
    keepOrder: true,
    rename: {
      "Apple Inc.": "Apple",
      "Amazon.com": "Amazon",
      NVIDIA: "Nvidia",
      UNIQLO: "Uniqlo",
      LEGO: "Lego",
      adidas: "Adidas",
      MasterCard: "Mastercard",
      Monster: "Monster Energy",
      // The cell's link, written as an article title: the brand writes itself "eBay".
      EBay: "eBay",
    },
    // A brand Interbrand leaves out shows its rank in the 2026 Kantar or Brand Finance ranking: Walmart, TikTok,
    // Starbucks, Alibaba. Their names as the brands write them, and Brand Finance's "Allianz Group" is Interbrand's
    // Allianz (#27), not a second, unranked entry.
    also: [
      {
        tables: [0],
        name: "Brand",
        rename: { "Apple Inc.": "Apple", "Visa Inc.": "Visa", XBOX: "Xbox", VMWare: "VMware" },
        dated: { rank: "Rank", label: "2026", source: "Kantar BrandZ" },
      },
      {
        tables: [1],
        name: "Brand",
        rename: { "Amazon.com": "Amazon", "TikTok/Douyin": "TikTok", "Allianz Group": "Allianz" },
        dated: { rank: "Rank", label: "2026", source: "Brand Finance" },
      },
    ],
    aliases: {
      "Mercedes-Benz": ["Mercedes", "Benz"],
      "Louis Vuitton": ["LV"],
      "L'Oréal Paris": ["L'Oréal", "Loreal"],
      // Coverage audit (Nov 20): the company's full name, and the short forms everyone uses.
      Samsung: ["Samsung Electronics"],
      Volkswagen: ["VW"],
      "American Express": ["Amex"],
    },
    // Famous brands no ranking here has: free, and said plainly ("isn't in this ranking"). "sprite" was offered as
    // Stripe (list judge, Nov 20). The lexicon learns them when it is next trained (docs/REBUILD_QUEUE.md).
    knownNames: ["Sprite", "Fanta", "Diet Coke", "Red Bull", "iPhone", "Heineken", "Burberry", "Jack Daniel's", "Hennessy", "Kellogg's"],
    // Redirects that are no name for the brand: people, products, slogans, ad campaigns, offices, a Nike award, and
    // words a player types for something else ("sonic" was Amazon, "the keyword" Google).
    junkAliases: [
      "Sonic", "The Keyword", "Just Do It Award", "Katherine L. Adams", "Boycott Apple", "Directly Responsible Individual",
      "Wearables, Home and Accessories", "Apple Wearables, Home and Accessories", "Spruce Technologies", "Raycer",
      "Apple Fellow", "Apple Energy", "Apple Energy, LLC", "Apple Newsroom", "Blibbet", "GIANT Company Software",
      "GIANT Company Software, Inc", "Microsoft Way", "Lift London", "WebsiteSpark", "Extended Security Updates",
      "Services Provider License Agreement", "Microsoft Services Provider License Agreement", "Microsoft SPLA",
      "Microcomputer and Software", "Microsoft Logo", "Microsoft logos", "Microsoft Designer", "Microsoft 4Afrika",
      "Microsoft Virtual Labs", "Microsoft Security Response Center", "Microsoft Tech Community", "Indigo Starfish",
      "Brilliance Audio", "Brilliance Publishing", "Junglee", "Soundunwound", "Sound unwound", "ACI Gift Cards",
      "Commingled inventory", "Co-mingled inventory", "Comingled inventory", "Amazon leadership principles",
      "Amazon Software Download", "Googlenym", "Planet Google", "The Google Guys", "Google check", "Google community",
      "GGEA", "GGQ1", "Google CodeF", "Samtron", "Samtron Displays Inc", "Samtron Corporation", "ES70", "Samsung Wave M",
      "SAMSUNG WB750", "Samsung Wave 725", "Samsung Architecture Multimedia Interactions", "Samsung Republic",
      "Republic of Samsung", "Democratic People's Republic of Samsung", "Samsung Digital City", "Zeronise",
      "Shigeru Hayakawa", "Toyota sewing machine", "Toyota Financial Savings Bank", "Holidays are coming",
      "It's the real thing", "Coke and capitalism", "Drinking the Coke", "Drink Coca-Cola", "Coca cola christmas advert",
      "Coca-Cola advertising", "Coca-Cola marketing", "Coca-cola AI ads", "Coca-Cola logo", "Contour bottle",
      "Minute Maid Light Lemonade", "Diet Coke with Zesty Blood Orange", "Passover Coca-Cola", "Great Plains Coca Cola",
      "Effects of Instagram on mental health", "Instagram impact on people", "Instagram Kids", "Instagram blogger",
      "Speedee", "Speedee Service", "QSC&V", "QSCV", "McHappy Day", "McBoat", "McRig", "Mckinley mac", "Big Yellow M",
      "Franchise Realty Interstate Corp", "McValue", "McDrive", "Mercedes-Benz CLT-Class",
      "Telecommunication Network Business in SAMSUNG Electronics",
    ],
  },
  {
    id: "forest-countries",
    category: "Geography",
    title: "Countries with the most forest",
    noun: "countries",
    prompt: "Name the 10 countries with the most forest by area (not by share of their land)",
    page: "List of countries by forest area",
    // FAO's 2022 figures for every country and territory. The table is sorted by the share of land that is forest
    // (Suriname, Guyana, Gabon first); this list ranks by the forest's area.
    tables: [1],
    name: "Location",
    value: "Forest / km",
    metric: "Forest area (FAO, 2022)",
    unit: " km²",
    dataAsOf: "2022",
    skip: ["World"],
    universe: "countries",
  },
  {
    id: "elements-crust",
    debut: true,
    category: "Science",
    title: "Most abundant elements in Earth's crust",
    noun: "elements",
    prompt: "Name the 10 chemical elements that make up the most of Earth's crust (by mass)",
    page: "Abundance of elements in Earth's crust",
    // The continental crust by mass, every element found there in nature (94).
    tables: [1],
    name: "Element",
    value: "Abundance",
    // The trace elements' figures are powers of ten ("3×10−5"), and the table's text loses the exponent: radium read
    // as 9 ppm (#40). Such a cell gives no figure (build.ts `parseValue`), so only rows with a plain one rank (down to
    // krypton's 0.0001 ppm); those ten, and plutonium and neptunium (none), are answers below them that say so.
    // Shown as the cell's percent ("46.1%", carbon "0.02%"), in ppm where the percent lost its exponent (gold
    // "0.004 ppm"); ranked and scored in ppm.
    metric: "Share of the crust by mass",
    unit: " ppm",
    shownAs: /\((\d[\d.,]*%)\)/,
    // Chemical symbols: "fe" is iron, "si" silicon (one-letter ones like O and H are too short to be aliases).
    aliasCols: [3],
    more: Object.fromEntries(CRUST_TRACES.map((n) => [n, []])),
    notes: Object.fromEntries(CRUST_TRACES.map((n) => [n, "a trace, under 0.0001 ppm"])),
    // The usual other spellings ("sulphur", "cesium" found nothing; ranks 11+ only get cached redirects).
    aliases: { Sulfur: ["Sulphur"], Caesium: ["Cesium"], Phosphorus: ["Phosphorous"], Aluminium: ["Aluminum"] },
    // Symbols that are English words ("in", "as", "be"), Saturn's moon, and redirects that are no name for the element.
    junkAliases: [
      ...WORD_SYMBOLS, "Titan", "D lines", "Elements heavier than iron",
      "Heavier than iron", "Steel and iron manufacturing", "Silicon Age", "Zillifone", "Alumen projection", "Sodium mirror",
      "Monosodium", "Disodium", "Tetrasodium", "Dipotassium", "Aluminized",
      // The list judge (Nov 20): a made-up name that gave sodium as typed, and redirect phrases that are no names.
      "Nitrium", "Aluminium poisoning", "Aluminium free", "Aluminum-free", "Al-free", "Properties of alminum",
      "Oxygen partial pressure", "ATC code V03AN01", "ATCvet code QV03AN01", "Hydrogen position in periodic table",
      "Potassium in nutrition and human health", "Applications of titanium and titanium alloys", "Titanium bolts",
      "Titanium jewelry", "Calcium cyclopentadienylide", "Calcium cyclopentadienyl",
      // Oxygen's double bond reads as "o o" without its symbol (validate.ts `symbolAliases`; from the next rebuild).
      "O=O",
    ],
    // Elements made only in laboratories: real names, free (none is in the crust).
    knownNames: [
      "Americium", "Curium", "Berkelium", "Californium", "Einsteinium", "Fermium", "Mendelevium", "Nobelium", "Lawrencium",
      "Rutherfordium", "Dubnium", "Seaborgium", "Bohrium", "Hassium", "Meitnerium", "Darmstadtium", "Roentgenium",
      "Copernicium", "Nihonium", "Flerovium", "Moscovium", "Livermorium", "Tennessine", "Oganesson",
    ],
  },
  {
    id: "world-cup-wins",
    category: "Sports",
    // Matches won, not titles: Brazil's five titles tie with nothing, its 79 wins lead.
    title: "National teams with the most World Cup match wins",
    noun: "national teams",
    prompt: "Name the 10 men's national football teams that have won the most World Cup matches (all time, through 2026)",
    page: "FIFA World Cup records and statistics",
    // Every team that has played at a men's World Cup, through the 2026 tournament. FIFA credits each team with its
    // predecessor's record: Germany with West Germany's, Russia with the Soviet Union's, Serbia with Yugoslavia's.
    tables: [1],
    name: "Team",
    value: 4,
    metric: "World Cup matches won (men's, through 2026)",
    dataAsOf: "2026",
    universe: "countries",
    // The United Kingdom has no team: its names offer the home nations (intent.ts), each a team of its own. Places
    // that are no sovereign state are free (Antarctica, Bermuda), except Curaçao, which played in 2026.
    skip: ["United Kingdom", ...DEPENDENCIES.filter((d) => d !== "Curacao" && d !== "Curaçao")],
    junkAliases: ["England's football team"],
    // A country that never played (Finland, India) shows so: the table lists every team that has.
    notes: Object.fromEntries(
      UNIVERSES.countries()
        .map((c) => c.name)
        // The universe's names for teams the table names otherwise merge into them.
        .filter(
          (n) =>
            !WORLD_CUP_TEAMS.includes(n) &&
            !DEPENDENCIES.includes(n) &&
            !["United Kingdom", "Democratic Republic of the Congo", "Ireland", "Czechia", "Türkiye"].includes(n),
        )
        .map((n) => [n, "never played at a World Cup"]),
    ),
  },
  {
    id: "car-countries",
    category: "Business",
    title: "Countries that build the most vehicles (2025)",
    noun: "countries",
    prompt: "Name the 10 countries that built the most motor vehicles in 2025 (cars, vans, trucks and buses)",
    page: "List of countries by motor vehicle production",
    // OICA's 2025 production by country.
    tables: [0],
    name: "Country",
    value: "2025",
    metric: "Motor vehicles built (2025)",
    unit: " vehicles",
    dataAsOf: "2025",
    skip: ["World"],
    universe: "countries",
    // A country with no 2025 figure shows its latest year's.
    also: [
      { tables: [0], name: "Country", value: "2024", dated: { label: "2024", unit: " vehicles" } },
      { tables: [1], name: "Country", value: "2020", dated: { label: "2020", unit: " vehicles" } },
    ],
  },
  {
    id: "gold-reserves",
    debut: true,
    category: "Business",
    title: "Countries with the most gold reserves",
    noun: "countries",
    prompt: "Name the 10 countries whose central banks hold the most gold (in tonnes, October 2026)",
    page: "Gold reserve",
    // The World Gold Council's figures as of Q3 2026, the top 50 countries. The IMF, the ECB, the Bank for
    // International Settlements and the euro area's total have no rank: no country, not an answer.
    tables: [0],
    name: "Country/Organization",
    value: "Gold holdings",
    metric: "Gold held by the central bank (Q3 2026)",
    unit: " tonnes",
    dataAsOf: "2026",
    rankedOnly: true,
    universe: "countries",
  },
  {
    id: "coldest-countries",
    debut: true,
    category: "Geography",
    title: "Coldest countries (average yearly temperature)",
    noun: "countries",
    prompt: "Name the 10 sovereign countries with the coldest average temperature over the year",
    page: "List of countries by average yearly temperature",
    // The World Bank's averages for 1991-2020 (the mean of each day's high and low), every country and territory.
    tables: [0],
    name: "Country or region",
    value: "Temperature",
    metric: "Average yearly temperature (1991-2020)",
    unit: " °C",
    signed: true,
    lowerIsBetter: true,
    dataAsOf: "1991–2020",
    universe: "countries",
    // Sovereign states only: Greenland (−18.68 °C) and Svalbard would be #1 and #2 as parts of Denmark and Norway;
    // they and the other territories are free (the table's name for one of them, too).
    skip: [...DEPENDENCIES, "French Southern and Antarctic Lands"],
  },
  {
    id: "film-series",
    debut: true,
    category: "Entertainment",
    title: "Highest-grossing film series",
    noun: "film series",
    prompt: "Name the 10 film series and franchises that have grossed the most at the box office worldwide (all their films together)",
    page: "List of highest-grossing films",
    // The page's top 20 franchises and film series, one small table each, with each one's parts and films under it.
    // A ranked row has a rank and no year: its films ("1 | Endgame (2019)") and parts (" | The Infinity Saga") don't.
    // The page counts a series inside a bigger one on its own too: the Avengers films are in the MCU's total.
    tables: range(5, 88),
    rankedOnly: true,
    where: { col: 1, match: /^[^(]*$/ },
    name: 1,
    value: 2,
    metric: "Worldwide box office, all films",
    works: true,
    // The parts the page counts in each one's total, as players name them ("harry potter" is the Wizarding World).
    aliases: {
      "Marvel Cinematic Universe": ["MCU", "Marvel", "Marvel movies", "Marvel films", "The Infinity Saga", "The Multiverse Saga"],
      // The page's Spider-Man total takes in Sony's Spider-Man Universe (the Venom films) and the Webb films too.
      "Spider-Man": [
        "Spiderman", "Spider Man", "Spider-Man films", "Spider-Verse", "Spiderverse", "Venom", "Venom films",
        "Sony's Spider-Man Universe", "Spider-Man Universe", "The Amazing Spider-Man", "Amazing Spider-Man",
      ],
      "Star Wars": ["Skywalker Saga", "Star Wars films"],
      "Wizarding World": ["Harry Potter", "Harry Potter films", "Harry Potter series", "Fantastic Beasts", "Potter"],
      Avengers: ["The Avengers", "Avengers films"],
      // "007" is in intent.ts: a name of digits only ships from there.
      "James Bond": ["Bond", "Bond films", "James Bond films"],
      // The page's X-Men total takes in the Deadpool and Wolverine films.
      "X-Men": ["X Men", "Xmen", "Deadpool", "Wolverine"],
      "Fast & Furious": ["Fast and Furious", "The Fast and the Furious", "Fast Saga", "The Fast Saga"],
      "DC Extended Universe": ["DCEU", "DC Universe", "DC movies"],
      // The page's Batman total takes in the Dark Knight trilogy and the Joker films.
      Batman: ["Batman films", "Dark Knight", "The Dark Knight", "The Dark Knight trilogy", "Joker"],
      "Jurassic Park": ["Jurassic World"],
      "Despicable Me": ["Minions"],
      "Middle-earth": ["Lord of the Rings", "The Lord of the Rings", "LOTR", "The Hobbit", "Hobbit"],
      "Mission: Impossible": ["Mission Impossible"],
      "Pirates of the Caribbean": ["POTC"],
      Shrek: ["Puss in Boots"],
      "The Twilight Saga": ["Twilight"],
      // The animated franchises' usual names (ranks 11+ only get cached redirects); these are unranked rows from the
      // animated films page, which take a topic's aliases since Nov 20.
      "Fengshen Cinematic Universe": ["Ne Zha", "Nezha"],
      "Super Mario": ["Mario", "Super Mario Bros", "Mario movies"],
      "Detective Conan": ["Case Closed"],
      Zootopia: ["Zootropolis"],
      "The Incredibles": ["Incredibles"],
      "Finding Nemo": ["Finding Dory", "Nemo"],
      "How to Train Your Dragon": ["HTTYD"],
      "The Lion King": ["Lion King"],
    },
    // Redirects about the character, not the films (Spider-Man's suit and senses, comic-book eras of Batman), a film of
    // the series, games, music, and a plain word ("fast" was Fast & Furious).
    junkAliases: [
      "Captain Marvel", "A Mini Marvel", "Marvel Studios' Infinity Saga Concert Experience", "The Story of Marvel Studios",
      "Spider-sense", "Spidey-sense", "Spider-Suit", "Radioactive spider", "Spider-tracer", "Spider-tracers", "Spider-Mobile",
      "Scarlet Spider", "Spidey senses", "Spider senses", "Features of Spider-Man media", "Spider-Man in comics",
      "My spidey sense is tingling", "Spider-Man suit", "Black suited spider man", "Fast", "Fast & Furious Music",
      "The Fast and the Furious DRIFT", "The Fast and the Furious Superbikes", "Fast Forever", "Untitled Fast X sequel",
      "Golden Age Batman", "Silver Age Batman", "Batman emblem", "New Look Batman", "I'm Batman", "James Bond formula",
      "Unofficial James Bond film", "DC Cinematic Universe tie-in comics", "DC Extended Universe tie-in comics",
      "Fox's shared Marvel universe films",
    ],
    // The animated franchises below #20, from the same kind of table on the animated films page: Frozen, The Lion King.
    also: [
      {
        page: "List of highest-grossing animated films",
        tables: range(9, 47),
        rankedOnly: true,
        where: { col: 1, match: /^[^(]*$/ },
        name: 1,
        value: 2,
      },
    ],
    // Famous live-action series below #20, by the worldwide total in their own article's box office table.
    cited: Object.fromEntries(
      (
        [
          ["The Hunger Games", 3325946050, ["Hunger Games"], "The Hunger Games (film series)"],
          ["The Conjuring Universe", 2780130592, ["The Conjuring", "Conjuring", "Annabelle"], "The Conjuring Universe"],
          ["Monsterverse", 2527195129, ["MonsterVerse", "Godzilla vs. Kong"], "Monsterverse"],
          ["Planet of the Apes", 2524506124, [], "Planet of the Apes"],
          ["Indiana Jones", 2371822047, ["Indy"], "Indiana Jones"],
          ["Star Trek", 2264775888, ["Star Trek films"], "Star Trek (film franchise)"],
          ["Jumanji", 2124934090, [], "Jumanji"],
          ["Terminator", 2102805994, ["The Terminator"], "Terminator (franchise)"],
          ["Rocky", 1932913202, ["Creed", "Rocky films"], "Rocky (franchise)"],
          ["The Matrix", 1793712515, ["Matrix"], "The Matrix (franchise)"],
          ["Alien", 1689128470, ["Aliens", "Alien films"], "Alien (franchise)"],
          ["Bourne", 1665926127, ["Jason Bourne", "The Bourne films"], "Bourne (franchise)"],
          ["Ocean's", 1422492765, ["Ocean's Eleven", "Ocean's 11"], "Ocean's (film series)"],
          ["Hotel Transylvania", 1380239377, [], "Hotel Transylvania (franchise)"],
          ["Night at the Museum", 1350792034, [], "Night at the Museum (film series)"],
          ["John Wick", 1176300851, [], "John Wick (franchise)"],
          ["Scream", 1126161309, [], "Scream (franchise)"],
          ["Dune", 1120462358, [], "Dune (franchise)"],
          ["Saw", 1100000000, [], "Saw (franchise)"],
          ["Final Destination", 985838704, [], "Final Destination"],
          ["Back to the Future", 972550749, ["BTTF"], "Back to the Future (franchise)"],
          ["Kingsman", 951151686, [], "Kingsman (franchise)"],
          ["Home Alone", 914762040, [], "Home Alone (franchise)"],
          ["Halloween", 885966037, ["Michael Myers"], "Halloween (franchise)"],
          ["Jaws", 845919074, [], "Jaws (franchise)"],
          ["The Godfather", 476157225, ["Godfather"], "The Godfather (film series)"],
        ] as [string, number, string[], string][]
      ).map(([name, n, aliases, article]) => [
        name,
        {
          value: name === "Saw" ? "$1.1 billion" : name === "The Godfather" ? "$476,157,225–517,294,647" : `$${n.toLocaleString("en-US")}`,
          n,
          aliases,
          source: `${article}: the box office table's Total row, worldwide`,
        },
      ]),
    ),
    // Famous series whose article gives no worldwide total (or none in dollars alone): free, said plainly.
    knownNames: ["Men in Black", "Ghostbusters", "Die Hard", "The Mummy", "Godzilla", "Mad Max", "Rambo", "Lethal Weapon", "Austin Powers", "The Karate Kid"],
  },
  {
    id: "nuclear-countries",
    debut: true,
    category: "Science",
    // "power" in the title, read first: weapons guesses cost lives (list judge, Nov 20).
    title: "Countries with the most nuclear power reactors",
    noun: "countries",
    prompt: "Name the 10 countries with the most nuclear power reactors in use (2026)",
    page: "Nuclear power by country",
    // The 31 countries running nuclear power plants, and the three building their first, as of 2026. Japan's 18
    // suspended reactors (shut after Fukushima, not yet restarted) don't count.
    tables: [0],
    name: "Country",
    value: "Reactors / In use",
    metric: "Power reactors in use (2026)",
    dataAsOf: "2026",
    skip: ["World"],
    universe: "countries",
    // The names the other country lists use (the universe's "Türkiye" too, which takes the table's "Turkey: 0").
    rename: { Czechia: "Czech Republic", Türkiye: "Turkey" },
    // Countries that shut their last reactor, or never started their one plant, as the page says: a guess shows why
    // it's no answer here.
    notes: {
      Germany: "none since its phase-out in 2023",
      Italy: "none since 1990",
      Taiwan: "none since its phase-out in 2025",
      Lithuania: "none since 2009",
      Kazakhstan: "none since 1999",
      Austria: "none, its one plant never went into use",
      Philippines: "none, its one plant never went into use",
    },
    // The table lists every country with a power reactor in use, or building its first: North Korea, Israel,
    // Australia and Saudi Arabia (the page's planned or abandoned programmes) have none.
    unlistedValue: "none",
  },
  // Dec 5: candidates for Today's list in the week of Dec 14-20. Dropped before building: airlines by passengers
  // (still ten airline groups and no #11), the largest employers (a top 10 only, mixing armies, the NHS and
  // companies) and the UK's largest cities (a second city list in a week that has japan-cities).
  {
    id: "rail-countries",
    category: "Geography",
    title: "Countries with the longest rail networks",
    noun: "countries",
    prompt: "Name the 10 countries with the longest railway networks (total length of line, in km)",
    page: "List of countries by rail transport network size",
    // Each country's latest figure (its own data year: Brazil's is 2014, India's 2026). The European Union's row is
    // no country.
    tables: [0],
    name: "Country/Territory",
    value: "Length (km) / Total",
    metric: "Railway network length",
    unit: " km",
    dataAsOf: "2014–2026, each country's latest figure",
    // Sovereign states only: Hong Kong, Macau and Puerto Rico (the table's) are free.
    skip: ["World", "European Union", ...DEPENDENCIES],
    universe: "countries",
    // The page's two other tables: countries whose railways all closed, and the eleven that never had one. A guess
    // shows why it has no figure, rather than a bare "outside the top 147" that reads like a near miss.
    notes: Object.fromEntries([
      ...[
        "Antigua and Barbuda", "Bahamas", "Barbados", "Belize", "Burundi", "Cabo Verde", "Central African Republic",
        "Comoros", "Cyprus", "Dominica", "Equatorial Guinea", "Gambia", "Grenada", "Guinea-Bissau", "Haiti", "Iceland",
        "Jordan", "Kiribati", "Lebanon", "Libya", "Malta", "Micronesia", "Nicaragua", "Oman", "Palau",
        "Papua New Guinea", "Rwanda", "Saint Lucia", "Samoa", "San Marino", "Sao Tome and Principe", "Solomon Islands",
        "Somalia", "Tonga", "Trinidad and Tobago", "Vanuatu", "Yemen",
      ].map((n) => [n, "none in use, its railways closed"]),
      ...[
        "Andorra", "Bahrain", "Bhutan", "Chad", "East Timor", "Kuwait", "Maldives", "Marshall Islands",
        "Saint Vincent and the Grenadines", "Seychelles", "Tuvalu",
      ].map((n) => [n, "none, it never had a railway"]),
    ]),
  },
  {
    id: "japan-cities",
    debut: true,
    category: "Geography",
    title: "Largest cities in Japan",
    noun: "cities",
    placesIn: "Japan",
    prompt: "Name the 10 most populous cities in Japan (Tokyo's 23 special wards count as one city)",
    page: "List of cities in Japan",
    // Every city (市) and the 23 special wards of Tokyo as one row, as the census counts them. The page gives no date
    // for its figures, and they are from different years: Osaka's 2,691,185 is its 2015 census count (2.75 million in
    // 2020), others are later estimates. None is far from the 2020 census (Kawasaki has passed Kobe since 2017).
    // The wards themselves (区: Shinjuku, Shibuya, Setagaya) are parts of Tokyo here, so not answers.
    tables: [1],
    name: "City",
    value: "Population",
    metric: "Population (city proper)",
    dataAsOf: "undated, mixed years (about 2015 to 2020)",
    where: { col: "Japanese", match: /(市|特別区部)$/ },
    // Hakata is Fukuoka's old port town, now its ward and main station; Saitama was made in 2001 from Urawa and Ōmiya;
    // Edo was renamed Tokyo in 1868.
    aliases: { Fukuoka: ["Hakata"], Saitama: ["Urawa", "Ōmiya", "Omiya"], Tokyo: ["Edo"] },
    // Redirects that name a bay, a plain, a palace, a street, a port or a metro employment area, not the city.
    junkAliases: [
      "Tokyo Plain", "Yokohama Bay", "Naniwa-no-miya", "Naniwanomiya", "Iwaoka, Hyogo", "Ōwada Anchorage", "Hyōgo Port",
      "Port of Hakata", "Imadegawa", "Sapporo MEA", "Kobe MEA",
      // The article titles of cities named like their prefecture ("Chiba, Chiba"): the name twice, which validate.ts
      // reads as a sort key. The bare name is the entry's.
      ...[
        "Saitama", "Chiba", "Niigata", "Shizuoka", "Kagoshima", "Ōita", "Nagasaki", "Gifu", "Nara", "Nagano", "Kōchi",
        "Akita", "Fukushima", "Tokushima", "Yamagata", "Saga", "Okinawa", "Tochigi", "Yamanashi",
      ].map((n) => `${n}, ${n}`),
    ],
    // Tokyo's wards and famous districts: real names, free.
    knownNames: [
      "Adachi", "Arakawa", "Bunkyō", "Chiyoda", "Edogawa", "Itabashi", "Katsushika", "Kōtō", "Meguro", "Minato", "Nakano",
      "Nerima", "Setagaya", "Shibuya", "Shinagawa", "Shinjuku", "Suginami", "Sumida", "Taitō", "Toshima", "Akihabara",
      "Ginza", "Harajuku", "Roppongi", "Asakusa", "Ikebukuro", "Odaiba", "Shimokitazawa",
      // Regions and islands, not cities. The prefectures are known names for every list (scripts/lexicon.ts
      // SUBDIVISIONS): "kanagawa" is no Kanazawa, "ishikawa" no Ichikawa.
      "Kansai", "Kanto", "Kantō", "Kyushu", "Kyūshū", "Shikoku", "Honshu", "Honshū", "Tohoku", "Tōhoku",
      // Famous towns, villages, resorts, islands and districts that are no cities: never corrected into one (the week's
      // audit, Dec 6: "hakuba" offered Fukuoka by its alias Hakata, "hakone" Hikone, "yakushima" Yasu, "umeda" Ueda).
      "Hakone", "Hakuba", "Niseko", "Karuizawa", "Naoshima", "Yakushima", "Shirakawa-go", "Miyajima", "Itsukushima",
      "Arima", "Arima Onsen", "Kusatsu Onsen", "Nozawa Onsen", "Yufuin", "Kōyasan", "Koyasan", "Mount Kōya", "Umeda",
      "Namba", "Dōtonbori", "Dotonbori", "Gion", "Arashiyama", "Shin-Osaka",
    ],
    // "okinawa" most often means the island or the prefecture, whose capital and biggest city is Naha (list judge, Dec 6).
    notes: { Okinawa: "Okinawa City; the prefecture's capital is Naha" },
  },
  {
    id: "brightest-stars",
    category: "Science",
    title: "Brightest stars in the night sky",
    noun: "stars",
    prompt: "Name the 10 brightest stars in the night sky, as seen from Earth (not counting the Sun)",
    page: "List of brightest stars",
    // Every star of apparent magnitude 2.50 or brighter, by its visual magnitude (the smaller, the brighter; Sirius's
    // is below zero). A double that looks like one point of light to the eye is one row (Alpha Centauri, Acrux).
    tables: [2],
    name: "Proper name",
    value: "Visual magnitude",
    metric: "Apparent magnitude (smaller is brighter)",
    signed: true,
    lowerIsBetter: true,
    dataAsOf: "2026",
    // The Sun is no star of the night sky; four stars have no proper name, only a Greek letter ("–").
    skip: ["Sun", "Sun (Sol)", "–", "—"],
    // The Bayer names (Greek letter and constellation) written in Latin letters, and the other names players use
    // (ranks 11+ get no redirects). The top 10's come from their articles' redirects.
    aliases: {
      "Alpha Centauri": ["Rigil Kentaurus", "Rigil Kent", "Toliman", "Alpha Cen"],
      Sirius: ["Dog Star", "Alpha Canis Majoris"],
      Hadar: ["Beta Centauri", "Agena"],
      Altair: ["Alpha Aquilae"],
      Acrux: ["Alpha Crucis"],
      Aldebaran: ["Alpha Tauri"],
      Antares: ["Alpha Scorpii"],
      Spica: ["Alpha Virginis"],
      Pollux: ["Beta Geminorum"],
      Fomalhaut: ["Alpha Piscis Austrini"],
      Deneb: ["Alpha Cygni"],
      Mimosa: ["Beta Crucis", "Becrux"],
      Regulus: ["Alpha Leonis"],
      Adhara: ["Epsilon Canis Majoris"],
      Castor: ["Alpha Geminorum"],
      Shaula: ["Lambda Scorpii"],
      Gacrux: ["Gamma Crucis"],
      Bellatrix: ["Gamma Orionis"],
      Elnath: ["Beta Tauri"],
      Miaplacidus: ["Beta Carinae"],
      Alnilam: ["Epsilon Orionis"],
      Alnair: ["Alpha Gruis"],
      Alnitak: ["Zeta Orionis"],
      Alioth: ["Epsilon Ursae Majoris"],
      Dubhe: ["Alpha Ursae Majoris"],
      Mirfak: ["Alpha Persei"],
      Wezen: ["Delta Canis Majoris"],
      Polaris: ["North Star", "Pole Star", "Northern Star", "Alpha Ursae Minoris"],
      Mintaka: ["Delta Orionis"],
      Algol: ["Demon Star", "Beta Persei"],
      Mizar: ["Zeta Ursae Majoris"],
      Saiph: ["Kappa Orionis"],
      Denebola: ["Beta Leonis"],
    },
    // Redirects that write the Greek letter itself ("Α Lyrae"): the matcher drops it, which left "lyrae" naming Vega
    // and "orionis" both Rigel and Betelgeuse. Their Latin forms ("Alpha Lyrae") stay. Also a planet of a star, an
    // event, and "Alpha" alone (Alpha Centauri).
    junkAliases: [
      "Α Canis Majoris", "Α CMa", "Α Canis Majoris A", "Α Car", "Α Carinae", "Α-Centauri", "Α Cen", "Α Centauri B",
      "Α Centauri A", "Α Cen B", "Α Cen A", "Α Centaurus", "Α Boo", "Α Bootes", "Α Bootis", "Α Lyr", "Α of Lyra",
      "Α Lyrae", "Α Aur", "Α Aurigae", "Β Orionis", "Β Ori", "Β Orionis A", "Β Ori A", "Α Canis Minoris", "Α CMi", "Α Eri",
      "Α Eridani", "Alpha", "Red Sirius anomaly", "Sirius supercluster", "Vega b", "Alpha Centauri Bc", "Betelgeuse supernova",
      "Great Dimming", "Great Dimming event", "Betelbuddy",
      // Flamsteed numbers with the constellation: they made the constellation's name offer the star ("bootes" Arcturus,
      // "auriga" Capella: list judge, Dec 6), as planet numbers did on moons. The Bayer names ("Alpha Aurigae") stay.
      "16 Boötes", "16 Boötis", "16 Boo", "13 Aurigae", "13 Aur", "3 Lyrae", "3 Lyr", "9 Canis Majoris", "9 CMa",
      "10 Canis Minoris", "10 CMi", "19 Orionis", "19 Ori", "58 Orionis", "58 Ori",
    ],
    // What else shines in the night sky, and famous stars too faint for the list: real names, free.
    knownNames: [
      "Sun", "Moon", "Venus", "Jupiter", "Mars", "Saturn", "Mercury", "Uranus", "Neptune", "International Space Station",
      "Proxima Centauri", "Barnard's Star", "Pleiades", "Seven Sisters", "Orion", "Orion's Belt", "Big Dipper",
      "Little Dipper", "Southern Cross", "Andromeda", "Andromeda Galaxy", "Milky Way", "Halley's Comet", "VY Canis Majoris",
      "UY Scuti", "Eta Carinae", "Vega Lyrae",
    ],
  },
  {
    id: "christmas-songs",
    debut: true,
    category: "Entertainment",
    title: "Christmas songs with the most Spotify streams in a day",
    noun: "songs",
    prompt: "Name the 10 Christmas songs with the most Spotify streams in a single day (their best day, usually Christmas Eve)",
    page: "List of Spotify streaming records",
    // The ten Christmas songs with the most streams in one day on Spotify's Global Daily chart, as of 25 December 2025
    // (each one's record day: 24 December 2023, 2024 or 2025). The page ranks only ten.
    tables: [7],
    name: "Song",
    value: "Streams",
    // Players name the singer: "mariah carey" is All I Want for Christmas Is You, "wham" Last Christmas (the week's audit,
    // Dec 6: each top-10 singer was no answer), as on concert-tours.
    aliasCols: [2],
    metric: "Spotify streams in one day",
    unit: " streams",
    dataAsOf: "25 December 2025",
    works: true,
    rename: { "All I Want For Christmas Is You": "All I Want for Christmas Is You" },
    // Christmas songs with a rank or figure elsewhere are answers that show it: ASCAP's 30 most-performed of 2015,
    // PRS for Music's ten most played in the UK (2008-2012), and the ten best-selling downloads in the US.
    also: [
      { page: "Christmas music", tables: [0], name: "Song", dated: { rank: "Rank", label: "the most-performed of 2015", source: "ASCAP" } },
      ...["2012 rank", "2010 rank", "2009 rank", "2008 rank"].map((col) => ({
        page: "Christmas music",
        tables: [1],
        name: "Song title",
        dated: { rank: col, label: "the UK's most played, {year}", source: "PRS for Music" },
      })),
      {
        page: "List of best-selling Christmas singles in the United States",
        tables: [0],
        name: "Title",
        value: "Digital downloads",
        dated: { rank: "Rank", label: "US downloads", unit: " downloads" },
      },
    ],
    // Every other Christmas single that charted in the US (Billboard's lists, A to Z): real names, free, since no
    // figure says how they compare ("Jingle Bells", "Silent Night", "Santa Baby").
    knownOnly: [{ page: "List of popular Christmas singles in the United States", tables: range(0, 22), name: "Title", nameStrip: /["“”]/g }],
    knownNames: ["Mary, Did You Know?", "Christmas (Baby Please Come Home)", "O Come, All Ye Faithful", "Hark! The Herald Angels Sing"],
    fullPool: "every Christmas song with a rank or figure on Wikipedia; the rest are free",
    // A songwriter, a cover and a fragment among the redirects; "Christmas Eve" alone is a phrase from the prompt and
    // the title of other songs, not the Trans-Siberian Orchestra's (its other half, "Sarajevo 12/24", stays).
    junkAliases: ["Joseph Carleton Beal", "Crazy Frog Last Christmas", "Last christmas at", "Christmas Eve"],
    // How players type the long titles (ranks 11+ get no redirects).
    aliases: {
      "Santa Claus Is Comin' to Town": ["Santa Claus Is Coming to Town", "Santa Claus Is Comin to Town"],
      "Happy Xmas": ["Happy Xmas (War Is Over)", "War Is Over", "Happy Christmas (War Is Over)", "Happy Christmas War Is Over"],
      "Rudolph the Red-Nosed Reindeer": ["Rudolph", "Rudolph the Red Nosed Reindeer"],
      "Frosty the Snowman": ["Frosty"],
      "A Holly Jolly Christmas": ["Holly Jolly Christmas", "Have a Holly Jolly Christmas"],
      "I Wish It Could Be Christmas Everyday": ["I Wish It Could Be Christmas Every Day"],
      // "Xmas" for "Christmas", as people write it (list judge, Dec 6: "all i want for xmas" wasn't an answer).
      "All I Want for Christmas Is You": ["All I Want for Christmas", "All I Want for Xmas", "All I Want for Xmas Is You", "Mariah"],
      "Let It Snow! Let It Snow! Let It Snow!": ["Let It Snow"],
      "Rockin' Around the Christmas Tree": [
        "Rocking Around the Christmas Tree", "Rockin Around the Christmas Tree", "Rockin Around the Xmas Tree",
        "Rocking Around the Xmas Tree",
      ],
      "It's Beginning to Look a Lot Like Christmas": [
        "Beginning to Look a Lot Like Christmas", "Looks a Lot Like Christmas", "Look a Lot Like Christmas",
        "Its Beginning to Look Alot Like Christmas", "It's Beginning to Look a Lot Like Xmas", "Beginning to Look a Lot Like Xmas",
        "Bublé",
      ],
      // How people misremember Sia's title, and the Christmas Song's first line (its subtitle).
      "Underneath the Tree": ["Underneath the Christmas Tree"],
      "The Christmas Song": ["Chestnuts Roasting on an Open Fire", "Chestnuts Roasting"],
      "White Christmas": ["White Xmas"],
      "Have Yourself a Merry Little Christmas": ["Have Yourself a Merry Little Xmas", "Merry Little Christmas"],
      "It's the Most Wonderful Time of the Year": ["Most Wonderful Time of the Year", "Most Wonderful Time", "Its the Most Wonderful Time of the Year"],
    },
  },
  {
    id: "international-goals",
    category: "Sports",
    title: "Top scorers in men's international football",
    noun: "players",
    prompt: "Name the 10 men who have scored the most goals for their national football team (all time)",
    page: "List of men's footballers with 50 or more international goals",
    // The 86 men with 50 or more goals for their national team (FIFA, RSSSF and IFFHS counts), as of 17 November 2026.
    tables: [1],
    name: "Player",
    value: "Goals",
    metric: "International goals (men's)",
    unit: " goals",
    dataAsOf: "17 November 2026",
    people: true,
    // Each country's all-time top scorer, with his goals: famous names under 50 show their figure (Gareth Bale 41).
    also: [{ page: "List of top international men's football goalscorers by country", tables: [0, 2], name: "Player", value: "Goals" }],
    // Famous players whose international goals no table here gives: real names, free.
    knownOnly: [
      { page: "List of footballers with 500 or more goals", tables: [0, 1], name: "Player" },
      { page: "Ballon d'Or", tables: [2], name: "Player" },
    ],
    knownNames: [
      "Zinedine Zidane", "Diego Maradona", "David Beckham", "Ronaldinho", "Kaká", "Rivaldo", "Steven Gerrard",
      "Frank Lampard", "Michael Owen", "Alan Shearer", "Gary Lineker", "Bobby Charlton", "Raúl", "Fernando Torres",
      "Karim Benzema", "Antoine Griezmann", "Thomas Müller", "Sergio Agüero", "Gonzalo Higuaín", "Ángel Di María",
      "Vinícius Júnior", "Jude Bellingham", "Bukayo Saka", "Lamine Yamal", "Lautaro Martínez", "Julián Álvarez",
      "Paulo Dybala", "Francesco Totti", "Roberto Baggio", "Paolo Rossi", "Andrea Pirlo", "Johan Cruyff",
      "Marco van Basten", "Dennis Bergkamp", "Eusébio", "Luís Figo", "Andrés Iniesta", "Xavi", "Sergio Ramos",
      "Kevin De Bruyne", "Eden Hazard", "Luka Modrić", "Gareth Bale", "Christian Pulisic", "Mia Hamm", "Abby Wambach",
      "Christine Sinclair", "Marta", "Alex Morgan", "Carli Lloyd",
    ],
    // Ranks 11 and below have no redirects (cache only): the names fans use, by hand.
    aliases: {
      "Harry Kane": ["Kane"],
      "Robert Lewandowski": ["Lewy"],
      Neymar: ["Neymar Jr", "Neymar Junior", "Neymar da Silva Santos Júnior"],
      Pelé: ["Edson Arantes do Nascimento"],
      "Gerd Müller": ["Gerd Mueller", "Der Bomber"],
      Ronaldo: ["Ronaldo Nazário", "Ronaldo Luís Nazário de Lima", "R9", "Brazilian Ronaldo", "Ronaldo Fenômeno", "Il Fenomeno"],
      "Zlatan Ibrahimović": ["Zlatan", "Ibra"],
      "Kylian Mbappé": ["Kylian"],
      "Erling Haaland": ["Erling Braut Haaland"],
      "Son Heung-min": ["Heung-min Son", "Sonny"],
      "Thierry Henry": ["Henry", "Titi"],
      "Almoez Ali": ["Almoez"],
      "Lajos Tichy": ["Tichy"],
      "Gabriel Batistuta": ["Batigol"],
      "Javier Hernández": ["Chicharito"],
      "Robin van Persie": ["van Persie"],
      "Kazuyoshi Miura": ["King Kazu"],
      "Mokhtar Dahari": ["Supermokh"],
    },
    // A company and people that redirect to a player; "Bolingoli" alone is Boli Bolingoli, another Belgian player; given
    // names the surname rule took ("Heung-min" is Son's).
    junkAliases: [
      "Daei Sport", "Daei Sportswear Company", "Daei Sport's Wears & Equipments", "Katie Goodland", "Kim Hogg", "The Body",
      "Bolingoli", "David", "Mohamed", "Hussein", "Heung-min", "Bum-kun", "Sun-hong",
      // A match and a nickname that redirect to Messi; surnames from the by-country table that are a city and a first
      // name ("glasgow" was Omari Glasgow of Guyana, "charles" Ricky Charles of Grenada: list judge, Dec 6).
      "Argentina v Benin", "El Último Tango", "Glasgow", "Charles",
    ],
  },
  {
    id: "peak-countries",
    debut: true,
    category: "Geography",
    title: "Countries with the highest peaks",
    noun: "countries",
    prompt: "Name the 10 countries whose highest point is the highest above sea level (Everest counts for Nepal and China)",
    page: "List of elevation extremes by country",
    // Every country's highest point. Peaks on a border count for each side: Everest (Nepal, China), Mont Blanc (France,
    // Italy), Mount Stanley (DR Congo, Uganda). Pakistan's is K2, which China also shares.
    tables: [0],
    name: "Country or region",
    value: "Maximum elevation",
    metric: "Highest point",
    unit: " m",
    commas: true,
    // Sovereign states only: the Earth's row, Antarctica, territories and Bir Tawil (no one's land) are free.
    skip: [
      "Earth", "Bir Tawil", "Sahrawi Republic", "Saint Helena, Ascension and Tristan da Cunha",
      "French Southern and Antarctic Lands", "United States Virgin Islands", "Saint Barthélemy", "Clipperton Island",
      "Coral Sea Islands", "United States Minor Outlying Islands", "Cocos Islands", "Spratly Islands",
      "Ashmore and Cartier Islands", ...DEPENDENCIES,
    ],
    universe: "countries",
    // A redirect to France that is the ocean liner's name (SS France), not the country's.
    junkAliases: ["Le France"],
    // The peak, as the table names it, beside its height: a miss reads "Chile: 6,893 m (Ojos del Salado)".
    notes: {
      China: "Mount Everest", Nepal: "Mount Everest", Pakistan: "K2", India: "Kangchenjunga", Bhutan: "Gangkhar Puensum",
      Tajikistan: "Ismoil Somoni Peak", Afghanistan: "Noshaq", Kyrgyzstan: "Jengish Chokusu", Kazakhstan: "Khan Tengri",
      Argentina: "Aconcagua", Chile: "Ojos del Salado", Peru: "Huascarán", Bolivia: "Sajama", Ecuador: "Chimborazo",
      "United States": "Denali", Canada: "Mount Logan", Tanzania: "Kilimanjaro", Myanmar: "Hkakabo Razi",
      Colombia: "Pico Cristóbal Colón", Russia: "Mount Elbrus", Mexico: "Pico de Orizaba", Iran: "Damavand",
      Georgia: "Shkhara", Kenya: "Mount Kenya", Turkey: "Mount Ararat", "Democratic Republic of the Congo": "Mount Stanley",
      Uganda: "Mount Stanley", Venezuela: "Pico Bolívar", Indonesia: "Puncak Jaya", France: "Mont Blanc",
      Italy: "Mont Blanc", Switzerland: "Dufourspitze", Ethiopia: "Ras Dejen", "Papua New Guinea": "Mount Wilhelm",
      Mongolia: "Khüiten Peak", Morocco: "Toubkal", Malaysia: "Kinabalu", Japan: "Mount Fuji", "New Zealand": "Aoraki / Mount Cook",
      Spain: "Teide", Austria: "Grossglockner", "South Africa": "Mafadi", Vietnam: "Fansipan", Brazil: "Pico da Neblina",
      Germany: "Zugspitze", Philippines: "Mount Apo", Greece: "Mount Olympus", "North Korea": "Paektu-san",
      Egypt: "Mount Catherine", Thailand: "Doi Inthanon", Poland: "Rysy", Norway: "Galdhøpiggen", Nigeria: "Chappal Waddi",
      Portugal: "Mount Pico, in the Azores", Jamaica: "Blue Mountain Peak", Australia: "Mount Kosciuszko",
      Iceland: "Hvannadalshnúkur", Sweden: "Kebnekaise", Cuba: "Pico Turquino", "South Korea": "Hallasan",
      "United Kingdom": "Ben Nevis", Finland: "Halti", Ireland: "Carrauntoohil", Netherlands: "Mount Scenery, on Saba",
      Belgium: "Signal de Botrange", Denmark: "Møllehøj", Singapore: "Bukit Timah Hill",
      // The table's peaks for the other misses down to 4,000 m and below (list judge, Dec 6: Taiwan showed no peak).
      Uzbekistan: "Khazret Sultan", Rwanda: "Mount Karisimbi", Azerbaijan: "Mount Bazardüzü", Guatemala: "Volcán Tajumulco",
      Armenia: "Mount Aragats", Cameroon: "Mount Cameroon", Taiwan: "Yu Shan", "Costa Rica": "Cerro Chirripó",
      Yemen: "Jabal An-Nabi Shu'ayb", Iraq: "Cheekha Dar", Lesotho: "Thabana Ntlenyana", Panama: "Volcán Barú",
    },
  },
  // Dec 6: candidates for Today's list, Business and Culture first. Dropped before building: FIFA's men's ranking
  // (seven of its top 10 are on world-cup-wins and on ballon-dor-countries: a third list of football nations), F1
  // drivers by Grand Prix wins (Clark and Lauda tie at #10 with 25), the World Athletics Championships medal table (a
  // third "countries with the most medals"), theme parks (the owner dropped them, Nov 8).
  {
    id: "countries-exports",
    debut: true,
    category: "Business",
    title: "Countries that export the most",
    noun: "countries",
    prompt: "Name the 10 countries that export the most (goods and services together, in US dollars, 2025)",
    page: "List of countries by exports",
    // The World Bank's exports of goods and services, 2025 for every country near the top (an earlier year for some
    // small ones: the table's Year column). Re-exports count, as the page says of the Netherlands and Singapore.
    tables: [0],
    name: "Country",
    value: "Exports",
    metric: "Exports of goods and services (US$ millions)",
    dataAsOf: "2025 (some small economies earlier)",
    // Sovereign states only: Hong Kong (#12 by its figure), Macau, Puerto Rico and the table's other territories are
    // free.
    skip: ["World", ...DEPENDENCIES],
    universe: "countries",
  },
  {
    id: "monuments",
    debut: true,
    category: "Culture",
    title: "Most visited monuments and palaces",
    noun: "monuments",
    placesIn: "world",
    prompt: "Name the 10 most visited monuments and palaces in the world (cathedrals and ancient sites count, museums don't)",
    page: "List of most visited palaces and monuments",
    // Visitors per year as each site last reported them (2016 to 2024, most of them 2018). Every column's header
    // starts with the table's title, which says "visitors per year": columns by index.
    tables: [0],
    name: 0,
    value: 2,
    metric: "Visitors per year",
    dataAsOf: "2016 to 2024, each site's latest reported year",
    // Rows that join two or three sites on one ticket go by the one players name: the Colosseum's circuit takes in the
    // Roman Forum and the Palatine Hill, St. Peter's the Apostolic Palace.
    rename: {
      "The Forbidden City": "Forbidden City",
      "Forum Romanum": "Colosseum",
      "Statue of Liberty National Monument": "Statue of Liberty",
      "Ciudad de las Artes y las Ciencias": "City of Arts and Sciences",
      "Battle of Stalingrad": "Battle of Stalingrad State Museum-Reserve",
      "Royal Castle": "Royal Castle, Warsaw",
      Neuschwanstein: "Neuschwanstein Castle",
    },
    articles: { "Forbidden City": "Forbidden City", Colosseum: "Colosseum" },
    // The table's round 7,000,000 for 2017 has no source of its own; the tower's article gives "6.91 million people
    // ascended it in 2015" (judge, Dec 11). Still #9, between the Colosseum and the Taj Mahal.
    overrides: {
      "Eiffel Tower": { value: "6,910,000", source: "Eiffel Tower's article: 6.91 million people ascended it in 2015" },
    },
    aliases: {
      // "lincoln" alone was a confirm (judge, Dec 11): on a list of monuments it is the memorial.
      "Lincoln Memorial": ["Lincoln"],
      "Forbidden City": ["Palace Museum", "Beijing Palace Museum", "Palace Museum Beijing", "Gugong"],
      // What visitors call it (the week's audit, Dec 11: "st peter's cathedral", "san pietro" found nothing).
      "St. Peter's Basilica": [
        "Saint Peter's Basilica", "St Peter's", "St. Peter's", "Apostolic Palace", "Vatican Palace", "Vatican",
        "St Peter's Cathedral", "Saint Peter's Cathedral", "St Peter's Church", "Saint Peter's Church", "San Pietro",
      ],
      "Palace of Versailles": ["Versailles", "Chateau de Versailles", "Château de Versailles", "Versailles Palace"],
      Colosseum: ["Coliseum", "Roman Colosseum", "Colosseo", "Roman Forum", "Forum Romanum", "Palatine Hill", "Palatine"],
      // Famous sites the table leaves out, ranked by their own articles' figures (`textRows`).
      "Notre-Dame de Paris": [
        "Notre Dame", "Notre-Dame", "Notre Dame Cathedral", "Notre-Dame Cathedral", "Notre Dame de Paris", "Notre Dame Church",
      ],
      "Great Wall of China": ["Great Wall", "The Great Wall", "Badaling", "Great Wall at Badaling"],
      "Summer Palace": ["Yiheyuan", "Beijing Summer Palace"],
      "Leaning Tower of Pisa": ["Tower of Pisa", "Leaning Tower", "Pisa Tower", "Torre di Pisa"],
      "Angkor Wat": ["Angkor"],
      "Mount Rushmore": ["Rushmore", "Mount Rushmore National Memorial", "Mt. Rushmore", "Mt Rushmore"],
      "Independence National Historical Park": ["Independence Hall", "Liberty Bell"],
      "Statue of Liberty": ["Lady Liberty", "Statue of Liberty National Monument"],
      "Moscow Kremlin": ["Kremlin", "The Kremlin"],
      "Sagrada Família": ["Sagrada Familia", "La Sagrada Familia"],
      // Three letters: the matcher reads no word that short inside a longer name.
      "Taj Mahal": ["Taj", "The Taj"],
      // Ranks 11+ only get redirects already cached: their usual short forms by hand.
      "Cologne Cathedral": ["Kölner Dom", "Koelner Dom"],
      "Buckingham Palace": ["Buckingham"],
      "Peterhof Palace": ["Peterhof"],
      "Vietnam Veterans Memorial": ["Vietnam Memorial", "Vietnam War Memorial", "Vietnam Wall"],
      "World War II Memorial": ["WWII Memorial", "World War 2 Memorial", "WW2 Memorial"],
      "Tsarskoe Selo State Museum-Reserve": ["Tsarskoye Selo", "Tsarskoe Selo", "Catherine Palace"],
      "Schönbrunn Palace": ["Schönbrunn", "Schoenbrunn", "Schoenbrunn Palace"],
      "Topkapı Palace": ["Topkapı", "Topkapi"],
      "Chichén Itzá": ["Chichen Itza"],
      "Chapultepec Castle": ["Chapultepec"],
      "Battle of Stalingrad State Museum-Reserve": ["Mamayev Kurgan", "The Motherland Calls", "Stalingrad"],
      "Auschwitz-Birkenau Memorial and Museum": ["Auschwitz", "Auschwitz-Birkenau", "Auschwitz Museum"],
      "Mosque–Cathedral of Córdoba": ["Mezquita", "Great Mosque of Córdoba", "Cordoba Mosque", "Mezquita of Córdoba"],
      "Royal Alcázar of Seville": ["Alcázar of Seville", "Seville Alcázar", "Real Alcázar"],
      "Wawel Castle": ["Wawel"],
      "Royal Palace of Madrid": ["Palacio Real", "Madrid Royal Palace", "Palacio Real de Madrid"],
      "Neuschwanstein Castle": ["Neuschwanstein"],
      "Castillo San Felipe del Morro": ["El Morro", "San Felipe del Morro"],
      "Royal Castle, Warsaw": ["Warsaw Royal Castle", "Royal Castle in Warsaw"],
    },
    // Redirects that name a city, a court, rooms, chapels, restaurants, a road, a square, a pun, a cathedral's chapter, a
    // column, gardens, a conspiracy theory, a website and the light show: parts and neighbours, not the place.
    junkAliases: [
      "City of Versailles", "Court of Versailles", "Ambassador's staircase", "Galerie de Versailles", "Versailles Garden",
      "Parc du château de Versailles", "Linkin' Memorial", "Lincoln Memorial Circle", "Lincoln Memorial undercroft",
      "Chapel of Saint Sebastian", "Chapel of the Confession", "Holy See of Saint Peter", "Basilica of Rome",
      "Basilicasanpietro.va", "Altitude 95", "Jules Verne", "Eiffel Tower lighting", "300-metre tower", "300-meter tower",
      "300m tower", "Tejomahal", "The Sweaty Column", "Roncalliplatz", "Cologne Cathedral Chapter", "Acropoleis in Greece",
      // The imperial court (an institution), Taipei's National Palace Museum's name, a bare "Former Palace", the table's
      // bare "Royal Castle" and the battle the Volgograd museum is about.
      "Chinese imperial court", "Imperial court of China", "National Palace Museum Beijing", "Former Palace", "Royal Castle",
      "Battle of Stalingrad",
      // Notre-Dame's crypt museum and website, the Summer Palace's hill, gate, pagoda and hall, and other walls.
      "Archaeological Crypt of the Paris Notre-Dame", "Crypte archéologique du parvis Notre-Dame", "Notredamedeparis.fr",
      "Longevity Hill", "Wanshou Shan", "East Palace Gate", "Yu Feng Pagoda", "Hall of Dispelling Clouds",
      "Wall of Genghis Khan", "Genghis Khan Wall", "Liaodong Wall",
    ],
    // Each figure's year, from the table's "Year reported" column (2016 to 2024), and what its joined rows count.
    // The Forbidden City and the Statue of Unity are "17,000,000+" and "5,000,000+" there.
    notes: {
      "Forbidden City": "in 2018, at least", "St. Peter's Basilica": "in 2018, with the Apostolic Palace",
      "Palace of Versailles": "in 2018", "Lincoln Memorial": "in 2018",
      Colosseum: "in 2018, with the Roman Forum and the Palatine Hill",
      // "25 million visitors in 4 years" since it became a mosque again: a yearly average, not a 2024 count (judge, Dec 6).
      "Eiffel Tower": "in 2015", "Taj Mahal": "in 2019", "Hagia Sophia": "a year, averaged over 2020 to 2024",
      "Cologne Cathedral": "in 2018",
      "Peterhof Palace": "in 2016", "Statue of Unity": "in 2023, at least", "Łazienki Palace": "in 2019",
      "Vietnam Veterans Memorial": "in 2018", "World War II Memorial": "in 2018",
      "Independence National Historical Park": "in 2018", "Sagrada Família": "in 2018",
      "Statue of Liberty": "in 2018", Teotihuacán: "in 2018", "Mysore Palace": "in 2019",
      "Tsarskoe Selo State Museum-Reserve": "in 2016", Pompeii: "in 2018", "Topkapı Palace": "in 2023",
      "Wilanów Palace": "in 2019", "Royal Castle, Warsaw": "in 2024", "Schönbrunn Palace": "in 2017",
      "Kazan Kremlin": "in 2016", "Tower of London": "in 2018", Alhambra: "in 2018", "Chichén Itzá": "in 2018",
      "Chapultepec Castle": "in 2018", "City of Arts and Sciences": "in 2018", "Moscow Kremlin": "in 2016",
      "Battle of Stalingrad State Museum-Reserve": "in 2016", Tulum: "in 2018",
      "Auschwitz-Birkenau Memorial and Museum": "in 2016", "Edinburgh Castle": "in 2018",
      "Mosque–Cathedral of Córdoba": "in 2018", "Royal Alcázar of Seville": "in 2018", "Wawel Castle": "in 2019",
      "Arc de Triomphe": "in 2017", "Royal Palace of Madrid": "in 2018", "Dolmabahçe Palace": "in 2022",
      "Neuschwanstein Castle": "in 2017", "Machu Picchu": "in 2017", "Castillo San Felipe del Morro": "in 2016",
    },
    // Famous sites the table leaves out whose own article gives a yearly count (judge, Dec 6: Notre-Dame and the Great
    // Wall would be #2 and #4). Checked at build: the build fails once an article stops saying it. Only these famous
    // names were looked up (the list below); a pilgrim estimate is no visitor count, so the Basilica of Guadalupe's
    // "some twenty million pilgrims" stays out and the name is free. Older or vaguer figures (Westminster Abbey's 1.75
    // million in 1997, Petra's "close to a million") leave theirs free too.
    textRows: [
      {
        name: "Notre-Dame de Paris",
        page: "Notre-Dame de Paris",
        value: "12 million",
        says: "In the early 21st century, about 12 million people visited Notre-Dame annually",
        year: "a year, early 21st century",
      },
      {
        name: "Great Wall of China",
        page: "Great Wall of China",
        value: "10 million",
        says: "The Badaling Great Wall saw nearly 10 million visitors in 2018",
        // "Nearly": ranked just under the Summer Palace's "about 10 million", shown as written.
        n: 9_900_000,
        year: "nearly, at Badaling in 2018",
      },
      {
        name: "Summer Palace",
        page: "Summer Palace",
        value: "10 million",
        says: "attracts about 10 million tourists annually",
        year: "a year, about",
      },
      {
        name: "Leaning Tower of Pisa",
        page: "Leaning Tower of Pisa",
        value: "5 million",
        says: "receiving over 5 million visitors each year",
        year: "a year, at least",
      },
      {
        name: "Angkor Wat",
        page: "Angkor Wat",
        value: "2.5 million",
        says: "attracts more than 2.5 million visitors every year",
        year: "a year, at least",
      },
      {
        name: "Mount Rushmore",
        page: "Mount Rushmore",
        value: "2,440,449",
        says: "A total of 2,440,449 people visited the park in 2022.",
        year: "in 2022",
      },
      // The week's audit (Dec 11) looked up the famous landmarks players name: these two articles give a yearly count,
      // which ranks them #52 and #53. The rest give none (the Golden Gate Bridge, the Great Pyramid, Christ the
      // Redeemer, the Temple of Heaven, the Sistine Chapel, the CN Tower), only a month's (the Western Wall's 1.5
      // million in Tishrei 2009) or an older one (the Washington Monument's average of 631,000 a year over 2005 to
      // 2010): free, below.
      {
        name: "Tower Bridge",
        page: "Tower Bridge",
        value: "889,338",
        says: "in 2019 Tower Bridge had 889,338 visitors",
        year: "in 2019",
      },
      {
        name: "Buckingham Palace",
        page: "Buckingham Palace",
        value: "683,000",
        says: "In the year to 31 March 2025, 683,000 people visited the palace",
        year: "in the year to March 2025",
      },
    ],
    // The Acropolis's 7,200,000 "in 2016" came from a trivia page dated January 2016, not a count, and no article gives
    // an official one (judge, Dec 6): no figure beats a wrong one, so it is free, like the famous names below.
    skip: ["Acropolis of Athens"],
    // Famous landmarks the page doesn't rank: free, and real names, never corrected into an answer.
    knownNames: [
      "Acropolis", "Acropolis of Athens", "Parthenon", "Basilica of Our Lady of Guadalupe", "Basilica of Guadalupe",
      "Sacré-Cœur", "Sacre Coeur", "Louvre", "Big Ben", "Westminster Abbey", "Stonehenge",
      "Christ the Redeemer", "Pyramids of Giza", "Great Pyramid of Giza", "Pyramids", "Giza pyramids", "Egyptian pyramids",
      "Petra", "Golden Gate Bridge", "Washington Monument", "Empire State Building", "Burj Khalifa", "Sydney Opera House",
      "Brandenburg Gate", "Trevi Fountain", "Pantheon", "Red Square", "Times Square", "Gateway of India",
      "St. Paul's Cathedral", "Milan Cathedral", "Duomo", "Vatican Museums", "Sistine Chapel",
      "Blue Mosque", "Alcatraz", "Space Needle", "CN Tower", "Tokyo Tower", "Tokyo Skytree", "Kinkaku-ji",
      "Potala Palace", "Terracotta Army", "Temple of Heaven", "Grand Palace", "Borobudur",
      "Golden Temple", "Qutb Minar", "Red Fort", "India Gate", "Hampi", "Hollywood Sign", "Arlington National Cemetery",
      // Other ways players name them (the week's audit, Dec 11: these found nothing).
      "Cristo Redentor", "Christ the Redeemer statue", "Great Pyramid", "Great Pyramids", "Great Pyramids of Giza",
      "Pyramid of Giza", "Pyramid of Khufu", "Giza pyramid complex", "Western Wall", "Wailing Wall", "Kotel", "Tiantan",
    ],
  },
  {
    id: "stock-exchanges",
    category: "Business",
    title: "Largest stock exchanges",
    noun: "stock exchanges",
    prompt: "Name the 10 largest stock exchanges, by the total value of the companies listed on them (2026)",
    page: "List of major stock exchanges",
    // The "$1 Trillion Club": every exchange or exchange group whose listed companies are worth over US$1 trillion
    // (the table isn't in order: Korea sits above Toronto). September 2026 is the caption's date, not the figures':
    // they cite pages from different months of 2026, or nothing (list judge, Dec 6). #10 Taiwan (June) and #11 Toronto
    // come from different sources: recheck the two at every rebuild.
    tables: [0],
    name: "Stock exchange",
    value: "Market cap",
    metric: "Market capitalization (2026)",
    // Each exchange's country, for the matcher: "india" offers Bombay's and the National Stock Exchange to choose from,
    // "china" Shanghai's and Shenzhen's (Euronext's row says Europe: no country).
    countryCol: "Region",
    prefix: "$",
    unit: " trillion",
    dataAsOf: "2026, figures from different months",
    // The names players use: Tokyo's exchange for its group, Frankfurt's for Deutsche Börse's.
    rename: {
      "Japan Exchange Group": "Tokyo Stock Exchange",
      "German Stock Exchange": "Frankfurt Stock Exchange",
      "National Stock Exchange": "National Stock Exchange of India",
    },
    aliases: {
      // A city or a country with two of them offers both (list judge, Dec 6: "mumbai", "nyc" and "united states" found
      // nothing, "india" only the NSE); a city with one is that exchange, so a misspelt city ("toyko", "shangai")
      // finds it too.
      "New York Stock Exchange": [
        "NYSE", "Wall Street", "Big Board", "New York Stock Exchange (NYSE)", "New York City", "NYC", "United States",
      ],
      Nasdaq: ["NASDAQ", "Nasdaq Stock Market", "The Nasdaq Stock Market", "New York City", "NYC", "United States"],
      "Shanghai Stock Exchange": ["SSE", "Shanghai"],
      // Its exchanges in each city, as players call them (Milan's Borsa Italiana since 2021, Oslo Børs since 2019),
      // and their cities and countries.
      Euronext: [
        "Paris", "Amsterdam", "Brussels", "Lisbon", "Porto", "Dublin", "Milan", "Oslo", "Athens", "France", "Netherlands",
        "Belgium", "Portugal", "Ireland", "Italy", "Norway", "Greece",
        "Euronext Paris", "Paris Stock Exchange", "Paris Bourse", "Euronext Amsterdam", "Amsterdam Stock Exchange",
        "Euronext Brussels", "Brussels Stock Exchange", "Euronext Lisbon", "Lisbon Stock Exchange", "Euronext Dublin",
        "Irish Stock Exchange", "Borsa Italiana", "Milan Stock Exchange", "Euronext Milan", "Oslo Børs", "Oslo Bors",
        "Oslo Stock Exchange", "Euronext Athens", "Athens Stock Exchange",
      ],
      "Tokyo Stock Exchange": ["Japan Exchange Group", "JPX", "TSE", "Tokyo Exchange", "Japan Stock Exchange", "Tokyo"],
      "Shenzhen Stock Exchange": ["SZSE", "Shenzhen"],
      "Hong Kong Stock Exchange": ["HKEX", "Hong Kong Exchange", "Hong Kong Exchanges and Clearing", "SEHK"],
      "Bombay Stock Exchange": ["BSE", "Mumbai Stock Exchange", "BSE India", "Mumbai", "India"],
      "National Stock Exchange of India": ["NSE", "NSE India", "Mumbai", "India"],
      "Taiwan Stock Exchange": ["TWSE", "Taipei"],
      "Korea Exchange": ["KRX", "Korea Stock Exchange", "Seoul Stock Exchange", "Korean Stock Exchange", "Seoul", "Busan"],
      "Toronto Stock Exchange": ["TSX", "Toronto"],
      "London Stock Exchange": ["LSE", "London Exchange", "London"],
      "Frankfurt Stock Exchange": ["Deutsche Börse", "Deutsche Borse", "German Stock Exchange", "Frankfurt Exchange", "Frankfurt"],
      "Saudi Exchange": ["Tadawul", "Saudi Stock Exchange", "Riyadh"],
      "Australian Securities Exchange": ["ASX", "Australian Stock Exchange", "Sydney"],
      "SIX Swiss Exchange": ["Swiss Exchange", "Swiss Stock Exchange", "Zurich Stock Exchange", "SIX", "Zurich"],
      "Johannesburg Stock Exchange": ["JSE", "Johannesburg"],
      B3: [
        "Brasil Bolsa Balcão", "BM&F Bovespa", "BM&FBovespa", "Bovespa", "São Paulo Stock Exchange", "Sao Paulo Stock Exchange",
        "São Paulo",
      ],
      "Tel Aviv Stock Exchange": ["TASE", "Tel Aviv"],
      "Nasdaq Nordic and Baltic Exchanges": [
        "Nasdaq Nordic", "Nasdaq Stockholm", "Stockholm Stock Exchange", "Nasdaq Copenhagen", "Copenhagen Stock Exchange",
        "Nasdaq Helsinki", "Helsinki Stock Exchange", "Nasdaq Iceland", "Nasdaq Baltic", "Stockholm", "Copenhagen", "Helsinki",
        "Reykjavik", "Sweden", "Denmark", "Finland", "Iceland",
      ],
    },
    // Redirects that name a quote service, a chairwoman, a ceremony, an index, a TV channel, a clearing house, a
    // trading system and a futures exchange Euronext sold (LIFFE, now ICE's). "Chinese stock market" is Shenzhen's too.
    junkAliases: [
      "NASDAQ Level II", "Level 2", "Sharon Bowen", "NYSE trading bell", "Chinese stock market", "BSE Broadcast", "BSE 500",
      "NSE Clearing", "National Exchange for Automated Trading", "NYSE Liffe", "Euronext.liffe", "CC&G",
      "Compagnie des Agents de Change",
    ],
    // Exchanges under the trillion: free, and real names. Not "Taipei Exchange" or the Canadian Securities Exchange
    // as aliases: other exchanges (Taipei's over-the-counter market, a small Toronto one).
    knownNames: [
      "Moscow Exchange", "Singapore Exchange", "Bolsa de Madrid", "Madrid Stock Exchange", "Mexican Stock Exchange",
      "Bursa Malaysia", "Indonesia Stock Exchange", "Stock Exchange of Thailand", "Philippine Stock Exchange",
      "Borsa Istanbul", "Dubai Financial Market", "Abu Dhabi Securities Exchange", "Vienna Stock Exchange",
      "Warsaw Stock Exchange", "Chicago Stock Exchange", "Chicago Mercantile Exchange", "Cboe", "NYSE American",
      "American Stock Exchange", "London Metal Exchange", "Qatar Stock Exchange", "Kuwait Stock Exchange",
      "Santiago Stock Exchange", "Buenos Aires Stock Exchange", "Bolsa de Valores de Colombia", "Lima Stock Exchange",
      "New Zealand Exchange", "Nigerian Exchange", "Egyptian Exchange", "Karachi Stock Exchange", "Pakistan Stock Exchange",
      "Dhaka Stock Exchange", "Colombo Stock Exchange", "Ho Chi Minh City Stock Exchange", "Hanoi Stock Exchange",
      "Budapest Stock Exchange", "Prague Stock Exchange", "Bucharest Stock Exchange", "Luxembourg Stock Exchange",
      "Nagoya Stock Exchange", "Beijing Stock Exchange", "Shanghai Futures Exchange", "Taipei Exchange",
      "Canadian Securities Exchange", "Sydney Stock Exchange",
    ],
  },
  // Dec 11: candidates for the week of Dec 21. Dropped before building: Starbucks stores by country and space travelers
  // by nationality (Wikipedia has no table counting either), airlines by passengers (every table stops at 10, and the
  // passenger table leaves out the Chinese groups), religions (figures in three units, ranges, and Voodoo above
  // Judaism), employers (two 10-row tables).
  {
    id: "first-states",
    debut: true,
    category: "Culture",
    title: "First US states to join the Union",
    noun: "US states",
    prompt: "Name the 10 US states that joined the Union first (by the date each ratified the Constitution or was admitted)",
    page: "List of U.S. states by date of admission to the Union",
    // The 13 original states ratified the Constitution (Delaware first, December 7, 1787); the rest were admitted.
    // Ranked by the table's order (its "#" column); the date is what a player sees.
    tables: [0],
    name: 1,
    value: 0,
    metric: "Order of joining the Union",
    keepOrder: true,
    lowerIsBetter: true,
    shownCol: "Date",
    shownAs: /^([A-Z][a-z]+ \d{1,2}, \d{4})/,
    skip: NOT_STATES,
    universe: "us-states",
    junkAliases: STATE_JUNK,
    // The 13 colonies by their own names (the week's audit, Dec 11: "province of pennsylvania" and "colony of virginia"
    // found nothing, "massachusetts bay" was only a confirm). The Province of Carolina split in two: it asks which.
    // Nicknames are every state list's (intent.ts STATE_NICKNAMES).
    aliases: {
      Delaware: ["Delaware Colony", "Colony of Delaware", "Lower Counties on the Delaware"],
      Pennsylvania: ["Province of Pennsylvania", "Pennsylvania Colony", "Colony of Pennsylvania"],
      "New Jersey": ["Province of New Jersey", "New Jersey Colony", "Colony of New Jersey"],
      Georgia: ["Province of Georgia", "Georgia Colony", "Colony of Georgia"],
      Connecticut: ["Connecticut Colony", "Colony of Connecticut"],
      Massachusetts: [
        "Massachusetts Bay", "Massachusetts Bay Colony", "Province of Massachusetts Bay", "Colony of Massachusetts Bay",
        "Plymouth Colony",
      ],
      Maryland: ["Province of Maryland", "Maryland Colony", "Colony of Maryland"],
      "South Carolina": ["Province of South Carolina", "South Carolina Colony", "Province of Carolina", "Carolina Colony"],
      "New Hampshire": ["Province of New Hampshire", "New Hampshire Colony", "Colony of New Hampshire"],
      Virginia: ["Colony of Virginia", "Virginia Colony", "Colony and Dominion of Virginia"],
      "New York": ["Province of New York", "New York Colony", "Colony of New York"],
      "North Carolina": ["Province of North Carolina", "North Carolina Colony", "Province of Carolina", "Carolina Colony"],
      "Rhode Island": [
        "Colony of Rhode Island", "Rhode Island Colony", "Colony of Rhode Island and Providence Plantations",
        "Rhode Island and Providence Plantations", "State of Rhode Island and Providence Plantations",
      ],
    },
  },
  {
    id: "christmas-films",
    debut: true,
    category: "Entertainment",
    title: "Highest-grossing Christmas films",
    noun: "films",
    prompt: "Name the 10 Christmas films that made the most at the box office worldwide (not adjusted for inflation)",
    page: "List of highest-grossing Christmas films",
    // The page's 50 Christmas films by worldwide gross, Batman Returns and Die Hard 2 among them.
    tables: [0],
    name: "Title",
    value: "Worldwide gross",
    metric: "Worldwide box office gross",
    works: true,
    // "Elf (2003)", "polar express 2004": every row also answers to its title with the table's year, as players tell
    // films apart (the week's audit, Dec 11: a title with its year found nothing). "A Christmas Carol (1984)" stays
    // another film.
    titleYears: true,
    // The 2000 film by the name players use; "the grinch" is the 2018 one (#1). The 1994 remake of Miracle on 34th
    // Street (#50) says its year: most players mean the 1947 film, which the ranking leaves out (judge, Dec 11).
    rename: {
      "Dr. Seuss' How the Grinch Stole Christmas": "How the Grinch Stole Christmas",
      "Miracle on 34th Street": "Miracle on 34th Street (1994)",
    },
    aliases: {
      "The Grinch": ["Grinch", "The Grinch 2018", "Grinch 2018"],
      "How the Grinch Stole Christmas": [
        "Dr. Seuss' How the Grinch Stole Christmas", "How the Grinch Stole Christmas 2000", "The Grinch 2000", "Grinch 2000",
        // How the title is often misremembered, and the film by its star (judge, Dec 11).
        "The Grinch Who Stole Christmas", "Grinch Who Stole Christmas", "Grinch Jim Carrey", "Jim Carrey Grinch",
        "Jim Carrey's Grinch",
        // His name with one r, as often typed: "grinch jim carey" put the 2018 film (#1) in the box (the week's audit).
        "Grinch Jim Carey", "Jim Carey Grinch", "Jim Carey's Grinch",
      ],
      "Home Alone 2: Lost in New York": ["Home Alone 2", "Lost in New York", "Home Alone Lost in New York"],
      "Alvin and the Chipmunks": ["Alvin", "The Chipmunks", "Chipmunks", "Alvin & the Chipmunks"],
      "The Polar Express": ["Polar Express"],
      "A Christmas Carol": ["Christmas Carol", "Disney's A Christmas Carol", "A Christmas Carol 2009"],
      "Die Hard 2": ["Die Hard 2: Die Harder", "Die Harder"],
      // Its year as the franchise table gives it (`titleYears` reads the ranked table's).
      "Die Hard": ["Die Hard 1988"],
      // "The Santa Claus" is how it is often misspelled (judge, Dec 11).
      "The Santa Clause": ["Santa Clause", "The Santa Claus"],
      "The Santa Clause 2": ["Santa Clause 2"],
      "The Santa Clause 3: The Escape Clause": ["Santa Clause 3", "The Santa Clause 3", "The Escape Clause"],
      "The Nightmare Before Christmas": ["Nightmare Before Christmas", "A Nightmare Before Christmas"],
      "National Lampoon's Christmas Vacation": ["Christmas Vacation", "National Lampoons Christmas Vacation"],
      "Office Christmas Party": ["Office Party"],
      "A Bad Moms Christmas": ["Bad Moms Christmas"],
      "Miracle on 34th Street (1994)": ["Miracle on 34th Street", "Miracle on 34th Street 1994"],
    },
    // Die Hard isn't in the ranking ("its status as a Christmas film is disputed", its article says), but the page's own
    // franchise table counts it, with its gross: it ranks by that (#22), and "die hard" asks which, Die Hard or Die Hard 2.
    textRows: [{ name: "Die Hard", value: "$141,603,197", says: "Die Hard (1988) $141,603,197" }],
    // A song from the film, a score track, a parody, a house, a board game and a remake among the redirects.
    junkAliases: [
      "Lonely Christmas Eve", "Glasgow Love Theme", "How The Grinch Stole Christmas 2", "Home Alone House",
      "Home alone family fun edition", "Home Alone remake",
    ],
    // Every other Christmas film, TV film and special Wikipedia lists: real names, free, since the ranking leaves them
    // out ("It's a Wonderful Life", "A Christmas Story", "Klaus"), and never corrected into an answer.
    knownOnly: [{ page: "List of Christmas films", tables: range(0, 20), name: "Title", skip: ["The Grinch that Stole Bitches"] }],
    // The Muppets' Carol in other words, and sequels and first films that are no Christmas film: free, never the one in
    // the ranking ("christmas carol muppets" put A Christmas Carol in the box, judge, Dec 11).
    knownNames: [
      "Home Alone 3", "Rise of the Guardians", "The Muppet Christmas Carol", "Muppet Christmas Carol",
      "Muppets Christmas Carol", "Christmas Carol Muppets", "Jack Frost", "The Batman", "Batman Forever", "Batman Begins",
      "Alvin and the Chipmunks: The Squeakquel", "The Squeakquel", "Alvin and the Chipmunks: Chipwrecked", "Chipwrecked",
      "Alvin and the Chipmunks: The Road Chip", "The Road Chip", "Daddy's Home", "Bad Moms", "Gremlins 2: The New Batch",
      "Live Free or Die Hard", "A Good Day to Die Hard", "Die Hard with a Vengeance",
    ],
    fullPool: "every Christmas film in the page's ranking; every other Christmas film Wikipedia lists is free",
  },
  {
    id: "container-ports",
    category: "Business",
    title: "Busiest container ports",
    noun: "ports",
    placesIn: "world",
    prompt: "Name the 10 busiest container ports in the world (containers handled in 2024; name the port's city)",
    page: "List of busiest container ports",
    // 2024 for all 51 ranked ports (Lloyd's List and the World Shipping Council). The page's 2025 table has figures for
    // its top 18 only, with the same top 10. Jeddah's 5,586 thousand TEU (2023, the page's latest) is more than #34
    // Yingkou's 5,560 in 2024, though both show as 5.6 million: the ranking stops at #33 (Lianyungang, 6.7 million, a
    // fifth more), and the rows past it show their figure with no rank (`rankedTop`; coordinator, Dec 14).
    rankedTop: 33,
    tables: [1],
    name: "Port",
    value: "2024",
    metric: "Containers handled in 2024",
    // The table's thousands of TEU shown in millions, as the press writes them: Shanghai's 51,506 is "51.5 million TEU".
    scale: 1000,
    unit: " million TEU",
    dataAsOf: "2024",
    rankedOnly: true,
    // The names players use: Dubai's port, Mumbai's, Saigon's.
    rename: {
      "Jebel Ali Dubai": "Jebel Ali",
      "Ho Chi Minh Saigon": "Ho Chi Minh City",
      "New York / New Jersey": "New York and New Jersey",
      "Taicang / Suzhou": "Taicang",
      "Jawaharlal Nehru": "Jawaharlal Nehru Port",
    },
    // The ports' own articles, not their cities' (whose redirects are districts, nicknames and business parks).
    articles: {
      Shanghai: "Port of Shanghai", Singapore: "Port of Singapore", "Ningbo-Zhoushan": "Port of Ningbo",
      Shenzhen: "Port of Shenzhen", Qingdao: "Port of Qingdao", Guangzhou: "Port of Guangzhou", Busan: "Port of Busan",
      Tianjin: "Port of Tianjin", "Jebel Ali": "Port of Jebel Ali", "Port Klang": "Port Klang",
    },
    aliases: withPortOf({
      "Ningbo-Zhoushan": ["Ningbo", "Zhoushan", "Ningbo Zhoushan"],
      "Jebel Ali": ["Dubai", "Port of Dubai", "Jebel Ali Port", "Port of Jebel Ali"],
      "Port Klang": ["Klang"],
      Busan: ["Pusan"],
      // The cities' older names in English.
      Guangzhou: ["Canton"],
      Qingdao: ["Tsingtao"],
      "Ho Chi Minh City": ["Saigon", "Ho Chi Minh"],
      "New York and New Jersey": ["New York", "New Jersey", "NYC", "Newark", "Port Newark"],
      "Jawaharlal Nehru Port": ["Nhava Sheva", "JNPT", "Mumbai"],
      Taicang: ["Suzhou"],
      "Cai Mep": ["Cái Mép", "Vung Tau", "Vũng Tàu"],
      "Tanger-Med": ["Tanger Med", "Tangier", "Tanger"],
      "Tanjung Priok": ["Jakarta"],
      "Tanjung Perak": ["Surabaya"],
      Colón: ["Colon"],
      Bremen: ["Bremerhaven"],
      Balboa: ["Panama City"],
      // Short forms and an old spelling the judge typed (Dec 11).
      "Los Angeles": ["LA"],
      "Hong Kong": ["HK"],
      Tianjin: ["Tientsin"],
    }),
    also: [
      // Ports with no 2024 figure show their 2023 one ("Jeddah: 5.6 million TEU (2023)").
      { tables: [1], name: "Port", value: "2023", where: { col: "2023", match: /\d/ }, dated: { scale: 1000 } },
    ],
    // Ports the table names with no recent figure, and famous ones it leaves out: free, and real names.
    knownOnly: [{ tables: [1], name: "Port" }],
    knownNames: ["Felixstowe", "Southampton", "London Gateway", "Le Havre", "Marseille", "Genoa", "Vancouver", "Seattle", "Oakland"],
    // The port cities' districts, a stadium and a neighbourhood among the redirects, no name for a port.
    junkAliases: [
      "Bremen enclave", "Rönnebeck", "Schwachhausen", "Grohn", "Arsten", "North Long Beach, California",
      "Laem Chabang municipal Stadium", "Haiqu", "Shijiusuo", "Xinhailian", "Margarita, Panama",
    ],
  },
  {
    id: "europe-area",
    category: "Geography",
    title: "Largest European countries by area",
    noun: "countries",
    prompt: "Name the 10 largest countries in Europe by area (only the European part of a transcontinental country counts)",
    page: "List of European countries by area",
    // Transcontinental countries rank by their European part: Russia's 3,952,550 km² west of the Urals, Kazakhstan's
    // 148,000 (#14), Turkey's 23,757 (#37). The UK (#11, 244,381) is the trap just below Italy.
    tables: [0],
    name: "Country or dependency",
    value: "Europe area",
    metric: "Area in Europe",
    unit: " km²",
    // Dependencies (the Faroes, Jersey), Kosovo and the breakaway states have no rank: free. So is Greenland, which
    // the page lists as sometimes counted as European, though it lies in North America: not a life. Svalbard and Jan
    // Mayen, which the table leaves out, came from the countries universe as an answer outside the top 10, though
    // Norway's 385,207 km² takes both in (list judge, Dec 11): free like the other dependencies.
    rankedOnly: true,
    unrankedRowsFree: true,
    skip: ["Europe", "Greenland", "Svalbard and Jan Mayen"],
    universe: "countries",
    region: "Europe",
  },
  {
    id: "immigrant-countries",
    debut: true,
    category: "Geography",
    title: "Countries with the most immigrants",
    noun: "countries",
    prompt: "Name the 10 countries with the most immigrants (people living there who were born in another country)",
    page: "List of sovereign states and dependent territories by immigrant population",
    // The UN's international migrant stock for 2024. Russia (#10) is the one people forget; Turkey (#11) and Italy (#12)
    // are the near misses.
    tables: [0],
    name: "Country or territory",
    value: "Immigrants 2024",
    metric: "Immigrants (UN 2024)",
    dataAsOf: "2024",
    // Rows edited on the page away from the UN figures the column cites (list judge, Dec 11: France's 12,986,757 against
    // the 9.2 million of Immigration to France; Egypt's 9,985,453 made it #6). Every other row matches the UN's. The
    // share column was edited with them, so it implies each country's own population and can't show the edit.
    overrides: Object.fromEntries(
      Object.entries({
        Germany: "16,750,084",
        France: "9,186,757",
        Spain: "8,870,527",
        Egypt: "1,139,820",
        Jordan: "5,280,168",
        Switzerland: "2,773,840",
        Hungary: "689,565",
        "South Korea": "1,811,507",
        Poland: "1,739,901",
      }).map(([name, value]) => [name, { value, source: "UN DESA International Migrant Stock 2024 (Our World in Data, migrant-stock-total)" }]),
    ),
    // The UN's own names, as the other country lists name them: as a row's name "Republic of Moldova" and "Syrian Arab
    // Republic" became known names, and a retrain stopped reading them as the country on the other country lists
    // (scripts/lexicon.test.ts, lostCountries), and "syria" as no desert (strayCountries).
    rename: {
      "Syrian Arab Republic": "Syria",
      "United Republic of Tanzania": "Tanzania",
      "Republic of Moldova": "Moldova",
      "State of Palestine": "Palestine",
      "Brunei Darussalam": "Brunei",
      "Cabo Verde": "Cape Verde",
      "Côte d'Ivoire": "Ivory Coast",
      Czechia: "Czech Republic",
      Congo: "Republic of the Congo",
      "Sao Tome and Principe": "São Tomé and Príncipe",
    },
    // The UN's Caribbean total is a region, and the Channel Islands, the US Virgin Islands and Wallis and Futuna are
    // dependencies by the UN's names.
    skip: [...DEPENDENCIES, "Caribbean", "Channel Islands", "United States Virgin Islands", "Wallis and Futuna Islands"],
    universe: "countries",
    // The UK by the UN's name, and "united state", which the matcher doesn't correct (its fix for every list is
    // queued): both found nothing (the week's audit, Dec 11).
    aliases: {
      "United States": ["United State"],
      "United Kingdom": ["United Kingdom of Great Britain and Northern Ireland"],
    },
  },
  {
    id: "pharma-companies",
    debut: true,
    category: "Business",
    title: "Largest drug companies by revenue",
    noun: "companies",
    prompt: "Name the 10 pharmaceutical companies with the most revenue in 2025",
    page: "List of largest pharmaceutical companies by revenue",
    // Johnson & Johnson first, China's Sinopharm second; Sanofi (#11) is the trap below Bayer. Companies with no 2025
    // figure yet (Boehringer Ingelheim, Takeda) show their 2024 one. Boehringer's $29.37 billion (2024) is $0.07
    // billion under #18 Gilead's 2025 figure, so its own 2025 could pass it: the ranking stops at #17 (Amgen, $36.75
    // billion, a quarter more), and the rows past it show their figure with no rank (`rankedTop`; coordinator, Dec 14:
    // "Teva is #20" was false).
    rankedTop: 17,
    tables: [0],
    name: "Company",
    value: "2025",
    metric: "Revenue in 2025",
    prefix: "$",
    unit: " billion",
    dataAsOf: "2025",
    // Both report in euros, and the page converts them at different rates (Sanofi's $52.15 billion is €43.62 billion at
    // 1.196, Bayer's $49.56 billion €45.6 billion at 1.087), which put Sanofi ahead though Bayer sold more (list judge,
    // Dec 11). Both at the ECB's 2025 average reference rate, 1.1300 dollars to the euro: the year the revenue was made.
    overrides: {
      Bayer: { value: "51.53", source: "€45.6 billion (Bayer's article) at the ECB's 2025 average, 1.1300 $/€" },
      Sanofi: { value: "49.29", source: "€43.62 billion (Sanofi's article) at the ECB's 2025 average, 1.1300 $/€" },
    },
    rename: {
      "Eli Lilly & Co": "Eli Lilly",
      Novo: "Novo Nordisk",
      GlaxoSmithKline: "GSK",
      "Teva Pharmaceuticals": "Teva",
    },
    articles: { "Novo Nordisk": "Novo Nordisk", Roche: "Hoffmann-La Roche", Sinopharm: "China National Pharmaceutical Group" },
    aliases: {
      "Johnson & Johnson": ["J&J", "Johnson and Johnson", "JNJ", "Janssen"],
      Sinopharm: ["China National Pharmaceutical Group"],
      // The companies they bought or merged with, by their own names, as "Janssen" is J&J's; "Fizer", as it sounds
      // (the week's audit, Dec 11: each found nothing, "wyeth" and "genentech" said they weren't in the ranking).
      Roche: ["Hoffmann-La Roche", "Hoffmann La Roche", "F. Hoffmann-La Roche", "Genentech"],
      "Eli Lilly": ["Lilly", "Eli Lilly and Company"],
      "Merck & Co.": ["Merck", "MSD", "Merck Sharp & Dohme", "Schering-Plough"],
      Pfizer: ["Warner-Lambert", "Wyeth", "Fizer"],
      AstraZeneca: ["Astra", "Zeneca"],
      "Bristol Myers Squibb": ["BMS", "Bristol-Myers Squibb", "Bristol Myers"],
      GSK: ["GlaxoSmithKline", "Glaxo", "GSK plc", "SmithKline Beecham", "SmithKline", "Glaxo Wellcome"],
      "Abbott Laboratories": ["Abbott"],
      "Novo Nordisk": ["Novo"],
      "Merck KGaA": ["Merck Group", "EMD"],
      Takeda: ["Takeda Pharmaceutical"],
      "Boehringer Ingelheim": ["Boehringer"],
      "Gilead Sciences": ["Gilead"],
      "Regeneron Pharmaceuticals": ["Regeneron"],
      "Vertex Pharmaceuticals": ["Vertex"],
      "Astellas Pharma": ["Astellas"],
      "Baxter International": ["Baxter"],
      "Otsuka Holdings": ["Otsuka"],
      "Shanghai Pharmaceuticals": ["Shanghai Pharma"],
    },
    also: [
      {
        tables: [0],
        name: "Company",
        value: "2024",
        where: { col: "2024", match: /\d/ },
        rename: { "Merck Group": "Merck KGaA", "Takeda Pharmaceutical": "Takeda" },
        dated: { prefix: "$" },
      },
    ],
    // People, products, a separate company and units sold off (Sandoz is its own company since 2023; Johnson's
    // baby products went to Kenvue, #21).
    junkAliases: [
      "Theodore Seltzer", "Robert M. Davis", "Jean-François Dehecq", "Gérard Le Fur", "Synlogic", "Baby cologne",
      "Johnson's", "Johnson & Johnson Consumer", "Pfizer litigation", "Merck Books", "Merck Publishing", "MSD for Mothers",
      "Roccal", "Roccal-D", "Tixylix", "Triaminic", "Milbemax", "Durasoft", "Sandoz", "Sandoz AG",
      "Sandoz A. G.", "Sandoz Pty Ltd", "Sandoz Pharmaceuticals", "Sandoz Laboratories", "Lek", "Eon Labs", "Fougera",
      "Hexal Australia", "Hexal International Group", "Aventis CropScience USA", "Novartis Animal Health", "Genoptix",
      "Intra-Cellular Therapies", "Auris Health", "Verb Surgical", "Rosetta Biosoftware", "Intervet",
      // Bayer's logo, the landmark lit with it, and Covestro (its plastics unit, a separate company since 2015).
      "Bayer Kreuz Leverkusen", "Bayer Cross Leverkusen", "Bayer cross", "Covestro, India",
    ],
    // Famous drug makers below the table's $10 billion line or folded into others: free, and real names.
    // India's largest drug maker read as Sinopharm (#2) to confirm (list judge, Dec 11).
    // Sandoz (Novartis's generics until 2023), Mylan (merged into Viatris, #24, in 2020) and Grifols said "not one of
    // the companies here" (the week's audit, Dec 11).
    knownNames: [
      "Moderna", "BioNTech", "Biogen", "Novavax", "CSL", "Allergan", "Celgene", "Sun Pharma", "Sun Pharmaceutical",
      "Sun Pharmaceutical Industries", "Sandoz", "Mylan", "Grifols",
    ],
    // "lily" read as a name of its own ("Lily isn't in this ranking") though Eli Lilly is #4; an English word, so no
    // alias (the week's audit, Dec 11).
    slips: { Lilly: ["Lily"] },
  },
  {
    id: "us-coastline",
    category: "Geography",
    title: "US states with the longest coastlines",
    noun: "US states",
    prompt: "Name the 10 US states with the longest ocean coastlines (the Great Lakes don't count)",
    page: "List of U.S. states by coastline",
    // Method 1, the Congressional Research Service's general coastline (tidal inlets left out), which only ocean
    // states have: Alaska 6,640 mi down to Massachusetts 192; South Carolina (#11, 187) and Washington (#12) are the
    // traps. NOAA's method 2 adds tidal inlets and the Great Lakes, and ranks Louisiana and Maine far higher.
    tables: [0],
    name: 0,
    value: "Method 1 (CRS) / Coastline",
    shownAs: /^([\d,]+ mi \([\d,]+ km\))/,
    metric: "Ocean coastline (bays and inlets not counted)",
    unit: " mi",
    skip: [...NOT_STATES, "U.S. Minor Outlying Islands", "Total"],
    universe: "us-states",
    junkAliases: STATE_JUNK,
    // The page: "30 states have a coastline: 23 with a coastline on the Arctic Ocean, Atlantic Ocean ... and/or
    // Pacific Ocean, and 8 with a Great Lakes shoreline" (New York has both). The rest have none.
    notes: Object.fromEntries([
      ...["Michigan", "Wisconsin", "Ohio", "Minnesota", "Pennsylvania", "Illinois", "Indiana"].map((s) => [s, "Great Lakes shore only"]),
      ...[
        "Arizona", "Arkansas", "Colorado", "Idaho", "Iowa", "Kansas", "Kentucky", "Missouri", "Montana", "Nebraska",
        "Nevada", "New Mexico", "North Dakota", "Oklahoma", "South Dakota", "Tennessee", "Utah", "Vermont",
        "West Virginia", "Wyoming",
      ].map((s) => [s, "no coastline"]),
    ]),
  },
  {
    id: "oldest-presidents",
    debut: true,
    category: "Culture",
    title: "Oldest US presidents at inauguration",
    noun: "presidents",
    prompt: "Name the 10 oldest US presidents on the day they first took office or returned to it (age at inauguration)",
    page: "List of presidents of the United States by age",
    // Every president, by his age on the day his presidency began, to the day. Trump (#45 and #47) and Cleveland (#22
    // and #24) have two rows each: each counts once, at his older start (Trump at 78 years, 220 days in 2025).
    tables: [0],
    name: "President",
    value: "Age at start of presidency",
    metric: "Age at the start of his presidency",
    yearsDays: true,
    people: true,
    fullPool: "every president of the United States",
    // Nicknames without their "Old", and Reagan's from his film role (the week's audit, Dec 11: each found nothing,
    // where "old tippecanoe" and "old rough and ready" worked).
    aliases: {
      "Andrew Jackson": ["Old Hickory", "Andy Jackson", "General Jackson"],
      "William Henry Harrison": ["Tippecanoe"],
      "Zachary Taylor": ["Rough and Ready"],
      "Ronald Reagan": ["The Gipper", "Gipper"],
    },
    // Redirects that name a poll, a cabinet, a term, a policy, a quote, a book or a relative, not the man.
    junkAliases: [
      "Trumpesque", "Trumponian", "Trumpean", "Trumponians", "Donald Trump popularity", "Trump popularity",
      "Trump popularity rating", "Trump opinion poll", "Trump poll rating", "Donald Trump opinion poll", "Trump poll",
      "Donald Trump popularity rating", "Donald Trump poll", "Trump polls", "Opinion pollings on the Trump presidencies",
      "Incumbent POTUS", "Current POTUS", "Tronald Dump", "Ronald Trump", "Donald John", "45th & 47th", "Draft Biden",
      "Jill Biden's husband", "Joe Biden cancer", "Biden Blast", "President Robinette", "Uncle Joe", "Reaganesque",
      "Reaganian", "Remembering Reagan", "William Henry Harrison presidency", "William H. Harrison's presidency",
      "William H. Harrison presidency", "9th presidency of the United States", "Ninth presidency of the United States",
      "Shortest-serving president of the United States", "James Buchanan judicial appointments", "\"Vision thing\"",
      "Taylor cabinet", "Octavia Pannell Taylor", "Octavia Taylor", "Zachary Taylor presidency", "Taylor presidency",
      "Zachary Taylor presidential transition", "12th presidency of the United States",
      "Twelfth presidency of the United States", "Taylorite United States", "Taylorite era", "Zachary Tyler",
      "Dynamic Conservatism", "Elizabeth Hutchinson Jackson", "Robert B. Randolph", "Andrew Jackson assassination attempts",
      "Thomas Jefferson survives.", "Michael Gerald Ford", "John Gardner Ford", "Ford shooting", "James Monroe and slavery",
      "Is it the Fourth?", "George Washington between the wars", "'Tis well", "Jacob Johnson", "Nixonian", "Arthur Nixon",
      "Harold Nixon", "Harold Samuel Nixon", "Arthur Burdg Nixon", "Marion Cleveland", "Grover Cleveland family",
      "Benjamin Harrison, VI", "Benjamin Harrison VII", "Benjamin Harrison VIII", "Harding Factor", "Send Mike immediately.",
      "Johnson Treatment", "Jessie Hoover", "Freedom Betrayed", "Jenna and Barbara Bush", "Barbara and Jenna Bush",
      "Bush twins", "Hayes Arbitration on Chaco", "Martin Van Buren and slavery", "Why not the best", "Peanutgate",
      "James Carter IV", "Jimmy Carter political positions", "Arthur P. Hinman", "I have a terrific headache.",
      "The business of America is business", "Calvin Coolidge Supreme Court candidates", "Good morning, Robert.",
      "Elizabeth Tyler", "Tazewell Tyler", "Tylerism", "Whig In Name Only", "The nourishment is palatable.",
      "James K. Polks life", "James K. Polk biography", "James K. Polk life", "James K. Polk and slavery",
      "Janes K. Polk and slavery", "James A. Garfield judicial appointments", "Eliza Garfield", "Garfield cabinet",
      "Eliza Arabella Garfield", "James Garfield's cabinet", "James Garfield's presidency", "James Garfield presidency",
      "Garfield presidency", "James A. Garfield presidency", "20th presidency of the United States",
      "Twentieth presidency of the United States", "Anna Kendrick Pierce", "Frank Robert Pierce", "Franklin Pierce, Jr.",
      "Obummer", "Roger Clinton, Sr.", "MTV president", "Clintonesque", "Hillary's husband", "Hillary Clinton's husband",
      "3 Kings", "Camelot era", "John F. Kennedy and civil rights", "Kennedyesque", "Kennedyism",
      "Please put out that light, James.",
    ],
    // Famous Americans who never were president: real names, free.
    // A president's son is a name of his own: "donald trump jr." put Donald Trump in the box to confirm (the week's
    // audit, Dec 11).
    knownNames: [
      "Benjamin Franklin", "Ben Franklin", "Alexander Hamilton", "Hillary Clinton", "Kamala Harris", "Al Gore",
      "Mike Pence", "Dick Cheney", "JD Vance", "Bernie Sanders", "John McCain", "Mitt Romney", "Robert F. Kennedy",
      "Martin Luther King Jr.", "Donald Trump Jr.", "Don Jr.", "Eric Trump", "Ivanka Trump", "Melania Trump",
    ],
  },
  {
    id: "body-elements",
    debut: true,
    category: "Science",
    title: "Most abundant elements in the human body",
    noun: "elements",
    prompt: "Name the 10 chemical elements that make up the most of the human body (by mass)",
    page: "Composition of the human body",
    // The elements of a 70 kg body by mass, 65 of them: oxygen (45 kg, mostly in water) to chlorine (#10, 95 g);
    // magnesium (#11) has 19 g and iron (#12) 4.2 g. Potassium and sulfur share #7 (0.14 kg each). The trace rows
    // whose figure lost its exponent ("8×10") give none (build.ts `parseValue`): answers that say so. Five of the top
    // 10 are also elements-crust's (oxygen, hydrogen, calcium, sodium, potassium).
    tables: [1],
    name: "Element",
    value: "Mass (kg)",
    metric: "Mass in a 70 kg person",
    unit: " kg",
    rename: { "Iron*": "Iron" },
    more: Object.fromEntries([...BODY_TRACES, "Germanium"].map((n) => [n, []])),
    notes: {
      ...Object.fromEntries(BODY_TRACES.map((n) => [n, "a trace, under a milligram"])),
      Germanium: "a trace",
    },
    // Every symbol of two letters that is no word (`withSymbols`), and the usual other spellings (ranks 11+ get no
    // redirects).
    aliases: withSymbols({
      Sulfur: ["Sulphur"],
      Phosphorus: ["Phosphorous"],
      Aluminium: ["Aluminum"],
      Caesium: ["Cesium"],
    }),
    // Symbols that are words, and redirects that are no name for the element: uses, compounds, adjectives, codes and
    // formulas.
    junkAliases: [
      ...WORD_SYMBOLS, "ATC code V03AN01", "ATCvet code QV03AN01", "Oxygen partial pressure", "Oxygen rings", "Oxygen applications",
      "Oxygen uses", "Medical oxygen", "Pure oxygen", "Active oxygen", "Oxygen, 8O", "O=O", "E948", "Carbon applications",
      "Carbon uses", "Carbon gas", "Carbonic", "Carbonous", "Hydrogen position in periodic table",
      "Compressed Gaseous Hydrogen", "Hydrogen applications", "Hydrogen uses", "Dihydro", "Hydrogen, 1H", "E949",
      "Industrial nitrogen", "Nitrogenation", "Organic nitrogen", "Nitrogenous", "Nitrogenous compound",
      "Atmospheric nitrogen", "Diazyne", "Polynitrogen", "S2 2S2 2P3", "ATC code V03AN04", "ATCvet code QV03AN04", "N≡N",
      "Nitrogen applications", "Nitrogen uses", "E941", "Calcium compounds", "Calcium compound",
      "Calcium cyclopentadienylide", "Calcium cyclopentadienyl", "Calcium applications", "Calcium uses",
      "Phosphorus compounds", "Phosphorus compound", "Peak phosphorus", "Peak phosphorous",
      "Phosphorus in biological systems", "Phosphorus in biology", "Phosphorus applications", "Phosphorus uses", "Phospho",
      "Potassium supplements", "Potassium supplement", "Potassium compounds", "Potassium compound",
      "Potassium Metabolism", "Potassium in nutrition and human health", "Dipotassium", "Potassium applications",
      "Potassium uses", "Sulfur-bearing", "Sulfurous compound", "Liquid sulphur", "Wettable sulphur", "Native sulfur",
      "ATC code D10AB02", "ATCvet code QD10AB02", "Beta-sulphur", "Beta-sulfur", "Purified sulfur", "Precipitated sulfur",
      "Colloidal sulfur", "Sublimed sulfur", "Sulfur soap", "Sulfur mining", "Sulfur applications", "Sulfur uses",
      "Sulphur applications", "Sulphur uses", "Burning sulphur", "Sulfuric", "Sulphuric", "Sulfurous", "Sulphurous",
      "Monosodium", "Nitrium", "Sodium mirror", "D lines", "Tetrasodium", "Disodium", "Sodium metabolism",
      "Sodium applications", "Sodium uses", "Sodium 23", "Liquid sodium", "Sodic", "Chlorine manufacturing process",
      "Hydrocarbons, chlorinated", "Chlorine-iron fire", "Chlorine compounds", "Chlorine compound",
      "Chlorine applications", "Chlorine uses", "Chloro group", "Chloro groups", "E925",
    ],
  },
  {
    id: "us-counties",
    debut: true,
    category: "Geography",
    title: "Most populous US counties",
    noun: "counties",
    placesIn: "United States",
    prompt: "Name the 10 most populous counties in the United States (2025 estimates)",
    page: "List of the most populous counties in the United States",
    // The 100 most populous counties and county equivalents, by the Census Bureau's July 2025 estimates. Riverside
    // (#10, 2,544,916) leads Clark, Nevada (#11, Las Vegas) by 137,690; Queens (#12) and King, Washington (#13,
    // Seattle) are close behind.
    tables: [0],
    name: "County",
    value: "July 1, 2025 estimates",
    metric: "Population (2025 est.)",
    dataAsOf: "2025",
    // The article titles ("Cook County, Illinois"), without the state but where two states have a county of the name.
    nameFromLink: true,
    nameStrip: /(?<!^(?:Orange|Montgomery|Suffolk|Middlesex|Essex|El Paso) County), [A-Z][a-z]+(?: [A-Z][a-z]+)*$/,
    // "Los Angeles", "Cook", "Miami-Dade".
    stripWords: /\s+County\b/g,
    // New York City's boroughs are its counties: the table's county names, linked to the boroughs' articles.
    rename: { Brooklyn: "Kings County", Queens: "Queens County", Manhattan: "New York County", "The Bronx": "Bronx County" },
    aliases: {
      "Kings County": ["Brooklyn"],
      "Queens County": ["Queens"],
      "New York County": ["Manhattan"],
      "Bronx County": ["The Bronx", "Bronx"],
    },
    // Redirects that are no name for the county: its offices, courts and sheriffs, places and parks in it, and state
    // names ("utah" is the state on a list of counties, not Utah County, #88). "Will" and "Lake" are plain words.
    junkAliases: [
      "Los Angeles County Office of Education", "LA County Office of Education", "Remington Ranch, TX",
      "Jacintoport, Texas", "San Diego County, California Probation", "SD Metro", "Orange Hills",
      "Orange Hills, California", "Orange Hills, CA", "South Orange County", "South Orange County, California",
      "Orange County Public Library", "The Orange County Plain Dealer", "United States Riviera",
      "Anaheim–Santa Ana edge city", "Santa Ana–Anaheim–Irvine, California", "Santa Ana-Anaheim-Irvine, CA",
      "North Dade", "Brooklyn NFL", "P.S. 193", "P S 193", "PS 172", "Brooklynite", "Brooklynites",
      "Ethnic groups in Brookyln", "Brooklyn Union", "Brooknam", "Clark County Park Police", "Clark County Coroner",
      "Las Vegas Township, Nevada", "Las Vegas Township", "Clark County Marshal's Office", "King County Parks",
      "King County Flood Control District", "Arlington County, Texas", "Tarrant County Sheriff's Office",
      "San Bernardino County Museum", "Bexar County District Court", "Browardian", "South Bay",
      "San Francisco South Bay", "Wayne County Sheriff", "Wayne County Sheriff's Office", "Wayne County Jail",
      "Wayne County Charter", "Middlesex County Sheriff's Office", "Eden, California", "Eden, CA", "Murray, CA",
      "Alameda County Office of Education", "Palm Beach County Sheriff's Office", "Palm Beach County Sheriff",
      "Suffolk County Sheriff's Office", "Suff", "Suffolk County, New York Sheriff's Office",
      "Suffolk County Legislature", "Suffolk County Executive", "Orange County Fire Rescue", "COLMS",
      "Nassau County Executive", "Travis County Commissioners Court", "Judge Charles F. Sandoval", "Nguyễn Nam Khôi",
      "52-3 State District Court", "Oakland County Sheriff", "Oakland County Jail", "Hennepin County Medical Examiner",
      "Wake County Parks and Recreation", "Allegheny Land Trust", "Rodfield, Pennsylvania", "Allegheny County Council",
      "Allegheny County Executive", "Garfield, Utah", "Salt Lake County Sheriff's Office",
      "Richmond, California Casino Proposals", "Richmond casinos", "West contra costa casinos",
      "Richmond Casino Proposals", "Richmond, CA Casino Proposals", "Ohmer, California",
      "Contra Costa County Sheriff's Office", "Fairfax Station Times", "South Alexandria, Virginia",
      "Potomac Banks, Virginia", "Potomac Banks", "Fulton County Sheriff's Office", "Buena Ayres",
      "Buena Ayres, Arizona", "Buenos Ayres, Arizona", "Montgomery County Sheriff's Office",
      "Mongomery County Sheriff's Office", "Mongtomery County Sheriff's Office", "Germantown Indoor Swim Center",
      "Montgomery County, Maryland Sheriff's Office", "Montgomery County Council", "Executive of Montgomery County",
      "Montgomery County Executive", "Denton County Sheriff's Office", "Special Programs for Aging Needs",
      "Duval florida", "Duval fl", "DCPS", "Fresno County Sheriff's Office", "Hamilton Mill, Georgia", "Nawfside",
      "Westchester County municipalities", "Westchester County towns", "Westchester County villages",
      "Westchester County cities", "Capitol", "Capitol Region Council of Governments",
      "Capitol Region Council of Governments, Connecticut", "Bergen County Blue Laws", "Bergen County Sheriff's Office",
      "Fort Bend County Real Estate", "Prince George's County Executives", "Prince George's County Executive",
      "Pinellas County Sheriff's Office", "Pinellas County, Florida Sheriff's Office", "Pinellas County Jail",
      "Pinellas peninsula", "Pinellas Public Library Cooperative", "Clearwater County, Florida",
      "Erie County Sheriff's Office", "Erie County, New York Sheriff's Office", "Charter Amendment One",
      "Pierce County Sheriff's Office", "DuPage County Median House Values", "Keyesville, CA",
      "Shelby County Courthouse", "Shelby County Sheriff's Office", "Essex County, New Jersey Executive",
      "Stephanie K. Fattman", "Erin Township, Michigan", "El Paso County Judge",
      "Montgomery County, Pennsylvania Sheriff's Office", "Lee Island Coast", "Lee County Sheriff's Office",
      "Lee County, Florida Sheriff's Office", "Snohomish Health District", "McCollum Park",
      "Snohomish County Sheriff's Office", "Snohomish County Transportation Authority", "Baltimore County Extension",
      "Baltimore County Farm Burea", "Catholic immigration to Baltimore County", "Gold Coast, California", "Oklahoma",
      "OK County, OK", "Multnomah County Chair", "Joint Office of Homeless Services", "Beargrass, Virginia",
      "Spring Hill, Georgia", "Spring Hill, GA", "Cobb Place", "Flair Forest", "Dekalb District Attorneys Office",
      "DeKalb County Fire and Rescue", "Lakeside, Georgia", "Utah", "UT County, UT", "Utah County Sheriff's Office",
      "Utah County, Utah Sheriff’s Office", "Theon, Texas", "Behrnsville", "Monroe County Sheriff's Office",
      "Monroe County, New York Sheriff's Office", "Una, Tennessee", "Denverite", "Denver East", "Graland",
      "Norfolk County Registry of Deeds", "Pavonia", "Hudson County Freeholder", "Hudson County Sheriff's Office",
      "Hudson County Prosecutor of the Pleas", "Jackson County Sheriff's Office", "Lake", "Slocum Lake", "Will",
      "Old Fort Arbuckle", "Red Fork oil field",
    ],
  },
  {
    id: "germany-cities",
    debut: true,
    category: "Geography",
    title: "Largest cities in Germany",
    noun: "cities",
    placesIn: "Germany",
    prompt: "Name the 10 most populous cities in Germany (2025 figures)",
    page: "List of cities in Germany by population",
    // The 80 cities over 100,000 (Großstädte). The table's figures are 2021 estimates; each city's article now gives the
    // state statistical offices' count for 31 Dec 2025 (updated from the 2022 census), which moves Bremen up to #10 and
    // Essen down to #11 (list judge, Dec 11). Every row takes its article's figure: Berlin's is the December 2025
    // estimate, Hamburg's the latest it gives (31 Dec 2024, 1,973,896; it stays #2 whatever 2025 brings). Bremen
    // (588,413) leads Essen (573,618) by 14,795.
    tables: [0],
    name: "City",
    value: "2021 estimate",
    metric: "Population (end of 2025)",
    dataAsOf: "2025",
    overrides: Object.fromEntries(
      (
        [
          ["Berlin", "3,700,577"], ["Hamburg", "1,973,896"], ["Munich", "1,505,036"], ["Cologne", "1,025,523"],
          ["Frankfurt am Main", "760,656"], ["Stuttgart", "609,365"], ["Düsseldorf", "619,444"], ["Leipzig", "615,932"],
          ["Dortmund", "600,880"], ["Essen", "573,618"], ["Bremen", "588,413"], ["Dresden", "562,764"],
          ["Hanover", "522,803"], ["Nuremberg", "531,159"], ["Duisburg", "500,810"], ["Bochum", "358,880"],
          ["Wuppertal", "357,243"], ["Bielefeld", "331,419"], ["Bonn", "323,587"], ["Münster", "306,368"],
          ["Mannheim", "319,536"], ["Karlsruhe", "309,247"], ["Augsburg", "301,786"], ["Wiesbaden", "288,584"],
          ["Mönchengladbach", "267,176"], ["Gelsenkirchen", "266,199"], ["Aachen", "263,703"], ["Braunschweig", "252,811"],
          ["Kiel", "251,842"], ["Chemnitz", "247,252"], ["Halle", "226,186"], ["Magdeburg", "244,494"],
          ["Freiburg im Breisgau", "238,299"], ["Krefeld", "230,738"], ["Mainz", "223,888"], ["Lübeck", "217,061"],
          ["Erfurt", "218,793"], ["Oberhausen", "213,178"], ["Rostock", "204,929"], ["Kassel", "196,799"],
          ["Hagen", "189,983"], ["Potsdam", "185,137"], ["Saarbrücken", "182,859"], ["Hamm", "179,108"],
          ["Ludwigshafen am Rhein", "177,355"], ["Mülheim an der Ruhr", "171,674"], ["Oldenburg", "177,055"],
          ["Osnabrück", "166,257"], ["Leverkusen", "168,299"], ["Darmstadt", "168,253"], ["Heidelberg", "156,092"],
          ["Solingen", "164,621"], ["Herne", "156,266"], ["Regensburg", "151,517"], ["Neuss", "153,767"],
          ["Paderborn", "155,906"], ["Ingolstadt", "140,799"], ["Offenbach am Main", "133,195"], ["Fürth", "131,344"],
          ["Ulm", "130,288"], ["Würzburg", "133,753"], ["Heilbronn", "132,516"], ["Pforzheim", "134,422"],
          ["Wolfsburg", "129,813"], ["Bottrop", "118,482"], ["Göttingen", "130,521"], ["Reutlingen", "119,040"],
          ["Koblenz", "113,020"], ["Erlangen", "116,450"], ["Bremerhaven", "118,502"], ["Remscheid", "113,333"],
          ["Bergisch Gladbach", "111,174"], ["Recklinghausen", "114,851"], ["Trier", "105,054"], ["Jena", "109,725"],
          ["Moers", "101,298"], ["Salzgitter", "104,433"], ["Siegen", "102,450"], ["Gütersloh", "99,854"],
          ["Hildesheim", "98,207"],
        ] as [string, string][]
      ).map(([city, value]) => [
        city,
        {
          value,
          source:
            city === "Berlin"
              ? "Berlin's article, December 2025 estimate"
              : city === "Hamburg"
                ? "Hamburg's article, 31 Dec 2024"
                : `${city}'s article, 31 Dec 2025`,
        },
      ]),
    ),
    // The articles' own titles: "main", "ruhr" and "rhein" are rivers and a region, not part of a city to confirm.
    rename: {
      "Frankfurt am Main": "Frankfurt",
      "Offenbach am Main": "Offenbach",
      "Mülheim an der Ruhr": "Mülheim",
      "Ludwigshafen am Rhein": "Ludwigshafen",
    },
    // The table puts the German name in brackets, which the name loses; ranks 11+ get no redirects. English and German
    // spellings, and the forms without umlauts.
    aliases: {
      Munich: ["München", "Muenchen"],
      Cologne: ["Köln", "Koeln"],
      // Its usual abbreviation and its skyline's nickname; Bremen by the names Hamburg's
      // redirects give Hamburg (the week's audit, Dec 11: each found nothing, "city of hamburg" too).
      Frankfurt: ["Frankfurt am Main", "Frankfurt/Main", "FFM", "Mainhattan"],
      Bremen: ["Hansestadt Bremen", "Free Hanseatic City of Bremen", "Freie Hansestadt Bremen", "City of Bremen", "Stadt Bremen"],
      Hamburg: ["City of Hamburg", "Stadt Hamburg"],
      Düsseldorf: ["Duesseldorf"],
      Hanover: ["Hannover"],
      Nuremberg: ["Nürnberg", "Nuernberg"],
      Braunschweig: ["Brunswick"],
      Münster: ["Muenster"],
      Mönchengladbach: ["Moenchengladbach", "Gladbach"],
      "Bergisch Gladbach": ["Gladbach"],
      "Freiburg im Breisgau": ["Freiburg"],
      Lübeck: ["Luebeck"],
      Saarbrücken: ["Saarbruecken"],
      Ludwigshafen: ["Ludwigshafen am Rhein"],
      Mülheim: ["Mülheim an der Ruhr", "Muelheim"],
      Osnabrück: ["Osnabrueck"],
      Offenbach: ["Offenbach am Main"],
      Fürth: ["Fuerth"],
      Würzburg: ["Wuerzburg"],
      Göttingen: ["Goettingen"],
      Gütersloh: ["Guetersloh"],
      Aachen: ["Aix-la-Chapelle"],
      Koblenz: ["Coblenz"],
    },
    // Redirects that name a district, a street, a festival, a website, a hospital or the people, not the city.
    junkAliases: [
      "Silicon Allee", "Berlin.de", "Berlin-Zentrum", "Poststraße", "Poststrasse", "Munich City Streams", "Muenchen.de",
      "Lit. Cologne", "Lit.COLOGNE", "Phil.cologne", "Phil. Cologne", "Lit.COLOGNE GmbH", "Silberschweinpreis",
      "Lit und phil e.V.", "Cologner", "Stuttgart-Vaihingen", "Unterturkheim", "Untertuerkheim", "Möhringen",
      "Stuttgart-Münster", "Stuttgart Cauldron", "Stuttgarter Kessel", "Stuttgarter", "Plagwitz", "Großzschocher",
      "Grosszschocher", "Knauthain", "Knautnaundorf", "Kleinzschocher", "Leipzig-Heiterblick", "Buch-Stadt", "Eutritzsch",
      "Immigration to Frankfurt", "Frankfurt City Council", "Frankfurt-Nordweststadt", "Hombruch", "Huckarde", "Dortmund.de",
      "Essen-Kray", "Leithe", "Essen City Council", "University Hospital Essen", "Bremen enclave", "Rönnebeck",
      "Schwachhausen", "Grohn", "Arsten",
    ],
    // Famous towns under 100,000 and Berlin's, Hamburg's and Munich's districts: real names, free.
    knownNames: [
      "Rothenburg ob der Tauber", "Rothenburg", "Garmisch-Partenkirchen", "Garmisch", "Baden-Baden", "Berchtesgaden",
      "Füssen", "Neuschwanstein", "Neuschwanstein Castle", "Weimar", "Marburg", "Tübingen", "Konstanz", "Bamberg",
      "Bayreuth", "Passau", "Dachau", "Wittenberg", "Lutherstadt Wittenberg", "Eisenach", "Coburg", "Lindau",
      "Oberammergau", "Heligoland", "Helgoland", "Sylt", "Rügen", "Frankfurt (Oder)", "Frankfurt an der Oder", "Cottbus",
      "Schwerin", "Stralsund", "Wismar", "Quedlinburg", "Goslar", "Meissen", "Meißen", "Görlitz", "Cochem",
      "Rüdesheim am Rhein", "Speyer", "Worms", "Aschaffenburg", "Kaiserslautern", "Zwickau", "Gera", "Herzogenaurach",
      "Kreuzberg", "Charlottenburg", "Spandau", "Neukölln", "Prenzlauer Berg", "Friedrichshain", "Altona", "St. Pauli",
      "Reeperbahn", "Schwabing",
      // The states' German names (the English ones are known for every list: scripts/lexicon.ts SUBDIVISIONS), and
      // regions.
      "Bayern", "Sachsen", "Hessen", "Thüringen", "Niedersachsen", "Nordrhein-Westfalen", "NRW", "Ruhr", "Ruhrgebiet",
      "Rhineland", "Black Forest", "Schwarzwald", "Swabia", "Franconia", "Westphalia", "East Germany", "West Germany",
    ],
  },
  // Dec 14: candidates for the week of Dec 28. Dropped before building: Catholics by country (every row a range from
  // several sources, Brazil "100,200,000–115,250,000"), video game companies by revenue (fiscal years 2021 to 2026 and
  // estimates in one column), highest-grossing actors (the lead-roles table stops at #10; the all-roles one, 21 rows,
  // is led by Stan Lee's cameos and voice actors, with no other source for the rest), Muslims by country (mixed sources
  // and years, ranges) and islands by country (the page says its counts use different rules and "can't necessarily be
  // compared"). Second round: most translated authors (the Index Translationum table is a top 10 and no other page
  // ranks authors by translations), bird species by country (no table counts them for every country; Megadiverse
  // countries covers only 20), French speakers by country (the OIF table is tagged as not from the official 2022 OIF
  // report) and oil companies by revenue (the 2023 column holds 2022's figures for Saudi Aramco, ExxonMobil, Shell,
  // BP and Chevron: years mixed).
  {
    id: "state-capitals",
    debut: true,
    category: "Geography",
    title: "Most populous US state capitals",
    noun: "state capitals",
    placesIn: "United States",
    prompt: "Name the 10 US state capitals with the most people (the city itself, 2020 census)",
    page: "List of capitals in the United States",
    // The 50 state capitals by the 2020 census count of the city itself (not its metro area), the same count for all.
    // Atlanta (#10, 498,715) leads Raleigh (#11, 467,665) by 31,050; Honolulu (#12) is next. Nashville and Indianapolis
    // are their consolidated cities' balance, as the census gives them.
    tables: [1],
    name: "Capital",
    value: 4,
    metric: "Population (2020 census, city proper)",
    dataAsOf: "2020",
    // Only capitals are answers: Los Angeles, Chicago or New York is free and said plainly (every city in the US cities
    // table is a known name), never a life. DC is the nation's capital, no state's: free too.
    knownOnly: [{ page: "List of United States cities by population", tables: [1], name: "Municipality" }],
    // Cities that share a capital's name in another state, by state name and postal code: "charleston sc" offered
    // Charleston, West Virginia (#40), "salem massachusetts" Salem, Oregon, and "columbus georgia" scored Columbus,
    // Ohio (list judge, Dec 14). Known in full, they are free and never offer the capital. Swept from the US cities
    // table (every one over 100,000) and the famous smaller ones.
    knownNames: [
      "Washington, D.C.", "Washington DC", "DC", "New York City", "NYC", "Las Vegas", "Miami", "Seattle", "Portland",
      ...(
        [
          ["Charleston", "South Carolina", "SC"], ["Salem", "Massachusetts", "MA"], ["Salem", "New Hampshire", "NH"],
          ["Columbus", "Georgia", "GA"], ["Columbus", "Indiana", "IN"], ["Columbus", "Mississippi", "MS"],
          ["Augusta", "Georgia", "GA"], ["Springfield", "Missouri", "MO"], ["Springfield", "Massachusetts", "MA"],
          ["Springfield", "Ohio", "OH"], ["Springfield", "Oregon", "OR"], ["Columbia", "Missouri", "MO"],
          ["Columbia", "Maryland", "MD"], ["Columbia", "Tennessee", "TN"], ["Concord", "California", "CA"],
          ["Concord", "North Carolina", "NC"], ["Concord", "Massachusetts", "MA"], ["Richmond", "California", "CA"],
          ["Richmond", "Kentucky", "KY"], ["Richmond", "Indiana", "IN"], ["Jackson", "Tennessee", "TN"],
          ["Jackson", "Wyoming", "WY"], ["Jackson", "Michigan", "MI"], ["Albany", "Georgia", "GA"], ["Albany", "Oregon", "OR"],
          ["Dover", "New Hampshire", "NH"], ["Lincoln", "California", "CA"], ["Madison", "Alabama", "AL"],
          ["Helena", "Alabama", "AL"], ["Trenton", "Michigan", "MI"], ["Austin", "Minnesota", "MN"], ["Lansing", "Illinois", "IL"],
        ] as const
      ).flatMap(([city, state, code]) => [`${city}, ${state}`, `${city}, ${code}`]),
      "Santa Fe Springs", "Jackson Hole",
    ],
    // Short forms people use, and each capital with its state (`capitalAliases`). Ranks 11+ get no redirects.
    aliases: capitalAliases({
      Phoenix: ["PHX"],
      Austin: ["ATX"],
      "Oklahoma City": ["OKC"],
      Indianapolis: ["Indy"],
      Atlanta: ["ATL"],
      "Saint Paul": ["St. Paul", "St Paul"],
      "Salt Lake City": ["SLC", "Salt Lake"],
    }),
    // Redirects to the capitals that name a building, a person, a group or an event in the city, or its people. Then
    // the category and a state ("capital of georgia" scored Atlanta: list judge, Dec 14; validate.ts
    // `nounPlaceAliases`).
    junkAliases: [
      "Capital of Arizona", "Capital of Ohio", "Capital of Indiana", "Capital of Colorado", "State capital of Colorado",
      "Colorado state capital", "Capital of Tennessee", "Capital of Oklahoma", "Capital of Massachusetts",
      "Capital of california", "Capital of Georgia",
      "Archway Veritas", "John A. Chenowth", "Jim Favorite", "Tom Barnum", "The Phoenix Charter Bill", "Arizona Opera Center",
      "Dorrance Theater", "Centre Dance Ensemble", "ITheatre Collaborative", "Arizona Military Museum",
      "Hall of Flame Firefighting Museum", "Wendell Burnette", "Haver Home", "Pueblo Grande Indian Market",
      "Grand Menorah Lighting", "Scottish Gathering & Highland Games", "Tohono O'odham Nation Rodeo & Fair",
      "Monti's La Casa Vieja", "Macayo's", "Garcia's", "Manuel's", "Kidnapping capital of the USA", "Phoenix Herald",
      "John C. Lincoln North Mountain Hospital", "Paragon prep", "Austin City Connection", "Arboretum Oaks Apartments",
      "Greenfield Estates", "Columbus City Township, Ohio", "The Vogue", "Deep Rock Tunnel Connector", "Denverite",
      "Denver East", "Graland", "Nashvillian", "Downtown Nashville", "Little kurdistan", "North Nashville",
      "South Nashville", "West Nashville", "West Nashville, Tennessee", "Edgefield, Tennessee", "Valliance Bank Tower",
      "Oklas", "Oklas City", "OCOK", "Macramento", "Newton Booth Historic District", "Ciudad Aztlán", "Atlantan",
      "Atlantans",
    ],
  },
  {
    id: "italy-cities",
    debut: true,
    category: "Geography",
    title: "Largest cities in Italy",
    noun: "cities",
    placesIn: "Italy",
    prompt: "Name the 10 most populous cities in Italy (the comune itself, 2026 figures)",
    page: "List of cities in Italy",
    // Every comune over 50,000, by ISTAT's count for 1 January 2026 (preliminary; the table's 2025 column is the year
    // before, with the same top 10). Catania (#10, 296,984) leads Verona (#11, 255,139) by 41,845; Venice (#12) is
    // next, its comune taking in Mestre on the mainland.
    tables: [0],
    name: "City",
    value: "2026",
    metric: "Population (1 January 2026)",
    dataAsOf: "1 January 2026 (ISTAT, preliminary)",
    rename: { "Bolzano-Bozen": "Bolzano" },
    // The table puts the Italian name in brackets, which the name loses; ranks 11+ get no redirects.
    aliases: {
      Rome: ["Roma"],
      // Milan and Venice by their German names too (coverage audit, Dec 14).
      Milan: ["Milano", "Mailand"],
      Naples: ["Napoli"],
      Turin: ["Torino"],
      Genoa: ["Genova"],
      Florence: ["Firenze"],
      Venice: ["Venezia", "Mestre", "Venedig"],
      Padua: ["Padova"],
      Syracuse: ["Siracusa"],
      Mantua: ["Mantova"],
      Bolzano: ["Bozen", "Bolzano-Bozen"],
      Livorno: ["Leghorn"],
      "Reggio Calabria": ["Reggio di Calabria"],
      "Reggio Emilia": ["Reggio nell'Emilia"],
    },
    // Famous towns under 50,000, islands and regions by their Italian names: real names, free.
    knownNames: [
      "Pompeii", "Pompei", "Sorrento", "Amalfi", "Positano", "Ravello", "Capri", "Ischia", "Portofino", "Cinque Terre",
      "Vernazza", "Riomaggiore", "Manarola", "Monterosso al Mare", "San Gimignano", "Assisi", "Orvieto", "Montepulciano",
      "Cortona", "Volterra", "Spoleto", "Gubbio", "Urbino", "Taormina", "Cefalù", "Noto", "Alberobello", "Polignano a Mare",
      "Ostuni", "Tropea", "Cortina d'Ampezzo", "Cortina", "Bellagio", "Varenna", "Sirmione", "Aosta", "Courmayeur",
      "Merano", "Murano", "Burano", "Lido", "Elba", "Lampedusa", "Maranello", "Ostia", "Frascati", "Tivoli",
      "Lake Como", "Lake Garda", "Toscana", "Lombardia", "Piemonte", "Puglia", "Sicilia", "Sardegna", "Emilia",
      "Romagna", "Trentino", "Dolomites", "Vatican", "Vatican City", "San Marino",
    ],
    // Redirects to the top 10 that name a district, a building, a fair, a book or the people.
    junkAliases: [
      "Gente di roma", "Rome, Republic and Empire", "Cecchignola", "Milan, Spain", "Milanese duchy", "Naplese",
      "In Naples", "Lucento", "San Donato District", "Torinese", "Little Tondo", "Palermitan",
      "Palazzo Bianco and Palazzo Rosso Genoa", "Quarto di Genova", "Porto Antico", "Gualfonda", "Montughi", "Rovezzano",
      "ATAF&Li-nea", "Mungivacca", "Fiera del Levante", "Barese",
    ],
  },
  {
    id: "solar-countries",
    category: "Science",
    title: "Countries with the most solar power",
    noun: "countries",
    prompt: "Name the 10 countries with the most solar power capacity installed (in gigawatts, end of 2025)",
    page: "Solar power by country",
    // Ember's figures for the end of 2025: China has more than all the others together. France (#10, 31.23 GW) leads
    // South Korea (#11, 30.35 GW) by 0.88 GW; Italy and Australia (#8 and #9) are 0.12 GW apart. Rows the page marks
    // with another year ("United Arab Emirates (2024)", "Algeria (2026)") are left out of the ranking and show that
    // year's figure. Those can only have grown since: the UAE's 6.50 GW (2024) beats #29 Romania's 6.24, and the
    // Gulf states build fast, so the ranking stops at #17 (Taiwan, 15.47 GW: more than twice the UAE's and Saudi
    // Arabia's 2024 figures). Past it, a row shows its figure with no rank (`rankedTop`; coordinator, Dec 14).
    rankedTop: 17,
    tables: [0],
    name: "Country",
    value: "Cap. (GW)",
    metric: "Solar capacity (end of 2025)",
    unit: " GW",
    dataAsOf: "2025",
    where: { col: "Country", match: /^[^(]*$/ },
    also: [
      {
        tables: [0],
        name: "Country",
        value: "Cap. (GW)",
        where: { col: "Country", match: /\((?:19|20)\d\d\)/ },
        dated: { perYear: { col: "Country" } },
      },
    ],
    // Sovereign states only: Puerto Rico, Hong Kong, Guam and New Caledonia (the table's) are free. So are three
    // countries whose capacity can't have made the power the same row says it did (list judge, Dec 14): Pakistan's
    // 3.72 GW gave 36.61 TWh, a 112% capacity factor (the world's is 13%; at that, its output means about 32 GW,
    // above France's 31.23), as the figure counts grid-reported plants and leaves out its rooftop boom; DR Congo's
    // 0.03 GW gave 2.51 TWh and Iraq's 0.04 GW 0.43 TWh, the same impossible ratio. No rank, no life.
    skip: ["World", ...DEPENDENCIES, "Pakistan", "DR Congo", "Democratic Republic of the Congo", "Iraq"],
    universe: "countries",
  },
  {
    id: "military-personnel",
    category: "Geography",
    title: "Countries with the largest armed forces",
    noun: "countries",
    prompt: "Name the 10 countries with the most active-duty military personnel (not reserves or paramilitary; IISS 2025)",
    page: "List of countries by number of military and paramilitary personnel",
    // Active troops only, by the IISS's Military Balance 2025, which every row from #1 to #23 cites. South Korea (#10,
    // 500,000) leads Vietnam (#11, 450,000) by 50,000; Ethiopia (#9) has 503,000. The 47 forces the page takes from the
    // 2024 edition (Israel, Morocco, Iraq) and the countries with no army (or no figure) are left out of the ranking:
    // the first show their 2024 figure, the others say why they have none. Morocco's 195,800 (2024) is more than #24
    // Germany's 179,850, so the ranking stops at #23 (France, 202,000) and the rows past it show their figure with no
    // rank (`rankedTop`; coordinator, Dec 14).
    rankedTop: 23,
    tables: [0],
    name: "Country",
    value: "Active military",
    metric: "Active military personnel (IISS 2025)",
    dataAsOf: "2025",
    where: { col: "Country", match: new RegExp(`^(?!(?:${MILITARY_ASIDE.join("|")})$)`) },
    also: [
      {
        tables: [0],
        name: "Country",
        value: "Active military",
        where: { col: "Country", match: new RegExp(`^(?:${MILITARY_ASIDE.join("|")})$`) },
        dated: { label: "2024" },
      },
    ],
    // The page: "Mauritius and Panama, have no national armies, but only a paramilitary force"; its notes on the rest.
    notes: {
      "Costa Rica": "none, it has no army",
      Iceland: "none, it has no army",
      Panama: "none, it has no army",
      Mauritius: "none, it has no army",
      Libya: "no figure (civil war)",
      Syria: "no figure (civil war)",
      Palestine: "no figure",
    },
    // The rest have no army (Andorra, Liechtenstein, Tuvalu) or are ones the page leaves out ("Not included in the list
    // are the militaries of ... Andorra, Bhutan, Comoros, Eswatini, Monaco ... and Tonga").
    unlistedValue: "not counted",
    // Armed forces by name, as "indian army" and "us military" already read (list judge, Dec 14). The lexicon gives
    // armed forces no country (aliases.ts `armedForce`), so the names military-spending's redirects give are here too:
    // until Dec 14 they reached this list only through the lexicon.
    aliases: {
      China: ["PLA", "People's Liberation Army"],
      "North Korea": ["KPA", "Korean People's Army"],
      Israel: ["IDF", "Israel Defense Forces", "Israeli Defense Forces"],
      Russia: [
        "Russian Armed Forces", "Russian military", "Armed Forces of the Russian Federation", "Russian Federation Armed Forces",
        "Russian Defence Forces", "Russia armed forces", "Russia military", "Russian Federation Army",
      ],
      Japan: [
        "Japan Self-Defense Forces", "Japanese Self-Defense Forces", "Japan Self-Defence Forces", "Japanese Self-Defence Forces",
        "Japanese armed forces", "Japanese military", "Japanese Defense Force", "Japanese Defence Force",
      ],
      Australia: ["Australian Defence Force"],
      Netherlands: ["Netherlands Armed Forces"],
      Algeria: ["Algerian People's National Army"],
      Singapore: ["Singapore Armed Forces"],
      Pakistan: ["Pakistan Armed Forces"],
      Kuwait: ["Kuwait Armed Forces"],
      Iraq: ["Iraqi Armed Forces"],
    },
    // Armed groups and alliances are no country: free, said plainly ("taliban" offered Taiwan).
    knownNames: ["Taliban", "Hamas", "Hezbollah", "Houthis", "Wagner Group", "ISIS", "Islamic State", "al-Qaeda", "NATO"],
    // Redirects that are no name of the country's forces today: a 1770s army, a sports team, the Derg's army and a
    // wartime coalition (list judge, Dec 14).
    junkAliases: [
      "North Korean languages", "North Corean languages", "Federal troops", "Ayatollah regime", "Derg Peoples army",
      "Continental Military", "Continental Armed Forces", "Team USA", "Ethiopian Revolutionary Army",
      "Coalition of Ethiopian security forces",
    ],
    skip: DEPENDENCIES,
    universe: "countries",
  },
  {
    id: "rice-countries",
    category: "Business",
    title: "Countries that grow the most rice",
    noun: "countries",
    prompt: "Name the 10 countries that grow the most rice (FAO, 2022, harvested paddy rice)",
    page: "List of countries by rice production",
    // FAOSTAT's 2022 harvest. Pakistan (#10, 10,983,081 t, after its floods) leads Brazil (#11, 10,776,268 t) by 207,000
    // t; Japan (#12) is next. FAO's 2024 figures have the same ten (Pakistan and Cambodia higher, Brazil still #11).
    tables: [0],
    name: "Country/region",
    value: "Rice production",
    metric: "Rice harvested (2022)",
    unit: " tonnes",
    dataAsOf: "2022",
    // India's 265,098,885 and China's 255,245,235 on the page are no FAO figure (together two thirds of the world's
    // 776,461,457, which the page gives); every other top-12 row matches FAO's 2022 one.
    overrides: {
      China: { value: "208,494,800", source: "FAOSTAT 2022, rice (paddy) (Our World in Data, rice-production)" },
      India: { value: "193,473,300", source: "FAOSTAT 2022, rice (paddy) (Our World in Data, rice-production)" },
    },
    // The table's tier rows ("<1,000 tonnes") are no country; a country it doesn't list grew none FAO recorded.
    rankedOnly: true,
    unlistedValue: "none recorded",
    skip: ["World", ...DEPENDENCIES],
    universe: "countries",
  },
  {
    id: "film-directors",
    debut: true,
    category: "Entertainment",
    title: "Highest-grossing film directors",
    noun: "directors",
    prompt: "Name the 10 directors whose films have made the most at the box office (worldwide, as director, not adjusted)",
    page: "List of highest-grossing film directors",
    // The Numbers' career totals as director, as of December 2026 (the page's one table; its link to The Numbers is
    // marked dead, and the figures take in 2026's films). The Russos share one row, as they share their films. Jon
    // Favreau's total leaves out The Mandalorian and Grogu (May 2026), while the page counts every other 2026 film
    // (The Odyssey, Toy Story 5): with its $345.8 million he is #10 at $4.68 billion, and J. J. Abrams (#11, $4.64
    // billion) is $44 million behind; Robert Zemeckis (#12, $4.40 billion) is next (list judge, Dec 14).
    // Rebuilt Dec 25 from the page as edited Dec 23, which counts Avengers: Doomsday (Dec 18): the Russos went from
    // $6.91 to $7.99 billion, still #4, $86 million behind Nolan. Doomsday is still in cinemas ($1.253 billion by Dec
    // 24 per its article), so they pass Nolan once the page catches up: a refetch and rebuild before its day shows it.
    // #10 and #11 are unchanged (Favreau $4.68 billion, Abrams $4.64 billion); Francis Lawrence (Sunrise on the
    // Reaping) rose to #13 at $4.35 billion.
    // Refetched and rebuilt Jan 1 for its day (Jan 5): the Russos pass Nolan, #3 at $8,451,542,569 against his
    // $8,071,643,679. The page still leaves out The Mandalorian and Grogu (Favreau #14 there at $4,336,018,074; its
    // article still says $345.8 million), so the override keeps him #10 over Abrams; the rest of the ten is the same.
    tables: [0],
    name: "Name",
    value: "Worldwide box office",
    metric: "Worldwide box office as director (US$)",
    dataAsOf: "December 2026",
    people: true,
    fullPool:
      "the table's top 50 and every director outside it whose article gives a career total; the famous rest are known " +
      "names, free",
    // The brothers' row names them both; the table's link is Anthony's.
    rename: { "Anthony Russo": "Anthony and Joe Russo" },
    articles: { "Anthony and Joe Russo": "Russo brothers" },
    overrides: {
      "Jon Favreau": {
        value: "$4,681,818,074",
        source: "the page's $4,336,018,074 plus The Mandalorian and Grogu's article: \"for a total of $345.8 million worldwide\"",
      },
    },
    aliases: {
      "Anthony and Joe Russo": ["Russo brothers", "The Russo brothers", "Russos", "Joe Russo", "Anthony Russo", "Joe and Anthony Russo"],
      // Surnames the people rule leaves out ("Yates" and "Burton" are other people's too); they own them here. "Yeats"
      // is the poet's spelling: on a list of directors it means Yates, and "not an answer" would say he isn't on it.
      "David Yates": ["Yates", "David Yeats", "Yeats"],
      "Tim Burton": ["Burton"],
      "James Cameron": ["Jim Cameron"],
      // As it sounds (coverage audit, Dec 14).
      "Jon Favreau": ["Favro", "Jon Favro"],
      // His redirects, as the Dec 25 build had them: #11 reads redirects from the cache only, and the Jan 1 rebuild
      // started from an empty one.
      "J. J. Abrams": [
        "JJ Abrams", "Jeffrey J. Abrams", "Jeffrey Abrams", "Jeffrey Jacob Abrams", "Jeffrey Jacob \"J.J.\" Abrams",
        "Jeffrey Jacob \"J. J.\" Abrams", "Jeff Abrams", "JayJay Abrams", "Jay-Jay Abrams",
      ],
    },
    // Redirects that name a relative, a company, a film or book, or a song.
    junkAliases: [
      "Steven spielberg biography", "Theo Speilberg", "It's What I Do", "Leah Adler", "Leah Posner", "Spielbergian",
      "Wingnut Entertainment", "Wingnut Wings", "The Vintage Aviator", "Gideon's Sword", "451 Interactive Publishing",
      "Bay Films", "451 Media Group", "St. Nazaire", "Your Voice In My Head", "Wychwood Media", "Wychwood Pictures",
      "Ridley Scott Associates", "Wraiths of the Broken Land", "You Should Be Dancing", "The Tim Burton Collective",
      "Euthora timburtoni", "The Addams Family", "The Catch", "J. J. Binks", "The Heavy", "Anthony Russo, Joe Russo",
      "Fairview Entertainment", "Golem Creations",
    ],
    // Directors the table (top 50) leaves out, by the career total their article gives: all below #50's $2.68 billion,
    // so shown without a rank (others may come between: "Tarantino #53" was made up, list judge, Dec 14). Free, as
    // known names said plainly: the famous ones whose article gives no total (Scorsese, Kubrick, Hitchcock, Spike Lee,
    // Gerwig; searched Dec 14). So the pool stays at 57 (`fullPool`).
    textRows: [
      { name: "Steven Soderbergh", page: "Steven Soderbergh", value: "US$2.2 billion", says: "His films have grossed over US$2.2 billion worldwide", unranked: true },
      { name: "David Fincher", page: "David Fincher", value: "$2.1 billion", says: "his films have collectively grossed over $2.1 billion worldwide", unranked: true },
      { name: "Quentin Tarantino", page: "Quentin Tarantino", value: "$1.9 billion", says: "His films have collectively grossed more than $1.9 billion worldwide.", unranked: true },
      { name: "Denis Villeneuve", page: "Denis Villeneuve", value: "US$1.8 billion", says: "Villeneuve's films have grossed more than US$1.8 billion worldwide.", unranked: true },
      { name: "Oliver Stone", page: "Oliver Stone", value: "$1.3 billion", says: "Collectively, his films have grossed $1.3 billion worldwide.", unranked: true },
      { name: "Renny Harlin", page: "Renny Harlin", value: "$1.2 billion", says: "over $1.2 billion in the worldwide aggregate box office", year: "2022", unranked: true },
      { name: "Takashi Yamazaki", page: "Takashi Yamazaki", value: "$560 million", says: "His films have collectively grossed over $560 million worldwide.", unranked: true },
    ],
    knownNames: [
      "Martin Scorsese", "Scorsese", "Stanley Kubrick", "Kubrick", "Alfred Hitchcock", "Hitchcock", "Francis Ford Coppola",
      "Sofia Coppola", "Coppola", "Spike Lee", "Ang Lee", "Greta Gerwig", "Gerwig", "Wes Anderson", "Paul Thomas Anderson",
      "Paul W. S. Anderson", "Guillermo del Toro", "del Toro", "Taika Waititi", "Waititi", "Rian Johnson", "Pete Docter",
      "Lee Unkrich", "John Lasseter", "Danny Boyle", "Mel Gibson", "Kenneth Branagh", "Matthew Vaughn", "Hayao Miyazaki",
      "Miyazaki", "Jordan Peele", "Kathryn Bigelow", "Bigelow", "Bong Joon-ho", "Coen brothers", "Joel Coen", "Ethan Coen",
      "Patty Jenkins", "Woody Allen", "Akira Kurosawa", "Kurosawa", "Darren Aronofsky", "Ari Aster", "Robert Eggers",
      "Edgar Wright", "Baz Luhrmann", "John Carpenter", "The Wachowskis", "Wachowskis", "Lana Wachowski", "Lilly Wachowski",
      "Sergio Leone", "Mel Brooks", "Tyler Perry", "Ben Affleck", "Damien Chazelle", "Alfonso Cuarón", "Robert Rodriguez",
      "Paul Greengrass", "James Mangold", "Adam McKay", "Judd Apatow", "Andy Muschietti", "Wolfgang Petersen", "Tony Scott",
      "Richard Donner", "John Hughes", "Ivan Reitman", "Brian De Palma", "Orson Welles", "Billy Wilder", "John Ford",
      "David Lynch", "Terrence Malick", "Federico Fellini", "Ingmar Bergman", "Jean-Luc Godard", "François Truffaut",
      "Pedro Almodóvar", "Park Chan-wook", "Wong Kar-wai", "Satyajit Ray", "S. S. Rajamouli", "Rajamouli", "Chloé Zhao",
      "Sam Peckinpah", "Sidney Lumet", "Frank Capra", "Mike Nichols", "Rob Reiner", "Penny Marshall",
      "Nora Ephron", "Nancy Meyers", "Ava DuVernay", "Barry Jenkins", "Steve McQueen", "Kevin Smith", "Tim Story",
      "Marc Forster", "Tom Hooper", "David Leitch", "Chad Stahelski", "Peyton Reed", "Gareth Edwards", "Ron Clements",
      "John Musker", "Andrew Adamson", "Barry Sonnenfeld", "Doug Liman", "Martin Campbell", "Rob Minkoff", "Chris Wedge",
      "Jon Turteltaub", "Gary Ross", "Peter Farrelly", "Jaume Collet-Serra", "F. Gary Gray", "Louis Leterrier",
      "Antoine Fuqua", "Brett Ratner", "Jay Roach", "Paul Feig", "Mike Newell", "Catherine Hardwicke", "Makoto Shinkai",
      "Mamoru Hosoda", "Zhang Yimou", "Stephen Chow", "Rajkumar Hirani", "Jiaozi",
    ],
  },
  // Dec 14, second round: more candidates for the week of Dec 28 and later (the dropped ones are in the comment above
  // state-capitals).
  {
    id: "africa-area",
    debut: true,
    category: "Geography",
    title: "Largest African countries by area",
    noun: "countries",
    prompt: "Name the 10 largest countries in Africa by area",
    page: "List of African countries by area",
    // All 54 countries, by the UN Demographic Yearbook's 2021 figures (the page's source "unless otherwise specified";
    // none of the top 12 is). Ethiopia (#10, 1,104,300 km²) leads Mauritania (#11, 1,030,700) by 73,600 km². Egypt
    // (#12, 1,002,450) is all of Egypt, Sinai (about 60,000 km², in Asia) included: its African part alone (about
    // 940,000) would be #13, behind Tanzania (946,088), so only Egypt's own rank depends on it (judge, Dec 14).
    // Morocco's figure leaves out Western Sahara, Somalia's takes in Somaliland.
    tables: [0],
    name: "Country",
    value: "Africa area",
    metric: "Area",
    unit: " km²",
    dataAsOf: "2021 (UN Demographic Yearbook)",
    rankedOnly: true,
    rename: {
      "Democratic Republic of Congo": "Democratic Republic of the Congo",
      "Republic of Congo": "Republic of the Congo",
      "Guinea Bissau": "Guinea-Bissau",
    },
    // Dependencies (Réunion, Mayotte, Saint Helena) and Western Sahara, which the table leaves out, are free.
    skip: DEPENDENCIES,
    universe: "countries",
    region: "Africa",
    // Redirects that name clothing, a joke, a past regime, a government and a region, not the country (judge, Dec 14).
    junkAliases: [
      "Sudanese clothing", "Doctor Congo", "Seventh Republic", "Sisi regime", "Eastern Democratic Republic of Congo",
      "East Congo", "Eastern congo",
    ],
  },
  {
    id: "state-income",
    debut: true,
    category: "Geography",
    title: "US states with the highest household income",
    noun: "US states",
    prompt: "Name the 10 US states with the highest median household income (Census Bureau survey, 2023)",
    page: "List of U.S. states and territories by income",
    // The American Community Survey's one-year estimates for 2023 (Census table S1901, the column's source), the same
    // survey for every state. Connecticut (#10, $91,665) leads Virginia (#11, $89,931) by $1,734; Colorado (#9) has
    // $92,911. DC ($108,210) would top it but is no state: free, as on the other state lists ("not one of the 50 US
    // states"), and so are the territories.
    tables: [0],
    name: "States and D.C.",
    value: "2023",
    metric: "Median household income (2023)",
    dataAsOf: "2023",
    universe: "us-states",
    skip: ["United States", "Washington, D.C.", ...NOT_STATES],
    junkAliases: STATE_JUNK,
  },
  {
    id: "tech-companies",
    debut: true,
    category: "Business",
    title: "Largest tech companies by revenue",
    noun: "tech companies",
    prompt: "Name the 10 tech companies with the most revenue (Fortune Global 500, 2026; Amazon counts as a retailer)",
    page: "List of largest technology companies by revenue",
    // Fortune's 2026 Global 500, its technology sector: revenue for fiscal years that ended by March 31, 2026, every row
    // from the same list. Dell (#10, $113.5 billion) leads Tencent (#11, $104.6 billion) by $8.9 billion; Huawei and
    // TSMC (#8 and #9) are $0.3 billion apart. The page's older lists (2018 to 2025) name no company the 2026 one lacks
    // but Amazon and JD.com, which Fortune now files under retailing.
    tables: [0],
    name: "Company",
    value: "Revenue",
    metric: "Revenue (Fortune Global 500, 2026)",
    unit: " billion",
    dataAsOf: "2026 (fiscal years ended by March 31, 2026)",
    aliases: {
      // Its ticker, TSMC's slip and short form, IBM's nickname (coverage audit, Dec 14).
      Alphabet: ["Google", "Alphabet Inc.", "GOOG"],
      "Meta Platforms": ["Meta", "Facebook"],
      Foxconn: ["Hon Hai", "Hon Hai Precision Industry"],
      "Samsung Electronics": ["Samsung"],
      TSMC: ["Taiwan Semiconductor", "Taiwan Semiconductor Manufacturing Company", "TMSC", "Taiwan Semi"],
      // Dell was Dell Computer until 2003; the others by their full names (judge, Dec 14).
      "Dell Technologies": ["Dell", "Dell Computer", "Dell Computers", "Dell Inc."],
      Cisco: ["Cisco Systems"],
      IBM: ["International Business Machines", "Big Blue"],
      Sony: ["Sony Group"],
      "LG Electronics": ["LG"],
      "SK Hynix": ["Hynix"],
      HP: ["HP Inc.", "Hewlett-Packard"],
    },
    // Fortune files these outside its technology sector (retailing, motor vehicles, media), or they are under its $50
    // billion cut: real tech names, free and said plainly, never corrected into an answer.
    knownNames: [
      "Amazon", "Amazon.com", "Alibaba", "Alibaba Group", "JD.com", "Tesla", "Netflix", "Adobe", "Salesforce", "AMD",
      "Advanced Micro Devices", "Qualcomm", "Spotify", "ByteDance", "TikTok", "OpenAI", "Baidu", "SpaceX", "Palantir",
      "ASML", "SAP", "Nokia", "Ericsson", "Siemens", "Toshiba", "Canon", "Fujitsu", "NEC", "Infosys",
      "Tata Consultancy Services", "TCS", "Micron", "Micron Technology", "Texas Instruments", "Western Digital", "Pegatron",
      "Compal", "Jabil", "Hewlett Packard Enterprise", "HPE", "Twitter", "X Corp", "Snap", "Pinterest", "eBay", "PayPal",
      "Booking Holdings", "Airbnb", "Shopify", "Zoom", "Nintendo", "Activision Blizzard", "Electronic Arts", "Philips",
      "Motorola", "BlackBerry", "Yahoo", "Uber Eats", "Lyft", "Arm", "Anthropic", "Xbox",
    ],
    // Redirects that are no name for the company: people, products, slogans, offices, programs and jokes (the brands
    // list's, and the same kinds here).
    junkAliases: [
      "Katherine L. Adams", "Boycott Apple", "Directly Responsible Individual", "Wearables, Home and Accessories",
      "Apple Wearables, Home and Accessories", "Spruce Technologies", "Raycer", "Apple Fellow", "Apple Energy",
      "Apple Energy, LLC", "Apple Newsroom", "Apple Services", "Blibbet", "GIANT Company Software",
      "GIANT Company Software, Inc", "Microsoft Way", "Lift London", "WebsiteSpark", "Extended Security Updates",
      "Services Provider License Agreement", "Microsoft Services Provider License Agreement", "Microsoft SPLA",
      "Microcomputer and Software", "Microsoft Logo", "Microsoft logos", "Microsoft Designer", "Microsoft 4Afrika",
      "Microsoft Virtual Labs", "Microsoft Security Response Center", "Microsoft Tech Community", "Mickeysoft",
      "Windows Corporation", "MSN Corporation", "Aka.ms", "IPod City", "Zhengzhou Technology Park", "Ennoconn Corporation",
      "FIH Mobile", "Dramurai", "Samsung mobile phones", "SGH-A737", "Samsung R&D Institute Bangladesh Ltd.",
      "Samsung Smart TVs", "Samsung Smart TV", "SBRC", "SRBD", "Samsung Smart Monitors", "Samsung Odyssey Neo G8",
      "Odyssey Neo G8", "Odyssey Ark", "Samsung Odyssey Ark", "Neo G8", "Samsung Odyssey", "Samsung Neo G8",
      "Han Jong-hee", "Samsung Care+", "Scamsung", "Forceware", "NVIDIA Shield", "Nvidia Surround",
      "Nvidia Lightspeed Studios", "NVIDIA Maxine", "Nvidia product families", "Project GROOT",
      "Generalist Robot 00 Technology", "Nvidia GROOT", "Project GR00T", "NVIDIA Project GR00T", "NVIDIA GR00T",
      "Nvidia Mosaic", "Nvidia Grace", "Move fast and break things", "Facebook Ads", "Facebook stock",
      "Facebook’s stock", "Metas stock", "Hacker Way", "One Hacker Way", "1 Hacker Way", "Facebook Gameroom",
      "Huawei E172", "Huawei E160", "Spice Up", "HUAWEI G750-T00", "Emotion User Interface", "Huawei Routers",
      "HUAWEI TAG-L21", "Huawei v. United States", "MetaERP", "Huawei Video", "WaferTech", "TSMC Washington", "FX100",
      "Dell EMC Services",
    ],
  },
  {
    id: "spanish-countries",
    category: "Culture",
    title: "Countries with the most Spanish speakers",
    noun: "countries",
    prompt: "Name the 10 countries with the most native Spanish speakers (Instituto Cervantes, 2025)",
    page: "Hispanophone",
    // The Instituto Cervantes' 2025 yearbook (in English, "Spanish: A Language to the World"), which the column cites
    // whole: people with native command of Spanish in the 20 Spanish-speaking countries, Puerto Rico and the US.
    // Guatemala (#10, 13,722,652) leads the Dominican Republic (#11, 10,323,570) by 3.4 million; the US (#5) is close
    // behind Argentina. Every other country is an answer outside the ranking, with its native speakers from the
    // "Spanish language" article's own table where it gives them (Brazil 1,350,000, France 557,001; mixed sources,
    // so shown as other estimates and never scored).
    tables: [0],
    name: "Country/territory",
    value: "Spanish-speaking population",
    metric: "Native Spanish speakers (Instituto Cervantes, 2025)",
    dataAsOf: "2025 (Instituto Cervantes)",
    rankedOnly: true,
    also: [
      {
        page: "Spanish language",
        tables: [3],
        name: "Country",
        value: "native language",
        dated: { label: "other estimates" },
      },
    ],
    // A country neither table counts has no figure for its Spanish speakers.
    unlistedValue: "not counted",
    // Puerto Rico (#21 on the page) and Gibraltar are no country: free, as are the other dependencies.
    skip: ["Total", "Curaçao, Sint Maarten, Bonaire, Sint Eustatius & Saba", "US Virgin Islands", ...DEPENDENCIES],
    universe: "countries",
    // "spanish" is the language here, not Spain: free.
    notCountryForms: ["Spanish"],
    junkAliases: ["Ecuadorian Independence Day", "Immigration to Ecuador"],
  },
  {
    id: "switch-games",
    debut: true,
    category: "Entertainment",
    title: "Best-selling Nintendo Switch games",
    noun: "Switch games",
    prompt: "Name the 10 best-selling Nintendo Switch games (copies sold by September 30, 2026)",
    page: "List of best-selling Nintendo Switch video games",
    // The publishers' own figures for September 30, 2026: Nintendo's for its top 10 and its new games (Super Mario Party
    // Jamboree, Pokémon Legends: Z-A, Tomodachi Life), Capcom's for its three. New Super Mario Bros. U Deluxe (#10,
    // 19.22 million) is the last of Nintendo's September list of its top sellers. Rows whose latest figure is from
    // another day show it with its month: Nintendo Switch Sports' 18.32 million is from March 2026, when it was #11.
    // Those older figures only grow, so past #10 no rank is sure: Super Mario Bros. Wonder's 17.44 million (March 2026)
    // beats every September row past it (Jamboree's 10.73 million). Ranked to #10 only (`rankedTop`); the rest show
    // their figure with no rank (coordinator, Dec 14: "outside the top 17" was false for a dozen bigger sellers).
    rankedTop: 10,
    tables: [0],
    name: "Title",
    value: "Copies sold",
    metric: "Copies sold (September 30, 2026)",
    dataAsOf: "September 30, 2026",
    works: true,
    where: { col: "As of", match: /September 30, 2026/ },
    also: [
      {
        tables: [0],
        name: "Title",
        value: "Copies sold",
        where: { col: "As of", match: /^(?!September 30, 2026)/ },
        dated: { perYear: { col: "As of", month: true } },
        // Minecraft's 6.77 million is physical copies in Japan, France and Spain (the page's note): no worldwide
        // figure, so no rank either way. Free and said plainly (knownNames), not a miss (judge, Dec 14).
        skip: ["Minecraft", "Human: Fall Flat", "Dragon Quest III HD-2D Remake"],
      },
      {
        // Figures the page's notes count in Japan alone ("Japan only", "Japan only retail"): shown so.
        tables: [0],
        name: "Title",
        value: "Copies sold",
        where: { col: "Title", match: /^(Human: Fall Flat|Dragon Quest III HD-2D Remake)$/ },
        dated: { perYear: { col: "As of", month: true }, source: "Japan only" },
      },
    ],
    aliases: {
      "Mario Kart 8 Deluxe": ["Mario Kart 8", "MK8", "MK8D", "Mario Kart"],
      "Animal Crossing: New Horizons": ["Animal Crossing", "ACNH"],
      "Super Smash Bros. Ultimate": [
        "Smash Bros", "Smash Bros Ultimate", "Smash Ultimate", "Super Smash Bros", "Smash", "Super Smash Brothers",
        "Smash Brothers",
      ],
      "The Legend of Zelda: Breath of the Wild": ["Breath of the Wild", "BOTW", "Zelda Breath of the Wild", "Zelda BOTW"],
      "Super Mario Odyssey": ["Mario Odyssey", "SMO"],
      "Pokémon Scarlet and Violet": ["Pokemon Scarlet", "Pokemon Violet", "Scarlet and Violet", "Pokemon SV"],
      "Pokémon Sword and Shield": ["Pokemon Sword", "Pokemon Shield", "Sword and Shield", "SwSh"],
      "Pokémon Legends: Z-A": ["Pokémon ZA"],
      "The Legend of Zelda: Tears of the Kingdom": ["Tears of the Kingdom", "TOTK", "Zelda Tears of the Kingdom", "Zelda TOTK"],
      "Super Mario Party": ["Mario Party"],
      "New Super Mario Bros. U Deluxe": ["New Super Mario Bros U", "New Super Mario Bros", "NSMBU", "NSMBU Deluxe"],
      "Nintendo Switch Sports": ["Switch Sports"],
      "Super Mario Bros. Wonder": ["Mario Wonder", "Mario Bros Wonder"],
      // As fans shorten them (coverage audit, Dec 14).
      "Pokémon Brilliant Diamond and Shining Pearl": ["BDSP", "Pokémon BDSP"],
    },
    // Redirects that name a song, a cereal, a kind of Pokémon, or a plain word ("ultimate").
    junkAliases: ["Ultimate", "Let's Do the Odyssey", "Jump Up, Super Star", "Jump Up Superstar", "Super Mario Cereal", "Paradox Pokémon"],
    // Switch 2 games and famous Switch games the table leaves out: real names, free and said plainly.
    knownNames: [
      "Mario Kart World", "Donkey Kong Bananza", "Kirby Air Riders", "Hollow Knight", "Hollow Knight: Silksong",
      "Minecraft", "Hades", "Celeste", "Cuphead", "Undertale", "Fortnite", "Rocket League", "Fall Guys", "Overcooked",
      "Overcooked 2", "The Witcher 3", "Skyrim", "The Elder Scrolls V: Skyrim", "Doom", "Metroid Prime 4",
      "Metroid Prime 4: Beyond", "Xenoblade Chronicles X", "Pokémon Unite", "Apex Legends", "Genshin Impact",
      "Dead Cells", "Cult of the Lamb", "Unpacking", "Super Mario Maker", "Mario Kart 8", "Splatoon", "Super Mario 64",
      "The Legend of Zelda", "Ocarina of Time", "Tetris 99", "Puyo Puyo Tetris", "Sonic Mania", "Sonic Frontiers",
      "Lego Star Wars", "FIFA", "EA Sports FC", "NBA 2K", "Just Dance", "Pokémon Go", "Animal Crossing: Pocket Camp",
    ],
  },
  {
    id: "anime-films",
    debut: true,
    category: "Entertainment",
    title: "Highest-grossing anime films",
    noun: "anime films",
    prompt: "Name the 10 anime films that made the most at the box office worldwide (not adjusted for inflation)",
    page: "List of highest-grossing Japanese films",
    // The page's worldwide top 50 of Japanese films, anime rows only (its live-action ones, Godzilla Minus One and the
    // Bayside Shakedown films, are known names, free). Princess Mononoke (#10, $231.3 million) leads Ponyo (#11, $204.8
    // million) by $26.4 million. The page says its figures are incomplete for some films (worldwide data before 1997
    // is scarce), so the ranking is only approximate below the top; the top 12 all have their own citations.
    tables: [0],
    name: "Title",
    value: "Worldwide gross",
    metric: "Worldwide box office (US$)",
    works: true,
    where: { col: "Format", match: /^Anime/ },
    also: [
      // The year-by-year table: Pokémon 3, The Cat Returns, Tales from Earthsea and others under the top 50, with
      // their worldwide grosses.
      { tables: [3], name: "Title", value: "Worldwide gross", where: { col: "Format", match: /^Anime/ } },
    ],
    // Every Studio Ghibli feature, for the famous ones no table lists (Totoro, Kiki's Delivery Service): answers. Its
    // shorts (museum films, a music video) and the category's own overview page are not.
    universeCategories: ["Studio Ghibli animated films"],
    categorySkip:
      /^(Short films by Studio Ghibli|Boro the Caterpillar|Hoshi o Katta Hi|Iblard Jikan|Koro's Big Day Out|Kūsō no Sora Tobu Kikaitachi|Looking for a Home|Mizugumo Monmon|On Your Mark|Sora Iro no Tane|A Sumo Wrestler's Tail|The Whale Hunt|The Red Turtle)( \(.*\))?$/,
    // Famous anime films no table lists: answers outside the ranking, with the gross their article gives.
    more: {
      Akira: [],
      "Ghost in the Shell": [],
      "Perfect Blue": [],
      Paprika: [],
      "Tokyo Godfathers": [],
      "A Silent Voice": [],
      "The Girl Who Leapt Through Time": [],
      "Summer Wars": [],
      "Wolf Children": [],
      "The Boy and the Beast": [],
      Mirai: [],
      Belle: [],
      "Look Back": [],
      Promare: [],
      "Lupin III: The Castle of Cagliostro": ["The Castle of Cagliostro"],
      "Dragon Ball Z: Battle of Gods": ["Battle of Gods"],
      "My Hero Academia: Heroes Rising": ["Heroes Rising"],
      "My Hero Academia: World Heroes' Mission": ["World Heroes' Mission"],
      "Sword Art Online the Movie: Ordinal Scale": ["Ordinal Scale"],
      "The End of Evangelion": [],
      "Neon Genesis Evangelion: Death and Rebirth": [],
    },
    // The films' own articles, where the name alone is another page (a disambiguation, the manga).
    articles: {
      Akira: "Akira (1988 film)",
      "Ghost in the Shell": "Ghost in the Shell (1995 film)",
      Paprika: "Paprika (2006 film)",
      "A Silent Voice": "A Silent Voice (film)",
      "The Girl Who Leapt Through Time": "The Girl Who Leapt Through Time (2006 film)",
      Mirai: "Mirai (2018 film)",
      Belle: "Belle (2021 film)",
      "Look Back": "Look Back (2024 film)",
    },
    // Misses with no figure from the tables or an infobox in dollars read "outside the top 36" and nothing more
    // (coverage audit, Dec 14): the gross their article states, checked at build. A figure in yen is the Japanese box
    // office and says so ("Japan only", as switch-games writes it); it scores on Blitz in dollars at the year's average
    // rate (Federal Reserve: ¥168.35 to the dollar in 1986, 128.17 in 1988, 134.59 in 1991, 102.18 in 1994, 121.06 in
    // 1997, 116.31 in 2006), or at the rate the article gives. Earwig's "worldwide total of US$842,744" leaves out
    // Japan, where it made ¥300 million.
    textRows: [
      { name: "Castle in the Sky", page: "Castle in the Sky", value: "¥1.16 billion", says: "earning an estimated ¥1.16 billion at the box office", year: "Japan only, 1986", n: 6_890_407, unranked: true },
      { name: "Grave of the Fireflies", page: "Grave of the Fireflies", value: "¥1.7 billion", says: "was a modest success at the Japanese box office, grossing ¥1.7 billion", year: "Japan only", n: 13_263_634, unranked: true },
      { name: "Only Yesterday", page: "Only Yesterday (1991 film)", value: "¥3.18 billion", says: "grossing ¥3.18 billion at the Japanese box office", year: "Japan only", n: 23_627_313, unranked: true },
      { name: "Pom Poko", page: "Pom Poko", value: "¥4.47 billion", says: "grossing ¥4.47 billion in total box office revenue", year: "Japan only", n: 43_746_330, unranked: true },
      { name: "Neon Genesis Evangelion: Death and Rebirth", page: "Neon Genesis Evangelion: Death and Rebirth", value: "¥1.87 billion", says: "The feature had a total gross of ¥1.87 billion", year: "Japan only", n: 15_446_886, unranked: true },
      { name: "The Girl Who Leapt Through Time", page: "The Girl Who Leapt Through Time (2006 film)", value: "¥300 million", says: "¥300 million (Japan)", year: "Japan only", n: 2_579_314, unranked: true },
      { name: "Earwig and the Witch", page: "Earwig and the Witch", value: "¥300 million", says: "the film grossed ¥300 million (approximately US$2.2 million) domestically", year: "Japan only", n: 2_200_000, unranked: true },
      { name: "My Neighbors the Yamadas", page: "My Neighbors the Yamadas", value: "US$11.91 million", says: "¥1.56 billion(US$11.91 million)", unranked: true },
      { name: "Whisper of the Heart", page: "Whisper of the Heart", value: "$34.9 million", says: "It grossed $34.9 million worldwide", unranked: true },
      { name: "When Marnie Was There", page: "When Marnie Was There (film)", value: "$35,732,996", says: "for a worldwide total of approximately $35,732,996", unranked: true },
      { name: "Sword Art Online the Movie: Ordinal Scale", page: "Sword Art Online the Movie: Ordinal Scale", value: "$38,256,354", says: "for a worldwide total of $38,256,354", unranked: true },
      { name: "Look Back", page: "Look Back (2024 film)", value: "US$25.2 million", says: "for a worldwide total of US$25.2 million", unranked: true },
      { name: "Lupin III: The Castle of Cagliostro", page: "Lupin III: The Castle of Cagliostro", value: "$3,753,200", says: "adding up to at least $3,753,200 grossed in Asia, Italy and the United States", unranked: true },
      { name: "Tokyo Godfathers", page: "Tokyo Godfathers", value: "$847,106", says: "Box office$847,106", unranked: true },
    ],
    // Famous films whose article gives no gross (Redline "was unsuccessful at the box office", Ocean Waves was made for
    // television), or only a part that reads as the whole (Millennium Actress's US run): real names, free and said
    // plainly.
    knownNames: [
      "Millennium Actress", "5 Centimeters per Second", "The Garden of Words", "Josee, the Tiger and the Fish",
      "Redline", "Ocean Waves",
    ],
    values: { kind: "gross", below: "last" },
    knownOnly: [{ tables: [0], name: "Title", where: { col: "Format", match: /Live/ } }],
    // A French and Japanese co-production, which the page's lists leave out. Ocean Waves is a known name (above).
    skip: ["The Red Turtle", "Ocean Waves"],
    aliases: {
      // Both are "the movie": the bigger one first, the other once it is found (coverage audit, Dec 14).
      "Demon Slayer: Kimetsu no Yaiba – The Movie: Infinity Castle": [
        "Infinity Castle", "Demon Slayer Infinity Castle", "Demon Slayer the Movie", "Demon Slayer Movie",
        "Mugen-jō-hen", "Kimetsu no Yaiba Mugen-jō-hen",
      ],
      "Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train": [
        "Mugen Train", "Demon Slayer Mugen Train", "Mugen Ressha-hen", "Mugen Ressha", "Demon Slayer the Movie",
        "Demon Slayer Movie", "Kimetsu no Yaiba Mugen Ressha-hen", "Gekijōban Kimetsu no Yaiba Mugen Ressha-hen",
      ],
      "Your Name": ["Kimi no Na wa"],
      // The Japanese titles fans write (judge, Dec 14).
      "Spirited Away": ["Sen to Chihiro no Kamikakushi", "Sen to Chihiro", "Sen and Chihiro"],
      "Howl's Moving Castle": ["Hauru no Ugoku Shiro"],
      "The Boy and the Heron": ["How Do You Live?", "Kimitachi wa Dō Ikiru ka"],
      Ponyo: ["Gake no Ue no Ponyo"],
      "Weathering with You": ["Tenki no Ko"],
      "The First Slam Dunk": ["Slam Dunk"],
      "One Piece Film: Red": ["One Piece Red"],
      "My Neighbor Totoro": ["Totoro", "Tonari no Totoro"],
      // The English release titles and the Japanese ones (coverage audit, Dec 14).
      Arrietty: ["The Secret World of Arrietty", "Kari-gurashi no Arrietty"],
      "The Wind Rises": ["Kaze Tachinu"],
      "A Silent Voice": ["Koe no Katachi"],
      "Pokémon: The First Movie": ["Mewtwo Strikes Back"],
      "Jujutsu Kaisen 0": ["JJK 0", "Gekijōban Jujutsu Kaisen 0"],
    },
    // Subtitles that are plain words: "superhero" cost a life at #32, "first movie" at #16 (judge, Dec 14).
    junkAliases: ["Super Hero", "The First Movie"],
  },
  // Dec 18: candidates for the week of Dec 28 and later. Dropped before building: the most translated books (Dao De
  // Jing's ">250" counts translations into Western languages, its article says 94 languages; #10 Don Quixote's ">140"
  // cites a dead link beside "65 according to Spain's national library"; with both fixed, the Book of Mormon and Asterix
  // tie at #10 on 115), writing systems by users (#10 Thai, 80 million, and #11 Hangul, 79.3 million, are uncited and
  // come from three kinds of source), marathons by finishers (no table counts them; the World Marathon Majors are seven),
  // sports by fans (no page), causes of death (no WHO table: the page's 2017 one is IHME's, causes nested in categories)
  // and countries by airports (the CIA list is no longer on Wikipedia).
  {
    id: "deadliest-animals",
    category: "Science",
    title: "Animals that kill the most people",
    noun: "animals",
    prompt: "Name the 10 animals that kill the most people a year, counting the diseases they spread (humans count too; CNET, 2016)",
    page: "List of deadliest animals to humans",
    // The page sets four sources side by side (CNET, Business Insider, BBC News, Discover Wildlife). One column ranks
    // every row: CNET's (October 2016), the only one with a figure for each of the 16 animals, and the order the table
    // already sorts them in. Freshwater snails, assassin bugs and tsetse flies tie on 10,000 at #5 to #7 (table order).
    // Tapeworms (#10, 2,000) lead crocodiles (#11, 1,000) by 1,000; elephants and hippos share #12 (500). Humans
    // count: the table ranks them (#2, 475,000 homicides) and the prompt says so. The page's notes say mosquitoes,
    // dogs, snails, assassin bugs and tsetse flies kill by the diseases they spread: the prompt says that too, and
    // each figure names its disease. Every other animal (sharks, bears, jellyfish) is in no column: free.
    tables: [0],
    name: "Animal",
    value: "CNET",
    metric: "People killed a year (CNET, 2016)",
    dataAsOf: "2016 (CNET)",
    rename: { "Human beings": "Humans", Ascaris: "Ascaris roundworms" },
    // The redirected titles the table links: the articles themselves, for their redirects and facts.
    articles: { Mosquitoes: "Mosquito", "Assassin bugs": "Reduviidae", Tapeworms: "Eucestoda" },
    aliases: {
      // The kinds that spread malaria and dengue are mosquitoes, as the row counts them.
      Mosquitoes: [
        "Mosquito", "Mosquitos", "Mozzie", "Mozzies", "Anopheles", "Malaria mosquito", "Malaria mosquitoes", "Aedes",
        "Tiger mosquito", "Tiger mosquitoes",
      ],
      // Not "people" or "man": plain words.
      Humans: ["Human", "Human being", "Human beings", "Homo sapiens", "Mankind", "Humankind"],
      // Snake kinds are the row (snakebites): "cobra" said "isn't in this ranking" though Snakes is #3 (list judge, Dec
      // 18).
      Snakes: [
        "Snake", "Serpent", "Serpents", "Cobra", "Cobras", "King cobra", "Black mamba", "Mamba", "Mambas", "Rattlesnake",
        "Rattlesnakes", "Viper", "Vipers", "Python", "Pythons", "Anaconda", "Anacondas", "Taipan", "Inland taipan", "Krait",
        "Venomous snake", "Venomous snakes", "Poisonous snake", "Poisonous snakes",
      ],
      Dogs: ["Dog", "Domestic dog", "Canis familiaris"],
      "Freshwater snails": ["Freshwater snail", "Snail", "Snails", "Water snail", "Water snails"],
      // Kissing bugs are the assassin bugs that spread Chagas disease (Reduviidae, "known as kissing bugs").
      "Assassin bugs": ["Assassin bug", "Kissing bug", "Kissing bugs", "Triatomine", "Triatomine bugs"],
      "Tsetse flies": ["Tsetse fly", "Tsetse", "Tsetses", "Tse tse fly"],
      Scorpions: ["Scorpion"],
      // CNET's name for the row; Ascaris is "the large intestinal roundworm".
      "Ascaris roundworms": ["Ascaris", "Roundworm", "Roundworms", "Giant roundworm", "Ascaris lumbricoides"],
      Tapeworms: ["Tapeworm"],
      Crocodiles: ["Crocodile", "Croc", "Nile crocodile", "Saltwater crocodile"],
      Elephants: ["Elephant"],
      Hippopotamuses: ["Hippopotamus", "Hippo", "Hippos", "Hippopotami"],
      Lions: ["Lion"],
      "African buffalo": ["Buffalo", "Cape buffalo", "Buffaloes", "African buffaloes"],
    },
    // How each kills, as the page's notes say (the table names homicide for humans).
    notes: {
      Mosquitoes: "malaria and other diseases",
      Humans: "homicide",
      Dogs: "mostly rabies",
      "Freshwater snails": "tropical diseases",
      "Assassin bugs": "Chagas disease",
      "Tsetse flies": "sleeping sickness",
    },
    // Redirects that name a bite, an infection, a larva, a word in Hindi or a plain word, not the animal.
    junkAliases: [
      "Mosquito bites", "Mosquito bite", "Mosquito larva", "Nipper", "Dusk biter", "Macchar", "Reduviid bite",
      "Tapeworm infection", "Hexacanthe", "Hexacanth",
    ],
    // Famous dangerous animals no column counts: real names, free and said plainly, never corrected into an answer.
    knownNames: [
      "Shark", "Sharks", "Great white shark", "Bull shark", "Tiger shark", "Bear", "Bears", "Grizzly bear", "Polar bear",
      "Brown bear", "Black bear", "Wolf", "Wolves", "Jellyfish", "Box jellyfish", "Spider", "Spiders", "Black widow",
      "Brown recluse", "Funnel-web spider", "Bee", "Bees", "Honey bee", "Africanized bee", "Killer bees", "Wasp", "Wasps",
      "Hornet", "Hornets", "Ant", "Ants", "Fire ant", "Horse", "Horses", "Cow", "Cows", "Cattle", "Bull", "Tiger", "Tigers",
      "Leopard", "Leopards", "Jaguar", "Cougar", "Mountain lion", "Hyena", "Hyenas", "Rat", "Rats", "Flea", "Fleas",
      "Tick", "Ticks", "Sandfly", "Sand fly", "Blackfly", "Housefly", "Alligator", "Alligators", "Komodo dragon",
      "Pufferfish", "Cone snail", "Stonefish",
      "Poison dart frog", "Blue-ringed octopus", "Octopus", "Stingray", "Electric eel", "Piranha", "Orca", "Killer whale",
      "Gorilla", "Chimpanzee", "Monkey", "Baboon", "Rhinoceros", "Rhino", "Moose", "Bison", "Kangaroo", "Camel",
      "Cassowary", "Ostrich", "Bat", "Bats", "Fox", "Cat", "Cats", "Pig", "Pigs", "Wild boar", "Swan", "Goose", "Eagle",
      "Lice", "Louse", "Cockroach", "Leech", "Leeches", "Guinea worm", "Hookworm", "Fluke", "Platypus", "Walrus", "Seal",
    ],
  },
  {
    id: "traded-currencies",
    debut: true,
    category: "Business",
    title: "Most traded currencies",
    noun: "currencies",
    prompt: "Name the 10 most traded currencies (share of daily foreign exchange trading, BIS survey, April 2025)",
    page: "Foreign exchange market",
    // The Bank for International Settlements' Triennial Survey, April 2025: each currency's share of daily turnover.
    // Every trade has two currencies, so the shares add up to 200% (the dollar is on one side of 89.2% of trades).
    // The table names 35 currencies and lumps the rest as "other currencies" (3.4%); its named shares and that add
    // up to 200%. Singapore dollar (#10, 2.4%) leads the Indian rupee (#11, 1.9%) by 0.5 points.
    tables: [1],
    name: "Currency",
    value: "April 2025",
    metric: "Share of daily currency trading (April 2025)",
    unit: "%",
    dataAsOf: "April 2025 (BIS Triennial Survey)",
    skip: ["Other currencies"],
    // Every other currency with an ISO code is an answer too, outside the survey's 35: the ruble, the naira.
    also: [{ page: "List of circulating currencies", tables: [0], name: "Currency", where: { col: "ISO code", match: /^[A-Z]{3}$/ } }],
    // The survey names 35 and lumps the rest as "other currencies" (3.4% together), so the others have no share of
    // their own.
    unlistedValue: "not named in the survey",
    // ISO codes, except those that are English words (CAD, TRY, COP, PEN, SAR, RUB) or a first name (RON), and the
    // names people use, traders' nicknames among them (quid, Swissie, Aussie, loonie). The short names that are words
    // of other meanings ("real", "rand") are left to the matcher, which reads a word of a name as that name. "Dollar"
    // alone is left to the matcher too (coordinator, Dec 18). Not "buck": a word of names on other lists (Buck Ewing,
    // Chris Buck), which an alias would make a name. Not the symbol forms (US$, UK£, HK$, CAN$; see junkAliases):
    // without their symbols they read as "us", "uk", "hk" and "can", and handed over top-10 answers unasked (audit,
    // Dec 18; validate.ts checks it).
    aliases: {
      "United States dollar": ["US dollar", "U.S. dollar", "USD", "American dollar", "Greenback"],
      Euro: ["EUR", "Euros"],
      "Japanese yen": ["Yen", "JPY"],
      "Pound sterling": ["British pound", "GBP", "UK pound", "Pounds sterling", "Quid"],
      // CNH is the renminbi traded offshore (Hong Kong): the same currency.
      Renminbi: [
        "Yuan", "Chinese yuan", "China yuan", "RMB", "CNY", "Chinese renminbi", "CNH", "Offshore yuan", "Offshore renminbi",
      ],
      "Swiss franc": ["Franc", "CHF", "Swiss francs", "Swissie"],
      "Australian dollar": ["AUD", "Aussie dollar", "Aussie"],
      // Canadians and currency traders call it the loonie, after the bird on its dollar coin.
      "Canadian dollar": ["Loonie"],
      "Hong Kong dollar": ["HKD", "HK dollar"],
      "Singapore dollar": ["SGD"],
      "Indian rupee": ["Rupee", "INR", "Rupees"],
      // The one exception: "won" alone found nothing ("Not one of the 153 currencies here"), though the won is #12 and
      // "real" and "rand" ask for theirs (list judge, Dec 18). On a list of currencies it is the currency's own name.
      // Elsewhere "won" is only a word of unranked names (How the West Was Won, Cho Won-hee), which stay as they were.
      "South Korean won": ["Korean won", "KRW", "Won"],
      "Swedish krona": ["Krona", "SEK", "Swedish kronor"],
      "Mexican peso": ["MXN"],
      "New Zealand dollar": ["NZD", "NZ dollar"],
      "Norwegian krone": ["NOK"],
      "New Taiwan dollar": ["Taiwan dollar", "Taiwanese dollar", "NT dollar", "TWD"],
      "Brazilian real": ["BRL", "Reais"],
      "South African rand": ["ZAR"],
      "Polish złoty": ["Zloty", "PLN"],
      "Danish krone": ["DKK"],
      "Indonesian rupiah": ["Rupiah", "IDR"],
      "Turkish lira": ["Lira"],
      "Thai baht": ["Baht", "THB"],
      "Israeli new shekel": ["Shekel", "Israeli shekel", "ILS"],
      "Hungarian forint": ["Forint", "HUF"],
      "Czech koruna": ["Koruna", "CZK"],
      "Chilean peso": ["CLP"],
      "Philippine peso": ["PHP"],
      "Malaysian ringgit": ["Ringgit", "MYR"],
      "UAE dirham": ["United Arab Emirates dirham", "Emirati dirham", "AED"],
      "Saudi riyal": ["Saudi Arabian riyal"],
      // Outside the survey's 35, as "ruble" means it (an English word, so not read as part of the name).
      "Russian ruble": ["Ruble", "Rouble", "Russian rouble"],
      // "leu" is an English word (a coin), so the matcher doesn't read it as a word of the name: as "won".
      "Romanian leu": ["Leu"],
    },
    // Redirects that describe a currency ("Currency of France", "Japanese money") rather than name it, and coins,
    // notes, subunits, galleries, events, jokes and other currencies; "Dollar" on the Hong Kong dollar. Then the symbol
    // forms whose letters alone are a country's code or a word ("JP¥" is "jp", "CAN$" "can").
    junkAliases: [
      "United States currency", "U.S. currency", "One american dollar", "Yankee Dollar", "US money", "U.S. coin",
      "Currency of the United States", "US Dorra", "Currencies pegged to the USD", "Cent", "US cents",
      "United States Money", "Currency of United States", "Benjamin Franklins", "American currency", "American money",
      "Smackaroo", "Smackaroos", "EuroCurrency", "Euro currency", "BAFFLING PIGS", "Teuro", "Currency of Finland",
      "Currency of Austria", "Currency of Belgium", "Currency of France", "Currency of Ireland", "Currency of Italy",
      "Currency of Latvia", "Currency of Luxembourg", "Currency of Malta", "Currency of the Netherlands",
      "Currency of Portugal", "Currency of Slovakia", "Currency of Monaco", "Currency of the European Union",
      "Currencies pegged to the euro", "Single European currency", "European single currency", "Japanese money",
      "Gallery of Japanese banknotes", "Japan currency", "Gallery of Japanese paper money", "Coins of Japan",
      "Japanese rin", "Fractional yen banknotes", "Japanese coin", "Japanese coins", "Anglo-Saxon pound", "Saxon Pound",
      "British currency", "British money", "UK currency", "Currency of the United Kingdom", "Currency of England",
      "GBPS 2", "Imperial currency", "PS1 coin", "Pound Area", "Currency in the United Kingdom", "English currency",
      "GBP 826", "United Kingdom currency", "Sterling currency", "Sterling money", "UK money", "Penny sterling",
      "Libra esterlina", "Zimbabwean yuan", "100 RMB note", "RMBY=", "Chinese Modern Coins",
      "Currency in China", "Currency of China", "China currency", "China Money", "Chinese curency", "Francogeddon",
      "Currency of Switzerland", "Australian currency", "Australian money", "Wombies", "Australian Royal",
      "Currency of Australia", "Aussie money", "Canadian currency", "Canadian money", "Canada currency",
      "Currency of Canada", "Dollar", "Singaporean five-dollar bill", "Singapore Orchid Series currency notes",
      "Singapore Bird Series currency notes", "Singapore Ship Series currency notes", "Singapore coin",
      "Singapore coins", "Singapore currency", "US$", "U$S", "U$D", "€uro", "€UR", "JP¥", "UK£", "GB£", "£stg", "CN$",
      "CH₣", "AU$", "A$", "CA$", "CAD$", "CAN$", "CDN$", "C$", "HK$", "SG$", "S$",
    ],
    // Currencies no longer issued, cryptocurrencies and gold: real names, free and said plainly.
    knownNames: [
      "Bitcoin", "Ethereum", "Ether", "Dogecoin", "Tether", "Solana", "Litecoin", "Ripple", "XRP", "Gold", "Silver",
      "Deutsche Mark", "Deutschmark", "French franc", "Italian lira", "Spanish peseta", "Peseta", "Greek drachma",
      "Drachma", "Dutch guilder", "Guilder", "Austrian schilling", "Irish pound", "Escudo", "Soviet ruble",
      "Special drawing rights",
    ],
  },
  {
    id: "science-countries",
    category: "Science",
    // Never broader ("publish the most scientific papers"): counting all papers, India and Russia rank far higher.
    title: "Countries with the most papers in top science journals",
    noun: "countries",
    prompt:
      "Name the 10 countries with the biggest share of papers in leading science journals in 2025 (Nature Index, each paper split among its authors' countries)",
    page: "Nature Index",
    // The Nature Index 2026 table (calendar year 2025): Share, its fractional count, is what it ranks by. The main
    // article ("List of countries by number of scientific and technical journal articles") copies it with typos: Italy's
    // 1917.22 there would put it below Australia's 1921.36, though its own rank says #10. This page's 1971.22 agrees
    // with its rank and its per-person column (Share / population), as every one of its 50 rows does.
    tables: [1],
    name: "Country or territory",
    value: "Share",
    // Shown rounded: 52,735, not 52735.17.
    scale: 1,
    metric: "Nature Index share, 2025 (papers split among co-authors' countries)",
    dataAsOf: "2025 (Nature Index 2026)",
    universe: "countries",
    // The table is the top 50: Italy #10 (1,971), Australia #11 (1,921). Every other country has less than Croatia's
    // 49. The list page's copy runs on to #193, but its order breaks past #50 too (Ecuador #63 at 13.95, above #60
    // Peru's 13.23), so misses show no figure from it.
    unlistedValue: "below the top 50",
    // Counted inside China and the US: the list page's copy of the table, which names places as small as Greenland,
    // the Faroe Islands and Palau, has neither Hong Kong nor Macao, nor Puerto Rico or the other US territories. Not
    // answers, so free, not "below the top 50" for a life (list judge, Dec 18).
    skip: ["Hong Kong", "Macao", "Puerto Rico", "Guam", "U.S. Virgin Islands", "Northern Mariana Islands", "American Samoa"],
    junkAliases: ["Swedish sin"],
  },
  {
    id: "f1-host-countries",
    debut: true,
    category: "Sports",
    title: "Countries that have hosted the most F1 races",
    noun: "countries",
    prompt:
      "Name the 10 countries that have hosted the most Formula One World Championship races (1950 to the end of 2026)",
    page: "List of Formula One Grands Prix",
    // "By host nation", through the 2026 Abu Dhabi Grand Prix. A race counts where it was run, whatever its title: the
    // San Marino Grand Prix (Imola) is Italy's, the Luxembourg and most European Grands Prix Germany's, the 1982 Swiss
    // Grand Prix (Dijon) France's, and 2026's Bahrain Grand Prix Malaysia's. Every row's titles add up to its total.
    // Brazil #10 (53), Japan #11 (42). Not f1-wins-by-country: that one counts the winners' nationalities.
    tables: [2],
    name: "Country",
    value: "Total",
    metric: "World Championship races hosted (1950–2026)",
    dataAsOf: "end of the 2026 season",
    universe: "countries",
    // The table lists every country that has hosted one (34): every other country has none.
    unlistedValue: "none",
    notes: {
      Italy: "with 26 San Marino Grands Prix at Imola",
      // The Indianapolis 500 was a round of the championship from 1950 to 1960, and the page counts it.
      "United States": "with 11 Indianapolis 500s",
      // Their Grands Prix were run next door, and the page counts them there.
      "San Marino": "its Grand Prix was run at Imola, in Italy",
      Luxembourg: "its Grand Prix was run in Germany",
      // Fans know 19 Malaysian Grands Prix (1999-2017): the page counts 2026's Bahrain Grand Prix here, "held at the
      // Sepang International Circuit in Malaysia, as a result of the 2026 Iran war".
      Malaysia: "with the 2026 Bahrain Grand Prix, run at Sepang",
    },
    // Each host's races by title, as the page's "by race title" table counts them, and in "GP" form: "Monaco GP",
    // "Luxembourg Grand Prix" (run in Germany), "Indianapolis 500". The European Grand Prix was run in four of them, so
    // it offers those; the Bahrain and Swiss Grands Prix, each run once elsewhere (Sepang, Dijon), are their own
    // country's. Then the UAE's race by its name ("Abu Dhabi"; not "Dubai", which never had one), Austria's Styria
    // (the Styrian Grand Prix; "styria" was corrected to Syria), Monaco's district, West Germany and a common slip
    // (audit, Dec 18). Circuits (Silverstone, Monza) stay free: no name of a country. None of these is a name of the
    // country on other lists (aliases.ts `countryJunk`, lexicon.ts SUBDIVISIONS).
    aliases: {
      Argentina: ["Argentine Grand Prix", "Argentine GP"],
      Australia: ["Australian Grand Prix", "Australian GP"],
      Austria: ["Austrian Grand Prix", "Austrian GP", "Styrian Grand Prix", "Styrian GP", "Styria"],
      Azerbaijan: ["Azerbaijan Grand Prix", "Azerbaijan GP", "European Grand Prix", "European GP"],
      Bahrain: ["Bahrain Grand Prix", "Bahrain GP", "Sakhir Grand Prix", "Sakhir GP"],
      Belgium: ["Belgian Grand Prix", "Belgian GP"],
      Brazil: ["Brazilian Grand Prix", "Brazilian GP", "São Paulo Grand Prix", "São Paulo GP"],
      Canada: ["Canadian Grand Prix", "Canadian GP"],
      China: ["Chinese Grand Prix", "Chinese GP"],
      France: ["French Grand Prix", "French GP"],
      Germany: ["Eifel Grand Prix", "Eifel GP", "European Grand Prix", "European GP", "German Grand Prix", "German GP",
        "Luxembourg Grand Prix", "Luxembourg GP", "West Germany"],
      Hungary: ["Hungarian Grand Prix", "Hungarian GP"],
      India: ["Indian Grand Prix", "Indian GP"],
      Italy: ["Emilia Romagna Grand Prix", "Emilia Romagna GP", "Italian Grand Prix", "Italian GP",
        "Pescara Grand Prix", "Pescara GP", "San Marino Grand Prix", "San Marino GP", "Tuscan Grand Prix", "Tuscan GP"],
      Japan: ["Japanese Grand Prix", "Japanese GP", "Pacific Grand Prix", "Pacific GP"],
      Malaysia: ["Malaysian Grand Prix", "Malaysian GP"],
      Mexico: ["Mexican Grand Prix", "Mexican GP", "Mexico City Grand Prix", "Mexico City GP"],
      Monaco: ["Monaco Grand Prix", "Monaco GP", "Monte Carlo", "Montecarlo"],
      Morocco: ["Moroccan Grand Prix", "Moroccan GP"],
      Netherlands: ["Dutch Grand Prix", "Dutch GP"],
      Portugal: ["Portuguese Grand Prix", "Portuguese GP"],
      Qatar: ["Qatar Grand Prix", "Qatar GP"],
      Russia: ["Russian Grand Prix", "Russian GP"],
      "Saudi Arabia": ["Saudi Arabian Grand Prix", "Saudi Arabian GP"],
      Singapore: ["Singapore Grand Prix", "Singapore GP"],
      "South Africa": ["South African Grand Prix", "South African GP"],
      "South Korea": ["Korean Grand Prix", "Korean GP"],
      Spain: ["Barcelona-Catalunya Grand Prix", "Barcelona-Catalunya GP", "European Grand Prix", "European GP",
        "Spanish Grand Prix", "Spanish GP"],
      Sweden: ["Swedish Grand Prix", "Swedish GP"],
      Switzerland: ["Swiss Grand Prix", "Swiss GP"],
      Turkey: ["Turkish Grand Prix", "Turkish GP"],
      "United Arab Emirates": ["Abu Dhabi Grand Prix", "Abu Dhabi GP", "Abu Dhabi"],
      "United Kingdom": ["70th Anniversary Grand Prix", "70th Anniversary GP", "British Grand Prix", "British GP",
        "European Grand Prix", "European GP", "UK GP", "Brittain", "Great Brittain"],
      "United States": ["Caesars Palace Grand Prix", "Caesars Palace GP", "Dallas Grand Prix", "Dallas GP",
        "Detroit Grand Prix", "Detroit GP", "Las Vegas Grand Prix", "Las Vegas GP", "Miami Grand Prix", "Miami GP",
        "United States Grand Prix", "United States GP", "United States Grand Prix West", "US Grand Prix West",
        "US Grand Prix", "US GP", "USA GP", "Indianapolis 500", "Indy 500"],
    },
    // A redirect, not a name.
    junkAliases: ["Swedish sin", "Belgium facts"],
  },
  {
    id: "chinese-surnames",
    debut: true,
    category: "Oddball",
    title: "Most common surnames in China",
    noun: "surnames",
    prompt: "Name the 10 most common surnames in mainland China (Fuxi Institution, 2013)",
    page: "List of common Chinese surnames",
    // The Fuxi Institution's 400, from the names of 1.33 billion citizens: Zhou #10 (25.2 million), Xu #11 (19.3
    // million). Wu (26.8) and Zhao (26.7) both show 2.00%; the counts split them. The page's 2019 ranking has the same
    // ten (Zhao and Wu swapped) but no figures. A second surnames list, after us-surnames.
    tables: [1],
    name: "Pinyin",
    value: "No. (1,000s)",
    scale: 1000,
    unit: " million",
    metric: "People with the surname (millions, 2013)",
    dataAsOf: "2013 (Fuxi Institution)",
    // Without tones the 400 are 223 spellings (wang is 王 #1 and 汪 #60): each spelling is its most common surname, and
    // the rarer namesakes are left out (a player can't type them apart). These are their characters, then eight rare
    // surnames whose spelling usually means a common one, left out too, as an alias can't beat an exact name: 常 Cháng
    // (Chang is Zhāng in Taiwan), 晁 Cháo (Chao, Zhào), 褚 Chǔ (Chu, Zhū), 滕 Téng (Teng, Dèng), 衡 Héng (Heng, Wáng in
    // Teochew), 雍 Yōng (Yong, Yáng in Hakka), 惠 Huì (Hui, Hong Kong's 许, itself left out above, so free) and 劳 Láo
    // (Lao, Liú in Macau). "cheng" was Chéng #44 for players meaning Zhèng (list judge and audit, Dec 18). Tán (谭,
    // #53) keeps "tan", though Tan is Chén in Hokkien, and Chéng (程, #44) "cheng", Zhèng's Wade-Giles: big surnames
    // in their own right, spelled so in pinyin.
    where: {
      col: "Name",
      match:
        /^[^许余卢姜汪陆韦江黎史贺严覃武汤施文樊伍颜章鲁殷申俞柳祝符季成谷骆蓝路靳管蒙鲍喻祁房屈解尤阳时穆古吉缪项芦戚宫晏卫柏瞿佟邬卞姬师和仇商巫仲虞巩麻苑迟官封谈匡荆乐冀郁胥储原栗燕楚鄢谌奚粟蔺楼盘闻位厉伊仝区郜花权屠豆盖练廉禹井漆丰国计晋相初容敬来扈都普浦戈伏鹿邸辜羊乌母裘亓赫况宿鲜印逯隆诸战慕危玉银亢嵇公湛戎勾茅利於呼居干尉冶斯元束檀衣信展阴智幸奉植富尧闭由常晁褚滕衡雍惠劳]/,
    },
    // The cells link Chinese Wikipedia's articles; the spellings people know come from the page's romanization table:
    // Wade-Giles (Taiwan), Hong Kong's, the other Cantonese, Hokkien-Teochew and Hakka spellings of Southeast Asia,
    // and its Korean, Vietnamese, Philippine and Indonesian forms (Singapore and Malaysia players found 7 of 30, audit
    // Dec 18), with Tongyong (Taiwan, 2002-2008: Jhang, Jhou, Syu) and the page's Tchen. Not its tone-marked systems
    // (Pe̍h-ōe-jī, Pha̍k-fa-sṳ, Gan, Shanghainese), Japanese readings, or derived names (Gokongwei, Sutiono); not
    // English words ("Low", "Young", "Go", "Woo", "Man", "Sim", "Tay", "Law", "Joe"), but for those that are mainly
    // surnames or harm no reading elsewhere (Lee, Chang, Chin, Chew, Chow, Lam, Wee, Hung, Soh, Shaw). A spelling of
    // several surnames is on each, 2 to 4 as the build keeps, so the game offers them: "teo" is Zhāng or Zhào. Of more,
    // the four most common keep it ("chang": Zhāng, Zhèng, Zēng, Tián; not Chéng). Spellings only of surnames left
    // out above (Hui, Keung, Luk) are nobody's.
    noRedirects: true,
    aliases: {
      Wáng: ["Heng", "Ong", "Vuong", "Wong", "Wung"],
      Lǐ: ["Dy", "Lee", "Ly", "Rhee", "Ri"],
      Zhāng: ["Chang", "Cheong", "Cheung", "Chong", "Jang", "Jhang", "Teo", "Teoh", "Tio", "Tiu", "Tjong", "Truong"],
      Liú: ["Lao", "Lau", "Lew", "Liew", "Luu", "Yoo"],
      Chén: ["Chan", "Chean", "Chin", "Chun", "Tchen", "Ting", "Tran"],
      Yáng: ["Duong", "Ieong", "Nyo", "Yeo", "Yeoh", "Yeong", "Yeung", "Yong", "Yung"],
      Huáng: ["Hoang", "Huynh", "Hwang", "Ng", "Ooi", "Ung", "Uy", "Vong", "Wee", "Wong", "Wung"],
      Wú: ["Eng", "Goh", "Ng", "Ngo", "Ung"],
      Zhào: ["Chao", "Chau", "Chio", "Chiu", "Chu", "Jhao", "Jiu", "Teo", "Teoh", "Tio", "Trieu"],
      Zhōu: ["Chao", "Chau", "Chew", "Chiew", "Chiu", "Chou", "Chow", "Chu", "Jao", "Jhou"],
      Xú: ["Chee", "Cheu", "Choi", "Chui", "Hsu", "Seo", "Syu", "Tsua", "Tsui"],
      Sūn: ["Sng", "Suan", "Suen"],
      Mǎ: ["Baey", "Beh", "Mah"],
      Zhū: ["Chau", "Choo", "Chu", "Chue", "Jhu"],
      Hú: ["Foo", "Ho", "Vu"],
      Lín: ["Im", "Lam", "Lim"],
      Guō: ["Gwak", "Koay", "Kok", "Kuo", "Kuok", "Kwek", "Kwik", "Kwok", "Quach", "Quek"],
      Hé: ["Ho", "Hor"],
      Gāo: ["Co", "Kao", "Ko", "Koo"],
      Luó: ["Lo", "Loh", "Ra"],
      Zhèng: ["Chang", "Cheang", "Chiang", "Jeong", "Jheng", "Teh", "Tey", "Trinh", "Ty"],
      Liáng: ["Leong", "Leung", "Liong", "Luong", "Neo", "Ryang"],
      Xiè: ["Cheah", "Chia", "Hsieh", "Sa", "Saa", "Seah", "Shie", "Sia", "Tse", "Tsia"],
      Sòng: ["Soong", "Sung"],
      Táng: ["Duong", "Teng", "Tng"],
      Dèng: ["Deung", "Teng", "Theng", "Thien"],
      Féng: ["Fong", "Foong", "Fung", "Phung"],
      Hán: ["Hon"],
      Cáo: ["Cho", "Chow", "Tsao", "Tso"],
      Zēng: ["Chan", "Chang", "Jeung", "Tjan", "Tsang", "Tseng", "Tzeng"],
      Péng: ["Banh", "Paeng", "Phe"],
      Xiāo: ["Hsiao", "Seow", "Shau", "Shaw", "Shiu", "Siao", "Siau", "Siaw", "Siew", "Sio", "Siow", "Siu", "Syaw",
        "Tieu"],
      Cài: ["Chae", "Choa", "Choi", "Choy", "Chua", "Thai", "Tsai", "Tsay", "Tsoi"],
      Pān: ["Phan", "Phua", "Poon", "Pua"],
      Tián: ["Chan", "Chang", "Dien", "Thien", "Tien", "Tin"],
      Yuán: ["Vien", "Yuen"],
      Yú: ["Vu", "Yee"],
      Yè: ["Diep", "Ip", "Seop", "Yap", "Yeap", "Yee", "Yeh", "Yeop", "Yip"],
      Jiǎng: ["Cheoh", "Cheong", "Cheung", "Chiang", "Chio", "Chioh", "Chiu", "Chung", "Jang", "Tseung", "Tuong"],
      Dù: ["Toh", "Tou"],
      Sū: ["Soh", "Soo"],
      Wèi: ["Ngui", "Nguy", "Wee", "Wi"],
      Chéng: ["Chin", "Ching", "Jeong", "Thia", "Trinh"],
      Lǚ: ["Lee", "Ler", "Loi", "Lui", "Luy", "Ryeo", "Yeo"],
      Dīng: ["Dinh", "Jeong", "Teng", "Tin", "Ting"],
      Shěn: ["Shum", "Tham"],
      Rén: ["Iam", "Im", "Jen", "Jim", "Ngim", "Nham", "Nhiem", "Yim"],
      Yáo: ["Dieu", "Iu", "Yeo", "Yeow", "Yiu"],
      Fù: ["Foo"],
      Zhōng: ["Chiong", "Chong", "Choong", "Chung", "Jhong"],
      Cuī: ["Choi", "Chooi", "Chui", "Chwee", "Thoi", "Tseui", "Tsui"],
      Tán: ["Tham"],
      Liào: ["Leow", "Lew", "Liau", "Liew", "Lio", "Liow", "Ryo"],
      Fàn: ["Beom", "Fam", "Hoan", "Pham"],
      Jīn: ["Chin", "Kim"],
      Shí: ["Cheoh", "Chioh", "Seac", "Seak", "Sek", "Seok", "Shak", "Shek", "Shih", "Thach"],
      Dài: ["Doi"],
      Jiǎ: ["Chia", "Ga", "Gia", "Kia"],
      Xià: ["Hsia"],
      Qiū: ["Chiew", "Chiou", "Chiu", "Hiew", "Iao", "Iau", "Khau", "Khew", "Kho", "Khoo", "Yau"],
      Fāng: ["Fong", "Phuong"],
      Hóu: ["Hau", "Ho"],
      Zōu: ["Chau", "Chew", "Chiew", "Choh", "Chou", "Chow", "Chu", "Jao", "Trau", "Tsou"],
      Xióng: ["Hsiung", "Hung", "Ung", "Yoong"],
      Mèng: ["Maeng", "Manh"],
      Qín: ["Chin", "Ching", "Chun", "Tseon", "Tseun"],
      Bái: ["Baek", "Bahk", "Pai", "Pak", "Phak"],
      Yán: ["Diem", "Im", "Ngiam", "Yeom", "Yim"],
      Xuē: ["Hsueh", "Seol", "Tiet"],
      Yǐn: ["Doan", "Eun", "Eung", "Yoon"],
      Duàn: ["Doan", "Teung", "Tng", "Tuen"],
      Léi: ["Loi", "Looi", "Lui", "Luy", "Noe"],
      Lóng: ["Leong", "Liong", "Loong", "Ryong", "Wee", "Yong"],
      Táo: ["Dao"],
      Gù: ["Co", "Khoo", "Koh", "Koo", "Ku"],
      Hǎo: ["Hac", "Hak", "Kok"],
      Gōng: ["Cung", "Kung", "Kwong"],
      Shào: ["Seow", "Shau", "Shaw", "Shiu", "Siao", "Sio", "Sioh", "Siu", "Syaw", "Thieu"],
      Wàn: ["Buang"],
      Qián: ["Ch'ien", "Chee", "Tien"],
      Lài: ["Nai", "Noe"],
      Hóng: ["Ang", "Fung", "Huhng", "Hung"],
      Mò: ["Mok"],
      Kǒng: ["Hung", "Khong", "Khoong", "Koong", "Kung"],
      Xiàng: ["Heung", "Hiang", "Hsiang", "Huong", "Hyang"],
      Kāng: ["Khang", "Khong"],
      Yì: ["Ek", "Yee", "Yik"],
      Qiáo: ["Keow", "Khiew", "Kiao", "Kieu", "Kiew", "Kiu", "Kyo"],
      Zhuāng: ["Ching", "Chong", "Chuang", "Chung", "Jang", "Jhuang", "Trang", "Tsong"],
      Ōu: ["Au", "Eu"],
      // Hong Kong spellings of two surnames the table leaves out: "all rendered in Cantonese as Kwan, or also in English
      // as Kuan" (Guan), "commonly transliterated as Mak in Hong Kong" (Mai).
      Guān: ["Kwan", "Kuan"],
      Mài: ["Mak"],
      Kē: ["Co", "Cua", "Ga", "Kha", "Kho", "Ko", "Kua", "Ngo"],
      Xīn: ["Hsin"],
    },
    // Common surnames of Korea, Japan and Vietnam: real names, free and said plainly. Those that are a Chinese
    // surname's Korean or Vietnamese form are its aliases above (Kim is Jīn, Tran Chén).
    knownNames: [
      "Park", "Jung", "Nguyen", "Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura",
      "Kobayashi",
    ],
  },
  // Dec 25: candidates for the week of Jan 4. Dropped before building: countries by sheep and by cattle (Wikipedia has
  // no such list; the Sheep article's FAO 2021 box is a top 10), IKEA stores by country (no table: the IKEA article
  // writes "Current stores" inside its first-openings timeline, several countries to a cell, each count cited on its
  // own with no common date, and #10 Japan leads #11 the Netherlands by one store) and hotel companies by rooms (the
  // rooms ranking on List of chained-brand hotels is a top 10 with no date; its full table's counts are of other
  // years: Jin Jiang 1,439,756 rooms in the ranking, 235,500 in the table).
  {
    id: "constellations",
    // Free play, not a daily (list judge, Dec 25: casual 2, the zodiac costs a life almost every time).
    category: "Science",
    title: "Largest constellations",
    noun: "constellations",
    prompt: "Name the 10 largest constellations, by how much of the sky they cover (of the IAU's 88)",
    page: "IAU designated constellations by solid angle",
    // The IAU's 88, by the area inside their official boundaries (square degrees of the whole sky's 41,253). #10
    // Aquarius (979.854) leads #11 Ophiuchus (948.340) by 31.5; Leo (#12, 946.964) is next.
    tables: [0],
    name: "Constellation",
    value: "sq. deg.",
    // Ranked by square degrees, shown as the table's share of the whole sky ("3.16%"), which reads at a glance.
    shownCol: 5,
    shownAs: /^(\d+\.\d+%)$/,
    metric: "Share of the whole sky",
    unit: " sq. deg.",
    dataAsOf: "the IAU boundaries (1930)",
    fullPool: "all 88 constellations the IAU recognizes",
    // English names the IAU list or the article gives ("great bear", "water-bearer", "sea monster", "serpent-bearer")
    // and the zodiac's usual spellings. Not the one-word meanings that are plain words ("dragon", "whale", "lion").
    aliases: {
      // "Commonly represented as a water snake" (Hydra's article); Hydrus is the lesser one.
      Hydra: ["Water Snake"],
      "Ursa Major": ["Great Bear"],
      "Ursa Minor": ["Little Bear", "Lesser Bear"],
      Cetus: ["Sea Monster"],
      // "Its name is Latin for "water-carrier"" (Aquarius's article).
      Aquarius: ["Water Bearer", "Water-bearer", "Water Carrier", "Water-carrier"],
      Ophiuchus: ["Serpent Bearer", "Serpent-bearer"],
      Pegasus: ["Winged Horse"],
      Eridanus: ["River Eridanus"],
      Hydrus: ["Lesser Water Snake"],
      Scorpius: ["Scorpio"],
      Capricornus: ["Capricorn", "Sea Goat", "Sea-goat"],
      "Canis Major": ["Great Dog", "Greater Dog"],
      "Canis Minor": ["Little Dog", "Lesser Dog"],
      Crux: ["Southern Cross"],
      "Corona Borealis": ["Northern Crown"],
      "Corona Australis": ["Southern Crown"],
      "Piscis Austrinus": ["Southern Fish"],
      "Triangulum Australe": ["Southern Triangle"],
    },
    // Redirects that name a star, a meteor shower, an asterism or a plain word ("Virgin"), not the constellation.
    junkAliases: [
      "Virgin", "Hydrae", "Great and Little Bear", "Delaware Diamond", "TYC 3429-697-1", "DH Ursae Majoris",
      "Alpha Ursae Majorids", "Alpha Ursa Majorids", "AA Ceti", "Keystone", "Nu Eridanids", "Omicron Eridanids",
      "USNOA2 0750-21400328",
    ],
    // Asterisms (star patterns inside or across constellations) and other sky objects players name: real names, free
    // and said plainly, never their constellation. The Big Dipper is part of Ursa Major, not Ursa Major.
    knownNames: [
      "Big Dipper", "Plough", "The Plough", "Little Dipper", "Orion's Belt", "Summer Triangle", "Winter Triangle",
      "Great Square of Pegasus", "Pleiades", "Seven Sisters", "Hyades", "Milky Way", "Andromeda Galaxy",
    ],
  },
  {
    id: "diplomatic-missions",
    debut: true,
    category: "Culture",
    title: "Countries with the most diplomatic posts",
    noun: "countries",
    prompt: "Name the 10 countries with the most diplomatic posts abroad: embassies, consulates and missions (Lowy Institute, 2024)",
    page: "List of countries by number of diplomatic missions",
    // The Lowy Institute's Global Diplomacy Index 2024: every embassy, high commission, consulate, permanent mission
    // and other representation each country runs abroad. The index ranks some 65 countries (mostly the G20, Europe and
    // Asia), and the page lists those and the EU. #10 Brazil (208) leads #11 Italy (206) by 2; the UK and Germany
    // share 225 (#7, #8, the table's order).
    tables: [0],
    name: "Country",
    value: "Total number of posts",
    metric: "Diplomatic posts abroad (2024)",
    dataAsOf: "2024",
    universe: "countries",
    // A country the index leaves out (Egypt, Iran, Nigeria, Cuba) has no count: free, said plainly, not a life with
    // "outside the top 65". The EU is no country.
    universeNamesOnly: true,
    skip: ["European Union", ...DEPENDENCIES],
  },
  {
    id: "us-cities-1900",
    debut: true,
    category: "Culture",
    title: "Largest US cities in 1900",
    noun: "cities",
    placesIn: "United States",
    prompt: "Name the 10 most populous cities in the United States in 1900 (census)",
    page: "1900 United States census",
    // The census's top 100 (the page's City rankings). Brooklyn had joined New York City in 1898, so it is in New
    // York's 3,437,202 and has no row: free. Los Angeles was #36 (102,479), Houston #85, Dallas #88; Phoenix, Miami
    // and Las Vegas aren't in the 100: free, as known names. #10 Cincinnati (325,902) leads #11 Pittsburgh (321,616)
    // by 4,286; New Orleans (#12, 287,104) is next.
    tables: [1],
    name: "City",
    value: "Population",
    metric: "Population (1900 census)",
    dataAsOf: "1900",
    // Two names are two cities each: Kansas City (#22 Missouri, #76 Kansas) and Portland (#42 Oregon, #78 Maine).
    // Each is an answer with its state in brackets (`commaTags`); "kansas city" and "portland" offer both.
    commaTags: true,
    // Both Wikipedia pages have 391,768, a typo (list judge, Dec 25): the Census Bureau table they cite (Population of
    // the 100 Largest Cities and Other Urban Places in the United States: 1790 to 1990) and Cleveland's own article
    // give 381,768, 46.1% up on 1890's 261,353. Still #7 (Baltimore 508,957, Buffalo 352,387).
    overrides: {
      Cleveland: {
        value: "381,768",
        source: "Cleveland's article, population table: \"1900 381,768\" (the Census Bureau's 1790 to 1990 table, the census pages' own source)",
      },
    },
    // Names the auditor typed that read as no answer (Dec 25): the District itself (the census counts Washington as
    // the District of Columbia), New York's nickname Gotham (its article's infobox), and St. Louis's old spelling,
    // which its redirects give ("St. Lewis, Missouri"). Not Chicago's "the Chi": normalize() drops the "the", so it
    // would make bare "chi" (a Greek letter) Chicago.
    aliases: {
      Washington: ["District of Columbia"],
      "New York": ["Gotham"],
      "St. Louis": ["Saint Lewis", "St. Lewis"],
    },
    // us-cities' junk, and redirects naming a railway, an office, a group, a song, a person, residents, a district,
    // a metro area or a description, not the city.
    junkAliases: [
      "Monroe May Elementary", "Monroe may", "San diego beaches", "Fort Worth United Soccer Club", "Sister Cities Chicago",
      "Land of smelly onions", "Houstonians", "New York Shitty", "United States largest city", "Urban Chicago",
      "Chicagoland urban area", "Philadelphia Commuter Rail", "Philadelphia Regional Rail", "Philadelphia Suburban Rail",
      "Philadelphia City Controller", "Philadelphia Artists Equity", "Baltimoreans", "Baltimore DOT", "Ballermore, Murderland",
      "Ballamore, Murderland", "Ballermore, Murdaland", "Ballamore, Murdaland", "Druid, Maryland", "Druid, MD",
      "East Baltimore, Maryland", "Protestant immigration to Baltimore", "Muslim immigration to Baltimore",
      "Evangelical Protestant immigration to Baltimore", "Evangelical immigration to Baltimore",
      "Mainline Protestant immigration to Baltimore", "Mainline immigration to Baltimore",
      "Black Protestant immigration to Baltimore", "African Protestant immigration to Baltimore", "Poznan, Ohio",
      "Buffalonian", "Downtown Buffalo, New York", "Ice boom", "San francisco radio stations", "San Franciscan",
      "San Franciscans", "Cincinnati Rap", "Cincinnati sister cities", "Mathias Denman", "Don't Trash the 'Nati",
      // A building, an area and a school among ranks 11+ (list judge, Dec 25): each cost a life if typed.
      "The Vogue", "Greenfield Estates", "Denver East",
    ],
  },
  {
    id: "potato-countries",
    debut: true,
    category: "Oddball",
    title: "Countries that grow the most potatoes",
    noun: "countries",
    prompt: "Name the 10 countries that grow the most potatoes (FAO, 2022)",
    page: "List of countries by potato production",
    // FAOSTAT's 2022 harvest as FAO now gives it. The page's column is a May 2024 pull, and FAO has since revised
    // 2022: about 80 of its 156 rows differ from FAO's current release (Egypt 6,155,467 t then, 7,210,464 now;
    // Ethiopia 1.29 to 4.19 million; Kazakhstan 4.08 to 2.20 million), while 2016 to 2021 mostly match it to the
    // tonne (list judge, Dec 25). So every row takes FAO's current 2022 figure, as Our World in Data mirrors it
    // (potato-production, FAO 2025 release, updated Nov 23, 2026), cut to whole tonnes. #10 Egypt (7,210,464 t) leads
    // #11 the Netherlands (6,915,900 t) by 295,000 t; Canada (#12, 6,275,106 t) is next. FAO's 2024 figures have the
    // same ten (#11 Turkey).
    tables: [0],
    name: "Country",
    value: "2022",
    metric: "Potatoes harvested (2022)",
    unit: " tonnes",
    dataAsOf: "2022",
    overrides: {
      ...faoFigures("FAOSTAT 2022, potatoes, production (Our World in Data, potato-production, FAO 2025 release)", {
        China: "92,299,000", Russia: "18,887,678", "United States": "18,236,860", Canada: "6,275,106",
        Egypt: "7,210,464", Peru: "6,047,211", "United Kingdom": "5,062,283", Algeria: "4,321,830",
        Kazakhstan: "2,204,735", Brazil: "3,926,076", Belarus: "3,858,797", Iran: "2,599,088",
        "South Africa": "2,532,217", Argentina: "2,259,131", Japan: "2,283,000", Mexico: "1,878,976",
        Kenya: "1,831,809", Malawi: "1,442,661", Ethiopia: "4,186,455", Nigeria: "1,227,512", Australia: "1,462,066",
        Tanzania: "431,000", Tajikistan: "1,094,400", Lebanon: "831,109", "South Korea": "480,601",
        Guatemala: "643,343", Finland: "533,290", "North Korea": "536,177", Sudan: "520,065", Israel: "488,221",
        Venezuela: "528,712", "New Zealand": "428,404", Myanmar: "439,120", Switzerland: "382,029",
        Cameroon: "372,336", Burundi: "423,241", Armenia: "351,392", Yemen: "315,927", Libya: "330,403",
        "Bosnia and Herzegovina": "286,372", Niger: "359,139", Madagascar: "251,258", Uganda: "434,000",
        Jordan: "144,764", Moldova: "171,799", Lesotho: "133,101", Cyprus: "85,160", Mozambique: "495,839",
        Palestine: "82,000", Taiwan: "61,428", Uruguay: "91,000", Chad: "35,617", Kuwait: "14,781", Haiti: "35,039",
        Bhutan: "31,145", "Burkina Faso": "34,185", Panama: "26,975", Honduras: "27,071", Montenegro: "33,357",
        Mauritius: "16,518", Namibia: "14,518", Zimbabwe: "534,543", Eswatini: "8,576", "El Salvador": "7,727",
        Paraguay: "1,259", Laos: "300", Comoros: "3,494", Botswana: "3,393", Mauritania: "2,394",
        "United Arab Emirates": "1,291", "Central African Republic": "1,393",
        "Papua New Guinea": "1,267", "East Timor": "1,042", Qatar: "466", Eritrea: "58",
        Bahrain: "110", "Democratic Republic of the Congo": "105,457", "Republic of the Congo": "7,129",
      }),
      // The page's 520,000 t (55,000 t for 2021) is no FAO figure: FAO publishes no potato series for Malaysia.
      Malaysia: { value: "–", source: "FAOSTAT has no potato series for Malaysia (Our World in Data, potato-production)" },
    },
    // Fiji's row has no figure since 2019 (44 t then), FAO's either, and Malaysia has none from FAO: said so, not
    // ranked. Vanuatu, which the table leaves out, grew 3 t in FAO's 2022 figures. Any other country the table
    // doesn't list grew none FAO recorded.
    notes: { Fiji: "none recorded since 2019 (44 tonnes)", Malaysia: "no FAO figure", Vanuatu: "3 tonnes (FAO)" },
    unlistedValue: "none recorded",
    skip: ["World", ...DEPENDENCIES],
    universe: "countries",
  },
  {
    id: "fish-countries",
    debut: true,
    category: "Business",
    title: "Countries that catch the most fish",
    noun: "countries",
    prompt: "Name the 10 countries that catch the most wild fish and seafood (FAO, 2023; not fish farming)",
    page: "Fishing industry by country",
    // FAO's 2023 figures (World Food and Agriculture Statistical Yearbook 2025), capture only: fish, crustaceans and
    // molluscs caught in the wild, not farmed. In thousands of tonnes in the table, shown in tonnes ("2,144,900"), as
    // millions would show #10 and #11 both as 2.1. #10 Chile (2,144,900 t) leads #11 Bangladesh (2,062,700 t) by
    // 82,200 t; Mexico (#12) is next.
    tables: [0],
    name: "Country",
    value: "Capture",
    metric: "Wild catch (2023)",
    scale: 0.001,
    unit: " tonnes",
    dataAsOf: "2023",
    // A row with "–" caught none FAO recorded. Kyrgyzstan's 0.0 thousand is under 50 t: "0 tonnes (under 50)".
    unlistedValue: "none recorded",
    notes: { Kyrgyzstan: "under 50" },
    // Countries the table leaves out that do fish (Taiwan, Gaza's fishermen): no figure, so free rather than
    // "none recorded".
    skip: ["World total (2023)", "Taiwan", "Palestine", "Kosovo", ...DEPENDENCIES],
    // The colony's name reaches Indonesia, as Burma and Ceylon reach theirs; it offered the Netherlands (#47), which
    // cost a life (audit, Dec 25).
    aliases: { Indonesia: ["Dutch East Indies"] },
    universe: "countries",
  },
  {
    id: "india-states",
    // Free play, not a daily (list judge, Dec 25).
    category: "Geography",
    title: "Most populous states of India",
    noun: "states and union territories",
    prompt: "Name the 10 most populous states and union territories of India (2011 census, in today's borders)",
    page: "List of states and union territories of India by population",
    // The 2011 census, the last India has held, by today's states (Andhra Pradesh without Telangana, which split off in
    // 2014). Not the table's 2024 column: UIDAI figures that disagree with its 2023 one by half for Puducherry and for
    // Dadra and Nagar Haveli and Daman and Diu. #10 Andhra Pradesh (49,577,103) leads #11 Odisha (41,974,219) by 7.6
    // million; Telangana (#12, 35,003,674) is next.
    tables: [0],
    name: "State or Union Territory",
    value: "2011 Census",
    metric: "Population (2011 census)",
    dataAsOf: "2011",
    skip: ["India", "Total"],
    // Ranks 11+ have no redirects in the cache: their old official names, from their articles ("Orissa" redirects
    // to Odisha; Uttaranchal "the official name until 2007"; Puducherry "formerly known as Pondicherry"), and Delhi's
    // name in the table's own text.
    aliases: {
      Odisha: ["Orissa"],
      Uttarakhand: ["Uttaranchal"],
      Puducherry: ["Pondicherry"],
      Delhi: ["National Capital Territory of Delhi", "NCT of Delhi"],
    },
    // Not names of a state: a song form, town grades, a legislature, religious groups, and "ad", a plain word.
    // "UP" and "MP" stay, the way Indians write the two states.
    junkAliases: [
      "Koli Geet", "Special Grade Municipalities", "Selection Grade Municipalities", "Special Grade Municipalitie",
      "Selection Grade Municipalitie", "West Bengal Legislature", "Gujarati Hindus", "Gujarati Hindu", "Telugu Hindu",
      "Telugu Hindus", "AD",
      // Parts of a state, not names for it (list judge, Dec 25).
      "Eastern Madhya Pradesh", "Gujarat Division", "Western Gujarat", "Eastern Gujarat", "East Gujarat", "West Gujarat",
      "Western Rajasthan", "West Rajasthan", "Eastern Rajasthan", "East Rajasthan", "South Rajasthan",
      "Southern Rajasthan", "North Rajasthan", "Northern Rajasthan", "Western Bengal",
    ],
  },
  // Jan 1: candidates for the week of Jan 11. Dropped before building: airlines by passengers (List of largest
  // airlines ranks airline groups, not airlines, in a top 10 with no #11 and "Sources: citation needed"; it leaves out
  // China Southern, Air China and China Eastern, which carried 140.6 to 164.7 million in 2024 by List of largest
  // airlines in Asia, more than its #6 Lufthansa Group's 131 million, and the regional pages count passengers
  // differently: Southwest 140 million there, 175.5 million on the North American page) and the oldest universities
  // (List of oldest universities in continuous operation gives founding years as ranges and "originally" dates, not in
  // year order: Coimbra's 1290 above Valladolid's 1241, Siena "1357 (originally 1246-1252)" at #11).
  {
    id: "americas-population",
    category: "Geography",
    title: "Most populous countries in the Americas",
    noun: "countries",
    prompt: "Name the 10 most populous countries in the Americas (North, Central and South America and the Caribbean)",
    page: "List of countries by population (United Nations)",
    // The UN's estimates for 1 July 2023 (World Population Prospects, 2024 revision), the rows the table puts in the
    // Americas. Guatemala (#10, 18,124,838) leads Ecuador (#11, 17,980,083) by 144,755; Bolivia (#12) is next. The
    // territories the table lists rank among the countries, as on europe-population (Puerto Rico #23).
    tables: [0],
    name: "Country or territory",
    value: "Population (1 July 2023)",
    metric: "Population (UN, mid-2023)",
    dataAsOf: "2023 (UN World Population Prospects 2024)",
    where: { col: "UN continental region", match: /^Americas$/ },
    universe: "countries",
    region: "the Americas",
    // The islands the UN counts as one row (the universe's "Bonaire" would be an answer of its own, with no figure),
    // and short and former names of ranks 11+, which get no redirects.
    aliases: {
      "Caribbean Netherlands": ["Bonaire", "Bonaire, Sint Eustatius and Saba", "BES islands"],
      "Falkland Islands": ["Falklands", "Malvinas", "Islas Malvinas"],
      Guyana: ["British Guiana"],
      Suriname: ["Dutch Guiana"],
      "U.S. Virgin Islands": ["USVI"],
      "British Virgin Islands": ["BVI"],
      "Turks and Caicos Islands": ["Turks and Caicos"],
    },
  },
  {
    id: "spain-cities",
    debut: true,
    category: "Geography",
    title: "Largest cities in Spain",
    noun: "cities",
    placesIn: "Spain",
    prompt: "Name the 10 most populous cities in Spain (the municipality itself, 2025 figures)",
    page: "List of cities in Spain by population",
    // The 100 most populous municipalities, by INE's annual census for 1 January 2025. Alicante (#10, 365,586) leads
    // Bilbao (#11, 350,975) by 14,611; Córdoba (#12) is next. Zaragoza (#4, 699,007) is ahead of Seville (#5, 688,714).
    tables: [0],
    name: "Municipality",
    value: "Population",
    metric: "Population (1 January 2025)",
    dataAsOf: "1 January 2025 (INE)",
    // Spain's cities are answers; Lisbon or Buenos Aires costs a life as "Lisbon isn't in Spain.". The world's big
    // cities and capitals, not CITIES' national tables (US, India, China, Brazil, Canada): the US and Canadian ones
    // link most cities as "City, State", a page read each for the namesake check, all for cities far from Spain.
    region: "Spain",
    universe: "capitals",
    also: [
      { page: "List of largest cities", tables: [0], name: "City" },
      { page: "List of national capitals by population", tables: [0], name: "Capital" },
      { page: "List of European cities by population within city limits", tables: [0], name: "City" },
      { page: "List of cities by international visitors", tables: [0, 1, 2, 3], name: "City" },
    ],
    // Chile's capital: on a list of Spain's cities "santiago" means Santiago de Compostela, not a life. Likewise
    // "victoria" is Vitoria-Gasteiz (an alias below), not a Victoria elsewhere saying "Victoria isn't in Spain." (list
    // judge, Jan 1).
    skip: ["Santiago", "Victoria", "City of Victoria"],
    // The names people use. The table links "Las Palmas de Gran Canaria", a redirect with no redirects of its own.
    rename: { "Las Palmas de Gran Canaria": "Las Palmas", "Elche/Elx": "Elche", "Donostia/San Sebastián": "San Sebastián" },
    articles: { "Las Palmas": "Las Palmas" },
    // Ranks 11+ get no redirects: their names in Spanish, Catalan, Basque, Galician and English, and the short forms
    // of the long ones.
    aliases: {
      Seville: ["Sevilla"],
      Zaragoza: ["Saragossa"],
      "Las Palmas": ["Las Palmas de Gran Canaria", "Las Palmas de Gran Canarias"],
      Alicante: ["Alacant"],
      Bilbao: ["Bilbo"],
      Córdoba: ["Cordova"],
      "L'Hospitalet de Llobregat": ["L'Hospitalet", "Hospitalet", "Hospitalet de Llobregat"],
      Gijón: ["Xixón"],
      "Vitoria-Gasteiz": ["Vitoria", "Gasteiz", "Victoria"],
      "A Coruña": ["La Coruña", "Coruña", "Corunna"],
      Elche: ["Elx"],
      Terrassa: ["Tarrasa"],
      Oviedo: ["Uviéu"],
      "Jerez de la Frontera": ["Jerez"],
      "Santa Cruz de Tenerife": ["Santa Cruz"],
      Pamplona: ["Iruña", "Iruñea"],
      "Alcalá de Henares": ["Alcalá"],
      "San Sebastián": ["Donostia", "Donostia-San Sebastián"],
      "Castellón de la Plana": ["Castellón", "Castelló", "Castelló de la Plana"],
      "San Cristóbal de La Laguna": ["La Laguna"],
      Lleida: ["Lérida"],
      "Torrejón de Ardoz": ["Torrejón"],
      "Santa Coloma de Gramenet": ["Santa Coloma"],
      Girona: ["Gerona"],
      Ourense: ["Orense"],
      "Rivas-Vaciamadrid": ["Rivas"],
      Barakaldo: ["Baracaldo"],
      "Santiago de Compostela": ["Santiago", "Compostela"],
      "Las Rozas de Madrid": ["Las Rozas"],
      "Sant Cugat del Vallès": ["Sant Cugat", "San Cugat del Vallés"],
      "San Sebastián de los Reyes": ["Sanse"],
      "Cornellà de Llobregat": ["Cornellà"],
      Torrent: ["Torrente"],
      "Chiclana de la Frontera": ["Chiclana"],
      "El Puerto de Santa María": ["El Puerto", "Puerto de Santa María"],
      "Pozuelo de Alarcón": ["Pozuelo"],
      "Talavera de la Reina": ["Talavera"],
      "Sant Boi de Llobregat": ["Sant Boi"],
      "Roquetas de Mar": ["Roquetas"],
    },
    // Redirects that name a district, a club, a company, a building, the people, or describe the city; San
    // Sebastián de los Reyes' short form, which is San Sebastián's name; and "Guadalajara, Spain": known to the lexicon,
    // it put europe-cities' Guadalajara (Mexico's, elsewhere) in the box for "guadalajara, spain" (matcher `kindLead`).
    junkAliases: [
      "Guadalajara, Spain", "Immigration to Madrid", "Madrileña", "Madrileño", "Madrilenian", "Capital of Spain", "Madrid capital", "Barcelonan",
      "Capital of Catalonia", "Second city of Spain", "Club de Tenis Valencia", "Ruzafa", "Russafa", "Sevillian", "Sevici",
      "Sevillanos", "Sevillano", "Sevillan", "Pedregalego", "Empresa Malagueña de Transportes", "Malaga capital",
      "Malaga Institute of Technology", "Ayuntamiento de Málaga", "Banys Àrabs", "San Sebastián",
      // Las Palmas' bus company (list judge, Jan 1).
      "Guaguas Municipales",
    ],
    // Famous towns under the table's 78,787, islands, coasts, and the regions by their own names: real names, free.
    knownNames: [
      "Segovia", "Ávila", "Cuenca", "Ronda", "Sitges", "Ibiza", "Eivissa", "Benidorm", "Figueres", "Nerja", "Tarifa",
      "Teruel", "Soria", "Zamora", "Palencia", "Huesca", "Mérida", "Úbeda", "Baeza", "Cadaqués", "Lloret de Mar",
      "Salou", "Peñíscola", "Altea", "Jávea", "Xàbia", "Dénia", "Calpe", "Calp", "Torremolinos", "Magaluf", "Sóller",
      "Mahón", "Maó", "Ciutadella", "Guernica", "Gernika", "Aranjuez", "El Escorial", "Puerto Banús", "Tenerife",
      "Gran Canaria", "Lanzarote", "Fuerteventura", "La Gomera", "El Hierro", "Mallorca", "Majorca", "Menorca",
      "Minorca", "Formentera", "Costa del Sol", "Costa Brava", "Costa Blanca", "Andalucía", "Cataluña", "Catalunya",
      "Euskadi", "País Vasco", "Comunidad Valenciana", "Comunitat Valenciana", "Castilla y León", "Aragón", "Navarra",
      "Illes Balears", "Islas Baleares", "Islas Canarias", "Comunidad de Madrid", "Región de Murcia", "Castile",
      "Castilla",
    ],
  },
  {
    id: "universe-elements",
    debut: true,
    category: "Science",
    title: "Most common elements in the Milky Way",
    noun: "elements",
    prompt: "Name the 10 chemical elements that make up the most of our galaxy, the Milky Way (by mass)",
    page: "Abundance of the chemical elements",
    // The page's table of the ten most common elements in the Milky Way by mass, estimated spectroscopically (Ken
    // Croswell, Alchemy of the Heavens, 1996): hydrogen 73.97% and helium 24.02%, then oxygen, carbon, neon, iron,
    // nitrogen, silicon, magnesium and sulfur (#10, 0.044%). It stops at ten, and no other table measures the galaxy:
    // every other element is an answer with no figure.
    tables: [0],
    name: "Element",
    value: "Mass fraction",
    metric: "Share of the Milky Way by mass",
    unit: "%",
    dataAsOf: "1996 (Croswell, Alchemy of the Heavens)",
    also: [{ page: "List of chemical elements", tables: [0], name: 2, aliasCols: [1] }],
    noFigures: "the source gives the ten most common only; the page's other tables measure the Solar System's isotopes",
    aliases: withSymbols({
      Sulfur: ["Sulphur"],
      Phosphorus: ["Phosphorous"],
      Aluminium: ["Aluminum"],
      Caesium: ["Cesium"],
    }),
    // Symbols that are words, and redirects that are no name for the element: uses, compounds, forms, codes, formulas
    // and phrases (as on body-elements).
    junkAliases: [
      ...WORD_SYMBOLS, "Compressed Gaseous Hydrogen", "E949", "Hydrogen position in periodic table", "Dihydro",
      "Hydrogen, 1H", "Hydrogen applications", "Hydrogen uses", "E939", "Solid Helium", "Balloon grade helium",
      "Superfluid helium", "Inhaling Helium", "ATC code V03AN03", "ATCvet code QV03AN03", "Helium shortage", "Helium voice",
      "Helium speech", "2He", "Helium applications", "Helium uses", "E948", "Active oxygen", "Oxygen rings", "Pure oxygen",
      "ATC code V03AN01", "ATCvet code QV03AN01", "Oxygen partial pressure", "Oxygen, 8O", "Medical oxygen",
      "Oxygen applications", "Oxygen uses", "O=O", "Carbonous", "Carbonic", "Carbon gas", "Carbon applications",
      "Carbon uses", "Solar neon", "Liquid neon", "10Ne", "Neon applications", "Neon uses", "Ferric compounds",
      "Iron production", "26Fe", "Iron manufacturing", "Iron uses", "Iron applications", "Steel and iron manufacturing",
      "Elements heavier than iron", "Heavier than iron", "Nitrogenous", "E941", "Industrial nitrogen", "ATC code V03AN04",
      "ATCvet code QV03AN04", "S2 2S2 2P3", "Nitrogenation", "N≡N", "Organic nitrogen", "Nitrogenous compound",
      "Atmospheric nitrogen", "Diazyne", "Polynitrogen", "Nitrogen applications", "Nitrogen uses", "Zillifone",
      "Silicon crystalization", "Metallurgical grade silicon", "Semiconducting silicon", "Refined silicon",
      "Biological silicon", "Silicon production", "Silicon Age", "Silicon alloys", "14Si", "Silicon applications",
      "Silicon uses", "Magnesium ribbon", "Mg2+", "Magnesium salts", "12Mg", "Magnesium processing",
      "Magnesium applications", "Magnesium uses", "Mg II", "Sulfuric", "Sulfur-bearing", "Sulfurous compound",
      "Sulphurous", "Sulphuric", "Sulfurous", "Liquid sulphur", "Wettable sulphur", "Native sulfur", "ATC code D10AB02",
      "ATCvet code QD10AB02", "Beta-sulphur", "Beta-sulfur", "Purified sulfur", "Precipitated sulfur", "Colloidal sulfur",
      "Sublimed sulfur", "Sulfur soap", "Sulfur mining", "Sulfur applications", "Sulfur uses", "Sulphur applications",
      "Sulphur uses", "Burning sulphur",
    ],
  },
  // Jan 1, second round: more candidates for the week of Jan 11, from Science, Business, Culture and Food. Dropped
  // before building: the first countries to reach orbit on their own rocket (Timeline of first orbital launches by
  // country: 14 ranked rows, and its #10 is Italy by Vega, an ESA rocket launched from French Guiana, ten months
  // ahead of North Korea; the first satellites by country, on any rocket, is the better list), social platforms by
  // monthly users (List of social platforms with at least 100 million active users mixes 2023 to 2025 figures from
  // DataReportal estimates, company reports and Statista, and #9 LinkedIn's 930 million has no citation), programming
  // languages (TIOBE index has no ranking table; no page measures popularity in one), the largest recorded music
  // markets (IFPI's yearly top tens give no figures since 2018, and no #11), patents by country (List of countries by
  // patents: China, the US, Japan, South Korea, Germany, India, France, the UK, Switzerland, Italy, nine of them on
  // science-countries), R&D spending by country (the same big economies again), best-selling book series (Jack
  // Reacher ties four series at #10 on 200 million), the Fortune Global 500 by country (a top 10 with no #11), the
  // most livable and the most expensive cities (EIU and Mercer: top tens only) and best-selling girl groups (claimed
  // sales: 2NE1's 66 million above TLC and Destiny's Child). Later in the round: Apple Stores by country (Apple Store's
  // counts are uncited, its Ref column cites each country's latest opening, and the top ten is the big rich markets a
  // casual player names nine of), unicorn startups by country (List of unicorn startup companies: the text says CB
  // Insights, July 2024, the caption March 2026 counting former unicorns, a count CB Insights doesn't publish), the most
  // valuable startups (Tether at #3, Canva's October 2024 valuation at #10), the Global Financial Centres Index (a
  // composite rating a point apart: Zurich 749, San Francisco 748), coffeehouse chains (each count of its own date),
  // meat eaten per person (FAO's 2020 column, a pull FAO revises), electric cars by country (a 2023 table with Europe
  // and California as rows) and the Forbes Global 2000 by country (billionaire-countries' big economies again).
  {
    id: "first-satellites",
    // Free play, not a daily (list judge, Jan 1): the answers are the big countries anyone types, casual 9 of 10.
    category: "Science",
    title: "First countries with a satellite in orbit",
    noun: "countries",
    prompt: "Name the 10 countries that first had a satellite of their own in orbit (launched on any country's rocket)",
    page: "Timeline of first artificial satellites by country",
    // Each country's first satellite and its launch date, whoever's rocket carried it: Sputnik 1 (4 October 1957),
    // then the US, the UK, Canada, Italy, France, Australia, West Germany, Japan, and China (#10, Dong Fang Hong I,
    // 24 April 1970), four years ahead of the Netherlands (#11, 30 August 1974). The table is not in date order
    // everywhere (Tonga's 1981 row comes after Morocco's 2001): rows rank by their date.
    tables: [1],
    name: "Country",
    value: "Date (UTC)",
    dates: true,
    lowerIsBetter: true,
    metric: "First satellite in orbit",
    universe: "countries",
    // The timeline is of firsts it has a date for; a country it leaves out may have one it doesn't list, so naming one
    // is free rather than a miss that claims it has none.
    universeNamesOnly: true,
    // ESRO 2B, the ten member states' joint satellite (1968), is none of theirs alone: each has its own row. Russia's
    // row is the successor state's first (Kosmos 2175, 1992): "russia" is the Soviet Union's Sputnik (intent.ts).
    skip: ["10 European countries Belgium Denmark France Germany Italy Netherlands Spain Sweden Switzerland United Kingdom", "Russia"],
    // Satellites launched for someone else that became the country's later: the table dates them by their launch but
    // places them by when they changed hands, as their remarks say, and so does the list (judge, Jan 1: "Tonga is #16,
    // 21 February 1981 ... Tonga's from April 2002" contradicted itself). Both Philippine rows (Agila 1, bought in orbit
    // in 1996; Agila 2, 1997) take 1996. Taiwan shares ST-1 (25 August 1998, SingTel and Chunghwa Telecom), which the
    // table gives Singapore; joint firsts count for both elsewhere (Qatar, Bahrain, Armenia, Vatican City).
    overrides: {
      Tonga: { value: "April 2002", source: "the row's remark: transferred ownership to Tonga in April 2002" },
      Philippines: { value: "1996", source: "the row's remark: acquired while in orbit by Mabuhay in 1996" },
      Bermuda: { value: "April 2013", source: "the row's remark: transferred in April 2013 to Bermuda" },
      Taiwan: { value: "25 August 1998", source: "the Singapore-Taiwan row: ST-1, operated by SingTel and Chunghwa" },
    },
    notes: {
      Tonga: "launched in 1981 as an American satellite",
      Philippines: "launched in 1987 for Indonesia, bought in orbit",
      Bermuda: "launched in 2000 as an American satellite",
      Taiwan: "ST-1, shared with Singapore",
      Afghanistan: "leased to Afghanistan in January 2014",
    },
  },
  {
    id: "university-endowments",
    debut: true,
    category: "Culture",
    title: "US private universities with the biggest endowments",
    noun: "universities",
    prompt: "Name the 10 private US universities with the biggest endowments (fiscal 2025)",
    page: "List of colleges and universities in the United States by endowment",
    // The NACUBO-Commonfund study's market values at the end of fiscal 2025, the private institutions' table (89
    // rows, every one over $1 billion). Johns Hopkins (#10, $13.73 billion) leads Washington University in St. Louis
    // (#11, $13.30 billion); Duke (#12) is next. Notre Dame (#7) is ahead of Columbia (#8). The study of fiscal 2026
    // comes out in February 2027; the universities' own fiscal 2026 reports in their infoboxes already move Johns Hopkins
    // ($19.1 billion) above Columbia ($17.9 billion) and Northwestern ($17.3 billion).
    tables: [0],
    name: "Institution",
    value: "FY2025 endowment",
    metric: "Endowment (end of fiscal 2025)",
    unit: " billion",
    dataAsOf: "fiscal 2025 (NACUBO-Commonfund Study of Endowments)",
    // The public universities and systems have their own table: real names, free on a list of private ones (Michigan's
    // $21.2 billion would be a costly miss it isn't).
    knownOnly: [{ tables: [1], name: "Institution" }],
    // The public ones as people say them, free like the rest: "texas" offered Texas Christian (#34) to confirm.
    knownNames: [
      "University of Texas", "UT Austin", "Texas", "Texas A&M", "University of California", "UC Berkeley", "Berkeley",
      "UCLA", "UC San Diego", "UCSD", "UCSF", "University of Michigan", "Michigan", "UMich", "University of Virginia", "UVA",
      "Virginia", "Ohio State", "Penn State", "UNC", "UNC Chapel Hill", "North Carolina", "Chapel Hill", "Minnesota",
      "Pittsburgh", "Pitt", "Wisconsin", "Purdue", "Indiana University", "Georgia Tech", "University of Washington",
      "Rutgers", "University of Florida", "Florida", "University of Illinois", "Illinois", "Michigan State",
      "Texas Tech", "Virginia Tech", "Arizona State", "University of Arizona", "University of Georgia", "Georgia",
      "Clemson", "Auburn", "Alabama", "LSU", "Florida State", "Iowa", "Iowa State", "Kansas", "Oregon", "Colorado",
      "Utah", "Maryland", "Delaware", "Kentucky", "Tennessee", "Missouri", "Nebraska", "William & Mary",
      "College of William & Mary", "West Point", "Naval Academy", "Oxford", "University of Oxford", "Cambridge",
      "University of Cambridge", "McGill", "University of Toronto",
    ],
    // Names as people say them, not as the study files them.
    rename: {
      "The Trustees of Princeton University": "Princeton University",
      "The University of Pennsylvania": "University of Pennsylvania",
      "Columbia University in the City of New York": "Columbia University",
      "The George Washington University": "George Washington University",
      "The Rockefeller University": "Rockefeller University",
    },
    stripWords: [/^(the )?university of /i, /\s+(university|college)$/i],
    aliases: {
      "Harvard University": ["Harvard"],
      "Yale University": ["Yale"],
      "Stanford University": ["Stanford"],
      "Princeton University": ["Princeton"],
      "Massachusetts Institute of Technology": ["MIT", "M.I.T."],
      "University of Pennsylvania": ["UPenn", "Penn", "U Penn", "U of Penn"],
      "University of Notre Dame": ["Notre Dame", "ND"],
      "Columbia University": ["Columbia"],
      "Northwestern University": ["Northwestern"],
      "Johns Hopkins University": ["Johns Hopkins", "JHU", "Hopkins", "John Hopkins", "John Hopkins University"],
      // "st louis" is WashU as often as Saint Louis University (#48): both are offered (list judge, Jan 1).
      "Washington University in St. Louis": ["WashU", "Wash U", "WUSTL", "Washington University", "St. Louis", "Saint Louis"],
      "Saint Louis University": ["St. Louis", "St. Louis University", "SLU"],
      "University of Chicago": ["UChicago", "U Chicago"],
      "Vanderbilt University": ["Vandy"],
      "University of Southern California": ["USC"],
      "New York University": ["NYU"],
      "California Institute of Technology": ["Caltech", "Cal Tech"],
      "Carnegie Mellon University": ["CMU", "Carnegie Mellon"],
      "Boston University": ["BU"],
      "Boston College": ["BC"],
      "George Washington University": ["GWU", "George Washington"],
      "Southern Methodist University": ["SMU"],
      "Texas Christian University": ["TCU"],
      "Case Western Reserve University": ["Case Western"],
      "Rochester Institute of Technology": ["RIT"],
      // Short forms that are also words or places, as everyone says these universities' names.
      "Duke University": ["Duke"],
      "Rice University": ["Rice"],
      "Brown University": ["Brown"],
      "Georgetown University": ["Georgetown"],
      "Williams College": ["Williams"],
      "Tufts University": ["Tufts"],
    },
    // Redirects to the top ten that are departments, libraries, publications, clubs, radio shows, buildings, mottos,
    // nicknames for students and jokes; Princeton's old name, now another college's (The College of New Jersey);
    // London's King's College; and New York, the city.
    junkAliases: [
      "Kremlin on the Charles", "New College, Cambridge, Massachusetts", "Harvard Geographic Society",
      "New College, Cambridge, MA", "Harvard-Radcliffe TV", "Harvard University Concord Field Station", "The Harvard Gazette",
      "Harvard University Gazette", "Harvard Computation Laboratory", "Bulldog Productions", "Undergraduate Organizing Committee",
      "Yale Globalist", "Elis", "Yale Sustainability", "Yale College Democrats", "Yale Journal of Medicine & Law",
      "Yale Italian Poetry", "Yale model un", "Yale model united nations", "Ymun", "Yale MUN", "Yale College Council",
      "YaleNews", "Broad Recognition", "Yale psychology", "Yale Law & Technology", "Yale Law Tech", "Yale Law and Tech",
      "Whitney Humanities Center", "Whitney Humanities Center Fellowship", "Yale Bulletin & Calendar", "CancelYale",
      "Yale University Athletic Fields", "Stanford Marguerite Shuttle", "Stanford Roble Gym", "Stanford Marguerite",
      "Stanford Hymn", "Arrillaga Alumni Center", "Stanford University Computer Science", "Stanford Symphony Orchestra",
      "Sworakowski", "Stanford Challenge", "Stanford Marketing", "Stanford Magazine", "Gaieties", "Gaities",
      "Stanford Cardinal Red", "Old nass", "Cannon Green", "Dei sub numine viget", "Nabrzeski Library", "Princeton&Princetown",
      "Forrestal Research Center", "TigerTrends Magazine", "The Princeton Progressive", "The Princeton Progressive Nation",
      "The Tiger", "College of New Jersey", "College of New Jersy", "MIT people", "AgeLab", "MIT ranking and reputation",
      "MIT rankings and reputation", "Mit ranking", "MIT Rankings", "Ranking of mit", "Rankings of mit", "Rank of mit",
      "MIT Engineering Systems Division", "MIT Corporation", "MITES", "MITEI", "Course IV", "MIT Energy Initiative",
      "MIT Banjo Club", "Minority Introduction to Engineering and Science", "MIT DMSE", "MIT CAES",
      "MIT Center of Advanced Engineering Study", "Center of Advanced Engineering Study", "CAES", "DMSE",
      "Leges sine Moribus vanae", "UPenn Off The Beat", "University of Pennsylvania Libraries", "Yarnall Library of Theology",
      "University of Pennsylvania library", "Penn Libraries", "Penn Debate Society", "The Quaker", "Golden Domer",
      "Notre Dame Symphony Orchestra", "Notre Dame Magazine", "Notre Dame Club Coordination Council", "Grotto Network",
      "FaithND", "Club Coordination Council", "Notre Dame CCC", "University of Notre Dame Folk Choir", "CMUNNY",
      "John Jay Scholar", "John Jay Scholars", "University of Havana North", "Taiwan Focus", "Columbia lit journal",
      "Columbia journal", "Columbia literary journal", "World Leaders Forum", "Kellett Fellowship", "Kent Hall",
      "Columbia News", "Columbia University Forum", "Columbia Forum", "The Forum", "CUNYC",
      "The People’s University for Palestine", "Vichy University", "King's college", "WNUR-FM", "WNUR 89.3 FM",
      "Northwestern Debate Society", "WNUR Rock Show", "Weinberg College of Arts and Sciences", "Northwestern News Network",
      "Northwestern News Report", "NNN Sports Night", "WNUR Jazz Show", "WNUR", "WNUR Sports", "Purple Haze", "3 Seconds...",
      "Rutherford P. Haze", "Center for Language and Speech Processing", "CLSP", "Johns Hopkins Medical Institutions",
      "Johns Hopkins University Libraries", "John Hopkins Medicine", "The JHU Gazette",
      "Johns Hopkins University Bloomberg Center", "New York", "The Trustees of Princeton University",
      // American University's short form is a plain word (list judge, Jan 1).
      "American",
    ],
  },
  {
    id: "fortune500-states",
    debut: true,
    category: "Business",
    title: "US states with the most Fortune 500 companies",
    noun: "US states",
    prompt: "Name the 10 US states where the most Fortune 500 companies have their headquarters (2026 list)",
    page: "Fortune 500",
    // Fortune's 2026 list by headquarters state, every state with ten or more: Texas (57) took the lead back from
    // California (56), which led the 2025 list 58 to 54. Headquarters, not incorporation: Delaware is a miss.
    // Georgia (#10, 16) leads Connecticut, Massachusetts and New Jersey (#11, 15 each); Michigan (#14) is next.
    tables: [1],
    name: "State",
    value: "Companies",
    metric: "Fortune 500 companies based there (2026)",
    unit: " companies",
    dataAsOf: "2026 (Fortune 500)",
    universe: "us-states",
    skip: NOT_STATES,
    junkAliases: STATE_JUNK,
    // The table lists every state with ten or more: any other has fewer (Washington, home of Amazon and Microsoft).
    unlistedValue: "fewer than 10",
  },
  // Jan 1, third round: Today's lists for Tue Jan 12 and Fri Jan 15, and spares for the week of Jan 18 (Science,
  // Business, History, Politics or Geography beyond cities; not US-centric). The round before failed on "too easy":
  // top tens of the big famous countries anyone types. These want knowledge of the topic, with real surprises.
  // Dropped before building: exclusive economic zones (the ranking cites a 2017 map blog and disagrees with the page's
  // own country tables, Australia 8.5 or 8.1 million km²; the sourced table ranks "total maritime extent"), legislatures
  // by seats (the page is tagged out of date since 2023, India's lower house 824), women in parliament (a 20-row table,
  // #10 Andorra 46.4% over South Africa 46.35%, and too hard), arms exporters and importers (SIPRI top tens only), ship
  // registries (a top ten), remittances received (World Bank 2023 figures retrieved April 2024; Egypt's 2024 jump
  // would reach the top ten), foreign-exchange reserves (dates from October 2024 to November 2026, gold valued
  // differently), government debt to GDP (IMF 2026: Sudan, Singapore, Bahrain, Maldives and Libya in the top ten, a
  // casual player finds five), R&D as a share of GDP (the World Bank column has no Taiwan, the OECD one no
  // Switzerland), natural gas reserves (four sources disagree: the US 17.7 or 9.1 trillion m³), uranium reserves (2019),
  // lowest fertility rates (territories and Vatican City's 1.0 in the top ten) and the most populous countries in 1900
  // (empires with their colonies, and the big countries again).
  {
    id: "population-2100",
    debut: true,
    category: "Geography",
    title: "Most populous countries in 2100 (UN projection)",
    noun: "countries",
    prompt: "Name the 10 countries the UN projects will have the most people in 2100",
    page: "List of countries by future population (United Nations, medium fertility variant)",
    // World Population Prospects 2024, medium variant, for 2100. The page's table, titled "UN Forecast 2024", is mostly
    // the 2022 release (its citation was retrieved in December 2023): 19 of 222 rows matched WPP 2024, and China's row
    // mixed the two (list judge, Jan 1: Bangladesh, #10 in 2024, cost a life; Egypt, #11, scored). So every row takes
    // its 2100 figure from WPP 2024, as Our World in Data gives it (population-with-un-projections, updated July 12,
    // 2024; next update July 2027). India (1.51 billion) stays first, China falls to 633 million, Pakistan passes
    // Nigeria; Bangladesh (#10, 208,596,514) leads Egypt (#11, 201,895,187) by 6.7 million; Brazil (#12) is next.
    tables: [0],
    name: "Country (or dependent territory)",
    value: "2100",
    metric: "Projected population in 2100 (UN, medium variant)",
    dataAsOf: "2024 (UN World Population Prospects 2024, medium variant)",
    universe: "countries",
    // The table's regions and the world.
    skip: [
      "World", "Asia", "Africa", "Sub-Saharan Africa", "Central Asia and South Asia", "South Asia",
      "East Asia and Southeast Asia", "North Africa and Western Asia", "East Asia", "Southeast Asia",
      "Latin America and the Caribbean", "Europe", "North Africa", "Western Asia", "North America", "South America",
      "Central America", "Central Asia", "Oceania", "Caribbean", "Oceania (excluding Australia and New Zealand)",
      "Latin America",
      // Places the UN counts with another country or leaves out, uninhabited or nearly: with no figure they cost a
      // life as outside the ranking (validate.ts `figurelessCountries`). Ascension and Tristan da Cunha are in Saint
      // Helena's row.
      "Ascension Island", "Tristan da Cunha", "Antarctica", "Aland", "Bouvet Island", "Cocos (Keeling) Islands",
      "Christmas Island", "South Georgia and the South Sandwich Islands", "Heard Island and McDonald Islands",
      "British Indian Ocean Territory", "Norfolk Island", "Pitcairn Islands", "Svalbard and Jan Mayen",
      "French Southern Territories", "U.S. Minor Outlying Islands",
    ],
    rename: {
      "Republic of China": "Taiwan", Burma: "Myanmar", "Lao People's Democratic Republic": "Laos",
      "Republic of Moldova": "Moldova", "Saint Helena, Ascension and Tristan da Cunha": "Saint Helena",
    },
    // Every row's 2100 figure from the UN's current release, by the names the table gives.
    overrides: Object.fromEntries(
      Object.entries({
        Afghanistan: "130,216,736", Albania: "1,184,999", Algeria: "64,487,526", "American Samoa": "32,316",
        Andorra: "47,241", Angola: "150,045,577", Anguilla: "9,329", "Antigua and Barbuda": "67,996",
        Argentina: "38,255,992", Armenia: "1,692,198", Aruba: "75,189", Australia: "43,143,685", Austria: "7,399,337",
        Azerbaijan: "10,021,317", Bahamas: "384,960", Bangladesh: "208,596,514", Barbados: "194,711",
        Bahrain: "3,090,323", Belize: "447,380", Belarus: "4,350,961", Belgium: "11,060,849", Benin: "39,587,567",
        Bermuda: "35,691", Bolivia: "17,760,559", Bonaire: "27,880", Bulgaria: "3,531,199",
        "Bosnia and Herzegovina": "1,366,473", Botswana: "3,836,826", Brazil: "163,364,063",
        "British Virgin Islands": "27,912", Brunei: "464,806", "Burkina Faso": "49,854,237", Burundi: "37,873,955",
        Bhutan: "690,432", "United Kingdom": "74,305,411", Hungary: "7,460,740",
        "United States Virgin Islands": "61,981", Gabon: "6,903,323", Haiti: "15,151,089", Guyana: "888,954",
        Gambia: "5,703,045", Ghana: "67,547,749", Guadeloupe: "244,466", Guatemala: "25,912,090",
        "Guinea-Bissau": "4,665,487", Guinea: "32,007,045", Germany: "70,899,865", Guernsey: "52,923",
        Gibraltar: "49,281", Honduras: "17,029,975", Palestine: "11,482,182", Grenada: "73,906", Greenland: "37,248",
        Greece: "6,275,570", Georgia: "2,969,400", Guam: "205,505", Denmark: "5,863,205", Jersey: "99,818",
        Djibouti: "1,841,537", Dominica: "49,137", "Dominican Republic": "11,674,908", Egypt: "201,895,187",
        "Western Sahara": "831,294", Israel: "19,747,045", India: "1,505,251,749", Indonesia: "295,511,063",
        Jordan: "21,322,922", Iraq: "100,649,053", Iran: "80,045,296", Ireland: "5,286,118", Iceland: "362,584",
        Spain: "33,127,484", Italy: "35,376,820", "North Korea": "19,512,148", "Cape Verde": "416,947",
        Kazakhstan: "33,672,176", "Cayman Islands": "118,033", Cambodia: "22,738,860", Cameroon: "88,875,686",
        Canada: "53,612,233", Qatar: "7,272,258", Kenya: "104,195,498", Cyprus: "1,275,356", Kiribati: "222,652",
        "Hong Kong": "2,080,294", Macau: "331,174", China: "633,368,105", Colombia: "47,080,758",
        Comoros: "1,911,042", "Democratic Republic of the Congo": "430,709,450",
        "Republic of the Congo": "20,025,639", Kosovo: "1,094,725", "Costa Rica": "3,776,476",
        "Ivory Coast": "104,042,818", Cuba: "5,577,282", Kuwait: "9,602,012", Kyrgyzstan: "11,729,826",
        "Curaçao": "120,466", "Lao People's Democratic Republic": "9,256,282", Latvia: "925,371",
        Lesotho: "3,259,301", Liberia: "12,665,398", Lebanon: "7,192,594", Libya: "9,783,570", Lithuania: "1,208,673",
        Liechtenstein: "43,613", Luxembourg: "747,988", Mauritius: "581,719", Mauritania: "17,118,471",
        Madagascar: "85,341,145", Mayotte: "1,375,550", Malawi: "59,141,254", Malaysia: "44,026,124",
        Mali: "79,354,050", Maldives: "474,920", Malta: "359,935", Morocco: "37,884,372", Martinique: "209,810",
        "Marshall Islands": "23,826", Mexico: "130,248,835", Mozambique: "104,346,536",
        "Republic of Moldova": "1,487,721", Monaco: "47,509", Mongolia: "5,519,346", Montserrat: "2,799",
        Burma: "49,658,883", Namibia: "5,897,943", Nauru: "20,684", Nepal: "31,831,439", Niger: "90,819,273",
        Nigeria: "476,747,779", Netherlands: "17,507,514", Nicaragua: "8,611,726", Niue: "2,406",
        "New Zealand": "5,812,289", "New Caledonia": "337,224", Norway: "5,413,617",
        "United Arab Emirates": "26,134,296", Oman: "12,095,002", "Isle of Man": "58,077", "Cook Islands": "7,922",
        "Wallis and Futuna": "6,896", Pakistan: "511,000,613", Palau: "11,144", Panama: "5,904,928",
        "Papua New Guinea": "18,640,539", Paraguay: "9,047,993", Peru: "38,163,321", Poland: "19,329,843",
        Portugal: "8,753,989", "Puerto Rico": "995,622", "South Korea": "21,848,795", "Réunion": "852,215",
        Russia: "126,386,520", Rwanda: "32,779,350", Romania: "10,768,185", "United States": "421,278,889",
        "El Salvador": "5,073,225", Samoa: "383,564", "San Marino": "31,183", "São Tomé and Príncipe": "534,018",
        "Saint Lucia": "108,220", "Saudi Arabia": "71,006,695",
        "Saint Helena, Ascension and Tristan da Cunha": "2,654", "Saint Barthélemy": "9,252",
        "Saint Vincent and the Grenadines": "64,240", "Saint Martin": "20,028", "Vatican City": "1,363",
        "North Macedonia": "863,000", "Northern Mariana Islands": "41,633", Seychelles: "115,975",
        Senegal: "47,014,189", "Saint Kitts and Nevis": "30,258", "Saint Pierre and Miquelon": "2,032",
        Serbia: "3,701,503", Singapore: "4,163,015", "Sint Maarten": "42,299", Syria: "43,686,650",
        Slovakia: "3,427,219", Slovenia: "1,632,032", "Solomon Islands": "1,849,206", Somalia: "67,364,025",
        Sudan: "136,890,755", Suriname: "709,001", "Sierra Leone": "15,934,260", Tajikistan: "20,201,577",
        Thailand: "45,555,066", "Republic of China": "10,016,994", Tanzania: "262,834,719",
        "Timor-Leste": "1,972,927", Togo: "23,640,030", Tokelau: "4,385", Tonga: "117,879",
        "Trinidad and Tobago": "898,357", Tuvalu: "12,290", Tunisia: "10,652,235",
        "Turks and Caicos Islands": "38,687", Turkmenistan: "9,946,599", Turkey: "65,338,458", Uganda: "120,835,188",
        Uzbekistan: "74,350,004", Ukraine: "15,197,403", Uruguay: "2,245,889", "Faroe Islands": "63,272",
        "Federated States of Micronesia": "128,155", Fiji: "879,377", Philippines: "114,221,913",
        Finland: "4,601,057", "Falkland Islands": "2,266", France: "68,484,560", "French Guiana": "775,240",
        "French Polynesia": "186,869", Croatia: "2,141,436", "Central African Republic": "18,779,151",
        Chad: "69,546,606", Montenegro: "326,019", "Czech Republic": "8,228,074", Chile: "13,430,615",
        Switzerland: "9,126,130", Sweden: "11,366,899", "Sri Lanka": "21,249,404", Ecuador: "19,092,166",
        "Equatorial Guinea": "5,003,220", Eritrea: "8,444,383", Eswatini: "1,340,878", Estonia: "825,509",
        Ethiopia: "367,289,600", "South Africa": "94,314,443", "South Sudan": "23,840,778", Japan: "76,845,989",
        Jamaica: "1,066,769", Vanuatu: "875,476", Venezuela: "28,280,554", Vietnam: "91,705,113",
        Yemen: "110,035,631", Zambia: "64,473,919", Zimbabwe: "37,166,574",
      }).map(([name, value]) => [
        name,
        { value, source: "UN World Population Prospects 2024, medium variant, 2100 (Our World in Data, population-with-un-projections)" },
      ]),
    ),
  },
  {
    id: "diamond-countries",
    debut: true,
    category: "Business",
    title: "Countries that mine the most diamonds",
    noun: "countries",
    prompt: "Name the 10 countries that mined the most diamonds in 2024 (by carats)",
    page: "List of countries by diamond production",
    // The Kimberley Process's 2024 statistics, rough diamonds by carats: Russia (37.3 million), then Botswana, Angola,
    // Canada and DR Congo. Sierra Leone (#10, 573,983) leads Tanzania (#11, 373,679); Ghana (#12) is next. The table's
    // "USD per carat" column is not used (Namibia's 25.42 is its value over carats wrong by a factor of 16).
    tables: [0],
    name: "Country",
    value: "Carats",
    metric: "Rough diamonds mined (2024, carats)",
    unit: " carats",
    dataAsOf: "2024 (Kimberley Process)",
    universe: "countries",
    // The Kimberley Process covers every producer: a country it lists nothing for mined none it certified (Australia,
    // since the Argyle mine closed in 2020).
    unlistedValue: "none reported",
    skip: [
      "Antarctica", "Bouvet Island", "Heard Island and McDonald Islands", "French Southern Territories",
      "South Georgia and the South Sandwich Islands", "U.S. Minor Outlying Islands",
    ],
    // The two Congos by their full names: the table's "Congo" is the Republic, not the DR Congo (#5).
    rename: { "DR Congo": "Democratic Republic of the Congo", Congo: "Republic of the Congo" },
    // India's 419 carats and Venezuela's 800 come from the page's MineralsUK citation, which gives no year; the
    // Kimberley Process reports 0.00 for both in 2024 (list judge, Jan 1): none reported, as the rest of the column.
    overrides: {
      India: { value: "–", source: "Kimberley Process 2024: 0.00 carats (the row's figure is an undated MineralsUK one)" },
      Venezuela: { value: "–", source: "Kimberley Process 2024: 0.00 carats (the row's figure is an undated MineralsUK one)" },
    },
    // The player most likely to guess Australia knows Argyle: "Mining operations ceased in November 2020" (Argyle
    // diamond mine), after years as "the largest diamond producer in the world by volume". Shown in place of "none
    // reported".
    notes: { Australia: "none since the Argyle mine closed in 2020" },
  },
  {
    id: "oldest-populations",
    debut: true,
    category: "Geography",
    title: "Countries with the oldest populations (median age)",
    noun: "countries",
    prompt: "Name the 10 countries whose people have the highest median age (CIA estimates, 2024)",
    page: "List of countries by median age",
    // The CIA World Factbook's 2024 estimates, countries only: Monaco (56.9) and Japan (49.9) lead; San Marino (#10,
    // 46.1) leads South Korea, Latvia and Romania (#11, 45.5 each). Dependencies are free: Saint Pierre and Miquelon
    // (51.2), Saint Barthélemy, Hong Kong and Puerto Rico would sit in the top ten.
    tables: [0],
    name: "Country/Territory",
    value: "2024 median",
    metric: "Median age (2024 estimate)",
    unit: " years",
    dataAsOf: "2024 (CIA World Factbook estimates)",
    universe: "countries",
    // And the table's own names for two of them, and the EU's row. Vatican City has no figure on the table: it cost a
    // life as "outside the top 196" (list judge, Jan 1), as life-expectancy-countries leaves it out.
    skip: [
      ...DEPENDENCIES, "Saint Helena, Ascension, and Tristan da Cunha", "Cocos Islands", "European Union", "Vatican City",
    ],
  },
  {
    id: "least-dense-countries",
    // Free play, not a daily (list judge, Jan 1: casual about 5, too hard).
    category: "Geography",
    title: "Most sparsely populated countries",
    noun: "countries",
    prompt: "Name the 10 countries with the fewest people per km² of land",
    page: "List of countries and dependencies by population density",
    // population-density's page from the other end, countries only: Mongolia (2.2 people per km²), then Australia,
    // Namibia and Iceland. Mauritania (#10, 5.0) is ahead of Kazakhstan (#11, 7.6); Russia (#12, 8.6) is next.
    // Dependencies are free: Greenland (0.26), the Falklands, Svalbard and the uninhabited islands would fill the top.
    // The rows match the UN's 2024 estimates, except Russia's 2021 census; the caption is tagged "[as of?]".
    tables: [0],
    name: "Location",
    value: "Density",
    metric: "People per km² of land",
    unit: " per km²",
    dataAsOf: "2024, mostly UN estimates",
    lowerIsBetter: true,
    universe: "countries",
    // Dependencies and parts of countries by the table's own spellings, which DEPENDENCIES misses (list judge, Jan 1:
    // each cost a life; "land" offered Åland).
    skip: [
      ...DEPENDENCIES, "World", "Svalbard", "Jan Mayen", "French Southern and Antarctic Lands", "Saba", "Sint Eustatius",
      "United States Minor Outlying Islands", "Saint Helena, Ascension and Tristan da Cunha", "Åland", "Cocos Islands",
      "Easter Island", "Akrotiri and Dhekelia", "Saint Barthélemy",
    ],
    // Density cells the page didn't recompute (list judge, Jan 1): each is the row's own population over its land area,
    // Canada's on its article's land area (the row's 9,984,670 km² counts its lakes).
    overrides: {
      Namibia: { value: "3.7", source: "the row's 3,030,131 people over 823,290 km²" },
      Botswana: { value: "4.4", source: "the row's 2,521,139 people over 566,730 km²" },
      Canada: { value: "4.4", source: "the row's 39,742,430 people over 9,093,507 km² of land (Canada's article)" },
    },
    junkAliases: [
      "France–Monaco border", "Monaco–France border", "Fort-Hercule", "Monegasque culture", "Monegasque geography",
      "HUB in a Singapore context", "Vatican City culture", "Vatican City cuisine", "Vatican citizenship",
      // Holidays, a language, an anniversary and regions, not names of the top ten.
      "Suriname holidays", "Holidays Suriname", "Suriname holiday", "Holiday Suriname", "Surinamese holidays",
      "Surinamese English", "Botswana Independence", "Batswanan independence", "Mongolia Proper", "Mongol Proper",
      "Hmongolia", "Mrt.",
    ],
  },
  {
    id: "instant-noodles",
    // Free play, not a daily (list judge, Jan 1: casual 9 of 10); Oddball, a list of eating like tea and beer per capita.
    category: "Oddball",
    title: "Countries that eat the most instant noodles",
    noun: "countries",
    prompt: "Name the 10 countries that eat the most instant noodles (servings in 2025)",
    page: "Instant noodle",
    // The World Instant Noodles Association's global demand table, its 15 biggest markets, 2025 column: as WINA gives
    // it (Demand Rankings, published August 6, 2026, Vietnam revised October 7, 2026), to the ten million. China's
    // row is WINA's "China/Hong Kong". Nigeria (#10, 3.12 billion) leads Brazil (#11, 2.65 billion); Russia (#12) is
    // next. South Korea eats the most per person, but only ninth in all.
    tables: [0],
    name: "Country",
    value: "2025",
    metric: "Instant noodle servings eaten (2025)",
    unit: " billion servings",
    dataAsOf: "2025 (World Instant Noodles Association)",
    universe: "countries",
    // WINA counts Hong Kong with China: naming it is free, not a miss with no figure. So are places where nobody lives.
    skip: [
      "Hong Kong", "Antarctica", "Bouvet Island", "Heard Island and McDonald Islands", "French Southern Territories",
      "South Georgia and the South Sandwich Islands", "U.S. Minor Outlying Islands",
    ],
    noFigures: "WINA gives 54 markets a 2025 figure; every other country has none",
    // WINA lists Iran, with no 2025 figure ("difficulties in obtaining data").
    notes: { Iran: "no 2025 figure from WINA" },
    // A brand, free: "maruchan" offered Morocco to confirm (list judge, Jan 1).
    knownNames: ["Maruchan"],
    // Every other market WINA's table gives a 2025 figure for (Iran has none for 2025), as WINA gives it: a miss shows
    // its figure with no rank.
    cited: {
      Egypt: wina("1.29", 1287),
      Taiwan: wina("0.90", 902),
      Myanmar: wina("0.84", 839),
      "South Africa": wina("0.68", 676),
      "Saudi Arabia": wina("0.58", 581),
      Australia: wina("0.57", 569),
      "United Kingdom": wina("0.55", 546),
      Turkey: wina("0.49", 488),
      Germany: wina("0.46", 455),
      Cambodia: wina("0.45", 454),
      Bangladesh: wina("0.41", 411),
      Uzbekistan: wina("0.39", 390),
      Poland: wina("0.37", 373),
      Kazakhstan: wina("0.34", 340),
      Guatemala: wina("0.31", 312),
      Pakistan: wina("0.29", 287),
      "Sri Lanka": wina("0.23", 233),
      Canada: wina("0.20", 200),
      Peru: wina("0.18", 176),
      Kenya: wina("0.17", 167),
      Ethiopia: wina("0.16", 157),
      France: wina("0.15", 154),
      "New Zealand": wina("0.12", 115),
      Singapore: wina("0.11", 105),
      Spain: wina("0.10", 96),
      Netherlands: wina("0.09", 86),
      Sweden: wina("0.08", 75),
      Chile: wina("0.07", 73),
      Colombia: wina("0.07", 72),
      "Czech Republic": wina("0.07", 72),
      Serbia: wina("0.06", 60),
      Hungary: wina("0.06", 55),
      Italy: wina("0.05", 53),
      Argentina: wina("0.04", 40),
      Denmark: wina("0.04", 35),
      Belgium: wina("0.03", 26),
      Finland: wina("0.02", 20),
      "Costa Rica": wina("0.02", 16),
      Switzerland: wina("0.02", 15),
    },
  },
];

/** A table's figures replaced from one source, by the name the table gives (`overrides`). */
function faoFigures(source: string, values: Record<string, string>): Record<string, { value: string; source: string }> {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { value, source }]));
}

/**
 * A 2025 figure from the World Instant Noodles Association's Demand Rankings (published August 6, 2026), for a market
 * the page's table leaves out (`cited`): shown in billions as the table writes them, from WINA's millions.
 */
function wina(billions: string, millions: number): { value: string; n: number; aliases: string[]; source: string } {
  return {
    value: `${billions} billion servings`,
    n: millions / 1000,
    aliases: [],
    source: `WINA Demand Rankings, 2025: ${millions.toLocaleString("en-US")} million servings (published August 6, 2026)`,
  };
}

/** Table indexes from..to, inclusive. */
function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}
