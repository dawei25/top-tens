// Trains the junk-guess model from an English word list plus every puzzle in public/puzzles.
// Usage: npx tsx scripts/lexicon.ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { countryKey, countryNamed, fnv, isKnownName, isPersonWord, isPlainWord, isSlipOf, trainLexicon, type Lexicon } from "../src/game/junk";
import { editDistance, judgeGuess, normalize } from "../src/game/match";
import { capitals, countries, countryOf, DIVISIONS, isBreakaway, usStates } from "./gazetteer";
import { COUNTRY_FORMS } from "./intent";
import { TOPICS } from "./topics";
import type { Entry, Puzzle } from "../src/game/types";

/**
 * States and provinces of the countries whose cities have lists, and a few more a player may type: known names, so
 * the game never corrects one into a different answer. Not answers anywhere.
 */
const SUBDIVISIONS = [
  // Canada
  "Ontario", "Quebec", "British Columbia", "Alberta", "Manitoba", "Saskatchewan", "Nova Scotia", "New Brunswick",
  "Newfoundland and Labrador", "Prince Edward Island", "Yukon", "Northwest Territories", "Nunavut",
  // Brazil
  "Acre", "Alagoas", "Amapá", "Amazonas", "Bahia", "Ceará", "Distrito Federal", "Espírito Santo", "Goiás",
  "Maranhão", "Mato Grosso", "Mato Grosso do Sul", "Minas Gerais", "Pará", "Paraíba", "Paraná", "Pernambuco", "Piauí",
  "Rio Grande do Norte", "Rio Grande do Sul", "Rondônia", "Roraima", "Santa Catarina", "Sergipe", "Tocantins",
  // India
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Jammu and Kashmir", "Ladakh",
  // China
  "Anhui", "Fujian", "Gansu", "Guangdong", "Guizhou", "Hainan", "Hebei", "Heilongjiang", "Henan", "Hubei", "Hunan",
  "Jiangsu", "Jiangxi", "Jilin", "Liaoning", "Qinghai", "Shaanxi", "Shandong", "Shanxi", "Sichuan", "Yunnan",
  "Zhejiang", "Guangxi", "Inner Mongolia", "Ningxia", "Xinjiang", "Tibet",
  // Australia
  "New South Wales", "Victoria", "Queensland", "Western Australia", "South Australia", "Tasmania",
  "Northern Territory",
  // Japan's prefectures, most named like their capital ("kanagawa" was offered as Kanazawa on japan-cities: list judge,
  // Dec 6)
  ...DIVISIONS.Japan,
  // United Kingdom
  "England", "Scotland", "Wales", "Northern Ireland",
  // Former countries and historic lands ("prussia" was corrected to Russia on a country list)
  "Prussia", "Yugoslavia", "Czechoslovakia", "Austria-Hungary", "Ottoman Empire", "Rhodesia", "Bohemia", "Bavaria",
  "Catalonia", "Kurdistan", "Siberia", "Scandinavia", "Mesopotamia",
];

const require = createRequire(import.meta.url);

/** JSON files in public/puzzles that are not puzzles: the index, this lexicon, the daily schedule, par scores. */
export const NOT_PUZZLES = new Set(["index.json", "lexicon.json", "daily.json", "par.json"]);

/**
 * Real names that are not answers, one file per list (`knownOnly` in topics.ts; build.ts writes them): every Netflix
 * original, though only seasons with a figure are answers. Known names, and counted like pool names for plain words.
 */
export const KNOWN_DIR = join(import.meta.dirname, "known");

/**
 * Every name and alias in the bank. `ranked` is the part from the source tables (ranked entries); the rest are
 * unranked pool members (universes, other tables, category members), thousands of them in some puzzles.
 */
