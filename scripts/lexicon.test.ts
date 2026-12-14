import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Lexicon } from "../src/game/junk";
import { judgeGuess } from "../src/game/match";
import type { Puzzle } from "../src/game/types";
import { bankPlainWords, buildLexicon, lostCountries, plainWords, strayCountries, type Bank } from "./lexicon";

describe("plainWords", () => {
  const dictionary = ["humans", "destroy", "all", "cowboys", "dallas", "swift", "jordan", "water", "an"];
  const names = ["Destroy All Humans!", "Dallas Cowboys", "Taylor Swift", "Michael Jordan", "Walter Masterson", "Jordan"];
  const words = plainWords(names, new Set(["jordan", "destroy all humans"]), ["Dallas Cowboys", "Taylor Swift"], dictionary);

  it("lists ordinary words that are part of names", () => {
    expect(words).toEqual(expect.arrayContaining(["humans", "destroy", "all"]));
  });

  it("leaves out names, and the words players name top-10 answers and ranked people by", () => {
    // "jordan" is a name; "cowboys" is how the Dallas Cowboys are named; "swift" is Taylor Swift.
    for (const w of ["jordan", "cowboys", "dallas", "swift"]) expect(words).not.toContain(w);
  });

  it("only lists words found in some name, of three letters or more", () => {
    expect(words).not.toContain("water");
    expect(words).not.toContain("an");
  });
});

describe("bankPlainWords", () => {
  const dictionary = ["humans", "music", "water", "rainier", "mount", "sapiens", "minecraft", "victoria", "lake", "falls"];
  // Minecraft is #1, Mount Rainier ranks #20 and Sapiens #66; the rest are unranked pool members, some named exactly
  // a plain word ("Humans", "Music": an obscure TV series and a song).
  const bank: Bank = {
    ranked: ["Minecraft", "Mount Rainier", "Sapiens: A Brief History of Humankind", "Water"],
    all: [
      "Minecraft", "Mount Rainier", "Sapiens: A Brief History of Humankind", "Water", "Destroy All Humans!", "Humans",
      "Pop'n Music", "Music", "Rainier", "Sapiens", "Victoria Falls", "Lake Victoria",
    ],
    namesOfNote: ["Minecraft"],
    figured: ["Minecraft", "Mount Rainier", "Sapiens: A Brief History of Humankind", "Water"],
  };
  const words = bankPlainWords(bank, ["Victoria"], dictionary);

  it("doesn't let an unranked pool member named exactly a word keep it from being plain", () => {
    // "humans" no longer offers Destroy All Humans! because some obscure entry is called "Humans".
    expect(words).toEqual(expect.arrayContaining(["humans", "music"]));
  });

  it("keeps ranked names, aliases and places as names", () => {
    expect(words).not.toContain("water");
    expect(words).not.toContain("victoria");
    expect(words).not.toContain("minecraft");
  });

  it("lists words of names with a figure too: the matcher keeps them readable on their own list", () => {
    // "rainier" stays Mount Rainier on national parks (match.test.ts, notable words), plain elsewhere.
    expect(words).toEqual(expect.arrayContaining(["rainier", "sapiens"]));
  });

  it("still lists ordinary words of ranked names that name nothing themselves", () => {
    expect(words).toContain("mount");
  });
});

