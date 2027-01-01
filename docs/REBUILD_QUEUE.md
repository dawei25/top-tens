# Rebuild queue

Changes that need a full `npm run build:puzzles`. Batch them: do the code/data work, tick it here, and run one
rebuild when the batch is ready (then `scripts/validate.ts`, `npm test`, commit `public/puzzles`, republish).

Pure UI or matcher changes don't belong here; they ship without a rebuild.

**Test phase:** iterate with `npm run build:test` (10 lists, under a minute from cache). Items marked "test set"
are live on those 10 only; a full `npm run build:puzzles` before launch applies everything to all 82.

## Pending

- [x] **film-directors: rebuild before its first day** (coordinator, Dec 14). Avengers: Doomsday opens Dec 18 and
      adds to the Russo brothers' total (and the page may move Favreau, #10, or Abrams, #11). Rebuild it alone once the
      page has the film's gross, re-check #10 against #11 and the facts that quote totals, and re-run its list judge if
      the top 10 moves. Not before the week of Jan 4 in any case (its verdict).
      **Rebuilt Dec 25** (data agent) from the page as edited Dec 23: the Russos $6.91 to $7.99 billion, still #4, $86
      million behind Nolan; the same ten in the same order, #10 Favreau ($4.68 billion) over #11 Abrams ($4.64
      billion) as before, and no fact quotes a total. Doomsday is still in cinemas ($1.253 billion by Dec 24 per its
      article), so the Russos pass Nolan once the page catches up: refetch the page (drop its `.cache/wiki` file) and
      rebuild film-directors alone just before its day to show that.
- [x] **film-directors: refetch and rebuild on the Jan 1 run** (coordinator, Dec 25). Proposed for Tue Jan 5. The
      weekly run of Fri Jan 1 drops `.cache/wiki`'s file for "List of highest-grossing film directors", rebuilds
      film-directors alone, re-checks #3 and #4 (the Russos and Nolan) and #10 against #11, and commits. Not later than
      Jan 3 (never today's or tomorrow's daily). If its day moves, do it two days or more before the new day.
      **Rebuilt Jan 1** (data agent, 19 requests, from an empty cache): the Russos are #3 ($8,451,542,569, Doomsday
      counted) and Nolan #4 ($8,071,643,679); the page still leaves out The Mandalorian and Grogu (Favreau $4,336,018,074,
      #14 there; the film's article still says $345.8 million), so the override keeps Favreau #10 ($4,681,818,074) over
      Abrams #11 ($4,637,580,337). Top 10: Spielberg, Cameron, Russos, Nolan, Jackson, Bay, Yates, Scott, Burton,
      Favreau. No fact quotes a rank or a box-office total (Cameron's "three films over $2 billion" and Spielberg's "one
      of 22 EGOTs" still read so in their articles). The empty cache cost #11 Abrams his 9 redirect aliases; they are
      back as topic aliases, and no other entry lost one. Francis Lawrence #13 rose to $4.37 billion.

- [ ] **The Wikipedia cache is gone (Jan 1): a rebuild from it loses ranks 11+ aliases.** The container that held
      `.cache/wiki` was replaced around Dec 28, and ranks 11+ only read redirects already in the cache. Any list rebuilt
      now from an empty cache drops the redirect aliases of its ranks 11 and beyond (film-directors lost Abrams' 9; the
      data agent put them back as topic aliases). Before rebuilding an existing list, compare its old and new built
      files' aliases below #10 and restore what dropped, or rebuild the cache first with a slow full run
      (`npm run build:puzzles`, one fetcher at a time, about 10 minutes per 400 requests).
- [ ] **Jan 1 judges and coverage audit: what's left** (fixes that didn't need a rebuild are built; aliases.test.ts
      "coverage audit, Jan 11 lists" and "list judge, spain-cities (Jan 1)").
      - **Matcher (coordinator, `src/game/match.ts`), each with a bank-wide compare before merging:** a title with a
        year after it ("akira 1988", "spirited away 2001") could drop the year when the rest names an answer (careful:
        "blade runner 2049", "1917"); "conan movie" is unknown though "conan" works; "evangelion 1.0" offers Thrice
        Upon a Time; a make's short form ("vw") could read as the make when the make has more than 4 entries; "chili"
        on a country list could offer Chile as Fathom does; "okla city"; on spain-cities "mallorca" and "gran canaria"
        could offer Palma and Las Palmas (not as aliases); "X, country" goes outside the region (`kindLead`, europe-cities'
        "guadalajara" is Mexico's); a known name typed whole ("texas", "wisconsin" on university-endowments) should
        stay free instead of offering a private school that contains the word (TCU); a territory left off a
        countries-only list could say "Hong Kong isn't a country here." (open since the Nov 13 life-expectancy judge).
      - **`figurelessCountries` (validate.ts warning, Jan 1) flags 19 lists:** mostly uninhabited or counted-elsewhere
        dependencies. The closest to the Vatican bug, fix at each list's next rebuild: countries-exports (North Korea,
        Liechtenstein, Monaco, Vatican City), coldest-countries (Taiwan), immigrant-countries (Kosovo), rail-countries
        (Palestine, Kosovo). Pipeline: `skip` could ignore accents and commas (least-dense-countries needed the table's
        own spellings of six dependencies); it changes every list's skips, so with a bank-wide compare.
      - **Coverage audit of the new lists (Jan 1), left open:** "kongo" (German, Dutch, Scandinavian spelling) is
        unknown while "congo" offers both: add "Kongo" beside `["Congo", "Congolese"]` in build.ts `curated()` (it can't
        go in COUNTRY_FORMS, one country per form). "bechuanaland" and "basutoland" for Botswana and Lesotho: held back
        because the retrain made "botswana" and "lesotho" free on traded-currencies (Jan 1's daily); add them after
        Jan 2 and check those readings. Matcher: "colombia" on university-endowments is blocked as a known country name
        though it is one slip from Columbia; on a list with no country answers, a country one typo from an answer
        could ask "did you mean".
      - **university-endowments:** NACUBO's fiscal 2026 study comes out mid-February 2027 and will likely change #10
        and #11 (WashU passes Northwestern on the universities' own figures): refetch before any rerun after that.
      - **universe-elements (before Jan 23):** show a labelled figure for the common misses from the page's "Most
        abundant nuclides in the Solar System" table (aluminium 58 ppm and sodium 33 ppm are single-isotope, so whole
        elements; calcium-40 and argon-36 as "about"); a hydrogen fact about stars or the Big Bang (it repeats the
        crust and body lists); "nickle" as a slip.
      - **life-expectancy-countries:** the blue-zone places ("ikaria" offers Italy) as `knownNames`, then a retrain.
      - **broadway (free play):** its running shows' counts are from Oct 25 (Chicago 11,808, live 11,879); below #10
        five shows changed places. Drop the "Spooky Mormon Hell Dream" alias (a song). Refetch at its next rebuild;
        The Book of Mormon passes Oh! Calcutta! (#8/#9) around Mar 20, 2027.
      - **americas-population (free play):** South Georgia and Bouvet Island say "isn't in the Americas", but the UN
        regions put both in South America: make them free.
- [ ] **films-gross: Avengers: Doomsday** (missed guesses, Dec 25-29). Released Dec 18, 2026 and at $1.25 billion by
      Dec 24, it isn't in the built list. Refetch the page and rebuild films-gross alone when it next runs (compare ranks
      11+ aliases, above), and check the top 10 against #11.