export function bankNames(dir: string): Bank {
  const ranked: string[] = [];
  const all: string[] = [];
  /** Names of top-10 answers, and of every ranked person (lists with `people`). */
  const namesOfNote: string[] = [];
  const figured: string[] = [];
  const people: string[] = [];
  const slips: [string, string][] = [];
  // Passwords are keyboard mash on purpose: "qwerty" stays junk everywhere else.
  const notWords = new Set(TOPICS.filter((t) => t.notWords).map((t) => `${t.id}.json`));
  const peopleLists = new Set(TOPICS.filter((t) => t.people).map((t) => `${t.id}.json`));
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || NOT_PUZZLES.has(f) || notWords.has(f)) continue;
    const p: Puzzle = JSON.parse(readFileSync(join(dir, f), "utf8"));
    // Lists of people, and lists of names ("boys' names", "surnames"): every entry is someone's name.
    const ofPeople = peopleLists.has(f) || /\bnames$/i.test(p.noun ?? "");
    for (const e of [...p.answers, ...p.extras]) {
      const forms = [e.name, ...e.aliases];
      all.push(...forms);
      if (e.rank > 0) ranked.push(...forms);
      if ((e.rank > 0 && e.rank <= 10) || (e.rank > 0 && peopleLists.has(f))) namesOfNote.push(e.name);
      if (e.rank > 0 || e.value) figured.push(e.name);
      if (ofPeople) people.push(e.name);
      slips.push(...misspellings(e.name, e.aliases));
    }
    const known = join(KNOWN_DIR, f);
    if (existsSync(known)) all.push(...(JSON.parse(readFileSync(known, "utf8")) as string[]));
  }
  return { ranked, all, namesOfNote, figured, people, slips };
}

export interface Bank {
  ranked: string[];
  all: string[];
  namesOfNote: string[];
  /** Names of entries that show a figure when named: ranked ones, and unranked ones with a value. */
  figured: string[];
  /** Names on lists of people and lists of names. */
  people?: string[];
  /** Misspelling aliases with the name they misspell, normalized (`misspellings`). */
  slips?: [string, string][];
}

/**
 * Country forms that name a language (topics' `notCountryForms`, normalized: "russian", "nepali", "georgian"): on a list
 * about languages such a word is the language, free.
 */
const LANGUAGE_FORMS = new Set(TOPICS.flatMap((t) => t.notCountryForms ?? []).map(normalize));

/** Every country's name and usual forms, normalized ("kyrgyzstan", "kirghizia", "kyrgyz republic"). */
let countryNameSet: Set<string> | undefined;
function isCountryForm(s: string): boolean {
  countryNameSet ??= new Set([...countries().map((c) => normalize(c.name)), ...countryForms().flat()]);
  return countryNameSet.has(s);
}

/**
 * An entry's aliases that misspell its own name, or one of its aliases that is a country's usual name, within two edits
 * ("Afganistan" for Afghanistan, "Missisippi" for Mississippi, "Kirgizia" for Kirghizia), with that name; normalized.
 * Spacing variants ("Spider Man") aren't misspellings. Such an alias is a known name (it's in the bank), yet typed on a
 * list that lacks it, it is still that entry misspelled: the matcher lets it correct to an entry that has the name
 * (`isSlipOf` in src/game/junk.ts) and to nothing else. A country's usual names count, not only the one it's listed
 * under: "kirgizia" is one letter from "Kirghizia", Kyrgyzstan's alias on winter-olympics-countries, and once
 * coldest-countries made it a known name it read as a name of its own there (the lexicon retrain, Nov 22). Other
 * aliases don't: one entry's aliases may name different things ("FF7" and "FF8" on Final Fantasy).
 *
 * A demonym that names a language is a word of its own, never a slip of a country's name, though "Russian" is one letter
 * from Russia: on a list where a language's name is free, "russian" was still offered as Russia to confirm
 * (languages-countries' judge, Nov 20). As a country's alias it neither slips nor is slipped to; as a language's own name
 * it is (French's "Frrench"). Demonyms that are no language ("tajikistani", "nigerian") still slip to their country, as
 * they always did.
 */
