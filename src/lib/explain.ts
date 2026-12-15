import { rankName } from "./cards";
import { CATEGORY_NAMES, HandResult } from "./evaluator";

const ord = ["first", "second", "third", "fourth", "fifth"];

/**
 * Explain, in plain words, why `win` beats `lose`.
 * Assumes compareHands(win, lose) > 0.
 */
export function whyBeats(winName: string, win: HandResult, loseName: string, lose: HandResult): string {
  if (win.category !== lose.category) {
    return `${CATEGORY_NAMES[win.category]} ranks higher than ${CATEGORY_NAMES[lose.category]}.`;
  }
  const i = win.tiebreak.findIndex((v, idx) => v !== lose.tiebreak[idx]);
  const w = win.tiebreak[i];
  const l = lose.tiebreak[i];
  const W = (plural = false) => rankName(w, plural);
  const L = (plural = false) => rankName(l, plural);
  const same = `Both have ${CATEGORY_NAMES[win.category]}, so it comes down to the details: `;
  const kicker = (n: number) =>
    `${same}the cards match until the ${ord[n] ?? "next"} side card (called the "kicker"). ${winName}'s ${W()} beats ${loseName}'s ${L()}.`;

  switch (win.category) {
    case 0:
      return i === 0
        ? `Neither player made a pair, so the highest card decides. ${winName}'s ${W()} beats ${loseName}'s ${L()}.`
        : `Neither player made a pair and the top cards match, so we compare the ${ord[i]} highest card: ${winName}'s ${W()} beats ${loseName}'s ${L()}.`;
    case 1:
      return i === 0
        ? `${same}a bigger pair wins. Pair of ${W(true)} beats pair of ${L(true)}.`
        : kicker(i - 1);
    case 2:
      if (i === 0) return `${same}compare the higher pair first. ${W(true)} beat ${L(true)}.`;
      if (i === 1)
        return `${same}the top pairs match, so compare the second pair. ${W(true)} beat ${L(true)}.`;
      return kicker(0);
    case 3:
      return i === 0 ? `${same}higher three of a kind wins. ${W(true)} beat ${L(true)}.` : kicker(i - 1);
    case 4:
    case 8:
      return `${same}the straight with the higher top card wins. ${W()}-high beats ${L()}-high.`;
    case 5:
      return i === 0
        ? `${same}compare the highest card of each flush. ${W()} beats ${L()}.`
        : `${same}the flushes match until the ${ord[i]} card: ${W()} beats ${L()}.`;
    case 6:
      return i === 0
        ? `${same}compare the three-of-a-kind part first. Three ${W(true)} beat three ${L(true)}.`
        : `${same}the three-of-a-kind part matches, so compare the pair: ${W(true)} beat ${L(true)}.`;
    case 7:
      return i === 0 ? `${same}higher four of a kind wins. ${W(true)} beat ${L(true)}.` : kicker(0);
    default:
      return `${winName}'s hand is stronger.`;
  }
}

export const CATEGORY_LESSON: string[] = [
  "High Card: no pair or better, so your single highest card counts. It's the weakest hand.",
  "One Pair: two cards of the same rank, like two Kings.",
  "Two Pair: two different pairs, like two Kings and two Fives.",
  "Three of a Kind: three cards of the same rank.",
  "Straight: five cards in a row of any suit, like 5-6-7-8-9. An Ace can be high (10-J-Q-K-A) or low (A-2-3-4-5).",
  "Flush: any five cards of the same suit. They don't need to be in order.",
  "Full House: three of a kind plus a pair, like three Queens and two Sevens.",
  "Four of a Kind: all four cards of one rank.",
  "Straight Flush: five cards in a row, all the same suit.",
  "Royal Flush: 10-J-Q-K-A, all the same suit. It's the best hand in poker.",
];
