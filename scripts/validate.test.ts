import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Entry, Puzzle } from "../src/game/types";
import { UNIVERSES, whereIs } from "./gazetteer";
import { TOPICS, type Topic } from "./topics";
import {
  checkPuzzle,
  COUNTRY_JUNK_FROM,
  COUNTRY_TWICE_FROM,
  countryAliasOnState,
  countryJunkAliases,
  countryFieldIssues,
  countryTwice,
  elsewhereErrors,
  FACTS_REQUIRED_FROM,
  factIssues,
  factsWithoutPlace,
  figureShare,
  figurelessCountries,
  invertedName,
  missingNicknames,
  NOUN_PLACE_FROM,
  nounPlaceAliases,
  PLACES_NOUN,
  RANKED_BELOW_FROM,
  rankedBelowUnranked,
  REGION_REQUIRED_FROM,
  regionGaps,
  shortPool,
  SYMBOL_ALIAS_FROM,
  symbolAliases,
  textRowsBelowTable,
  undeclaredRegion,
} from "./validate";

const fact = { text: "A plain fact.", source: "https://en.wikipedia.org/wiki/Example" };

/** A minimal valid puzzle: ranks 1-10 with facts, ranks up to `ranked`, and `unranked` rank-0 answers (`values` with a figure). */
function puzzle(opts: { ranked?: number; unranked?: number; values?: number; asOf?: string } = {}): Puzzle {
  const { ranked = 10, unranked = 20, values = 5, asOf = FACTS_REQUIRED_FROM } = opts;
  const entry = (rank: number, name: string): Entry => ({ rank, name, aliases: [`${name} alias`], value: String(1000 - rank), n: 1000 - rank });
  const top = Array.from({ length: 10 }, (_, i) => ({ ...entry(i + 1, `Answer ${i + 1}`), fact }));
  const more = Array.from({ length: ranked - 10 }, (_, i) => entry(11 + i, `Answer ${11 + i}`));
  const rest = Array.from({ length: unranked }, (_, i): Entry => ({
    rank: 0,
    name: `Other ${i + 1}`,
    aliases: [],
    ...(i < values ? { value: `#${i + 1} in 2024` } : {}),
  }));
  return {
    id: "test-list",
    title: "Test list",
    prompt: "Name the 10 test things",
    noun: "things",
    category: "Oddball",
    source: { name: "Wikipedia: Test", url: "https://en.wikipedia.org/wiki/Test", asOf },
    answers: top,
    extras: [...more, ...rest],
  };
}

const errors = (p: Puzzle, topic?: Partial<Topic>) =>
  checkPuzzle(p, "test-list.json", topic as Topic | undefined)
    .filter((i) => i.level === "error")
    .map((i) => i.msg);
const warnings = (p: Puzzle, topic?: Partial<Topic>) =>
  checkPuzzle(p, "test-list.json", topic as Topic | undefined)
    .filter((i) => i.level === "warn")
    .map((i) => i.msg);

describe("validate: facts", () => {
  it("passes a list whose top 10 all have sourced facts", () => {
    expect(errors(puzzle())).toEqual([]);
  });

  it("fails a list built under the rule with a top-10 answer missing its fact", () => {
    const p = puzzle();
    delete p.answers[3].fact;
    expect(errors(p)).toEqual([expect.stringContaining("without a fact: #4 Answer 4")]);
  });

  it("only warns for a list built before the rule", () => {
    const p = puzzle({ asOf: "2026-10-30" });
    delete p.answers[3].fact;
    expect(errors(p)).toEqual([]);
    expect(warnings(p)).toContainEqual(expect.stringContaining("without a fact: #4 Answer 4"));
  });

  it("fails a fact with an em dash or without a source URL", () => {
    const p = puzzle();
    p.answers[0].fact = { text: "Big — really big.", source: "https://en.wikipedia.org/wiki/A" };
    p.answers[1].fact = { text: "No source.", source: "" };
    p.answers[2].fact = { text: "Not a URL.", source: "Wikipedia" };
    expect(errors(p)).toEqual([
      "#1 Answer 1: fact has an em dash",
      "#2 Answer 2: fact has no source URL",
      "#3 Answer 3: fact has no source URL",
    ]);
  });

  it("checks facts as written in scripts/facts too", () => {
    expect(factIssues('x.json "A"', { text: "Fine.", source: "https://en.wikipedia.org/wiki/A" })).toEqual([]);
    expect(factIssues('x.json "A"', { text: "A — B", source: "https://en.wikipedia.org/wiki/A" })).toEqual(['x.json "A": fact has an em dash']);
    expect(factIssues('x.json "A"', { text: "", source: undefined })).toEqual([
      'x.json "A": fact has no text',
      'x.json "A": fact has no source URL',
    ]);
  });

  it("fails a prompt with an em dash", () => {
    const p = puzzle();
    p.prompt = "Name the 10 things — all of them";
    expect(errors(p)).toContain("prompt has an em dash");
  });
});

