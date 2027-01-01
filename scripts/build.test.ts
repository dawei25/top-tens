import * as cheerio from "cheerio";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalize } from "../src/game/match";
import type { Puzzle } from "../src/game/types";
import {
  capWarning,
  cellCountries,
  countedNames,
  countryNames,
  datedLabel,
  datedValue,
  labelYear,
  lastYear,
  lowerParts,
  matchFacts,
  mergeIndex,
  monthYear,
  qualifiedLink,
  rangeText,
  rankedSources,
  rankOf,
  rankRows,
  readFacts,
  rowTag,
  regionalNamesake,
  regionColumn,
  sameKey,
  scaledFigure,
  scaledValue,
  shortFormOnly,
  skipName,
  noted,
  parseValue,
  spellingVariants,
  textRow,
  yearsDaysValue,
  dateValue,
} from "./build";
import { continentsOf, inRegion, UNIVERSES, whereIs } from "./gazetteer";
import { COUNTRY_FORMS } from "./intent";
import { readValue } from "./values";

describe("regional lists", () => {
  it("keep a country to its continent, and a transcontinental one to where the page lists it", () => {
    expect(inRegion("Japan", "Europe")).toBe(false);
    expect(inRegion("Vatican City", "Europe")).toBe(true);
    expect(inRegion("Czech Republic", "Europe")).toBe(true);
    // Denmark reaches North America only by Greenland, listed apart: Copenhagen is Europe's.
    expect(inRegion("Denmark", "Europe")).toBe(true);
    // A breakaway state counts under its de jure country: Tiraspol (Transnistria) is Moldova's.
    expect(inRegion("Transnistria", "Europe")).toBe(true);
    expect(inRegion("Brazil", "Africa")).toBe(false);
    // Egypt is free on the Asian list, whose table leaves it out; Turkey counts on Europe where the table lists it.
    expect(inRegion("Egypt", "Asia")).toBe(false);
    expect(inRegion("Turkey", "Europe")).toBe(false);
    expect(inRegion("Turkey", "Europe", new Set(["Türkiye"]))).toBe(true);
    expect(inRegion("China", "China")).toBe(true);
    expect(inRegion("India", "China")).toBe(false);
    expect(inRegion("Atlantis", "Europe")).toBeUndefined();
  });

  it("keep the capitals universe to the region's capitals", () => {
    const europe = UNIVERSES.capitals().filter((c) => inRegion(c.country!, "Europe"));
    expect(europe.map((c) => c.name)).toEqual(expect.arrayContaining(["Lisbon", "Vatican City", "Kyiv"]));
    expect(europe.map((c) => c.name)).not.toEqual(expect.arrayContaining(["Tokyo"]));
    expect(europe.map((c) => c.name)).not.toContain("Ankara");
  });

  it("place another page's rows by its country or its Country column, and fail a table that says neither", () => {
    const topic = { id: "europe-cities", page: "Europe page", region: "Europe" };
    const header = ["City", "Country", "Population"];
    expect(regionColumn(topic, { page: "World page" }, header, 0)).toBe(1);
    expect(regionColumn(topic, { page: "EU page" }, ["City", "Member state"], 0)).toBe(1);
    expect(regionColumn(topic, { page: "UK page", country: "United Kingdom" }, ["City"], 0)).toBe("inside");
    // Every US city is elsewhere; a transcontinental country's table gives nothing (free).
    expect(regionColumn(topic, { page: "US page", country: "United States" }, ["City"], 0)).toBe("outside");
    expect(regionColumn(topic, { page: "Turkey page", country: "Turkey" }, ["City"], 0)).toBe("unsure");
    // The topic's own page is its scope; a list without a region takes everything.
    expect(regionColumn(topic, {}, ["City"], 0)).toBe("inside");
    expect(regionColumn({ ...topic, region: undefined }, { page: "World page" }, ["City"], 0)).toBe("inside");
    expect(() => regionColumn(topic, { page: "World page" }, ["City", "Population"], 0)).toThrow(/says no country/);
  });

  it("put a country inside, outside, or on the region's debatable edge", () => {
    expect(whereIs("Japan", "Europe")).toBe("outside");
    expect(whereIs("Portugal", "Europe")).toBe("inside");
    // Egypt reaches Asia: free on the Asian list that leaves it out, a row where a page lists it, plainly not Europe.
    expect(whereIs("Egypt", "Asia")).toBe("unsure");
    expect(whereIs("Egypt", "Asia", new Set(["Egypt"]))).toBe("inside");
    expect(whereIs("Egypt", "Europe")).toBe("outside");
    expect(whereIs("Turkey", "Africa")).toBe("outside");
    expect(whereIs("Atlantis", "Europe")).toBeUndefined();
  });

  it("read the Americas as North and South America together (americas-population, Jan 1)", () => {
    // Read as a country's name, "the Americas" put every country outside: the US would have been "elsewhere".
    expect(continentsOf("the Americas")).toEqual(["North America", "South America"]);
    expect(continentsOf("Europe")).toEqual(["Europe"]);
    expect(continentsOf("Spain")).toBeUndefined();
    for (const c of ["United States", "Mexico", "Guatemala", "Jamaica", "Brazil", "Falkland Islands", "Greenland"]) {
      expect(whereIs(c, "the Americas"), c).toBe("inside");
    }
    for (const c of ["Japan", "Spain", "Portugal", "Nigeria", "Denmark"]) expect(whereIs(c, "the Americas"), c).toBe("outside");
    // A one-country region is still that country.
    expect(whereIs("Spain", "Spain")).toBe("inside");
    expect(whereIs("Portugal", "Spain")).toBe("outside");
  });

  it("look up the bare name of a place whose table links it with a qualifier", () => {
    expect(qualifiedLink("Toledo", "Toledo, Ohio")).toBe(true);
    expect(qualifiedLink("Kingston", "Kingston, Jamaica")).toBe(true);
    expect(qualifiedLink("Valencia", "Valencia (Venezuela)")).toBe(true);
    expect(qualifiedLink("Tokyo", "Tokyo")).toBe(false);
    expect(qualifiedLink("Washington, D.C.", "Washington, D.C.")).toBe(false);
    // The same name punctuated otherwise, another name, or a red link: nothing to look up.
    expect(qualifiedLink("Washington D.C.", "Washington, D.C.")).toBe(false);
    expect(qualifiedLink("Wanzhou District", "Wanzhou, Chongqing")).toBe(false);
    expect(qualifiedLink("Bengaluru", "Bangalore")).toBe(false);
    expect(qualifiedLink("Fuping", "Fuping Town (page does not exist)")).toBe(false);
  });

  it("leave free a place outside the region only when Wikipedia gives its name to a place inside it", () => {
    const disambiguation = (body: string) =>
      cheerio.load(`<div class="mw-parser-output"><div id="disambigbox"></div>${body}</div><div id="catlinks">Disambiguation pages</div>`);
    const item = (title: string, line = title) => `<li><a title="${title}">${title}</a>${line.slice(title.length)}</li>`;
    // Toledo, Ohio is free on European cities (Toledo, Spain); Phoenix, Arizona costs a life.
    const toledo = disambiguation(`<ul>${item("Toledo, Spain", "Toledo, Spain, a city in Spain")}${item("Toledo, Ohio")}</ul>`);
    expect(regionalNamesake(toledo, "Toledo", "Europe")).toBe(true);
    expect(regionalNamesake(toledo, "Toledo", "Asia")).toBe(false);
    const phoenix = disambiguation(
      `<ul>${item("Phoenix, Arizona")}${item("Phoenix (mythology)")}<li><a title="The Phoenix (magazine)">The Phoenix</a>, Ireland</li>` +
        `${item("Phoenix, Illinois", "Phoenix, Illinois, a village")}${item("Phoenix, Georgia")}</ul>`,
    );
    expect(regionalNamesake(phoenix, "Phoenix", "Europe")).toBe(false);
    // A village of the name doesn't count; a place whose line or section names the country does.
    expect(regionalNamesake(disambiguation(`<ul>${item("Arlington, Devon", "Arlington, Devon, a village in England")}</ul>`), "Arlington", "Europe")).toBe(
      false,
    );
    const hamilton = disambiguation(
      `<section><div class="mw-heading"><h2>Places</h2></div><section><div class="mw-heading"><h3>Scotland</h3></div>` +
        `<ul>${item("Hamilton, South Lanarkshire")}</ul></section></section>`,
    );
    expect(regionalNamesake(hamilton, "Hamilton", "Europe")).toBe(true);
    const aside = disambiguation(`<ul>${item("Hamilton, South Lanarkshire", "Hamilton, South Lanarkshire, Scotland (formerly Cadzow)")}</ul>`);
    expect(regionalNamesake(aside, "Hamilton", "Europe")).toBe(true);
    // An article of the name: by its infobox's country (Valencia is Spain's); not a disambiguation page, no list read.
    const article = (country: string, body = "") =>
      cheerio.load(`<div class="mw-parser-output"><table class="infobox"><tr><th>Country</th><td>${country}</td></tr></table>${body}</div>`);
    expect(regionalNamesake(article("Spain"), "Valencia", "Europe")).toBe(true);
    expect(regionalNamesake(article("China", `<ul>${item("Suzhou, Spain")}</ul>`), "Suzhou", "Europe")).toBe(false);
  });
});