- [ ] **Lexicon: a misspelling redirect isn't a name of its own** (coordinator, Dec 25; needs a lexicon retrain and a
      bank-wide compare). us-cities-1900 carries Wikipedia's redirect "Cincinatti", so the retrained lexicon made it a
      known name, and on world-series-wins "cincinatti", "cincinati" and "cinncinnati" stopped offering the Cincinnati
      Reds (free now, no life). Proposal: an alias the bank stores as a misspelling of its own entry's name goes into
      `slips` only, not into the known names. A matcher fallback (judge the word the slip stands for) was tried and
      dropped: it changed 3,525 guesses bank-wide, many against the natural reading ("americans" offered American Dad!).
      Before merging, compare old and new on every stored single-word slip (each one-word alias the lexicon stores as a
      slip of a one-word name, judged on every list with that name as a word).
- [ ] **Dec 14 list judges: what waits for later rebuilds** (data agent). The fixes on germany-cities, tech-companies,
      anime-films, switch-games, africa-area and spanish-countries are built (aliases.test.ts "list judges, Dec 14").
      - **Text rows ranked below the table (validate.ts `textRowsBelowTable`, a warning):** a famous name ranked from
        another article's text takes a rank below the table's last row, as if the ranking ran that far, when the table
        stops at its own top N. youtube-videos (13 rows), painters (17), fiction-authors (2: Harper Lee, Colleen
        Hoover), monuments (2: Tower Bridge #52, Buckingham Palace #53). Fix at each list's next rebuild with
        `unranked: true` on those text rows (as film-directors has). Set it together with the rebuild, not before: in
        topics.ts alone it silences the warning while the built file still shows the ranks.
        **monuments (Dec 23 daily) is safe to leave until then:** both rows are misses either way (the same life, the
        same dated figure); only the "#52"/"#53" overstates how far the ranking goes. Its Blitz day is not Dec 23
        (films-gross is), and in Blitz the figure scores the same, ranked or not. Rebuild it after Dec 23.
      - **solar-countries, "congo": fine as is.** With DR Congo free there (`skip`, no figure), "congo" asks "did you
        mean Republic of the Congo?" instead of offering both. Nothing is lost without confirming the full name, DR
        Congo by its own names ("dr congo", "drc", "congo kinshasa") is free and said plainly, and the list is free
        play. A guess that confirms Republic of the Congo meant it.
      - **capitals, high-capitals and languages were patched, not rebuilt** (Dec 14): the noun-and-place junk aliases
        ("Capital of Russia", "Indian language") were removed from the built files by hand, and topics.ts lists them in
        `junkAliases`. A rebuild from today's cache loses ranks-11+ redirect aliases (the redirect pages are no longer
        in `.cache/wiki`: capitals 524 to 127, high-capitals 603 to 299) and moves languages' category extras (a
        separate "Punjabi" beside Western Punjabi, 4 out, 2 in). A real rebuild needs those redirect pages back, or
        the loss accepted; compare with the patched files first. languages is the Dec 24 Blitz.
      - **Partial figures in a page's notes:** switch-games now shows "Japan only" where the notes say so and leaves
        Minecraft free (its figure is three countries' physical copies). Nothing checks this class elsewhere: a row
        whose footnote limits its figure to some countries reads as a worldwide total.

- [ ] **Dec 14 coverage audit (batch 3): what waits for later rebuilds** (data agent). Built: switch-games,
      military-personnel, solar-countries, anime-films, tech-companies, africa-area, italy-cities, film-directors,
      state-income, state-capitals (aliases.test.ts "coverage audit, Dec 14").
      - **Ranks past 10 below an unranked figure (validate.ts `rankedBelowUnranked`, a warning before Dec 14):**
        car-countries (from #30: Taiwan's 2024 figure), islands (#24: Visayas), lakes (#16: Lake Maracaibo), rivers
        (#76: Snake River). At each list's next rebuild, either set `rankedTop` where the ranking stops being true (an
        older figure of a growing count is a floor: leave a margin, as solar-countries does), or, where the unranked
        row measures something else (Visayas is an island group, not an island), make that row free or give it a note.
        It errors once the list is rebuilt. pharma-companies (`rankedTop` 17) and container-ports (33) are done (batch
        4, Dec 14). The check compares the figures as shown, so a tie at the shown precision hides a beaten rank:
        Jeddah's 5.6 million (2023: 5,586 thousand) beat #34 Yingkou's 5.6 million (5,560) without a warning. When
        cutting, read the near-equal rows' figures on the page.
      - **container-ports was patched, not rebuilt (batch 4):** a rebuild from today's cache gives Tokyo (unranked)
        about 33 new aliases from redirects cached since its last build ("Tokyo, Japan", "Tokyo prefecture", "JP-13",
        "Tokei", "To kyo"...). Review them at its next rebuild; a code like "JP-13" and the old romanizations are not
        what a player types for the port.
      - **military-spending lost its armed-force readings:** the lexicon no longer gives an armed force a country
        (aliases.ts `armedForce`), so "people's liberation army" and "korean people's army" are free there ("isn't in
        this ranking") until its next rebuild; its own redirects keep "idf" and "israel defense forces". Give it
        military-personnel's armed-force aliases then (topics.ts, the Russia, Japan, Pakistan... lines). It had them
        only since military-personnel existed (Dec 14); military-spending is the Dec 25 Blitz.
      - **Plain words after the batch 4 cuts:** "baxter", "vertex", "colon", "valencia" and "balboa" became plain (their
        only ranked names lost their rank), so alone they no longer offer a free entry with no figure: "valencia"
        (Antonio or Enner Valencia) on premier-league-goals, "vertex" and "baxter" on companies-revenue, "baxter" on
        youtube-channels. Full names still match. That is the lexicon's rule for unranked pool members; it worked
        before only because container-ports ranked the port of Valencia.
      - **Country junk on older lists (validate.ts `countryJunkAliases`, a warning):** about 27 lists still carry a
        regime, a region or a language as a country's alias ("Sisi regime"); the build drops them at each rebuild.
      - **Shared forms that reach other lists at their rebuild:** "Eternal City" (Rome, CITY_FORMS) on the other city
        lists, "WA State" and "Wash." (STATE_FORMS) on the other state lists. Free there meanwhile ("wash" is a known
        name). "RDC" and "Belgian Congo" already work everywhere through the lexicon's country aliases.

- [ ] **Dec 21 week audit (Dec 11): bank-wide follow-ups.** Fixed on the eight lists that run next; the rest wait
      for a full rebuild.
      - "united state" finds nothing on any country list (both words generic, and one slip in a 5-letter word is
        another word): a country alias for the United States, as immigrant-countries now has.
      - A film typed with its year ("Frozen 2 (2019)") finds nothing on animated-films, films-gross, us-box-office,
        expensive-films, pixar-films: "<title> <year>" aliases from each table's year, as christmas-films now has.
      - film-series: each series' film titles as aliases ("batman returns", "toy story 3"). The matcher offers the
        series to confirm meanwhile (`seriesHead`); aliases would count them at once.
      - US state nicknames and colonial names on every US-state list (first-states has them); `STATE_FORMS` and
        `STATE_JUNK` (us-coastline) on us-states-area, us-states-population, us-states-gdp.
      - Junk redirect aliases seen in the old-vs-new comparison ("Sisi regime" on a country, "Ranked lists of UAE
        Emirates"): drop redirects that name a list, a regime or a period rather than the place.
      - body-elements: masses in g or mg rather than decimals of a kg; the "a trace" rows' superscript exponents
        (Gold 2×10⁻⁷ kg) parsed into real figures.

- [ ] **populous-islands, Luzon and Mindanao figures** (judge, Dec 5; re-judged daily list): Luzon's 64.3 million and
      Mindanao's 27.4 million look like whole island-group totals (the list's 19 Philippine islands add up to more than
      the country). Check against the page at its next fetch; the top 10 holds either way, only #4 and #5 might swap.
      Also in `src/game`: the typos "indonesa", "indonsia" and "japn" cost nothing but don't open the country's islands.

- [x] **populous-islands, fix first** (judge, Nov 20; fixed Nov 20, Salsette 15.1 million from the 2011 census, Hispaniola #10; needs a quick re-judge): Salsette's 23.7 million is tagged "citation needed" in its own
      article and decides #10. Override it with a sourced figure (the 2011 census total for the island's cities, about
      15 million), which makes Hispaniola #10 and Sri Lanka #11 (no tie); give Hispaniola a fun fact naming Haiti and
      the Dominican Republic. Also: "australia" should be free (it offers Tasmania), "zanzibar" should land on Unguja,
      and "united states" should read as a country as "usa" does. Then a quick re-judge.

- [ ] **Dec 6-13 audit (Nov 20): what's left for other rebuilds.** brands, gold-reserves, coldest-countries,
      nuclear-countries, elements-crust and film-series are rebuilt with their fixes (aliases.test.ts "Dec 6-13 audit").
      - **f1-wins-by-country, at its post-finale refresh** (**done Jan 1**: rebuilt after the finale with all three,
        facts rewritten about F1, `dataAsOf`; guards in "Dec 6-13 audit"): the source fixes are in, not built: "west germany"
        (intent.ts), "aus"/"oz" (COUNTRY_FORMS), and "none" for a country with no win (`unlistedValue`; Japan, China,
        Bahrain). A trial build had all three and the same top 10. Add their guards to "Dec 6-13 audit" when it is
        built; its facts rewrite and `dataAsOf` are in the item below.
      - **The lexicon retrain (item below)** makes brands' `knownNames` live: "sprite" stops being offered as Stripe,
        and Red Bull, Fanta, Diet Coke, iPhone, Heineken, Burberry say "isn't in this ranking". The audit's test judges
        with them learned already.
      - **Pipeline changes for every list's next rebuild:** an alias that is only a company suffix is dropped (validate.ts
        errors on one; no committed list has one now); a topic's `aliases` reach unranked entries too (build and
        validate.ts warn on a name that is no entry); `rename` renames universe members (world-heritage-countries will
        show Turkey, as it asks); COUNTRY_JUNK has the coldest judge's Mongolia, Kyrgyzstan and Tajikistan redirects;
        country forms Tajik, Tajikistani, Turkmen and Lietuva. New options, used so far on one list each:
        `unlistedValue`, `shownAs`.
      - **Left open:** gold-reserves' Canada (the most common costly miss without a figure) has no source on the Gold
        reserve page for a note; elements-crust's trace elements could show the page's own rank (#83 xenon to #94
        neptunium) instead of "a trace"; film-series' The Hunger Games total goes stale as Sunrise on the Reaping
        earns (refresh at its next rebuild, before any rerun after Avengers: Doomsday on Dec 18).

- [ ] **Re-judged Nov 20, fixes for their next rebuild** (all free play now, no day at risk):
      super-bowl-wins: the list's own subject reaches Washington through a "Football Team" alias (drop it; no generic
      words as aliases), about 16 junk aliases (a radio network, a training centre), and two common forms missing
      (a misspelt 49ers, a short Washington nickname). ballon-dor-countries: three junk aliases from the shared country
      list. Both, and f1-wins-by-country and tourism: top-10 facts are general country trivia, not about the topic.
      f1-wins-by-country (still a daily list): refresh after the Dec 6 finale before it runs. **Done Jan 1** (facts
      about F1 too).