export function misspellings(name: string, aliases: string[]): [string, string][] {
  const n = normalize(name);
  const others = [...new Set(aliases.map(normalize))].filter((f) => f && f !== n && !LANGUAGE_FORMS.has(f));
  const targets = [n, ...others.filter(isCountryForm)];
  const out: [string, string][] = [];
  for (const s of others) {
    for (const x of targets) {
      if (x === s || s.replace(/ /g, "") === x.replace(/ /g, "") || Math.abs(s.length - x.length) > 2) continue;
      if (editDistance(s, x) <= 2) out.push([s, x]);
    }
  }
  return out;
}

/**
 * Words of people's names, four letters or more ("alcaraz", "jeremy", "johnston"): typed alone, someone's name. The
 * matcher corrects such a word only by one slip, onto an entry whose own name is that close, and on a list of names
 * not at all ("johnston" is not Johnson, "jeremy" not Jeffrey).
 */
export function personWords(names: string[]): string[] {
  const out = new Set<string>();
  for (const n of names) for (const w of normalize(n).split(" ")) if (w.length >= 4 && !/\d/.test(w)) out.add(w);
  return [...out].sort();
}

/** Every usual form of a country with its name, normalized: "nippon" → "japan", "uk" → "united kingdom". */
export function countryForms(): [string, string][] {
  const out = new Map<string, string>();
  for (const [name, ...forms] of COUNTRY_FORMS) for (const f of forms) out.set(normalize(f), normalize(name));
  for (const c of countries()) for (const a of c.aliases) if (!out.has(normalize(a))) out.set(normalize(a), normalize(c.name));
  for (const [f, n] of [...out]) if (!f || f === n) out.delete(f);
  return [...out];
}

/** A list of countries: its noun says so ("countries", "countries and territories"). */
const ofCountries = (p: Puzzle) => /^countries\b/.test(normalize(p.noun ?? ""));

/**
 * Every other name the lists of countries give a country, with that country's name (countries-list's), normalized:
 * coldest-countries' "Kirghizstan", "Tadzhikistan" and "Eesti Vabariik", languages-countries' "Aland Islands" (its
 * name there), and the shared forms. Once the lexicon knew them they were names of their own to the matcher, so on
 * another list of countries, whose own aliases lack them, "kirghizstan" read as a name the list doesn't rank, though
 * Kyrgyzstan is there (the lexicon retrain, Nov 22); the matcher reads such a name as that country
 * (`Lexicon.countryAliases`). Left out: forms that name a language ("russian" stays free on languages-countries), the
 * UK's nations and other parts of countries (SUBDIVISIONS: "wales" is not the UK on golf-countries, where England and
 * Scotland rank), a form two countries share ("Congo"), another country's own name, and an entry named by a short
 * code ("ROC", the Russian athletes on winter-olympics-countries, is no Taiwan). A list's alias counts once two lists
 * of countries give it: one list's topic redirects ("Austrian wine" on wine-countries, "Russian Armed Forces" on
 * military-spending) aren't the country on every other list. Nor does a form two letters or fewer from another
 * country's name: "irak" stays as ambiguous as it looks, Iran or Iraq, as its stored slip keeps it (`Lexicon.slips`).
 */