describe("country cells", () => {
  // Populous islands (Nov 20): "Indonesia (Kalimantan), Brunei, Malaysia" named no country, so Borneo had none and
  // "malaysia" couldn't offer it.
  const cell = (text: string, lines: string[] = []) => ({ text, lines });
  it("reads a line that lists several countries, and keeps a name with 'and' in it whole", () => {
    expect(cellCountries(cell("Indonesia (Kalimantan), Brunei, Malaysia"))).toEqual(["Indonesia", "Brunei", "Malaysia"]);
    expect(cellCountries(cell("Indonesia and East Timor"))).toEqual(["Indonesia", "East Timor"]);
    expect(cellCountries(cell("Trinidad and Tobago"))).toEqual(["Trinidad and Tobago"]);
    expect(cellCountries(cell("", ["Japan", "Russia"]))).toEqual(["Japan", "Russia"]);
    const unknown = new Set<string>();
    expect(cellCountries(cell("France, Atlantis"), unknown)).toEqual(["France"]);
    expect([...unknown]).toEqual(["Atlantis"]);
  });
});

describe("rowTag", () => {
  it("tells namesakes apart by an article's qualifier, and by the part after its comma only with commaTags", () => {
    expect(rowTag(undefined, "North Vancouver (city)")).toBe("city");
    expect(rowTag(undefined, "Kansas City, Kansas")).toBeUndefined();
    expect(rowTag(undefined, "Kansas City, Kansas", true)).toBe("Kansas");
    expect(rowTag(undefined, "Portland, Maine", true)).toBe("Maine");
    expect(rowTag(undefined, "Washington, D.C.", true)).toBe("D.C.");
    expect(rowTag(undefined, "Chicago", true)).toBeUndefined();
  });
});

