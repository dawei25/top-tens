// Checks against the built puzzle bank in public/puzzles.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Lexicon } from "./junk";
import { heldDebuts, localDate, rollHoldouts, type DailyEntry, type ListMeta } from "./daily";
import { judgeGuess, peopleList } from "./match";
import type { Puzzle } from "./types";

const dir = join(import.meta.dirname, "../../public/puzzles");
const read = <T,>(f: string): T => JSON.parse(readFileSync(join(dir, f), "utf8"));
/** A list's judge verdict (scripts/judge/verdicts), if it has one. */
const verdict = (id: string): { ownerVeto?: string; decision?: string; by?: string } | undefined => {
  try {
    return JSON.parse(readFileSync(join(import.meta.dirname, "../../scripts/judge/verdicts", `${id}.json`), "utf8"));
  } catch {
    return undefined;
  }
};
const lex = read<Lexicon>("lexicon.json");
const judge = (id: string, guess: string) => judgeGuess(guess, read<Puzzle>(`${id}.json`), new Set(), lex);

describe("built puzzles", () => {
  it("hedge funds: a firm-name word alone gives nothing away (the judge, Nov 7)", () => {
    for (const g of ["capital", "management", "asset management", "investment management", "associates", "technologies", "partners"]) {
      expect(judge("hedge-funds", g).kind, g).toBe("unknown");
    }
    expect(judge("hedge-funds", "bridgewater")).toMatchObject({ kind: "correct", entry: { name: expect.stringContaining("Bridgewater") } });
    expect(judge("hedge-funds", "aqr capital")).toMatchObject({ kind: "correct" });
    expect(judge("hedge-funds", "glg")).toMatchObject({ kind: "correct", entry: { name: "Man Group" } });
    expect(judge("hedge-funds", "2 sigma")).toMatchObject({ kind: "correct", entry: { name: "Two Sigma" } });
    expect(judge("hedge-funds", "renaissance tech")).toMatchObject({ kind: "correct", entry: { name: "Renaissance Technologies" } });
    expect(judge("hedge-funds", "two sigma ventures").kind).toBe("unknown");
  });

  it("video games: number-aware matching", () => {
    expect(judge("video-games", "gta5")).toMatchObject({ kind: "correct", entry: { name: "Grand Theft Auto V" } });
    expect(judge("video-games", "gta v")).toMatchObject({ kind: "correct", entry: { name: "Grand Theft Auto V" } });
    expect(judge("video-games", "gta 6").kind).not.toBe("correct");
    expect(judge("video-games", "grand theft auto").kind).not.toBe("near");
    expect(judge("video-games", "skyrim")).toMatchObject({ kind: "correct" });
  });

  it("countries: every country is an accepted answer, so wrong ones cost a life", () => {
    expect(judge("countries-area", "Austria")).toMatchObject({ kind: "near", entry: { name: "Austria" } });
    expect(judge("countries-population", "Fiji")).toMatchObject({ kind: "near" });
    expect(judge("countries-population", "Liechtenstein")).toMatchObject({ kind: "near" });
    expect(judge("countries-population", "Elon Musk").kind).toBe("unknown");
    expect(judge("countries-population", "asdf")).toMatchObject({ kind: "unknown", junk: true });
  });
});

describe("codes", () => {
  it("keyboard mash never fuzzy-matches an airport code", () => {
    expect(judge("airports", "asdf")).toMatchObject({ kind: "unknown", junk: true });
    expect(judge("airports", "ATL")).toMatchObject({ kind: "correct" });
  });
});

describe("first names and partial names", () => {
  it.each([
    ["wilt", "Wilt Chamberlain"],
    ["kareem", "Kareem Abdul-Jabbar"],
    ["dirk", "Dirk Nowitzki"],
    ["kobe", "Kobe Bryant"],
    ["kobe brynt", "Kobe Bryant"],
  ])("nba-points: %s -> %s", (guess, name) => {
    expect(judge("nba-points", guess)).toMatchObject({ kind: "correct", entry: { name } });
  });

  it("a shared name takes the natural reading: the famous one first, the other once he's found", () => {
    expect(judge("nba-points", "jordan")).toMatchObject({ kind: "correct", corrected: true, entry: { name: "Michael Jordan" } });
    const mj = read<Puzzle>("nba-points.json").answers.find((e) => e.name === "Michael Jordan")!.rank;
    expect(judgeGuess("jordan", read<Puzzle>("nba-points.json"), new Set([mj]))).toMatchObject({
      kind: "near",
      corrected: true,
      entry: { name: "DeAndre Jordan" },
    });
    const kevin = judge("nba-points", "kevin");
    if (kevin.kind === "typo") expect(kevin.suggestions.length).toBeLessThanOrEqual(4);
    else expect(kevin).toMatchObject({ corrected: true });
  });
});