export function countryAliases(dir: string): [string, string][] {
  /** form → country → where it is said: "shared" (COUNTRY_FORMS, countries-list) or the lists' ids. */
  const claims = new Map<string, Map<string, Set<string>>>();
  const claim = (form: string, country: string, by: string) => {
    const f = normalize(form);
    if (!f) return;
    let of = claims.get(f);
    if (!of) claims.set(f, (of = new Map()));
    let set = of.get(normalize(country));
    if (!set) of.set(normalize(country), (set = new Set()));
    set.add(by);
  };
  for (const line of COUNTRY_FORMS) {
    const c = line.map((f) => countryOf(f)).find(Boolean);
    if (c) for (const f of line) claim(f, c.name, "shared");
  }
  for (const c of countries()) {
    const own = countryOf(c.name);
    if (own) for (const a of c.aliases) claim(a, own.name, "shared");
  }
  const parts = new Set(SUBDIVISIONS.map(normalize));
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || NOT_PUZZLES.has(f)) continue;
    const p: Puzzle = JSON.parse(readFileSync(join(dir, f), "utf8"));
    if (!ofCountries(p)) continue;
    for (const e of [...p.answers, ...p.extras]) {
      if (/^[A-Z]{2,4}$/.test(e.name) || parts.has(normalize(e.name))) continue;
      const c = countryOf(e.name);
      if (c) for (const a of [e.name, ...e.aliases]) claim(a, c.name, p.id);
    }
  }
  const names = new Set(countries().map((c) => normalize(countryOf(c.name)?.name ?? c.name)));
  const near = (f: string, c: string) => [...names].some((n) => n !== c && Math.abs(n.length - f.length) <= 2 && editDistance(f, n) <= 2);
  const out: [string, string][] = [];
  for (const [f, of] of claims) {
    if (of.size !== 1 || names.has(f) || LANGUAGE_FORMS.has(f) || parts.has(f)) continue;
    const [[c, by]] = of;
    if (f !== c && (by.has("shared") || by.size >= 2) && !near(f, c)) out.push([f, c]);
  }
  return out.sort((a, b) => a[0].localeCompare(b[0]));
}

/**
 * Ordinary English words (3+ letters) that are a whole word of some name or alias in the bank but no name themselves:
 * "humans" (Destroy All Humans!), "water" (Avatar: The Way of Water), "trees" (Trees of Mystery). Typed alone they
 * mean the word, so the matcher doesn't read them as part of a longer name (src/game/junk.ts, `isPlainWord`). Words of
 * aliases count too: the matcher reads only names' words, but a word typed alone also never becomes a typo of one
 * ("water" is not Walter Masterson).
 *
 * Names keep their readings: `known`, the full names and aliases of ranked entries and places ("jordan", "china",
 * "avengers"), and every word of `namesOfNote`, the top-10 answers and ranked people. There a word alone is how
 * players name the answer: "cowboys" is the Dallas Cowboys, "pizza" Pizza Hut, "shark" Baby Shark, "swift" Taylor
 * Swift, "rose" Pete Rose. Without that, 240 such readings of top-10 answers were lost, and some became typos of
 * something else ("dragon" Doraemon).
 *
 * Unranked pool members are not in `known` (see `bankPlainWords`). Such an entry still matches when typed in full.
 */
export function plainWords(names: string[], known: Set<string>, namesOfNote: string[], dictionary: string[]): string[] {
  const english = new Set(dictionary.map((w) => normalize(w)).filter((w) => w.length >= 3 && !w.includes(" ")));
  const noted = new Set(namesOfNote.flatMap((n) => normalize(n).split(" ")));
  const out = new Set<string>();
  for (const n of names) {
    for (const w of normalize(n).split(" ")) {
      if (w.length >= 3 && english.has(w) && !known.has(w) && !noted.has(w)) out.add(w);
    }
  }
  return [...out].sort();
}

/**
 * The bank's plain words. Ranked names and aliases and places (`regions`) are names; unranked pool members mostly
 * aren't: thousands of them have articles, and an obscure one called "Humans" or "Music" is not what a player typing
 * the word means ("humans" no longer offers Destroy All Humans!).
 *
 * Words of top-10 answers and of names with a figure are plain here too: the matcher keeps them readable on the list
 * where such an entry is (`notableWords` in src/game/match.ts), so "swift" is Taylor Swift on Spotify artists and
 * "rainier" Mount Rainier on national parks, while "steel" on theme parks is not Steel Pier just because a film list
 * ranks Man of Steel (cycle 6: per list, not across the bank).
 */