describe("matchFacts", () => {
  const fact = (source: string) => ({ text: "A fact.", source: `https://en.wikipedia.org/wiki/${source}` });
  const entry = (name: string, article = name, aliases: string[] = []) => ({ name, article, aliases });

  it("keeps a fact through a rename: by normalized name, source article, article title or alias", () => {
    const facts = {
      "Shape Of You": fact("Shape_Of_You"),
      "The Lion King": fact("The_Lion_King_(2019_film)"),
      "Detective Conan": fact("Case_Closed"),
      Bangkok: fact("Bangkok"),
    };
    const top = [
      entry("Shape of You"),
      entry("The Lion King (2019)", "The Lion King (2019 film)", ["The Lion King"]),
      entry("Case Closed / Detective Conan", "Case Closed"),
      entry("Bangkok"),
    ];
    expect(matchFacts(facts, top)).toEqual(["Shape Of You", "The Lion King", "Detective Conan", "Bangkok"]);
  });

  it("gives a key to one answer only, and never one another answer fits as well", () => {
    // "The Lion King" is an alias of both films: neither gets the fact by alias.
    const facts = { "The Lion King": { text: "A fact.", source: "https://en.wikipedia.org/wiki/The_Lion_King" } };
    const top = [
      entry("The Lion King (2019)", "The Lion King (2019 film)", ["The Lion King"]),
      entry("The Lion King (1994)", "The Lion King (1994 film)", ["The Lion King"]),
    ];
    expect(matchFacts(facts, top)).toEqual([undefined, undefined]);
    // An exact name wins over a fact sourced from the same article.
    expect(matchFacts({ Paris: fact("Paris"), "Paris, France": fact("Paris") }, [entry("Paris")])).toEqual(["Paris"]);
  });

  it("gives every built list the facts a rebuild would: a fact patched into a daily by hand is in scripts/facts too", () => {
    const dir = join(import.meta.dirname, "..", "public", "puzzles");
    let lists = 0;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const p: Partial<Puzzle> = JSON.parse(readFileSync(join(dir, f), "utf8"));
      if (!p.id || !p.answers) continue;
      lists++;
      const facts = readFacts(p.id);
      const keys = matchFacts(facts, p.answers);
      expect(p.answers.map((e) => e.fact ?? null), p.id).toEqual(keys.map((k) => (k ? facts[k] : null)));
    }
    expect(lists).toBeGreaterThan(50);
  });
});

describe("spelling variants", () => {
  // Owner, on buildings: "makkah royal clock tower" should count (Mecca/Makkah spellings in general).
  it("write a name with each other spelling of Mecca or Medina", () => {
    expect(spellingVariants("Mecca Royal Clock Tower")).toEqual(
      expect.arrayContaining(["Makkah Royal Clock Tower", "Makka Royal Clock Tower", "Mekka Royal Clock Tower"]),
    );
    expect(spellingVariants("Makkah")).toEqual(expect.arrayContaining(["Mecca"]));
    expect(spellingVariants("Al-Madinah")).toEqual(expect.arrayContaining(["Al-Medina"]));
    expect(spellingVariants("Burj Khalifa")).toEqual([]);
    // A whole word only: "Meccano" is no Mecca.
    expect(spellingVariants("Meccano")).toEqual([]);
  });

  // Coverage audit: "solskjaer" and "odegaard" found nothing; "hojlund" was corrected to Haaland.
  it("write a name with keyboard letters for the ones accents don't cover", () => {
    expect(spellingVariants("Ole Gunnar Solskjær")).toEqual(["Ole Gunnar Solskjaer"]);
    expect(spellingVariants("Martin Ødegaard")).toEqual(["Martin Odegaard"]);
    expect(spellingVariants("Łukasz Fabiański")).toEqual(["Lukasz Fabiański"]);
    expect(spellingVariants("Eiður Guðjohnsen")).toEqual(["Eidur Gudjohnsen"]);
    expect(spellingVariants("Pascal Groß")).toEqual(["Pascal Gross"]);
  });
});

describe("category cap", () => {
  // Coverage audit: "Premier League players" stopped at "Mb" under the cap of 3,000, so Rashford, Saka, Palmer and
  // Solskjaer were "not one of the players here". A category that fills its cap now warns.
  it("warns when a category fills its cap, naming where it stopped", () => {
    const titles = Array.from({ length: 3 }, (_, i) => `Player ${i}`);
    expect(capWarning("premier-league-goals", "Premier League players", titles, 3)).toMatch(/hit the cap of 3 titles at "Player 2"/);
    expect(capWarning("premier-league-goals", "Premier League players", titles, 4)).toBeUndefined();
  });

  it("reads every Premier League player", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", "premier-league-goals.json"), "utf8"));
    const names = new Set(p.extras.map((e) => e.name));
    for (const name of ["Marcus Rashford", "Bukayo Saka", "Cole Palmer", "Ole Gunnar Solskjær", "Fernando Torres", "Ollie Watkins"]) {
      expect(names).toContain(name);
    }
  });
});