describe("a country's other names, with the lexicon retrained on the bank as it is", () => {
  // The Dec 6 retrain (with rail-countries and peak-countries): names only one list of countries gives a country
  // ("Qirghizistan", "Nepalese Republic") became known names, and the matcher never corrects a known name into an
  // answer, so on the other lists with that country they stopped finding it (old lexicon: the country to confirm).
  // They stay known names (elsewhere they are free), and every such name is that country on the lists with it
  // (`countryAliases`).
  const dir = join(import.meta.dirname, "..", "public", "puzzles");
  let lex: Lexicon;
  beforeAll(() => {
    lex = buildLexicon(dir).lexicon;
  }, 60_000);
  const read = (id: string, guess: string) => {
    const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
    if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
    if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
    return r.kind === "unknown" && r.known ? "known" : r.kind;
  };

  it.each([
    ["coldest-countries", "Qirghizistan", "correct? Kyrgyzstan"],
    ["coldest-countries", "Qazaqistan", "near? Kazakhstan"],
    ["asia-population", "Talibani Afghanistan", "near? Afghanistan"],
    // A list of countries' name for a country is that country on every list of countries (`countryAliases`).
    ["winter-olympics-countries", "kirghizstan", "near? Kyrgyzstan"],
    // Japan's prefectures are known names (SUBDIVISIONS), never corrected into a city (list judge, Dec 6: "kanagawa"
    // offered Kanazawa and Yanagawa, "ishikawa" Ichikawa); one named like its capital is that city.
    ["japan-cities", "kanagawa", "known"],
    ["japan-cities", "ishikawa", "known"],
    ["japan-cities", "hokkaido", "known"],
    ["japan-cities", "osaka", "correct Osaka"],
    // A breakaway state is a row of its own on countries-population, no name of Georgia's: it stays known, never
    // corrected into another country (the first fix made "abkhazia" Afghanistan in the box on peak-countries).
    ["peak-countries", "Abkhazia", "known"],
    ["asia-population", "Abkhazia", "known"],
    // A name a country list gives a country stays a known name, free on a list that isn't of countries: with such names
    // left out of the known names, high-capitals (Dec 11 daily) offered Brussels for "Brésil", Kingston for
    // "Kirgistan", Beirut for "Bharot" and Beijing for "P. R. China" (coordinator, Dec 6).
    ["high-capitals", "Brésil", "known"],
    ["high-capitals", "Kirgistan", "known"],
    ["high-capitals", "Bharot", "known"],
    ["high-capitals", "P. R. China", "known"],
    // A dissolved state is free on a list of countries without its row, though nobel-countries and world-cup-wins give
    // Russia "Soviet Union" (the week's audit, Dec 6: with every list's names as country aliases, "ussr" offered Russia
    // on nuclear-countries). Two lists give Germany "West Germany": it stays Germany's.
    ["nuclear-countries", "ussr", "known"],
    ["countries-exports", "soviet union", "known"],
    ["olympic-medals", "ussr", "correct Soviet Union"],
    ["world-heritage-countries", "west germany", "correct? Germany"],
  ])("%s: %s -> %s", (id, guess, want) => {
    expect(read(id, guess)).toBe(want);
  });

  // Islands and world-cup-wins take every country, though their nouns aren't countries, and the matcher reads country
  // aliases only on lists of countries named so; `everyCountry` in src/game/match.ts reads them on these too (Dec 6).
  it.each([
    ["islands", "Nepalese Republic", "near? Nepal"],
    ["islands", "Nepali Republic", "near? Nepal"],
    ["world-cup-wins", "Nepalese Republic", "near? Nepal"],
    ["world-cup-wins", "Nepali Republic", "near? Nepal"],
  ])("%s: %s -> %s (a list that takes every country)", (id, guess, want) => {
    expect(read(id, guess)).toBe(want);
  });

  // Dec 14 (coordinator's old-vs-new compare): military-personnel's names for armed forces and the new lists' junk
  // redirects became country aliases, so on every list of countries "israeli defense forces" offered Israel, "people's
  // liberation army" China, "immigration to ecuador" Ecuador: a life if confirmed. An armed force is no name of its
  // country (aliases.ts `armedForce`), nor are its migrants, languages, regions, a movement or a regime (`countryJunk`,
  // COUNTRY_JUNK). They stay known names, free; military-personnel keeps its own.
  it.each([
    ["ballon-dor-countries", "israeli defense forces", "Israel"],
    ["ballon-dor-countries", "people's liberation army", "China"],
    ["countries-area", "korean people's army", "North Korea"],
    ["countries-area", "sudanese armed forces", "Sudan"],
    ["countries-area", "royal bahamas defence force", "Bahamas"],
    ["countries-area", "ethiopian national defense force", "Ethiopia"],
    ["beer-per-capita", "uganda people's defence force", "Uganda"],
    ["countries-area", "japanese military", "Japan"],
    ["countries-area", "immigration to ecuador", "Ecuador"],
    ["countries-area", "north corean languages", "North Korea"],
    ["countries-area", "eastern burma", "Myanmar"],
    ["countries-area", "free libya", "Libya"],
    ["countries-area", "free democratic libya", "Libya"],
  ])("%s: %s is no name of %s", (id, guess, country) => {
    expect(read(id, guess)).not.toContain(country);
  });
  it.each([
    ["military-personnel", "people's liberation army", "correct China"],
    ["military-personnel", "israel defense forces", "near Israel"],
    // A country's formal names still reach it on every list of countries.
    ["countries-area", "kingdom of cambodia", "near? Cambodia"],
    ["countries-area", "korea dpr", "near? North Korea"],
    ["countries-area", "republic of the union of myanmar", "near? Myanmar"],
    ["countries-area", "republica bolivariana de venezuela", "near? Venezuela"],
  ])("%s: %s -> %s", (id, guess, want) => {
    expect(read(id, guess)).toBe(want);
  });
  /** Losses a retrain may take while a matcher change is pending: none now. */
  const PENDING = new Set<string>();

  /** The lexicon as last committed (git HEAD), or the one on disk outside git; a retrain on disk is compared with the one before it. */
  const committed = (): Lexicon => {
    try {
      const json = execFileSync("git", ["show", "HEAD:public/puzzles/lexicon.json"], { cwd: join(dir, "..", ".."), encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] });
      return JSON.parse(json) as Lexicon;
    } catch {
      return JSON.parse(readFileSync(join(dir, "lexicon.json"), "utf8")) as Lexicon;
    }
  };

  it("a retrain takes no country from a name a country list gives it, on any country list", () => {
    expect(lostCountries(dir, committed(), lex).filter((l) => !PENDING.has(l))).toEqual([]);
  }, 120_000);

  it("a retrain makes no name a country list gives a country another answer on a list that isn't of countries", () => {
    expect(strayCountries(dir, committed(), lex, 20)).toEqual([]);
  }, 180_000);
});
