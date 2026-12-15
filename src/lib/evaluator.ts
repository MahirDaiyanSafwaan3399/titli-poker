import { Card, cardKey, rankName, SUIT_NAME } from "./cards";

export const CATEGORY_NAMES = [
  "High Card",
  "One Pair",
  "Two Pair",
  "Three of a Kind",
  "Straight",
  "Flush",
  "Full House",
  "Four of a Kind",
  "Straight Flush",
  "Royal Flush",
] as const;

export interface HandResult {
  /** 0 = High Card ... 9 = Royal Flush */
  category: number;
  /** Values compared in order when two hands share a category. */
  tiebreak: number[];
  /** The cards that make up the hand, most important first. */
  cards: Card[];
  /** Short human name, e.g. "Pair of Kings". */
  name: string;
}

function groupByRank(cards: Card[]) {
  const map = new Map<number, Card[]>();
  for (const c of cards) {
    const list = map.get(c.rank) ?? [];
    list.push(c);
    map.set(c.rank, list);
  }
  // Bigger groups first, then higher rank.
  return [...map.entries()]
    .map(([rank, list]) => ({ rank, list }))
    .sort((a, b) => b.list.length - a.list.length || b.rank - a.rank);
}

/** Returns the top rank of a straight inside these five distinct-ranked cards, or 0. */
function straightHigh(ranks: number[]): number {
  const uniq = [...new Set(ranks)].sort((a, b) => b - a);
  if (uniq.length !== 5) return 0;
  if (uniq[0] - uniq[4] === 4) return uniq[0];
  // The "wheel": A-2-3-4-5, where the Ace counts as 1.
  if (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2) return 5;
  return 0;
}

/** Evaluate up to five cards exactly as given. */
function evaluateFew(cards: Card[]): HandResult {
  const groups = groupByRank(cards);
  const ordered = groups.flatMap((g) => [...g.list]);
  const counts = groups.map((g) => g.list.length);
  const ranks = groups.map((g) => g.rank);

  if (cards.length === 5) {
    const flush = cards.every((c) => c.suit === cards[0].suit);
    const sHigh = straightHigh(cards.map((c) => c.rank));
    if (flush && sHigh) {
      const sorted = orderStraight(cards, sHigh);
      if (sHigh === 14)
        return { category: 9, tiebreak: [14], cards: sorted, name: "Royal Flush" };
      return {
        category: 8,
        tiebreak: [sHigh],
        cards: sorted,
        name: `Straight Flush, ${rankName(sHigh)} high`,
      };
    }
    if (counts[0] === 4)
      return {
        category: 7,
        tiebreak: ranks,
        cards: ordered,
        name: `Four of a Kind, ${rankName(ranks[0], true)}`,
      };
    if (counts[0] === 3 && counts[1] === 2)
      return {
        category: 6,
        tiebreak: ranks,
        cards: ordered,
        name: `Full House, ${rankName(ranks[0], true)} full of ${rankName(ranks[1], true)}`,
      };
    if (flush) {
      const sorted = [...cards].sort((a, b) => b.rank - a.rank);
      return {
        category: 5,
        tiebreak: sorted.map((c) => c.rank),
        cards: sorted,
        name: `Flush, ${rankName(sorted[0].rank)} high (${SUIT_NAME[cards[0].suit]})`,
      };
    }
    if (sHigh)
      return {
        category: 4,
        tiebreak: [sHigh],
        cards: orderStraight(cards, sHigh),
        name: `Straight, ${rankName(sHigh)} high`,
      };
  }

  if (counts[0] === 4)
    return {
      category: 7,
      tiebreak: ranks,
      cards: ordered,
      name: `Four of a Kind, ${rankName(ranks[0], true)}`,
    };
  if (counts[0] === 3)
    return {
      category: 3,
      tiebreak: ranks,
      cards: ordered,
      name: `Three of a Kind, ${rankName(ranks[0], true)}`,
    };
  if (counts[0] === 2 && counts[1] === 2)
    return {
      category: 2,
      tiebreak: ranks,
      cards: ordered,
      name: `Two Pair, ${rankName(ranks[0], true)} and ${rankName(ranks[1], true)}`,
    };
  if (counts[0] === 2)
    return {
      category: 1,
      tiebreak: ranks,
      cards: ordered,
      name: `Pair of ${rankName(ranks[0], true)}`,
    };
  return {
    category: 0,
    tiebreak: ranks,
    cards: ordered,
    name: `High Card, ${rankName(ranks[0])}`,
  };
}

function orderStraight(cards: Card[], high: number): Card[] {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  if (high === 5) {
    // Put the Ace at the bottom for A-2-3-4-5.
    const ace = sorted.shift()!;
    sorted.push(ace);
  }
  return sorted;
}

export function compareHands(a: HandResult, b: HandResult): number {
  if (a.category !== b.category) return a.category - b.category;
  const n = Math.max(a.tiebreak.length, b.tiebreak.length);
  for (let i = 0; i < n; i++) {
    const d = (a.tiebreak[i] ?? 0) - (b.tiebreak[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

function combinations<T>(arr: T[], k: number): T[][] {
  const out: T[][] = [];
  const pick = (start: number, acc: T[]) => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i < arr.length; i++) {
      acc.push(arr[i]);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/** Best poker hand from any number of cards (1 to 7). */
export function bestHand(cards: Card[]): HandResult | null {
  if (cards.length === 0) return null;
  if (cards.length <= 5) return evaluateFew(cards);
  let best: HandResult | null = null;
  for (const combo of combinations(cards, 5)) {
    const r = evaluateFew(combo);
    if (!best || compareHands(r, best) > 0) best = r;
  }
  return best;
}

export function handCardKeys(h: HandResult | null): Set<string> {
  return new Set(h ? h.cards.map(cardKey) : []);
}

/** A friendly description of two starting cards, used before the flop. */
export function describeStartingHand(a: Card, b: Card): string {
  if (a.rank === b.rank) return `Pocket pair: ${rankName(a.rank, true)}`;
  const [hi, lo] = a.rank > b.rank ? [a, b] : [b, a];
  const suited = a.suit === b.suit ? "suited (same suit)" : "offsuit";
  const gap = hi.rank - lo.rank;
  const extra = gap === 1 ? ", connected" : "";
  return `${rankName(hi.rank)}-${rankName(lo.rank)} ${suited}${extra}`;
}