// Owner, Nov 18 (painters): famous painters read "isn't in this ranking", because the pool was the 43 on one table.
describe("validate: people and works lists with a short pool", () => {
  const pool = (n: number) => ({ answers: [], extras: Array.from({ length: n }, (_, i) => ({ rank: i + 1, name: `P${i}`, aliases: [] })) });
  it("warns on a list of people or works under 60 answers", () => {
    expect(shortPool(pool(43), { people: true, noun: "painters" })).toMatch(/only 43 painters accepted/);
    expect(shortPool(pool(12), { works: true, noun: "Netflix series" })).toMatch(/textRows/);
  });
  it("leaves big pools, other lists and complete short ones alone", () => {
    expect(shortPool(pool(73), { people: true, noun: "painters" })).toBeUndefined();
    expect(shortPool(pool(30), { noun: "MLB teams" })).toBeUndefined();
    expect(shortPool(pool(31), { works: true, noun: "Pixar films", fullPool: "every Pixar feature" })).toBeUndefined();
  });
  it("passes every people or works list built now, or names it", () => {
    const short = TOPICS.filter((t) => {
      try {
        return shortPool(JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${t.id}.json`), "utf8")), t);
      } catch {
        return false;
      }
    }).map((t) => t.id);
    // Reported (Nov 18), not yet fixed: athletes-earnings keeps past stars free on purpose (judge, cycle 4); Netflix's
    // views exist only for its top 10; tiktok-accounts was Nov 20's Blitz, too close to rebuild. film-directors (Dec 14,
    // 57) says why it is short in `fullPool` (coordinator, Dec 14).
    expect(short.sort()).toEqual(["athletes-earnings", "netflix-seasons", "tiktok-accounts"]);
  });
});

describe("validate: countries with no figure on a list ranked through its table", () => {
  // oldest-populations (list judge, Jan 1): Vatican City, on no row of the CIA table, cost a life as "outside the top
  // 196", a claim the source never makes.
  const countries = { universe: "countries" as const };
  it("names them when the table ranks most of the universe", () => {
    expect(figurelessCountries(puzzle({ ranked: 196, unranked: 2, values: 1 }), countries)).toHaveLength(1);
    expect(figurelessCountries(puzzle({ ranked: 60, unranked: 20, values: 0 }), countries)).toHaveLength(20);
  });
  it("leaves a top N alone, and a list that says why or takes only its tables' countries", () => {
    // A top 50 with 200 countries left out says nothing about them.
    expect(figurelessCountries(puzzle({ ranked: 50, unranked: 200, values: 0 }), countries)).toEqual([]);
    expect(figurelessCountries(puzzle({ ranked: 20, unranked: 3, values: 0 }), countries)).toEqual([]);
    for (const topic of [
      { ...countries, unlistedValue: "none" },
      { ...countries, noFigures: "none has one" },
      { ...countries, universeNamesOnly: true },
      { universe: "us-states" as const },
      undefined,
    ]) {
      expect(figurelessCountries(puzzle({ ranked: 196, unranked: 2, values: 0 }), topic)).toEqual([]);
    }
  });
  it("passes the new lists of Jan 1", () => {
    for (const id of ["oldest-populations", "population-2100"]) {
      const p = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${id}.json`), "utf8"));
      expect(figurelessCountries(p, TOPICS.find((t) => t.id === id)), id).toEqual([]);
    }
  });
});

describe("validate: figures for misses", () => {
  it("counts ranked answers and unranked ones with a figure", () => {
    expect(figureShare(puzzle({ ranked: 15, unranked: 8, values: 3 }))).toEqual({ ranked: 15, unranked: 8, withValue: 3 });
  });

  it("fails a short ranking whose unranked answers have no figure", () => {
    expect(errors(puzzle({ ranked: 10, unranked: 20, values: 0 }))).toEqual([expect.stringContaining("the ranking stops at 10")]);
    expect(errors(puzzle({ ranked: 25, unranked: 20, values: 0 }))).toEqual([expect.stringContaining("the ranking stops at 25")]);
  });

  it("passes when some unranked answers show a figure, the ranking is long, or the topic says why not", () => {
    expect(errors(puzzle({ ranked: 10, unranked: 20, values: 1 }))).toEqual([]);
    expect(errors(puzzle({ ranked: 26, unranked: 20, values: 0 }))).toEqual([]);
    expect(errors(puzzle({ ranked: 10, unranked: 0 }))).toEqual([]);
    const topic = { id: "test-list", category: "Oddball" as const, noFigures: "every other thing has none" };
    expect(errors(puzzle({ ranked: 10, unranked: 20, values: 0 }), topic)).toEqual([]);
  });
});

describe("validate: ranks past the top 10", () => {
  it("lets a tie share its rank, and nothing else", () => {
    const p = puzzle({ ranked: 14 });
    // #12 and #13 tie: both #12, then #14.
    Object.assign(p.extras[2], { rank: 12, n: p.extras[1].n });
    expect(errors(p)).toEqual([]);
    p.extras[2].n = 1;
    expect(errors(p)).toEqual([expect.stringContaining("extras rank jumps from 12 to 12")]);
  });

  it("flags a universe member that is a ranked answer under another name", () => {
    const p = puzzle();
    p.extras.push({ rank: 11, name: "Djibouti City", aliases: [] }, { rank: 0, name: "Djibouti", aliases: [] });
    expect(warnings(p, { id: "test-list", universe: "capitals" })).toContainEqual(
      expect.stringContaining('"Djibouti City" and unranked "Djibouti" may be the same answer'),
    );
  });
});

describe("validate: value formats", () => {
  it("fails a ranked figure missing the currency sign the others show", () => {
    const p = puzzle();
    for (const e of [...p.answers, ...p.extras]) if (e.rank) e.value = `$${e.value}`;
    expect(errors(p)).toEqual([]);
    p.answers[6].value = "940,300,000";
    expect(errors(p)).toEqual(['#7 Answer 7: value "940,300,000" lacks the currency sign the others show']);
  });
});

describe("validate: placeholder rows", () => {
  it("fails an answer that is a title not announced yet", () => {
    const p = puzzle();
    p.extras[0].name = "Untitled Peaky Blinders sequel series";
    p.extras[1].name = "Awaiting release";
    expect(errors(p)).toEqual([
      expect.stringContaining('"Untitled Peaky Blinders sequel series": a placeholder'),
      expect.stringContaining('"Awaiting release": a placeholder'),
    ]);
  });
});