describe("a lone surname on a list of people", () => {
  // The owner (Nov 9): "robinson auto corrects into 3 options, none of them even jackie robinson which was my
  // intention". It offered Brooks (#49), Frank (#36) and Robinson Canó (#80), whose first name it is.
  it("mlb-hits: robinson offers the Robinsons, Jackie among them, and not Robinson Canó", () => {
    expect(judge("mlb-hits", "robinson")).toEqual({
      kind: "typo",
      suggestions: ["Brooks Robinson", "Frank Robinson", "Jackie Robinson", "Wilbert Robinson"],
    });
  });
  // "judge" put Joe Judge (#138, the 1920s) in the box, and Aaron Judge is what a player means.
  it("mlb-hits: judge offers Aaron Judge beside Joe Judge (#138), rather than putting the deep one in the box", () => {
    expect(judge("mlb-hits", "judge")).toEqual({ kind: "typo", suggestions: ["Aaron Judge", "Joe Judge"] });
  });
  // The same rules on other lists of people.
  it("nba-points: russell is Bill Russell's surname too, not only Russell Westbrook's (#14) first name", () => {
    expect(lands("nba-points", "russell")).toEqual(expect.arrayContaining(["Bill Russell", "Russell Westbrook"]));
    // Thurman Thomas (#17) by his surname, rather than a choice with Thomas Jones (#27) by his first name.
    expect(judge("nfl-rushing-yards", "thomas")).toMatchObject({ kind: "near", corrected: true, entry: { name: "Thurman Thomas" } });
  });
  it("nba-rebounds: jordan offers Michael Jordan beside DeAndre Jordan (#33); fiction-authors: martin, George R. R. Martin", () => {
    expect(judge("nba-rebounds", "jordan")).toEqual({ kind: "typo", suggestions: ["DeAndre Jordan", "Michael Jordan"] });
    expect(lands("fiction-authors", "martin")).toEqual(expect.arrayContaining(["George R. R. Martin"]));
    // Among the pool's namesakes, the ones with a figure come first: Magic Johnson, not an alphabetical sample.
    expect(lands("nba-points", "johnson")).toContain("Magic Johnson");
  });
  it("keeps what already read well: a top-10 alias counts at once, a common first name stays a first name", () => {
    expect(judge("spotify-artists", "taylor")).toMatchObject({ kind: "correct", corrected: false, entry: { name: "Taylor Swift" } });
    // A first name the list has far more often than as a surname is a first name: "peter" is Peter Crouch (#30), not
    // a reason to ask about Sergio Peter.
    expect(judge("premier-league-goals", "peter")).toMatchObject({ kind: "near", corrected: true, entry: { name: "Peter Crouch" } });
  });
});

describe("a franchise's name", () => {
  // Player's note: "monsters" filled in Monsters University (#10) when Monsters, Inc. (#14) is just as much "monsters".
  it("pixar-films: monsters offers Monsters University and Monsters, Inc.", () => {
    const r = judge("pixar-films", "monsters");
    expect(r.kind).toBe("typo");
    if (r.kind === "typo") expect(r.suggestions).toEqual(expect.arrayContaining(["Monsters University", "Monsters, Inc."]));
  });
});

describe("intent edge cases", () => {
  it("a misspelled first name fills its own entry, not a lookalike surname", () => {
    expect(judge("nba-points", "kareen")).toMatchObject({ kind: "correct", corrected: true, entry: { name: "Kareem Abdul-Jabbar" } });
  });
  it("the exact name of a ranked entry counts; an unranked one that others contain offers choices", () => {
    expect(judge("films-gross", "avatar")).toMatchObject({ kind: "correct", entry: { name: "Avatar" } });
    expect(judge("youtube-channels", "mrbeast")).toMatchObject({ kind: "correct", entry: { name: "MrBeast" } });
    const w = judge("video-games", "witcher");
    expect(w.kind).toBe("typo");
    if (w.kind === "typo") expect(w.suggestions).toContain("The Witcher 3: Wild Hunt");
  });
  it("spacing never matters", () => {
    // "spiderman" is the shared Spider-Man alias: three films, so it asks for more rather than listing them.
    const r = judge("films-gross", "spiderman");
    if (r.kind === "typo") expect(r.suggestions.every((s) => s.startsWith("Spider-Man"))).toBe(true);
    else expect(r).toMatchObject({ kind: "unknown", junk: false, vague: expect.any(Number) });
  });
  it("never lists more than two choices for a misspelling", () => {
    for (const g of ["kareem", "jams", "harde", "malon"]) {
      const r = judge("nba-points", g);
      if (r.kind === "typo") expect(r.suggestions.length).toBeLessThanOrEqual(2);
    }
  });
});

describe("owner playtest cases", () => {
  it.each([
    ["islands", "UK", "Great Britain"],
    ["islands", "United Kingdom", "Great Britain"],
    ["islands", "Britain", "Great Britain"],
    ["olympic-medals", "USSR", "Soviet Union"],
    ["nba-points", "wilt", "Wilt Chamberlain"],
    ["nba-points", "kareem", "Kareem Abdul-Jabbar"],
  ])("%s: %s counts as %s", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ kind: "correct", entry: { name } });
  });

  it.each([
    ["islands", "Faroe Islands"],
    ["youtube-channels", "Smosh"],
  ])("%s: %s is an accepted answer", (id, guess) => {
    const r = judge(id, guess);
    if (r.kind === "typo") expect(r.suggestions).toContain(guess);
    else expect(r.kind).toBe("near");
  });

  it("islands: New Zealand offers both islands", () => {
    expect(judge("islands", "New Zealand")).toEqual({ kind: "typo", suggestions: ["North Island", "South Island"] });
  });
});

describe("picking a choice", () => {
  it("an exact unranked name counts when the longer names are unranked too (Matterhorn)", () => {
    expect(judge("mountains", "Matterhorn")).toMatchObject({ kind: "near", entry: { name: "Matterhorn" } });
  });
  it("a picked choice resolves to that entry", () => {
    const p = read<Puzzle>("video-games.json");
    const r = judgeGuess("witcher", p, new Set(), lex);
    expect(r.kind).toBe("typo");
    if (r.kind !== "typo") return;
    const pick = judgeGuess("The Witcher", p, new Set(), lex, r.suggestions);
    expect(pick).toMatchObject({ kind: "near", entry: { name: "The Witcher" } });
  });
});