export function bankPlainWords(bank: Bank, regions: string[], dictionary: string[]): string[] {
  const names = new Set([...bank.ranked, ...regions].map(normalize).filter(Boolean));
  return plainWords(bank.all, names, [], dictionary);
}

/** Every puzzle in the directory, but the lists of literal strings (`notWords`), which the lexicon never learns. */
function bankPuzzles(dir: string): Puzzle[] {
  const notWords = new Set(TOPICS.filter((t) => t.notWords).map((t) => `${t.id}.json`));
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !NOT_PUZZLES.has(f) && !notWords.has(f))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Puzzle);
}

/** Lists that take every country as an answer (`universe: "countries"`): the lists of countries, islands, world-cup-wins. */
const COUNTRY_UNIVERSE = new Set(TOPICS.filter((t) => [t.universe ?? []].flat().includes("countries")).map((t) => t.id));

/** Entries that are no country though one of their names is a country's (topics' `notCountries`), by list. */
const NOT_COUNTRIES = new Map(TOPICS.map((t) => [t.id, new Set(t.notCountries ?? [])]));

/**
 * The country an entry of a country list is (countries-list's name), if it is one: on a list of countries or one that
 * takes every country (`COUNTRY_UNIVERSE`), an entry named like a country, but not by a short code ("ROC") nor as a
 * part of one ("England"), nor one its topic says is no country (`notCountries`), nor a breakaway state the table
 * lists apart (Abkhazia, a row of its own on countries-population, is no name of Georgia's).
 */
function entryCountry(e: Entry, p: Puzzle): string | undefined {
  if (!ofCountries(p) && !COUNTRY_UNIVERSE.has(p.id)) return undefined;
  if (/^[A-Z]{2,4}$/.test(e.name) || NOT_COUNTRIES.get(p.id)?.has(e.name) || isBreakaway(e.name)) return undefined;
  if (SUBDIVISIONS.some((s) => normalize(s) === normalize(e.name))) return undefined;
  return countryOf(e.name)?.name;
}

/**
 * What a retrain takes from the country lists: every name a country list gives a country (`entryCountry`), judged on
 * every country list with that country, with the lexicon `before` and `after`. Each name that found the country before
 * and no longer does is "id: "name" (country): before -> after" (the lexicon retrain, Dec 6: peak-countries gave
 * Kyrgyzstan "Qirghizistan", which then found nothing on coldest-countries, and Nepal "Nepalese Republic", which
 * stopped finding Nepal on islands and world-cup-wins: known names, never corrected into an answer).
 *
 * Only the pairs whose reading the retrain narrows are judged, which keeps it fast: a name newly known (raw or without
 * spaces), or newly a plain word or someone's name, or that lost its country form, its country alias, or a stored
 * misspelling of one of that entry's names. A name the lexicon forgets reads at least as freely as before.
 */