describe("validate: company suffixes", () => {
  // Brands' judge (Nov 20): Apple's redirect " Inc." (its logo, then the suffix) made "inc" score #1 Apple, as
  // " Inc." had on market-cap-peak. A suffix alone is no name, on any list.
  it("fails an alias that is only a company suffix, ranked or not", () => {
    const p = puzzle();
    p.answers[0] = { ...p.answers[0], name: "Apple", aliases: ["Apple Inc.", " Inc."] };
    p.extras[0] = { ...p.extras[0], name: "Tiffany & Co.", aliases: ["Tiffany", "& Co."] };
    p.extras[1] = { ...p.extras[1], name: "Toyota", aliases: ["Toyota Motor Corp.", "Corp.", "Ltd", "LLC", "Co."] };
    expect(errors(p)).toEqual([
      expect.stringContaining('#1 "Apple": alias " Inc." is only a company suffix'),
      expect.stringContaining('"Tiffany & Co.": alias "& Co." is only a company suffix'),
      expect.stringContaining('"Toyota": alias "Corp." is only a company suffix'),
      expect.stringContaining('"Toyota": alias "Ltd" is only a company suffix'),
      expect.stringContaining('"Toyota": alias "LLC" is only a company suffix'),
      expect.stringContaining('"Toyota": alias "Co." is only a company suffix'),
    ]);
  });

  it("leaves codes and symbols written otherwise alone", () => {
    const p = puzzle();
    p.answers[0] = { ...p.answers[0], name: "Colorado", aliases: ["CO"] };
    p.answers[1] = { ...p.answers[1], name: "Silver", aliases: ["Ag"] };
    p.answers[2] = { ...p.answers[2], name: "Kevin Garnett", aliases: ["KG"] };
    p.answers[3] = { ...p.answers[3], name: "Inc. (magazine)", aliases: ["Inc. magazine", "Apple Inc."] };
    expect(errors(p)).toEqual([]);
  });

  it("warns when topics.ts gives aliases for a name that is no entry", () => {
    const p = puzzle();
    expect(warnings(p, { aliases: { "Answer 3": ["Third"], "Answer Thirty": ["Thirtieth"] } })).toEqual(
      expect.arrayContaining([expect.stringContaining('aliases for "Answer Thirty", which is no entry')]),
    );
    expect(warnings(p, { aliases: { "Answer 3": ["Third"], "Other 2": ["Second other"] } }).join("\n")).not.toContain("which is no entry");
  });
});

describe("validate: text in the wrong code page", () => {
  // Painters' judge: Paul Gauguin had "Eugčne Henri Paul Gauguin" (Eugène written in Windows-1252, read as 1250).
  it("fails an alias or a name that reads as mangled encoding, ranked or not", () => {
    const p = puzzle();
    p.answers[4] = { ...p.answers[4], name: "Paul Gauguin", aliases: ["Eugene Henri Paul Gauguin", "Eugčne Henri Paul Gauguin"] };
    p.extras[0] = { ...p.extras[0], name: "Paul Cézanne", aliases: ["CÃ©zanne"] };
    p.extras[1] = { ...p.extras[1], name: "Eug�ne Delacroix", aliases: [] };
    expect(errors(p)).toEqual([
      expect.stringContaining('#5 "Paul Gauguin": alias "Eugčne Henri Paul Gauguin" is mangled text ("Eugčne" is "Eugène"'),
      expect.stringContaining('alias "CÃ©zanne" is mangled text (UTF-8 read as Windows-1252'),
      expect.stringContaining('name "Eug�ne Delacroix" is mangled text'),
    ]);
  });

  it("leaves real letters of other alphabets alone", () => {
    const p = puzzle();
    p.answers[0] = { ...p.answers[0], name: "Mark Rothko", aliases: ["Markuss Rotkovičs", "Rothko"] };
    p.answers[1] = { ...p.answers[1], name: "Czech Republic", aliases: ["ČR", "Česko"] };
    p.answers[2] = { ...p.answers[2], name: "Ethiopia", aliases: ["Æthiopia"] };
    p.answers[3] = { ...p.answers[3], name: "Antonín Dvořák", aliases: ["Dvořák", "Antonin Dvorak"] };
    p.answers[4] = { ...p.answers[4], name: "Paul Gauguin", aliases: ["Eugène Henri Paul Gauguin", "Eugene Henri Paul Gauguin"] };
    p.extras[0] = { ...p.extras[0], name: "Mathias Jørgensen", aliases: ["São Paulo", "Brăila", "Łódź", "Kraków"] };
    expect(errors(p)).toEqual([]);
  });
});

describe("validate: inverted index names", () => {
  it("fails a name written the way an index sorts it, ranked or not", () => {
    const p = puzzle();
    p.extras[0].name = "Congo, Republic of the";
    p.extras[12].name = "Bahamas, The";
    expect(errors(p)).toEqual([
      expect.stringContaining('"Congo, Republic of the": an inverted index name'),
      expect.stringContaining('"Bahamas, The": an inverted index name'),
    ]);
  });

  it("leaves names with a comma that read the usual way", () => {
    for (const name of ["Saint Helena, Ascension and Tristan da Cunha", "Washington, D.C.", "Bonaire, Sint Eustatius and Saba", "Toledo, Ohio"]) {
      expect(invertedName(name), name).toBe(false);
    }
    for (const name of ["Congo, Democratic Republic of the", "Micronesia, Federated States of", "Korea, South", "Gambia, The"]) {
      expect(invertedName(name), name).toBe(true);
    }
  });
});

describe("validate: one country, two entries", () => {
  it("fails a country under two of its names, in a list built under the rule", () => {
    const p = puzzle({ asOf: COUNTRY_TWICE_FROM });
    p.extras[0].name = "Cape Verde";
    p.extras[1].name = "Cabo Verde";
    p.extras[2].name = "Macau";
    p.extras[3].name = "Macao";
    expect(errors(p)).toEqual([
      expect.stringContaining('one country, 2 entries: "Cape Verde", "Cabo Verde"'),
      expect.stringContaining('one country, 2 entries: "Macau", "Macao"'),
    ]);
  });

  it("leaves a football nation beside its country, and a region on the other side of it", () => {
    const p = puzzle({ asOf: COUNTRY_TWICE_FROM });
    p.extras[0].name = "England";
    p.extras[1].name = "United Kingdom";
    p.extras[2].name = "ROC";
    p.extras[3].name = "Chinese Taipei";
    expect(countryTwice(p)).toEqual([]);
  });
});

