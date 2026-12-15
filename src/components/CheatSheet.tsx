"use client";

import { AnimatePresence } from "motion/react";
import { useEffect } from "react";
import { Card, Rank, Suit } from "@/lib/cards";
import PlayingCard from "./PlayingCard";
import { Icon, Sheet } from "./ui";

const c = (rank: Rank, suit: Suit): Card => ({ rank, suit });

export const HAND_EXAMPLES: { name: string; desc: string; cards: Card[]; used: number }[] = [
  { name: "Royal Flush", desc: "10, J, Q, K and A, all in one suit. The best hand there is.", cards: [c(14, "h"), c(13, "h"), c(12, "h"), c(11, "h"), c(10, "h")], used: 5 },
  { name: "Straight Flush", desc: "Five cards in a row, all in one suit.", cards: [c(9, "s"), c(8, "s"), c(7, "s"), c(6, "s"), c(5, "s")], used: 5 },
  { name: "Four of a Kind", desc: "All four cards of one rank.", cards: [c(12, "s"), c(12, "h"), c(12, "d"), c(12, "c"), c(7, "h")], used: 4 },
  { name: "Full House", desc: "Three of one rank plus a pair of another.", cards: [c(13, "s"), c(13, "h"), c(13, "d"), c(4, "c"), c(4, "h")], used: 5 },
  { name: "Flush", desc: "Any five cards of one suit, in any order.", cards: [c(14, "d"), c(11, "d"), c(8, "d"), c(6, "d"), c(2, "d")], used: 5 },
  { name: "Straight", desc: "Five cards in a row, suits mixed. The Ace can start or end it.", cards: [c(10, "c"), c(9, "d"), c(8, "h"), c(7, "s"), c(6, "c")], used: 5 },
  { name: "Three of a Kind", desc: "Three cards of the same rank.", cards: [c(7, "s"), c(7, "h"), c(7, "d"), c(13, "c"), c(3, "h")], used: 3 },
  { name: "Two Pair", desc: "Two different pairs.", cards: [c(11, "s"), c(11, "h"), c(5, "d"), c(5, "c"), c(14, "h")], used: 4 },
  { name: "One Pair", desc: "Two cards of the same rank.", cards: [c(10, "s"), c(10, "h"), c(14, "d"), c(8, "c"), c(4, "h")], used: 2 },
  { name: "High Card", desc: "Nothing matches, so your highest card counts.", cards: [c(14, "s"), c(10, "h"), c(8, "d"), c(5, "c"), c(3, "h")], used: 1 },
];

const RULES: [string, string][] = [
  ["Best five out of seven", "You hold 2 private cards and the table shows 5 shared cards. Your hand is the best 5-card combination from those 7, using both, one or none of your own."],
  ["Suits are equal", "Spades, hearts, diamonds and clubs are all worth the same. A suit never breaks a tie."],
  ["Kickers break ties", "When two players have the same kind of hand, compare the next highest cards. A pair of Aces with a King beats a pair of Aces with a Queen."],
  ["Ties split the pot", "If the best five cards are equal in rank, the players share the pot."],
];

const MOVES: [string, string][] = [
  ["Check", "Pass without betting. Allowed only when nobody has bet this round."],
  ["Call", "Put in enough chips to match the current bet."],
  ["Bet or raise", "Put in more chips. Everyone else then has to call, raise again or fold."],
  ["Fold", "Give up your cards for this hand. You lose what you already bet, but nothing more."],
  ["All-in", "Bet every chip you have left."],
  ["Blinds", "Two small forced bets from the players left of the dealer, so there's always a pot."],
];

export default function CheatSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <Sheet open onClose={onClose} label="Hand rankings" side="right">
          <div className="px-5 py-6 sm:px-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-3xl text-ink">Hand rankings</h2>
                <p className="text-[15px] text-muted mt-1">The strongest hand is at the top. Any hand beats every hand below it.</p>
              </div>
              <button onClick={onClose} className="shrink-0 w-10 h-10 rounded-full grid place-items-center bg-fog hover:bg-line" aria-label="Close">
                <Icon name="close" className="w-[18px] h-[18px]" />
              </button>
            </div>

            <div className="relative mt-6 pl-6">
              <div className="absolute left-0 top-1 bottom-1 w-1.5 rounded-full bg-gradient-to-b from-clay via-mustard to-line" aria-hidden />
              <span className="absolute -left-0.5 -top-5 text-[12px] font-semibold text-clay">Strongest</span>
              <ul className="divide-y divide-line">
                {HAND_EXAMPLES.map((h) => (
                  <li key={h.name} className="py-3.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-display font-bold text-[17px] text-ink">{h.name}</span>
                    </div>
                    <p className="text-[13.5px] text-muted mt-0.5 leading-snug">{h.desc}</p>
                    <div className="flex gap-1 mt-2">
                      {h.cards.map((card, j) => (
                        <PlayingCard key={j} card={card} size="xs" dim={j >= h.used} />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <span className="block text-[12px] font-semibold text-muted -ml-6 mt-1">Weakest</span>
            </div>

            <h3 className="font-display font-bold text-xl text-ink mt-10">Rules worth remembering</h3>
            <dl className="mt-3 space-y-4">
              {RULES.map(([t, d]) => (
                <div key={t}>
                  <dt className="font-semibold text-ink">{t}</dt>
                  <dd className="text-[14.5px] text-ink/75 leading-relaxed">{d}</dd>
                </div>
              ))}
            </dl>

            <h3 className="font-display font-bold text-xl text-ink mt-10">Betting words</h3>
            <dl className="mt-3 divide-y divide-line border-y border-line mb-6">
              {MOVES.map(([t, d]) => (
                <div key={t} className="py-3 grid grid-cols-[110px_1fr] gap-3">
                  <dt className="font-semibold text-ink">{t}</dt>
                  <dd className="text-[14.5px] text-ink/75 leading-snug">{d}</dd>
                </div>
              ))}
            </dl>
            <a href="/titli-poker-guide.pdf" target="_blank" className="inline-flex items-center gap-2 font-semibold text-clay hover:underline">
              <Icon name="pdf" className="w-[18px] h-[18px]" />
              Open the full beginner&apos;s guide
            </a>
          </div>
        </Sheet>
      )}
    </AnimatePresence>
  );
}