describe("merging unranked answers", () => {
  // Coverage audit and agent B: Mugen Train vanished into Infinity Castle through "Demon Slayer", The Phantom Menace
  // into The Force Awakens through "Star Wars", the 1981 Frogger into "Frogger: He's Back!".
  it("never merges two entries through a short form cut from either name when they link different articles", () => {
    const s = (...f: string[]) => new Set(f);
    expect(shortFormOnly(["demon slayer"], s("demon slayer"), s(), "Mugen Train (film)", "Infinity Castle (film)")).toBe(true);
    expect(shortFormOnly(["frogger"], s(), s("frogger"), "Frogger", "Frogger: He's Back!")).toBe(true);
    // The same article: one thing ("PUBG" for PUBG: Battlegrounds).
    expect(shortFormOnly(["pubg"], s("pubg"), s(), "PUBG: Battlegrounds", "PUBG: Battlegrounds")).toBe(false);
    // A real name both have, or no article to tell them apart: the usual merge.
    expect(shortFormOnly(["the lion king"], s("lion king"), s(), "The Lion King", "The Lion King (2019 film)")).toBe(false);
    expect(shortFormOnly(["star wars"], s("star wars"), s(), undefined, "Star Wars: The Force Awakens")).toBe(false);
  });

  it("keeps the films and games it used to swallow", () => {
    const names = (id: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", `${id}.json`), "utf8"));
      return new Set([...p.answers, ...p.extras].map((e) => e.name));
    };
    expect(names("animated-films")).toContain("Demon Slayer: Kimetsu no Yaiba Mugen Train");
    expect(names("video-games")).toContain("Frogger");
    const films = names("films-gross");
    expect([...films].some((n) => /Phantom Menace/.test(n))).toBe(true);
    expect(films).toContain("Spider-Man 3");
  });
});

describe("counted names", () => {
  // Judge, skyscraper-cities: Taipei, Tel Aviv, Jersey City and Sharjah cost a life with no figure, though the
  // metro-area table's "Cities included" counts each one.
  it("read each name and its figure from a cell that lists several", () => {
    expect(countedNames("New York City (324), Jersey City (22), Fort Lee (2)")).toEqual([
      { name: "New York City", figure: "324" },
      { name: "Jersey City", figure: "22" },
      { name: "Fort Lee", figure: "2" },
    ]);
    // A full stop where a comma belongs.
    expect(countedNames("Burnaby (17), Vancouver (7), Coquitlam (4). New Westminster (1)").map((c) => c.name)).toEqual([
      "Burnaby", "Vancouver", "Coquitlam", "New Westminster",
    ]);
    expect(countedNames("Hong Kong (569)")).toEqual([{ name: "Hong Kong", figure: "569" }]);
    expect(countedNames("no figures here")).toEqual([]);
  });

  // grand-slam-titles: a champions-by-year cell numbers each title of the career, "Ken Rosewall (3/8)": the
  // figure is the career total, so every champion's miss shows it ("John McEnroe: 7").
  it("read a career total from a k/n count", () => {
    expect(countedNames("Ken Rosewall (3/8)")).toEqual([{ name: "Ken Rosewall", figure: "8" }]);
    // Two editions in one year (Australian Open, 1977).
    expect(countedNames("Roscoe Tanner (1/1) Vitas Gerulaitis (1/1)")).toEqual([
      { name: "Roscoe Tanner", figure: "1" },
      { name: "Vitas Gerulaitis", figure: "1" },
    ]);
  });

  it("show them on the built list", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "puzzles", "skyscraper-cities.json"), "utf8"));
    const value = (name: string) => p.extras.find((e) => e.name === name)?.value;
    expect([value("Taipei"), value("Tel Aviv"), value("Jersey City"), value("Sharjah")]).toEqual(["16", "24", "22", "26"]);
  });
});