describe("validate: team nicknames", () => {
  it("fails a team in the source table that its universe's nickname doesn't reach", () => {
    const teams = UNIVERSES["mlb-teams"]();
    const p = puzzle({ unranked: 0 });
    // Every team with its universe names, except the Cubs, named in full only (as the table writes them).
    p.extras.push(...teams.map((t, i): Entry => ({ rank: 11 + i, name: t.name, aliases: t.name === "Chicago Cubs" ? [] : [...t.aliases] })));
    const cubs = p.extras.find((e) => e.name === "Chicago Cubs")!;
    expect(missingNicknames(p, { universe: "mlb-teams" })).toEqual([`#${cubs.rank} Chicago Cubs: no "Cubs"`]);
    cubs.aliases.push("Cubs");
    expect(missingNicknames(p, { universe: "mlb-teams" })).toEqual([]);
  });

  it("holds on every team list as built", () => {
    const lists = TOPICS.filter((t) => [t.universe ?? []].flat().some((u) => /-teams$/.test(u)));
    expect(lists.length).toBeGreaterThan(0);
    for (const t of lists) {
      const built: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${t.id}.json`), "utf8"));
      expect(missingNicknames(built, t), t.id).toEqual([]);
    }
  });
});

describe("validate: a state named like the country", () => {
  // List judge, Dec 11: "U.S." was a redirect to Hawaii, so "us" put Hawaii in the box on us-coastline.
  it("fails an alias on a list of US states that names the whole country", () => {
    const p = puzzle({ unranked: 0 });
    p.answers[0] = { ...p.answers[0], name: "Hawaii", aliases: ["HI", "U.S.", "Aloha State"] };
    p.extras.push({ rank: 11, name: "Maine", aliases: ["United States of America", "USA", "America"] });
    expect(countryAliasOnState(p, { universe: "us-states" })).toEqual([
      'Hawaii: alias "U.S." names the whole country',
      'Maine: alias "United States of America" names the whole country',
      'Maine: alias "USA" names the whole country',
      'Maine: alias "America" names the whole country',
    ]);
    expect(countryAliasOnState(p, { universe: "countries" })).toEqual([]);
  });

  it("holds on every list of US states as built", () => {
    const lists = TOPICS.filter((t) => [t.universe ?? []].flat().includes("us-states"));
    expect(lists.length).toBeGreaterThan(0);
    for (const t of lists) {
      const built: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${t.id}.json`), "utf8"));
      expect(countryAliasOnState(built, t), t.id).toEqual([]);
    }
  });
});

describe("validate: a rank past 10 that an unranked figure beats", () => {
  // Coordinator, Dec 14: switch-games ranked its rows with a September 2026 figure #11 to #17, while bigger sellers with
  // an older figure read "outside the top 17": Super Mario Bros. Wonder's 17.44 million (March 2026) is more than
  // #11's 10.73 million. A rank past 10 says nothing unranked comes between, so it must beat every unranked figure in
  // its unit; a figure with a word beside it other than its date ("Japan only") counts something else.
  const list = (ranked: string[], unranked: Record<string, string>): Puzzle => {
    const p = puzzle({ ranked: 10 + ranked.length, unranked: 0 });
    p.extras = p.extras.map((e, i) => ({ ...e, value: ranked[i] }));
    for (const [name, value] of Object.entries(unranked)) p.extras.push({ rank: 0, name, aliases: [], value });
    return p;
  };
  it("finds a rank past 10 below an unranked figure, its date aside", () => {
    const p = list(["10.73 million", "9.27 million"], { Wonder: "17.44 million (March 2026)", Splatoon: "9.5 million (2024)" });
    expect(rankedBelowUnranked(p)).toEqual([
      "#11 Answer 11 (10.73 million) is below unranked Wonder (17.44 million (March 2026))",
      "#12 Answer 12 (9.27 million) is below unranked Wonder (17.44 million (March 2026))",
    ]);
  });
  it("leaves the top 10, other units, figures that say more than a date, and dated ranks", () => {
    const p = list(["10.73 million"], {
      Fall: "20 million (Japan only, May 2024)",
      Road: "900 km",
      Old: "#3 in 2019 (20 million)",
      Small: "2 million (2020)",
    });
    p.answers[9] = { ...p.answers[9], value: "1 million" };
    expect(rankedBelowUnranked(p)).toEqual([]);
  });
  it("reads a list ranked low to high the other way round", () => {
    const p = list(["10 s", "12 s"], { Quick: "11 s (2024)" });
    expect(rankedBelowUnranked(p, { lowerIsBetter: true })).toEqual(["#12 Answer 12 (12 s) is below unranked Quick (11 s (2024))"]);
  });
  it("fails a list built since Dec 14 and warns on an older one", () => {
    const p = list(["10.73 million"], { Wonder: "17.44 million (March 2026)" });
    p.source = { ...p.source, asOf: RANKED_BELOW_FROM };
    expect(errors(p).join("\n")).toContain("Wonder");
    p.source = { ...p.source, asOf: "2026-12-01" };
    expect(errors(p).join("\n")).not.toContain("Wonder");
    expect(warnings(p).join("\n")).toContain("Wonder");
  });
});