export function lostCountries(dir: string, before: Lexicon, after: Lexicon): string[] {
  const puzzles = bankPuzzles(dir);
  /** Each name country lists give a country, as first written, with every country it is given to. */
  const forms = new Map<string, { text: string; countries: Set<string> }>();
  for (const p of puzzles) {
    for (const e of [...p.answers, ...p.extras]) {
      const c = entryCountry(e, p);
      if (!c) continue;
      for (const a of [e.name, ...e.aliases]) {
        const s = normalize(a);
        if (!s) continue;
        if (!forms.has(s)) forms.set(s, { text: a, countries: new Set() });
        forms.get(s)!.countries.add(c);
      }
    }
  }
  /** Each pair to judge: a list, a name it doesn't give, and that list's entries for the name's countries. */
  const pairs: { p: Puzzle; text: string; mine: Entry[] }[] = [];
  for (const p of puzzles) {
    const entries = new Map<string, Entry[]>();
    for (const e of [...p.answers, ...p.extras]) {
      const c = entryCountry(e, p);
      if (c) entries.set(c, [...(entries.get(c) ?? []), e]);
    }
    if (!entries.size) continue;
    const own = new Set([...p.answers, ...p.extras].flatMap((e) => [e.name, ...e.aliases].map(normalize)));
    for (const [s, { text, countries: cs }] of forms) {
      const mine = [...cs].flatMap((c) => entries.get(c) ?? []);
      if (mine.length && !own.has(s)) pairs.push({ p, text, mine });
    }
  }
  // One lexicon at a time: the matcher keeps one lexicon's lookups at hand, and alternating rebuilds them each call.
  const reading = (lex: Lexicon) =>
    pairs.map(({ text, mine }) => ({
      known: isKnownName(text, lex) || isKnownName(normalize(text).replace(/ /g, ""), lex),
      plain: isPlainWord(text, lex),
      person: isPersonWord(text, lex),
      form: countryKey(text, lex),
      alias: countryNamed(text, lex),
      slips: mine.flatMap((e) => [e.name, ...e.aliases]).filter((n) => isSlipOf(text, n, lex)).join("|"),
    }));
  const [was, now] = [reading(before), reading(after)];
  const narrowed = pairs.filter((_, i) => {
    const [a, b] = [was[i], now[i]];
    return (
      (b.known && !a.known) || (b.plain && !a.plain) || (b.person && !a.person) || a.form !== b.form || a.alias !== b.alias ||
      a.slips.split("|").some((n) => n && !b.slips.split("|").includes(n))
    );
  });
  const said = (r: ReturnType<typeof judgeGuess>) =>
    "entry" in r ? `${r.kind} ${r.entry.name}` : r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
  const lands = (r: ReturnType<typeof judgeGuess>, mine: Entry[]) =>
    ("entry" in r ? [r.entry.name] : r.kind === "typo" ? r.suggestions : []).some((n) => mine.some((e) => e.name === n));
  const found = narrowed
    .map((x) => ({ ...x, was: judgeGuess(x.text, x.p, new Set(), before) }))
    .filter((x) => lands(x.was, x.mine));
  return found.flatMap(({ p, text, mine, was: r }) => {
    const n = judgeGuess(text, p, new Set(), after);
    const cs = [...new Set(mine.map((e) => entryCountry(e, p)))].join(", ");
    return lands(n, mine) ? [] : [`${p.id}: "${text}" (${cs}): ${said(r)} -> ${said(n)}`];
  });
}

/**
 * Names (normalized) that only country lists give a country (`entryCountry`): no shared form of a country
 * (COUNTRY_FORMS, countries-list's), no place or region in `names`, and no name or alias of anything else in the bank,
 * known-only names included. The lexicon leaves them out of its known names. Known, such a name was a name of its own
 * on every list that doesn't give it, so never corrected into the country it means: once peak-countries gave Kyrgyzstan
 * "Qirghizistan", coldest-countries stopped finding Kyrgyzstan by it, and islands and world-cup-wins stopped finding
 * Nepal by "Nepalese Republic" (the lexicon retrain, Dec 6). Unknown, it reads as it did before any list gave it: a
 * misspelling or a longer form of the country, where it is one. On a list of countries, a name that two such lists
 * give is still that country (`countryAliases`, read by the matcher whether or not the name is known), so every
 * country list either reads such a name as its country or reads it as the lexicon never saw it (`lostCountries`).
 */
export function countryListNames(dir: string, names: string[]): Set<string> {
  const claimed = new Set<string>();
  const other = new Set<string>([...names, ...countries().flatMap((c) => [c.name, ...c.aliases]), ...COUNTRY_FORMS.flat()].map(normalize));
  for (const [f, n] of countryForms()) other.add(f).add(n);
  for (const p of bankPuzzles(dir)) {
    for (const e of [...p.answers, ...p.extras]) {
      // A row's own name is a name of its own, whatever country it is.
      other.add(normalize(e.name));
      const mine = entryCountry(e, p) ? claimed : other;
      for (const f of e.aliases) mine.add(normalize(f));
    }
    const known = join(KNOWN_DIR, `${p.id}.json`);
    if (existsSync(known)) for (const f of JSON.parse(readFileSync(known, "utf8")) as string[]) other.add(normalize(f));
  }
  return new Set([...claimed].filter((s) => s && !other.has(s)));
}

