// Checks every built puzzle in public/puzzles for likely data problems.
// Usage: NODE_NO_WARNINGS=1 npx tsx scripts/validate.ts
// Exits 1 if any hard error is found; warnings are printed but don't fail.
import { TEST_SET } from "./topics";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { normalize } from "../src/game/match";
import type { Entry, Puzzle } from "../src/game/types";
import { CITY_FORMS, COUNTRY_FORMS, DEMONYMS, INTENT, NICKNAMES, STATE_FORMS, STATE_NICKNAMES } from "./intent";

/** "Elf 2003" on Elf: one of the entry's own names with the table's year after it (a topic's `titleYears`). */
const titleYear = (alias: string, forms: string[]) => {
  const base = normalize(alias).match(/^(.+) (?:1[89]|20)\d\d$/)?.[1];
  return !!base && forms.some((f) => f !== alias && normalize(f) === base);
};

/** Curated forms shared by many lists (countries, cities, states, athletes' nicknames). */
const SHARED_FORMS = [
  ...COUNTRY_FORMS.flat(),
  ...CITY_FORMS.flat(),
  ...Object.values(NICKNAMES).flat(),
  ...Object.values(STATE_FORMS).flat(),
  ...Object.values(STATE_NICKNAMES).flat(),
  "Congo",
  "Congolese",
];
import {
  bareWord, blockedAlias, companySuffix, COUNTRY_JUNK, countryJunk, gluedAlias, isEnglishWord, junkRedirect, mangledForms, otherNamespace,
  placeholderName,
} from "./aliases";
import { citysCountries, continentsOf, countryOf, DIVISIONS, isContinent, MAJOR_CITIES, UNIVERSES, whereIs, type Where } from "./gazetteer";
import { parseValue } from "./build";
import { KNOWN_DIR, NOT_PUZZLES } from "./lexicon";
import { ELEMENT_SYMBOLS, TOPICS, type Topic } from "./topics";

const DIR = join(import.meta.dirname, "..", "public", "puzzles");
const FACTS_DIR = join(import.meta.dirname, "facts");
/** Neighbours in a ranking more than this far apart (ratio of their numbers) get a second look. */
const JUMP = 20;
/** Country, state and capital names. */
const PLACES = new Set(
  [...UNIVERSES.countries(), ...UNIVERSES["us-states"](), ...UNIVERSES.capitals()].map((c) => normalize(c.name)),
);
/** Lists of places, where a place name alias is expected. */
const isPlaceList = (p: Puzzle) => {
  const t = TOPICS.find((x) => x.id === p.id);
  return !!t?.universe || /cities|capitals|countries|population|states|metros|islands/.test(p.id);
};
const topicNoun = (id: string) => TOPICS.find((t) => t.id === id)?.noun;
/** The fields of an entry in the puzzle format (src/game/types.ts `Entry`). */
const ENTRY_FIELDS = new Set(["rank", "name", "aliases", "value", "n", "article", "fact", "elsewhere", "country"]);
/** The countries universe's names: an entry's `country` (topics.ts `countryCol`) is written the way they are. */
const COUNTRY_NAMES = new Set(UNIVERSES.countries().map((c) => normalize(c.name)));

/**
 * An entry's `country` problems: a name the country lists don't use ("Danish Realm"), the same country twice, or a
 * one-country list (one country is a string).
 */
export function countryFieldIssues(e: Entry & { country?: unknown }): string[] {
  if (e.country === undefined) return [];
  const list = Array.isArray(e.country) ? e.country : [e.country];
  const out: string[] = [];
  if (!list.length || list.some((c) => typeof c !== "string")) return [`"${e.name}": country must be a name or a list of names`];
  for (const c of list as string[]) if (!COUNTRY_NAMES.has(normalize(c))) out.push(`"${e.name}": country "${c}" is not how the country lists name a country`);
  if (new Set(list).size !== list.length) out.push(`"${e.name}": a country twice`);
  if (Array.isArray(e.country) && list.length < 2) out.push(`"${e.name}": one country is a string, not a list`);
  return out;
}
/** Below this many accepted answers, wrong-but-real guesses are likely to be free. */
const MIN_ACCEPTED = 30;
/**
 * A list of people or works with fewer answers than this leaves out famous names players know, which then read
 * "isn't in this ranking" (owner, Nov 18, on painters: "ppl dont even know that many artists so its even frustrating
 * when 2 out of 5 they know cant even be guessed").
 */
export const MIN_FAMOUS_POOL = 60;

/** A people or works list whose pool is a short elite table: why its famous names may not count, and the fix. */
export function shortPool(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "people" | "works" | "noun" | "fullPool">): string | undefined {
  if (!topic || !(topic.people || topic.works) || topic.fullPool) return undefined;
  const n = p.answers.length + p.extras.length;
  if (n >= MIN_FAMOUS_POOL) return undefined;
  return (
    `only ${n} ${topic.noun} accepted (want ${MIN_FAMOUS_POOL}+): famous ones players name likely read "isn't in this ` +
    "ranking\". Add them with a figure (`textRows` from their articles, `cited`, `also` with `dated`), or say why every " +
    "one is in (`fullPool`)"
  );
}
/**
 * Lists built (source.asOf) on or after this day must have a fact on every top-10 answer; older builds only warn.
 * A rebuild brings a list under the rule.
 */
export const FACTS_REQUIRED_FROM = "2026-11-02";
/** A ranking this short leaves most misses unranked: they need a figure from somewhere, or a reason (`noFigures`). */
export const SHORT_RANKING = 25;

type Level = "error" | "warn";
export interface Issue {
  level: Level;
  msg: string;
}

/**
 * How many answers the source ranks, and how many of the rest (rank 0) show a figure when missed. Places outside a
 * regional list's region aren't counted: their miss says so instead.
 */
export function figureShare(p: Pick<Puzzle, "answers" | "extras">): { ranked: number; unranked: number; withValue: number } {
  const unranked = p.extras.filter((e) => e.rank === 0 && !e.elsewhere);
  return {
    ranked: [...p.answers, ...p.extras].filter((e) => e.rank > 0).length,
    unranked: unranked.length,
    withValue: unranked.filter((e) => e.value?.trim()).length,
  };
}

/**
 * Countries with no figure that are accepted answers on a list ranked through its whole table: a player who names one
 * loses a life and is told it is "outside the top N", a claim the source never makes (oldest-populations' Vatican
 * City, "outside the top 196": list judge, Jan 1). A table ranks through its universe when it has more than
 * SHORT_RANKING ranked rows and at least three for each figureless country; a top 50 with 200 countries left out
 * says nothing about them, and its misses read as what they are. A list that says why (`noFigures`, `unlistedValue`,
 * a note on the entry) or takes only its tables' countries (`universeNamesOnly`) is fine.
 */
export function figurelessCountries(
  p: Pick<Puzzle, "answers" | "extras">,
  topic?: Pick<Topic, "universe" | "universeNamesOnly" | "noFigures" | "unlistedValue">,
): string[] {
  if (!topic || topic.universeNamesOnly || topic.noFigures || topic.unlistedValue) return [];
  if (![topic.universe ?? []].flat().includes("countries")) return [];
  const { ranked } = figureShare(p);
  const figureless = p.extras.filter((e) => e.rank === 0 && !e.elsewhere && !e.value?.trim()).map((e) => e.name);
  return ranked > SHORT_RANKING && figureless.length * 3 <= ranked ? figureless : [];
}

