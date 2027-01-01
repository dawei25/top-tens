import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fnv, isSlipOf, type Lexicon } from "../src/game/junk";
import { judgeGuess, normalize } from "../src/game/match";
import type { Puzzle } from "../src/game/types";
import { armedForce, bareWord, blockedAlias, companySuffix, COUNTRY_JUNK, countryJunk, gluedAlias, isEnglishWord, junkRedirect, mangledText, otherNamespace } from "./aliases";
import { COUNTRY_FORMS, INTENT } from "./intent";
import { countryAliases, misspellings, NOT_PUZZLES } from "./lexicon";
import { rankedBelowUnranked } from "./validate";
import { ELEMENT_SYMBOLS, TOPICS, WORD_SYMBOLS } from "./topics";

const junk = (raw: string, names: string[], forms: string[] = [], works = false) => junkRedirect(raw, { names, forms, works });

describe("otherNamespace", () => {
  // Nov 17: a film category listed "Draft talk:Broked", which joined animated-films as an answer.
  it("finds pages outside the articles, talk pages included", () => {
    for (const t of ["Draft talk:Broked", "Draft:Broked", "Talk:Frozen", "User:Example", "Wikipedia talk:Films", "Template:Pixar", "Category:Films", "Portal:Film"]) {
      expect(otherNamespace(t), t).toBe(true);
    }
  });
  it("leaves titles with a colon alone", () => {
    for (const t of ["Star Wars: The Force Awakens", "Monster: The Jeffrey Dahmer Story", "Help!", "Mission: Impossible", "Talk Talk"]) {
      expect(otherNamespace(t), t).toBe(false);
    }
  });
});

describe("junkRedirect", () => {
  it("drops redirects about an aspect of the thing", () => {
    expect(junk("Child abuse in Saudi Arabia", ["Saudi Arabia"])).not.toBeNull();
    expect(junk("Law of Iran", ["Iran"])).not.toBeNull();
    expect(junk("Topography of the UK", ["United Kingdom"], ["UK"])).not.toBeNull();
    expect(junk("Transportation in New Mexico", ["New Mexico"])).not.toBeNull();
    expect(junk("Disappearing Glaciers in Glacier National Park", ["Glacier", "Glacier National Park"])).not.toBeNull();
  });

  it("keeps names that have 'of' in them", () => {
    expect(junk("State of Kuwait", ["Kuwait"])).toBeNull();
    expect(junk("United States of America", ["United States"])).toBeNull();
    expect(junk("Islamic Republic of Iran", ["Iran"])).toBeNull();
    expect(junk("P.R. of China", ["China"])).toBeNull();
    expect(junk("Saban Field at Bryant–Denny Stadium", ["Bryant–Denny Stadium"])).toBeNull();
    expect(junk("Legend of Zelda", ["The Legend of Zelda"], ["Zelda"])).toBeNull();
    expect(junk("Oracle of Omaha", ["Warren Buffett"])).toBeNull();
  });

  it("drops events, parts and topics, unless the name uses the word", () => {
    expect(junk("1937 Nanga Parbat tragedy", ["Nanga Parbat"])).not.toBeNull();
    expect(junk("Yellowstone Act", ["Yellowstone", "Yellowstone National Park"])).not.toBeNull();
    expect(junk("Glacier National Park Act of 1914", ["Glacier"])).not.toBeNull();
    expect(junk("Makalu Base Camp", ["Makalu"])).not.toBeNull();
    expect(junk("Southeast ridge", ["Mount Everest"])).not.toBeNull();
    expect(junk("Irish politics", ["Ireland"])).not.toBeNull();
    expect(junk("Nou Camp", ["Camp Nou"])).toBeNull();
    expect(junk("Natural History Museum London", ["Natural History Museum"])).toBeNull();
    expect(junk("Blade Runner 2049 film", ["Blade Runner 2049"])).toBeNull();
  });

  it("drops descriptions, sort keys and parts named in a qualifier", () => {
    expect(junk("Highest mountain in Asia", ["Mount Everest"])).not.toBeNull();
    expect(junk("Tale of Two Cities, A", ["A Tale of Two Cities"])).not.toBeNull();
    expect(junk("Musk, Elon", ["Elon Musk"])).not.toBeNull();
    expect(junk("Eminem, Marshall Bruce Mathers III", ["Eminem"], ["Marshall Bruce Mathers III"])).not.toBeNull();
    expect(junk("Atlanta, Georgia", ["Atlanta"])).toBeNull();
    expect(junk("Apple Computer, Inc.", ["Apple"], ["Apple Computer", "Inc."])).toBeNull();
    expect(junk("City (Alaska)", ["Alaska"])).not.toBeNull();
    expect(junk("Wonderful (Wicked song)", ["Wicked"])).not.toBeNull();
    expect(junk("America (United States)", ["United States"])).toBeNull();
    expect(junk("Twitter (X)", ["X"])).toBeNull();
    expect(junk("Alaska (state)", ["Alaska"])).toBeNull();
  });

  it("on works, drops redirects sharing no word with the title (songs, characters)", () => {
    expect(junk("Think of Me", ["The Phantom of the Opera"], [], true)).not.toBeNull();
    expect(junk("Leigh Teabing", ["The Da Vinci Code"], [], true)).not.toBeNull();
    expect(junk("Les Mis", ["Les Misérables"], [], true)).toBeNull();
    expect(junk("Mama Mia", ["Mamma Mia!"], [], true)).toBeNull();
    expect(junk("GTA V", ["Grand Theft Auto V"], [], true)).toBeNull();
    expect(junk("RDR2", ["Red Dead Redemption 2"], [], true)).toBeNull();
    expect(junk("GTAV", ["Grand Theft Auto V"], [], true)).toBeNull();
    expect(junk("TESV", ["The Elder Scrolls V: Skyrim"], [], true)).toBeNull();
    // Not works: nicknames stay.
    expect(junk("Pocket Monsters", ["Pokémon"])).toBeNull();
  });
});

describe("places inside, possessives, web addresses, insults", () => {
  it("drops a place inside the thing, keeps the thing's own name first", () => {
    expect(junk("Kotly, Moscow", ["Moscow"])).not.toBeNull();
    expect(junk("Rio Grande, Rio de Janeiro", ["Rio de Janeiro"])).not.toBeNull();
    expect(junk("Washington, D.C.", ["Washington"])).toBeNull();
    expect(junk("Atlanta, Georgia", ["Atlanta"])).toBeNull();
    expect(junk("Ken Griffey, Jr.", ["Ken Griffey Jr."])).toBeNull();
  });
  it("drops something of the thing's", () => {
    expect(junk("Gretzky's Office", ["Wayne Gretzky"])).not.toBeNull();
    expect(junk("Minecraft's cultural impact", ["Minecraft"])).not.toBeNull();
    expect(junk("Disney's Animal Kingdom", ["Animal Kingdom"])).toBeNull();
    expect(junk("McDonald's Corporation", ["McDonald's"])).toBeNull();
  });
  it("drops web addresses except where they are names", () => {
    expect(junk("Dallascowboys.com", ["Dallas Cowboys"])).not.toBeNull();
    expect(junkRedirect("Google.com", { names: ["Google Search"], webNames: true })).toBeNull();
    expect(junkRedirect("Microsoft.sucks", { names: ["Microsoft"], webNames: true })).not.toBeNull();
  });
  it("drops topics: lobbying, schools, weather", () => {
    expect(junk("Lobbying by Amazon", ["Amazon"])).not.toBeNull();
    expect(junk("Vancouver Christian School", ["Vancouver"])).not.toBeNull();
    expect(junk("Pune weather", ["Pune"])).not.toBeNull();
    expect(junk("School of Rock the Musical", ["School of Rock"])).toBeNull();
  });
  it("blocks slurs and insults, not a name that has the word", () => {
    expect(blockedAlias("T-gay", ["T-Series"])).toBe(true);
    expect(blockedAlias("Sidney Crybaby", ["Sidney Crosby"])).toBe(true);
    expect(blockedAlias("Microsoft.sucks", ["Microsoft"])).toBe(true);
    expect(blockedAlias("Rudy Gay", ["Rudy Gay"])).toBe(false);
    expect(blockedAlias("Gaye", ["Marvin Gaye"])).toBe(false);
  });
});

describe("bareWord and gluedAlias", () => {
  const places = new Set(["australia", "michigan"]);
  it("flags one plain word or place", () => {
    expect(bareWord("Salt", places)).toBe(true);
    expect(bareWord("Australia", places)).toBe(true);
    expect(bareWord("Baikal", places)).toBe(false);
    expect(bareWord("Great Bear", places)).toBe(false);
    expect(bareWord("Gap", places)).toBe(false);
  });
  it("finds names glued without spaces", () => {
    const forms = ["Mount Everest", "Sagarmatha"];
    expect(gluedAlias("Mount EverestSagarmathaChomolungma", forms)).toBe(true);
    expect(gluedAlias("Gasherbrum IIK4", ["Gasherbrum II", "K4"])).toBe(true);
    expect(gluedAlias("LeBronJames", ["LeBron James", "LeBron", "James"])).toBe(false);
    // A name spelled that way starts it (the week's audit, Dec 11: AstraZeneca is also "Astra" and "Zeneca").
    expect(gluedAlias("AstraZeneca PLC", ["AstraZeneca", "Astra", "Zeneca", "AstraZeneca PLC"])).toBe(false);
    expect(gluedAlias("Mount EverestSagarmatha", ["Mount Everest", "Mount Ever", "Sagarmatha"])).toBe(true);
    expect(gluedAlias("Mount Everest", forms)).toBe(false);
    expect(gluedAlias("Lotte World 2", ["Lotte World"])).toBe(false);
  });
});

describe("companySuffix", () => {
  // Brands' judge (Nov 20): Apple's redirect " Inc." (its logo, then the suffix) made "inc" score #1 Apple.
  it("flags a company suffix alone, after a logo or a comma too", () => {
    for (const a of [" Inc.", " Inc.", "Inc", ", Inc.", "Corp.", "Corporation", "Ltd.", "Limited", "LLC", "plc", "GmbH", "& Co.", "Co."]) {
      expect(companySuffix(a), a).toBe(true);
    }
  });
  it("leaves names with a suffix, and codes and symbols written otherwise", () => {
    for (const a of ["Apple Inc.", "Inc. magazine", "CO", "Ag", "Se", "KG", "NV", "Coca", "Incas", "LLCs"]) expect(companySuffix(a), a).toBe(false);
  });
});

describe("armedForce and countryJunk", () => {
  // Dec 14 (coordinator's old-vs-new compare): a country list's redirects spread to every list of countries as that
  // country (lexicon.ts `countryAliases`): "israeli defense forces" offered Israel on ballon-dor-countries, "immigration
  // to ecuador" Ecuador, "eastern burma" Myanmar.
  it("finds a country's armed forces by name", () => {
    for (const a of [
      "Israel Defense Forces", "People's Liberation Army", "Korean People's Army", "Sudanese Armed Forces",
      "Royal Bahamas Defence Force", "Uganda People's Defence Force", "Japan Self-Defense Forces", "Japanese military",
      "US Armed Forces", "Vietnam People's Army", "Luxembourg Army", "Indian Navy", "Pakistan Air Force",
    ]) {
      expect(armedForce(a), a).toBe(true);
    }
  });
  it("leaves the countries' own names alone", () => {
    for (const a of ["Kingdom of Cambodia", "Republic of the Union of Myanmar", "Korea DPR", "Hermit Kingdom", "Armenia", "Navarre"]) {
      expect(armedForce(a), a).toBe(false);
    }
  });
  it("finds migrants, languages, regions, holidays, regimes, periods and bare classes of state", () => {
    for (const [a, country] of [
      ["Immigration to Ecuador", "Ecuador"],
      ["Emigration from Ecuador", "Ecuador"],
      ["North Corean languages", "North Korea"],
      ["Languages of cornwall", "United Kingdom"],
      ["Eastern Burma", "Myanmar"],
      ["East Congo", "DR Congo"],
      ["Eastern congo", "DR Congo"],
      ["Lower Peru", "Peru"],
      ["Western Mongolia", "Mongolia"],
      ["Ecuadorian Independence Day", "Ecuador"],
      ["Sisi regime", "Egypt"],
      ["Ayatollah regime", "Iran"],
      ["Fifth Republic of Venezuela", "Venezuela"],
      ["Seventh Republic", "Niger"],
      ["Democratic People's Republic", "North Korea"],
      // f1-host-countries' race titles (Dec 18): the host there, no name of the country on other lists of countries.
      ["Monaco Grand Prix", "Monaco"],
      ["British GP", "United Kingdom"],
      ["United States Grand Prix West", "United States"],
      ["Indianapolis 500", "United States"],
    ]) {
      expect(countryJunk(a, country), a).not.toBeNull();
    }
  });
  it("keeps a name the country is or was, and a region named for another country", () => {
    for (const [a, country] of [
      ["West Germany", "Germany"],
      ["North Sudan", "Sudan"],
      ["Northern Azerbaijan", "Azerbaijan"],
      ["South Korea", "South Korea"],
      ["North Korea", "North Korea"],
      ["Southern Sudanese", "South Sudan"],
      ["Republic of the Union of Myanmar", "Myanmar"],
      ["Kingdom of Cambodia", "Cambodia"],
      ["Korea DPR", "North Korea"],
      ["Free China", "Taiwan"],
      ["Democratic Republic of the Congo", "DR Congo"],
      ["United Kingdom", "United Kingdom"],
      ["Islamic Republic of Iran", "Iran"],
      ["Day of the Dead", "Mexico"],
    ]) {
      expect(countryJunk(a, country), a).toBeNull();
    }
  });
  it("lists Free Libya by name: the pattern would take Free China", () => {
    expect(COUNTRY_JUNK).toEqual(expect.arrayContaining(["Free Libya", "Free Democratic Libya", "Liechtenstein Air Force"]));
  });
});

describe("mangledText", () => {
  // Painters' judge: "Eugčne Henri Paul Gauguin" (Eugène written in Windows-1252, read as Windows-1250).
  const gauguin = ["Paul Gauguin", "Eugene Henri Paul Gauguin", "Eugčne Henri Paul Gauguin"];
  it("finds text decoded in the wrong code page", () => {
    expect(mangledText("Eugčne Henri Paul Gauguin", gauguin)).toContain('"Eugène"');
    expect(mangledText("CÃ©zanne", ["Paul Cézanne"])).toContain('"Cézanne"');
    expect(mangledText("Eug�ne Gauguin", [])).not.toBeNull();
    // Two redirects with the same misread word don't vouch for each other.
    expect(mangledText("Eugčne Gauguin", [...gauguin, "Eugčne Gauguin"])).not.toBeNull();
  });
  it("leaves real letters alone, and takes no dictionary word as the fix", () => {
    expect(mangledText("Eugène Henri Paul Gauguin", ["Paul Gauguin", "Eugene Henri Paul Gauguin"])).toBeNull();
    expect(mangledText("Markuss Rotkovičs", ["Mark Rothko", "Markuss Rotkovičs"])).toBeNull();
    expect(mangledText("Æthiopia", ["Ethiopia"])).toBeNull();
    expect(mangledText("João Pessoa", ["João Pessoa"])).toBeNull();
    expect(mangledText("Saša Ilić", ["Saša Ilić"])).toBeNull();
    expect(mangledText("São Paulo", [])).toBeNull();
  });
});