describe("validate: a country's alias that names something of the country's", () => {
  // Coordinator, Dec 14: the new lists' redirects ("Immigration to Ecuador", "Eastern Burma", "Free Libya") spread to
  // every list of countries as that country. The build drops them (aliases.ts `countryJunk`, COUNTRY_JUNK); a list
  // built since fails on one, an older one warns until its next rebuild.
  const countryList = (aliases: Record<string, string[]>): Puzzle => {
    const p = puzzle({ unranked: 0 });
    p.noun = "countries";
    const names = Object.keys(aliases);
    p.answers = p.answers.map((e, i) => (names[i] ? { ...e, name: names[i], aliases: aliases[names[i]] } : e));
    return p;
  };
  it("finds migrants, languages, regions, regimes and listed junk on a list of countries", () => {
    const p = countryList({
      Ecuador: ["Republic of Ecuador", "Immigration to Ecuador"],
      Myanmar: ["Burma", "Eastern Burma"],
      Libya: ["State of Libya", "Free Libya"],
      Egypt: ["Arab Republic of Egypt", "Sisi regime"],
      "North Korea": ["DPRK", "North Corean languages"],
      Germany: ["West Germany", "Deutschland"],
    });
    expect(countryJunkAliases(p, { universe: "countries" })).toEqual([
      'Ecuador: "Immigration to Ecuador" (its migrants, not the country)',
      'Myanmar: "Eastern Burma" (a region, not the country)',
      'Libya: "Free Libya" (on COUNTRY_JUNK)',
      'Egypt: "Sisi regime" (a regime, not the country)',
      'North Korea: "North Corean languages" (its languages, not the country)',
    ]);
  });
  it("leaves lists without the countries, and the topic's own aliases", () => {
    const p = countryList({ Ecuador: ["Immigration to Ecuador"], Myanmar: ["Eastern Burma"] });
    expect(countryJunkAliases(p, { universe: "cities" })).toEqual([]);
    expect(countryJunkAliases(p, { universe: "countries", aliases: { Myanmar: ["Eastern Burma"] } })).toEqual([
      'Ecuador: "Immigration to Ecuador" (its migrants, not the country)',
    ]);
  });
  it("fails a list built since Dec 14 and warns on an older one", () => {
    const p = countryList({ Ecuador: ["Immigration to Ecuador"] });
    const topic: Partial<Topic> = { universe: "countries" };
    p.source = { ...p.source, asOf: COUNTRY_JUNK_FROM };
    expect(errors(p, topic).join("\n")).toContain("Immigration to Ecuador");
    p.source = { ...p.source, asOf: "2026-12-01" };
    expect(errors(p, topic).join("\n")).not.toContain("Immigration to Ecuador");
    expect(warnings(p, topic).join("\n")).toContain("Immigration to Ecuador");
  });
});

describe("validate: an alias that is the list's own noun and a place", () => {
  // List judge, Dec 14: nine state capitals carried redirects like "Capital of Ohio", so "capital of georgia" scored
  // Atlanta without knowing it: the category plus a place, not a name.
  it("fails an alias made of the list's noun and a place that isn't the entry", () => {
    const p = puzzle({ unranked: 0 });
    p.noun = "state capitals";
    p.answers[0] = { ...p.answers[0], name: "Columbus", aliases: ["Capital of Ohio", "Cbus", "Racing Capital of the World"] };
    p.answers[1] = { ...p.answers[1], name: "Denver", aliases: ["Colorado state capital", "State capital of Colorado", "Mile High City"] };
    p.extras.push({ rank: 11, name: "Raleigh", aliases: ["Capital of North Carolina", "City of Oaks"] });
    expect(nounPlaceAliases(p)).toEqual([
      'Columbus: alias "Capital of Ohio" is the list\'s noun and a place, not a name',
      'Denver: alias "Colorado state capital" is the list\'s noun and a place, not a name',
      'Denver: alias "State capital of Colorado" is the list\'s noun and a place, not a name',
      'Raleigh: alias "Capital of North Carolina" is the list\'s noun and a place, not a name',
    ]);
    // "Capital city of Bangladesh" on world capitals is the same; "City of Toronto" names the city itself.
    const world = puzzle({ unranked: 0 });
    world.noun = "capital cities";
    world.answers[0] = { ...world.answers[0], name: "Dhaka", aliases: ["Capital city of bangladesh", "Dacca"] };
    world.answers[1] = { ...world.answers[1], name: "Toronto", aliases: ["City of Toronto"] };
    expect(nounPlaceAliases(world)).toEqual(['Dhaka: alias "Capital city of bangladesh" is the list\'s noun and a place, not a name']);
  });

  // List judge follow-up, Dec 14: on "capital cities" the guard read only "cities", so "Capital of Russia" (Moscow,
  // #3), "Capital of Ecuador" (Quito, #2 on high-capitals) and the like passed it. Any word of the noun counts, in
  // either number, and a place in the possessive ("England's capital") or as an adjective ("Italian capital").
  it("reads any word of the noun, plural or singular, and a place as a possessive or adjective", () => {
    const p = puzzle({ unranked: 0 });
    p.noun = "capital cities";
    p.answers[0] = { ...p.answers[0], name: "Moscow", aliases: ["Capital of Russia", "Moskva"] };
    p.answers[1] = { ...p.answers[1], name: "Seoul", aliases: ["Capitals of South Korea"] };
    p.answers[2] = { ...p.answers[2], name: "London", aliases: ["England's capital", "Londres"] };
    p.answers[3] = { ...p.answers[3], name: "Rome", aliases: ["Italian capital", "Città Eterna"] };
    p.answers[4] = { ...p.answers[4], name: "Nairobi", aliases: ["Safari Capital of the World"] };
    const msg = (n: string, a: string) => `${n}: alias "${a}" is the list's noun and a place, not a name`;
    expect(nounPlaceAliases(p)).toEqual([
      msg("Moscow", "Capital of Russia"),
      msg("Seoul", "Capitals of South Korea"),
      msg("London", "England's capital"),
      msg("Rome", "Italian capital"),
    ]);
  });

  it("keeps the entry's own place, a nickname, and a name written by hand", () => {
    const p = puzzle({ unranked: 0 });
    p.noun = "countries";
    p.answers[0] = { ...p.answers[0], name: "India", aliases: ["Bharat country", "Bharat"] };
    p.answers[1] = { ...p.answers[1], name: "Algeria", aliases: ["Algerian country"] };
    expect(nounPlaceAliases(p)).toEqual([]);
    const rivers = puzzle({ unranked: 0 });
    rivers.noun = "rivers";
    rivers.answers[0] = { ...rivers.answers[0], name: "Congo", aliases: ["Zaire River"] };
    expect(nounPlaceAliases(rivers)).toEqual(['Congo: alias "Zaire River" is the list\'s noun and a place, not a name']);
    expect(nounPlaceAliases(rivers, { aliases: { Congo: ["Zaire River"] } })).toEqual([]);
  });

  it("fails a list built from the day it was found, and warns on older ones until rebuilt", () => {
    const list = (asOf: string) => {
      const p = puzzle({ unranked: 0, asOf });
      p.noun = "state capitals";
      p.answers[0] = { ...p.answers[0], name: "Atlanta", aliases: ["Capital of Georgia"] };
      return p;
    };
    const msg = 'Atlanta: alias "Capital of Georgia" is the list\'s noun and a place, not a name';
    expect(errors(list(NOUN_PLACE_FROM))).toContain(msg);
    expect(errors(list("2026-11-20"))).not.toContain(msg);
    expect(warnings(list("2026-11-20")).some((w) => w.includes(msg))).toBe(true);
  });
});