describe("dated values", () => {
  it("label a table by the first year in its headers, else its title", () => {
    expect(datedLabel({}, ["Arrivals 2024", "Rank"], "2024")).toBe("2024");
    expect(datedLabel({}, ["Net worth (USD)", "No."], "1987–1989")).toBe("1987–1989");
    expect(datedLabel({}, ["Vehicles"], "2003-2004")).toBe("2003–2004");
    expect(datedLabel({ label: "Q4 {year}" }, ["Fourth quarter"], "2025")).toBe("Q4 2025");
    expect(datedLabel({ label: "2026" }, ["Password"], "Huntress")).toBe("2026");
    expect(datedLabel({}, ["Password"], "Huntress")).toBeUndefined();
  });

  it("read the latest year of a label", () => {
    expect(labelYear("1987–1989")).toBe(1989);
    expect(labelYear("Q4 2025")).toBe(2025);
  });

  it("read as the owner asked: rank, year, then what else is known", () => {
    expect(datedValue("2024", 6, "16.5 million")).toBe("#6 in 2024 (16.5 million)");
    expect(datedValue("2019", 3)).toBe("#3 in 2019");
    expect(datedValue("2026", 14, undefined, "Huntress")).toBe("#14 in 2026 (Huntress)");
    expect(datedValue("2016", 43, "3.0 million", "Mastercard")).toBe("#43 in 2016 (Mastercard, 3.0 million)");
    expect(datedValue("2016", undefined, "1,094,360")).toBe("1,094,360 (2016)");
    expect(datedValue("2016", undefined, undefined)).toBeUndefined();
  });

  it("label a row of a table with one row per year by that row's year", () => {
    // `perYear`: each year's top tour, the record as it grew, and other countries' rankings with a place in the label.
    expect(datedValue(datedLabel({}, ["2025"], "")!, 1, "$407,600,113")).toBe("#1 in 2025 ($407,600,113)");
    expect(datedValue(datedLabel({ label: "the record in {year}" }, ["1990"], "")!, undefined, "$175,000,000")).toBe(
      "$175,000,000 (the record in 1990)",
    );
    expect(datedValue(datedLabel({ label: "the US, 2025" }, ["Rank"], "")!, 10, "$129 billion")).toBe(
      "#10 in the US, 2025 ($129 billion)",
    );
    expect(labelYear("the US, 2025")).toBe(2025);
    // A cell listing every year it happened is labelled by the latest; a fixed figure for a "who passed $100
    // million" table.
    expect(lastYear("3 (2023, 2025, 2026)")).toBe("2026");
    expect(lastYear("2018–2019")).toBe("2018–2019");
    expect(datedValue(datedLabel({}, [lastYear("1 (2024)")], "")!, undefined, "$100 million+")).toBe("$100 million+ (2024)");
  });

  it("label a row by the month its own date names, when the rows' figures are from different days", () => {
    // switch-games ranks Nintendo's September 30, 2026 figures; Switch Sports' latest is March's.
    expect(monthYear("March 31, 2026")).toBe("March 2026");
    expect(monthYear("September 2, 2018")).toBe("September 2018");
    expect(monthYear("December 2025")).toBe("December 2025");
    expect(monthYear("2019")).toBe("2019");
    expect(datedValue(monthYear("March 31, 2026"), undefined, "18.32 million")).toBe("18.32 million (March 2026)");
  });

  it("give a show's name to its highest-ranked season only", () => {
    const rows: Parameters<typeof lowerParts>[0] = [
      { part: { base: "Squid Game" }, aliasSeeds: ["Squid Game"], redirectTarget: "Squid Game", link: "Squid Game" },
      { part: { base: "Wednesday" }, aliasSeeds: ["Wednesday"], redirectTarget: "Wednesday (TV series)", link: "Wednesday (TV series)" },
      { part: { base: "Squid Game", link: "Squid Game season 2" }, aliasSeeds: ["Squid Game"], redirectTarget: "Squid Game" },
      { part: { base: "Wednesday" }, aliasSeeds: ["Wednesday"], redirectTarget: "Wednesday (Season 2)" },
    ];
    lowerParts(rows);
    expect(rows[0]).toMatchObject({ aliasSeeds: ["Squid Game"], redirectTarget: "Squid Game" });
    expect(rows[0].part?.lower).toBeUndefined();
    // Season 2 has an article of its own, whose redirects are its names; Wednesday's has none: the show's article,
    // without the show's redirects.
    expect(rows[2]).toMatchObject({ aliasSeeds: [], redirectTarget: "Squid Game season 2", part: { lower: true } });
    expect(rows[3]).toMatchObject({ aliasSeeds: [], redirectTarget: "Wednesday (TV series)", redirects: false });
  });

  it("scale figures into the list's unit", () => {
    expect(scaledFigure(16_500_000, 1e6)).toBe("16.5");
    expect(scaledFigure(9_985_100, 1e6)).toBe("10.0");
    expect(scaledFigure(720_000, 1e6)).toBe("0.72");
    expect(scaledFigure(4_238_000, 1e3)).toBe("4,238");
  });

  it("read rank cells", () => {
    expect(rankOf("6")).toBe(6);
    expect(rankOf("=5")).toBe(5);
    expect(rankOf("3/4")).toBe(3);
    expect(rankOf("-")).toBeUndefined();
    expect(rankOf("")).toBeUndefined();
    expect(rankOf(undefined)).toBeUndefined();
  });

  it("show a low and a high estimate as one range", () => {
    expect(rangeText("400 million", "600 million")).toBe("400–600 million");
    expect(rangeText("500 million", "1 billion")).toBe("500 million–1 billion");
    expect(rangeText("600 million", "600 million")).toBe("600 million");
  });
});

describe("ranking order", () => {
  const rows = () => [{ value: 26 }, { value: 0.44 }, { value: 61, tiebreak: 1 }, { value: 61, tiebreak: 2 }, { value: 2 }];

  it("puts the biggest first, the higher tiebreak first between equals", () => {
    expect(rankRows({}, rows())).toEqual([{ value: 61, tiebreak: 2 }, { value: 61, tiebreak: 1 }, { value: 26 }, { value: 2 }, { value: 0.44 }]);
  });

  it("puts the smallest first on a lowerIsBetter list (the smallest countries), and keeps a table's own order", () => {
    expect(rankRows({ lowerIsBetter: true }, rows()).map((r) => r.value)).toEqual([0.44, 2, 26, 61, 61]);
    expect(rankRows({ lowerIsBetter: true }, rows())[3]).toEqual({ value: 61, tiebreak: 2 });
    expect(rankRows({ keepOrder: true, lowerIsBetter: true }, rows())).toEqual(rows());
  });

  // Coldest countries (Nov 20): "−4.03 °C" read as 4.03, so Canada and Russia ranked below Sweden.
  it("reads a figure below zero only where the topic says figures can be (`signed`)", () => {
    expect(parseValue("−4.03 °C (24.75 °F)", true)).toEqual({ value: -4.03, display: "−4.03" });
    expect(parseValue("-18.68 °C", true)).toEqual({ value: -18.68, display: "−18.68" });
    expect(parseValue("1.07 °C (33.93 °F)", true)).toEqual({ value: 1.07, display: "1.07" });
    // Elsewhere a dash before a number is no sign: a goal difference column, a range's dash.
    expect(parseValue("−32")).toEqual({ value: 32, display: "32" });
    expect(parseValue("2–4 billion", true)?.value).toBe(2e9);
    expect(rankRows({ lowerIsBetter: true }, [{ value: 1.07 }, { value: -3.79 }, { value: -4.03 }]).map((r) => r.value)).toEqual([-4.03, -3.79, 1.07]);
  });

  // Elements in the crust (Nov 20): "9×10−7" lost its exponent in the cell text and radium read as 9 ppm (#40).
  it("gives no figure for a power of ten, whose exponent the cell text loses, rather than a wrong one", () => {
    expect(parseValue("9×10 (9×10%)")).toBeNull();
    expect(parseValue("1.4×10−6 (1.4×10−10%)")).toBeNull();
    expect(parseValue("3 × 10")).toBeNull();
    // A plain figure, with a power of ten only in its brackets, still reads.
    expect(parseValue("0.0001 (1×10−8%)")).toEqual({ value: 0.0001, display: "0.0001" });
    expect(parseValue("461,000 (46.1%)")?.value).toBe(461000);
  });

  it("reads the page's tables first, then the other pages' (one ranking split by region)", () => {
    expect(rankedSources({ page: "Index", tables: [], pages: [{ page: "Africa", tables: [0] }, { page: "Europe", tables: [0] }] })).toEqual([
      { page: "Index", tables: [] },
      { page: "Africa", tables: [0] },
      { page: "Europe", tables: [0] },
    ]);
    expect(rankedSources({ page: "List", tables: [0, 1] })).toEqual([{ page: "List", tables: [0, 1] }]);
  });
});