/** Problems with one fact: an em dash, no text, no source URL. */
export function factIssues(where: string, fact: { text?: string; source?: string }): string[] {
  const out: string[] = [];
  if (!fact.text?.trim()) out.push(`${where}: fact has no text`);
  if (fact.text?.includes("—")) out.push(`${where}: fact has an em dash`);
  if (!/^https?:\/\/\S+$/.test(fact.source ?? "")) out.push(`${where}: fact has no source URL`);
  return out;
}

/** A list's answers look like places by its noun (it should then say `placesIn`, so its facts say where). */
export const PLACES_NOUN =
  /\b(cities|capitals|capital cities|towns|metro areas|parks|lakes|mountains|peaks|volcanoes|deserts|rivers|islands|stadiums|arenas|airports|museums|buildings|towers|bridges|moons|beaches|waterfalls|zoos|landmarks|ports)$/;
const PLANETS = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
/** Country forms that are adjectives: "the Dutch East India Company", "the British Empire" say nowhere. */
const COUNTRY_ADJECTIVES = new Set([...Object.values(DEMONYMS).flat(), "British", "Swiss", "Aussie", "Aussies", "Soviet"]);
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");
const wordsRegex = (names: string[]) => {
  const alts = [...new Set(names.map(plain))].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alts.join("|")})(?![\\p{L}\\p{N}])`, "u");
};
const PLACE_WORDS = new Map<string, RegExp>();

/**
 * What a fact on a list of places (`placesIn`) names to say where the place is, as a pattern over the fact's text
 * (case as written in the names, diacritics ignored): "world", a country (its name or usual form, not its
 * adjective), a continent, or a state or province of a DIVISIONS country (Michigan Stadium: "In Ann Arbor,
 * Michigan"); a DIVISIONS country, its states or provinces; "planets", a planet.
 */
export function placeWords(placesIn: NonNullable<Topic["placesIn"]>): RegExp {
  let re = PLACE_WORDS.get(placesIn);
  if (re) return re;
  let names: string[];
  if (placesIn === "planets") names = PLANETS;
  else if (placesIn !== "world") names = DIVISIONS[placesIn];
  else {
    names = [
      // Not native names: Iceland's "Ísland" reads as "Island".
      ...UNIVERSES.countries().map((c) => c.name),
      ...COUNTRY_FORMS.flat().filter((f) => !COUNTRY_ADJECTIVES.has(f)),
      ...["Africa", "Antarctica", "Asia", "Europe", "North America", "South America", "Oceania"],
      ...Object.values(DIVISIONS).flat().filter((d) => d !== "municipality"),
    ];
  }
  re = wordsRegex(names);
  PLACE_WORDS.set(placesIn, re);
  return re;
}

/**
 * Top-10 answers of a list of places whose fact doesn't say where the place is (owner: "including what state each
 * national park was in"): no country, state, province or planet named in its text, per `placesIn`. A fact naming
 * some other place passes; the judge checks it's the right one (docs/JUDGE.md, step 6).
 */
export function factsWithoutPlace(p: Pick<Puzzle, "answers">, topic?: Pick<Topic, "placesIn">): string[] {
  if (!topic?.placesIn) return [];
  const re = placeWords(topic.placesIn);
  return p.answers.filter((e) => e.fact && !re.test(plain(e.fact.text))).map((e) => `#${e.rank} ${e.name}`);
}

/**
 * Why a name looks like table debris rather than an answer, or null if it looks fine. `numbers`: names can be
 * numbers on this list ("123456" on passwords).
 */