describe("validate: a figure from another article ranked below a top-N table", () => {
  // List judge, Dec 14: the directors' table stops at #50, and "Quentin Tarantino is #53 with $1,900,000,000" was made
  // up: directors between $2.68 billion and $1.9 billion are on no list.
  const directors = (tarantinoRank: number) => {
    const p = puzzle({ ranked: 50, unranked: 0 });
    p.extras.push({ rank: tarantinoRank, name: "Quentin Tarantino", aliases: ["Tarantino"], value: "$1,900,000,000", n: 1.9e9 });
    return p;
  };
  const row = { name: "Quentin Tarantino", page: "Quentin Tarantino", value: "$1.9 billion", says: "more than $1.9 billion worldwide" };
  it("warns on a ranked text row from another article below the table's last row", () => {
    expect(textRowsBelowTable(directors(51), { page: "List of highest-grossing film directors", textRows: [row] })).toEqual([
      "#51 Quentin Tarantino",
    ]);
  });
  it("keeps one shown without a rank, one inside the table, and one from the list's own page", () => {
    const topic = { page: "List of highest-grossing film directors" };
    expect(textRowsBelowTable(directors(0), { ...topic, textRows: [{ ...row, unranked: true }] })).toEqual([]);
    expect(textRowsBelowTable(directors(30), { ...topic, textRows: [row] })).toEqual([]);
    expect(textRowsBelowTable(directors(51), { ...topic, textRows: [{ ...row, page: undefined }] })).toEqual([]);
  });
});