describe("skipName", () => {
  it("skips total rows", () => {
    for (const s of ["Total", "Totals", "Total:", "TOTAL", "Total (2023)", "Total world", "Total US and territories", "Grand total", "Subtotal"]) {
      expect(skipName(s), s).toBe(true);
    }
  });

  it("keeps names that start with Total", () => {
    for (const s of ["TotalEnergies", "TotalBiscuit", "Totally Accurate Battlegrounds", "Total War", "Total Recall", "Total Eclipse of the Heart"]) {
      expect(skipName(s), s).toBe(false);
    }
  });
});

describe("sameKey", () => {
  it("meets the ʻokina and the apostrophe", () => {
    expect(sameKey("Nukuʻalofa")).toBe(sameKey("Nuku'alofa"));
  });

  it("keeps a numbered part apart from the thing's other parts", () => {
    // Bridgerton's cited Season 3 merged into the ranked Season 1 (cycle 5).
    expect(sameKey("Bridgerton (Season 3)")).not.toBe(sameKey("Bridgerton (Season 1)"));
    expect(sameKey("Bridgerton (Season 3)")).not.toBe(sameKey("Bridgerton"));
    expect(sameKey("Avatar (2009 film)")).toBe(sameKey("Avatar"));
  });
});

describe("placeholder rows", () => {
  it("are skipped", () => {
    for (const s of ["Untitled Peaky Blinders sequel series", "Untitled Jonestown docuseries", "Awaiting release", "TBA", "To be announced"]) {
      expect(skipName(s), s).toBe(true);
    }
  });

  it("leave works named Untitled alone", () => {
    for (const s of ["Untitled Goose Game", "Untitled", "Untitled Unmastered"]) expect(skipName(s), s).toBe(false);
  });
});

describe("country demonyms", () => {
  const line = (country: string) => COUNTRY_FORMS.find((f) => f[0] === country) ?? [];
  it("join their country's forms", () => {
    expect(line("United States")).toContain("American");
    expect(line("China")).toContain("Chinese");
    expect(line("India")).toContain("Indian");
    expect(line("France")).toContain("French");
  });

  it("belong to one country each", () => {
    const seen = new Map<string, string>();
    for (const forms of COUNTRY_FORMS) {
      for (const f of forms.slice(1)) {
        const other = seen.get(f.toLowerCase());
        expect(other === undefined || other === forms[0], `${f}: ${other} and ${forms[0]}`).toBe(true);
        seen.set(f.toLowerCase(), forms[0]);
      }
    }
  });

  it("give a country's other full names, never a part's or a namesake's", () => {
    expect(countryNames(["cabo verde"])).toContain("cape verde");
    expect(countryNames(["macao"])).toContain("macau");
    expect(countryNames(["czech republic"])).toContain("czechia");
    // England is a football nation of its own beside the United Kingdom; the Olympics' ROC is no Taiwan.
    expect(countryNames(["united kingdom"])).not.toContain("england");
    expect(countryNames(["england"])).toEqual([]);
    expect(countryNames(["roc"])).toEqual([]);
  });

  it("name a two-island state by its main island, and Saint as St (\"st kitts\" found nothing)", () => {
    const twoPart = ["Antigua and Barbuda", "Bosnia and Herzegovina", "Saint Kitts and Nevis", "Saint Vincent and the Grenadines", "São Tomé and Príncipe", "Trinidad and Tobago"];
    for (const country of twoPart) {
      const first = country.split(" and ")[0];
      expect(line(country).some((f) => normalize(f) === normalize(first)), country).toBe(true);
    }
    for (const forms of COUNTRY_FORMS.filter((f) => /^Saint /.test(f[0]))) {
      expect(forms, forms[0]).toContain(forms[0].replace(/^Saint /, "St "));
    }
    expect(line("Saint Kitts and Nevis")).toEqual(expect.arrayContaining(["St Kitts", "Saint Kitts"]));
  });
});

