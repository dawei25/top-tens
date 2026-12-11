/**
 * Lists the owner turned down outright ("dropped" or "no" in docs/OWNER_PICKS.md): never built again, under their old
 * id or another one. scripts/vetoed.test.ts fails on any topic in topics.ts that matches one by id or title. A list
 * he only kept out of the dailies (concert-tours, lakes) is not here: it stays in free play.
 *
 * Coordinator, Dec 11: theme-parks and us-peaks were built again for the Dec 21 week, a month after he dropped them.
 */
export type Veto = {
  id: string;
  /** Any title naming the same list, whatever its id. */
  title: RegExp;
  /** The day he said it (docs/OWNER_PICKS.md). */
  date: string;
  /** His call and reason, as logged. */
  reason: string;
};

export const VETOED: Veto[] = [
  {
    id: "facebook-pages",
    title: /\bfacebook\b/i,
    date: "2026-11-04",
    reason: "dropped: a strictly worse version of the Instagram list, and not fun to play",
  },
  {
    id: "x-accounts",
    title: /\btwitter\b|\bx (accounts|users|profiles)\b|\bon x\b/i,
    date: "2026-11-05",
    reason: "dropped: same problem as Facebook (follower counts)",
  },
  {
    id: "us-peaks",
    title: /\b(us|u\.s\.|american) states?\b.*\b(highest|tallest) (peaks?|points?|mountains?|summits?)\b|\bstate high ?points?\b/i,
    date: "2026-11-05",
    reason: "no (US states with the highest peaks)",
  },
  {
    id: "theme-parks",
    title: /\b(theme|amusement) parks?\b/i,
    date: "2026-11-08",
    reason: "dropped: all variations of Disney parks, nobody can be expected to know them apart",
  },
];

/** The veto a topic falls under, by its id or its title, if any. */
export function vetoOf(topic: { id: string; title: string }): Veto | undefined {
  return VETOED.find((v) => v.id === topic.id || v.title.test(topic.title));
}