/** The lexicon public/puzzles/lexicon.json holds, trained on the puzzles in the directory; says what it was trained on. */
export function buildLexicon(dir: string): { lexicon: Lexicon; summary: string } {
  const words: string[] = require("an-array-of-english-words");
  // Countries and capitals too, so "Fiji" or "Ljubljana" never reads as junk.
  const places = [...countries().flatMap((c) => [c.name, ...c.aliases]), ...capitals()];
  const bank = bankNames(dir);
  const { ranked, all } = bank;
  // The letter model learns from the ranked names only, so huge unranked pools (every YouTuber with an article)
  // don't skew what a plausible word looks like. Every name still counts as known.
  // Weight 2, not the default 5: the ranked bank is several times bigger than when the threshold was tuned.
  const lex = trainLexicon(words, [...ranked, ...places], 2);
  // States and provinces are real names too: "amazonas" must not be corrected into the city Arapongas.
  const regions = [...places, ...SUBDIVISIONS, ...usStates().map((s) => s.name)];
  // Every name in the bank is known, but the names only country lists give a country (`countryListNames`).
  const countryOnly = countryListNames(dir, regions);
  const known = new Set<string>();
  for (const n of [...ranked, ...all, ...regions]) {
    const s = normalize(n);
    if (s && !countryOnly.has(s)) known.add(fnv(s).toString(36));
  }
  lex.names = [...known].join(" ");
  const plain = bankPlainWords(bank, regions, words);
  const h = (s: string) => fnv(s).toString(36);
  const slips = [...new Set((bank.slips ?? []).map(([s, n]) => h(`${s}>${n}`)))];
  const people = personWords(bank.people ?? []);
  const forms = countryForms();
  const aliases = countryAliases(dir);
  // `words`, `slips`, `people`, `countries` and `countryAliases` are optional in the Lexicon format: older lexicons
  // don't have them.
  const lexicon: Lexicon = {
    ...lex,
    words: plain.map(h).join(" "),
    slips: slips.join(" "),
    people: people.map(h).join(" "),
    countries: forms.map(([f, n]) => `${h(f)}:${h(n)}`).join(" "),
    countryAliases: aliases.map(([f, n]) => `${h(f)}:${h(n)}`).join(" "),
  };
  if (process.env.WORDS_LOG) writeFileSync(process.env.WORDS_LOG, plain.join("\n") + "\n");
  const summary = `${all.length + places.length} names, ${plain.length} plain words, ${slips.length} misspellings, ${people.length} people's words, ${aliases.length} country aliases`;
  return { lexicon, summary };
}

/** Writes public/puzzles/lexicon.json; says what it was trained on. */
export function writeLexicon(dir: string): string {
  const { lexicon, summary } = buildLexicon(dir);
  writeFileSync(join(dir, "lexicon.json"), JSON.stringify(lexicon));
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = join(import.meta.dirname, "..", "public", "puzzles");
  // A name a country list gives a country that found it before the retrain and doesn't now (`lostCountries`).
  const file = join(dir, "lexicon.json");
  const before = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Lexicon) : undefined;
  console.log(`lexicon trained on ${writeLexicon(dir)}`);
  const lost = before ? lostCountries(dir, before, JSON.parse(readFileSync(file, "utf8")) as Lexicon) : [];
  if (lost.length) {
    console.error(`${lost.length} names no longer find their country (scripts/lexicon.ts lostCountries):\n${lost.join("\n")}`);
    process.exitCode = 1;
  }
}