describe("the daily schedule", () => {
  // Separate topics for Today's list and Today's Blitz started on Nov 2; earlier Blitz picks are frozen as they ran.
  const SEPARATE = "2026-11-02";
  const days = read<DailyEntry[]>("daily.json");
  const category = new Map(read<{ id: string; category: string }[]>("index.json").map((x) => [x.id, x.category]));
  it("runs Today's list once, from the day lists and Blitzes split; a Blitz again only 30 days after its last Blitz", () => {
    const seen = new Map<string, string>();
    const lastBlitz = new Map<string, string>();
    const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;
    for (const d of days) {
      if (d.date >= SEPARATE) {
        expect(seen.get(d.id), `${d.id} on ${d.date} already ran on ${seen.get(d.id)}`).toBeUndefined();
        expect(d.blitz, `${d.date}: the list is its own Blitz`).not.toBe(d.id);
        // A day doesn't wait for a new Blitz (owner, Nov 4): it may rerun a list in random play, in another category.
        const before = d.blitz && seen.get(d.blitz);
        if (d.blitz && before) {
          const last = lastBlitz.get(d.blitz);
          expect(!last || daysBetween(last, d.date) >= 30, `${d.blitz} on ${d.date} ran as a Blitz on ${last}`).toBe(true);
          expect(category.get(d.blitz), `${d.date}: Blitz rerun ${d.blitz} in the list's category`).not.toBe(category.get(d.id));
        }
      }
      for (const id of [d.id, d.blitz]) if (id && !seen.has(id)) seen.set(id, d.date);
      if (d.blitz) lastBlitz.set(d.blitz, d.date);
    }
    // A Blitz never spoils a later day's list.
    for (const d of days) {
      const later = days.find((x) => x.date > d.date && x.id === d.blitz);
      expect(later, `${d.blitz}: Blitz on ${d.date}, Today's list on ${later?.date}`).toBeUndefined();
    }
  });
  it("gives every day its own Blitz", () => {
    for (const d of days) expect(d.blitz, d.date).toBeTruthy();
  });
  // Nov 3-5 ran three Geography lists in a row (populations, parks, lakes); the owner swapped Nov 5 out.
  it("never runs Today's list from one category three days running, from Nov 3", () => {
    const recent = days.filter((d) => d.date >= "2026-11-03");
    for (let i = 2; i < recent.length; i++) {
      const [a, b, c] = recent.slice(i - 2, i + 1).map((d) => category.get(d.id));
      expect(a === b && b === c, `${recent[i - 2].date} to ${recent[i].date}: three ${c} lists`).toBe(false);
    }
  });
  it("never schedules a list the owner vetoed as a daily", () => {
    const vetoed = days.filter((d) => d.date >= "2026-11-05" && verdict(d.id)?.ownerVeto).map((d) => `${d.date} ${d.id}`);
    expect(vetoed).toEqual([]);
  });
});

describe("new lists debut as dailies", () => {
  // The owner's flow: a new list runs first as Today's list (or Blitz), and joins random play the day after.
  const days = read<DailyEntry[]>("daily.json");
  const index = read<ListMeta[]>("index.json");
  const debuts = index.filter((m) => m.debut);
  const first = (id: string) => days.filter((d) => d.id === id || d.blitz === id).map((d) => d.date).sort()[0];
  /** A day's Blitz is free play since Nov 10: a list first scheduled as one joins random play on that day. */
  const out = (id: string, today: string) => days.some((d) => (d.id === id && d.date < today) || (d.blitz === id && d.date <= today));
  it("each new list is unscheduled, scheduled from today on, or has run; random play follows", () => {
    const today = localDate();
    for (const { id } of debuts) {
      const debut = first(id);
      const held = rollHoldouts(days, index, undefined, today).has(id);
      if (out(id, today)) expect(heldDebuts(days, index, today).has(id), `${id} ran on ${debut}`).toBe(false);
      else expect(held, `${id} ${debut ? `debuts on ${debut}` : "has no day yet"}: held from random play`).toBe(true);
    }
  });
  it("no new list a judge sent to free play waits for a day that never comes", () => {
    // Drop `debut` in topics.ts for a list no daily will take (scripts/schedule.ts lists them).
    const judged = (id: string) => (verdict(id)?.by === "builder" ? undefined : verdict(id)?.decision);
    const stuck = debuts.filter(({ id }) => !first(id) && ["free-play", "reject"].includes(judged(id) ?? "")).map((m) => m.id);
    expect(stuck).toEqual([]);
  });
});

// The coverage audit (Nov 8) played all 112 lists before launch. A guess lands on an entry (corrected or not), is
// offered among choices, or neither.
const lands = (id: string, guess: string): string[] => {
  const r = judge(id, guess);
  return r.kind === "typo" ? r.suggestions : "entry" in r ? [r.entry.name] : [];
};