describe("mergeIndex", () => {
  it("keeps every indexed list and adds new ones in topic order", () => {
    const e = (id: string) => ({ id, title: id, category: "Geography", blitz: false });
    const merged = mergeIndex([e("countries-population"), e("countries-gdp")], [e("countries-area"), { ...e("countries-gdp"), blitz: true }]);
    expect(merged.map((x) => x.id)).toEqual(["countries-population", "countries-area", "countries-gdp"]);
    expect(merged[2].blitz).toBe(true);
  });
  it("gives every entry its debut flag from topics.ts, built now or not, and drops it once topics.ts does", () => {
    const e = (id: string, debut?: true) => ({ id, title: id, category: "Food", blitz: true, ...(debut ? { debut } : {}) });
    const topics = [{ id: "a" }, { id: "b", debut: true }, { id: "c", debut: true }, { id: "d" }];
    // b was built before it had the flag; c is built now; d had the flag and lost it in topics.ts.
    const merged = mergeIndex([e("a"), e("b"), e("d", true)], [e("c", true)], topics);
    expect(merged).toEqual([e("a"), e("b", true), e("c", true), e("d")]);
    expect("debut" in merged[0]).toBe(false);
  });
});

describe("infobox values", () => {
  const box = (rows: string) => cheerio.load(`<div class="mw-parser-output"><table class="infobox">${rows}</table></div>`);
  // Shohei Ohtani's infobox. The owner on MLB hits: "shohei arent even top"; a miss should say how many he has.
  it("reads MLB career hits under MLB statistics, dated while the player is active, not Japan's NPB numbers", () => {
    const ohtani = box(
      "<tr><th colspan=2>NPB statistics (through 2017 season)</th></tr><tr><th>Hits</th><td>297</td></tr>" +
        "<tr><th colspan=2>MLB statistics (through 2026 season)</th></tr><tr><th>Batting average</th><td>.281</td></tr>" +
        "<tr><th>Hits</th><td>1,194</td></tr><tr><th>Home runs</th><td>310</td></tr>",
    );
    expect(readValue(ohtani, "mlb-hits")).toMatchObject({ display: "1,194", year: "2026", number: 1194 });
    const retired = box("<tr><th colspan=2>MLB statistics</th></tr><tr><th>Hits</th><td>1,518</td></tr>");
    expect(readValue(retired, "mlb-hits")).toMatchObject({ display: "1,518", number: 1518 });
    expect(readValue(retired, "mlb-hits").year).toBeUndefined();
    const japan = box("<tr><th colspan=2>NPB statistics</th></tr><tr><th>Hits</th><td>297</td></tr>");
    expect(readValue(japan, "mlb-hits")).toMatchObject({ skip: "no MLB statistics" });
  });
});