- [ ] **Coordinator, src/game/state.ts:** a miss below a tie at the bottom of the ranked rows says "outside the top
      18" when 20 rows are ranked (super-bowl-wins: three teams tie at #18); it should count the ranked rows.

- [ ] **tourism: the UAE's figure is Dubai's alone** (list judge, Nov 20): the UAE row shows Dubai's arrivals; drop the
      figure or use a UAE-wide one, with a guard. Also: its top-10 facts repeat other lists' country facts (travel
      facts would fit), and China, the guess most people make, costs a life with no figure and no reason (a miss note
      needs a puzzle-format field: coordinator's call). Free play only now, so no day is at risk.
- [x] **Lexicon: regenerate with the Nov 20 candidates after Nov 21, and before Dec 6** (done Nov 22: retrained as
      the Nov 22 branch's last commit, after the matcher's country aliases and kind words won back what it cost; goes
      live by date, from Nov 26; merged Nov 26 18:30 HKT; guards in docs/IMPROVE.md's Nov 22 rows). Brands' known
      names, language names free on languages-countries, "sorani", Cusco, El Alto and Tok Pisin are live with it.
      Left after the fix, all minor: Honda's divisions on car-makers ("Honda Marine Group", "Honda Clio"),
      "Irlandia" on life-expectancy-countries, "Ingerland" on golf-countries, out-of-region forms on europe-cities
      ("Mumbai Island", "Addis Ababa, ET"), "Singapore Island" on high-capitals, "Google Inc Class A" on
      market-cap-peak, "Spider-Man Universe" on us-box-office ("Hawaiian" on Fathom's US-state rounds was fixed Nov 26:
      Hawaii's form in scripts/fathom/lists.ts); accepted:
      "monaco city", "spidey", "caterpillar", "iron".

- [x] **Lexicon retrain held back (Nov 19), until happiest-countries' day (Nov 20) has passed.** Done Nov 22 with the
      item above (one retrain does both).

- [ ] **Famous names count on concert-tours and tiktok-accounts** (painters agent, Nov 18), once their days pass
      (concert-tours is Nov 19's daily, tiktok-accounts Nov 20's legacy Blitz): Born This Way Ball, Reputation, Justice,
      Purpose, Sweetener, Formation, On the Run II and Future Nostalgia read "Not one of the 67 concert tours here";
      Taylor Swift, Ronaldo, Kim Kardashian, Ariana Grande and Bieber are free on tiktok-accounts. Same treatment as
      painters (CLAUDE.md data rules). Also seen: richest-people (Sam Altman, Tim Cook, Jamie Dimon, Aliko Dangote, Safra
      Catz), instagram (Jungkook, Jisoo, Gigi Hadid, Emma Watson, Tom Holland), broadway (Mean Girls, Into the Woods,
      Sweeney Todd, Company) read "not one of the ... here". athletes-earnings (Nov 28) keeps Federer, Jordan and others
      free by a cycle 4 judge call; validate.ts warns on it, netflix-seasons and tiktok-accounts.

- [ ] **Fathom: enforce the two-lines rule** (sweep and timer, Nov 17): at 320x400 three questions put LOCK IN 11px under
      the keyboard (hot-dog-eating-record, record-transfer-fee, old-faithful-interval): shorten their definitions, and add a
      320x400 check beside the 375x400 one. the browser suite only checks that LOCK IN stays in view at
      375x400; two questions took three lines without failing. Add a check that every question and definition fit in two
      lines at 375px. Also set `left-handed-share`'s verdict to keep (its drop was for an older question with that id).

- [ ] **Matcher (coordinator), from the Nov 17 audit:** on car-models a make alone ("honda") offers two top-10 models
      (fine, a choice); on franchise lists a game title known elsewhere that starts with a top-10 series' name ("Mario
      Party DS") still says it isn't in this ranking: let a top-10 series' name at the start of a title count there.

- [x] **Before they run** (done Nov 17): athletes-earnings (Nov 28), car-models (Dec 3, two duplicate keys in scripts/intent.ts since
      Nov 8), game-franchises (Dec 4) need the same freshness and coverage audit the other picks had (Nov 17).

- [ ] **Every gazetteer country in the lexicon's country set** (matcher agent, Nov 13): the guard that keeps a country's
      name off longer names that contain it only knows the 195 countries the lexicon has another form for. 65 others
      (Andorra, San Marino, Togo, Bermuda, Jersey...) still land on such names ("togo" is Chooks-to-Go, "bermuda" The
      Bermuda Triangle). Fix in `scripts/lexicon.ts`; regenerating the lexicon changes matching on every list, so do it
      when no daily is at risk and check today's and tomorrow's lists read as before.

- [ ] **Shared forms from the Nov 13 coverage audit** (apply at each list's next rebuild): Korean city spellings
      (Pusan, Taegu, Inchon, Kwangju, Taejon), Wagga and Coffs, "Lux" for Luxembourg, one San Marino redirect in the
      shared junk list.

- [ ] **Shared forms from the Nov 13 builds** (apply at each list's next rebuild): "Aus"/"Oz" and "Lux" in
      COUNTRY_FORMS; the Australian city short forms in CITY_FORMS; Australia in the state/province list used by place
      facts; the new shared junk entries.

- [ ] **Launch-week missed guesses (Nov 13), data hint:** stadiums: a team's nickname alone ("dodgers") doesn't
      reach its stadium (Dodger Stadium, #210); the full name does. Add team nicknames for stadiums whose team is
      unambiguous, as the judge did for some. Wingstop typed again (see below).

- [ ] **Launch-week missed guesses (Nov 12), data hints** (one browser each; build when the list is next rebuilt):
      languages: "arab" should reach Modern Standard Arabic: the intent.ts short form is in (Nov 19), not built
      (languages wasn't in the Nov 19 batch); add its guard to aliases.test.ts when it is. On empires "arab" offers the
      Arab caliphates, built Nov 19 (aliases.test.ts "missed guesses, Nov 18"). fast-food-chains: Wingstop (about 2,500 locations) isn't in the source table; check whether the page's
      other tables have it before adding it by hand. sports-leagues: "indian cricket league" finds nothing, though
      the Indian Premier League (#12) is there; consider "indian cricket league" as an intent alias.

- [ ] **Country lists: UK aliases and redirect junk** (found by the Fathom name-it work, Nov 10). Built country
      lists carry "Northern Ireland", "Scottish" and "Welsh" as UK aliases, and redirect junk such as "Zambian
      sports" and "Mongolian cyclone". Fathom's lists filter them (`scripts/fathom/lists.ts`); TENtacle's country
      lists don't. Decide with the owner whether "Scotland"/"England" should count as the UK on a country list
      (generous) or say "part of the UK" (strict, as Fathom does), then drop the junk at build time with a
      validate.ts check.

- [ ] **Fun facts for the other 72 lists.** The test set's facts were rewritten for fun with full articles and
      Did-you-know hooks; the other 72 lists still have the first-pass facts and need the same rewrite (coordinator,
      only for lists judged daily-worthy). Antarctic Desert has no fact yet.

- [ ] **List judge leftovers** (re-judge each list after the rebuild):
      - **stadiums:** Camp Nou: revisit when the renovation completes (2028-29). The article gives 62,652 while
        stands reopen in phases and 105,000 only as expected; the list keeps 99,354 (#12).
      - Sources still missing: 2025 sales for BMW, Mercedes and Tesla; career points for active NBA stars; Facebook
        follower counts; a deeper city-visitors ranking; 2025 theme-park figures.

- [ ] **`normalize()` and leading "A"** (contract change, needs a full rebuild): "A-Rod" normalizes to "rod"
      because the leading article is dropped, so that alias also catches "rod". Only drop "a" when a word follows it
      with a space, or keep hyphenated forms whole.
      **Also a lone "x"** (missed guesses, Dec 25-29): it normalizes to the numeral 10, so "x box" doesn't meet
      "Xbox". Each Xbox carries an "X Box" alias for now, which makes "x box" the original Xbox (#21 on consoles, a life)
      while "xbox" offers all four. Proposal: keep a lone "x" as a letter when it is the first word ("x box"), and as
      10 after another word ("Final Fantasy X").

- [ ] **europe-population, from Nov 4:** rebuild so it gets `region` and the out-of-region penalty like the other
      regional lists (it was today's daily on Nov 3, so it was only hand-patched then).

- [ ] **Topic ideas parked:** most valuable sports teams (Forbes 2025 ties at #10/#11, Bears and Yankees at $8.2B;
      the 2024 table has no tie but is a year older). Retry when Wikipedia has the 2026 list. Best-selling book
      series (five series tie at #10 with 200 million each). Countries with the most Starbucks stores (owner's pick,
      Nov 5): Wikipedia has no stores-by-country table (no "List of countries with Starbucks stores"; the Starbucks
      article gives totals only).

- [ ] **Junk alias:** "How Bout Dem Cowboys" on the Dallas Cowboys (super-bowl-wins).

- [ ] **Nov 5 pipeline changes not yet on every list** (apply at each list's next rebuild): CITY_JUNK in
      scripts/aliases.ts now holds the city redirects judges found on one city list (schools, clubs, districts,
      demonyms), dropped on every city list; COUNTRY_FORMS gives "St Kitts", "St Vincent", "St Lucia", "Antigua" and
      their other forms to every country list; a universe member merges into the entry its usual name already names
      (tourism's second "Macao" goes; validate.ts only warns on it until then).

- [ ] **Cycle 4 pipeline changes not yet on every list** (apply at each list's next rebuild): "Science in Aotearoa"
      in the shared country junk list (13 country lists); infobox values never replace a stat from a table (lists
      using `values`).

- [x] **Coverage audit (Nov 8) fixes for the protected lists, after Nov 10 16:00 HKT.** The code is in (data agent
      B); only the rebuild of these four is left. Add each guard to scripts/aliases.test.ts once built.
      **Built Nov 10** (these four only, 0 requests): top 10s unchanged; answers languages 286 → 438, music-artists
      129 → 241, canada-cities 100 → 104, coffee-countries 251 (forms). Also: `nameStrip` now applies to
      `nameFromLink` names (it was skipped), `also.nameSplit` takes the ISO cell's other names (Valencian, Flemish,
      Moldovan), Punjabi stays the ranked Western Punjabi, the categories' "Maldivian language" is Dhivehi, and
      spotify-artists' hand list is `SPOTIFY_MORE`, shared with music-artists. Guards: aliases.test.ts "coverage
      audit, protected lists".
      - **languages:** intent.ts gives Indonesian "Bahasa" ("bahasa" was corrected to Bengali), Standard German
        "Deutsch" and Yue Chinese "Yue" (both found nothing). Guards: "bahasa" → Indonesian, "deutsch" → Standard
        German, "yue" → Yue Chinese. Still open, a source for agent A: the ranked table stops near #38, so Polish,
        Dutch, Greek and 60 more well-known languages are unknown, and Sindhi, Catalan and Aramaic are corrected
        into Hindi, Spanish and Arabic. **Fix (agent A, not built):** add
        `{ page: "List of ISO 639 language codes", tables: [0], name: "ISO language names", nameFromLink: true,
        nameStrip: / language$/ }` to `also` (cached; 183 languages with ISO 639-1 codes: Polish, Dutch, Greek,
        Hebrew, Malay, Nepali, Welsh, Zulu, Latin, Catalan, Sindhi, Malayalam; the link gives "Catalan language" for
        "Catalan, Valencian", so `nameStrip` leaves "Catalan"; `also` takes `nameStrip` since Nov 8). Aramaic has no
        639-1 code: `more: { Aramaic: [] }`. Guards: "polish", "malayalam" → their entries, "sindhi" not Hindi.
      - **music-artists:** intent.ts gives Kanye West "Ye" (his legal name); knownNames "6ix9ine" (read as junk).
        Guards: "ye" → Kanye West, "6ix9ine" not junk. Still open: today's chart artists (BTS, Bad Bunny, Billie
        Eilish, Kendrick Lamar...) need an `also` such as "List of most-streamed artists on Spotify". **Fix (agent
        A, not built):** `also` from that page (cached), as spotify-artists reads it: tables [4, 5] by "Artist", the
        yearly top fives (table 0, columns 1-5) and monthly number ones (table 6, columns 1-12); plus spotify-artists'
        hand list (`more`: Morgan Wallen, Sabrina Carpenter, Chappell Roan, Peso Pluma...) and boy bands and girl
        groups by hand (One Direction, NSYNC, TLC). Guards: "bts", "bad bunny", "billie eilish" → their entries.
      - **coffee-countries:** the new COUNTRY_FORMS lines (Columbia, Brasil, Guatamala, Lichtenstein...) apply.
      - **canada-cities:** the new CITY_FORMS lines apply. Still open: provincial and territorial capitals below the
        top 100 (Charlottetown, Whitehorse, Yellowknife) need an `also` source. **Fix (agent A, not built):** no
        capitals table exists ("List of Canadian provincial and territorial capital cities" is no article); add
        `more: { Charlottetown: [], Whitehorse: [], Yellowknife: [], Iqaluit: [] }` (unranked, no figure).

- [ ] **Coverage audit (Nov 8) shared forms on agent A's lists** (apply at each list's next rebuild): COUNTRY_FORMS
      (Columbia, Lichtenstein, Afganistan, Guatamala, Lybia, Kazakstan, Phillipines, Brasil, Republic of Congo, and
      Northern Ireland as the United Kingdom) on billionaire-countries, nobel-countries, gdp-per-capita,
      mcdonalds-countries, landlocked-countries, world-heritage-countries and islands; CITY_FORMS (India's renamed
      cities, China's postal spellings, Europe's own names, US nicknames) on skyscraper-cities.

- [ ] **Nov 8 pipeline changes (data agent A) not yet on every list** (apply at each list's next rebuild):
      - **Merging:** junk aliases no longer count as taken names, and a short form cut from either name never merges
        two rows that link different articles (`shortFormOnly`); a row of an entry's own name is that entry. Before
        it, films-gross had lost 19 films (The Phantom Menace, Spider-Man 3, The Two Towers), animated-films Mugen
        Train, islands China (into Taiwan through its junk "China"). Every list with `also` or categories can gain
        entries it had swallowed: diff each rebuild (a redirect-titled link can split one thing in two, as "Rogue
        One" did: `skip` the short row).
      - **Spellings:** every name with Mecca or Medina gets its other spellings (Makkah, Mekka...), and names with
        letters accents don't cover get a keyboard spelling (Solskjaer, Odegaard, Gudjohnsen, Gross), with the
        surname on lists of people (build.ts SPELLINGS, FOLDS).
      - **Category caps:** a category that fills its cap warns. Still capped, needing `categoryCap` and a rebuild:
        mountains ("Mountains of the Alps", 3,000) and youtube-channels ("YouTubers", 3,000).
      - New options used so far only on their lists: `also.counts` (skyscraper-cities), `also.nameStrip`
        (companies-revenue), `Dated.largest` (video-games), `countryCol` (islands; the matcher reads `country`).

- [ ] **`normalize()` and ø, æ, ð, þ, ł, đ, œ, ß** (contract change, needs a full rebuild): accent-stripping leaves
      them, so "odegaard" never meets Ødegaard. The build now adds keyboard spellings as aliases (FOLDS); folding
      them in `normalize()` itself would cover every typed form and make FOLDS unnecessary.

- [ ] **Coverage audit leftovers on agent A's free-play lists** (no rebuild needed until fixed):
      - **girls-names, boys-names:** today's top names (Liam, Noah, Olivia, Sophia) and the century's top 100 need
        a source with figures (the page has the century's top 50 only); nicknames (Mike, Bob, Liz) want a matcher
        rule that offers the full name to confirm, not a silent alias.
      - **netflix-seasons:** The Queen's Gambit, The Night Agent and Fool Me Once need a sourced views figure (`cited`)
        from their articles; the other Netflix series are free known names already, only their message is left.
      - Messages (UI/matcher): known names and `skip`ped rows still read "Not one of the N ... here" (cable shows on
        longest-running-tv, Manila on skyscraper-cities, past stars on athletes-earnings, palaces on museums); sport
        words on sports-leagues ("basketball") and kinds of product on farm-products ("meat") want the subject-word
        rule; "88888888" on passwords reads as junk; "a-league" normalizes to "league" (the leading-"A" item above).

- [ ] **Cycle 3 pipeline changes not yet on every list** (apply at each list's next rebuild): intent groups wait for
      all their entries, `stripWords` patterns, short forms ending in a little word dropped, new athletes' junk in
      the shared celebrity list and their cached redirects. Also: the French billionaires table links Tanya Saadé
      Zeenny to Jacques Saadé Jr.'s article, so they merge into one entry on richest-people.

## Done

- **Missed guesses, Nov 18** (2026-11-19): empires, museums, consoles and mountains rebuilt (0 requests), top 10s
  unchanged. Empires: "english", "japanese", "arab" (the four Arab caliphates) and "chinese"/"china" (the dynasties
  through topics.ts `countries`); museums: the London natural history museum's other word orders; consoles: Xbox One
  short forms and models, "switch 2", "series s", "xsx", 2DS (its unranked entry merged into the 3DS, whose figure
  counts it), Quest 2's full names; mountains: "Kilimangiaro", and the ß keyboard spellings (FOLDS) on 57 Alpine peaks.
  lexicon.json is kept as it was (see Pending), so capitals and happiest-countries read exactly as before.

- **Cycle 3** (2026-11-02): richest-people near misses take the newest figure from the US, India and France
  rankings (world ranks 11+ don't exist on Wikipedia); x-accounts, facebook-pages and tiktok-accounts rebuilt with
  the shared celebrity junk list; plain words decided by the lexicon (pool names no longer veto, except words of an
  entry with a figure).
- **Matcher: "title artist" guesses** (2026-11-02): "perfect ed sheeran" puts Perfect in the box
  (`leadingName`), but not when the whole guess is a name of its own ("saudi aramco").
- **Quality pass and full rebuild** (2026-11-02): every title and prompt says what the player names, every puzzle
  has a `noun`; famous unranked answers get values from other tables on the page (Titanic $200 million, 43 more
  films; tourism, military spending, NHL points, Europe cities), China cities ranked to 452, 64 duplicates merged,
  23 famous peaks and infobox lengths for famous short rivers; abbreviations and short forms (SF, NYC, DRC, KSA,
  postal codes, GTA, CoD, LOTR, car brands, banks, airports by city, about 110 athlete nicknames); all 23 fix-first
  lists and the daily verdicts' fixes; a slur blocklist the validator enforces; moons in a new Science category;
  books, buildings and stadiums prompts. World Series and Super Bowl fall under the 30-figure Blitz minimum.
- **Full rebuild of all 82 lists** (2026-10-30), with everything below; `index.json` lists all 82, the daily
  schedule is unchanged. instagram still fails the #10/#11 tie rule and stays out.
- **Junk aliases** (`scripts/aliases.ts`, checked in `validate.ts`): "X in/of <name>" redirects, event, part and
  topic articles, years, descriptions, sort keys, parts named in a qualifier ("City (Alaska)"), and on works
  (books, shows, films, albums, songs, games, manga) redirects sharing no word with the title. About 4,750 redirects
  dropped, plus 137 listed by hand (`junkAliases`); 3,832 fewer aliases in all, 1,997 on top-10 entries.
- **Glued aliases:** table cells keep line breaks and list items apart (all ~20 on mountains gone).
- **Bare-word aliases:** one-word short forms that are plain words or places ("Salt", "Australia", "South") dropped;
  family rows give full names ("Karl Albrecht", not "Karl").
- **Duplicates:** a country row linking a country article (or "Petroleum industry in the Republic of the Congo")
  is that country; Congo is one entry on oil-production.
- **Category** (and `lowerIsBetter`) in every built JSON.
- **Misread numbers:** us-states-area km² cells that disagree with square miles × 2.59 take the converted value
  (Nevada #7, Idaho #14, Florida #22); the build warns on dot thousands separators and km²/mi² mismatches, the
  validator on "nnn.nnn" values and 20× jumps between ranked neighbours.
- **Wrong source articles:** CITIC Tower uses China Zun, Arctic Desert uses Arctic (topic `articles`); both have facts.
- **Per-list judge fixes:** postal codes on the state lists, "S. Korea", "Rocky Mtn", McKinley for Denali, Mount
  Fuji 3,776 m, stadium team names and MCG / Nou Camp / Bernabeu / AT&T aliases, books and richest-people lose their
  category pools, Bettencourt offers both, websites' categories keep names only, judge-listed junk dropped.
- **Values for unranked answers, per-table data dates, clearer metric labels, Blitz stats** (now on all 82 lists).

- **Matcher: shared words aren't typo evidence** (code, no rebuild). "mount whitney" was corrected to Mount Lhotse
  (an alias of Lhotse) because "mount " fit inside the typo budget; now only the differing words are compared.