describe("coverage audit: matching rules", () => {
  it("a real name that isn't an answer says so (hedge-funds: Point72)", () => {
    for (const [id, g] of [["hedge-funds", "Point72"], ["hedge-funds", "Jane Street"], ["netflix-seasons", "ozark"], ["skyscraper-cities", "manila"]]) {
      const r = judge(id, g);
      // Free and plain ("Point72 isn't in this ranking."), or an answer once the data takes it in.
      if (r.kind === "unknown") expect(r, `${id}: ${g}`).toMatchObject({ junk: false, known: true });
      else expect(r.kind, `${id}: ${g}`).toBe("near");
    }
  });

  it.each([
    ["countries-population", "afganistan", "Afghanistan"],
    ["countries-population", "irland", "Ireland"],
    ["countries-population", "guatamala", "Guatemala"],
    ["countries-area", "afganistan", "Afghanistan"],
    ["countries-gdp", "irland", "Ireland"],
    ["olympic-medals", "afganistan", "Afghanistan"],
    ["countries-population", "columbia", "Colombia"],
    ["rivers", "missisippi", "Mississippi"],
    ["rivers", "mississipi", "Mississippi"],
    ["rivers", "missisipi", "Mississippi"],
  ])("%s: a misspelling stored as an alias elsewhere, %s, still finds %s", (id, guess, name) => {
    expect(lands(id, guess)).toEqual([name]);
  });

  it.each([
    ["farm-products", "hay", "Pork"],
    ["landlocked-countries", "car", "Czech Republic"],
    ["websites", "snapchat", "Stripchat"],
    ["websites", "snapchat", "ShareChat"],
    ["websites", "snap chat", "ShareChat"],
    ["premier-league-goals", "fernando torres", "Fernando"],
    ["spotify-songs", "seven nation army", "Seven"],
    ["europe-cities", "praha", "Praia"],
    ["athletes-earnings", "alcaraz", "Canelo Álvarez"],
    ["retailers", "kmart", "Walmart"],
    ["us-surnames", "johnston", "Johnson"],
    ["us-surnames", "harrison", "Harris"],
    ["us-surnames", "cohen", "Chen"],
    ["us-surnames", "muller", "Miller"],
    ["boys-names", "jeremy", "Jeffrey"],
    ["girls-names", "christina", "Christine"],
    ["girls-names", "marie", "Maria"],
    ["video-games", "mario kart ds", "Mario Kart 8"],
    ["video-games", "modern warfare 2", "Call of Duty: Modern Warfare"],
    ["car-models", "vw bus", "Volkswagen Beetle"],
    ["car-makers", "gac motor", "General Motors"],
    // The leak audit for one slip beside words only one answer has (Nov 13).
    ["countries-population", "dan marino", "San Marino"],
    ["nfl-passing-yards", "san marino", "Dan Marino"],
    ["music-artists", "green bay", "Green Day"],
    ["manga", "astro bot", "Astro Boy"],
    ["buildings", "princess power", "Princess Tower"],
    ["us-cities", "sao francisco", "San Francisco"],
  ])("%s: %s is never %s", (id, guess, name) => {
    expect(lands(id, guess)).not.toContain(name);
  });

  it.each([
    ["super-bowl-wins", "pass"],
    ["nfl-rushing-yards", "dunno"],
    ["mlb-home-runs", "dunno"],
    ["europe-cities", "dunno"],
    ["companies-revenue", "no idea"],
    ["countries-population", "idk"],
  ])("%s: giving up (%s) is free and never an answer", (id, guess) => {
    expect(judge(id, guess)).toEqual({ kind: "unknown", junk: false, giveUp: true });
  });

  it.each([
    ["fast-food-chains", "pizza"],
    ["fast-food-chains", "coffee"],
    ["fast-food-chains", "burgers"],
    ["sports-leagues", "football"],
    ["sports-leagues", "basketball"],
    ["sports-leagues", "baseball"],
    ["sports-leagues", "hockey"],
    ["sports-leagues", "rugby"],
    ["farm-products", "meat"],
    ["farm-products", "fruit"],
    // A kind of place names no one site (the builder, Dec 11: "basilica" put St. Peter's, #3, in the box).
    ["monuments", "basilica"],
    ["monuments", "memorial"],
    ["monuments", "cathedral"],
    ["monuments", "mosque"],
    ["monuments", "wall"],
    ["monuments", "castles"],
    // An industry names no one company (list judge, Dec 11: "pharma" put Astellas Pharma in the box).
    ["pharma-companies", "pharma"],
    ["pharma-companies", "pharmaceuticals"],
    ["pharma-companies", "healthcare"],
    ["pharma-companies", "laboratories"],
    ["retailers", "health"],
    // (week's audit, Dec 11: "sciences" offered Gilead Sciences, #18, a life if confirmed)
    ["pharma-companies", "sciences"],
    // (list judge, Dec 14: "electronics" put Samsung Electronics in the box, "platforms" Meta Platforms, "computer"
    // Quanta Computer, #18, a life if confirmed)
    ["tech-companies", "electronics"],
    ["tech-companies", "platforms"],
    ["tech-companies", "computer"],
    ["tech-companies", "computers"],
    // A kind of creature names no one row on a list of animals (list judge, Dec 18: "bugs" put Assassin bugs, #6, in the
    // box, "flies" Tsetse flies, #7)
    ["deadliest-animals", "bugs"],
    ["deadliest-animals", "flies"],
  ])("%s: the category word %s asks for more", (id, guess) => {
    expect(judge(id, guess)).toMatchObject({ kind: "unknown", vague: expect.any(Number) });
  });
  // Elsewhere a kind of creature is a word of a name: "bugs" is A Bug's Life (old vs new matching, Dec 18).
  it("pixar-films: bugs is A Bug's Life to confirm", () => {
    expect(judge("pixar-films", "bugs")).toMatchObject({ entry: expect.objectContaining({ name: "A Bug's Life" }), corrected: true });
  });
  // On a list of surnames a full name is its family name, to confirm (coverage audit, Dec 18: "jackie chan" said it
  // isn't in this ranking, "bruce lee" and "xi jinping" found nothing).
  it.each([
    ["chinese-surnames", "jackie chan", "Chén", "correct"],
    ["chinese-surnames", "bruce lee", "Lǐ", "correct"],
    ["chinese-surnames", "xi jinping", "Xí", "near"],
    ["us-surnames", "john smith", "Smith", "correct"],
  ])("%s: %s is %s to confirm", (id, guess, name, kind) => {
    expect(judge(id, guess)).toMatchObject({ kind, entry: expect.objectContaining({ name }), corrected: true });
  });
  it("surnames: a place or a Western first name is no one's family name", () => {
    expect(judge("chinese-surnames", "hong kong")).toMatchObject({ kind: "unknown" });
    expect(judge("us-surnames", "taylor swift")).toMatchObject({ kind: "unknown" });
    expect(judge("chinese-surnames", "yao ming")).toMatchObject({ kind: "typo", suggestions: ["Míng", "Yáo"] });
  });
  // A symbol in an alias is dropped by normalize(), so "∞ War" was "war" and "O=O" was "o o": a plain word gave the
  // top-10 answer away (data agent, Dec 18). validate.ts `symbolAliases` stops new ones.
  it.each([
    ["films-gross", "war"],
    ["us-box-office", "war"],
    ["expensive-films", "war"],
    ["elements-crust", "o o"],
  ])("%s: %s gives no answer away", (id, guess) => {
    expect(judge(id, guess).kind).toBe("unknown");
  });
  // Every word a generic one ("united", "state"), but together one slip from a whole name: a name to confirm, not a
  // category (coverage audit, Dec 25: "united state" found nothing on any country list).
  it.each([
    ["countries-gdp", "united state", "United States"],
    ["countries-gdp", "the united state", "United States"],
    ["countries-population", "united state", "United States"],
  ])("%s: %s is %s to confirm", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ kind: expect.stringMatching(/correct|near/), entry: expect.objectContaining({ name }), corrected: true });
  });
  it.each([
    ["countries-gdp", "united"],
    ["countries-gdp", "state"],
    ["us-states-population", "united state"],
    ["us-states-population", "new state"],
  ])("%s: %s alone still names nothing", (id, guess) => {
    expect(judge(id, guess).kind).not.toMatch(/correct|near/);
  });
  // A body of water named after a place names the water, not the place (coverage audit, Dec 25, fish-countries:
  // "philippine sea" offered the Philippines, "japan sea" Japan by a slip of "japanese").
  it.each([
    ["countries-gdp", "philippine sea"],
    ["countries-gdp", "japan sea"],
    ["countries-gdp", "irish sea"],
    ["coastline-countries", "norwegian sea"],
    ["coastline-countries", "peru current"],
  ])("%s: %s is no country", (id, guess) => {
    expect(judge(id, guess).kind).toBe("unknown");
  });
  it.each([
    ["lakes", "lake superior", "Lake Superior"],
    ["rivers", "nile river", "Nile"],
  ])("%s: %s still counts on a list of waters", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ entry: expect.objectContaining({ name: expect.stringContaining(name.split(" ").pop()!) }) });
  });
  it("deadliest-animals: a row's own name still counts", () => {
    expect(judge("deadliest-animals", "tsetse fly")).toMatchObject({ kind: "correct", entry: expect.objectContaining({ name: "Tsetse flies" }) });
    expect(judge("deadliest-animals", "assassin bug")).toMatchObject({ kind: "correct", entry: expect.objectContaining({ name: "Assassin bugs" }) });
  });
  // A real name with a category word in it still says it isn't in the ranking, not that it's no answer at all
  // (old vs new matching, Dec 11: "Gilead Sciences" on christmas-films lost its line once "science" was a category).
  it.each([
    ["christmas-films", "gilead sciences"],
    ["christmas-films", "london science museum"],
  ])("%s: the real name %s isn't in this ranking", (id, guess) => {
    expect(judge(id, guess)).toEqual({ kind: "unknown", junk: false, known: true });
  });
  // A misspelling the lexicon stores finds its own entry, though it is a plain word and someone's name too (week's
  // audit, Dec 11: "lily" said "Lily isn't in this ranking" with Eli Lilly at #4).
  it("pharma-companies: lily is Eli Lilly to confirm", () => {
    expect(judge("pharma-companies", "lily")).toMatchObject({ kind: "correct", entry: expect.objectContaining({ name: "Eli Lilly" }), corrected: true });
  });
  it("pharma-companies: science alone is free and offers no company", () => {
    expect(judge("pharma-companies", "science")).toEqual({ kind: "unknown", junk: false });
  });

  // The plural of a name several entries share offers them all, as the name alone does ("carolina"): "carolinas" put
  // South Carolina (#8) in the box on first-states, a giveaway with North Carolina at #12 (list judge, Dec 11).
  it.each([
    ["first-states", "carolinas", ["North Carolina", "South Carolina"]],
    ["first-states", "the carolinas", ["North Carolina", "South Carolina"]],
    ["us-states-population", "carolinas", ["North Carolina", "South Carolina"]],
    ["us-states-population", "virginias", ["Virginia", "West Virginia"]],
    ["us-states-population", "dakotas", ["North Dakota", "South Dakota"]],
    ["countries-population", "congos", ["Democratic Republic of the Congo", "Republic of the Congo"]],
  ])("%s: %s offers every entry of that name", (id, guess, names) => {
    expect(judge(id, guess)).toEqual({ kind: "typo", suggestions: names });
  });

  // Holders of one office are all famous for it, and the list ranks them by something else (age), so a first name
  // they share means none of them: "james" put Buchanan (#5) in the box, "george" Bush Sr. rather than Washington
  // (list judge, Dec 11). Three or more ask for more, two are offered.
  it.each(["james", "john", "george", "william"])("oldest-presidents: the shared first name %s asks for more", (guess) => {
    expect(judge("oldest-presidents", guess)).toMatchObject({ kind: "unknown", junk: false, vague: expect.any(Number) });
  });
  it("oldest-presidents: a first name two presidents share offers both", () => {
    expect(judge("oldest-presidents", "andrew")).toEqual({ kind: "typo", suggestions: ["Andrew Jackson", "Andrew Johnson"] });
  });
  // On a list of places, what follows a name's comma says where it is: "california" put Orange County, California
  // (#6) in the box on US counties (list judge, Dec 11). A state is no county; the name with it still counts.
  it.each([
    ["us-counties", "california"],
    ["us-counties", "texas"],
    ["us-counties", "florida"],
    ["rivers", "surrey"],
  ])("%s: %s, only the place a name is in, is no answer", (id, guess) => {
    expect(judge(id, guess)).not.toHaveProperty("entry");
    expect(judge(id, guess)).not.toHaveProperty("suggestions");
  });
  it("us-metros: kansas is Kansas City to confirm, never Manhattan, Kansas", () => {
    expect(judge("us-metros", "kansas")).toMatchObject({ entry: expect.objectContaining({ name: "Kansas City" }), corrected: true });
  });
  it.each([
    ["us-counties", "orange county california", "Orange County, California"],
    ["us-counties", "orange county, florida", "Orange County, Florida"],
    ["us-counties", "orange county", "Orange County, California"],
  ])("%s: %s is still %s", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ entry: expect.objectContaining({ name }) });
  });
  // A part of the world is no answer inside it: "africa" and "south america" offered South Africa on rice-countries
  // (list judge, Dec 14; first flagged on coffee-countries, Nov 5), and a region's name offered the city named after it
  // on italy-cities ("calabria" was Reggio Calabria, which Blitz counts at once). Each says it isn't in the ranking.
  it.each([
    ["rice-countries", "africa"],
    ["rice-countries", "south america"],
    ["rice-countries", "southeast asia"],
    ["countries-population", "eurasia"],
    ["italy-cities", "calabria"],
    ["italy-cities", "campania"],
    ["italy-cities", "emilia"],
    ["state-capitals", "paul"],
  ])("%s: %s, a bigger or other place, is no answer", (id, guess) => {
    expect(judge(id, guess)).toEqual({ kind: "unknown", junk: false, known: true });
  });
  it.each([
    ["rice-countries", "south africa", "South Africa"],
    ["rice-countries", "korea", "South Korea"],
    ["us-cities", "york", "New York"],
    ["state-capitals", "oklahoma", "Oklahoma City"],
    ["italy-cities", "reggio calabria", "Reggio Calabria"],
  ])("%s: %s is still %s", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ entry: expect.objectContaining({ name }) });
  });
  it("italy-cities: reggio offers both Reggios", () => {
    expect(judge("italy-cities", "reggio")).toEqual({ kind: "typo", suggestions: ["Reggio Calabria", "Reggio Emilia"] });
  });
  // A name the list doesn't have is never slipped into one it does: "taliban" offered Taiwan on military-personnel
  // (list judge, Dec 14). The list knows it as a name.
  it("military-personnel: taliban is no Taiwan", () => {
    expect(judge("military-personnel", "taliban")).not.toHaveProperty("entry");
  });
  // A title typed exactly is that title, whatever the instalment reading makes of it: "Pokémon: The First Movie" was
  // read as "pokemon movie 1" first and came back as a correction to confirm (list judge, Dec 14). An audit of every
  // entry's own name found 73 more ("of", "the", "part" beside a number).
  it.each([
    ["anime-films", "Pokémon: The First Movie", "Pokémon: The First Movie"],
    ["anime-films", "pokemon the first movie", "Pokémon: The First Movie"],
    ["anime-films", "Pokémon 3: The Movie", "Pokémon 3: The Movie"],
    ["anime-films", "Pokémon the Movie 2000", "Pokémon the Movie 2000"],
    ["films-gross", "Harry Potter and the Deathly Hallows – Part 2", "Harry Potter and the Deathly Hallows – Part 2"],
    ["films-gross", "Guardians of the Galaxy Vol. 2", "Guardians of the Galaxy Vol. 2"],
    ["video-games", "Gears of War 2", "Gears of War 2"],
    ["video-games", "Age of Empires III", "Age of Empires III"],
    ["spotify-songs", "Confessions Part II", "Confessions Part II"],
  ])("%s: %s, typed exactly, needs no confirming", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ corrected: false, entry: expect.objectContaining({ name }) });
  });
  // A name with its initials spaced is that name: "washington d c" put Washington (#7) in the box on state-income,
  // where "washington dc" says it isn't in the ranking (coverage audit, Dec 14).
  it("state-income: washington d c is DC, not Washington", () => {
    expect(judge("state-income", "washington d c")).toEqual({ kind: "unknown", junk: false, known: true });
    expect(judge("state-income", "washington")).toMatchObject({ entry: expect.objectContaining({ name: "Washington" }) });
  });
  // A misspelling as close to two names is either, offered free: "nigera" put Niger (#6) in the box on africa-area
  // when most players mean Nigeria (#14), "malwi" Mali (#8) rather than Malawi (coverage audit, Dec 14).
  it.each([
    ["africa-area", "nigera", ["Niger", "Nigeria"]],
    ["africa-area", "malwi", ["Malawi", "Mali"]],
  ])("%s: %s offers both names it is a slip of", (id, guess, names) => {
    expect(judge(id, guess)).toEqual({ kind: "typo", suggestions: names });
  });
  // Nor is it read as another title: "Space Invaders Part II" counted as Space Invaders II, and "Call of Duty 3" put
  // itself in the box to confirm rather than offering itself beside Black Ops III and Modern Warfare 3.
  it("video-games: an exact title is never another's instalment", () => {
    expect(judge("video-games", "Space Invaders Part II")).toMatchObject({ corrected: false, entry: expect.objectContaining({ name: "Space Invaders Part II" }) });
    expect(judge("video-games", "Call of Duty 3")).toEqual({
      kind: "typo",
      suggestions: expect.arrayContaining(["Call of Duty 3", "Call of Duty: Black Ops III"]),
    });
  });

  // On a list of series, a title that starts with a series' whole name is likely one of its films, though it is a
  // name of its own: "batman returns" said it wasn't in the ranking on film-series once christmas-films made it a known
  // name (old vs new matching, Dec 11). Offered to confirm, since a title may belong to another series.
  it.each([
    ["film-series", "batman returns", "correct", "Batman"],
    ["film-series", "toy story 3", "near", "Toy Story"],
    ["film-series", "home alone lost in new york", "near", "Home Alone"],
  ])("%s: %s is %s %s to confirm", (id, guess, kind, name) => {
    expect(judge(id, guess)).toMatchObject({ kind, entry: expect.objectContaining({ name }), corrected: true });
  });
  // A one-word series name starts other titles too ("Fate", "Legend"): only one more word or a sequel's number after it
  // makes it the series.
  it.each([
    ["media-franchises", "fate of ophelia"],
    ["media-franchises", "legend: the best of bob marley & the wailers"],
    ["media-franchises", "x&y"],
  ])("%s: %s is no series", (id, guess) => {
    expect(judge(id, guess)).not.toHaveProperty("entry");
  });
  it("film-series: frozen 2 is still Frozen to confirm", () => {
    expect(judge("film-series", "frozen 2")).toMatchObject({ entry: expect.objectContaining({ name: "Frozen" }) });
  });
  it("christmas-films: batman returns is still the film itself", () => {
    expect(judge("christmas-films", "batman returns")).toMatchObject({ kind: "correct", entry: expect.objectContaining({ name: "Batman Returns" }), corrected: false });
  });

  // "xmas" is "christmas" on every list (week's audit, Dec 11: "nightmare before xmas" found nothing on christmas-films).
  it.each([
    ["christmas-films", "how the grinch stole xmas", "How the Grinch Stole Christmas"],
    ["christmas-films", "nightmare before xmas", "The Nightmare Before Christmas"],
    ["christmas-films", "four xmases", "Four Christmases"],
    ["christmas-songs", "last xmas", "Last Christmas"],
  ])("%s: %s is %s", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ entry: expect.objectContaining({ name }) });
  });

  // Elsewhere the list's order is fame enough: a first name is still its star.
  it.each([
    ["nba-points", "michael", "Michael Jordan"],
    ["nba-points", "kevin", "Kevin Durant"],
    ["premier-league-goals", "alan", "Alan Shearer"],
    ["premier-league-goals", "harry", "Harry Kane"],
  ])("%s: the first name %s is still %s", (id, guess, name) => {
    expect(judge(id, guess)).toMatchObject({ entry: expect.objectContaining({ name }) });
  });

  it.each([
    ["mountains", "mt fuji", "Mount Fuji"],
    ["mountains", "mt. kilimanjaro", "Mount Kilimanjaro"],
    ["national-parks", "mt rainier", "Mount Rainier"],
    ["super-bowl-wins", "la rams", "Los Angeles Rams"],
    ["super-bowl-wins", "ny jets", "New York Jets"],
    ["super-bowl-wins", "sf niners", "San Francisco 49ers"],
    ["world-series-wins", "tb rays", "Tampa Bay Rays"],
    ["world-series-wins", "chi sox", "Chicago White Sox"],
    ["stadiums", "texas am", "Kyle Field"],
    ["longest-running-tv", "law n order", "Law & Order"],
    ["game-franchises", "sims 4", "The Sims"],
    ["game-franchises", "fifa 23", "FIFA"],
    ["game-franchises", "tetris 99", "Tetris"],
    ["us-metros", "saint louis", "St. Louis"],
    ["albums", "the fame", "The Fame / The Fame Monster"],
    ["youtube-videos", "baby shark song", "Baby Shark Dance"],
  ])("%s: the short form %s is %s", (id, guess, name) => {
    expect(lands(id, guess)).toEqual([name]);
  });

  // Launch week (Nov 12): "typos are free", yet a first letter slipped or a three-letter word slipped beside the rest
  // of the name found nothing.
  it.each([
    ["spotify-artists", "hustin bieber", "Justin Bieber"],
    ["spotify-artists", "lana del ray", "Lana Del Rey"],
    ["music-artists", "kendrik lamar", "Kendrick Lamar"],
    ["national-parks", "grand titon", "Grand Teton"],
    ["sports-leagues", "bundesliag", "Bundesliga"],
    ["countries-population", "south korea", "South Korea"],
    ["countries-population", "north korea", "North Korea"],
  ])("%s: one slip beside the rest of the name, %s, is %s", (id, guess, name) => {
    expect(lands(id, guess)).toEqual([name]);
  });

  // The list judge (australia-cities, Nov 13): "coast" put Central Coast (#10) in the box, "central" being a qualifier,
  // though Gold Coast (#6) and Sunshine Coast (#9) are coasts too.
  it("australia-cities: a word three top-10 answers share is vague, though one is that word less a qualifier", () => {
    for (const g of ["coast", "the coast"]) expect(judge("australia-cities", g), g).toMatchObject({ kind: "unknown", vague: expect.any(Number) });
    expect(lands("australia-cities", "central coast")).toEqual(["Central Coast"]);
    expect(lands("australia-cities", "gold coast")).toEqual(["Gold Coast"]);
  });

  // The coverage audit (Nov 13): on metro-cities "france" put Fort-de-France in the box and "spain" Port of Spain, both
  // unranked (a life once confirmed), and on the regional lists "isn't in Europe" besides.
  it("a country's name is never a longer place name that merely contains it", () => {
    const known = { kind: "unknown", known: true };
    for (const id of ["metro-cities", "world-cities", "europe-cities", "capitals"]) {
      for (const g of ["france", "spain", "jordan"]) expect(judge(id, g), `${id}: ${g}`).toMatchObject(known);
    }
    expect(judge("us-metros", "panama"), "Panama City, Florida").toMatchObject(known);
    expect(judge("mountains", "austria"), "Staufen, Austria").toMatchObject(known);
    expect(judge("national-parks", "samoa"), "American Samoa").toMatchObject(known);
    // A place called that, a city named for its country, and what the list names for it still are.
    expect(lands("metro-cities", "port of spain")).toEqual(["Port of Spain"]);
    expect(lands("metro-cities", "new york")).toEqual(["New York City"]);
    for (const id of ["metro-cities", "world-cities", "capitals"]) expect(lands(id, "mexico"), id).toEqual(["Mexico City"]);
    expect(lands("capitals", "kuwait")).toEqual(["Kuwait City"]);
    expect(lands("airports", "mexico")).toEqual(["Mexico City International Airport"]);
    for (const id of ["us-states-area", "us-states-population"]) expect(lands(id, "mexico"), id).toEqual(["New Mexico"]);
    expect(judge("us-cities", "jordan"), "West Jordan").toMatchObject(known);
    for (const [id, g] of [["films-gross", "russia"], ["youtube-channels", "india"], ["banks", "japan"], ["stadiums", "mexico"]]) {
      expect(judge(id, g), `${id}: ${g}`).toMatchObject(known);
    }
    expect(lands("coastline-countries", "spain")).toEqual(["Spain"]);
    expect(lands("countries-population", "france")).toEqual(["France"]);
    expect(lands("empires", "japan")).toEqual(["Empire of Japan"]);
    expect(lands("lakes", "chad")).toEqual(["Lake Chad"]);
    expect(lands("mountains", "kenya")).toEqual(["Mount Kenya"]);
    expect(lands("banks", "india")).toEqual(["State Bank of India"]);
    // On a list of people a country's name may be someone's surname.
    expect(lands("nba-points", "jordan")).toEqual(["Michael Jordan"]);
  });

  // The coverage audit (Nov 13): on coastline-countries "coast" put Ivory Coast (#94) in the box.
  it("a word of the list's own title is never one answer that contains it", () => {
    for (const g of ["coast", "coastline", "coastlines"]) expect(judge("coastline-countries", g).kind, g).toBe("unknown");
    expect(lands("coastline-countries", "ivory coast")).toEqual(["Ivory Coast"]);
    expect(judge("africa-population", "african").kind).toBe("unknown");
    expect(judge("albums", "best").kind).toBe("unknown");
    expect(judge("olympic-medals", "olympic").kind).toBe("unknown");
    // A title word that fits no answer, or only as an ordinary word, is judged as before: Brazil and Leader are known
    // names. On a list of literal strings whatever is typed is a guess, and "chan" is not the head of "channel".
    expect(judge("brazil-cities", "brazil")).toMatchObject({ kind: "unknown", known: true });
    expect(judge("nhl-goals", "leader")).toMatchObject({ kind: "unknown", known: true });
    expect(lands("passwords", "pass")).toEqual(["Pass@123"]);
    expect(lands("youtube-channels", "chan")).toContain("Jessica Chan");
    // What the list names for a country, beyond the generic words: its league, its stadium.
    expect(lands("sports-leagues", "greece")).toEqual(["Super League Greece"]);
    expect(lands("stadiums", "france")).toEqual(["Stade de France"]);
  });

  it("nba-assists: Isaiah Thomas offers Isiah Thomas (#10) too", () => {
    expect(lands("nba-assists", "isaiah thomas")).toEqual(["Isaiah Thomas", "Isiah Thomas"]);
  });

  it.each([
    ["media-franchises", "tmnt"],
    ["game-franchises", "csgo"],
    ["websites", "4chan"],
    ["websites", "9gag"],
    ["websites", "bbc.co.uk"],
    ["music-artists", "6ix9ine"],
    ["retailers", "tj maxx"],
    ["retailers", "tk maxx"],
    ["car-models", "rav4"],
    ["market-cap-peak", "asml"],
    ["manga", "bnha"],
    ["manga", "fmab"],
    ["youtube-channels", "mkbhd"],
    ["national-parks", "statue of liberty"],
    ["buildings", "tokyo skytree"],
    ["albums", "4"],
    ["youtube-videos", "hello"],
    ["albums", "help"],
    ["longest-running-tv", "himym"],
    ["sports-leagues", "lpga"],
  ])("%s: %s is a real name, never junk", (id, guess) => {
    const r = judge(id, guess);
    expect(r.kind === "unknown" && r.junk).toBe(false);
  });
});