export function junkReason(name: string, numbers = false): string | null {
  if (/\[\s*\w{0,8}\s*\]/.test(name)) return "footnote marker";
  if (/^(list|lists|table) of\b/i.test(name)) return 'starts with "List of"';
  if (/^(grand )?(totals?|subtotal|overall|world|others?|various|unknown|n\/a|rest of( the)? world)$/i.test(name.trim())) {
    return "total/placeholder row";
  }
  // Titles can be numbers ("1989", "21", "2012"); table debris looks like "1,286" or a long serial.
  if (/\d{6,}/.test(name) && !numbers) return "long digit run";
  if (/^[\d\s.,%$€£()+-]+$/.test(name) && (/,\d{3}/.test(name) || (/\d{5,}/.test(name) && !numbers))) return "a number, not a name";
  if (/\b(citation needed|ref\.)|^(notes?|see also)$/i.test(name)) return "note text";
  if (name.length > 80) return "very long";
  if (/^[^\p{L}\p{N}"'¡¿(.&+]/u.test(name)) return "starts with punctuation";
  return null;
}

/**
 * A name written the way an index sorts it, "Congo, Republic of the" or "Bahamas, The" (the CIA's style on the
 * coastline table): nobody types it, and it misses the universe's "Republic of the Congo", so the country is two
 * entries. Give such rows their usual name with `rename`.
 */
export function invertedName(name: string): boolean {
  return /^[^,]+,\s*(?:the|a|an|[^,]*\bof(?: the)?|north|south)$/i.test(name.trim());
}

/** "Djibouti City", "City of San Marino": the words that make a city's name without changing which city. */
const cityless = (s: string) => s.split(" ").filter((w) => !/^(city|of|town)$/.test(w)).join(" ");

/**
 * Ranked entries that an unranked universe member may duplicate under another name: "Republic of the Congo" and a
 * ranked "Congo", "South Tarawa" and "Tarawa", "Djibouti" and "Djibouti City". Each pair is one answer (a player
 * could lose two lives on it, the second with no figure): give the ranked row the member's name as an alias
 * (`aliases` in topics.ts) and the member merges into it. Other spellings ("Ulan Bator") need a look by eye.
 */
export function sameAsUniverse(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "universe">): string[] {
  const universes = [topic?.universe ?? []].flat();
  if (!universes.length) return [];
  const members = new Set(universes.flatMap((u) => UNIVERSES[u]().map((m) => normalize(m.name))));
  const all = [...p.answers, ...p.extras];
  // A place outside a regional list's region is another place by definition.
  const pool = all.filter((e) => e.rank === 0 && !e.elsewhere && members.has(normalize(e.name)));
  const out: string[] = [];
  for (const e of all) {
    const n = normalize(e.name);
    if (e.rank === 0 || members.has(n)) continue;
    const same = pool.find((m) => ` ${normalize(m.name)} `.includes(` ${n} `) || cityless(normalize(m.name)) === cityless(n));
    if (same) out.push(`#${e.rank} "${e.name}" and unranked "${same.name}" may be the same answer`);
  }
  return out;
}

/**
 * One country under two names, as two entries: "Cape Verde" from another page's table beside the universe's "Cabo
 * Verde", "Macau" beside "Macao". A player could lose two lives on one country, the second with no figure. Only a
 * COUNTRY_FORMS line's usual name and the universe's own names count: England and the United Kingdom are two
 * football nations, the Olympics' "ROC" is no Taiwan. build.ts merges a universe member into such an entry.
 */
export function countryTwice(p: Pick<Puzzle, "answers" | "extras">): string[] {
  const out: string[] = [];
  const all = [...p.answers, ...p.extras];
  const universe = new Set(UNIVERSES.countries().flatMap((c) => [c.name, ...c.aliases]).map(normalize));
  for (const line of COUNTRY_FORMS) {
    const names = new Set([line[0], ...line.filter((f) => universe.has(normalize(f)))].map(normalize));
    const hits = all.filter((e) => !e.elsewhere && names.has(normalize(e.name)));
    if (hits.length > 1) out.push(`one country, ${hits.length} entries: ${hits.map((e) => `"${e.name}"`).join(", ")}`);
  }
  return out;
}

/** Lists built from this day merge one country's two names (build.ts); older builds only warn until rebuilt. */
export const COUNTRY_TWICE_FROM = "2026-11-04";

/** The whole country's names, which no state takes: "us" is not Hawaii. */
const US_NAMES = new Set(["us", "u s", "usa", "u s a", "united states", "united states of america", "america"]);

/**
 * Aliases on a list of US states that name the whole country: "U.S." was a redirect to Hawaii, so "us" put Hawaii in
 * the box on us-coastline (list judge, Dec 11). The country is never one of its states.
 */
export function countryAliasOnState(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "universe">): string[] {
  if (![topic?.universe ?? []].flat().includes("us-states")) return [];
  return [...p.answers, ...p.extras].flatMap((e) =>
    e.aliases.filter((a) => US_NAMES.has(normalize(a))).map((a) => `${e.name}: alias "${a}" names the whole country`),
  );
}

/**
 * Ranked `textRows` from another article that land below every row of the table: "#53 Quentin Tarantino" under a
 * table that stops at #50 (list judge, Dec 14). If the table is a top-N cut, others may come between and the rank is
 * made up; such a row takes `unranked`. Rows from the list's own page (the UN's note on Monaco) are the table's own.
 */
export function textRowsBelowTable(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "textRows" | "page">): string[] {
  const rows = (topic?.textRows ?? []).filter((t) => !t.unranked && t.page && t.page !== topic?.page);
  if (!rows.length) return [];
  const names = new Set(rows.map((t) => normalize(t.name)));
  const all = [...p.answers, ...p.extras];
  const last = Math.max(0, ...all.filter((e) => e.rank > 0 && !names.has(normalize(e.name))).map((e) => e.rank));
  return all.filter((e) => e.rank > last && names.has(normalize(e.name))).map((e) => `#${e.rank} ${e.name}`);
}

/** Lists built from this day fail a country alias that names something of the country's (`countryJunkAliases`). */
export const COUNTRY_JUNK_FROM = "2026-12-14";

const COUNTRY_JUNK_NAMES = new Set(COUNTRY_JUNK.map(normalize));
/**
 * Aliases of a country, on a list with the countries universe, that name its migrants, languages, a region, a holiday,
 * a regime or a period, or that COUNTRY_JUNK lists: "Immigration to Ecuador", "Eastern Burma", "Free Libya" (coordinator,
 * Dec 14: from five new lists they spread to every list of countries as that country). The build drops them
 * (aliases.ts `countryJunk`); an older list keeps them until its next rebuild. The topic's own aliases count as meant.
 */
export function countryJunkAliases(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "universe" | "aliases">): string[] {
  if (![topic?.universe ?? []].flat().includes("countries")) return [];
  const meant = new Set(Object.values(topic?.aliases ?? {}).flat().map(normalize));
  const out: string[] = [];
  for (const e of [...p.answers, ...p.extras]) {
    if (!countryOf(e.name)) continue;
    for (const a of e.aliases) {
      if (meant.has(normalize(a))) continue;
      const why = COUNTRY_JUNK_NAMES.has(normalize(a)) ? "on COUNTRY_JUNK" : countryJunk(a, e.name);
      if (why) out.push(`${e.name}: "${a}" (${why})`);
    }
  }
  return out;
}

/** Lists built from this day fail an alias whose symbol leaves a code or a word (`symbolAliases`). */
export const SYMBOL_ALIAS_FROM = "2026-12-18";

/**
 * Aliases with a symbol in them (a currency sign, "∞") that normalize() drops, leaving two letters or fewer or a plain
 * English word that is not the entry's own name, one of its other aliases or its element symbol: "US$" read as "us",
 * "JP¥" as "jp", "CAN$" as "can", and gave top-10 currencies to a country's code without a confirm
 * (traded-currencies, audit Dec 18); "∞ War" reads as "war". Junk them (`junkAliases`).
 */
export function symbolAliases(p: Pick<Puzzle, "answers" | "extras">): string[] {
  const symbol = /\p{S}/u;
  const out: string[] = [];
  for (const e of [...p.answers, ...p.extras]) {
    const own = new Set([e.name, ...e.aliases.filter((a) => !symbol.test(a)), ELEMENT_SYMBOLS[e.name] ?? ""].map(normalize));
    for (const a of e.aliases) {
      if (!symbol.test(a)) continue;
      const n = normalize(a);
      if (own.has(n)) continue;
      if (n.replace(/ /g, "").length <= 2 || isEnglishWord(n)) out.push(`${e.name}: "${a}" reads as "${n}"`);
    }
  }
  return out;
}

/** Lists built from this day fail a rank past 10 that an unranked answer's figure beats (`rankedBelowUnranked`). */
export const RANKED_BELOW_FROM = "2026-12-14";

const MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";
/** A date and nothing else in brackets after a figure: "(March 2026)", "(2024)". */
const DATE_ONLY = new RegExp(String.raw`\s*\((?:(?:${MONTH}) )?\d{4}\)$`);
/**
 * An entry's figure and its unit, when nothing but a date is written beside it: "17.44 million (March 2026)" is 17.44
 * million, unit "# ×" (a scale word, any one: "$950 million" and "$1.2 billion" compare). A dated rank ("#3 in 2019")
 * or a figure with another word in brackets ("Japan only") is none. A bare "123" on a table in millions is another
 * unit than "43.98 million": its scale is the column's, unwritten.
 */
function plainFigure(value: string | undefined, signed = false): { n: number; unit: string } | undefined {
  if (!value || value.startsWith("#")) return undefined;
  const core = value.replace(DATE_ONLY, "");
  if (/[()]/.test(core)) return undefined;
  const v = parseValue(core, signed);
  if (!v) return undefined;
  return { n: v.value, unit: core.replace(/[−-]?[\d.,]+/g, "#").replace(/\b(million|billion|trillion)\b/gi, "×").trim() };
}

/**
 * Ranks past 10 that an unranked answer's figure beats, in the same unit: a rank says nothing unranked comes between,
 * and an unranked answer reads "outside the top N" (coordinator, Dec 14: switch-games ranked its September 2026 rows
 * #11 to #17, while Super Mario Bros. Wonder's 17.44 million in March 2026, more than #11's 10.73 million, read
 * "outside the top 17"). A topic ranks only as deep as its ranking is true (`rankedTop`). The top 10 is the list
 * itself and is left alone.
 */
export function rankedBelowUnranked(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "lowerIsBetter" | "signed">): string[] {
  const all = [...p.answers, ...p.extras];
  const better = (a: number, b: number) => (topic?.lowerIsBetter ? a < b : a > b);
  const unranked = all
    .filter((e) => e.rank === 0 && !e.elsewhere)
    .map((e) => ({ e, f: plainFigure(e.value, topic?.signed) }))
    .filter((x): x is { e: Entry; f: { n: number; unit: string } } => !!x.f);
  const out: string[] = [];
  for (const e of all.filter((x) => x.rank > 10).sort((a, b) => a.rank - b.rank)) {
    const f = plainFigure(e.value, topic?.signed);
    if (!f) continue;
    const beats = unranked.filter((u) => u.f.unit === f.unit && better(u.f.n, f.n));
    if (!beats.length) continue;
    const best = beats.reduce((a, b) => (better(b.f.n, a.f.n) ? b : a));
    out.push(`#${e.rank} ${e.name} (${e.value}) is below unranked ${best.e.name} (${best.e.value})`);
  }
  return out;
}

/** Lists built from this day fail an alias made of their noun and a place (`nounPlaceAliases`); older ones warn. */
export const NOUN_PLACE_FROM = "2026-12-14";

const DIVISION_NAMES = new Set(Object.values(DIVISIONS).flat().map(normalize));
/** "capitals" → "capital", "cities" → "city", "people" → "person". */
const singularWord = (w: string) =>
  w === "people" ? "person" : /(?:ss|us|is)$/.test(w) ? w : w.endsWith("ies") ? `${w.slice(0, -3)}y` : /(?:ch|sh|x)es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, "");

/**
 * Aliases made of the list's own noun and a place that isn't the entry: "Capital of Ohio" on state capitals, "Capital
 * city of Bangladesh" on world capitals. Typing the category and a place scores the answer without knowing it (list
 * judge, Dec 14: "capital of georgia" scored Atlanta, and the phrases that worked showed which states were in the top
 * 10). Any word of the noun counts ("capital" in "capital cities"). A place is a country (or its adjective:
 * "Italian capital"), a state or province (gazetteer DIVISIONS) or a continent. The entry's own place is no
 * clue ("Bharat country" on India), and nor is a name with the noun in it ("City of Toronto"). A real name of this
 * shape ("Zaire River", the Congo's name from 1971 to 1997) goes in the topic's `aliases`, which count as meant.
 */
export function nounPlaceAliases(p: Pick<Puzzle, "answers" | "extras" | "noun">, topic?: Pick<Topic, "aliases">): string[] {
  const nounWords = normalize(p.noun ?? "").split(" ").filter(Boolean);
  if (!nounWords.length) return [];
  // Any word of the noun, either number: "Capital of Russia" and "Capitals of South Korea" on "capital cities".
  const kinds = new Set(nounWords.flatMap((w) => [w, singularWord(w), `${singularWord(w)}s`]));
  const filler = new Set([...kinds, "of", "the", "s", "in"]);
  const meant = new Set(Object.values(topic?.aliases ?? {}).flat().map(normalize));
  const out: string[] = [];
  for (const e of [...p.answers, ...p.extras]) {
    const nameWords = normalize(e.name).split(" ");
    if (nameWords.some((w) => kinds.has(w))) continue;
    const forms = new Set([e.name, ...e.aliases].map(normalize));
    const own = countryOf(e.name)?.name;
    for (const a of e.aliases) {
      const words = normalize(a).split(" ");
      if (meant.has(normalize(a)) || !words.some((w) => kinds.has(w))) continue;
      const rest = words.filter((w) => !filler.has(w)).join(" ");
      if (!rest || forms.has(rest) || rest.split(" ").some((w) => nameWords.includes(w))) continue;
      // The place as written, or in the possessive with its apostrophe gone ("England's capital": "englands").
      const place = [rest, rest.replace(/s$/, "")].find((r) => {
        const continent = isContinent(r.replace(/\b\w/g, (c) => c.toUpperCase()) as Parameters<typeof isContinent>[0]);
        return !!countryOf(r) || continent || DIVISION_NAMES.has(r);
      });
      if (!place || forms.has(place) || (own && countryOf(place)?.name === own)) continue;
      out.push(`${e.name}: alias "${a}" is the list's noun and a place, not a name`);
    }
  }
  return out;
}

/**
 * Teams of a team universe the list can't take by nickname: every member's other names ("Cubs", "Nats") must be
 * names of the entry that is that team, ranked or not (judge, cycle 6: the teams in the source table had none).
 * A nickname another member owns ("Giants" on NFL and MLB lists is one team each) is that member's.
 */
export function missingNicknames(p: Pick<Puzzle, "answers" | "extras">, topic?: Pick<Topic, "universe" | "skip">): string[] {
  const out: string[] = [];
  const all = [...p.answers, ...p.extras];
  for (const u of [topic?.universe ?? []].flat().filter((u) => /-teams$/.test(u))) {
    for (const m of UNIVERSES[u]()) {
      if (topic?.skip?.includes(m.name)) continue;
      const e = all.find((x) => normalize(x.name) === normalize(m.name)) ?? all.find((x) => x.aliases.some((a) => normalize(a) === normalize(m.name)));
      if (!e) {
        out.push(`${m.name} (${u}) is no answer`);
        continue;
      }
      const forms = new Set([e.name, ...e.aliases].map(normalize));
      for (const a of m.aliases) if (!forms.has(normalize(a))) out.push(`${e.rank ? `#${e.rank} ` : ""}${e.name}: no "${a}"`);
    }
  }
  return out;
}

/** Continents a title or prompt can name. */
const CONTINENT_WORDS =
  /\b(Africa|African|Asia|Asian|Europe|European|North America|North American|South America|South American|Latin America|Latin American|Oceania)\b/;
const PLACE_NOUN = /\b(countries|cities|capitals)\b/;

/**
 * The continent or country a list of places names in its title or prompt ("Most populous African countries",
 * "Largest cities in mainland China") when it adds answers beyond its own table (a universe of countries or
 * capitals, another page's table) and declares no `region`: the world would get in ("Japan" on European
 * countries, cycle 7). Undefined when there is nothing to declare.
 */
export function undeclaredRegion(topic?: Pick<Topic, "title" | "prompt" | "noun" | "page" | "region" | "universe" | "universeNamesOnly" | "also">): string | undefined {
  if (!topic || topic.region || !PLACE_NOUN.test(topic.noun)) return undefined;
  const world = !topic.universeNamesOnly && [topic.universe ?? []].flat().some((u) => u === "countries" || u === "capitals");
  const others = (topic.also ?? []).some((a) => a.page && a.page !== topic.page);
  if (!world && !others) return undefined;
  const continent = `${topic.title} ${topic.prompt}`.match(CONTINENT_WORDS)?.[0];
  if (continent) return continent;
  // A country by name in the title: "US", "mainland China", "United Kingdom" (capitalized words, up to three). A
  // language before "speakers" ("the most Spanish speakers") names the language, not its country.
  const words = topic.title.split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    for (let n = 1; n <= 3 && i + n <= words.length; n++) {
      const gram = words.slice(i, i + n);
      if (/^speak(ers?|ing)$/i.test(words[i + n] ?? "")) continue;
      if (gram.every((w) => /^\p{Lu}/u.test(w)) && countryOf(gram.join(" "))) return gram.join(" ");
    }
  }
  return undefined;
}

/**
 * Regional lists built on or after this day say their region and mark the places outside it (`elsewhere`); older
 * builds (europe-population's, patched by hand) only warn until they are rebuilt.
 */
export const REGION_REQUIRED_FROM = "2026-11-03";

type RegionalTopic = Pick<Topic, "region" | "noun" | "skip">;
const isCityList = (p: Pick<Puzzle, "noun">, topic?: Pick<Topic, "noun">) => /\b(cities|capitals)\b/.test(topic?.noun ?? p.noun ?? "");

/**
 * Where the gazetteer puts an entry of a regional list: its countries (a country list's entry is one; a city is its
 * country's capital, one of the world's largest cities, or a city-state) and, over them, "inside" if any is in the
 * region, "unsure" if any may be (a transcontinental country), else "outside". Undefined for a place it doesn't know.
 */
function placeOf(e: Entry, region: string, cities: boolean): { countries: string[]; where: Where } | undefined {
  const named = cities ? [...citysCountries(e.name), countryOf(e.name)?.name] : [[e.name, ...e.aliases].map((f) => countryOf(f)).find(Boolean)?.name];
  const countries = [...new Set(named.filter((c): c is string => !!c))];
  if (!countries.length) return undefined;
  const wheres = countries.map((c) => whereIs(c, region));
  const where = wheres.includes("inside") ? "inside" : wheres.includes("unsure") ? "unsure" : "outside";
  return { countries, where };
}

/** "Japan" (Asia) on a country list, "Tokyo" (Japan) on a city list. */
const placeLabel = (e: Entry, countries: string[], cities: boolean) =>
  `"${e.name}" (${cities ? countries.join(" or ") : countryOf(countries[0])!.continents.join(" or ")})`;

/**
 * `elsewhere` entries that break the format, whenever the list was built: one off a regional list, one ranked or
 * with a figure, or one the gazetteer puts inside the region (or on its debatable edge: Egypt on Asia stays free).
 */
export function elsewhereErrors(p: Pick<Puzzle, "answers" | "extras" | "noun" | "region">, topic?: RegionalTopic): string[] {
  const out: string[] = [];
  const all = [...p.answers, ...p.extras];
  if (!topic?.region) {
    if (p.region) out.push(`region "${p.region}" on a list whose topic has none`);
    const marked = all.filter((e) => e.elsewhere);
    if (marked.length) out.push(`${marked.length} entries marked elsewhere on a list with no region, e.g. "${marked[0].name}"`);
    return out;
  }
  const cities = isCityList(p, topic);
  for (const e of all.filter((x) => x.elsewhere)) {
    if (e.rank !== 0 || e.value !== undefined || e.n !== undefined) out.push(`"${e.name}" is marked elsewhere but has a rank or a figure`);
    const place = placeOf(e, topic.region, cities);
    if (place && place.where !== "outside") {
      out.push(`"${e.name}" is marked elsewhere but is ${place.where === "inside" ? "in" : "maybe in"} ${topic.region} (${place.countries.join(" or ")})`);
    }
  }
  return out;
}

/**
 * What a regional list built from REGION_REQUIRED_FROM must have: its region said on the puzzle, every unranked
 * place outside the region marked `elsewhere` (so "Japan" costs a life and says "Japan isn't in Europe.", not
 * "outside the top 55"), and, on a country list, every country plainly outside the region present (a transcontinental
 * one reaching it stays free); on a city list, the world's largest cities outside it. A city with a figure came from
 * the list's own regional tables, so it is that region's namesake: Plymouth, England, not Montserrat's capital.
 */
export function regionGaps(p: Pick<Puzzle, "answers" | "extras" | "noun" | "region">, topic?: RegionalTopic): string[] {
  const region = topic?.region;
  if (!region) return [];
  const out: string[] = [];
  if (p.region !== region) out.push(`the puzzle says region ${p.region ? `"${p.region}"` : "nothing"}, the topic "${region}"`);
  const cities = isCityList(p, topic);
  const all = [...p.answers, ...p.extras];
  const unmarked = all
    .filter((e) => e.rank === 0 && !e.elsewhere && !(cities && e.value))
    .flatMap((e) => {
      const place = placeOf(e, region, cities);
      return place?.where === "outside" ? [placeLabel(e, place.countries, cities)] : [];
    });
  if (unmarked.length) out.push(`${unmarked.length} unranked place(s) outside ${region} not marked elsewhere: ${unmarked.slice(0, 5).join(", ")}`);
  const names = new Set(all.flatMap((e) => [e.name, ...e.aliases]).map(normalize));
  const expected = cities
    ? MAJOR_CITIES.filter(([, country]) => whereIs(country, region) === "outside").map(([city]) => city)
    : UNIVERSES.countries()
        .filter((c) => whereIs(c.name, region) === "outside" && !topic.skip?.includes(c.name))
        .map((c) => c.name);
  const missing = expected.filter((n) => !names.has(normalize(n)));
  if (missing.length) out.push(`${missing.length} place(s) outside ${region} missing, so free instead of elsewhere: ${missing.slice(0, 5).join(", ")}`);
  return out;
}

export function checkPuzzle(p: Puzzle, file: string, topic: Topic | undefined = TOPICS.find((t) => t.id === p.id)): Issue[] {
  const issues: Issue[] = [];
  const err = (msg: string) => issues.push({ level: "error", msg });
  const warn = (msg: string) => issues.push({ level: "warn", msg });

  if (p.id + ".json" !== file) err(`id "${p.id}" doesn't match file name`);
  for (const k of ["title", "prompt", "noun"] as const) if (!p[k]?.trim()) err(`missing ${k}`);
  for (const k of ["title", "prompt", "noun"] as const) if (p[k]?.includes("—")) err(`${k} has an em dash`);
  if (p.prompt && !p.prompt.startsWith("Name the 10 ")) warn(`prompt doesn't start "Name the 10": ${p.prompt}`);
  // Plural and lower case except proper nouns: "countries", "NBA players", "YouTube channels".
  const first = p.noun?.split(" ")[0] ?? "";
  if (/^[A-Z][a-z]+$/.test(first) && !/^(Broadway|Instagram|Facebook|Netflix|Pixar)$/.test(first)) warn(`noun "${p.noun}" starts with a capital`);
  if (p.noun && !/(s|people)$/.test(p.noun)) warn(`noun "${p.noun}" doesn't look plural`);
  if (topicNoun(p.id) && p.noun !== topicNoun(p.id)) err(`noun "${p.noun}" differs from topics.ts`);
  if (!p.source?.url || !p.source?.asOf) err("missing source url or asOf");
  // The lexicon reads every scripts/known file: one left from names a topic no longer lists keeps them real (Nov 17).
  if (topic && !topic.knownOnly && !topic.knownNames && existsSync(join(KNOWN_DIR, `${p.id}.json`))) {
    err(`scripts/known/${p.id}.json is left from known names topics.ts no longer gives; rebuild the list`);
  }
  if (p.answers.length !== 10) err(`${p.answers.length} answers, expected 10`);

  p.answers.forEach((e, i) => {
    if (e.rank !== i + 1) err(`answer #${i + 1} has rank ${e.rank}`);
    if (!e.value?.trim()) err(`#${e.rank} ${e.name}: missing value`);
    if (!e.aliases.length) warn(`#${e.rank} ${e.name}: no aliases`);
  });

  // Every top-10 answer has a fact (scripts/facts/<id>.json, matched by name, article or alias), sourced, plain.
  const noFact = p.answers.filter((e) => !e.fact).map((e) => `#${e.rank} ${e.name}`);
  if (noFact.length) {
    const required = (p.source?.asOf ?? "") >= FACTS_REQUIRED_FROM;
    (required ? err : warn)(`${noFact.length} top-10 answer(s) without a fact: ${noFact.join(", ")}`);
  }
  for (const e of [...p.answers, ...p.extras]) if (e.fact) for (const m of factIssues(`#${e.rank} ${e.name}`, e.fact)) err(m);
  // On a list of places every fact says where the place is: its country, or its state on a one-country list.
  const nowhere = factsWithoutPlace(p, topic);
  if (nowhere.length) warn(`${nowhere.length} top-10 fact(s) don't say where the place is (\`placesIn: "${topic!.placesIn}"\`): ${nowhere.join(", ")}`);
  if (!topic?.placesIn && PLACES_NOUN.test(topic?.noun ?? p.noun ?? "")) {
    warn(`"${topic?.noun ?? p.noun}" are places: set \`placesIn\` in topics.ts, so the facts are checked for where each one is`);
  }

  // A long ranking with countries that have no figure: each costs a life as "outside the top N".
  const figureless = figurelessCountries(p, topic);
  if (figureless.length) {
    warn(
      `${figureless.length} countr${figureless.length === 1 ? "y" : "ies"} with no figure cost a life as "outside the ` +
        `ranking" on a list ranked through its table: skip them, or say why (\`unlistedValue\`, \`notes\`): ` +
        figureless.slice(0, 8).join(", ") + (figureless.length > 8 ? ", ..." : ""),
    );
  }

  // A short ranking: most real guesses are unranked, and a miss with no figure tells the player nothing.
  const share = figureShare(p);
  if (share.ranked <= SHORT_RANKING && share.unranked && !share.withValue && !topic?.noFigures) {
    err(
      `the ranking stops at ${share.ranked} and none of its ${share.unranked} unranked answers has a figure, so misses ` +
        "show none: fill them from the page's other tables (`also` with `dated`) or say why not (`noFigures`)",
    );
  }

  const all: Entry[] = [...p.answers, ...p.extras];
  // A list whose other real names are free on purpose (`knownOnly`: no figure to show) is small by design.
  if (all.length < MIN_ACCEPTED && !topic?.knownOnly) warn(`only ${all.length} accepted answers (want ${MIN_ACCEPTED}+)`);
  const short = shortPool(p, topic);
  if (short) warn(short);

  // Ranks 11+ follow their place in the ranking; a tie shares the first one's rank (#20, #20, #22).
  let place = 10;
  let last: Entry | undefined;
  for (const e of p.extras) {
    if (e.rank === 0) continue;
    place++;
    const tie = !!last && e.rank === last.rank && e.n !== undefined && e.n === last.n;
    if (e.rank !== place && !tie) err(`extras rank jumps from ${last?.rank ?? 10} to ${e.rank} (${e.name})`);
    last = e;
  }

  const byName = new Map<string, Entry>();
  const numbers = !!topic?.numberNames;
  for (const e of all) {
    const where = e.rank ? `#${e.rank}` : "unranked";
    const why = junkReason(e.name, numbers);
    if (why) (e.rank >= 1 && e.rank <= 10 ? err : warn)(`${where} "${e.name}": looks like junk (${why})`);
    // A title not announced yet is never an answer: "peaky blinders" cost a life as "Untitled Peaky Blinders sequel series".
    if (placeholderName(e.name)) err(`${where} "${e.name}": a placeholder, not a title`);
    // "Draft talk:Broked" came in from a film category (Nov 17).
    if (otherNamespace(e.name)) err(`${where} "${e.name}": a wiki page outside the articles, not a name`);
    if (invertedName(e.name)) err(`${where} "${e.name}": an inverted index name; \`rename\` it to the usual one`);
    const n = normalize(e.name);
    if (!n) err(`${where} "${e.name}": normalizes to nothing`);
    const prev = byName.get(n);
    if (prev) err(`duplicate entry "${e.name}" (#${prev.rank || "-"} and #${e.rank || "-"})`);
    else byName.set(n, e);
    for (const a of e.aliases) {
      const na = normalize(a);
      if (na.replace(/[^a-z0-9]/g, "").length < 2) err(`${where} "${e.name}": alias "${a}" shorter than 2 letters`);
      // " Inc." on Apple made "inc" score #1 on brands (list judge, Nov 20), as it had on market-cap-peak.
      if (companySuffix(a)) err(`${where} "${e.name}": alias "${a}" is only a company suffix`);
    }
  }
  // A topic's aliases for a name that is no entry never ship: a renamed or dropped row, or a typo in topics.ts.
  for (const name of Object.keys(topic?.aliases ?? {})) {
    if (!byName.has(normalize(name))) warn(`topics.ts gives aliases for "${name}", which is no entry`);
  }

  // Shared aliases are groups ("Did you mean A or B?"); a big group means the alias is too generic.
  const owners = new Map<string, number>();
  for (const e of all) for (const a of new Set(e.aliases.map(normalize))) owners.set(a, (owners.get(a) ?? 0) + 1);
  for (const [a, n] of owners) if (n > 4) warn(`alias "${a}" is shared by ${n} entries`);

  // An alias equal to another entry's name shadows that entry, unless intent.ts made it a group on purpose.
  const curatedGroups = new Set(Object.keys(INTENT[p.id]?.groups ?? {}).map(normalize));
  for (const e of all) {
    for (const a of e.aliases) {
      const other = byName.get(normalize(a));
      if (other && other !== e && !curatedGroups.has(normalize(a))) {
        err(`alias "${a}" of "${e.name}" is the name of "${other.name}"`);
      }
    }
  }

  const built = p as Puzzle & { category?: string };
  if (!built.category) err("missing category");
  else if (topic && built.category !== topic.category) err(`category "${built.category}" differs from topics.ts ("${topic.category}")`);

  // Alias hygiene (scripts/aliases.ts): glued names are broken data; the rest are likely redirects that aren't names.
  const curated = new Set(
    [
      ...Object.values(INTENT[p.id]?.same ?? {}).flat(),
      ...Object.keys(INTENT[p.id]?.groups ?? {}),
      ...Object.values(topic?.aliases ?? {}).flat(),
      ...Object.values(topic?.cited ?? {}).flatMap((c) => c.aliases),
      ...Object.values(topic?.more ?? {}).flat(),
      ...SHARED_FORMS,
    ].map(normalize),
  );
  const junk: string[] = [];
  for (const e of all) {
    const forms = [e.name, ...e.aliases];
    for (const a of e.aliases) {
      const handWritten = curated.has(normalize(a)) || (topic?.titleYears && titleYear(a, forms));
      // A name written by hand is spelled as meant: "GlaxoSmithKline" beside "Glaxo" and "SmithKline" (GSK).
      if (!handWritten && gluedAlias(a, forms)) warn(`"${e.name}": alias "${a}" looks like several names glued together`);
      if (handWritten) continue;
      if (blockedAlias(a, [e.name])) err(`"${e.name}": alias "${a}" is a slur or an insult`);
      let why = junkRedirect(a, { names: [e.name], forms, works: topic?.works, webNames: topic?.webNames });
      // "New York City, NY" on New York: the build knew New York City as one of its names; here it is an alias.
      if (why === "a place inside the thing" && forms.some((f) => normalize(f) === normalize(a.split(",")[0]))) why = null;
      if (why) junk.push(`${e.name}: "${a}" (${why})`);
      // A one-word alias that is a plain word or a place, and no word of the name: "City" for Alaska.
      else if (!normalize(e.name).split(" ").includes(normalize(a)) && !isPlaceList(p) && bareWord(a, PLACES)) {
        junk.push(`${e.name}: "${a}" (a plain word or place, not part of the name)`);
      }
    }
  }
  if (junk.length) {
    warn(`${junk.length} alias(es) that look like junk, e.g. ${junk.slice(0, 4).join("; ")}`);
  }
  // Text decoded in the wrong code page is no name anyone types, on any list: "Eugčne Henri Paul Gauguin" (painters'
  // judge). build.ts drops such aliases; a name like that needs a `rename`.
  for (const { entry: e, form, why } of mangledForms(all)) {
    err(`${e.rank ? `#${e.rank}` : "unranked"} "${e.name}": ${form === e.name ? "name" : "alias"} "${form}" is mangled text (${why})`);
  }

  // Misread numbers: "382.936" among "1,723,337"s is a dot used as a thousands separator.
  const shown = all.filter((e) => e.rank > 0 && e.value).map((e) => [e, e.value!.replace(/^\D+/, "")] as const);
  const grouped = shown.filter(([, v]) => /^\d{1,3}(,\d{3})+/.test(v)).length;
  for (const [e, v] of shown) {
    if (/^\d{1,3}\.\d{3}(?!\d)/.test(v) && grouped > shown.length / 2) {
      err(`#${e.rank} ${e.name}: value "${e.value}" looks misread (a dot as thousands separator)`);
    }
  }
  // One figure without the currency the rest show: "940,300,000" among "$871,014,978"s (an override written out).
  const signed = shown.filter(([e]) => /^[$€£]/.test(e.value!));
  if (signed.length > shown.length / 2) {
    for (const [e] of shown) if (!/^[$€£]/.test(e.value!)) err(`#${e.rank} ${e.name}: value "${e.value}" lacks the currency sign the others show`);
  }
  // A big jump between neighbours in the ranking suggests a misread or mixed units.
  const ranked = all.filter((e) => e.rank > 0 && e.n !== undefined && e.n > 0).sort((a, b) => a.rank - b.rank);
  if (!topic?.lowerIsBetter) {
    for (let i = 1; i < Math.min(ranked.length, 30); i++) {
      const [a, b] = [ranked[i - 1], ranked[i]];
      if (a.n! / b.n! > JUMP) warn(`#${a.rank} ${a.name} (${a.n}) is ${Math.round(a.n! / b.n!)}× #${b.rank} ${b.name} (${b.n}): misread?`);
    }
  }

  // The same place twice: a ranked "Congo" without the aliases of the pool's "Republic of the Congo", the table's
  // Ulaanbaatar next to the capitals universe's "Ulan Bator" (a second life for one city, no figure).
  for (const e of sameAsUniverse(p, topic)) warn(e);
  for (const e of countryTwice(p)) ((p.source?.asOf ?? "") >= COUNTRY_TWICE_FROM ? err : warn)(e);
  for (const e of missingNicknames(p, topic)) err(`team nickname: ${e}`);
  for (const e of countryAliasOnState(p, topic)) err(e);
  const below = textRowsBelowTable(p, topic);
  if (below.length) {
    warn(`${below.length} text row(s) from other articles rank below the table's last row (${below.join(", ")}): if the table stops at its top N, set \`unranked\``);
  }
  const countryJunked = countryJunkAliases(p, topic);
  if ((p.source?.asOf ?? "") >= COUNTRY_JUNK_FROM) for (const m of countryJunked) err(`country alias that is no name of it: ${m}`);
  else if (countryJunked.length) {
    warn(`${countryJunked.length} country alias(es) that name something of the country's; dropped at its next rebuild: ${countryJunked.join("; ")}`);
  }
  const symbolic = symbolAliases(p);
  if ((p.source?.asOf ?? "") >= SYMBOL_ALIAS_FROM) for (const m of symbolic) err(`alias whose symbol leaves a code or a word: ${m}`);
  else if (symbolic.length) {
    warn(`${symbolic.length} alias(es) whose symbol leaves a code or a word; junk at the next rebuild: ${symbolic.join("; ")}`);
  }
  const rankedBelow = rankedBelowUnranked(p, topic);
  if ((p.source?.asOf ?? "") >= RANKED_BELOW_FROM) for (const m of rankedBelow) err(`a rank no figure backs: ${m}; set \`rankedTop\``);
  else if (rankedBelow.length) {
    warn(`${rankedBelow.length} rank(s) past 10 below an unranked figure; set \`rankedTop\` at its next rebuild: ${rankedBelow.slice(0, 3).join("; ")}`);
  }
  const nounPlace = nounPlaceAliases(p, topic);
  if ((p.source?.asOf ?? "") >= NOUN_PLACE_FROM) for (const m of nounPlace) err(m);
  else if (nounPlace.length) warn(`${nounPlace.length} alias(es) the list's noun and a place; junk them before a rebuild: ${nounPlace.join("; ")}`);

  // A regional list's places outside its region cost a life and say so: "Japan isn't in Europe." (owner, cycle 7).
  const named = undeclaredRegion(topic);
  if (named) err(`the title names ${named}, but the topic has no \`region\`: its places outside it would pass for answers`);
  if (topic?.region && !continentsOf(topic.region) && !countryOf(topic.region)) err(`region "${topic.region}" is no continent or country`);
  for (const m of elsewhereErrors(p, topic)) err(m);
  const regionRequired = (p.source?.asOf ?? "") >= REGION_REQUIRED_FROM;
  for (const m of regionGaps(p, topic)) (regionRequired ? err : warn)(m);
  // Only the puzzle format's fields ship: a build-only field (a capital's `country`) is noise in every download.
  // `country` ships only where the topic reads it (`countryCol`) or gives it (`countries`): a capital's build-only one
  // is noise.
  for (const e of all) {
    const extra = Object.keys(e).filter((k) => !ENTRY_FIELDS.has(k) || (k === "country" && !topic?.countryCol && !topic?.countries));
    if (extra.length) err(`"${e.name}": fields outside the puzzle format: ${extra.join(", ")}`);
    else for (const m of countryFieldIssues(e)) err(m);
  }

  // Blitz scores `n`: it must be present on the top 10, follow the ranking, and share one unit across entries.
  for (const e of all) if (e.n !== undefined && !Number.isFinite(e.n)) err(`"${e.name}": n is not a finite number`);
  if (p.blitz) {
    for (const e of p.answers) if (e.n === undefined) err(`#${e.rank} ${e.name}: blitz list without n`);
    const ranked = all.filter((e) => e.rank > 0 && e.n !== undefined).sort((a, b) => a.rank - b.rank);
    for (let i = 1; i < ranked.length; i++) {
      if (ranked[i].n! > ranked[i - 1].n!) {
        warn(`n rises from #${ranked[i - 1].rank} (${ranked[i - 1].n}) to #${ranked[i].rank} ${ranked[i].name} (${ranked[i].n})`);
      }
    }
    const top = p.answers[0]?.n;
    for (const e of all) {
      if (e.rank === 0 && e.n !== undefined && top !== undefined && e.n > top) {
        warn(`unranked "${e.name}" n ${e.n} exceeds #1's ${top} (unit mismatch?)`);
      }
    }
  }
  return issues;
}

function main(): number {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json") && !NOT_PUZZLES.has(f));
  const globalIssues: Issue[] = [];

  const indexPath = join(DIR, "index.json");
  const index: { id: string; title: string; category: string; debut?: boolean }[] = existsSync(indexPath)
    ? JSON.parse(readFileSync(indexPath, "utf8"))
    : [];
  if (!index.length) globalIssues.push({ level: "error", msg: "index.json missing or empty" });
  if (!existsSync(join(DIR, "lexicon.json"))) globalIssues.push({ level: "error", msg: "lexicon.json missing" });
  const indexIds = new Set(index.map((m) => m.id));
  const fileIds = new Set(files.map((f) => f.replace(/\.json$/, "")));
  const topicIds = new Set(TOPICS.map((t) => t.id));
  for (const id of indexIds) if (!fileIds.has(id)) globalIssues.push({ level: "error", msg: `index.json lists "${id}" but there is no ${id}.json` });
  // After `build:test` the index lists only the test set and the scheduled dailies; the other puzzle files are
  // expected to sit unindexed.
  const dailyPath = join(DIR, "daily.json");
  const scheduled = new Set<string>(
    existsSync(dailyPath) ? JSON.parse(readFileSync(dailyPath, "utf8")).map((d: { id: string }) => d.id) : [],
  );
  const testIndex =
    TEST_SET.every((id) => indexIds.has(id)) && [...indexIds].every((id) => TEST_SET.includes(id) || scheduled.has(id));
  if (!testIndex) {
    for (const id of fileIds) if (!indexIds.has(id)) globalIssues.push({ level: "error", msg: `${id}.json is not in index.json` });
  }
  for (const id of fileIds) if (!topicIds.has(id)) globalIssues.push({ level: "warn", msg: `${id}.json has no topic in topics.ts (stale file?)` });
  for (const id of topicIds) if (!fileIds.has(id)) globalIssues.push({ level: "warn", msg: `topic "${id}" has no built puzzle (build failed?)` });
  if (indexIds.size !== index.length) globalIssues.push({ level: "error", msg: "index.json has duplicate ids" });
  const debut = new Set(TOPICS.filter((t) => t.debut).map((t) => t.id));
  for (const m of index) {
    if (!m.title || !m.category) globalIssues.push({ level: "error", msg: `index.json entry "${m.id}" lacks title or category` });
    // A new list waits out of random play for its first day as a daily; the flag comes from topics.ts.
    if (!!m.debut !== debut.has(m.id)) {
      globalIssues.push({ level: "error", msg: `index.json debut for "${m.id}" differs from topics.ts: build any list to refresh it` });
    }
    const file = join(DIR, `${m.id}.json`);
    if (existsSync(file) && JSON.parse(readFileSync(file, "utf8")).title !== m.title) {
      globalIssues.push({ level: "error", msg: `index.json title for "${m.id}" differs from the puzzle's` });
    }
  }

  let errors = 0;
  let warnings = 0;
  const print = (label: string, issues: Issue[]) => {
    if (!issues.length) return;
    console.log(`\n${label}`);
    for (const i of issues) {
      console.log(`  ${i.level === "error" ? "ERROR" : "warn "} ${i.msg}`);
      if (i.level === "error") errors++;
      else warnings++;
    }
  };

  print("index", globalIssues);

  // The facts as written, before a build ships them: an em dash or a missing source fails here first.
  const factFiles: Issue[] = [];
  for (const f of existsSync(FACTS_DIR) ? readdirSync(FACTS_DIR).filter((x) => x.endsWith(".json")).sort() : []) {
    let facts: Record<string, { text?: string; source?: string }>;
    try {
      facts = JSON.parse(readFileSync(join(FACTS_DIR, f), "utf8"));
    } catch (e) {
      factFiles.push({ level: "error", msg: `${f}: unreadable: ${(e as Error).message}` });
      continue;
    }
    for (const [name, fact] of Object.entries(facts)) for (const msg of factIssues(`${f} "${name}"`, fact)) factFiles.push({ level: "error", msg });
  }
  print("scripts/facts", factFiles);

  const sizes: [string, number][] = [];
  const shares: [string, ReturnType<typeof figureShare>][] = [];
  for (const f of files.sort()) {
    let p: Puzzle;
    try {
      p = JSON.parse(readFileSync(join(DIR, f), "utf8"));
    } catch (e) {
      print(f, [{ level: "error", msg: `unreadable: ${(e as Error).message}` }]);
      continue;
    }
    sizes.push([p.id, p.answers.length + p.extras.length]);
    shares.push([p.id, figureShare(p)]);
    print(`${p.id} (${p.answers.length + p.extras.length} accepted)`, checkPuzzle(p, f));
  }

  // Short rankings: how many misses outside the ranking can show a figure.
  console.log(`\nRankings of ${SHORT_RANKING} or fewer: unranked answers with a figure`);
  for (const [id, s] of shares.filter(([, s]) => s.ranked <= SHORT_RANKING && s.unranked)) {
    const pct = Math.round((100 * s.withValue) / s.unranked);
    const why = TOPICS.find((t) => t.id === id)?.noFigures;
    console.log(`  ${id.padEnd(22)} ranked ${String(s.ranked).padStart(2)}, ${s.withValue}/${s.unranked} (${pct}%)${why ? `; none: ${why}` : ""}`);
  }

  sizes.sort((a, b) => a[1] - b[1]);
  console.log(`\n${files.length} puzzles, ${index.length} in index. Smallest: ${sizes.slice(0, 5).map(([id, n]) => `${id} ${n}`).join(", ")}`);
  console.log(`${errors} error(s), ${warnings} warning(s)`);
  return errors ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main());