describe("aliases as built: what players type", () => {
  const dir = join(import.meta.dirname, "..", "public", "puzzles");
  const lex: Lexicon = JSON.parse(readFileSync(join(dir, "lexicon.json"), "utf8"));
  /** The entry a guess lands on (corrected or not), with nothing found yet; undefined if none. */
  const lands = (id: string, guess: string) => {
    const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
    return "entry" in r ? r.entry.name : r.kind;
  };

  it.each([
    // Player report: the A's current name was "Not one of the 30 MLB teams here".
    ["sacramento athletics", "Athletics"],
    ["sacramento a's", "Athletics"],
    ["las vegas athletics", "Athletics"],
    ["athletics", "Athletics"],
    ["oakland a's", "Athletics"],
    ["la angels", "Los Angeles Angels"],
    ["california angels", "Los Angeles Angels"],
    ["ny mets", "New York Mets"],
    ["kc royals", "Kansas City Royals"],
    ["florida marlins", "Miami Marlins"],
    ["devil rays", "Tampa Bay Rays"],
    ["cubbies", "Chicago Cubs"],
    ["brew crew", "Milwaukee Brewers"],
  ])("world-series-wins: %s -> %s", (guess, name) => {
    expect(lands("world-series-wins", guess)).toBe(name);
  });

  it.each([
    // Judge: "chicken egg" offered Chicken (its name starts the guess), not Eggs.
    ["chicken egg", "Eggs"],
    ["chicken eggs", "Eggs"],
    ["hen egg", "Eggs"],
    ["hens egg", "Eggs"],
    ["chicken's egg", "Eggs"],
    ["hen eggs", "Eggs"],
    ["eggs", "Eggs"],
    ["chicken", "Chicken"],
    ["duck egg", "Other birds' eggs"],
    // Coverage audit: other farm products were corrected into answers ("hay" to Pork by its "ham").
    ["hay", "unknown"],
    ["sheep milk", "unknown"],
    ["goat milk", "unknown"],
    ["cocoa", "unknown"],
  ])("farm-products: %s -> %s", (guess, name) => {
    expect(lands("farm-products", guess)).toBe(name);
  });

  it.each([
    // The usual short names, and Goldman's hedge fund arm as the natural reading of "goldman sachs".
    ["bridgewater", "Bridgewater Associates"],
    ["millennium", "Millennium Management"],
    ["elliott management", "Elliott Investment Management"],
    ["de shaw", "D. E. Shaw & Co."],
    ["d.e. shaw", "D. E. Shaw & Co."],
    ["rentech", "Renaissance Technologies"],
    ["renaissance", "Renaissance Technologies"],
    ["goldman sachs", "Goldman Sachs Asset Management"],
    ["man group", "Man Group"],
    // Proprietary trading firms and market makers are not hedge funds here: free, never read as one.
    ["citadel securities", "unknown"],
    ["citadel securities llc", "unknown"],
    ["two sigma securities", "unknown"],
    ["jane street", "unknown"],
    ["jump trading", "unknown"],
    ["hudson river trading", "unknown"],
    ["optiver", "unknown"],
    ["susquehanna", "unknown"],
    ["virtu", "unknown"],
    ["tower research", "unknown"],
    // "Man" is a word, not Man Group.
    ["man", "unknown"],
    // Player notes: Point72 and the other real hedge funds the page leaves out are answers (SAC became Point72).
    ["point72", "Point72 Asset Management"],
    ["sac capital", "Point72 Asset Management"],
    ["baupost", "Baupost Group"],
    ["tiger management", "Tiger Management"],
    ["ltcm", "Long-Term Capital Management"],
    ["melvin capital", "Melvin Capital"],
    // Coverage audit: what finance people call them.
    ["soros", "Quantum Fund"],
    ["medallion", "Renaissance Technologies"],
    ["greenlight", "Greenlight Capital"],
    ["scion", "Scion Asset Management"],
    ["d1", "D1 Capital Partners"],
  ])("hedge-funds: %s -> %s", (guess, name) => {
    expect(lands("hedge-funds", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: the borough and the peninsula that hold their city's towers.
    ["manhattan", "New York City"],
    ["kowloon", "Hong Kong"],
    // Real skylines under the page's cut: free, never corrected into another city.
    ["brisbane", "unknown"],
    ["jeddah", "unknown"],
    ["monterrey", "unknown"],
  ])("skyscraper-cities: %s -> %s", (guess, name) => {
    expect(lands("skyscraper-cities", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: what fans call the leagues past #10, which have no redirects of their own.
    ["dutch eredivisie", "Eredivisie"],
    ["liga portugal", "Primeira Liga"],
    ["jupiler pro league", "Belgian Pro League"],
    ["roshn saudi league", "Saudi Professional League"],
    ["aussie rules", "Australian Football League"],
    ["bundesliga 2", "2. Bundesliga"],
    ["milb", "Minor League Baseball"],
    ["cba", "Chinese Basketball Association"],
    ["nbl", "National Basketball League (Australia)"],
    ["j1", "J1 League"],
    ["ligue une", "Ligue 1"],
    ["serie a brazil", "Campeonato Brasileiro Série A"],
    ["spfl", "Scottish Premiership"],
    ["aleague", "A-League Men"],
    // Tours, series and college sport are free, and never junk.
    ["lpga", "unknown"],
    ["usfl", "unknown"],
    ["nascar", "unknown"],
  ])("sports-leagues: %s -> %s", (guess, name) => {
    expect(lands("sports-leagues", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: stores people shop at count for the group Deloitte ranks, as Lidl does for Schwarz.
    ["sam's club", "Walmart"],
    ["flipkart", "Walmart"],
    ["whole foods", "Amazon"],
    ["trader joes", "Aldi"],
    ["tj maxx", "TJX Companies"],
    ["tk maxx", "TJX Companies"],
    ["marshalls", "TJX Companies"],
    ["safeway", "Albertsons"],
    ["food lion", "Ahold Delhaize"],
    ["sephora", "LVMH"],
    ["gucci", "Kering"],
    ["m&s", "Marks & Spencer"],
    ["bjs", "BJ's Wholesale Club"],
    ["7 11", "Seven & I Holdings"],
    ["711", "Seven & I Holdings"],
    ["old navy", "Gap"],
    ["circle k", "Alimentation Couche-Tard"],
    ["bunnings", "Wesfarmers"],
    // Kmart was corrected to Walmart by a "WMart" redirect; famous retailers outside the 100 are free.
    ["kmart", "unknown"],
    ["ebay", "unknown"],
    ["primark", "unknown"],
  ])("retailers: %s -> %s", (guess, name) => {
    expect(lands("retailers", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: "car" was corrected to Czechia (its "ČR"); the usual misspelling and former names.
    ["car", "Central African Republic"],
    ["c.a.r.", "Central African Republic"],
    ["central african rep", "Central African Republic"],
    ["lichtenstein", "Liechtenstein"],
    ["byelorussia", "Belarus"],
    ["upper volta", "Burkina Faso"],
    ["fyrom", "North Macedonia"],
    ["kyrgyz", "Kyrgyzstan"],
    ["lao", "Laos"],
  ])("landlocked-countries: %s -> %s", (guess, name) => {
    expect(lands("landlocked-countries", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: only Hot 100 number ones were answers; billion-stream hits were "not one of the songs here",
    // and real titles were corrected into other songs ("heathens" to Heartless, "seven nation army" to Seven).
    ["levitating", "Levitating"],
    ["shivers", "Shivers"],
    ["gangnam style", "Gangnam Style"],
    ["story of my life", "Story of My Life"],
    ["heathens", "Heathens"],
    ["seven nation army", "Seven Nation Army"],
    ["here comes the sun", "Here Comes the Sun"],
    ["mockingbird", "Mockingbird"],
    ["shape of u", "Shape of You"],
  ])("spotify-songs: %s -> %s", (guess, name) => {
    expect(lands("spotify-songs", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: spin-offs were read as their parent, and the short forms fans write found nothing.
    ["ncis la", "NCIS: Los Angeles"],
    ["ncis hawaii", "unknown"],
    ["law and order criminal intent", "unknown"],
    ["law & order: organized crime", "unknown"],
    ["911", "9-1-1"],
    ["himym", "How I Met Your Mother"],
    ["tbbt", "The Big Bang Theory"],
    ["xfiles", "The X-Files"],
    ["l&o", "Law & Order"],
    ["law n order", "Law & Order"],
  ])("longest-running-tv: %s -> %s", (guess, name) => {
    expect(lands("longest-running-tv", guess)).toBe(name);
  });

  it.each([
    // Owner: "makkah royal clock tower" should count, and Mecca's other spellings with it.
    ["makkah royal clock tower", "Mecca Royal Clock Tower"],
    ["makkah clock tower", "Mecca Royal Clock Tower"],
    ["mekkah clock tower", "Mecca Royal Clock Tower"],
    // Coverage audit: "tower" is generic, so these found nothing or the wrong tower.
    ["merdeka tower", "Merdeka Maybank Tower"],
    ["pnb tower", "Merdeka Maybank Tower"],
    ["ping an tower", "Ping An Finance Centre"],
    ["trump tower chicago", "Trump International Hotel and Tower"],
    ["wtc", "One World Trade Center"],
    ["kingdom tower", "Jeddah Tower"],
    // Towers that aren't buildings are free, not junk.
    ["tokyo skytree", "unknown"],
  ])("buildings: %s -> %s", (guess, name) => {
    expect(lands("buildings", guess)).toBe(name);
  });

  it("islands: what Hawaii calls its biggest island (coverage audit)", () => {
    expect(lands("islands", "big island")).toBe("Hawaiʻi");
    expect(lands("islands", "hawaii island")).toBe("Hawaiʻi");
  });

  it.each([
    // Coverage audit: the category stopped at "Mb", and some surnames are plain words or untypeable letters.
    ["rashford", "Marcus Rashford"],
    ["cole palmer", "Cole Palmer"],
    ["palmer", "Cole Palmer"],
    ["fernando torres", "Fernando Torres"],
    ["solskjaer", "Ole Gunnar Solskjær"],
    ["odegaard", "Martin Ødegaard"],
    ["hojlund", "Rasmus Højlund"],
    ["hazard", "Eden Hazard"],
    ["bale", "Gareth Bale"],
    ["declan rice", "Declan Rice"],
  ])("premier-league-goals: %s -> %s", (guess, name) => {
    expect(lands("premier-league-goals", guess)).toBe(name);
  });

  it("premier-league-goals: the owner's note, the players' average is lower (par 4, not 5)", () => {
    const par = JSON.parse(readFileSync(join(dir, "par.json"), "utf8"));
    expect(par["premier-league-goals"].par).toBeLessThanOrEqual(4);
  });

  it("passwords: the prompt names the ranking and says an answer is exact (player note on 88888888)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "passwords.json"), "utf8"));
    expect(p.prompt).toMatch(/NordPass/);
    expect(p.prompt).toMatch(/exactly/);
    expect(lands("passwords", "888888")).toBe("888888");
    expect(lands("passwords", "i love you")).toBe("iloveyou");
  });

  it.each([
    // Coverage audit: only 75 companies were answers; the companies a casual player names first were "not one of
    // the companies here".
    ["home depot", "The Home Depot"],
    ["coca cola", "Coca-Cola"],
    ["sony", "Sony"],
    ["allianz", "Allianz"],
    ["ups", "United Parcel Service"],
    ["disney", "Walt Disney"],
    ["ikea", "Ingka Group"],
    ["vw", "Volkswagen Group"],
    ["j&j", "Johnson & Johnson"],
    ["p&g", "Procter & Gamble"],
    // A plain word is no company of the S&P 500 ("Ball Corporation").
    ["ball", "unknown"],
  ])("companies-revenue: %s -> %s", (guess, name) => {
    expect(lands("companies-revenue", guess)).toBe(name);
  });

  it("companies-revenue: a miss shows its revenue from the US or European ranking", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "companies-revenue.json"), "utf8"));
    const value = (name: string) => p.extras.find((e) => e.name === name)?.value;
    expect(value("The Home Depot")).toMatch(/^\$\d+ billion \(Fortune 500, 2025\)$/);
    expect(value("Allianz")).toMatch(/^\$\d+ billion \(Fortune Global 500, 2026\)$/);
  });

  it.each([
    // Coverage audit: "snapchat" was corrected to Stripchat; big sites outside the two categories found nothing.
    ["snapchat", "Snapchat"],
    ["discord", "Discord"],
    ["spotify", "Spotify"],
    ["bbc", "BBC"],
    ["tumblr", "Tumblr"],
    ["hotmail", "Outlook.com"],
    ["office", "Microsoft 365"],
    ["google gemini", "Gemini"],
  ])("websites: %s -> %s", (guess, name) => {
    expect(lands("websites", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: franchises outside the top category, free-to-play series, and what players call them.
    ["warcraft", "Warcraft"],
    ["world of warcraft", "Warcraft"],
    ["fortnite", "Fortnite"],
    ["lol", "League of Legends"],
    ["the last of us", "The Last of Us"],
    ["angry birds", "Angry Birds"],
    ["csgo", "Counter-Strike"],
    ["pes", "Pro Evolution Soccer"],
    ["sims 4", "The Sims"],
  ])("game-franchises: %s -> %s", (guess, name) => {
    expect(lands("game-franchises", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: the by-year, franchise and studio tables' films ("cars" was corrected to Cars 2).
    ["toy story 2", "Toy Story 2"],
    ["wall-e", "WALL-E"],
    ["encanto", "Encanto"],
    ["kung fu panda 4", "Kung Fu Panda 4"],
    ["cars", "Cars"],
    ["zootropolis", "Zootopia"],
    // A short form two films share ("Demon Slayer") no longer merges the second into the first.
    ["demon slayer mugen train", "Demon Slayer: Kimetsu no Yaiba Mugen Train"],
    // Films not out yet are no answers.
    ["frozen 3", "unknown"],
  ])("animated-films: %s -> %s", (guess, name) => {
    expect(lands("animated-films", guess)).toBe(name);
  });

  it("animated-films: one Lion King per film, not a third from the franchise table", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "animated-films.json"), "utf8"));
    expect([...p.answers, ...p.extras].filter((e) => e.name.startsWith("The Lion King")).map((e) => e.name).sort()).toEqual([
      "The Lion King (1994)", "The Lion King (2019)", "The Lion King 1½",
    ]);
  });

  it("gdp-per-capita: Monaco and the other rows with no IMF figure are answers with the World Bank's (coverage audit)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "gdp-per-capita.json"), "utf8"));
    expect(lands("gdp-per-capita", "monaco")).toBe("Monaco");
    expect(p.extras.find((e) => e.name === "Monaco")?.value).toMatch(/World Bank, 20\d\d\)$/);
    expect(lands("gdp-per-capita", "lichtenstein")).toBe("Liechtenstein");
  });

  it.each([
    // Coverage audit: common guesses and spellings ("sassanids" was corrected to the Umayyads, #8).
    ["ussr", "Soviet Union"],
    ["nazi germany", "Nazi Germany"],
    ["rome", "Roman Empire"],
    ["sassanids", "Sasanian Empire"],
    ["mogul empire", "Mughal Empire"],
    ["byzantium", "Byzantine Empire"],
    ["golden horde", "Jochi Khanate"],
    ["austria-hungary", "Austro-Hungarian Empire"],
    ["england", "British Empire"],
  ])("empires: %s -> %s", (guess, name) => {
    expect(lands("empires", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: the rest of the Harry Potter series, and famous single books the page leaves out.
    ["goblet of fire", "Harry Potter and the Goblet of Fire"],
    ["deathly hallows", "Harry Potter and the Deathly Hallows"],
    ["the lion the witch and the wardrobe", "The Lion, the Witch and the Wardrobe"],
    ["1984", "Nineteen Eighty-Four"],
    // Religious texts and series are outside the prompt: free.
    ["the bible", "unknown"],
    ["lord of the rings", "unknown"],
  ])("books: %s -> %s", (guess, name) => {
    expect(lands("books", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: the authors the page leaves out "because no exact figures could be found", and others.
    ["dickens", "Charles Dickens"],
    ["jane austen", "Jane Austen"],
    ["hemingway", "Ernest Hemingway"],
    ["conan doyle", "Arthur Conan Doyle"],
    ["mark twain", "Mark Twain"],
    ["george rr martin", "George R. R. Martin"],
    ["oda", "Eiichiro Oda"],
  ])("fiction-authors: %s -> %s", (guess, name) => {
    expect(lands("fiction-authors", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: classic best-sellers outside the table, with their platform's figure.
    ["nintendogs", "Nintendogs"],
    ["diablo 3", "Diablo III"],
    ["brain age", "Brain Age: Train Your Brain in Minutes a Day!"],
    ["super mario world", "Super Mario World"],
    ["mario kart ds", "Mario Kart DS"],
    ["gta 4", "Grand Theft Auto IV"],
    ["rdr", "Red Dead Redemption"],
  ])("video-games: %s -> %s", (guess, name) => {
    expect(lands("video-games", guess)).toBe(name);
  });

  it("video-games: a game shows its own platform's figure, not a re-release's", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "video-games.json"), "utf8"));
    expect(p.extras.find((e) => e.name === "Super Mario Bros. 3")?.value).toMatch(/\(on NES\)$/);
  });

  it.each([
    // Agent B: these merged into other films through a short form ("Star Wars") or a junk alias ("Spider-Man 3").
    ["the phantom menace", "Star Wars: Episode I – The Phantom Menace"],
    ["spider-man 3", "Spider-Man 3"],
    ["the two towers", "The Lord of the Rings: The Two Towers"],
    ["rogue one", "Rogue One: A Star Wars Story"],
  ])("films-gross: %s -> %s", (guess, name) => {
    expect(lands("films-gross", guess)).toBe(name);
  });

  // Coverage audit, Nov 8: names players type that found nothing, or found the wrong answer, fixed in the data
  // (intent.ts, COUNTRY_FORMS, CITY_FORMS, TEAM_SHORT, topics.ts renames and knownNames). "unknown" is free: a real
  // name the list doesn't have, no longer read as some other answer.
  it.each([
    // Shared country forms: the usual misspellings, Northern Ireland as the UK.
    ["countries-population", "columbia", "Colombia"],
    ["countries-population", "lichtenstein", "Liechtenstein"],
    ["countries-population", "lybia", "Libya"],
    ["countries-population", "republic of congo", "Republic of the Congo"],
    ["countries-population", "northern ireland", "United Kingdom"],
    ["countries-area", "afganistan", "Afghanistan"],
    ["countries-gdp", "guatamala", "Guatemala"],
    ["tourism", "phillipines", "Philippines"],
    ["tourism", "kazakstan", "Kazakhstan"],
    ["olympic-medals", "northern ireland", "Great Britain"],
    ["smallest-countries", "lichtenstein", "Liechtenstein"],
    ["military-spending", "brasil", "Brazil"],
    ["military-spending", "phillipines", "Philippines"],
    ["tea-per-capita", "northern ireland", "United Kingdom"],
    // The bare name offers both Congos, as on the other country lists (it cost a life as the Republic).
    ["africa-population", "congo", "typo"],
    ["africa-population", "dr congo", "Democratic Republic of the Congo"],
    ["ballon-dor-countries", "uk", "England"],
    ["ballon-dor-countries", "great britain", "England"],
    ["smallest-countries", "monte carlo", "Monaco"],
    ["smallest-countries", "sealand", "unknown"],
    // Cities: old names, local names, renamed cities.
    ["india-cities", "allahabad", "Prayagraj"],
    ["india-cities", "calicut", "Kozhikode"],
    ["india-cities", "mangaluru", "Mangalore"],
    ["india-cities", "baroda", "Vadodara"],
    ["india-cities", "aurangabad", "Chhatrapati Sambhajinagar"],
    ["india-cities", "aurangabad bihar", "Aurangabad, Bihar"],
    ["india-cities", "vizag", "Visakhapatnam"],
    ["india-cities", "trivandrum", "Thiruvananthapuram"],
    ["india-cities", "gurugram", "Gurgaon"],
    ["india-cities", "cochin", "Kochi"],
    ["india-cities", "benares", "Varanasi"],
    ["india-cities", "kashi", "Varanasi"],
    ["india-cities", "trichy", "Tiruchirappalli"],
    ["india-cities", "gulbarga", "Kalaburagi"],
    ["india-cities", "new bombay", "Navi Mumbai"],
    ["india-cities", "pondicherry", "Puducherry"],
    ["india-cities", "rajahmundry", "Rajamahendravaram"],
    ["europe-cities", "odessa", "Odesa"],
    ["europe-cities", "praha", "Prague"],
    ["europe-cities", "munchen", "Munich"],
    ["europe-cities", "wien", "Vienna"],
    ["europe-cities", "koln", "Cologne"],
    ["europe-cities", "napoli", "Naples"],
    ["europe-cities", "torino", "Turin"],
    ["europe-cities", "bruxelles", "Brussels"],
    ["europe-cities", "den haag", "The Hague"],
    ["europe-cities", "genova", "Genoa"],
    ["china-cities", "nanking", "Nanjing"],
    ["china-cities", "amoy", "Xiamen"],
    ["china-cities", "soochow", "Suzhou"],
    ["china-cities", "foochow", "Fuzhou"],
    ["china-cities", "mukden", "Shenyang"],
    ["africa-cities", "port elizabeth", "Gqeberha"],
    ["africa-cities", "constantine", "unknown"],
    ["africa-cities", "annaba", "unknown"],
    ["africa-cities", "soweto", "unknown"],
    ["africa-cities", "saint louis", "unknown"],
    ["brazil-cities", "rj", "Rio de Janeiro"],
    ["brazil-cities", "floripa", "Florianópolis"],
    ["capitals", "nur-sultan", "Astana"],
    ["capitals", "cape town", "Cape Town"],
    ["capitals", "edinburgh", "unknown"],
    ["city-visitors", "bali", "Denpasar"],
    ["us-cities", "windy city", "Chicago"],
    ["us-cities", "sin city", "Las Vegas"],
    ["us-cities", "motor city", "Detroit"],
    ["us-cities", "h-town", "Houston"],
    ["us-metros", "manhattan", "New York–Newark–Jersey City"],
    ["us-metros", "manhattan kansas", "Manhattan, Kansas"],
    ["us-metros", "ny", "New York–Newark–Jersey City"],
    ["us-metros", "brooklyn", "New York–Newark–Jersey City"],
    ["us-metros", "inland empire", "Riverside–San Bernardino–Ontario"],
    ["us-metros", "tampa bay", "Tampa–St. Petersburg–Clearwater"],
    ["us-metros", "saint louis", "St. Louis"],
    ["us-metros", "silicon valley", "San Jose–Sunnyvale–Santa Clara"],
    ["us-metros", "nola", "New Orleans–Metairie"],
    ["us-metros", "slc", "Salt Lake City–Murray"],
    ["us-metros", "atl", "Atlanta–Sandy Springs–Roswell"],
    ["us-metros", "kc", "Kansas City"],
    // Found probing the same lists (data agent B): wrong corrections and old names.
    ["countries-population", "car", "Central African Republic"],
    ["countries-population", "byelorussia", "Belarus"],
    ["india-cities", "trichur", "Thrissur"],
    ["india-cities", "kannur", "unknown"],
    ["india-cities", "tanjore", "Thanjavur"],
    ["india-cities", "quilon", "Kollam"],
    ["india-cities", "hubballi", "Hubli–Dharwad"],
    ["india-cities", "ayodhya", "Faizabad"],
    ["india-cities", "ndmc", "New Delhi Municipal Council"],
    ["china-cities", "hankow", "unknown"],
    ["china-cities", "lushun", "unknown"],
    ["china-cities", "dairen", "Dalian"],
    ["china-cities", "sining", "Xining"],
    ["china-cities", "kashi", "Kashgar"],
    ["europe-cities", "geneve", "Geneva"],
    ["europe-cities", "salzburg", "unknown"],
    ["europe-cities", "smyrna", "unknown"],
    ["europe-cities", "vilna", "Vilnius"],
    ["europe-cities", "lodz", "Łódź"],
    ["capitals", "akmola", "Astana"],
    ["capitals", "tshwane", "Pretoria"],
    ["world-cities", "batavia", "Jakarta"],
    ["rivers", "kizil river", "Kızıl River"],
    // Other places.
    ["rivers", "missisippi", "Mississippi"],
    ["rivers", "mississipi", "Mississippi"],
    ["rivers", "amazonas", "Amazon"],
    ["deserts", "great victoria desert", "Great Australian Desert"],
    ["deserts", "simpson desert", "Great Australian Desert"],
    ["deserts", "dasht-e kavir", "Great Salt Desert"],
    ["deserts", "dasht-e lut", "Lut Desert"],
    ["deserts", "great indian desert", "Thar Desert"],
    ["deserts", "great salt lake desert", "unknown"],
    ["national-parks", "rockies", "Rocky Mountain"],
    ["stadiums", "cowboys stadium", "AT&T Stadium"],
    ["stadiums", "jerry world", "AT&T Stadium"],
    ["stadiums", "soccer city", "FNB Stadium"],
    ["stadiums", "westfalenstadion", "Signal Iduna Park"],
    ["stadiums", "texas am", "Kyle Field"],
    ["stadiums", "happy valley", "Beaver Stadium"],
    ["stadiums", "rungrado may day", "Rungrado 1st of May Stadium"],
    ["stadiums", "bird's nest", "Beijing National Stadium"],
    ["stadiums", "principality stadium", "Millennium Stadium"],
    ["stadiums", "el monumental", "Estadio Monumental"],
    ["albums", "mmlp", "The Marshall Mathers LP"],
    ["albums", "titanic soundtrack", "Titanic: Music from the Motion Picture"],
    ["banks", "jpm", "JPMorgan Chase"],
    ["consoles", "original xbox", "Xbox"],
    // Sports: short forms, former names, city abbreviations.
    ["nba-assists", "mo cheeks", "Maurice Cheeks"],
    ["nba-assists", "kj", "Kevin Johnson"],
    ["nba-points", "wemby", "Victor Wembanyama"],
    ["nfl-passing-yards", "eli", "Eli Manning"],
    // "the brow" was corrected to LeBron (#1) through "Bron"; "russ" to Russ Grimm, a lineman.
    ["nba-points", "the brow", "Anthony Davis"],
    ["nba-assists", "the brow", "Anthony Davis"],
    ["nba-rebounds", "the brow", "Anthony Davis"],
    ["nba-points", "ad", "Anthony Davis"],
    ["nba-points", "ant man", "Anthony Edwards"],
    ["nfl-passing-yards", "russ", "Russell Wilson"],
    ["nfl-passing-yards", "dak", "Dak Prescott"],
    ["mlb-home-runs", "mr cub", "Ernie Banks"],
    ["mlb-home-runs", "polar bear", "Pete Alonso"],
    ["nhl-goals", "geno", "Evgeni Malkin"],
    ["nhl-points", "lucky luc", "Luc Robitaille"],
    ["super-bowl-wins", "la rams", "Los Angeles Rams"],
    ["super-bowl-wins", "la chargers", "Los Angeles Chargers"],
    ["super-bowl-wins", "ny jets", "New York Jets"],
    ["super-bowl-wins", "sf niners", "San Francisco 49ers"],
    ["super-bowl-wins", "forty niners", "San Francisco 49ers"],
    ["super-bowl-wins", "philly", "Philadelphia Eagles"],
    ["super-bowl-wins", "houston oilers", "Tennessee Titans"],
    ["super-bowl-wins", "san diego chargers", "Los Angeles Chargers"],
    ["world-series-wins", "tb rays", "Tampa Bay Rays"],
    ["world-series-wins", "chi sox", "Chicago White Sox"],
    ["world-series-wins", "philly", "Philadelphia Phillies"],
    ["world-series-wins", "yankee", "New York Yankees"],
    ["world-series-wins", "bronx bombers", "New York Yankees"],
    ["world-series-wins", "senators", "typo"],
    // "los angeles" handed over the Raiders (#9) through their old name; "bums" was corrected to the Pirates.
    ["super-bowl-wins", "los angeles", "Los Angeles Rams"],
    ["super-bowl-wins", "san diego", "Los Angeles Chargers"],
    ["super-bowl-wins", "g-men", "New York Giants"],
    ["super-bowl-wins", "da bears", "Chicago Bears"],
    ["world-series-wins", "bums", "Los Angeles Dodgers"],
    ["world-series-wins", "south siders", "Chicago White Sox"],
    ["world-series-wins", "big red machine", "Cincinnati Reds"],
    // Entertainment.
    ["albums", "black album", "Metallica"],
    ["albums", "abba gold", "Gold: Greatest Hits"],
    ["albums", "adele 21", "21"],
    ["albums", "the fame", "The Fame / The Fame Monster"],
    ["albums", "bob marley legend", "Legend: The Best of Bob Marley & The Wailers"],
    ["media-franchises", "007", "James Bond"],
    ["media-franchises", "tmnt", "Teenage Mutant Ninja Turtles"],
    ["media-franchises", "charlie brown", "Peanuts"],
    ["media-franchises", "dc", "DC Extended Universe"],
    ["media-franchises", "pikachu", "Pokémon"],
    ["media-franchises", "marvel comics", "Marvel Cinematic Universe"],
    ["media-franchises", "sanrio", "Hello Kitty"],
    ["media-franchises", "one piece", "One Piece"],
    ["media-franchises", "game of thrones", "A Song of Ice and Fire"],
    ["media-franchises", "peppa pig", "Peppa Pig"],
    ["media-franchises", "bluey", "Bluey"],
    ["media-franchises", "tetris", "Tetris"],
    ["media-franchises", "fifa", "FIFA"],
    ["media-franchises", "final fantasy", "Final Fantasy"],
    ["media-franchises", "mario kart", "Mario"],
    ["population-density", "gaza", "Palestine"],
    ["population-density", "gaza strip", "Palestine"],
    ["manga", "jojo", "JoJo's Bizarre Adventure"],
    ["manga", "aot", "Attack on Titan"],
    ["manga", "shingeki no kyojin", "Attack on Titan"],
    ["manga", "mha", "My Hero Academia"],
    ["manga", "bnha", "My Hero Academia"],
    ["manga", "fmab", "Fullmetal Alchemist"],
    ["manga", "ranma 1/2", "Ranma ½"],
    ["manga", "hokuto no ken", "Fist of the North Star"],
    ["manga", "kuroko no basket", "Kuroko's Basketball"],
    ["manga", "opm", "One-Punch Man"],
    ["manga", "csm", "Chainsaw Man"],
    ["manga", "sxf", "Spy × Family"],
    ["films-gross", "e.t.", "E.T. the Extra-Terrestrial"],
    ["films-gross", "fast 7", "Furious 7"],
    ["films-gross", "fast and furious 8", "The Fate of the Furious"],
    ["us-box-office", "black panther 2", "Black Panther: Wakanda Forever"],
    ["us-box-office", "spider-man 4", "Spider-Man: Brand New Day"],
    ["us-box-office", "fast and furious 7", "Furious 7"],
    ["us-box-office", "fast and furious", "Furious 7"],
    ["expensive-films", "avatar 3", "Avatar: Fire and Ash"],
    ["pixar-films", "buzz lightyear", "Lightyear"],
    ["broadway", "mj", "MJ the Musical"],
    ["broadway", "six the musical", "Six"],
    ["consoles", "ps vita", "PlayStation Vita"],
    ["consoles", "360", "Xbox 360"],
    ["youtube-channels", "mkbhd", "Marques Brownlee"],
    ["youtube-channels", "pewds", "PewDiePie"],
    ["youtube-channels", "ryan kaji", "Ryan's World"],
    ["youtube-channels", "sony", "SET India"],
    ["youtube-channels", "youtube", "YouTube Spotlight"],
    ["youtube-videos", "baby shark song", "Baby Shark Dance"],
    ["instagram", "kim", "Kim Kardashian"],
    ["instagram", "leo", "Lionel Messi"],
    // Business.
    ["banks", "rbs", "NatWest Group"],
    ["banks", "sbi", "State Bank of India"],
    ["banks", "cba", "Commonwealth Bank"],
    ["banks", "nab", "National Australia Bank"],
    ["banks", "bmo", "Bank of Montreal"],
    ["banks", "socgen", "Société Générale"],
    ["banks", "lloyds bank", "Lloyds Banking Group"],
    ["banks", "boc", "Bank of China"],
    ["market-cap-peak", "ge", "General Electric"],
    ["market-cap-peak", "j&j", "Johnson & Johnson"],
    ["market-cap-peak", "p&g", "Procter & Gamble"],
    ["market-cap-peak", "aig", "American International Group"],
    ["market-cap-peak", "citi", "Citigroup"],
    ["market-cap-peak", "advanced micro devices", "AMD"],
    ["market-cap-peak", "toyota motor", "Toyota"],
    ["market-cap-peak", "tesla motors", "Tesla"],
    ["car-makers", "gac motor", "unknown"],
    ["car-makers", "proton", "Proton Holdings"],
    ["car-makers", "lucid", "Lucid Motors"],
    ["car-makers", "wuling", "SAIC Motor"],
    ["car-makers", "roewe", "SAIC Motor"],
    ["car-makers", "haval", "Great Wall"],
    ["car-makers", "lynk & co", "Geely"],
    ["car-makers", "omoda", "Chery"],
    ["fast-food-chains", "hungry jacks", "Burger King"],
    ["fast-food-chains", "mcdonald", "McDonald's"],
    ["fast-food-chains", "golden arches", "McDonald's"],
    ["fast-food-chains", "chatime", "unknown"],
    ["fast-food-chains", "harveys", "unknown"],
    ["football-club-revenue", "olympique lyonnais", "Lyon"],
    ["football-club-revenue", "om", "Marseille"],
    // Oddball.
    ["dog-breeds", "cocker", "typo"],
    ["dog-breeds", "springer", "typo"],
    ["dog-breeds", "scottie", "Scottish Terrier"],
    ["dog-breeds", "westy", "West Highland White Terrier"],
    ["dog-breeds", "st bernards", "St. Bernard"],
    ["dog-breeds", "wolfhound", "Irish Wolfhound"],
    ["us-surnames", "johnston", "unknown"],
    ["us-surnames", "harrison", "unknown"],
    ["us-surnames", "cohen", "unknown"],
    ["us-surnames", "muller", "unknown"],
  ])("coverage audit: %s, %s -> %s", (id, guess, name) => {
    expect(lands(id, guess)).toBe(name);
  });

  it("coverage audit: real names a list leaves out are never junk", () => {
    const junk = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      return r.kind === "unknown" && r.junk;
    };
    expect(junk("dog-breeds", "pitbull")).toBe(false);
    expect(junk("market-cap-peak", "asml")).toBe(false);
    expect(junk("instagram", "9gag")).toBe(false);
    expect(junk("national-parks", "statue of liberty")).toBe(false);
    expect(junk("africa-cities", "oujda")).toBe(false);
  });

  it.each([
    // Coverage audit (Nov 8), built Nov 10 after their dailies: "bahasa", "deutsch" and "yue" missed; the ranked
    // table stops near #38, so Polish, Dutch and Greek were unknown and Aramaic was corrected into Arabic. The ISO
    // 639-1 table and its other names (Valencian, Flemish) fill the gap.
    ["languages", "bahasa", "Indonesian"],
    ["languages", "deutsch", "Standard German"],
    ["languages", "yue", "Yue Chinese"],
    ["languages", "polish", "Polish"],
    ["languages", "malayalam", "Malayalam"],
    ["languages", "sindhi", "Sindhi"],
    ["languages", "catalan", "Catalan"],
    ["languages", "valencian", "Catalan"],
    ["languages", "dutch", "Dutch"],
    ["languages", "greek", "Greek"],
    ["languages", "aramaic", "Aramaic"],
    ["languages", "maldivian", "Dhivehi"],
    // The ISO rows of ranked languages stay those entries.
    ["languages", "chinese", "Mandarin Chinese"],
    ["languages", "arabic", "Modern Standard Arabic"],
    ["languages", "punjabi", "Western Punjabi"],
    ["languages", "persian", "Iranian Persian"],
    // Today's chart artists, the Spotify hand list, boy bands and girl groups; Kanye's legal name.
    ["music-artists", "ye", "Kanye West"],
    ["music-artists", "bts", "BTS"],
    ["music-artists", "bad bunny", "Bad Bunny"],
    ["music-artists", "billie eilish", "Billie Eilish"],
    ["music-artists", "kendrick lamar", "Kendrick Lamar"],
    ["music-artists", "morgan wallen", "Morgan Wallen"],
    ["music-artists", "one direction", "One Direction"],
    ["music-artists", "nsync", "NSYNC"],
    ["music-artists", "tlc", "TLC"],
    // Provincial and territorial capitals below the top 100.
    ["canada-cities", "charlottetown", "Charlottetown"],
    ["canada-cities", "whitehorse", "Whitehorse"],
    ["canada-cities", "yellowknife", "Yellowknife"],
    ["canada-cities", "iqaluit", "Iqaluit"],
    // Shared country forms ("lybia" and "northern ireland" found nothing before the rebuild).
    ["coffee-countries", "columbia", "Colombia"],
    ["coffee-countries", "brasil", "Brazil"],
    ["coffee-countries", "guatamala", "Guatemala"],
    ["coffee-countries", "lybia", "Libya"],
    ["coffee-countries", "northern ireland", "United Kingdom"],
  ])("coverage audit, protected lists: %s, %s -> %s", (id, guess, name) => {
    expect(lands(id, guess)).toBe(name);
  });

  it("coverage audit, protected lists: no language corrected into a ranked one, no rapper read as junk", () => {
    expect(lands("languages", "sindhi")).not.toBe("Hindi");
    expect(lands("languages", "catalan")).not.toBe("Spanish");
    const r = judgeGuess("6ix9ine", JSON.parse(readFileSync(join(dir, "music-artists.json"), "utf8")) as Puzzle, new Set(), lex);
    expect(r.kind === "unknown" && r.junk).toBe(false);
  });

  it.each([
    // Coverage audit: today's big streaming artists were "not one of the artists here".
    ["sabrina carpenter", "Sabrina Carpenter"],
    ["morgan wallen", "Morgan Wallen"],
    ["peso pluma", "Peso Pluma"],
    ["rose", "Rosé"],
    ["avicii", "Avicii"],
    ["radiohead", "Radiohead"],
  ])("spotify-artists: %s -> %s", (guess, name) => {
    expect(lands("spotify-artists", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: the names visitors use; "science museum" was corrected to China's (#7).
    ["science museum", "London Science Museum"],
    ["v&a", "Victoria and Albert Museum"],
    ["uffizi gallery", "Galleria degli Uffizi"],
    ["museo del prado", "Prado Museum"],
    ["orsay", "Musée d'Orsay"],
    ["natural history museum london", "Natural History Museum, South Kensington"],
    ["forbidden city", "Palace Museum"],
  ])("museums: %s -> %s", (guess, name) => {
    expect(lands("museums", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: "alcaraz" was corrected to Canelo (#2); past stars are free on purpose, and never read as
    // another athlete.
    ["alcaraz", "unknown"],
    ["tiger woods", "unknown"],
    ["mayweather", "unknown"],
    ["neymar jr", "Neymar"],
    ["dak", "Dak Prescott"],
  ])("athletes-earnings: %s -> %s", (guess, name) => {
    expect(lands("athletes-earnings", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: China's and Japan's richest and the famous US billionaires were "not one of the people here".
    ["jack ma", "Jack Ma"],
    ["pony ma", "Ma Huateng"],
    ["zhong shanshan", "Zhong Shanshan"],
    ["tadashi yanai", "Tadashi Yanai"],
    ["oprah", "Oprah Winfrey"],
    ["donald trump", "Donald Trump"],
  ])("richest-people: %s -> %s", (guess, name) => {
    expect(lands("richest-people", guess)).toBe(name);
  });

  it.each([
    // Coverage audit: famous nameplates the page lists only as a brand's second, the model alone, the VW Bus.
    ["rav4", "Toyota RAV4"],
    ["cr-v", "Honda CR-V"],
    ["ford focus", "Ford Focus"],
    ["miata", "Mazda MX-5"],
    ["911", "Porsche 911"],
    ["2cv", "Citroën 2CV"],
    ["vw bus", "Volkswagen Type 2"],
    ["altima", "Nissan Altima"],
  ])("car-models: %s -> %s", (guess, name) => {
    expect(lands("car-models", guess)).toBe(name);
  });

  it("painters: Gauguin by ear, and no van Gogh guess turned into him", () => {
    expect(lands("painters", "gogan")).toBe("Paul Gauguin");
    expect(lands("painters", "gauguin")).toBe("Paul Gauguin");
    expect(lands("painters", "gogh")).toBe("Vincent van Gogh");
    expect(lands("painters", "van gogh")).toBe("Vincent van Gogh");
  });

  it("painters: the usual slip on da Vinci, and famous painters the ranking leaves out say so (coverage audit, Nov 13)", () => {
    expect(lands("painters", "di vinci")).toBe("Leonardo da Vinci");
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "painters.json"), "utf8"));
    // Mondrian and Schiele joined the pool with their record sales (owner, Nov 18, below).
    for (const name of ["whistler", "bruegel", "durer", "van eyck", "koons", "klee", "money"]) {
      expect(judgeGuess(name, p, new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
    }
  });

  describe("owner, Nov 18: famous names count", () => {
    // "you should allow ppl to guess frida, sorolla, etc- ppl dont even know that many artists so its even
    // frustrating when 2 out of 5 they know cant even be guessed": Kahlo, Sorolla, Vermeer and Michelangelo read
    // "isn't in this ranking". A famous name is an answer with its figure (it costs a life below #10); one with no
    // figure anywhere is free and said plainly.
    const puzzle = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const answer = (id: string, guess: string) => {
      const r = judgeGuess(guess, puzzle(id), new Set(), lex);
      return r.kind === "near" || r.kind === "correct" ? { kind: r.kind, corrected: r.corrected, name: r.entry.name, rank: r.entry.rank, value: r.entry.value } : r;
    };
    it.each([
      ["frida kahlo", "Frida Kahlo", "$54.7 million (2025)"],
      ["frida", "Frida Kahlo", "$54.7 million (2025)"],
      ["vermeer", "Johannes Vermeer", "$30 million (2004)"],
      ["okeeffe", "Georgia O'Keeffe", "$44.4 million (2014)"],
      ["turner", "J. M. W. Turner", "£30.3 million (2014)"],
      ["constable", "John Constable", "€25.8 million (2012)"],
      ["goya", "Francisco Goya", "$7.9 million (1992)"],
      ["velazquez", "Diego Velázquez", "$5.5 million (1970)"],
      ["toulouse lautrec", "Henri de Toulouse-Lautrec", "$22.4 million (2005)"],
      ["chagall", "Marc Chagall", "$28.5 million (2017)"],
      // His highest price on Wikipedia (2017), above the 2012 record the page names (coordinator, Nov 18).
      ["miro", "Joan Miró", "£24.6 million (2017)"],
      ["banksy", "Banksy", "$25.3 million (2021)"],
      ["richter", "Gerhard Richter", "$44.52 million (2015)"],
      ["kusama", "Yayoi Kusama", "$7.1 million (2014)"],
      ["mondrian", "Piet Mondrian", "$51 million (2022)"],
      ["rockwell", "Norman Rockwell", "$46 million (2013)"],
      ["diego rivera", "Diego Rivera", "$14.1 million (2022)"],
      ["manet", "Édouard Manet", "$65.1 million"],
      ["matisse", "Henri Matisse", "$80.8 million"],
      ["hopper", "Edward Hopper", "$91.9 million"],
      ["botticelli", "Sandro Botticelli", "$92.2 million"],
      ["titian", "Titian", "$71.7 million"],
      ["renoir", "Pierre-Auguste Renoir", "$78.1 million"],
      ["magritte", "René Magritte", "$121.2 million"],
      ["hockney", "David Hockney", "$90.3 million"],
      ["basquiat", "Jean-Michel Basquiat", "$110.5 million"],
      ["lichtenstein", "Roy Lichtenstein", "$165.0 million"],
      ["bacon", "Francis Bacon", "$142.4 million"],
      ["freud", "Lucian Freud", "$86.3 million"],
    ])("painters: %s is %s, ranked, with %s", (guess, name, value) => {
      expect(answer("painters", guess)).toMatchObject({ kind: "near", corrected: false, name, value });
      expect((answer("painters", guess) as { rank: number }).rank).toBeGreaterThan(10);
    });
    it("painters: every painter in the pool lands as itself, with a figure", () => {
      const p = puzzle("painters");
      expect(p.answers.length + p.extras.length).toBeGreaterThanOrEqual(65);
      for (const e of [...p.answers, ...p.extras]) {
        expect(e.rank, e.name).toBeGreaterThan(0);
        expect(e.value, e.name).toBeTruthy();
        expect(answer("painters", e.name), e.name).toMatchObject({ name: e.name, corrected: false });
      }
    });
    it("painters: no sale on record reads plainly and costs nothing", () => {
      for (const name of ["michelangelo", "caravaggio", "joaquin sorolla", "sorolla", "degas", "el greco", "hokusai", "bob ross"]) {
        expect(judgeGuess(name, puzzle("painters"), new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
      }
    });
    // Coordinator, Nov 18: "Kandinsky is #62 with $23.3 million" tells the player that's his top price, so a figure
    // below the table's line must be the painter's record, not just a sale. One Wikipedia doesn't call their record
    // (Dalí's £8.31 million in 2020, Raphael's, Schiele's, Zhang Daqian's, Haring's) shows nothing: the painter is free.
    // So does a record we know was beaten later: Kandinsky's $23.3 million (2016), beaten in 2017 and 2023.
    it("painters: every figure from an article is the painter's record, with the words saying so", () => {
      const rows = TOPICS.find((t) => t.id === "painters")!.textRows ?? [];
      expect(rows.length).toBeGreaterThan(20);
      for (const r of rows) expect(r.record, r.name).toBeTruthy();
    });
    it("painters: a sale that isn't the painter's record is no figure: they're free", () => {
      for (const name of ["dali", "salvador dali", "raphael", "schiele", "egon schiele", "haring", "keith haring", "zhang daqian", "kandinsky", "wassily kandinsky"]) {
        expect(judgeGuess(name, puzzle("painters"), new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
      }
    });
    it.each([
      ["fiction-authors", "jeff kinney", "Jeff Kinney"],
      ["fiction-authors", "eric carle", "Eric Carle"],
      ["fiction-authors", "sarah j maas", "Sarah J. Maas"],
      ["fiction-authors", "harper lee", "Harper Lee"],
      ["fiction-authors", "colleen hoover", "Colleen Hoover"],
      ["spotify-artists", "rosalia", "Rosalía"],
      ["spotify-artists", "dolly parton", "Dolly Parton"],
      ["spotify-artists", "lorde", "Lorde"],
      ["spotify-artists", "snoop dogg", "Snoop Dogg"],
      ["spotify-artists", "50 cent", "50 Cent"],
      ["spotify-artists", "tupac", "Tupac Shakur"],
      ["music-artists", "dolly parton", "Dolly Parton"],
      ["music-artists", "2pac", "Tupac Shakur"],
      ["grand-slam-titles", "del potro", "Juan Martín del Potro"],
      ["youtube-videos", "thinking out loud", "Thinking Out Loud"],
      ["youtube-videos", "hello", "Hello"],
      ["youtube-videos", "never gonna give you up", "Never Gonna Give You Up"],
      ["youtube-videos", "rickroll", "Never Gonna Give You Up"],
      ["youtube-videos", "havana", "Havana"],
      ["youtube-videos", "justin bieber baby", "Baby"],
      ["albums", "graceland", "Graceland"],
      ["albums", "ok computer", "OK Computer"],
      ["books", "the diary of a young girl", "The Diary of Anne Frank"],
    ])("%s: %s is %s, at once", (id, guess, name) => {
      expect(answer(id, guess)).toMatchObject({ kind: "near", corrected: false, name });
    });
    it("youtube-videos: a famous video below the top 30 ranks with its dated count", () => {
      expect(answer("youtube-videos", "thinking out loud")).toMatchObject({ rank: 30, value: "3.9 (2025)" });
      expect(answer("youtube-videos", "havana")).toMatchObject({ value: "1.11 (2025)" });
    });
    it("fiction-authors: famous authors with no figure anywhere are known names, not \"not one of the authors\"", () => {
      for (const name of ["george orwell", "haruki murakami", "john steinbeck", "toni morrison", "margaret atwood", "lee child"]) {
        expect(judgeGuess(name, puzzle("fiction-authors"), new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
      }
    });
    it.each([
      ["albums", ["revolver", "the white album", "kind of blue", "divide", "physical graffiti"]],
      ["books", ["don quixote", "moby dick", "think and grow rich"]],
    ])("%s: famous ones with no figure are known names", (id, names) => {
      for (const name of names) expect(judgeGuess(name, puzzle(id), new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
    });
  });

  it.each([
    // Builder's fan run (Nov 13): her maiden name, the nicknames, and a married name in the champions' cells.
    ["margaret smith", "Margaret Court"],
    ["margaret smith court", "Margaret Court"],
    ["court", "Margaret Court"],
    ["rafa", "Rafael Nadal"],
    ["fedex", "Roger Federer"],
    ["pistol pete", "Pete Sampras"],
    ["helen wills", "Helen Wills Moody"],
    ["chrissie evert", "Chris Evert"],
    ["billie jean king", "Billie Jean King"],
    // Champions show their count ("McEnroe: 7"); famous players with no singles major are real names, free.
    ["mcenroe", "John McEnroe"],
    ["kyrgios", "unknown"],
    ["kournikova", "unknown"],
    // The judge, Nov 13: Djokovic as it sounds.
    ["jokovic", "Novak Djokovic"],
    ["jokovich", "Novak Djokovic"],
    ["novak jokovic", "Novak Djokovic"],
  ])("grand-slam-titles: %s -> %s", (guess, name) => {
    expect(lands("grand-slam-titles", guess)).toBe(name);
  });

  it("grand-slam-titles: a champion the cells name by her married name is the ranked answer, not a second one", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "grand-slam-titles.json"), "utf8"));
    const names = [...p.answers, ...p.extras].map((e) => e.name);
    expect(names).not.toContain("Margaret Smith Court");
    expect(names).not.toContain("Billie Jean Moffitt King");
    expect(names.filter((n) => n === "Billie Jean King")).toHaveLength(1);
  });

  it.each([
    // "ROC" is a name of Taiwan too: ranked, the Russian Olympic Committee once took all of Taiwan's names. It is an
    // entry of its own now (the judge, Nov 13), with none of them.
    ["taiwan", "Taiwan"],
    ["chinese taipei", "Taiwan"],
    ["republic of china", "Taiwan"],
    ["roc", "Russian Olympic Committee"],
    ["russian olympic committee", "Russian Olympic Committee"],
    ["russia", "Russia"],
    ["russian federation", "Russia"],
    ["ussr", "Soviet Union"],
    ["uk", "Great Britain"],
    // Coverage audit (Nov 13): "team canada" found nothing, where "team usa" and "team gb" land.
    ["team canada", "Canada"],
    ["team usa", "United States"],
    ["team gb", "Great Britain"],
  ])("winter-olympics-countries: %s -> %s", (guess, name) => {
    expect(lands("winter-olympics-countries", guess)).toBe(name);
  });

  it.each([
    ["manhattan", "New York City"],
    ["delhi", "New Delhi"],
    ["bombay", "Mumbai"],
    ["sf", "San Francisco"],
  ])("billionaire-cities: %s -> %s", (guess, name) => {
    expect(lands("billionaire-cities", guess)).toBe(name);
  });

  it.each([
    // The rows link the wine articles, whose redirects are regions: the countries' own names count.
    ["aussie", "Australia"],
    ["rsa", "South Africa"],
    ["stellenbosch", "unknown"],
    // Wine words are free and never read as a country ("napa" as Nepal).
    ["napa", "unknown"],
    ["champagne", "unknown"],
  ])("wine-countries: %s -> %s", (guess, name) => {
    expect(lands("wine-countries", guess)).toBe(name);
  });

  it.each([
    // Builder's fan run (Nov 13): Australia's short forms found nothing.
    ["aus", "Australia"],
    ["oz", "Australia"],
    ["korea", "South Korea"],
    ["swiss", "Switzerland"],
    ["nippon", "Japan"],
    // Sovereign states only: the table's territories are free, and Liechtenstein, which has no UN figure on the page.
    ["hong kong", "unknown"],
    ["macau", "unknown"],
    ["french polynesia", "unknown"],
    ["liechtenstein", "unknown"],
    // The judge (Nov 13): the UN note on the table ranks Monaco and San Marino, above Japan.
    ["monaco", "Monaco"],
    ["san marino", "San Marino"],
    // Coverage audit (Nov 13): Monaco's district said it isn't in the ranking; "lux" found nothing.
    ["monte carlo", "Monaco"],
    ["lux", "Luxembourg"],
    // Redirects that are no name for the country.
    ["andorran navy", "unknown"],
  ])("life-expectancy-countries: %s -> %s", (guess, name) => {
    expect(lands("life-expectancy-countries", guess)).toBe(name);
  });

  it("life-expectancy-countries: Monaco and San Marino rank from the UN's note, and Japan's fact is true (the judge, Nov 13)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "life-expectancy-countries.json"), "utf8"));
    expect(p.answers.map((e) => e.name)).toEqual([
      "Monaco", "San Marino", "Japan", "South Korea", "Andorra", "Switzerland", "Australia", "Singapore", "Italy", "Spain",
    ]);
    expect(p.answers.slice(0, 2).map((e) => e.value)).toEqual(["86.37 years", "85.71 years"]);
    for (const e of p.answers) expect(e.fact, e.name).toBeDefined();
    // Hong Kong, a territory, tops the UN table: Japan is not "first on the UN's figures".
    expect(p.answers.find((e) => e.name === "Japan")?.fact?.text).not.toMatch(/^First/);
    expect(p.answers.find((e) => e.name === "San Marino")?.aliases).not.toContain("Liberation from the Alberoni Occupation");
  });

  it.each([
    ["lux", "Luxembourg"],
    ["holland", "Netherlands"],
    ["suomi", "Finland"],
    ["danish", "Denmark"],
    // An old report's "Europe" row is no country, and a dependency no report ranks is free.
    ["europe", "unknown"],
    ["greenland", "unknown"],
    ["bhutan", "Bhutan"],
  ])("happiest-countries: %s -> %s", (guess, name) => {
    expect(lands("happiest-countries", guess)).toBe(name);
  });

  it("happiest-countries: ties take the report's own rank, and a country no report ranks says so (the judge, Nov 13)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "happiest-countries.json"), "utf8"));
    const of = (name: string) => [...p.answers, ...p.extras].find((e) => e.name === name);
    // Both 6.821 to three decimals; the report ranks Czechia #20 and the UAE #21.
    expect(of("Czechia")?.rank).toBe(20);
    expect(of("United Arab Emirates")?.rank).toBe(21);
    for (const c of ["Monaco", "Liechtenstein", "San Marino", "Vatican City", "North Korea"]) {
      expect(of(c), c).toMatchObject({ rank: 0, value: "not in any report" });
      expect(of(c)?.n, c).toBeUndefined();
    }
    expect(of("Bhutan")?.value).toBe("#95 in the 2019 report");
    expect(of("Israel")?.fact?.text).toMatch(/since 2022/);
  });

  it.each([
    // How Australians shorten their cities, and the places an urban area joins.
    ["syd", "Sydney"],
    ["melb", "Melbourne"],
    ["brissie", "Brisbane"],
    ["brisvegas", "Brisbane"],
    ["goldie", "Gold Coast"],
    ["sunny coast", "Sunshine Coast"],
    ["queanbeyan", "Canberra"],
    ["central coast", "Central Coast"],
    ["gosford", "Central Coast"],
    ["greater sydney", "Sydney"],
    ["hobart", "Hobart"],
    // Suburbs and sights inside the urban areas are free.
    ["fremantle", "unknown"],
    ["surfers paradise", "unknown"],
    // The judge (Nov 13): towns the source puts inside Melbourne's, Sydney's and Adelaide's urban areas cost a life
    // as answers outside the ranking. They are part of #1, #2 and #5: free.
    ["melton", "unknown"],
    ["sunbury", "unknown"],
    ["blue mountains", "unknown"],
    ["gawler", "unknown"],
    // "South Coast" is the NSW one to Australians, not the Gold Coast; the full name still is.
    ["south coast", "unknown"],
    ["south coast queensland", "Gold Coast"],
    // Coverage audit (Nov 13): a nickname found nothing, two short forms were only offered.
    ["newy", "Newcastle"],
    ["wagga", "Wagga Wagga"],
    ["coffs", "Coffs Harbour"],
  ])("australia-cities: %s -> %s", (guess, name) => {
    expect(lands("australia-cities", guess)).toBe(name);
  });

  it("australia-cities: towns inside an urban area say so plainly, and the facts say why Melbourne leads", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "australia-cities.json"), "utf8"));
    for (const town of ["melton", "gawler", "maroochydore", "ipswich", "penrith"]) {
      expect(judgeGuess(town, p, new Set(), lex), town).toMatchObject({ kind: "unknown", known: true });
    }
    expect(p.answers.find((e) => e.name === "Melbourne")?.fact?.text).toMatch(/Greater Sydney/);
    // Alice Springs and Mount Gambier really have the same figure: the ABS cube the page cites agrees (Nov 13).
    const alice = p.extras.find((e) => e.name === "Alice Springs");
    expect(alice?.value).toBe("30,875");
  });

  it.each([
    // Coverage audit (Nov 13): what riders call their systems, and Korea's older romanization, found nothing.
    ["mta", "New York City"],
    ["wmata", "Washington, D.C."],
    ["dc metro", "Washington, D.C."],
    ["ttc", "Toronto"],
    ["septa", "Philadelphia"],
    ["subte", "Buenos Aires"],
    ["metro de paris", "Paris"],
    ["metro de madrid", "Madrid"],
    ["delhi ncr", "Delhi"],
    ["pusan", "Busan"],
    ["taegu", "Daegu"],
    ["toei", "Tokyo"],
    // Kowloon is Hong Kong's, not "isn't in this ranking"; Tokyo's districts are real names, free.
    ["kowloon", "Hong Kong"],
    ["shinjuku", "unknown"],
  ])("metro-cities: %s -> %s", (guess, name) => {
    expect(lands("metro-cities", guess)).toBe(name);
  });

  it("metro-cities: Tokyo's fact says the ranking is Tokyo Metro alone (the judge, Nov 5)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "metro-cities.json"), "utf8"));
    expect(p.answers.find((e) => e.name === "Tokyo")?.fact?.text).toMatch(/Toei/);
  });

  it("concert-tours: the artist's surname or first name alone, and names the page leaves out (coverage audit, Nov 13)", () => {
    // "swift" and "taylor" said they aren't in the ranking, with the Eras Tour #1; like "taylor swift", they put it in
    // the box to confirm (her 1989 World Tour has the names too).
    expect(lands("concert-tours", "swift")).toBe("The Eras Tour");
    expect(lands("concert-tours", "taylor")).toBe("The Eras Tour");
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "concert-tours.json"), "utf8"));
    for (const name of ["bono", "acdc", "oasis live 25"]) {
      expect(judgeGuess(name, p, new Set(), lex), name).toMatchObject({ kind: "unknown", known: true });
    }
  });

  it.each([
    // Coverage audit (Nov 13): Australia's short forms found nothing (shared COUNTRY_FORMS, applied at this build).
    ["aus", "Australia"],
    ["oz", "Australia"],
    // The judge (Nov 5): Antarctica is no country, like Greenland: free, not a costly miss with a top-10 figure.
    ["antarctica", "unknown"],
    ["greenland", "unknown"],
  ])("coastline-countries: %s -> %s", (guess, name) => {
    expect(lands("coastline-countries", guess)).toBe(name);
  });

  it("coastline-countries: Denmark's figure says it leaves out Greenland (the judge, Nov 5)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "coastline-countries.json"), "utf8"));
    expect(p.extras.find((e) => e.name === "Denmark")?.value).toBe("7,314 km (without Greenland)");
    expect(p.extras.find((e) => e.name === "Antarctica")).toBeUndefined();
  });

  it("australia-cities: topic redirects are no names of the city (CITY_JUNK)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "australia-cities.json"), "utf8"));
    const aliases = p.answers.flatMap((e) => e.aliases);
    for (const junk of ["Brisbane sport", "Brisbane Architecture", "Pinjar Park Speedway", "Central Coast Taxis"]) {
      expect(aliases).not.toContain(junk);
    }
  });

  // Coverage audit of the Nov 23 - Dec 6 candidates (Nov 17): each guess below found nothing, read as "not one of
  // the N here", or landed on the wrong entry before the fix noted with it.
  it.each([
    // "dakha" found nothing (shared CITY_FORMS).
    ["capitals", "dakha", "Dhaka"],
    // "the lion king live action" and "ne zha 1" found nothing.
    ["animated-films", "the lion king live action", "The Lion King (2019)"],
    ["animated-films", "live action lion king", "The Lion King (2019)"],
    ["animated-films", "ne zha 1", "Ne Zha"],
    // "merc", "beemer", "bimmer" and "lynk" found nothing; after the rebuild "volkswagen" offered the brand's own
    // article (a life) beside the group (car-makers `skip`).
    ["car-makers", "merc", "Mercedes-Benz"],
    ["car-makers", "beemer", "BMW"],
    ["car-makers", "bimmer", "BMW"],
    ["car-makers", "lynk", "Geely"],
    ["car-makers", "volkswagen", "Volkswagen Group"],
    // "aus" and "oz" said Australia (#9) isn't in the ranking (shared COUNTRY_FORMS, applied at this build).
    ["island-countries", "aus", "Australia"],
    ["island-countries", "oz", "Australia"],
    ["co2-emissions", "aus", "Australia"],
    // Owners' names that found nothing.
    ["dog-breeds", "dachsie", "Dachshund"],
    ["dog-breeds", "rotty", "Rottweiler"],
    ["dog-breeds", "teacup poodle", "Poodle"],
    ["dog-breeds", "amstaff", "American Staffordshire Terrier"],
    ["dog-breeds", "mini aussie", "Miniature American Shepherd"],
    // Fans' shorthand.
    ["netflix-seasons", "st4", "Stranger Things (Season 4)"],
    ["netflix-seasons", "st5", "Stranger Things (Season 5)"],
    ["youtube-videos", "temu ad", "Temu's Big Game Ad"],
    ["nfl-passing-yards", "johnny u", "Johnny Unitas"],
    ["market-cap-peak", "taiwan semi", "TSMC"],
    // The rebuild split out a by-year table's "Animal House" without its full title (read as free).
    ["us-box-office", "national lampoon's animal house", "Animal House"],
  ])("coverage audit, Nov 17: %s, %s -> %s", (id, guess, name) => {
    expect(lands(id, guess)).toBe(name);
  });

  it("coverage audit, Nov 17: well-known names the rankings leave out say so", () => {
    const known: [string, string[]][] = [
      ["capitals", ["ho chi minh", "ho chi minh city"]],
      ["dog-breeds", ["pit bulls", "pitbull terrier", "shepsky"]],
      // "rickroll" is Never Gonna Give You Up since it ranks by its views (owner, Nov 18: famous names count).
      ["youtube-videos", ["twinkle twinkle little star", "five little ducks", "finger family", "head shoulders knees and toes"]],
      ["nfl-passing-yards", ["jalen hurts", "michael vick", "jameis winston", "tua tagovailoa", "cj stroud", "trevor lawrence"]],
      ["market-cap-peak", ["palantir", "standard oil", "east india company", "anthropic", "bytedance"]],
    ];
    for (const [id, names] of known) {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      for (const name of names) expect(judgeGuess(name, p, new Set(), lex), `${id}: ${name}`).toMatchObject({ kind: "unknown", known: true });
    }
  });

  it("us-box-office: the franchise's name offers each of its films, The Fellowship of the Ring included (Nov 17)", () => {
    const r = judgeGuess("lord of the rings", JSON.parse(readFileSync(join(dir, "us-box-office.json"), "utf8")) as Puzzle, new Set(), lex);
    expect(r.kind === "typo" && r.suggestions).toContain("The Lord of the Rings: The Fellowship of the Ring");
  });

  it("car-makers: Tesla, the usual first miss, shows its 2025 deliveries; the title names the measure", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "car-makers.json"), "utf8"));
    expect(p.extras.filter((e) => /tesla/i.test(e.name)).map((e) => [e.name, e.value])).toEqual([["Tesla, Inc.", "1,636,129"]]);
    expect(p.title).toMatch(/sold the most vehicles/);
  });

  // Coverage audit of Today's lists for Nov 28, Dec 3 and Dec 4 (Nov 17): each guess below found nothing, said it
  // "isn't in this ranking", cost a life as an answer of its own, or reached its entry only through a correction,
  // before the fix noted with it.
  it.each([
    // A second "BMW 3 Series" key in scripts/intent.ts (Nov 8) replaced the first, so "bmw 3" was lost and "bmw 3
    // series" (read as "bmw 3") was a correction. The 3 Series' generations and the M3 found nothing.
    ["car-models", "bmw 3", "near BMW 3 Series"],
    ["car-models", "bmw 3 series", "near BMW 3 Series"],
    ["car-models", "e30", "near BMW 3 Series"],
    ["car-models", "m3", "near BMW 3 Series"],
    // Owners' and fans' names for the top 10.
    ["car-models", "ford pickup", "correct Ford F-Series"],
    ["car-models", "ford truck", "correct Ford F-Series"],
    ["car-models", "super duty", "correct Ford F-Series"],
    ["car-models", "gti", "correct Volkswagen Golf"],
    ["car-models", "civic type r", "correct Honda Civic"],
    ["car-models", "ae86", "correct Toyota Corolla"],
    // And for the pool's nameplates ("vauxhall corsa": the row is "Opel/Vauxhall").
    ["car-models", "chevy silverado", "near Chevrolet Silverado"],
    ["car-models", "honda crv", "near Honda CR-V"],
    ["car-models", "ram truck", "near Ram Pickup"],
    ["car-models", "vauxhall corsa", "near Opel Corsa"],
    ["car-models", "deux chevaux", "near Citroën 2CV"],
    ["car-models", "zhiguli", "near Lada Riva"],
    ["car-models", "trabi", "near Trabant 601"],
    ["car-models", "mazda 323", "near Mazda Familia"],
    ["car-models", "240z", "near Nissan Z-car"],
    ["car-models", "volvo 240", "near Volvo 200 Series"],
    ["car-models", "vw van", "near Volkswagen Type 2"],
    ["car-models", "lancer evo", "near Mitsubishi Lancer"],
    // A famous game typed for its series: a title that is a known name elsewhere said it isn't in the ranking (the
    // series at #1 to #10 included), others went to a confirm; sub-series the page counts in a series cost a life of
    // their own (topics.ts `skip`).
    ["game-franchises", "pokemon red", "correct Pokémon"],
    ["game-franchises", "pokemon scarlet", "correct Pokémon"],
    ["game-franchises", "pokemon mystery dungeon", "correct Pokémon"],
    ["game-franchises", "super mario odyssey", "correct Mario"],
    ["game-franchises", "paper mario", "correct Mario"],
    ["game-franchises", "new super mario bros", "correct Mario"],
    ["game-franchises", "luigi's mansion", "correct Mario"],
    ["game-franchises", "mario kart wii", "correct Mario"],
    ["game-franchises", "black ops", "correct Call of Duty"],
    ["game-franchises", "black ops 6", "correct Call of Duty"],
    ["game-franchises", "call of duty black ops", "correct Call of Duty"],
    ["game-franchises", "warzone", "correct Call of Duty"],
    ["game-franchises", "mw2", "correct Call of Duty"],
    ["game-franchises", "gta online", "correct Grand Theft Auto"],
    ["game-franchises", "gta san andreas", "correct Grand Theft Auto"],
    ["game-franchises", "minecraft java", "correct Minecraft"],
    ["game-franchises", "fc 25", "correct FIFA"],
    ["game-franchises", "fifa world cup", "correct FIFA"],
    ["game-franchises", "ac valhalla", "correct Assassin's Creed"],
    ["game-franchises", "assassins creed odyssey", "correct Assassin's Creed"],
    ["game-franchises", "resident evil village", "correct Resident Evil"],
    ["game-franchises", "ffxiv", "correct Final Fantasy"],
    ["game-franchises", "ff7 remake", "correct Final Fantasy"],
    ["game-franchises", "tetris the grand master", "correct Tetris"],
    // Near misses by their games and their fans' names.
    ["game-franchises", "breath of the wild", "near The Legend of Zelda"],
    ["game-franchises", "lara croft", "near Tomb Raider"],
    ["game-franchises", "spiderman", "near Marvel's Spider-Man"],
    ["game-franchises", "nfs", "near Need for Speed"],
    ["game-franchises", "metal gear solid", "near Metal Gear"],
  ])("coverage audit, Nov 17 (Nov 28 to Dec 4): %s, %s -> %s", (id, guess, want) => {
    const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
    expect("entry" in r ? `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}` : r.kind).toBe(want);
  });

  it("coverage audit, Nov 17 (Nov 28 to Dec 4): well-known names outside the rankings say so", () => {
    const known: [string, string[]][] = [
      // They read "not one of the athletes here"; the other Ronaldo is no Cristiano.
      ["athletes-earnings", ["mayweather", "verstappen", "scheffler", "vini jr", "de bruyne", "mike tyson", "ronaldo nazario", "lando norris", "dhoni"]],
      ["car-models", ["toyota tacoma", "honda odyssey", "nissan qashqai", "qashqai", "jeep grand cherokee", "range rover", "tesla model s", "new beetle"]],
      // "nintendo" put Nintendo Mini Classics (keychain LCD games) in the box.
      ["game-franchises", ["flappy bird", "undertale", "subway surfers", "nintendo"]],
    ];
    for (const [id, names] of known) {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      for (const name of names) expect(judgeGuess(name, p, new Set(), lex), `${id}: ${name}`).toMatchObject({ kind: "unknown", known: true });
    }
  });

  it("game-franchises: no answer is named for a top-10 series, so a sub-series never costs a life of its own (Nov 17)", () => {
    const p: Puzzle = JSON.parse(readFileSync(join(dir, "game-franchises.json"), "utf8"));
    const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const series = p.answers.map((a) => fold(a.name));
    // FIFA Manager is EA's management series, not FIFA's: its own.
    const own = new Set(["FIFA Manager"]);
    const named = p.extras.filter((e) => !own.has(e.name) && series.some((s) => fold(e.name).startsWith(`${s} `) || fold(e.name).startsWith(`${s}:`)));
    expect(named.map((e) => e.name)).toEqual([]);
  });

  describe("missed guesses, Nov 18", () => {
    // Launch night's wrong guesses the game didn't take (the live database): fair answers it refused on four free-play
    // lists, each read the natural way now. "?" is a correction put in the box to confirm; "choose" lists the choices.
    const read = (id: string, guess: string, found: number[] = []) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(found), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    it.each([
      // A people's name is their empire (intent.ts).
      ["empires", "english", "correct British Empire"],
      ["empires", "japanese", "near Empire of Japan"],
      // A people with several empires: the most prominent few to choose from, as "avengers" offers its films. "arab" is
      // one alias on the four Arab caliphates (2-4 owners: kept on all); the Chinese dynasties are too many for one
      // alias, so they say they're China's (topics.ts `countries`) and the matcher offers a country's entries.
      ["empires", "arab", "choose Abbasid Caliphate | Fatimid Caliphate | Rashidun Caliphate | Umayyad Caliphate"],
      ["empires", "arabs", "choose Abbasid Caliphate | Fatimid Caliphate | Rashidun Caliphate | Umayyad Caliphate"],
      ["empires", "arab caliphate", "choose Abbasid Caliphate | Fatimid Caliphate | Rashidun Caliphate | Umayyad Caliphate"],
      ["empires", "chinese", "choose Eastern Han dynasty | Ming dynasty | Qing dynasty | Yuan dynasty"],
      ["empires", "china", "choose Eastern Han dynasty | Ming dynasty | Qing dynasty | Yuan dynasty"],
      // "natural history museum london" already landed; the same museum in other words.
      ["museums", "museum of natural history of london", "correct Natural History Museum, South Kensington"],
      ["museums", "museum of natural history london", "correct Natural History Museum, South Kensington"],
      ["museums", "london museum of natural history", "correct Natural History Museum, South Kensington"],
      ["museums", "natural history museum of london", "correct Natural History Museum, South Kensington"],
      // Without a city it could be New York's (#11) or the Smithsonian's (#17): still a choice.
      ["museums", "museum of natural history", "choose American Museum of Natural History | National Museum of Natural History"],
      // A number glued to the name ("xbox 1" already landed), fans' short forms, the models; the PlayStations did.
      ["consoles", "xbox1", "near Xbox One"],
      ["consoles", "xbox 1", "near Xbox One"],
      ["consoles", "xb1", "near Xbox One"],
      ["consoles", "xbone", "near Xbox One"],
      ["consoles", "xbox one x", "near Xbox One"],
      ["consoles", "ps1", "correct PlayStation"],
      ["consoles", "ps2", "correct PlayStation 2"],
      ["consoles", "ps3", "correct PlayStation 3"],
      ["consoles", "ps4", "correct PlayStation 4"],
      ["consoles", "ps5", "correct PlayStation 5"],
      ["consoles", "psp", "near PlayStation Portable"],
      ["consoles", "xbox360", "correct Xbox 360"],
      ["consoles", "switch 2", "near Nintendo Switch 2"],
      ["consoles", "switch2", "near Nintendo Switch 2"],
      ["consoles", "series s", "near Xbox Series X/S"],
      ["consoles", "xsx", "near Xbox Series X/S"],
      ["consoles", "2ds", "near Nintendo 3DS"],
      ["consoles", "meta quest 2", "near Quest 2"],
      // Kilimanjaro's Italian name.
      ["mountains", "kilimangiaro", "near Mount Kilimanjaro"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("empires: once the top 10's are found, a people's name offers the next ones", () => {
      expect(read("empires", "chinese", [4, 9])).toBe("choose Eastern Han dynasty | Ming dynasty | Tang dynasty | Western Han dynasty");
      expect(read("empires", "arab", [7, 8])).toBe("choose Fatimid Caliphate | Rashidun Caliphate");
    });
    it("empires: no people's name is one alias on more than four empires", () => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "empires.json"), "utf8"));
      const owners = (alias: string) => [...p.answers, ...p.extras].filter((e) => e.aliases.some((a) => normalize(a) === alias)).length;
      expect(owners("chinese")).toBe(0);
      expect(owners("arab")).toBe(4);
    });
  });

  describe("Nov 20 candidates, second round", () => {
    // What the builder found on the five lists for the last open day of Dec 6-13: a kingdom's names that offered the
    // wrong islands, redirects that made a plain word or another country an answer, and the names a player types.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    it.each([
      // "uk" offered Cyprus and Portsea Island; a country on an island names it, as on islands.
      ["populous-islands", "uk", "correct Great Britain"],
      ["populous-islands", "england", "correct Great Britain"],
      // Hispaniola is #10 and Salsette #13 since Salsette's unsourced figure gave way to its cities' census ("Dec 6-13
      // audit, round two").
      ["populous-islands", "haiti", "correct Hispaniola"],
      ["populous-islands", "mumbai", "near Salsette"],
      // Montreal's island had Iceland's name ("Ísland").
      ["populous-islands", "island", "unknown"],
      // Only national capitals are answers: a country, or a high city that is no capital, is free.
      ["high-capitals", "bolivia", "unknown"],
      ["high-capitals", "denver", "unknown"],
      ["high-capitals", "kabul", "near Kabul"],
      // The language, the edition's name, and the usual name of Chinese; a person's name is no language.
      ["wikipedia-languages", "english wikipedia", "correct English"],
      ["wikipedia-languages", "mandarin", "near Chinese"],
      ["wikipedia-languages", "francois", "unknown"],
      // The UK has no row: its names offer its two nations in the count.
      ["golf-countries", "uk", "choose England | Scotland"],
      ["golf-countries", "scottish", "correct Scotland"],
      ["golf-countries", "wales", "unknown"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    const entry = (id: string, name: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      return [...p.answers, ...p.extras].find((e) => e.name === name);
    };
    it("high-capitals: a capital at sea level ranks, above those below it (27 at 0 m were dropped as 'none')", () => {
      expect(entry("high-capitals", "Singapore")).toMatchObject({ value: "0 m" });
      expect(entry("high-capitals", "Singapore")?.rank).toBeGreaterThan(10);
      expect(entry("high-capitals", "Baku")).toMatchObject({ value: "−28 m" });
      expect(entry("high-capitals", "Baku")!.rank).toBeGreaterThan(entry("high-capitals", "Singapore")!.rank);
    });
    it("populous-islands: China's own name offers China's islands, not Taiwan (a redirect gave it Taiwan)", () => {
      expect(read("populous-islands", "zhongguo")).toMatch(/^choose /);
      expect(read("populous-islands", "zhongguo")).not.toContain("Taiwan");
    });
    it("populous-islands: an island in several countries has them all (Borneo's cell lists three on one line)", () => {
      expect(entry("populous-islands", "Borneo")?.country).toEqual(["Indonesia", "Brunei", "Malaysia"]);
    });
  });

  describe("Nov 20 candidates", () => {
    // What the builder found on the new lists for Dec 6-13: redirects that turned other words into answers, and the
    // forms players use for a series' parts, a team's past names and a country with no team.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    it.each([
      // Redirects to the brand's article that are other things: "sonic" was Amazon, "the keyword" Google.
      ["brands", "sonic", "unknown"],
      ["brands", "the keyword", "unknown"],
      ["brands", "just do it", "unknown"],
      ["brands", "coke", "correct Coca-Cola"],
      ["brands", "mercedes", "correct Mercedes-Benz"],
      // Parent companies are not the ranked brands.
      ["brands", "meta", "unknown"],
      // Saturn's moon is no titanium; a symbol that is an English word is no element.
      ["elements-crust", "titan", "unknown"],
      ["elements-crust", "in", "unknown"],
      ["elements-crust", "fe", "correct Iron"],
      ["elements-crust", "aluminum", "correct Aluminium"],
      ["elements-crust", "sulphur", "near Sulfur"],
      // A film of the series is not the series; its parts are.
      ["film-series", "captain marvel", "unknown"],
      ["film-series", "harry potter", "correct Wizarding World"],
      ["film-series", "deadpool", "correct X-Men"],
      ["film-series", "lord of the rings", "near Middle-earth"],
      ["film-series", "dc", "choose Batman | DC Extended Universe"],
      // A team's past names; the United Kingdom has no team (its names offer the home nations, England first).
      ["world-cup-wins", "west germany", "correct Germany"],
      ["world-cup-wins", "ussr", "near Russia"],
      ["world-cup-wins", "czechoslovakia", "choose Czech Republic | Slovakia"],
      ["world-cup-wins", "uk", "correct? England"],
      ["world-cup-wins", "antarctica", "unknown"],
      // Parts of Denmark and Norway, colder than any country, are free on the sovereign list.
      ["coldest-countries", "greenland", "unknown"],
      ["coldest-countries", "svalbard", "unknown"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    const entry = (id: string, name: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      return [...p.answers, ...p.extras].find((e) => e.name === name);
    };
    it("elements-crust: a trace element's power of ten is no figure (radium read as 9 ppm, #40)", () => {
      for (const name of ["Radium", "Xenon", "Astatine", "Plutonium"]) {
        expect(entry("elements-crust", name)?.rank, name).toBe(0);
        expect(entry("elements-crust", name)?.value, name).toBe("a trace, under 0.0001 ppm");
      }
      expect(entry("elements-crust", "Krypton")?.value).toBe("0.0001 ppm");
    });
    it("coldest-countries: figures below zero rank first (Canada's −4.03 °C read as 4.03)", () => {
      expect(entry("coldest-countries", "Canada")).toMatchObject({ rank: 1, value: "−4.03 °C" });
      expect(entry("coldest-countries", "Russia")).toMatchObject({ rank: 2, value: "−3.79 °C" });
    });
    it("world-cup-wins and nuclear-countries: a country with none says why", () => {
      expect(entry("world-cup-wins", "Finland")?.value).toBe("never played at a World Cup");
      expect(entry("nuclear-countries", "Germany")?.value).toBe("none since its phase-out in 2023");
    });
  });

  describe("Dec 6-13 audit", () => {
    // The coverage audit of the seven lists approved for Today's list on Dec 6-13, and their judges' fixes (Nov 20):
    // fair answers the game refused, a company suffix that scored, names written the wrong way, a rename that didn't
    // take, and misses that read like near misses. f1-wins-by-country's fixes were built at its refresh after the Dec 6
    // finale (Jan 1, for its Jan 15 daily).
    const puzzleOf = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string, lexicon: Lexicon = lex) => {
      const r = judgeGuess(guess, puzzleOf(id), new Set(), lexicon);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    const entry = (id: string, name: string) => [...puzzleOf(id).answers, ...puzzleOf(id).extras].find((e) => e.name === name);
    it.each([
      // A company suffix alone is no name: "inc" scored #1 Apple through its logo's redirect " Inc.".
      ["brands", "inc", "unknown"],
      ["brands", "apple inc", "correct Apple"],
      // The company's full name, and the short forms everyone uses.
      ["brands", "samsung electronics", "correct Samsung"],
      ["brands", "vw", "near Volkswagen"],
      ["brands", "amex", "near American Express"],
      // One Allianz (Brand Finance's "Allianz Group" was a second, unranked entry), and the brands' own spellings.
      ["brands", "allianz", "near Allianz"],
      ["brands", "allianz group", "near? Allianz"],
      ["brands", "xbox", "near Xbox"],
      ["brands", "vmware", "near VMware"],
      ["brands", "ebay", "near eBay"],
      // A made-up name gave sodium as typed; now it is a slip of sodium's Latin name, to confirm, as any typo is.
      ["elements-crust", "nitrium", "correct? Sodium"],
      ["elements-crust", "natrium", "correct Sodium"],
      ["elements-crust", "poisoning", "unknown"],
      ["elements-crust", "jewelry", "unknown"],
      // "007" was dropped as a number; the parts the page counts in Spider-Man's total.
      ["film-series", "007", "correct James Bond"],
      ["film-series", "venom", "correct Spider-Man"],
      ["film-series", "the amazing spider-man", "correct Spider-Man"],
      ["film-series", "sony's spider-man universe", "correct Spider-Man"],
      // Topic aliases of unranked rows (the animated franchises below #20) never shipped.
      ["film-series", "httyd", "near How to Train Your Dragon"],
      ["film-series", "nezha", "near Fengshen Cinematic Universe"],
      ["film-series", "ne zha", "near Fengshen Cinematic Universe"],
      ["film-series", "zootropolis", "near Zootopia"],
      ["film-series", "case closed", "near Detective Conan"],
      // A film of a series is still not the series.
      ["film-series", "captain marvel", "unknown"],
      // "kyrgyz" found Kyrgyzstan, "tajik" nothing; Lithuania's own name; a village council is no country.
      ["coldest-countries", "tajik", "correct Tajikistan"],
      ["coldest-countries", "kyrgyz", "correct Kyrgyzstan"],
      ["coldest-countries", "lietuva", "near Lithuania"],
      ["coldest-countries", "aiyl", "unknown"],
      ["coldest-countries", "north persia", "unknown"],
      // The topic renames Türkiye to Turkey; the universe's name took the table's "Turkey: 0" and kept its own.
      ["nuclear-countries", "turkey", "near Turkey"],
      ["nuclear-countries", "türkiye", "near Turkey"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });

    it("brands: ranks 11+ follow Interbrand's Rank column, not the rounded value (Facebook #19, not #18 beside SAP)", () => {
      for (const [name, rank] of [["YouTube", 13], ["SAP", 18], ["Facebook", 19], ["Nintendo", 53], ["Ferrari", 54], ["Mercedes-Benz", 10]] as const) {
        expect(entry("brands", name)?.rank, name).toBe(rank);
      }
      for (const name of ["Allianz Group", "XBOX", "VMWare", "EBay"]) expect(entry("brands", name), name).toBeUndefined();
    });

    it("brands: famous brands no ranking has are known names, so 'sprite' is free, not Stripe", () => {
      // Live since the lexicon's retrain (Nov 22).
      const known: string[] = JSON.parse(readFileSync(join(import.meta.dirname, "known", "brands.json"), "utf8"));
      expect(known).toEqual(expect.arrayContaining(["Sprite", "Red Bull", "Fanta", "Diet Coke"]));
      for (const g of ["sprite", "red bull", "fanta", "diet coke", "iphone", "heineken", "burberry"]) expect(read("brands", g), g).toBe("unknown");
      expect(read("brands", "stripe")).toBe("near Stripe");
    });

    it("nuclear-countries: the title says power, and a country with no power reactor says none", () => {
      expect(puzzleOf("nuclear-countries").title).toBe("Countries with the most nuclear power reactors");
      for (const name of ["North Korea", "Israel", "Australia", "Saudi Arabia", "Poland", "New Zealand"]) {
        expect(entry("nuclear-countries", name)?.value, name).toBe("none");
      }
      expect(entry("nuclear-countries", "Austria")?.value).toBe("none, its one plant never went into use");
      expect(entry("nuclear-countries", "Germany")?.value).toBe("none since its phase-out in 2023");
      expect(entry("nuclear-countries", "Egypt")?.value).toBe("0");
      expect(entry("nuclear-countries", "Türkiye")).toBeUndefined();
      // Never scored in Blitz.
      expect(entry("nuclear-countries", "North Korea")?.n).toBeUndefined();
    });

    it("nuclear-countries: Ukraine's fact names Zaporizhzhia's six, Japan's the source's 15 in use and 18 suspended", () => {
      expect(entry("nuclear-countries", "Ukraine")?.fact?.text).toMatch(/Zaporizhzhia's six.*(shut|shutdown)/);
      expect(entry("nuclear-countries", "Japan")?.fact?.text).toMatch(/\b15\b.*\b18\b.*suspended/);
    });

    it("elements-crust: no made-up name or redirect phrase ships as an element's alias", () => {
      const junk = ["Nitrium", "Aluminium poisoning", "Aluminum-free", "ATC code V03AN01", "Titanium jewelry", "Oxygen partial pressure"];
      const p = puzzleOf("elements-crust");
      for (const e of [...p.answers, ...p.extras]) for (const a of junk) expect(e.aliases, `${e.name}: ${a}`).not.toContain(a);
    });

    it("elements-crust: the share is shown as the cell's percent, in ppm where the percent lost its exponent", () => {
      expect(entry("elements-crust", "Oxygen")).toMatchObject({ value: "46.1%", n: 461000 });
      expect(entry("elements-crust", "Hydrogen")).toMatchObject({ value: "0.14%", n: 1400 });
      expect(entry("elements-crust", "Carbon")).toMatchObject({ value: "0.02%", n: 200 });
      expect(entry("elements-crust", "Gold")).toMatchObject({ value: "0.004 ppm", n: 0.004 });
      expect(puzzleOf("elements-crust").metric).toBe("Share of the crust by mass");
    });

    it("film-series: the X-Men fact names Deadpool, the Batman fact the Joker films", () => {
      expect(entry("film-series", "X-Men")?.fact?.text).toMatch(/Deadpool/);
      expect(entry("film-series", "Batman")?.fact?.text).toMatch(/Joker/);
    });

    it("f1-wins-by-country: refreshed after the 2026 finale, Argentina #10 over Spain #11, facts about F1", () => {
      const p = puzzleOf("f1-wins-by-country");
      // The Nov 8 build predated the season's last races: Verstappen had 73, Italy (with Antonelli) 52.
      expect(p.source?.asOf >= "2026-12-06").toBe(true);
      expect(p.source?.dataAsOf).toMatch(/2026 season/);
      expect(entry("f1-wins-by-country", "Netherlands")).toMatchObject({ rank: 5, value: "76" });
      expect(entry("f1-wins-by-country", "Argentina")).toMatchObject({ rank: 10, value: "38" });
      expect(entry("f1-wins-by-country", "Spain")).toMatchObject({ rank: 11, value: "36" });
      // A country with no win says so (unlistedValue), rather than reading like a near miss.
      for (const c of ["Japan", "China", "Bahrain"]) expect(entry("f1-wins-by-country", c)?.value).toBe("none");
      // The facts were general country trivia (re-judged Nov 20): each now names a driver's wins.
      for (const e of p.answers) expect(e.fact?.text, e.name).toMatch(/\bwins?\b|\bwon\b/);
      expect(entry("f1-wins-by-country", "Netherlands")?.fact?.text).toMatch(/Verstappen/);
    });

    it.each([
      // Von Trips and Mass raced for West Germany; the common short forms of Australia.
      ["f1-wins-by-country", "west germany", "correct Germany"],
      ["f1-wins-by-country", "aus", "correct Australia"],
      ["f1-wins-by-country", "oz", "correct Australia"],
      // Ranks 11+ lost their redirects with the Wikipedia cache: restored as topic aliases.
      ["f1-wins-by-country", "espana", "near Spain"],
      ["f1-wins-by-country", "sverige", "near Sweden"],
      ["f1-wins-by-country", "schweiz", "near Switzerland"],
      ["f1-wins-by-country", "polska", "near Poland"],
    ])("%s: %s -> %s (refresh)", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("Dec 6-13 audit, round two", () => {
    // The coverage audit of languages-countries, golf-countries and high-capitals, and the judges' fixes on them and on
    // the spares wikipedia-languages and populous-islands (Nov 20): language names that cost a life as countries, fair
    // names that found nothing, a choice of islands for a country that is a landmass, and an unsourced figure at #9.
    const puzzleOf = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string, lexicon: Lexicon = lex) => {
      const r = judgeGuess(guess, puzzleOf(id), new Set(), lexicon);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    const entry = (id: string, name: string) => [...puzzleOf(id).answers, ...puzzleOf(id).extras].find((e) => e.name === name);
    it.each([
      // A language's name is the language: free, as "hindi" and "arabic" always were. "english" and "welsh" cost a
      // life as the United Kingdom (#100), "spanish" as Spain; "chinese" handed over China (#5).
      ["languages-countries", "english", "unknown"],
      ["languages-countries", "welsh", "unknown"],
      ["languages-countries", "spanish", "unknown"],
      ["languages-countries", "portuguese", "unknown"],
      ["languages-countries", "japanese", "unknown"],
      ["languages-countries", "dutch", "unknown"],
      ["languages-countries", "italian", "unknown"],
      ["languages-countries", "korean", "unknown"],
      ["languages-countries", "filipino", "unknown"],
      ["languages-countries", "chinese", "unknown"],
      ["languages-countries", "hindi", "unknown"],
      // Demonyms that are no language still name their country, and so do the UK's own names.
      ["languages-countries", "american", "correct United States"],
      ["languages-countries", "nigerian", "correct Nigeria"],
      ["languages-countries", "england", "near United Kingdom"],
      ["languages-countries", "china", "correct China"],
      // India's other name was offered as Honduras (#126) to confirm (coverage audit; shared COUNTRY_FORMS).
      ["languages-countries", "hindustan", "correct India"],
      ["golf-countries", "hindustan", "near India"],
      // The capitals list's spelling: "ulan bator" found nothing while "ulaanbaatar" was #20.
      ["high-capitals", "ulan bator", "near Ulaanbaatar"],
      ["high-capitals", "ulaanbaatar", "near Ulaanbaatar"],
      // What speakers and players call the language: "bisaya" was Bislama (#293), "flemish" only West Flemish.
      ["wikipedia-languages", "bisaya", "correct Cebuano"],
      ["wikipedia-languages", "binisaya", "correct Cebuano"],
      ["wikipedia-languages", "flemish", "correct Dutch"],
      ["wikipedia-languages", "west flemish", "near West Flemish"],
      ["wikipedia-languages", "farsi", "near Persian"],
      ["wikipedia-languages", "filipino", "near Tagalog"],
      ["wikipedia-languages", "castilian", "correct Spanish"],
      ["wikipedia-languages", "espanol", "correct Spanish"],
      ["wikipedia-languages", "español", "correct Spanish"],
      // The Southern Min edition "mainly uses the Taiwanese Hokkien dialect".
      ["wikipedia-languages", "hokkien", "near Southern Min"],
      ["wikipedia-languages", "min nan", "near Southern Min"],
      // Mainland Australia is a landmass the table leaves unranked: free, not Tasmania to confirm.
      ["populous-islands", "australia", "unknown"],
      ["populous-islands", "tasmania", "near Tasmania"],
      ["populous-islands", "zanzibar", "near Unguja"],
      ["populous-islands", "zanzibar island", "near Unguja"],
      // Formosa is Taiwan's historic name: it offered Kinmen and Taiwan to choose from (audit, Dec 11).
      ["populous-islands", "formosa", "correct Taiwan"],
      // "united states" is two generic words to the game; it offers what "usa" offers.
      ["populous-islands", "united states", "choose Long Island | Manhattan Island | Oʻahu | Puerto Rico"],
      ["populous-islands", "usa", "choose Long Island | Manhattan Island | Oʻahu | Puerto Rico"],
      ["populous-islands", "haiti", "correct Hispaniola"],
      ["populous-islands", "mumbai", "near Salsette"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });

    it("languages-countries: no country carries a language's name, and every country form naming a language is listed", () => {
      const forms = TOPICS.find((t) => t.id === "languages-countries")!.notCountryForms!.map(normalize);
      const p = puzzleOf("languages-countries");
      for (const e of [...p.answers, ...p.extras]) for (const a of e.aliases) expect(forms, `${e.name}: ${a}`).not.toContain(normalize(a));
      // A language is one with its own Wikipedia: a demonym added to intent.ts that names one ("Bengali") must be listed.
      const langs = puzzleOf("wikipedia-languages");
      const named = new Set([...langs.answers, ...langs.extras].flatMap((e) => [e.name, ...e.aliases]).map(normalize));
      const languageForms = COUNTRY_FORMS.flatMap((line) => line.slice(1)).filter((f) => named.has(normalize(f)));
      expect(languageForms.length).toBeGreaterThan(50);
      for (const f of languageForms) expect(forms, f).toContain(normalize(f));
    });

    it("languages-countries: a demonym that names a language is no misspelling, so 'russian' is free, not Russia to confirm", () => {
      // Live since the lexicon's retrain (Nov 22): before it, "russian" was a stored slip of Russia, one letter off.
      expect(misspellings("Russia", ["Russian", "Rusia", "Russian Federation"])).toEqual([["rusia", "russia"]]);
      expect(misspellings("Afghanistan", ["Afghan", "Afganistan"])).toEqual([["afganistan", "afghanistan"]]);
      for (const g of ["russian", "german", "indonesian", "turkish", "nepali", "georgian", "somali", "mongolian", "greenlandic"]) {
        expect(read("languages-countries", g), g).toBe("unknown");
      }
      // A misspelling is still corrected, and a country's own name still counts.
      expect(read("languages-countries", "russia")).toBe("near Russia");
      expect(read("languages-countries", "indoneisa")).toBe("correct? Indonesia");
      // Cusco, El Alto and Tok Pisin are known names; "sorani" is no Somali.
      for (const [id, g] of [["high-capitals", "cusco"], ["high-capitals", "el alto"], ["languages-countries", "tok pisin"], ["wikipedia-languages", "sorani"]]) {
        expect(judgeGuess(g, puzzleOf(id), new Set(), lex), g).toMatchObject({ kind: "unknown", known: true });
      }
    });

    it("populous-islands: Salsette shows its cities' 2011 census, not the unsourced 23.7 million that decided #10", () => {
      expect(entry("populous-islands", "Salsette")).toMatchObject({ rank: 13, value: "15,138,692 (2011 census of its cities)" });
      const p = puzzleOf("populous-islands");
      expect(p.answers.slice(8).map((e) => [e.name, e.value])).toEqual([["Borneo", "23,720,000"], ["Hispaniola", "22,278,000"]]);
      expect(entry("populous-islands", "Sri Lanka")).toMatchObject({ rank: 11, value: "22,000,000" });
      expect(entry("populous-islands", "Hispaniola")?.fact?.text).toMatch(/Haiti.*Dominican Republic|Dominican Republic.*Haiti/);
      expect(entry("populous-islands", "Tasmania")?.country).toBeUndefined();
    });

    it("facts that read against their own figure: Canada's club is the oldest in continuous existence, Australia's names no count", () => {
      const canada = entry("golf-countries", "Canada")?.fact?.text;
      expect(canada).toMatch(/in continuous existence/);
      expect(canada).not.toMatch(/still in existence/);
      // Beside its 226 living languages, "only about 100 are still spoken" read as a contradiction.
      expect(entry("languages-countries", "Australia")?.fact?.text).not.toMatch(/\b\d+ (are|languages)\b|still spoken/);
    });

    it("high-capitals: no redirect below the top 10 that names something else ships as the city's name", () => {
      const junkNames = ["Liberation from the Alberoni Occupation", "Immigration to Madrid", "Brasília, Taguatinga", "NCBL", "Technically Beautiful", "Vatican citizenship", "Catholic City", "Cecchignola", "6-resurrection", "Baku Oilfields", "Baku Today"];
      const p = puzzleOf("high-capitals");
      for (const e of [...p.answers, ...p.extras]) for (const a of junkNames) expect(e.aliases, `${e.name}: ${a}`).not.toContain(a);
    });
  });

  describe("lexicon retrain, Nov 22", () => {
    // Retrained with the Nov 20 lists, the lexicon knows coldest-countries' spellings of Kyrgyzstan and Tajikistan, and
    // populous-islands' "Hayti" (Hispaniola), as names of their own. Where one only misspelt such a country's usual name
    // ("Kirghizia", Kyrgyzstan's alias on winter-olympics-countries), it was refused there as a name the list doesn't
    // rank, though the list has the country; old lexicon: Kyrgyzstan to confirm. "tajikistani" lost its slip with the
    // demonyms that name a language. Judged with the committed lexicon, retrained on Nov 22.
    const puzzleOf = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const h = (s: string) => fnv(s).toString(36);
    const learned = lex;
    it("the committed lexicon is the retrained one: it has the lists of countries' other names for a country", () => {
      const pairs = new Set((lex.countryAliases ?? "").split(" "));
      expect(pairs.size).toBe(countryAliases(dir).length);
      expect(pairs).toContain(`${h("kirghizstan")}:${h("kyrgyzstan")}`);
      expect(lex.slips?.split(" ")).toContain(h("kirgizia>kirghizia"));
      // countryAliases(dir) reads every list (6 s under verify's load since Dec 6, when every country list's names joined).
    }, 30_000);
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, puzzleOf(id), new Set(), learned);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      return r.kind === "typo" ? `choose ${r.suggestions.join(" | ")}` : r.kind;
    };
    it.each([
      ["winter-olympics-countries", "kirgizia", "near? Kyrgyzstan"],
      ["winter-olympics-countries", "kirgiz republic", "near? Kyrgyzstan"],
      ["winter-olympics-countries", "tajikistani", "near? Tajikistan"],
      ["winter-olympics-countries", "hayti", "near? Haiti"],
      // A demonym that names a language stays free on languages-countries, one that names none still names its country.
      ["languages-countries", "russian", "unknown"],
      ["languages-countries", "tajikistani", "near Tajikistan"],
      // A misspelt language is still a slip of the language's own name, so of the country called by it here.
      ["winter-olympics-countries", "frrench", "near? France"],
      ["winter-olympics-countries", "portugese", "near? Portugal"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("misspellings: a slip of a country's usual name counts, of other aliases not (one entry's aliases may name two things)", () => {
      expect(misspellings("Kyrgyzstan", ["Kirghizia", "Kirgizia", "Kyrgyz Republic", "Kirgiz Republic", "Kyrgyz"])).toEqual([
        ["kirgizia", "kirghizia"],
        ["kirgiz republic", "kyrgyz republic"],
      ]);
      expect(misspellings("Tajikistan", ["Tajik", "Tajikistani"])).toEqual([["tajikistani", "tajikistan"]]);
      expect(misspellings("Hispaniola", ["Haiti", "Hayti", "Hispanola"])).toEqual([["hayti", "haiti"], ["hispanola", "hispaniola"]]);
      expect(misspellings("Final Fantasy", ["FF7", "FF8", "FFVII", "FFVIII"])).toEqual([]);
      expect(misspellings("French", ["Frrench", "French language"])).toEqual([["frrench", "french"]]);
    });

    // Known with the Nov 20 lists, other lists' names for a country were names of their own on every other list of
    // countries, whose aliases lack them: "Kirghizstan isn't in this ranking", though Kyrgyzstan is (old lexicon:
    // Kyrgyzstan to confirm). Such a name is that country now (`countryAliases`, `sameCountry`), to confirm.
    it.each([
      ["winter-olympics-countries", "kirghizstan", "near? Kyrgyzstan"],
      ["winter-olympics-countries", "tadzhikistan", "near? Tajikistan"],
      ["winter-olympics-countries", "kyrgyz respublikasy", "near? Kyrgyzstan"],
      ["gold-reserves", "eesti vabariik", "near? Estonia"],
      ["golf-countries", "tajik republic", "near? Tajikistan"],
      // Not a language, nor a part of a country, nor a list that isn't of countries.
      ["languages-countries", "russian", "unknown"],
      ["languages-countries", "german", "unknown"],
      ["languages-countries", "english", "unknown"],
      ["wikipedia-languages", "sorani", "unknown"],
      ["golf-countries", "wales", "unknown"],
      ["golf-countries", "uk", "choose England | Scotland"],
      ["high-capitals", "bolivia", "unknown"],
      ["populous-islands", "uk", "correct Great Britain"],
      // A form a slip from another country's name stays as ambiguous as it looks (Fathom's name-it round, e2e).
      ["winter-olympics-countries", "irak", "choose Iran | Iraq"],
    ])("another list's name for a country: %s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("another list's name for a country outside a regional list's region still costs a life there, saying so", () => {
      const r = judgeGuess("nippon", puzzleOf("europe-population"), new Set(), learned);
      expect(r).toMatchObject({ kind: "near", entry: { name: "Japan", elsewhere: true } });
    });

    // A name with words that only say what kind of thing it is, or where, known with the Nov 20 lists ("Singapore
    // Island" on populous-islands, "Google Inc." on brands), was a name of its own, so the leading name in it no
    // longer read (old lexicon: Singapore, Alphabet to confirm). It reads again, to confirm; "city" and other words
    // still make another place or thing.
    it.each([
      ["winter-olympics-countries", "singapore island", "near? Singapore"],
      ["winter-olympics-countries", "malta island", "near? Malta"],
      ["winter-olympics-countries", "aland islands", "near? Aland"],
      ["winter-olympics-countries", "wallis and futuna islands", "near? Wallis and Futuna"],
      ["winter-olympics-countries", "estonian republic", "near? Estonia"],
      ["market-cap-peak", "google inc", "correct? Alphabet"],
      ["market-cap-peak", "google llc", "correct? Alphabet"],
      ["market-cap-peak", "visa inc.", "near? Visa"],
      ["car-makers", "mercedes-benz ag", "near? Mercedes-Benz"],
      ["animated-films", "mario movies", "correct? The Super Mario Bros. Movie"],
      ["europe-cities", "Quito, Ecuador", "near? Quito"],
      ["winter-olympics-countries", "são tomé island", "near? Sao Tome and Principe"],
      ["us-box-office", "the dark knight trilogy", "near? The Dark Knight"],
      ["winter-olympics-countries", "mexico city", "unknown"],
      ["countries-gdp", "saudi aramco", "unknown"],
      // A place in another country is not the country; an island named after an alias may be another island.
      ["winter-olympics-countries", "Georgia, United States", "unknown"],
      ["winter-olympics-countries", "CA, USA", "unknown"],
      ["winter-olympics-countries", "wales island", "unknown"],
      ["winter-olympics-countries", "guinea island", "unknown"],
      ["us-states-population", "ms corp", "unknown"],
      ["high-capitals", "victoria island", "unknown"],
      ["elements-crust", "copper island", "unknown"],
      ["brands", "samsung republic", "unknown"],
      ["animated-films", "Rio, Brazil", "unknown"],
    ])("a name and what kind of thing it is: %s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("missed guesses, Nov 26", () => {
    // Players' misses on Nov 26's daily, dog-breeds, judged with the committed lexicon. "wiener" found nothing though
    // "wiener dog" is the Dachshund (#5): the matcher reads a word typed alone as part of a name, never of an alias. And
    // "chiwawa", the way Chihuahua sounds, is four edits from it, past any slip. "known": a real name the list leaves out.
    const read = (guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, "dog-breeds.json"), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    it.each([
      ["wiener", "correct Dachshund"],
      ["weiner", "correct Dachshund"],
      ["chiwawa", "near Chihuahua"],
      ["chiwawas", "near Chihuahua"],
      ["chiwauwa", "near Chihuahua"],
      ["chihuahau", "near Chihuahua"],
      // Right as they were: the AKC registers no pit bulls or doodles (free, and real names), "terrier" asks which, and
      // "french terrier" is no breed.
      ["pitbull", "known"],
      ["labradoodle", "known"],
      ["terrier", "vague"],
      ["french terrier", "unknown"],
      // The full nickname still lands; the sausage is still no dog.
      ["wiener dog", "correct Dachshund"],
      ["sausage", "unknown"],
    ])("dog-breeds: %s -> %s", (guess, want) => {
      expect(read(guess)).toBe(want);
    });
  });

  describe("Dec 5 candidates (week of Dec 14-20)", () => {
    // What players type on the new lists, judged with the committed lexicon. "known": a real name the list leaves out.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      return [...p.answers, ...p.extras].find((e) => e.name === name);
    };
    it.each([
      // The usual short forms; Japan is the near miss (#11, 172 km behind France).
      ["rail-countries", "usa", "correct United States"],
      ["rail-countries", "america", "correct United States"],
      ["rail-countries", "uk", "near United Kingdom"],
      ["rail-countries", "japan", "near Japan"],
      // A territory is no country here: free.
      ["rail-countries", "hong kong", "known"],
      // Tokyo's 23 wards are one city; a ward or a region is free, a famous smaller city the near miss it is.
      ["japan-cities", "tokyo", "correct Tokyo"],
      ["japan-cities", "shinjuku", "known"],
      ["japan-cities", "kyushu", "known"],
      ["japan-cities", "hakata", "correct Fukuoka"],
      ["japan-cities", "hiroshima", "near Hiroshima"],
      ["japan-cities", "kioto", "correct Kyoto"],
      // A palace and a street among the redirects.
      ["japan-cities", "naniwanomiya", "unknown"],
      ["japan-cities", "imadegawa", "unknown"],
      // The usual names, the Bayer names in Latin letters and the nicknames; planets and Proxima are free.
      ["brightest-stars", "rigil kentaurus", "correct Alpha Centauri"],
      ["brightest-stars", "alpha canis majoris", "correct Sirius"],
      ["brightest-stars", "dog star", "correct Sirius"],
      ["brightest-stars", "beta orionis", "correct Rigel"],
      ["brightest-stars", "north star", "near Polaris"],
      ["brightest-stars", "venus", "known"],
      // "Α Lyrae" (a Greek capital) normalized to "lyrae": no constellation's genitive alone names a star.
      ["brightest-stars", "lyrae", "unknown"],
      ["brightest-stars", "orionis", "unknown"],
      // Long titles as people say them; a famous song with a rank elsewhere is the near miss that shows it.
      ["christmas-songs", "let it snow", "correct Let It Snow! Let It Snow! Let It Snow!"],
      ["christmas-songs", "all i want for christmas", "correct All I Want for Christmas Is You"],
      ["christmas-songs", "rocking around the christmas tree", "correct Rockin' Around the Christmas Tree"],
      ["christmas-songs", "most wonderful time of the year", "correct It's the Most Wonderful Time of the Year"],
      ["christmas-songs", "white christmas", "near White Christmas"],
      ["christmas-songs", "santa claus is coming to town", "near Santa Claus Is Comin' to Town"],
      ["christmas-songs", "happy xmas war is over", "near Happy Xmas"],
      // The songwriter among the redirects is gone. (A top-10 singer names the song since the week's audit, Dec 6, as on
      // concert-tours: "mariah carey" is All I Want for Christmas Is You, below.)
      ["christmas-songs", "joseph carleton beal", "unknown"],
      // Surnames and nicknames; "ronaldo" offers both Ronaldos; the hand-added names below #10 (no redirects there).
      ["international-goals", "cr7", "correct Cristiano Ronaldo"],
      ["international-goals", "ronaldo", "choose Cristiano Ronaldo | Ronaldo"],
      ["international-goals", "puskas", "correct Ferenc Puskás"],
      ["international-goals", "kane", "correct Harry Kane"],
      ["international-goals", "lewy", "correct Robert Lewandowski"],
      ["international-goals", "r9", "near Ronaldo"],
      ["international-goals", "pele", "near Pelé"],
      ["international-goals", "zlatan", "near Zlatan Ibrahimović"],
      ["international-goals", "henry", "near Thierry Henry"],
      ["international-goals", "chicharito", "near Javier Hernández"],
      // Under 50, a country's top scorer still shows his goals; a famous name with no figure is free.
      ["international-goals", "gareth bale", "near Gareth Bale"],
      ["international-goals", "zidane", "known"],
      ["international-goals", "david beckham", "known"],
      // Kane's wife and Daei's sportswear company among the redirects.
      ["international-goals", "katie goodland", "unknown"],
      ["international-goals", "daei sport", "unknown"],
      // Countries as people type them; the Andes are the near misses; a peak or a territory is free.
      ["peak-countries", "tadjikistan", "correct Tajikistan"],
      ["peak-countries", "kirghizstan", "correct Kyrgyzstan"],
      ["peak-countries", "prc", "correct China"],
      ["peak-countries", "chile", "near Chile"],
      ["peak-countries", "usa", "near United States"],
      ["peak-countries", "drc", "near Democratic Republic of the Congo"],
      ["peak-countries", "congo", "choose Democratic Republic of the Congo | Republic of the Congo"],
      ["peak-countries", "east timor", "near Timor-Leste"],
      ["peak-countries", "everest", "known"],
      ["peak-countries", "tibet", "known"],
      ["peak-countries", "greenland", "known"],
      // The list judges' fixes (Dec 6). Xmas for Christmas; how people misremember Sia's title and the Christmas Song's.
      ["christmas-songs", "all i want for xmas", "correct All I Want for Christmas Is You"],
      ["christmas-songs", "all i want for xmas is you", "correct All I Want for Christmas Is You"],
      ["christmas-songs", "rockin around the xmas tree", "correct Rockin' Around the Christmas Tree"],
      ["christmas-songs", "its beginning to look a lot like xmas", "correct It's Beginning to Look a Lot Like Christmas"],
      ["christmas-songs", "underneath the christmas tree", "correct Underneath the Tree"],
      ["christmas-songs", "chestnuts roasting on an open fire", "near The Christmas Song"],
      ["christmas-songs", "white xmas", "near White Christmas"],
      // "Christmas Eve" alone is no name of the Trans-Siberian Orchestra's song: never a life at once, only a choice to
      // confirm (other songs share the title); its other half still names it.
      ["christmas-songs", "christmas eve", "near? Christmas Eve/Sarajevo 12/24"],
      ["christmas-songs", "sarajevo 12/24", "near Christmas Eve/Sarajevo 12/24"],
      // Metro employment areas among the redirects; the prefecture's capital is in the note on Okinawa City.
      ["japan-cities", "kobe mea", "correct? Kobe"],
      // A constellation's name is no star: its Flamsteed-numbered redirects ("16 Boötes") are gone. The Bayer names stay.
      // Since constellations (Dec 25) the lexicon knows the names: free known names, still no star.
      ["brightest-stars", "bootes", "known"],
      ["brightest-stars", "boötes", "known"],
      ["brightest-stars", "bootis", "unknown"],
      ["brightest-stars", "auriga", "known"],
      ["brightest-stars", "alpha bootis", "correct Arcturus"],
      ["brightest-stars", "alpha aurigae", "correct Capella"],
      // A match redirect is no name of Messi; a city or a first name alone is no one's surname alias, only a choice.
      ["international-goals", "argentina v benin", "unknown"],
      ["international-goals", "glasgow", "near? Omari Glasgow"],
      ["international-goals", "charles", "near? Ricky Charles"],
      ["international-goals", "supermokh", "correct Mokhtar Dahari"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("Dec 6 judges: no junk redirect ships, and misses name their peak or say what the place is", () => {
      const junk: [string, string, string][] = [
        ["peak-countries", "Bhutan", "Bhutan, demography"],
        ["peak-countries", "Afghanistan", "Afghanistan-Central Asia"],
        ["peak-countries", "Argentina", "Argentina.gob.ar"],
        ["japan-cities", "Sapporo", "Sapporo MEA"],
        ["japan-cities", "Kobe", "Kobe MEA"],
        ["brightest-stars", "Arcturus", "16 Boötes"],
        ["brightest-stars", "Capella", "13 Aurigae"],
        ["international-goals", "Lionel Messi", "El Último Tango"],
        ["christmas-songs", "Christmas Eve/Sarajevo 12/24", "Christmas Eve"],
      ];
      for (const [id, name, alias] of junk) expect(entry(id, name)?.aliases, `${id}: ${alias}`).not.toContain(alias);
      expect(entry("peak-countries", "Taiwan")?.value).toBe("3,952 m (Yu Shan)");
      expect(entry("japan-cities", "Okinawa")?.value).toMatch(/\(Okinawa City; the prefecture's capital is Naha\)$/);
    });
    it("brightest-stars: Proxima Centauri (too faint to see) is free, never Alpha Centauri in the box", () => {
      // "known" once the lexicon is retrained with scripts/known/brightest-stars.json; "unknown" before.
      expect(read("brightest-stars", "proxima centauri")).toMatch(/^(known|unknown)$/);
    });
    it("christmas-songs: a Christmas song with no figure anywhere is free, never another song in the box", () => {
      // "known" once the lexicon is retrained with scripts/known/christmas-songs.json; "unknown" before.
      for (const g of ["jingle bells", "silent night", "deck the halls"]) expect(read("christmas-songs", g), g).toMatch(/^(known|unknown)$/);
    });
    it("christmas-songs: every answer outside the ten shows a rank or figure from its source", () => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "christmas-songs.json"), "utf8"));
      expect(p.extras.filter((e) => !e.value).map((e) => e.name)).toEqual([]);
    });
    it("rail-countries: a country with no railway says so, not a bare rank", () => {
      expect(entry("rail-countries", "Kuwait")?.value).toBe("none, it never had a railway");
      expect(entry("rail-countries", "Iceland")?.value).toBe("none in use, its railways closed");
    });
    it("peak-countries: a height reads like every other list's, with its peak (the table writes \"8849 m\")", () => {
      expect(entry("peak-countries", "Nepal")?.value).toBe("8,849 m (Mount Everest)");
      expect(entry("peak-countries", "Chile")?.value).toBe("6,893 m (Ojos del Salado)");
      expect(entry("peak-countries", "Maldives")?.value).toBe("5 m");
    });
  });

  describe("Dec 6 candidates", () => {
    // What players type on the new lists. "known|unknown": a real name the list leaves out, known once the lexicon is
    // retrained with the list's scripts/known file.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      return [...p.answers, ...p.extras].find((e) => e.name === name);
    };
    it.each([
      // The usual short forms; India (#11) and Italy (#12) are the near misses.
      ["countries-exports", "usa", "correct United States"],
      ["countries-exports", "uk", "correct United Kingdom"],
      ["countries-exports", "holland", "correct Netherlands"],
      ["countries-exports", "korea", "correct South Korea"],
      ["countries-exports", "india", "near India"],
      ["countries-exports", "italy", "near Italy"],
      // Rows that join sites go by the one players name; the Parthenon is on the Acropolis.
      ["monuments", "colosseum", "correct Colosseum"],
      ["monuments", "coliseum", "correct Colosseum"],
      ["monuments", "roman forum", "correct Colosseum"],
      // Famous sites the table leaves out rank by their own articles' yearly figures (judge, Dec 6): Notre-Dame is #2.
      ["monuments", "notre dame", "correct Notre-Dame de Paris"],
      ["monuments", "great wall", "correct Great Wall of China"],
      ["monuments", "summer palace", "correct Summer Palace"],
      ["monuments", "hagia sophia", "near Hagia Sophia"],
      ["monuments", "leaning tower of pisa", "near Leaning Tower of Pisa"],
      ["monuments", "versailles", "correct Palace of Versailles"],
      ["monuments", "st peters", "correct St. Peter's Basilica"],
      ["monuments", "taj", "correct Taj Mahal"],
      ["monuments", "statue of liberty", "near Statue of Liberty"],
      ["monuments", "sagrada familia", "near Sagrada Família"],
      // "lincoln" alone was a confirm (judge, Dec 11): on this list it is the memorial.
      ["monuments", "lincoln", "correct Lincoln Memorial"],
      ["monuments", "kremlin", "near Moscow Kremlin"],
      // Exchanges by their letters, their street and their owner's name.
      ["stock-exchanges", "nyse", "correct New York Stock Exchange"],
      ["stock-exchanges", "wall street", "correct New York Stock Exchange"],
      ["stock-exchanges", "jpx", "correct Tokyo Stock Exchange"],
      ["stock-exchanges", "hkex", "correct Hong Kong Stock Exchange"],
      ["stock-exchanges", "bse", "correct Bombay Stock Exchange"],
      ["stock-exchanges", "nse", "correct National Stock Exchange of India"],
      ["stock-exchanges", "borsa italiana", "correct Euronext"],
      ["stock-exchanges", "deutsche borse", "near Frankfurt Stock Exchange"],
      ["stock-exchanges", "lse", "near London Stock Exchange"],
      // A country offers its exchanges; a quote service and a chairwoman are no names of these.
      ["stock-exchanges", "china", "choose Shanghai Stock Exchange | Shenzhen Stock Exchange"],
      ["stock-exchanges", "usa", "choose Nasdaq | New York Stock Exchange"],
      ["stock-exchanges", "level 2", "unknown"],
      ["stock-exchanges", "sharon bowen", "unknown"],
      // A city or country with two of them offers both, one with one is that exchange, a misspelt city too (list judge,
      // Dec 6: "mumbai", "nyc", "united states", "paris" and "shenzen" found nothing, "india" only the NSE).
      ["stock-exchanges", "india", "choose Bombay Stock Exchange | National Stock Exchange of India"],
      ["stock-exchanges", "mumbai", "choose Bombay Stock Exchange | National Stock Exchange of India"],
      ["stock-exchanges", "united states", "choose Nasdaq | New York Stock Exchange"],
      ["stock-exchanges", "nyc", "choose Nasdaq | New York Stock Exchange"],
      ["stock-exchanges", "new york city", "choose Nasdaq | New York Stock Exchange"],
      ["stock-exchanges", "taipei", "correct Taiwan Stock Exchange"],
      ["stock-exchanges", "paris", "correct Euronext"],
      ["stock-exchanges", "italy", "correct Euronext"],
      ["stock-exchanges", "amsterdam", "correct Euronext"],
      ["stock-exchanges", "shenzen", "correct? Shenzhen Stock Exchange"],
      ["stock-exchanges", "shangai", "correct? Shanghai Stock Exchange"],
      ["stock-exchanges", "toyko", "correct? Tokyo Stock Exchange"],
      ["stock-exchanges", "stockholm", "near Nasdaq Nordic and Baltic Exchanges"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it.each([
      // Territories are no countries here; landmarks and exchanges the pages don't rank are free.
      ["countries-exports", "hong kong"],
      ["countries-exports", "macau"],
      // The Acropolis's figure was a trivia page's, not a count: no figure, so free (judge, Dec 6). A pilgrim estimate is
      // no visitor count.
      ["monuments", "acropolis"],
      ["monuments", "parthenon"],
      ["monuments", "basilica of guadalupe"],
      ["monuments", "big ben"],
      ["monuments", "stonehenge"],
      // A restaurant in the Eiffel Tower and Taipei's museum: no names of these (they were redirects).
      ["monuments", "jules verne"],
      ["monuments", "national palace museum"],
      ["stock-exchanges", "singapore exchange"],
      ["stock-exchanges", "moscow exchange"],
    ])("%s: %s is free", (id, guess) => {
      expect(read(id, guess)).toMatch(/^(known|unknown)$/);
    });
    it("monuments: every figure says its year, and what a joined row counts", () => {
      expect(entry("monuments", "Colosseum")?.value).toBe("7,650,519 (in 2018, with the Roman Forum and the Palatine Hill)");
      expect(entry("monuments", "Forbidden City")?.value).toBe("17,000,000 (in 2018, at least)");
      // An article's figure shows as the article gives it, though it ranks just below an "about" one; an average says so.
      expect(entry("monuments", "Great Wall of China")?.value).toBe("10,000,000 (nearly, at Badaling in 2018)");
      expect(entry("monuments", "Hagia Sophia")?.value).toBe("6,250,000 (a year, averaged over 2020 to 2024)");
      expect(entry("monuments", "Acropolis")).toBeUndefined();
      // The table's round "7,000,000 (2017)" gave way to the tower's article (judge, Dec 11): still #9.
      expect(entry("monuments", "Eiffel Tower")?.value).toBe("6,910,000 (in 2015)");
      expect(entry("monuments", "Eiffel Tower")?.rank).toBe(9);
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "monuments.json"), "utf8"));
      // Buckingham Palace's count is for a year to March (the week's audit, Dec 11).
      const dated = /\((in 20\d\d\b|in the year to [A-Z][a-z]+ 20\d\d\)|a year\b|nearly, at Badaling in 2018\))/;
      expect([...p.answers, ...p.extras].filter((e) => !dated.test(e.value ?? "")).map((e) => e.name)).toEqual([]);
    });
  });

  describe("the week's audit, Dec 6", () => {
    // What players type on the week's lists (japan-cities, nuclear-countries, populous-islands, wikipedia-languages,
    // countries-exports, peak-countries, christmas-songs), with the lexicon retrained.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      return r.kind === "unknown" && r.known ? "known" : r.kind;
    };
    it.each([
      // Tokyo's old name; famous towns, resorts and districts are no cities, never corrected into one ("hakuba" offered
      // Fukuoka by its alias Hakata, "hakone" Hikone, "yakushima" Yasu, "umeda" Ueda, "niseko" Nikkō or Nishio).
      ["japan-cities", "edo", "correct Tokyo"],
      ["japan-cities", "hakuba", "known"],
      ["japan-cities", "hakone", "known"],
      ["japan-cities", "yakushima", "known"],
      ["japan-cities", "umeda", "known"],
      ["japan-cities", "niseko", "known"],
      ["japan-cities", "miyajima", "known"],
      // The singer names the song, as on concert-tours (each top-10 singer was no answer).
      ["christmas-songs", "mariah carey", "correct All I Want for Christmas Is You"],
      ["christmas-songs", "mariah", "correct All I Want for Christmas Is You"],
      ["christmas-songs", "wham", "correct Last Christmas"],
      ["christmas-songs", "brenda lee", "correct Rockin' Around the Christmas Tree"],
      ["christmas-songs", "buble", "correct It's Beginning to Look a Lot Like Christmas"],
      ["christmas-songs", "sia", "correct Snowman"],
      ["christmas-songs", "andy williams", "correct It's the Most Wonderful Time of the Year"],
      // A language's own name and other common names ("masri" offered Māori, #190).
      ["wikipedia-languages", "masri", "near Egyptian Arabic"],
      // A demonym is no alias of a language without a Wikipedia of that name (it would be one on languages-countries
      // too, test above): "egyptian" reaches Egyptian Arabic by its word, to confirm.
      ["wikipedia-languages", "egyptian", "near? Egyptian Arabic"],
      ["wikipedia-languages", "svenska", "correct Swedish"],
      ["wikipedia-languages", "nederlands", "correct Dutch"],
      ["wikipedia-languages", "polski", "correct Polish"],
      ["wikipedia-languages", "slovenian", "near Slovene"],
      ["wikipedia-languages", "bahasa indonesia", "near Indonesian"],
      ["wikipedia-languages", "bokmal", "near Norwegian"],
      ["wikipedia-languages", "hindhi", "near Hindi"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("Dec 11 candidates (week of Dec 21-27)", () => {
    // What players type on the new lists. "known|unknown": a real name the list leaves out, known once the lexicon is
    // retrained with the list's scripts/known file.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => {
      const p: Puzzle = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
      return [...p.answers, ...p.extras].find((e) => e.name === name);
    };
    it.each([
      // The 13 original states by their short forms; New York (#11), North Carolina and Rhode Island are the near misses.
      ["first-states", "mass", "correct Massachusetts"],
      ["first-states", "penn", "correct Pennsylvania"],
      ["first-states", "nh", "correct New Hampshire"],
      ["first-states", "new york", "near New York"],
      ["first-states", "rhode island", "near Rhode Island"],
      ["first-states", "carolina", "choose North Carolina | South Carolina"],
      // A state's direction shortened, as people write it on forms (intent.ts STATE_FORMS; judge, Dec 11).
      ["first-states", "s carolina", "correct South Carolina"],
      ["first-states", "s. carolina", "correct South Carolina"],
      ["first-states", "n carolina", "near North Carolina"],
      ["first-states", "n. carolina", "near North Carolina"],
      ["first-states", "w virginia", "near West Virginia"],
      ["first-states", "n dakota", "near North Dakota"],
      ["first-states", "s. dakota", "near South Dakota"],
      // Die Hard ranks by the gross the page's franchise table gives it, so "die hard" asks which one; Elf is #11.
      ["christmas-films", "die hard", "choose Die Hard | Die Hard 2"],
      ["christmas-films", "the grinch", "correct The Grinch"],
      ["christmas-films", "the grinch who stole christmas", "correct How the Grinch Stole Christmas"],
      ["christmas-films", "home alone 2", "correct Home Alone 2: Lost in New York"],
      ["christmas-films", "chipmunks", "correct Alvin and the Chipmunks"],
      ["christmas-films", "elf", "near Elf"],
      ["christmas-films", "christmas vacation", "near National Lampoon's Christmas Vacation"],
      // The 2000 film by its star (judge, Dec 11); a misspelling of The Santa Clause; the remake says its year.
      ["christmas-films", "jim carrey grinch", "correct How the Grinch Stole Christmas"],
      ["christmas-films", "the grinch jim carrey", "correct How the Grinch Stole Christmas"],
      ["christmas-films", "the santa claus", "near The Santa Clause"],
      ["christmas-films", "miracle on 34th street", "near Miracle on 34th Street (1994)"],
      // Ports go by their city, Dubai's by the emirate's name; Rotterdam (#11) is the near miss.
      ["container-ports", "dubai", "correct Jebel Ali"],
      ["container-ports", "ningbo", "correct Ningbo-Zhoushan"],
      ["container-ports", "canton", "correct Guangzhou"],
      ["container-ports", "pusan", "correct Busan"],
      ["container-ports", "port of shanghai", "correct Shanghai"],
      ["container-ports", "rotterdam", "near Rotterdam"],
      ["container-ports", "new york", "near New York and New Jersey"],
      ["container-ports", "mumbai", "near Jawaharlal Nehru Port"],
      // The UK (#11) is the trap below Italy; England and Scotland are part of it. Turkey counts its European part only.
      ["europe-area", "uk", "near United Kingdom"],
      ["europe-area", "england", "near United Kingdom"],
      ["europe-area", "turkey", "near Turkey"],
      ["europe-area", "holland", "near Netherlands"],
      // Short forms of the top 10; Russia (#11) is the trap.
      ["immigrant-countries", "usa", "correct United States"],
      ["immigrant-countries", "england", "correct United Kingdom"],
      ["immigrant-countries", "saudi", "correct Saudi Arabia"],
      ["immigrant-countries", "emirates", "correct United Arab Emirates"],
      ["immigrant-countries", "russia", "correct Russia"],
      ["immigrant-countries", "turkey", "near Turkey"],
      ["immigrant-countries", "egypt", "near Egypt"],
      // Company short forms; Bayer (#11) is the trap. "merck" goes in the box to confirm (Merck KGaA is an answer too).
      ["pharma-companies", "j&j", "correct Johnson & Johnson"],
      ["pharma-companies", "johnson and johnson", "correct Johnson & Johnson"],
      ["pharma-companies", "msd", "correct Merck & Co."],
      ["pharma-companies", "merck", "correct? Merck & Co."],
      ["pharma-companies", "lilly", "correct Eli Lilly"],
      ["pharma-companies", "astra zeneca", "correct AstraZeneca"],
      // Both at one exchange rate, Bayer (€45.6 billion) is #10 and Sanofi (€43.62 billion) #11 (list judge, Dec 11).
      ["pharma-companies", "bayer", "correct Bayer"],
      ["pharma-companies", "sanofi", "near Sanofi"],
      ["pharma-companies", "janssen", "correct Johnson & Johnson"],
      ["pharma-companies", "glaxo", "near GSK"],
      // Every ranked port as "Port of <name>"; the short forms the judge typed (Dec 11).
      ["container-ports", "port of shanghai", "correct Shanghai"],
      ["container-ports", "port of rotterdam", "near Rotterdam"],
      ["container-ports", "port of long beach", "near Long Beach"],
      ["container-ports", "la", "near Los Angeles"],
      ["container-ports", "hk", "near Hong Kong"],
      ["container-ports", "tientsin", "correct Tianjin"],
      // South Carolina (#11) is the trap; a Great Lakes state is an answer outside the top 10, as the prompt says.
      ["us-coastline", "mass", "correct Massachusetts"],
      ["us-coastline", "south carolina", "near South Carolina"],
      ["us-coastline", "carolina", "choose North Carolina | South Carolina"],
      ["us-coastline", "michigan", "near Michigan"],
      // Surnames shared by two presidents read as the one in the top 10, to confirm; a pair outside it asks which.
      ["oldest-presidents", "trump", "correct Donald Trump"],
      ["oldest-presidents", "ike", "correct Dwight D. Eisenhower"],
      ["oldest-presidents", "bush sr", "correct George H. W. Bush"],
      ["oldest-presidents", "bush", "correct? George H. W. Bush"],
      ["oldest-presidents", "adams", "correct? John Adams"],
      ["oldest-presidents", "jfk", "near John F. Kennedy"],
      ["oldest-presidents", "johnson", "choose Andrew Johnson | Lyndon B. Johnson"],
      // Symbols and other spellings; magnesium (#11) and iron (#12) are the near misses; a trace element is an answer.
      ["body-elements", "na", "correct Sodium"],
      ["body-elements", "cl", "correct Chlorine"],
      ["body-elements", "sulphur", "correct Sulfur"],
      ["body-elements", "magnesium", "near Magnesium"],
      ["body-elements", "fe", "near Iron"],
      ["body-elements", "gold", "near Gold"],
      ["body-elements", "helium", "near Helium"],
      // A county by its own short name, a borough by its county's; a name two states share asks which, the famous one
      // first to confirm.
      ["us-counties", "los angeles", "correct Los Angeles County"],
      ["us-counties", "cook", "correct Cook County"],
      ["us-counties", "brooklyn", "correct Kings County"],
      ["us-counties", "miami", "correct? Miami-Dade County"],
      ["us-counties", "orange county", "correct? Orange County, California"],
      ["us-counties", "clark", "near Clark County"],
      ["us-counties", "manhattan", "near New York County"],
      ["us-counties", "montgomery", "choose Montgomery County, Maryland | Montgomery County, Pennsylvania | Montgomery County, Texas"],
      // German names and spellings without umlauts; the bracketed German names the table gives ranks 11+.
      ["germany-cities", "munchen", "correct Munich"],
      ["germany-cities", "koln", "correct Cologne"],
      ["germany-cities", "frankfurt am main", "correct Frankfurt"],
      ["germany-cities", "duesseldorf", "correct Düsseldorf"],
      ["germany-cities", "hannover", "near Hanover"],
      ["germany-cities", "nurnberg", "near Nuremberg"],
      ["germany-cities", "brunswick", "near Braunschweig"],
      ["germany-cities", "freiburg", "near Freiburg im Breisgau"],
      ["germany-cities", "gladbach", "choose Bergisch Gladbach | Mönchengladbach"],
      // The UN's formal names, now aliases of the names the other country lists use.
      ["immigrant-countries", "syrian arab republic", "near Syria"],
      ["immigrant-countries", "czechia", "near Czech Republic"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it.each([
      // DC and the territories never joined as states; a colony's city is no state.
      ["first-states", "dc"],
      ["first-states", "puerto rico"],
      ["first-states", "boston"],
      // Christmas films the ranking leaves out: free, never another film in the box.
      ["christmas-films", "its a wonderful life"],
      ["christmas-films", "klaus"],
      ["christmas-films", "home alone 3"],
      ["christmas-films", "a christmas story"],
      ["christmas-films", "the muppet christmas carol"],
      // The Muppets' Carol in other words, and sequels or films that are no Christmas film, never the one in the ranking
      // (judge, Dec 11: "christmas carol muppets" put A Christmas Carol in the box).
      ["christmas-films", "christmas carol muppets"],
      ["christmas-films", "alvin and the chipmunks the squeakquel"],
      ["christmas-films", "alvin and the chipmunks chipwrecked"],
      ["christmas-films", "live free or die hard"],
      // A country is no port (6 of the 10 are in China: typing it must not hand them out); a port with no figure is free.
      ["container-ports", "china"],
      ["container-ports", "felixstowe"],
      ["container-ports", "kuala lumpur"],
      // Greenland (North America, but Danish and on the page), Kosovo and the dependencies have no rank: free.
      ["europe-area", "greenland"],
      ["europe-area", "kosovo"],
      ["europe-area", "faroe islands"],
      // Norway's area takes in Svalbard and Jan Mayen: the territory is no second answer.
      ["europe-area", "svalbard"],
      ["europe-area", "jan mayen"],
      // A territory is no country; a city is no country.
      ["immigrant-countries", "hong kong"],
      ["immigrant-countries", "dubai"],
      // The UN's Caribbean total is a region, not a country.
      ["immigrant-countries", "caribbean"],
      // Famous drug makers under the $10 billion line; a unit sold off is no longer its parent.
      ["pharma-companies", "moderna"],
      ["pharma-companies", "biontech"],
      // India's largest drug maker put Sinopharm (#2) in the box.
      ["pharma-companies", "sun pharma"],
      ["pharma-companies", "sandoz"],
      // Famous Americans who never were president.
      ["oldest-presidents", "hillary clinton"],
      ["oldest-presidents", "ben franklin"],
      // Famous towns under 100,000, states, regions and rivers: free. "ruhr" and "rhein" read as Mülheim an der Ruhr and
      // Ludwigshafen am Rhein to confirm until the cities took their articles' short names.
      ["germany-cities", "rothenburg"],
      ["germany-cities", "neuschwanstein"],
      ["germany-cities", "bavaria"],
      ["germany-cities", "saxony"],
      ["germany-cities", "frankfurt oder"],
      ["germany-cities", "ruhr"],
      ["germany-cities", "rhein"],
      ["germany-cities", "vienna"],
      // Compounds and elements not in the body's table.
      ["body-elements", "water"],
      ["body-elements", "salt"],
      ["body-elements", "plutonium"],
      // The county seats are cities, not counties; a county under the top 100's line.
      ["us-counties", "chicago"],
      ["us-counties", "houston"],
      ["us-counties", "las vegas"],
      ["us-counties", "washington"],
    ])("%s: %s is free", (id, guess) => {
      expect(read(id, guess)).toMatch(/^(known|unknown)$/);
    });
    it("europe-area: a country outside Europe costs a life and says so; a transcontinental one shows its European part", () => {
      expect(entry("europe-area", "Canada")?.elsewhere).toBe(true);
      expect(entry("europe-area", "Egypt")?.elsewhere).toBe(true);
      expect(entry("europe-area", "Kazakhstan")?.value).toBe("148,000 km²");
    });
    it("oldest-presidents: every president once, by his age to the day", () => {
      expect(entry("oldest-presidents", "Donald Trump")?.value).toBe("78 years, 220 days");
      expect(entry("oldest-presidents", "John Adams")?.rank).toBe(10);
      expect(entry("oldest-presidents", "Gerald Ford")?.value).toBe("61 years, 26 days");
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "oldest-presidents.json"), "utf8"));
      expect(p.answers.length + p.extras.length).toBe(45);
    });
    it("container-ports: millions of TEU, as the press writes them, for the 2023 figures too", () => {
      expect(entry("container-ports", "Shanghai")?.value).toBe("51.5 million TEU");
      expect(entry("container-ports", "Port Klang")?.value).toBe("14.6 million TEU");
      expect(entry("container-ports", "Jeddah")?.value).toBe("5.6 million TEU (2023)");
    });
    it("body-elements: every row of the table, the traces whose figure lost its exponent included", () => {
      expect(entry("body-elements", "Chlorine")?.value).toBe("0.095 kg");
      expect(entry("body-elements", "Magnesium")?.rank).toBe(11);
      expect(entry("body-elements", "Gold")?.value).toBe("a trace, under a milligram");
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "body-elements.json"), "utf8"));
      expect(p.answers.length + p.extras.length).toBe(65);
    });
    it("immigrant-countries: the UN's 2024 figures, not the rows edited on the page", () => {
      // List judge, Dec 11: nine rows had been edited away from the UN dataset the column cites, and their share column
      // with them (France's 12,986,757 at 18.80% implies France's own 69 million), so only the dataset shows it.
      expect(entry("immigrant-countries", "France")?.value).toBe("9,186,757");
      expect(entry("immigrant-countries", "Germany")?.value).toBe("16,750,084");
      expect(entry("immigrant-countries", "Egypt")?.value).toBe("1,139,820");
      expect(entry("immigrant-countries", "Russia")?.rank).toBe(10);
    });
    it("germany-cities: every city on its article's end-of-2025 figure, not the table's 2021 estimates", () => {
      // List judge, Dec 11: on the table's 2021 figures Essen was #10; by 2025 Bremen has passed it.
      expect(entry("germany-cities", "Bremen")?.rank).toBe(10);
      expect(entry("germany-cities", "Bremen")?.value).toBe("588,413");
      expect(entry("germany-cities", "Essen")?.value).toBe("573,618");
      expect(entry("germany-cities", "Stuttgart")?.rank).toBe(8);
    });
    it("us-coastline: every state shows its coast, or says it has none", () => {
      expect(entry("us-coastline", "Alaska")?.value).toBe("6,640 mi (10,690 km)");
      expect(entry("us-coastline", "Michigan")?.value).toBe("Great Lakes shore only");
      expect(entry("us-coastline", "Kansas")?.value).toBe("no coastline");
      expect(entry("us-coastline", "Puerto Rico")).toBeUndefined();
    });
    it("first-states: a state shows the date it joined, not its place in line", () => {
      expect(entry("first-states", "Delaware")?.value).toBe("December 7, 1787");
      expect(entry("first-states", "Hawaii")?.value).toBe("August 21, 1959");
      const p: Puzzle = JSON.parse(readFileSync(join(dir, "first-states.json"), "utf8"));
      expect([...p.answers, ...p.extras].filter((e) => !/^[A-Z][a-z]+ \d{1,2}, \d{4}$/.test(e.value ?? "")).map((e) => e.name)).toEqual([]);
    });
  });

  describe("the week's audit, Dec 11", () => {
    // Blind casual and fan guesses on the Dec 21-27 lists through the real matcher: fair guesses the data didn't take.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it.each([
      // State nicknames, every state's (intent.ts STATE_NICKNAMES): "first state", "garden state" found nothing.
      ["first-states", "first state", "correct Delaware"],
      ["first-states", "the first state", "correct Delaware"],
      ["first-states", "diamond state", "correct Delaware"],
      ["first-states", "garden state", "correct New Jersey"],
      ["first-states", "constitution state", "correct Connecticut"],
      ["first-states", "empire state", "near New York"],
      ["first-states", "ocean state", "near Rhode Island"],
      ["first-states", "little rhody", "near Rhode Island"],
      ["first-states", "lone star state", "near Texas"],
      ["first-states", "sunshine state", "near Florida"],
      ["first-states", "golden state", "near California"],
      ["first-states", "green mountain state", "near Vermont"],
      ["first-states", "volunteer state", "near Tennessee"],
      // The colonies' own names; "Massachusetts Bay" was only a confirm.
      ["first-states", "province of pennsylvania", "correct Pennsylvania"],
      ["first-states", "province of maryland", "correct Maryland"],
      ["first-states", "province of georgia", "correct Georgia"],
      ["first-states", "province of new hampshire", "correct New Hampshire"],
      ["first-states", "province of new jersey", "correct New Jersey"],
      ["first-states", "province of new york", "near New York"],
      ["first-states", "province of north carolina", "near North Carolina"],
      ["first-states", "province of south carolina", "correct South Carolina"],
      ["first-states", "massachusetts bay", "correct Massachusetts"],
      ["first-states", "province of massachusetts bay", "correct Massachusetts"],
      ["first-states", "colony of virginia", "correct Virginia"],
      ["first-states", "colony of rhode island", "near Rhode Island"],
      ["first-states", "rhode island and providence plantations", "near Rhode Island"],
      // The Province of Carolina split in two: the one in the top 10 first, to confirm, as "bush" is.
      ["first-states", "province of carolina", "correct? South Carolina"],
      // "So." and "No." as forms write them (intent.ts STATE_FORMS).
      ["first-states", "so carolina", "correct South Carolina"],
      ["first-states", "so. carolina", "correct South Carolina"],
      ["first-states", "no. carolina", "near North Carolina"],
      ["first-states", "so dakota", "near South Dakota"],
      // Bremen as Hamburg already was: the Hanseatic city's names; Frankfurt by its letters and its skyline.
      ["germany-cities", "hansestadt bremen", "correct Bremen"],
      ["germany-cities", "free hanseatic city of bremen", "correct Bremen"],
      ["germany-cities", "freie hansestadt bremen", "correct Bremen"],
      ["germany-cities", "city of bremen", "correct Bremen"],
      ["germany-cities", "city of hamburg", "correct Hamburg"],
      ["germany-cities", "ffm", "correct Frankfurt"],
      ["germany-cities", "mainhattan", "correct Frankfurt"],
      // The matcher reads no slip of a short word ("state"); the UK by the UN's name.
      ["immigrant-countries", "united state", "correct United States"],
      ["immigrant-countries", "united kingdom of great britain and northern ireland", "correct United Kingdom"],
      // Nicknames without their "Old"; Reagan's from his film role.
      ["oldest-presidents", "old hickory", "correct Andrew Jackson"],
      ["oldest-presidents", "andy jackson", "correct Andrew Jackson"],
      ["oldest-presidents", "general jackson", "correct Andrew Jackson"],
      ["oldest-presidents", "tippecanoe", "correct William Henry Harrison"],
      ["oldest-presidents", "rough and ready", "correct Zachary Taylor"],
      ["oldest-presidents", "the gipper", "correct Ronald Reagan"],
      ["oldest-presidents", "gipper", "correct Ronald Reagan"],
      // His son is a name of his own, not the president to confirm.
      ["oldest-presidents", "donald trump jr.", "known"],
      ["oldest-presidents", "donald trump jr", "known"],
      // What visitors call them.
      ["monuments", "st peter's cathedral", "correct St. Peter's Basilica"],
      ["monuments", "saint peter's cathedral", "correct St. Peter's Basilica"],
      ["monuments", "st peter's church", "correct St. Peter's Basilica"],
      ["monuments", "saint peter's church", "correct St. Peter's Basilica"],
      ["monuments", "san pietro", "correct St. Peter's Basilica"],
      ["monuments", "notre dame church", "correct Notre-Dame de Paris"],
      ["monuments", "kölner dom", "near Cologne Cathedral"],
      ["monuments", "koelner dom", "near Cologne Cathedral"],
      // Famous landmarks whose own article gives a yearly count rank by it, far below the top 15 (test below).
      ["monuments", "tower bridge", "near Tower Bridge"],
      ["monuments", "buckingham palace", "near Buckingham Palace"],
      ["monuments", "buckingham", "near Buckingham Palace"],
      // Old names, short names and the usual misspelling of the companies they are now.
      ["pharma-companies", "astra", "correct AstraZeneca"],
      ["pharma-companies", "zeneca", "correct AstraZeneca"],
      ["pharma-companies", "schering-plough", "correct Merck & Co."],
      ["pharma-companies", "schering plough", "correct Merck & Co."],
      ["pharma-companies", "warner-lambert", "correct Pfizer"],
      ["pharma-companies", "warner lambert", "correct Pfizer"],
      ["pharma-companies", "wyeth", "correct Pfizer"],
      ["pharma-companies", "fizer", "correct Pfizer"],
      ["pharma-companies", "fiser", "correct? Pfizer"],
      ["pharma-companies", "fiezer", "correct? Pfizer"],
      ["pharma-companies", "f. hoffmann-la roche", "correct Roche"],
      ["pharma-companies", "genentech", "correct Roche"],
      ["pharma-companies", "smithkline beecham", "near GSK"],
      ["pharma-companies", "smithkline", "near GSK"],
      ["pharma-companies", "gsk plc", "near GSK"],
      // A title with its year, as players tell films apart (topics.ts `titleYears`).
      ["christmas-films", "elf (2003)", "near Elf"],
      ["christmas-films", "elf 2003", "near Elf"],
      ["christmas-films", "home alone (1990)", "correct Home Alone"],
      ["christmas-films", "home alone 1990", "correct Home Alone"],
      ["christmas-films", "home alone 2 (1992)", "correct Home Alone 2: Lost in New York"],
      ["christmas-films", "batman returns (1992)", "correct Batman Returns"],
      ["christmas-films", "the polar express (2004)", "correct The Polar Express"],
      ["christmas-films", "polar express 2004", "correct The Polar Express"],
      ["christmas-films", "a christmas carol (2009)", "correct A Christmas Carol"],
      ["christmas-films", "christmas vacation (1989)", "near National Lampoon's Christmas Vacation"],
      ["christmas-films", "die hard (1988)", "near Die Hard"],
      // Jim Carrey's Grinch, his name spelt with one r.
      ["christmas-films", "grinch jim carey", "correct How the Grinch Stole Christmas"],
      ["christmas-films", "jim carey grinch", "correct How the Grinch Stole Christmas"],
      // Every two-letter symbol that is no English word (test below).
      ["body-elements", "si", "near Silicon"],
      ["body-elements", "se", "near Selenium"],
      ["body-elements", "mn", "near Manganese"],
      ["body-elements", "ga", "near Gallium"],
      ["body-elements", "kr", "near Krypton"],
      ["body-elements", "mg", "near Magnesium"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it.each([
      // Famous names the ranking leaves out, as players type them: known, never corrected into an answer.
      ["monuments", "cristo redentor"],
      ["monuments", "christ the redeemer"],
      ["monuments", "great pyramid"],
      ["monuments", "pyramid of giza"],
      ["monuments", "western wall"],
      ["monuments", "wailing wall"],
      ["monuments", "golden gate bridge"],
      ["monuments", "washington monument"],
      ["monuments", "westminster abbey"],
      ["monuments", "sistine chapel"],
      ["monuments", "temple of heaven"],
      ["monuments", "cn tower"],
      ["pharma-companies", "sandoz"],
      ["pharma-companies", "mylan"],
      ["pharma-companies", "grifols"],
      ["pharma-companies", "sun pharma"],
    ])("%s: %s is a known name", (id, guess) => {
      expect(read(id, guess)).toBe("known");
    });
    it.each([
      // Another film of the name is no answer: the 1984 Carol is not the 2009 one.
      ["christmas-films", "a christmas carol (1984)"],
      ["christmas-films", "a christmas carol 1984"],
      // Symbols that are English words: no alias, as on elements-crust.
      ["body-elements", "he"],
      ["body-elements", "be"],
      ["body-elements", "as"],
      ["body-elements", "in"],
      ["body-elements", "co"],
      ["body-elements", "la"],
      ["body-elements", "bi"],
      // Tokyo's is the likelier imperial palace, and no answer: not the Forbidden City.
      ["monuments", "imperial palace"],
    ])("%s: %s is free", (id, guess) => {
      expect(read(id, guess)).toMatch(/^(known|unknown)$/);
    });
    it("pharma-companies: the lexicon stores \"lily\" as a slip of Lilly (an English word, so no alias)", () => {
      expect(isSlipOf("lily", "Lilly", lex)).toBe(true);
    });
    it("body-elements: every element answers to its symbol of two letters, unless the symbol is an English word", () => {
      const p = built("body-elements");
      for (const e of [...p.answers, ...p.extras]) {
        const symbol = ELEMENT_SYMBOLS[e.name];
        expect(symbol, e.name).toBeDefined();
        const has = e.aliases.some((a) => normalize(a) === normalize(symbol));
        expect(has, `${e.name} (${symbol})`).toBe(symbol.length === 2 && !WORD_SYMBOLS.includes(symbol));
      }
      // The ones left out are words to the validator's dictionary too, but "co", which names a company first.
      expect(WORD_SYMBOLS.filter((s) => !isEnglishWord(s))).toEqual(["Co"]);
    });
    it("christmas-films: every row answers to its title with the table's year", () => {
      const p = built("christmas-films");
      const dated = (s: string) => /\b(19|20)\d\d\)?$/.test(s);
      expect([...p.answers, ...p.extras].filter((e) => e.rank > 0 && !dated(e.name) && !e.aliases.some(dated)).map((e) => e.name)).toEqual([]);
      expect(entry("christmas-films", "Elf")?.aliases).toContain("Elf 2003");
    });
    it("monuments: famous sites ranked by their articles' yearly counts land far below the approved top 15", () => {
      const p = built("monuments");
      expect([...p.answers, ...p.extras].filter((e) => e.rank >= 1 && e.rank <= 15).map((e) => e.name)).toEqual([
        "Forbidden City", "Notre-Dame de Paris", "St. Peter's Basilica", "Summer Palace", "Great Wall of China",
        "Palace of Versailles", "Lincoln Memorial", "Colosseum", "Eiffel Tower", "Taj Mahal", "Hagia Sophia",
        "Cologne Cathedral", "Peterhof Palace", "Statue of Unity", "Leaning Tower of Pisa",
      ]);
      expect(entry("monuments", "Tower Bridge")?.value).toBe("889,338 (in 2019)");
      expect(entry("monuments", "Tower Bridge")?.rank).toBe(52);
      expect(entry("monuments", "Buckingham Palace")?.value).toBe("683,000 (in the year to March 2025)");
      expect(entry("monuments", "Buckingham Palace")?.rank).toBe(53);
    });
  });

  describe("list judges, Dec 14", () => {
    // The verdicts on the Dec 21-27 dailies and Blitz lists: names a fan types, and plain words that were aliases.
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it.each([
      // Frankfurt's old English name. Once Frankfort, Kentucky was a known name (state-capitals), "frankfort" read as
      // that city, not a slip of Frankfurt's (intent.ts CITY_FORMS).
      ["germany-cities", "frankfort", "correct Frankfurt"],
      // Dell was Dell Computer until 2003; the others by their full names, which read as free known names.
      ["tech-companies", "dell computer", "correct Dell Technologies"],
      ["tech-companies", "dell computers", "correct Dell Technologies"],
      ["tech-companies", "dell inc.", "correct Dell Technologies"],
      ["tech-companies", "cisco systems", "near Cisco"],
      ["tech-companies", "international business machines", "near IBM"],
      ["tech-companies", "sony group", "near Sony"],
      // The films by their Japanese titles, as fans write them.
      ["anime-films", "sen to chihiro no kamikakushi", "correct Spirited Away"],
      ["anime-films", "sen to chihiro", "correct Spirited Away"],
      ["anime-films", "sen and chihiro", "correct Spirited Away"],
      ["anime-films", "hauru no ugoku shiro", "correct Howl's Moving Castle"],
      ["anime-films", "how do you live?", "correct The Boy and the Heron"],
      ["anime-films", "kimitachi wa do ikiru ka", "correct The Boy and the Heron"],
      ["anime-films", "mugen ressha", "correct Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train"],
      ["anime-films", "mugen ressha-hen", "correct Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train"],
      ["anime-films", "gake no ue no ponyo", "near Ponyo"],
      ["anime-films", "tenki no ko", "near Weathering with You"],
      // Smash spelled out ("smash brothers ultimate" already worked); Pokémon games by their fans' short forms.
      ["switch-games", "super smash brothers", "correct Super Smash Bros. Ultimate"],
      ["switch-games", "smash brothers", "correct Super Smash Bros. Ultimate"],
      ["switch-games", "pokemon za", "near Pokémon Legends: Z-A"],
      ["switch-games", "swsh", "correct Pokémon Sword and Shield"],
    ])("%s: %s -> %s", (id, guess, expected) => {
      expect(read(id, guess)).toBe(expected);
    });
    it.each([
      // Plain words that were aliases: "superhero" cost a life at #32, "first movie" at #16.
      ["anime-films", "superhero"],
      ["anime-films", "super hero"],
      ["anime-films", "first movie"],
      // A government and a region, not the country.
      ["africa-area", "sisi regime"],
      // No worldwide Switch figure: the page's 6.77 million is physical copies in Japan, France and Spain.
      ["switch-games", "minecraft"],
    ])("%s: %s is no miss", (id, guess) => {
      expect(read(id, guess)).not.toMatch(/^near /);
    });
    it.each([
      // The lexicon gives armed forces no country (aliases.ts `armedForce`), so military-personnel names them itself:
      // these reached it through military-spending's redirects until Dec 14.
      ["military-personnel", "russian military", "correct Russia"],
      ["military-personnel", "japan self-defense forces", "near Japan"],
      ["military-personnel", "japanese military", "near Japan"],
      ["military-personnel", "pakistan armed forces", "correct Pakistan"],
    ])("%s: %s -> %s (an armed force on a list of armies)", (id, guess, expected) => {
      expect(read(id, guess)).toBe(expected);
    });
    it("anime-films and africa-area: the plain-word and region aliases are gone", () => {
      expect(entry("anime-films", "Dragon Ball Super: Super Hero")?.aliases).not.toContain("Super Hero");
      expect(entry("anime-films", "Pokémon: The First Movie")?.aliases).not.toContain("The First Movie");
      expect(entry("africa-area", "Egypt")?.aliases).not.toContain("Sisi regime");
      const drc = entry("africa-area", "Democratic Republic of the Congo")?.aliases ?? [];
      expect(drc.filter((a) => /^east/i.test(a))).toEqual([]);
    });
    it("switch-games: Minecraft is free and said plainly; figures the page counts in Japan alone say so", () => {
      expect(read("switch-games", "minecraft")).toBe("known");
      expect(entry("switch-games", "Minecraft")).toBeUndefined();
      expect(entry("switch-games", "Human: Fall Flat")?.value).toBe("2 million (Japan only, May 2024)");
      expect(entry("switch-games", "Dragon Quest III HD-2D Remake")?.value).toBe("1 million (Japan only, March 2025)");
    });
  });

  describe("coverage audit, Dec 14", () => {
    // The coordinator's audit of the Dec 14 lists: names fans type, figures for misses, and ranks that were false.
    const read = (id: string, guess: string, found: number[] = []) => {
      const r = judgeGuess(guess, JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Puzzle, new Set(found), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    const INFINITY = "Demon Slayer: Kimetsu no Yaiba – The Movie: Infinity Castle";
    const MUGEN = "Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train";

    it("switch-games, military-personnel, solar-countries: no rank past 10 that an unranked figure beats", () => {
      // Ranks 11 to 17 went to the rows with a September 2026 figure, while bigger sellers with an older one read
      // "outside the top 17": Super Mario Bros. Wonder's 17.44 million (March 2026) beat #11's 10.73 million. Ranked
      // only as deep as the ranking is true (`rankedTop`); the end screen's "11 to 20" goes with it.
      for (const id of ["switch-games", "military-personnel", "solar-countries"]) expect(rankedBelowUnranked(built(id)), id).toEqual([]);
      const deepest = (id: string) => Math.max(...[...built(id).answers, ...built(id).extras].map((e) => e.rank));
      expect(deepest("switch-games")).toBe(10);
      expect(entry("switch-games", "Super Mario Party Jamboree")).toMatchObject({ rank: 0, value: "10.73 million" });
      expect(entry("switch-games", "Super Mario Bros. Wonder")).toMatchObject({ rank: 0, value: "17.44 million (March 2026)" });
      expect(deepest("military-personnel")).toBe(23);
      // Solar capacity only grows: the UAE's and Saudi Arabia's 2024 figures stay under #17 unless they more than doubled.
      expect(deepest("solar-countries")).toBe(17);
    });

    it("pharma-companies and container-ports (Dec 22 daily, Dec 21 Blitz): no rank an unranked figure may beat", () => {
      // "Teva is #20" while Boehringer Ingelheim's $29.37 billion (2024) is bigger; Savannah #35 below Jeddah's 2023 5.6
      // million TEU, and Yingkou #34 too: Jeddah's 5,586 thousand beats its 5,560, though both show as 5.6 million.
      for (const id of ["pharma-companies", "container-ports"]) expect(rankedBelowUnranked(built(id)), id).toEqual([]);
      const deepest = (id: string) => Math.max(...[...built(id).answers, ...built(id).extras].map((e) => e.rank));
      expect(deepest("pharma-companies")).toBe(17);
      expect(entry("pharma-companies", "Teva")).toMatchObject({ rank: 0, value: "$17.26 billion" });
      expect(entry("pharma-companies", "Gilead Sciences")).toMatchObject({ rank: 0, value: "$29.44 billion" });
      expect(deepest("container-ports")).toBe(33);
      expect(entry("container-ports", "Yingkou")).toMatchObject({ rank: 0, value: "5.6 million TEU" });
    });

    it.each([
      // Both Demon Slayer films are "the movie" (it was Mugen Train's alone, scoring #2 for a player who meant #1). Both
      // in the top 10, neither stands out: both are offered, free, as "demon slayer" is; once one is found, the other
      // goes in the box to confirm.
      ["demon slayer the movie", [], `choose ${INFINITY} | ${MUGEN}`],
      ["demon slayer the movie", [1], `correct? ${MUGEN}`],
      ["demon slayer the movie", [2], `correct? ${INFINITY}`],
      ["demon slayer movie", [], `choose ${INFINITY} | ${MUGEN}`],
      ["demon slayer movie", [1], `correct? ${MUGEN}`],
      // By their Japanese titles.
      ["kimetsu no yaiba mugen ressha-hen", [], `correct ${MUGEN}`],
      ["gekijoban kimetsu no yaiba mugen ressha-hen", [], `correct ${MUGEN}`],
      ["mugen-jo-hen", [], `correct ${INFINITY}`],
      ["kimetsu no yaiba mugen-jo-hen", [], `correct ${INFINITY}`],
    ])("anime-films: %s (found %j) -> %s", (guess, found, expected) => {
      expect(read("anime-films", guess, found)).toBe(expected);
    });

    it.each([
      // Outside the top 10, by their English release titles and Japanese ones.
      ["anime-films", "the secret world of arrietty", "near Arrietty"],
      ["anime-films", "kari-gurashi no arrietty", "near Arrietty"],
      ["anime-films", "tonari no totoro", "near My Neighbor Totoro"],
      ["anime-films", "kaze tachinu", "near The Wind Rises"],
      ["anime-films", "koe no katachi", "near A Silent Voice"],
      ["anime-films", "mewtwo strikes back", "near Pokémon: The First Movie"],
      ["anime-films", "jjk 0", "near Jujutsu Kaisen 0"],
      ["anime-films", "gekijoban jujutsu kaisen 0", "near Jujutsu Kaisen 0"],
      ["switch-games", "bdsp", "near Pokémon Brilliant Diamond and Shining Pearl"],
      ["switch-games", "pokemon bdsp", "near Pokémon Brilliant Diamond and Shining Pearl"],
      ["switch-games", "smo", "correct Super Mario Odyssey"],
      ["tech-companies", "goog", "correct Alphabet"],
      ["tech-companies", "tmsc", "correct TSMC"],
      ["tech-companies", "taiwan semi", "correct TSMC"],
      ["tech-companies", "big blue", "near IBM"],
      ["africa-area", "rdc", "correct Democratic Republic of the Congo"],
      ["africa-area", "belgian congo", "correct Democratic Republic of the Congo"],
      ["italy-cities", "eternal city", "correct Rome"],
      ["italy-cities", "the eternal city", "correct Rome"],
      ["italy-cities", "mailand", "correct Milan"],
      ["italy-cities", "venedig", "near Venice"],
      ["film-directors", "favro", "correct Jon Favreau"],
      ["film-directors", "jon favro", "correct Jon Favreau"],
      ["state-income", "wa state", "correct Washington"],
      ["state-income", "wash.", "correct Washington"],
      ["state-capitals", "atx", "correct Austin"],
      // A capital with its state or postal code, as addresses write it: ranks 11+ have no redirects for it.
      ["state-capitals", "honolulu, hawaii", "near Honolulu"],
      ["state-capitals", "honolulu hi", "near Honolulu"],
      ["state-capitals", "raleigh, nc", "near Raleigh"],
      ["state-capitals", "raleigh north carolina", "near Raleigh"],
      ["state-capitals", "montpelier, vt", "near Montpelier"],
      ["state-capitals", "saint paul, minnesota", "near Saint Paul"],
      ["state-capitals", "st. paul, mn", "near Saint Paul"],
      ["state-capitals", "austin, tx", "correct Austin"],
    ])("%s: %s -> %s", (id, guess, expected) => {
      expect(read(id, guess)).toBe(expected);
    });

    it("manga: Dragon Ball Super is its own series, free", () => {
      // The coordinator's compare: "dragon ball super" reached Dragon Ball (#5) to confirm until anime-films made it a
      // name. The page's Dragon Ball row is Toriyama's 42 volumes (1984-1995): "Its collected tankōbon volumes have
      // 160 million copies sold in Japan and 260 million sold worldwide" (Dragon Ball (manga)). Toyotarou's Dragon Ball
      // Super "had over 12 million copies in circulation" (April 2025), under the page's tables: not an answer, so
      // "isn't in this ranking" is true, and no alias of the original.
      expect(read("manga", "dragon ball super")).toBe("known");
      expect(read("manga", "dragon ball")).toBe("correct Dragon Ball");
      expect(entry("manga", "Dragon Ball")?.aliases).not.toContain("Dragon Ball Super");
    });

    it("italy-cities: Rom is no name of Rome", () => {
      expect(read("italy-cities", "rom")).not.toMatch(/Rome$/);
    });

    it("anime-films: every miss shows a figure the page states, or is free and said so", () => {
      // "castle in the sky", "grave of the fireflies" and 18 more cost a life with only "outside the top 36".
      const bare = [...built("anime-films").answers, ...built("anime-films").extras].filter((e) => !e.rank && !e.value && !e.elsewhere);
      expect(bare.map((e) => e.name)).toEqual([]);
      expect(entry("anime-films", "Pom Poko")?.value).toBe("¥4.47 billion (Japan only)");
      expect(entry("anime-films", "Castle in the Sky")?.value).toBe("¥1.16 billion (Japan only, 1986)");
      expect(entry("anime-films", "Grave of the Fireflies")?.value).toBe("¥1.7 billion (Japan only)");
      expect(entry("anime-films", "Whisper of the Heart")?.value).toBe("$34,900,000");
      expect(entry("anime-films", "When Marnie Was There")?.value).toBe("$35,732,996");
      expect(entry("anime-films", "Sword Art Online the Movie: Ordinal Scale")?.value).toBe("$38,256,354");
      expect(entry("anime-films", "Look Back")?.value).toBe("$25,200,000");
      // A figure in yen scores in dollars on Blitz, at the year's rate, below the last ranked row.
      const pom = entry("anime-films", "Pom Poko")!;
      expect(pom.n).toBeGreaterThan(40e6);
      expect(pom.n).toBeLessThan(entry("anime-films", "One Piece Film: Z")!.n!);
      // No figure on the page: free, and said plainly.
      for (const guess of ["redline", "5 centimeters per second", "the garden of words", "josee, the tiger and the fish", "ocean waves", "millennium actress"]) {
        expect(read("anime-films", guess), guess).toBe("known");
      }
    });
  });

  describe("list judges and audit, Dec 18", () => {
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };

    it.each([
      // Singapore and Malaysia players found 7 of 30: a spelling whose usual meaning is a top-10 surname was unknown
      // or charged as a rare namesake ("chang" was Cháng #88, "heng" Héng, "yong" Yōng). Each of these, from the page's
      // romanization table, reaches its top-10 surname: found, or offered beside the others it spells.
      ["chang", "Zhāng"], ["cheung", "Zhāng"], ["chong", "Zhāng"], ["teo", "Zhāng"], ["jhang", "Zhāng"],
      ["wong", "Wáng"], ["heng", "Wáng"], ["ong", "Wáng"], ["lee", "Lǐ"], ["lau", "Liú"], ["liew", "Liú"], ["lew", "Liú"],
      ["chan", "Chén"], ["chin", "Chén"], ["tchen", "Chén"], ["yeung", "Yáng"], ["yong", "Yáng"], ["yeo", "Yáng"],
      ["yeoh", "Yáng"], ["wong", "Huáng"], ["ng", "Huáng"], ["wee", "Huáng"], ["ooi", "Huáng"], ["uy", "Huáng"],
      ["ng", "Wú"], ["goh", "Wú"], ["eng", "Wú"], ["ngo", "Wú"], ["chao", "Zhào"], ["chiu", "Zhào"], ["teo", "Zhào"],
      ["chow", "Zhōu"], ["chou", "Zhōu"], ["chew", "Zhōu"], ["jhou", "Zhōu"],
    ])("chinese-surnames: %s reaches %s", (guess, name) => {
      const r = judgeGuess(guess, built("chinese-surnames"), new Set(), lex);
      const reached = "entry" in r ? r.entry.name === name : r.kind === "typo" && r.suggestions.includes(name);
      expect(reached, JSON.stringify(r)).toBe(true);
    });

    it.each([
      // Symbol forms read without their symbol handed over top-10 currencies ("us" was the dollar, "can" the Canadian
      // dollar); the nicknames traders use, and "won" and "leu", English words the matcher won't read as a name's word.
      ["traded-currencies", "us", "known"],
      ["traded-currencies", "can", "known"],
      ["traded-currencies", "won", "near South Korean won"],
      ["traded-currencies", "leu", "near Romanian leu"],
      ["traded-currencies", "quid", "correct Pound sterling"],
      ["traded-currencies", "aussie", "correct Australian dollar"],
      ["traded-currencies", "cnh", "correct Renminbi"],
      // Elsewhere "won" stays free: a name now (the currency's), no film.
      ["films-gross", "won", "known"],
      // f1-host-countries: the races by title, Austria's Styria (it was corrected to Syria), a common slip.
      ["f1-host-countries", "monaco gp", "correct Monaco"],
      ["f1-host-countries", "us gp", "correct United States"],
      ["f1-host-countries", "styria", "near Austria"],
      ["f1-host-countries", "brittain", "correct United Kingdom"],
      ["f1-host-countries", "abu dhabi", "near United Arab Emirates"],
      // The European Grand Prix was run in four of them, three in the top 10: free, "be more specific".
      ["f1-host-countries", "european grand prix", "vague"],
      // Elsewhere a race and a part of a country name no country.
      ["countries-population", "monaco grand prix", "known"],
      ["countries-population", "styria", "known"],
      // deadliest-animals: a kind of snake is the snakes' row, malaria's mosquito the mosquitoes'.
      ["deadliest-animals", "cobra", "correct Snakes"],
      ["deadliest-animals", "anopheles", "correct Mosquitoes"],
      // science-countries: Hong Kong and the US territories are counted in China and the US, so free.
      ["science-countries", "hong kong", "known"],
      ["science-countries", "puerto rico", "known"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });
  describe("list judges, Dec 25", () => {
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it("us-cities-1900 shows Cleveland's census figure, not the pages' typo (391,768)", () => {
      expect(entry("us-cities-1900", "Cleveland")?.value).toBe("381,768");
      expect(entry("us-cities-1900", "Cleveland")?.rank).toBe(7);
    });
    it.each([
      // A building, an area and a school were redirects to Indianapolis, Columbus and Denver: each cost a life.
      ["us-cities-1900", "the vogue", /^(unknown|known)$/],
      ["us-cities-1900", "greenfield estates", /^(unknown|known)$/],
      // A school's name now asks "did you mean Denver?" before it counts, instead of costing a life at once.
      ["us-cities-1900", "denver east", /^(?!near Denver$|correct).*/],
      // Two cities of one name are both answers (`commaTags`); the plain name offers both.
      ["us-cities-1900", "kansas city", /^choose /],
      ["us-cities-1900", "portland maine", /^near Portland \(Maine\)$/],
      // Brooklyn had joined New York in 1898: free.
      ["us-cities-1900", "brooklyn", /^(unknown|known)$/],
      // constellations: an asterism is free, never its constellation; the English names the articles give.
      ["constellations", "big dipper", /^known$/],
      ["constellations", "plough", /^known$/],
      ["constellations", "water carrier", /^correct Aquarius$/],
      ["constellations", "serpent bearer", /^near Ophiuchus$/],
      ["constellations", "sea goat", /^near Capricornus$/],
      // diplomatic-missions: a country the Lowy index leaves out is free, not a life.
      ["diplomatic-missions", "egypt", /^known$/],
      // fish-countries: Taiwan fishes but the FAO table leaves it out: free, not "none recorded".
      ["fish-countries", "taiwan", /^(unknown|known)$/],
      // india-states: old official names count; "ad" is a plain word, not Andhra Pradesh; "UP" is how Indians write it.
      ["india-states", "orissa", /^near Odisha$/],
      ["india-states", "pondicherry", /^near Puducherry$/],
      ["india-states", "ad", /^(unknown|known)$/],
      ["india-states", "up", /^correct Uttar Pradesh$/],
    ])("%s: %s", (id, guess, want) => {
      expect(read(id, guess)).toMatch(want);
    });
  });

  describe("missed guesses, Dec 25-29", () => {
    // Typed by players, each found nothing. Patched into the built files (no rebuild) and kept in intent.ts.
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const BOTW = "The Legend of Zelda: Breath of the Wild";
    const TOTK = "The Legend of Zelda: Tears of the Kingdom";
    it.each([
      ["switch-games", "legend of zelda botw", `correct ${BOTW}`],
      ["switch-games", "the legend of zelda botw", `correct ${BOTW}`],
      ["switch-games", "legend of zelda totk", `correct ${TOTK}`],
      ["switch-games", "the legend of zelda totk", `correct ${TOTK}`],
      ["switch-games", "loz botw", `correct ${BOTW}`],
      // normalize() reads a lone "x" as the numeral: "x box" is "10 box", which only an alias spelt so meets.
      ["consoles", "x box", "near Xbox"],
      ["consoles", "x-box", "near Xbox"],
      ["consoles", "original x box", "near Xbox"],
      ["consoles", "x box 360", "correct Xbox 360"],
      ["consoles", "x box one x", "near Xbox One"],
      ["consoles", "x box series x", "near Xbox Series X/S"],
      ["consoles", "x box series s", "near Xbox Series X/S"],
      ["brands", "x box", "near Xbox"],
      ["game-franchises", "loz", "near The Legend of Zelda"],
      // Hollow Knight isn't ranked: its sequel says so, rather than nothing.
      ["game-franchises", "silksong", "near Hollow Knight"],
      ["game-franchises", "hollow knight silksong", "near Hollow Knight"],
      ["media-franchises", "dcu", "near DC Extended Universe"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("every Xbox in the bank is reached as \"X Box\"", () => {
      const missed: string[] = [];
      for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && !NOT_PUZZLES.has(f))) {
        const p = JSON.parse(readFileSync(join(dir, file), "utf8")) as Puzzle;
        for (const e of [...p.answers, ...(p.extras ?? [])]) {
          if (!/^xbox\b/i.test(e.name)) continue;
          const guess = e.name.replace(/^xbox/i, "X Box");
          const r = judgeGuess(guess, p, new Set(), lex);
          if (!("entry" in r) || r.entry.name !== e.name || ("corrected" in r && r.corrected)) missed.push(`${p.id}: ${guess}`);
        }
      }
      expect(missed).toEqual([]);
    });
    it("intent.ts keeps them for the next rebuild", () => {
      const has = (id: string, name: string, alias: string) => INTENT[id]?.same?.[name]?.includes(alias);
      expect(has("switch-games", BOTW, "Legend of Zelda BOTW")).toBe(true);
      expect(has("switch-games", TOTK, "Legend of Zelda TOTK")).toBe(true);
      expect(has("consoles", "Xbox", "X Box")).toBe(true);
      expect(has("consoles", "Xbox 360", "X Box 360")).toBe(true);
      expect(has("consoles", "Xbox Series X/S", "X Box Series X")).toBe(true);
      expect(has("brands", "Xbox", "X Box")).toBe(true);
      expect(has("game-franchises", "The Legend of Zelda", "LoZ")).toBe(true);
      expect(has("game-franchises", "Hollow Knight", "Silksong")).toBe(true);
      expect(has("media-franchises", "DC Extended Universe", "DCU")).toBe(true);
    });
  });

  describe("Jan 1 candidates (week of Jan 11-17)", () => {
    // What players type on the new lists, judged with the committed lexicon.
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it("americas-population: Guatemala #10 over Ecuador #11 (UN, mid-2023), a country elsewhere says so", () => {
      expect(entry("americas-population", "Guatemala")).toMatchObject({ rank: 10, value: "18,124,838" });
      expect(entry("americas-population", "Ecuador")).toMatchObject({ rank: 11, value: "17,980,083" });
      expect(built("americas-population").region).toBe("the Americas");
      expect(entry("americas-population", "Japan")?.elsewhere).toBe(true);
      expect(entry("americas-population", "Mexico")?.elsewhere).toBeUndefined();
    });
    it("spain-cities: Alicante #10 over Bilbao #11 (INE, 1 January 2025)", () => {
      expect(entry("spain-cities", "Alicante")).toMatchObject({ rank: 10, value: "365,586" });
      expect(entry("spain-cities", "Bilbao")).toMatchObject({ rank: 11, value: "350,975" });
      expect(built("spain-cities").region).toBe("Spain");
      expect(entry("spain-cities", "Lisbon")?.elsewhere).toBe(true);
    });
    it("universe-elements: every element is an answer, the top 10 as the Milky Way table gives it", () => {
      expect(built("universe-elements").answers.map((e) => `${e.name} ${e.value}`)).toEqual([
        "Hydrogen 73.97%", "Helium 24.02%", "Oxygen 1.04%", "Carbon 0.46%", "Neon 0.134%", "Iron 0.109%", "Nitrogen 0.096%",
        "Silicon 0.065%", "Magnesium 0.058%", "Sulfur 0.044%",
      ]);
      expect(built("universe-elements").answers.length + built("universe-elements").extras.length).toBe(118);
    });
    it.each([
      // Short and former names; a country outside the Americas costs a life and says so.
      ["americas-population", "usa", "correct United States"],
      ["americas-population", "america", "correct United States"],
      ["americas-population", "columbia", "correct Colombia"],
      ["americas-population", "ecuador", "near Ecuador"],
      ["americas-population", "bonaire", "near Caribbean Netherlands"],
      ["americas-population", "falklands", "near Falkland Islands"],
      ["americas-population", "british guiana", "near Guyana"],
      ["americas-population", "japan", "near Japan"],
      ["americas-population", "spain", "near Spain"],
      // Spanish, Catalan, Basque and Galician names; Santiago is Santiago de Compostela, not Chile's capital; a city
      // abroad is elsewhere ("Lisbon isn't in Spain.").
      ["spain-cities", "sevilla", "correct Seville"],
      ["spain-cities", "saragossa", "correct Zaragoza"],
      ["spain-cities", "palma de mallorca", "correct Palma"],
      ["spain-cities", "las palmas de gran canaria", "correct Las Palmas"],
      ["spain-cities", "alacant", "correct Alicante"],
      ["spain-cities", "bilbo", "near Bilbao"],
      ["spain-cities", "donostia", "near San Sebastián"],
      ["spain-cities", "san sebastian", "near San Sebastián"],
      ["spain-cities", "la coruna", "near A Coruña"],
      ["spain-cities", "vitoria", "near Vitoria-Gasteiz"],
      ["spain-cities", "hospitalet", "near L'Hospitalet de Llobregat"],
      ["spain-cities", "santiago", "near Santiago de Compostela"],
      ["spain-cities", "guadalajara", "near Guadalajara"],
      ["spain-cities", "lisbon", "near Lisbon"],
      ["spain-cities", "gibraltar", "near Gibraltar"],
      ["spain-cities", "mexico city", "near Mexico City"],
      // An island or a region typed alone is no city.
      ["spain-cities", "mallorca", "known"],
      ["spain-cities", "tenerife", "known"],
      // Symbols of two letters, the other spellings; a word symbol stays a word.
      ["universe-elements", "fe", "correct Iron"],
      ["universe-elements", "mg", "correct Magnesium"],
      ["universe-elements", "sulphur", "correct Sulfur"],
      ["universe-elements", "aluminum", "near Aluminium"],
      ["universe-elements", "argon", "near Argon"],
      ["universe-elements", "ar", "near Argon"],
      ["universe-elements", "oganesson", "near Oganesson"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it.each([
      // With the Jan 1 retrain: Spain's regions (lexicon.ts SUBDIVISIONS) and the list's known towns are real names, free,
      // never corrected into a city ("region of murcia" is no Murcia); Silksong, an alias on game-franchises, is a known
      // game on switch-games.
      ["spain-cities", "andalusia", "known"],
      ["spain-cities", "castilla la mancha", "known"],
      ["spain-cities", "region of murcia", "known"],
      ["spain-cities", "euskadi", "known"],
      ["spain-cities", "segovia", "known"],
      ["switch-games", "silksong", "known"],
      // A name of a Spanish city with its country put europe-cities' Guadalajara (Mexico's, elsewhere) in the box:
      // "Guadalajara, Spain" is no alias, so the lexicon doesn't know it and the comma reading stays off.
      ["europe-cities", "guadalajara, spain", "unknown"],
      // Wrong corrections the retrain ended: a Spanish city is no country.
      ["ballon-dor-countries", "gerona", "known"],
      ["asia-population", "soria", "known"],
    ])("%s: %s -> %s (retrained lexicon)", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("coverage audit, Jan 11 lists", () => {
    // Blind guesses, a casual player's and a fan's, on the week's candidates: each of these found nothing, said the
    // answer isn't in the ranking, or asked "did you mean". Patched into the built files (no rebuild) and kept in
    // intent.ts (COUNTRY_FORMS for the country names).
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const IC = "Demon Slayer: Kimetsu no Yaiba – The Movie: Infinity Castle";
    const CONAN = [
      "Detective Conan: Black Iron Submarine", "Detective Conan: One-eyed Flashback", "Detective Conan: The Fist of Blue Sapphire",
      "Detective Conan: The Million-dollar Pentagram",
    ];
    it.each([
      // "hati" is a moon of Saturn, so it was never read as a slip of Haiti (#13): "Hati isn't in this ranking."
      ["americas-population", "hati", "near Haiti"],
      ["americas-population", "dominican rep", "near Dominican Republic"],
      ["americas-population", "st barts", "near Saint Barthélemy"],
      ["americas-population", "st barths", "near Saint Barthélemy"],
      ["americas-population", "british honduras", "near Belize"],
      ["life-expectancy-countries", "helvetia", "correct Switzerland"],
      ["potato-countries", "helvetia", "near Switzerland"],
      // f1-wins-by-country was built on Nov 8, before these forms: "aus" said Australia (#7) isn't in the ranking.
      ["f1-wins-by-country", "aus", "correct Australia"],
      ["f1-wins-by-country", "oz", "correct Australia"],
      ["f1-wins-by-country", "west germany", "correct Germany"],
      ["anime-films", "infinity castle part 1", `correct ${IC}`],
      ["anime-films", "demon slayer infinity castle part 1", `correct ${IC}`],
      ["anime-films", "mugen train arc", "correct Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train"],
      ["anime-films", "chainsaw man reze arc", "near Chainsaw Man – The Movie: Reze Arc"],
      // normalize() reads a lone "x" as 10: "spy x family" meets only an alias spelt so.
      ["anime-films", "spy x family", "near Spy x Family Code: White"],
      ["anime-films", "jujutsu kaisen zero", "near Jujutsu Kaisen 0"],
      ["anime-films", "pokemon mewtwo strikes back", "near Pokémon: The First Movie"],
      ["anime-films", "dbz", "choose Dragon Ball Z: Battle of Gods | Dragon Ball Z: Resurrection 'F'"],
      ["anime-films", "dbs", "choose Dragon Ball Super: Broly | Dragon Ball Super: Super Hero"],
      ["anime-films", "dbs broly", "near Dragon Ball Super: Broly"],
      ["anime-films", "dbz battle of gods", "near Dragon Ball Z: Battle of Gods"],
      ["anime-films", "laputa", "near Castle in the Sky"],
      ["anime-films", "kiki", "near Kiki's Delivery Service"],
      ["anime-films", "hotaru no haka", "near Grave of the Fireflies"],
      ["anime-films", "nausicaa", "near Nausicaä of the Valley of the Wind"],
      ["anime-films", "sao ordinal scale", "near Sword Art Online the Movie: Ordinal Scale"],
      // Detective Conan's US title offers what "conan" does.
      ["anime-films", "case closed", `choose ${CONAN.join(" | ")}`],
      ["anime-films", "conan", `choose ${CONAN.join(" | ")}`],
      ["universe-elements", "deuterium", "correct Hydrogen"],
      ["universe-elements", "helium-4", "correct Helium"],
      ["universe-elements", "carbon-12", "correct Carbon"],
      ["universe-elements", "iron-56", "correct Iron"],
      ["car-models", "corolla hybrid", "correct Toyota Corolla"],
      ["car-models", "datsun sunny", "near Nissan Sunny"],
      ["car-models", "vw bora", "near Volkswagen Jetta"],
      ["car-models", "chevy", "choose Chevrolet Camaro | Chevrolet Corvette | Chevrolet Impala | Chevrolet Silverado"],
      ["state-capitals", "jeff city", "near Jefferson City"],
      ["broadway", "poto", "correct The Phantom of the Opera"],
      ["broadway", "tlk", "correct The Lion King"],
      ["broadway", "bom", "correct The Book of Mormon"],
      ["broadway", "deh", "near Dear Evan Hansen"],
      ["broadway", "42nd st", "near 42nd Street"],
      ["broadway", "forty-second street", "near 42nd Street"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("intent.ts keeps them for the next rebuild", () => {
      const has = (id: string, name: string, alias: string) => INTENT[id]?.same?.[name]?.includes(alias);
      const group = (id: string, alias: string) => INTENT[id]?.groups?.[alias]?.length;
      const form = (country: string, alias: string) => COUNTRY_FORMS.some((f) => f[0] === country && f.includes(alias));
      expect(form("Haiti", "Hati")).toBe(true);
      expect(form("Dominican Republic", "Dominican Rep.")).toBe(true);
      expect(form("Saint Barthélemy", "St. Barts")).toBe(true);
      expect(form("Belize", "British Honduras")).toBe(true);
      expect(form("Switzerland", "Helvetia")).toBe(true);
      expect(has("anime-films", IC, "Infinity Castle Part 1")).toBe(true);
      expect(has("anime-films", "Spy x Family Code: White", "Spy x Family")).toBe(true);
      expect(has("anime-films", "Castle in the Sky", "Laputa")).toBe(true);
      expect(group("anime-films", "Case Closed")).toBe(4);
      expect(group("anime-films", "DBZ")).toBe(2);
      expect(has("universe-elements", "Hydrogen", "Deuterium")).toBe(true);
      expect(has("car-models", "Toyota Corolla", "Corolla Hybrid")).toBe(true);
      expect(group("car-models", "Chevy")).toBe(4);
      expect(has("state-capitals", "Jefferson City", "Jeff City")).toBe(true);
      expect(has("broadway", "The Phantom of the Opera", "POTO")).toBe(true);
      expect(has("broadway", "42nd Street", "Forty-Second Street")).toBe(true);
    });
    it.each([
      // With the retrain (Jan 1, second): the new forms find their country on lists that don't carry them yet, to
      // confirm; "hati" as a stored slip of Haiti.
      ["countries-population", "helvetia", "near? Switzerland"],
      ["countries-population", "british honduras", "near? Belize"],
      ["countries-population", "dominican rep", "near? Dominican Republic"],
      ["countries-population", "st barts", "near? Saint Barthélemy"],
      ["countries-population", "hati", "near? Haiti"],
      // What strayCountries named, each the reading the country's usual name has there.
      ["populous-islands", "haiti", "correct Hispaniola"],
      ["populous-islands", "hati", "correct? Hispaniola"],
      ["populous-islands", "dominican rep", "correct? Hispaniola"],
      ["stock-exchanges", "switzerland", "near? SIX Swiss Exchange"],
      ["stock-exchanges", "helvetia", "near? SIX Swiss Exchange"],
      // spain-cities' bus company is no name now.
      ["spain-cities", "guaguas municipales", "unknown"],
    ])("%s: %s -> %s (retrained lexicon)", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("list judge, spain-cities (Jan 1)", () => {
    // Patched into the built file (no rebuild); topics.ts and the facts file keep them for the next one.
    const built = (): Puzzle => JSON.parse(readFileSync(join(dir, "spain-cities.json"), "utf8"));
    const topic = TOPICS.find((t) => t.id === "spain-cities")!;
    const entry = (name: string) => [...built().answers, ...built().extras].find((e) => e.name === name);
    it('"victoria" is Vitoria-Gasteiz (#17), not a Victoria elsewhere saying "Victoria isn\'t in Spain."', () => {
      const r = judgeGuess("victoria", built(), new Set(), lex);
      expect("entry" in r && r.entry.name).toBe("Vitoria-Gasteiz");
      expect(entry("Victoria")).toBeUndefined();
      expect(entry("City of Victoria")).toBeUndefined();
      expect(topic.skip).toEqual(expect.arrayContaining(["Victoria", "City of Victoria"]));
      expect(topic.aliases?.["Vitoria-Gasteiz"]).toContain("Victoria");
    });
    it("Las Palmas' bus company is no name of the city", () => {
      expect(entry("Las Palmas")?.aliases).not.toContain("Guaguas Municipales");
      expect(topic.junkAliases).toContain("Guaguas Municipales");
    });
    it("Las Palmas' fact says it shares the Canary Islands' capital with Santa Cruz de Tenerife", () => {
      const facts = JSON.parse(readFileSync(join(import.meta.dirname, "facts", "spain-cities.json"), "utf8"));
      for (const text of [entry("Las Palmas")?.fact?.text, facts["Las Palmas"].text]) {
        expect(text).toMatch(/shared the Canary Islands' capital with Santa Cruz de Tenerife/);
        expect(text).not.toMatch(/, capital of the Canary Islands/);
      }
      expect(entry("Las Palmas")?.fact?.source).toBe("https://en.wikipedia.org/wiki/Canary_Islands");
    });
  });

  describe("Jan 1, second round (week of Jan 11-17)", () => {
    // What players type on the second round's lists, judged with the committed lexicon.
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it("first-satellites: ranked by date to the day, China #10 over the Netherlands #11", () => {
      expect(built("first-satellites").answers.map((e) => `${e.name} ${e.value}`)).toEqual([
        "Soviet Union 4 October 1957", "United States 1 February 1958", "United Kingdom 26 April 1962",
        "Canada 29 September 1962", "Italy 15 December 1964", "France 26 November 1965", "Australia 29 November 1967",
        "West Germany 8 November 1969", "Japan 11 February 1970", "China 24 April 1970",
      ]);
      expect(entry("first-satellites", "Netherlands")).toMatchObject({ rank: 11, value: "30 August 1974" });
      // The table's out-of-order rows rank by their date: Belgium's 2001 row sits after Norway's 1997 one.
      expect(entry("first-satellites", "Belgium")?.rank).toBeGreaterThan(entry("first-satellites", "Norway")!.rank);
      // ESRO's joint satellite is none of its ten members': Belgium's first is its own, in 2001.
      expect(entry("first-satellites", "Belgium")?.value).toBe("22 October 2001");
      expect(entry("first-satellites", "Russia")).toBeUndefined();
    });
    it("instant-noodles: WINA 2025, Nigeria #10 over Brazil #11; WINA's other markets show their figure", () => {
      expect(entry("instant-noodles", "Nigeria")).toMatchObject({ rank: 10, value: "3.12 billion servings" });
      expect(entry("instant-noodles", "Brazil")).toMatchObject({ rank: 11, value: "2.65 billion servings" });
      expect(entry("instant-noodles", "Taiwan")).toMatchObject({ rank: 0, value: "0.90 billion servings" });
      expect(entry("instant-noodles", "Hong Kong")).toBeUndefined();
    });
    it("university-endowments: fiscal 2025, Johns Hopkins #10 over WashU #11; public universities are no answers", () => {
      expect(entry("university-endowments", "Johns Hopkins University")).toMatchObject({ rank: 10, value: "$13.73 billion" });
      expect(entry("university-endowments", "Washington University in St. Louis")).toMatchObject({ rank: 11, value: "$13.30 billion" });
      expect(entry("university-endowments", "University of Michigan")).toBeUndefined();
    });
    it("fortune500-states: Fortune 2026, Georgia #10 over three states tied at #11, the rest fewer than 10", () => {
      expect(entry("fortune500-states", "Texas")).toMatchObject({ rank: 1, value: "57 companies" });
      expect(entry("fortune500-states", "Georgia")).toMatchObject({ rank: 10, value: "16 companies" });
      for (const s of ["Connecticut", "Massachusetts", "New Jersey"]) expect(entry("fortune500-states", s)).toMatchObject({ rank: 11, value: "15 companies" });
      expect(entry("fortune500-states", "Washington")).toMatchObject({ rank: 0, value: "fewer than 10" });
    });
    it("the judges' fixes (Jan 1): ownership dates, a true China fact, free play, the Princeton and St. Louis readings", () => {
      // first-satellites: free play (casual 9 of 10). A satellite launched for someone else counts from when it became
      // the country's, as the table places it; the miss line said "#16, 21 February 1981 ... Tonga's from April 2002".
      expect(built("first-satellites").debut).toBeUndefined();
      expect(entry("first-satellites", "Tonga")?.value).toBe("April 2002 (launched in 1981 as an American satellite)");
      expect(entry("first-satellites", "Philippines")?.value).toMatch(/^1996 /);
      expect(entry("first-satellites", "Bermuda")?.value).toMatch(/^April 2013 /);
      expect(entry("first-satellites", "Tonga")!.rank).toBeGreaterThan(entry("first-satellites", "Morocco")!.rank);
      expect(entry("first-satellites", "Tonga")!.rank).toBeLessThan(entry("first-satellites", "Algeria")!.rank);
      // Taiwan shares ST-1 with Singapore, as Qatar, Bahrain and Armenia share theirs.
      expect(entry("first-satellites", "Taiwan")?.value).toMatch(/^25 August 1998/);
      expect(entry("first-satellites", "Taiwan")?.rank).toBe(entry("first-satellites", "Singapore")?.rank);
      // Saudi Arabia's Arabsat-1A weighed 1,170 kg: China's was only heavier than the earlier firsts.
      expect(entry("first-satellites", "China")?.fact?.text).not.toMatch(/any other country/);
      expect(entry("first-satellites", "China")?.fact?.text).toMatch(/20 days/);
      // instant-noodles: free play, and Oddball, a list of eating like tea and beer per capita; a brand is free.
      expect(built("instant-noodles").debut).toBeUndefined();
      expect(read("instant-noodles", "maruchan")).toBe("known");
      // university-endowments: Princeton is the university, once and after; "st louis" offers WashU and SLU.
      expect(read("university-endowments", "princeton")).toBe("correct Princeton University");
      const found = judgeGuess("princeton", built("university-endowments"), new Set([4]), lex);
      expect(found.kind).toBe("duplicate");
      expect(entry("university-endowments", "Princeton Theological Seminary")?.aliases).not.toContain("Princeton");
      expect(read("university-endowments", "st louis")).toBe("choose Saint Louis University | Washington University in St. Louis");
      expect(entry("university-endowments", "American University")?.aliases).not.toContain("American");
      expect(entry("university-endowments", "Princeton University")?.fact?.text).toMatch(/of any US university/);
      // fortune500-states: California led the 2025 list; Fortune counts Amazon for Washington, U.S. Steel is gone
      // (Nippon Steel, 2025) and Kraft Heinz is Chicago's.
      expect(built("fortune500-states").prompt).toMatch(/headquarters/);
      expect(entry("fortune500-states", "Texas")?.fact?.text).toMatch(/back from California in 2026/);
      expect(entry("fortune500-states", "Texas")?.fact?.text).not.toMatch(/2024/);
      expect(entry("fortune500-states", "Pennsylvania")?.fact?.text).not.toMatch(/U\.S\. Steel|Heinz/);
      expect(entry("fortune500-states", "Virginia")?.fact?.text).not.toMatch(/Amazon/);
    });
    it.each([
      // Sputnik's country is "russia" as players say it; West Germany's Azur is "germany"'s; ESA and Europe are free.
      ["first-satellites", "russia", "correct Soviet Union"],
      ["first-satellites", "ussr", "correct Soviet Union"],
      ["first-satellites", "germany", "correct West Germany"],
      ["first-satellites", "britain", "correct United Kingdom"],
      ["first-satellites", "india", "near India"],
      ["first-satellites", "north korea", "near North Korea"],
      ["first-satellites", "esa", "unknown"],
      // A country the timeline leaves out may have a first it doesn't list: free.
      ["first-satellites", "iceland", "known"],
      ["instant-noodles", "korea", "correct South Korea"],
      ["instant-noodles", "usa", "correct United States"],
      ["instant-noodles", "taiwan", "near Taiwan"],
      ["instant-noodles", "hong kong", "known"],
      // Short forms as people say them; a public university or a foreign one is free.
      ["university-endowments", "harvard", "correct Harvard University"],
      ["university-endowments", "mit", "correct Massachusetts Institute of Technology"],
      ["university-endowments", "upenn", "correct University of Pennsylvania"],
      ["university-endowments", "penn", "correct University of Pennsylvania"],
      ["university-endowments", "notre dame", "correct University of Notre Dame"],
      ["university-endowments", "johns hopkins", "correct Johns Hopkins University"],
      ["university-endowments", "john hopkins", "correct Johns Hopkins University"],
      ["university-endowments", "duke", "near Duke University"],
      ["university-endowments", "brown", "near Brown University"],
      ["university-endowments", "nyu", "near New York University"],
      ["university-endowments", "berkeley", "known"],
      ["university-endowments", "michigan", "known"],
      ["university-endowments", "oxford", "known"],
      // New York alone is no alias; as the first words of NYU's name it asks, free unless confirmed.
      ["university-endowments", "new york", "near? New York University"],
      ["university-endowments", "boston", "choose Boston College | Boston University"],
      ["university-endowments", "uchicago", "near University of Chicago"],
      ["university-endowments", "u chicago", "near University of Chicago"],
      ["university-endowments", "u of penn", "correct University of Pennsylvania"],
      ["university-endowments", "vandy", "near Vanderbilt University"],
      ["fortune500-states", "texas", "correct Texas"],
      ["fortune500-states", "washington", "near Washington"],
      ["fortune500-states", "massachusetts", "near Massachusetts"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("Jan 1, third round (Jan 12 and 15, spares for Jan 18)", () => {
    // What players type on the third round's lists, judged with the committed lexicon.
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    const entry = (id: string, name: string) => [...built(id).answers, ...built(id).extras].find((e) => e.name === name);
    it("population-2100: WPP 2024 for every row, Pakistan #3, Bangladesh #10 over Egypt #11, no region rows", () => {
      // The page's "UN Forecast 2024" table was mostly WPP 2022 (list judge, Jan 1): Egypt showed as #10 and Bangladesh
      // as #13, so a right answer cost a life; Nigeria sat third.
      expect(built("population-2100").answers.map((e) => e.name)).toEqual([
        "India", "China", "Pakistan", "Nigeria", "Democratic Republic of the Congo", "United States", "Ethiopia",
        "Indonesia", "Tanzania", "Bangladesh",
      ]);
      expect(entry("population-2100", "Pakistan")).toMatchObject({ rank: 3, value: "511,000,613" });
      expect(entry("population-2100", "Bangladesh")).toMatchObject({ rank: 10, value: "208,596,514" });
      expect(entry("population-2100", "Egypt")).toMatchObject({ rank: 11, value: "201,895,187" });
      expect(entry("population-2100", "Philippines")).toMatchObject({ rank: 19, value: "114,221,913" });
      expect(built("population-2100").source?.dataAsOf).toMatch(/Prospects 2024/);
      expect(entry("population-2100", "Nigeria")?.fact?.text).not.toMatch(/third/);
      // "Latin America and the Caribbean" came in by its link's text, as "Latin America", at #2.
      for (const region of ["World", "Asia", "Africa", "Latin America", "Sub-Saharan Africa"]) {
        expect(entry("population-2100", region), region).toBeUndefined();
      }
    });
    it("diamond-countries: Kimberley Process 2024, Sierra Leone #10 over Tanzania #11; non-producers say none", () => {
      expect(entry("diamond-countries", "Sierra Leone")).toMatchObject({ rank: 10, value: "573,983 carats" });
      expect(entry("diamond-countries", "Tanzania")).toMatchObject({ rank: 11, value: "373,679 carats" });
      // Australia's line read like missing data to the player who knows Argyle (list judge, Jan 1).
      expect(entry("diamond-countries", "Australia")?.value).toBe("none since the Argyle mine closed in 2020");
      // India's and Venezuela's figures were undated MineralsUK ones; the Kimberley Process has 0.00 for both in 2024.
      for (const c of ["India", "Venezuela"]) expect(entry("diamond-countries", c)).toMatchObject({ rank: 0, value: "none reported" });
      expect(entry("diamond-countries", "Belgium")?.value).toBe("none reported");
      expect(entry("diamond-countries", "Republic of the Congo")?.rank).toBeGreaterThan(10);
    });
    it("oldest-populations: CIA 2024, San Marino #10 over three tied at #11; dependencies are free", () => {
      expect(entry("oldest-populations", "Monaco")).toMatchObject({ rank: 1, value: "56.9 years" });
      expect(entry("oldest-populations", "San Marino")).toMatchObject({ rank: 10, value: "46.1 years" });
      for (const c of ["South Korea", "Latvia", "Romania"]) expect(entry("oldest-populations", c)).toMatchObject({ rank: 11 });
      for (const d of ["Saint Pierre and Miquelon", "Hong Kong", "Puerto Rico", "Saint Helena, Ascension, and Tristan da Cunha"]) {
        expect(entry("oldest-populations", d), d).toBeUndefined();
      }
      // Vatican City is on no row: it cost a life as "outside the top 196" (list judge, Jan 1).
      expect(entry("oldest-populations", "Vatican City")).toBeUndefined();
      expect(read("oldest-populations", "vatican")).not.toMatch(/^near/);
      expect(read("oldest-populations", "holy see")).not.toMatch(/^near/);
      expect(entry("oldest-populations", "Japan")?.fact?.text).toMatch(/statistics bureau/);
    });
    it("least-dense-countries: fewest people per km², Mauritania #10 over Kazakhstan #11; dependencies are free", () => {
      const p = built("least-dense-countries");
      expect(p.lowerIsBetter).toBe(true);
      expect(p.debut).toBeUndefined();
      expect(p.source?.dataAsOf).toMatch(/2024/);
      expect(entry("least-dense-countries", "Mongolia")).toMatchObject({ rank: 1, value: "2.2 per km²" });
      // Density cells the page didn't recompute (list judge, Jan 1): Namibia showed 3.3, Botswana 5.6, Canada 4.5.
      expect(entry("least-dense-countries", "Namibia")?.value).toBe("3.7 per km²");
      expect(entry("least-dense-countries", "Botswana")?.value).toBe("4.4 per km²");
      expect(entry("least-dense-countries", "Canada")?.value).toBe("4.4 per km²");
      expect(entry("least-dense-countries", "Mauritania")).toMatchObject({ rank: 10, value: "5.0 per km²" });
      expect(entry("least-dense-countries", "Kazakhstan")).toMatchObject({ rank: 11, value: "7.6 per km²" });
      for (const d of [
        "Greenland", "Falkland Islands", "Western Sahara", "United States Minor Outlying Islands",
        "Saint Helena, Ascension and Tristan da Cunha", "Åland", "Cocos Islands", "Easter Island", "Akrotiri and Dhekelia",
        "Saint Barthélemy",
      ]) {
        expect(entry("least-dense-countries", d), d).toBeUndefined();
      }
      for (const c of ["Suriname", "Guyana"]) expect(entry("least-dense-countries", c)?.fact?.text, c).toMatch(/South America/);
    });
    it.each([
      ["population-2100", "drc", "correct Democratic Republic of the Congo"],
      ["population-2100", "congo", "choose Democratic Republic of the Congo | Republic of the Congo"],
      ["population-2100", "usa", "correct United States"],
      ["population-2100", "brazil", "near Brazil"],
      ["population-2100", "latin america", "known"],
      ["diamond-countries", "drc", "correct Democratic Republic of the Congo"],
      ["diamond-countries", "congo", "choose Democratic Republic of the Congo | Republic of the Congo"],
      ["diamond-countries", "india", "near India"],
      ["diamond-countries", "belgium", "near Belgium"],
      ["oldest-populations", "korea", "near South Korea"],
      ["oldest-populations", "hong kong", "known"],
      ["least-dense-countries", "greenland", "known"],
      ["least-dense-countries", "russia", "near Russia"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });

  describe("coverage audit, Jan 11 new lists", () => {
    // Blind guesses, a casual player's and a fan's, on population-2100, diamond-countries and university-endowments:
    // each of these found nothing or said the answer isn't on the list. Patched into the built files (no rebuild) and
    // kept in intent.ts (COUNTRY_FORMS for the country names).
    const built = (id: string): Puzzle => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
    const read = (id: string, guess: string) => {
      const r = judgeGuess(guess, built(id), new Set(), lex);
      if ("entry" in r) return `${r.kind}${"corrected" in r && r.corrected ? "?" : ""} ${r.entry.name}`;
      if (r.kind === "typo") return `choose ${r.suggestions.join(" | ")}`;
      if (r.kind !== "unknown") return r.kind;
      return r.known ? "known" : r.vague ? "vague" : "unknown";
    };
    it.each([
      ["university-endowments", "harvard college", "correct Harvard University"],
      ["university-endowments", "yale college", "correct Yale University"],
      ["university-endowments", "u of chicago", "near University of Chicago"],
      ["university-endowments", "washington u", "near Washington University in St. Louis"],
      ["university-endowments", "southern cal", "near University of Southern California"],
      ["university-endowments", "gw", "near George Washington University"],
      ["university-endowments", "cwru", "near Case Western Reserve University"],
      // Zimbabwe's everyday short form; the colonial names of two of the top ten, as British Honduras is Belize's.
      ["diamond-countries", "zim", "correct Zimbabwe"],
      ["diamond-countries", "southern rhodesia", "correct Zimbabwe"],
      ["diamond-countries", "south west africa", "correct Namibia"],
      ["population-2100", "pak", "correct Pakistan"],
      ["population-2100", "zim", "near Zimbabwe"],
    ])("%s: %s -> %s", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
    it("intent.ts keeps them for the next rebuild", () => {
      const has = (id: string, name: string, alias: string) => INTENT[id]?.same?.[name]?.includes(alias);
      const form = (country: string, alias: string) => COUNTRY_FORMS.some((f) => f[0] === country && f.includes(alias));
      expect(form("Zimbabwe", "Zim")).toBe(true);
      expect(form("Zimbabwe", "Southern Rhodesia")).toBe(true);
      expect(form("Namibia", "South West Africa")).toBe(true);
      expect(form("Pakistan", "Pak")).toBe(true);
      expect(has("university-endowments", "Harvard University", "Harvard College")).toBe(true);
      expect(has("university-endowments", "Yale University", "Yale College")).toBe(true);
      expect(has("university-endowments", "University of Chicago", "U of Chicago")).toBe(true);
      expect(has("university-endowments", "Washington University in St. Louis", "Washington U")).toBe(true);
      expect(has("university-endowments", "University of Southern California", "Southern Cal")).toBe(true);
      expect(has("university-endowments", "George Washington University", "GW")).toBe(true);
      expect(has("university-endowments", "Case Western Reserve University", "CWRU")).toBe(true);
    });
    it.each([
      // With the retrain: the new forms find their country on lists that don't carry them yet, to confirm.
      ["countries-population", "zim", "near? Zimbabwe"],
      ["countries-population", "pak", "correct? Pakistan"],
      ["countries-population", "south west africa", "near? Namibia"],
      ["countries-population", "southern rhodesia", "near? Zimbabwe"],
      // Rhodesia alone stays a former state, free; Bái's "Pak" is still Bái.
      ["countries-population", "rhodesia", "known"],
      ["chinese-surnames", "pak", "near Bái"],
      // Unchanged on traded-currencies (Jan 1's daily): a COUNTRY_FORMS line for Botswana or Lesotho made these free.
      ["traded-currencies", "botswana", "near? Botswana pula"],
      ["traded-currencies", "lesotho", "near? Lesotho loti"],
    ])("%s: %s -> %s (retrained lexicon)", (id, guess, want) => {
      expect(read(id, guess)).toBe(want);
    });
  });
});

describe("the pipeline's hand-written tables", () => {
  // Nov 17: car-models in scripts/intent.ts gave "BMW 3 Series" and "Mercedes-Benz C-Class" twice from Nov 8. The second
  // key replaced the first without a word, so "bmw 3" was lost; oxlint's default only warns.
  it("give no key twice", () => {
    const root = join(import.meta.dirname, "..");
    const r = spawnSync(join(root, "node_modules", ".bin", "oxlint"), ["-A", "all", "-D", "no-dupe-keys", "scripts", "src"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(`${r.stdout}${r.stderr}`).not.toMatch(/no-dupe-keys/);
    expect(r.status).toBe(0);
    // Alone oxlint takes a tenth of a second; beside 50 test workers it once took over 5 s, vitest's default (Nov 22).
  }, 30_000);
});