describe("every built list", () => {
  const index = read<{ id: string }[]>("index.json");
  // Typing what the list is about ("tour", "songs", "car") must never hand over a top-10 answer.
  it("never offers a top-10 answer for its own noun", () => {
    const leaks: string[] = [];
    for (const { id } of index) {
      const p = read<Puzzle>(`${id}.json`);
      const top = new Set(p.answers.map((a) => a.name));
      const words = p.noun.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
      for (const g of new Set([p.noun.toLowerCase(), ...words, ...words.map((w) => w.replace(/(e?s)$/, ""))])) {
        const r = judgeGuess(g, p, new Set(), lex);
        // An answer named exactly that is fine: the Instagram account on Instagram accounts.
        const given = r.kind === "typo" ? r.suggestions.filter((s) => top.has(s)) : r.kind === "correct" && r.corrected ? [r.entry.name] : [];
        if (given.length) leaks.push(`${id}: "${g}" -> ${given.join(", ")}`);
      }
    }
    expect(leaks).toEqual([]);
  }, 30_000);

  // The surname rules (match.ts, `peopleList`) find the lists of people from the lexicon: a list of people the lexicon
  // misses would quietly lose them ("robinson" on MLB hits).
  it("reads a lone word as a surname on every list of people, and on no other", () => {
    const people = /\b(players|people|artists|athletes|authors|painters|quarterbacks|accounts|presidents|directors)$/i;
    const wrong = index
      .map(({ id }) => read<Puzzle>(`${id}.json`))
      .filter((p) => peopleList(p, lex) !== people.test(p.noun ?? ""))
      .map((p) => `${p.id} (${p.noun})`);
    expect(wrong).toEqual([]);
  });
});