describe("textRow (figures from the page's text)", () => {
  // The life expectancy page's note on its UN table (Nov 13), with a line break where the page's markup has one.
  const note =
    "Only countries with populations over 50,000 are listed. Due to this criterion, the table does not include such\n" +
    "countries as Monaco (LE 86.37 years, population 39,000), San Marino (LE 85.71 years, population 34,000).";
  it("ranks a row the table leaves out by the figure the text gives", () => {
    expect(textRow(note, { name: "Monaco", value: "86.37", says: "Monaco (LE 86.37 years" })).toMatchObject({
      name: "Monaco",
      value: 86.37,
      valueText: "86.37",
      redirectTarget: "Monaco",
    });
    expect(textRow(note, { name: "Monaco", value: "86.37", says: "include such countries as Monaco (LE 86.37" }).value).toBe(86.37);
  });
  it("fails when the page no longer says it, or the quote doesn't give the figure", () => {
    expect(() => textRow(note, { name: "Monaco", value: "86.50", says: "Monaco (LE 86.50 years" })).toThrow(/no longer says/);
    expect(() => textRow(note, { name: "Monaco", value: "86.37", says: "Monaco (LE" })).toThrow(/doesn't give/);
  });
  // Painters (owner, Nov 18): a famous painter's record sale, from another article, in the table's millions of dollars.
  it("reads a figure in the ranked rows' unit, with its year, from another article's words", () => {
    const dream = "In November 2025, the painting was sold for $54.7 million at Sotheby's in New York City as the star lot.";
    expect(
      textRow(dream, { name: "Frida Kahlo", value: "$54.7 million", says: "the painting was sold for $54.7 million", scale: 1e6, year: "2025" }, " million"),
    ).toMatchObject({ name: "Frida Kahlo", value: 54.7, valueText: "$54.7", note: "2025" });
    const okeeffe = "In 2014, O'Keeffe's 1932 painting Jimson Weed/White Flower No. 1 sold for $44,405,000—at the time";
    expect(textRow(okeeffe, { name: "Georgia O'Keeffe", value: "$44,405,000", says: "sold for $44,405,000", scale: 1e6 }, " million")).toMatchObject({
      value: 44.405,
      valueText: "$44.4",
    });
    // Another currency is shown as written and ranks by its dollar figure (`n`).
    const turner = "In 2014, the Primrose family sold the painting Rome, From Mount Aventine by J. M. W. Turner for £30.3m to fund";
    expect(
      textRow(turner, { name: "J. M. W. Turner", value: "£30.3m", says: "Turner for £30.3m", scale: 1e6, n: 49.9, year: "2014" }, " million"),
    ).toMatchObject({ value: 49.9, valueText: "£30.3" });
    const courbet = "The painting was sold at auction on 9 November 2015 for 15.3 million U.S. dollars, four times";
    const dollars = { name: "Gustave Courbet", value: "15.3 million U.S. dollars", says: "for 15.3 million U.S. dollars", scale: 1e6 };
    expect(textRow(courbet, dollars, " million")).toMatchObject({ value: 15.3, valueText: "$15.3" });
    const miro = "On 21 June 2017, the work Femme et Oiseaux (1940), one of his Constellations, sold at Sotheby's London for 24,571,250 GBP.";
    expect(textRow(miro, { name: "Joan Miró", value: "24,571,250 GBP", says: "for 24,571,250 GBP", scale: 1e6, n: 31.7 }, " million")).toMatchObject({
      value: 31.7,
      valueText: "£24.6",
    });
  });
  // Coordinator, Nov 18: a painter's figure must be their record, not just a sale.
  it("checks the words saying the figure is the record, on its own page if it names one", () => {
    const banksy = "In October 2021, it sold at auction for £18,582,000 (then equivalent to US$25,327,452 or €21.62M), a record for the artist.";
    const row = { name: "Banksy", value: "US$25,327,452", says: "US$25,327,452", scale: 1e6, record: "a record for the artist" };
    expect(textRow(banksy, row, " million").value).toBeCloseTo(25.33, 2);
    expect(() => textRow(banksy, { ...row, record: "the highest price ever" }, " million")).toThrow(/no longer says it's the record/);
    // The record named on another page (`recordPage`): the build passes that page's text.
    expect(() => textRow(banksy, { ...row, record: "the Getty's record" }, " million", "This surpassed the Getty's record.")).not.toThrow();
  });
});

describe("noted (a word on a figure)", () => {
  it("goes in brackets after a figure, or stands in for none", () => {
    expect(noted("7,314 km", "without Greenland")).toBe("7,314 km (without Greenland)");
    expect(noted(undefined, "not in any report")).toBe("not in any report");
  });
});

describe("yearsDaysValue", () => {
  // Read as a plain number, "61 years, 354 days" and "61 years, 26 days" are both 61: Jackson (#9), Adams (#10) and Ford
  // (#11) on oldest-presidents would tie.
  it("ranks an age to the day and shows it as written", () => {
    const [jackson, adams, ford] = ["61 years, 354 days Mar 4, 1829", "61 years, 125 days Mar 4, 1797", "61 years, 26 days Aug 9, 1974"].map(
      (t) => yearsDaysValue(t)!,
    );
    expect(jackson.value).toBeGreaterThan(adams.value);
    expect(adams.value).toBeGreaterThan(ford.value);
    expect(yearsDaysValue("61 years, 365 days")!.value).toBeLessThan(yearsDaysValue("62 years, 0 days")!.value);
    expect(adams.display).toBe("61 years, 125 days");
    expect(yearsDaysValue("57 years, 1 day")!.display).toBe("57 years, 1 day");
    expect(yearsDaysValue("78")).toBeNull();
  });
});

describe("dateValue", () => {
  // Read as a plain number, "11 February 1970" is 11 and "24 April 1970" is 24: first-satellites (Jan 1) ranked its
  // rows by the day of the month. Its table is not in date order either (Tonga's 1981 row comes after 2001's).
  it("ranks a date to the day, either way round, and shows it as written", () => {
    const [japan, china, netherlands] = ["11 February 1970", "24 April 1970", "30 August 1974"].map((t) => dateValue(t)!);
    expect(japan.value).toBeLessThan(china.value);
    expect(china.value).toBeLessThan(netherlands.value);
    expect(dateValue("31 December 1969")!.value).toBeLessThan(dateValue("1 January 1970")!.value);
    expect(dateValue("December 7, 1787")!.value).toBeLessThan(dateValue("December 12, 1787")!.value);
    expect(japan.display).toBe("11 February 1970");
    expect(dateValue("December 7, 1787")!.display).toBe("December 7, 1787");
    expect(dateValue("13 October 2020 13:36")!.display).toBe("13 October 2020");
    expect(dateValue("11 Smarch 1970")).toBeNull();
    expect(dateValue("Smarch 1970")).toBeNull();
  });

  // List judge, Jan 1: Tonga's satellite was launched in 1981 as an American one and became Tonga's in April 2002; the
  // source gives no day. A month ranks at its middle, a year at its middle, and each shows as the source writes it.
  it("ranks a month or a year with no day at its middle, shown as written", () => {
    const tonga = dateValue("April 2002")!;
    expect(tonga.display).toBe("April 2002");
    expect(tonga.value).toBeGreaterThan(dateValue("10 December 2001")!.value);
    expect(tonga.value).toBeLessThan(dateValue("28 November 2002")!.value);
    expect(dateValue("April 2013")!.value).toBeLessThan(dateValue("26 April 2013")!.value);
    expect(dateValue("April 2013")!.value).toBeGreaterThan(dateValue("14 April 2013")!.value);
    const philippines = dateValue("1996")!;
    expect(philippines.display).toBe("1996");
    expect(philippines.value).toBeGreaterThan(dateValue("13 January 1996")!.value);
    expect(philippines.value).toBeLessThan(dateValue("20 May 1997")!.value);
  });
});

describe("scaledValue", () => {
  // List judge, Dec 11: container-ports showed "51,506 thousand TEU"; the press writes "51.5 million TEU".
  it("shows a column in thousands as millions, and ranks by the same number", () => {
    expect(scaledValue(parseValue("51,506"), 1000)).toEqual({ value: 51.506, display: "51.5" });
    expect(scaledValue(parseValue("14,645"), 1000)!.display).toBe("14.6");
    expect(scaledValue(parseValue("856"), 1000)!.display).toBe("0.86");
    expect(scaledValue(parseValue("51,506"))).toEqual(parseValue("51,506"));
    expect(scaledValue(null, 1000)).toBeNull();
  });
});