describe("validate: regional lists", () => {
  const unranked = (...names: string[]): Entry[] => names.map((name) => ({ rank: 0, name, aliases: [] }));
  const elsewhere = (...names: string[]): Entry[] => names.map((name) => ({ rank: 0, name, aliases: [], elsewhere: true }));
  const europe = { region: "Europe", noun: "countries" };
  /** A European country list as the build makes it: every country plainly outside Europe marked elsewhere. */
  const europeList = () => {
    const p = puzzle({ unranked: 0 });
    p.noun = "countries";
    p.region = "Europe";
    p.extras.push(...elsewhere(...UNIVERSES.countries().filter((c) => whereIs(c.name, "Europe") === "outside").map((c) => c.name)));
    return p;
  };
  const without = (p: Puzzle, name: string) => ({ ...p, extras: p.extras.filter((e) => e.name !== name) });

  it("passes a regional country list whose places outside the region are marked elsewhere", () => {
    const p = europeList();
    // Vatican City is Europe's; Russia reaches Europe (free where the page leaves it out); Armenia is the page's row.
    p.extras.push(...unranked("Vatican City", "Russia"), { rank: 11, name: "Armenia", aliases: [] });
    expect(elsewhereErrors(p, europe)).toEqual([]);
    expect(regionGaps(p, europe)).toEqual([]);
  });

  it("fails a place outside the region that isn't marked elsewhere, or is missing (free)", () => {
    const p = europeList();
    const unmarked = without(p, "Japan");
    unmarked.extras.push(...unranked("Japan"));
    expect(regionGaps(unmarked, europe)).toEqual(['1 unranked place(s) outside Europe not marked elsewhere: "Japan" (Asia)']);
    expect(regionGaps(without(p, "Brazil"), europe)).toEqual(["1 place(s) outside Europe missing, so free instead of elsewhere: Brazil"]);
    expect(regionGaps({ ...p, region: undefined }, europe)).toEqual(['the puzzle says region nothing, the topic "Europe"']);
  });

  it("fails an elsewhere entry inside the region, on its debatable edge, ranked or with a figure", () => {
    const p = europeList();
    p.extras.push(...elsewhere("Portugal", "Turkey"), { rank: 0, name: "Holland", aliases: [], elsewhere: true, value: "17 million" });
    expect(elsewhereErrors(p, europe)).toEqual([
      '"Portugal" is marked elsewhere but is in Europe (Portugal)',
      '"Turkey" is marked elsewhere but is maybe in Europe (Türkiye)',
      '"Holland" is marked elsewhere but has a rank or a figure',
      '"Holland" is marked elsewhere but is in Europe (Netherlands)',
    ]);
    // Egypt is plainly outside Europe, but on Asia's debatable edge.
    expect(elsewhereErrors({ ...p, extras: elsewhere("Egypt"), region: "Asia" }, { region: "Asia", noun: "countries" })).toEqual([
      '"Egypt" is marked elsewhere but is maybe in Asia (Egypt)',
    ]);
  });

  it("fails elsewhere entries or a region on a list without one", () => {
    const p = puzzle();
    p.extras.push(...elsewhere("Japan"));
    p.region = "Europe";
    expect(elsewhereErrors(p, { noun: "countries" })).toEqual([
      'region "Europe" on a list whose topic has none',
      '1 entries marked elsewhere on a list with no region, e.g. "Japan"',
    ]);
  });

  it("checks a city list by the gazetteer's capitals and big cities, not its own namesakes", () => {
    const p = puzzle({ unranked: 0 });
    p.noun = "cities";
    p.region = "Europe";
    p.extras.push(...unranked("Tokyo", "Singapore", "Lisbon", "Leeds"), ...elsewhere("Mumbai", "Paris"));
    // Plymouth, England (with its figure from the list's own table), not Montserrat's capital.
    p.extras.push({ rank: 0, name: "Plymouth", aliases: [], value: "267,888", n: 267888 });
    const topic = { region: "Europe", noun: "cities" };
    expect(elsewhereErrors(p, topic)).toEqual(['"Paris" is marked elsewhere but is in Europe (France)']);
    expect(regionGaps(p, topic)[0]).toBe('2 unranked place(s) outside Europe not marked elsewhere: "Tokyo" (Japan), "Singapore" (Singapore)');
    expect(regionGaps(p, topic)[1]).toMatch(/^\d+ place\(s\) outside Europe missing, so free instead of elsewhere: Shanghai/);
  });

  it("only warns on a regional list built before the rule, until its rebuild", () => {
    const p = puzzle({ asOf: "2026-11-01" });
    p.noun = "countries";
    const topic = { id: "test-list", category: "Oddball" as const, ...europe };
    expect(errors(p, topic).filter((m) => /Europe/.test(m))).toEqual([]);
    expect(warnings(p, topic)).toContainEqual(expect.stringContaining("missing, so free instead of elsewhere"));
    p.source.asOf = REGION_REQUIRED_FROM;
    expect(errors(p, topic)).toContainEqual(expect.stringContaining("missing, so free instead of elsewhere"));
  });

  it("fails a field outside the puzzle format", () => {
    const p = puzzle();
    Object.assign(p.extras[0], { country: "Luxembourg" });
    expect(errors(p)).toEqual(['"Other 1": fields outside the puzzle format: country']);
  });

  it("fails a list of places whose title names a region it doesn't declare", () => {
    const base = { title: "Most populous African countries", prompt: "Name the 10 most populous countries in Africa", noun: "countries", page: "P" };
    expect(undeclaredRegion({ ...base, universe: "countries" })).toBe("African");
    expect(undeclaredRegion({ ...base, universe: "countries", region: "Africa" })).toBeUndefined();
    // Nothing beyond its own table: nothing can get in.
    expect(undeclaredRegion(base)).toBeUndefined();
    const china = { title: "Largest cities in mainland China", prompt: "Name the 10 most populous cities", noun: "cities", page: "P" };
    expect(undeclaredRegion({ ...china, also: [{ page: "World cities", tables: [0], name: "City" }] })).toBe("China");
    expect(undeclaredRegion({ ...china, also: [{ tables: [4], name: "City" }] })).toBeUndefined();
    expect(undeclaredRegion({ ...base, title: "Most populous countries", prompt: "Name the 10 most populous countries", universe: "countries" })).toBeUndefined();
    // A language before "speakers" names the language, not its country (spanish-countries, Dec 14).
    const spanish = { title: "Countries with the most Spanish speakers", prompt: "Name the 10 countries with the most native Spanish speakers", noun: "countries", page: "P" };
    expect(undeclaredRegion({ ...spanish, universe: "countries" })).toBeUndefined();
    expect(undeclaredRegion({ ...spanish, title: "Spanish cities with the most speakers", universe: "countries" })).toBe("Spanish");
  });

  // Reads every built regional list: slow when another verify runs alongside (it timed out at 5 s twice).
  it("holds on every topic and every regional list as built", () => {
    for (const t of TOPICS) expect(undeclaredRegion(t), t.id).toBeUndefined();
    const lists = TOPICS.filter((t) => t.region);
    expect(lists.map((t) => t.id)).toEqual(expect.arrayContaining(["africa-population", "asia-population", "europe-population", "europe-cities"]));
    for (const t of lists) {
      const built: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${t.id}.json`), "utf8"));
      expect(elsewhereErrors(built, t), t.id).toEqual([]);
      if (built.source.asOf >= REGION_REQUIRED_FROM) expect(regionGaps(built, t), t.id).toEqual([]);
    }
  }, 30_000);
});

describe("validate: facts on lists of places say where", () => {
  const withFacts = (...texts: string[]) => {
    const p = puzzle();
    texts.forEach((text, i) => (p.answers[i].fact = { text, source: fact.source }));
    p.answers = p.answers.slice(0, texts.length);
    return p;
  };

  it("flags a fact on a one-country list that names no state (owner: say the national park's state)", () => {
    const p = withFacts("Home to well over half of the world's geysers.", "In Utah, it was first protected in 1909.");
    expect(factsWithoutPlace(p, { placesIn: "United States" })).toEqual(["#1 Answer 1"]);
  });

  it("takes states, provinces and their spellings on one-country lists", () => {
    const us = withFacts(
      "In Washington state, it became a park in 1938.",
      "Spread over Wyoming, Montana and Idaho, it holds geysers.",
      "In New York City, the building has 94 stories.",
    );
    expect(factsWithoutPlace(us, { placesIn: "United States" })).toEqual([]);
    expect(factsWithoutPlace(withFacts("A planned city, capital of Goias state."), { placesIn: "Brazil" })).toEqual([]);
    expect(factsWithoutPlace(withFacts("A municipality with the rank of a province, it has a port."), { placesIn: "China" })).toEqual([]);
    // A country is not enough where the list is all one country.
    expect(factsWithoutPlace(withFacts("Brazil's first planned modern city."), { placesIn: "Brazil" })).toEqual(["#1 Answer 1"]);
  });

  it("takes a country, its usual form, a continent or a US state on a world list, not an adjective", () => {
    const ok = withFacts(
      "In the United Arab Emirates, it opened in 1960.",
      "Its control tower is shaped like a tulip, Turkey's national flower.",
      "In Ann Arbor, Michigan, every home game draws 100,000.",
      "In London, UK, it got 25,000 noise complaints.",
      "In Antarctica, meteorites keep well.",
      "On the Nepal–China border, it measured 29,000 ft.",
    );
    expect(factsWithoutPlace(ok, { placesIn: "world" })).toEqual([]);
    const bad = withFacts(
      "The Dutch Republic seized it in 1619.",
      "Contains Manitoulin Island, the largest freshwater island on Earth.",
      "During the Korean War the city changed hands four times.",
    );
    expect(factsWithoutPlace(bad, { placesIn: "world" })).toEqual(["#1 Answer 1", "#2 Answer 2", "#3 Answer 3"]);
  });

  it("takes the planet a moon orbits", () => {
    const p = withFacts("A moon of Jupiter, its surface is heavily cratered.", "Named after the king of the fairies.");
    expect(factsWithoutPlace(p, { placesIn: "planets" })).toEqual(["#2 Answer 2"]);
  });

  it("warns in checkPuzzle, and on a list of places that doesn't say placesIn", () => {
    const p = puzzle();
    p.noun = "lakes";
    p.answers[0].fact = { text: "Named after a king.", source: fact.source };
    const lakes = { id: "test-list", category: "Oddball" as const, noun: "lakes" };
    expect(warnings(p, { ...lakes, placesIn: "world" })).toContainEqual(expect.stringContaining("don't say where the place is"));
    expect(warnings(p, lakes)).toContainEqual(expect.stringContaining("set `placesIn`"));
    expect(errors(p, { ...lakes, placesIn: "world" })).toEqual([]);
  });

  it("holds on every list of places as built", () => {
    for (const t of TOPICS) if (PLACES_NOUN.test(t.noun)) expect(t.placesIn, `${t.id}: placesIn`).toBeDefined();
    const lists = TOPICS.filter((t) => t.placesIn);
    expect(lists.map((t) => t.id)).toEqual(expect.arrayContaining(["national-parks", "lakes", "us-cities", "moons", "stadiums"]));
    for (const t of lists) {
      const built: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${t.id}.json`), "utf8"));
      expect(factsWithoutPlace(built, t), t.id).toEqual([]);
    }
  });
});

describe("an entry's country", () => {
  // Owner, on islands: typing "japan" should offer Honshu, Okinawa. The matcher reads `country`, so it must be
  // written the way the country lists write the country.
  const entry = (country: unknown) => ({ rank: 1, name: "Borneo", aliases: [], country }) as Entry & { country?: unknown };
  it("takes the country lists' names, one as a string and several as a list", () => {
    expect(countryFieldIssues(entry("Japan"))).toEqual([]);
    expect(countryFieldIssues(entry(["Brunei", "Indonesia", "Malaysia"]))).toEqual([]);
    expect(countryFieldIssues({ rank: 1, name: "Honshu", aliases: [] })).toEqual([]);
  });

  it("fails a name no country list uses, a repeat, or a list of one", () => {
    expect(countryFieldIssues(entry("Danish Realm"))).toHaveLength(1);
    expect(countryFieldIssues(entry(["Japan", "Japan"]))).toHaveLength(1);
    expect(countryFieldIssues(entry(["Japan"]))).toHaveLength(1);
    expect(countryFieldIssues(entry(42))).toHaveLength(1);
  });

  it("is on the built islands", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", "islands.json"), "utf8"));
    const country = (name: string) => ([...p.answers, ...p.extras].find((e) => e.name === name) as { country?: unknown } | undefined)?.country;
    expect(country("Honshu")).toBe("Japan");
    expect(country("Borneo")).toEqual(["Brunei", "Indonesia", "Malaysia"]);
    expect(country("Greenland")).toBe("Denmark");
    const japan = [...p.answers, ...p.extras].filter((e) => (e as { country?: unknown }).country === "Japan").map((e) => e.name);
    expect(japan).toEqual(expect.arrayContaining(["Honshu", "Hokkaido", "Kyushu", "Shikoku", "Okinawa Island"]));
  });
});

describe("validate: an alias whose symbol leaves a code or a word", () => {
  // Audit, Dec 18: traded-currencies' "US$", "UK£", "JP¥" and "CAN$" normalize to "us", "uk", "jp" and "can", and gave
  // the dollar, sterling, the yen and the Canadian dollar to a country's code (or a word) without a confirm.
  const list = (aliases: Record<string, string[]>, asOf = SYMBOL_ALIAS_FROM): Puzzle => {
    const p = puzzle({ unranked: 0, asOf });
    const names = Object.keys(aliases);
    p.answers = p.answers.map((e, i) => (names[i] ? { ...e, name: names[i], aliases: aliases[names[i]] } : e));
    return p;
  };
  it("finds a symbol form that reads as two letters or an English word", () => {
    const p = list({
      "United States dollar": ["USD", "US$"],
      "Japanese yen": ["JPY", "JP¥"],
      "Canadian dollar": ["Loonie", "CAN$"],
      "Avengers: Infinity War": ["∞ War"],
    });
    expect(symbolAliases(p)).toEqual([
      'United States dollar: "US$" reads as "us"',
      'Japanese yen: "JP¥" reads as "jp"',
      'Canadian dollar: "CAN$" reads as "can"',
      'Avengers: Infinity War: "∞ War" reads as "war"',
    ]);
  });
  it("keeps a symbol form that reads as the entry's own name, alias or element symbol, and letters without a symbol", () => {
    const p = list({ "Hong Kong dollar": ["HKD", "HKD$"], Calcium: ["Ca++"], Euro: ["EUR", "€"], "United Kingdom": ["UK"] });
    expect(symbolAliases(p)).toEqual([]);
  });
  it("fails a list built since Dec 18 and warns on an older one", () => {
    expect(errors(list({ "United States dollar": ["US$"] })).join("\n")).toContain("US$");
    const old = list({ "United States dollar": ["US$"] }, "2026-12-01");
    expect(errors(old).join("\n")).not.toContain("US$");
    expect(warnings(old).join("\n")).toContain("US$");
  });
});
