"use client";

import { motion } from "motion/react";
import { Card, cardKey } from "@/lib/cards";
import { compareHands, HandResult } from "@/lib/evaluator";
import { CATEGORY_LESSON, whyBeats } from "@/lib/explain";
import { GameState, inHand, playerHand, Player } from "@/lib/game";
import PlayingCard from "./PlayingCard";
import { Avatar, Button } from "./ui";

interface Row {
  player: Player;
  seat: number;
  hand: HandResult;
  place: number;
}

export default function Showdown({ state, onNextHand }: { state: GameState; onNextHand: () => void }) {
  const outcome = state.outcome!;
  const seatOf = (id: number) => state.players.findIndex((p) => p.id === id);
  const name = (id: number) => state.players[seatOf(id)].name;
  const track = state.settings.trackChips;

  if (outcome.byFold) {
    const seat = seatOf(outcome.winners[0]);
    const w = state.players[seat];
    return (
      <Wrap>
        <Hero seat={seat} name={w.name} title={`${w.name} takes the pot`} sub={track && outcome.potTotal > 0 ? `${outcome.potTotal.toLocaleString()} chips, won without a showdown` : "Won without a showdown"} />
        <Block title="How did that happen?">
          Everyone else folded, so {w.name} wins without showing their cards. You don&apos;t always need the best hand in
          poker: if you bet and everybody else gives up, the pot is yours.
        </Block>
        <Button size="lg" className="w-full mt-6" onClick={onNextHand}>
          Deal the next hand
        </Button>
      </Wrap>
    );
  }

  const sorted = state.players
    .map((p, seat) => ({ p, seat }))
    .filter(({ p }) => inHand(p))
    .map(({ p, seat }) => ({ player: p, seat, hand: playerHand(state, p)! }))
    .sort((a, b) => compareHands(b.hand, a.hand));
  const rows: Row[] = [];
  sorted.forEach((r, i) => {
    const place = i > 0 && compareHands(r.hand, sorted[i - 1].hand) === 0 ? rows[i - 1].place : i + 1;
    rows.push({ ...r, place });
  });

  const top = rows.filter((r) => r.place === 1);
  const champ = top[0];
  const tie = top.length > 1;
  const holeKeys = (p: Player) => new Set(p.hole.filter((c): c is Card => !!c).map(cardKey));
  const champHole = holeKeys(champ.player);
  const playsBoard = champ.hand.cards.every((c) => !champHole.has(cardKey(c)));
  const champWon = outcome.payouts[champ.player.id] ?? 0;

  return (
    <Wrap>
      <Hero
        seat={champ.seat}
        name={champ.player.name}
        title={tie ? `${top.map((r) => r.player.name).join(" and ")} split the pot` : `${champ.player.name} wins`}
        sub={`${tie ? "Both made" : "With"} ${champ.hand.name}${track && champWon ? `, collecting ${champWon.toLocaleString()} chips` : ""}`}
      />

      <section className="mt-7">
        <h3 className="font-display font-bold text-lg text-ink">The winning five cards</h3>
        <div className="flex gap-1.5 mt-3">
          {champ.hand.cards.map((c, i) => (
            <PlayingCard key={cardKey(c)} card={c} size="md" delay={0.25 + i * 0.08} tag={champHole.has(cardKey(c)) ? "own card" : undefined} />
          ))}
        </div>
        <p className="text-[15px] text-ink/80 leading-relaxed mt-3">
          {playsBoard
            ? `All five cards come from the table, so ${champ.player.name}'s own cards weren't needed. Poker players call this "playing the board".`
            : `The cards tagged "own card" are ${champ.player.name}'s private cards, and the rest come from the table. Every player uses their best five out of seven.`}
        </p>
        <p className="text-[15px] text-ink/80 leading-relaxed mt-2">
          <b className="text-ink">{champ.hand.name.split(",")[0]}.</b> {capitalize(CATEGORY_LESSON[champ.hand.category].split(": ").slice(1).join(": "))}
        </p>
      </section>

      {rows.length > 1 && (
        <section className="mt-7">
          <h3 className="font-display font-bold text-lg text-ink">Why {tie ? "they" : champ.player.name} won</h3>
          <ul className="mt-3 space-y-3">
            {rows
              .filter((r) => r.player.id !== champ.player.id)
              .map((r, i) => (
                <motion.li
                  key={r.player.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.1 }}
                  className="flex gap-3"
                >
                  <Avatar name={r.player.name} index={r.seat} size={32} />
                  <div className="text-[15px] leading-relaxed">
                    <span className="font-semibold text-ink">
                      {r.place === 1 ? "Tied with" : "Against"} {r.player.name}
                    </span>
                    <span className="text-muted">, who had {r.hand.name}</span>
                    <p className="text-ink/80">
                      {r.place === 1
                        ? "Their best five cards are exactly as strong, so the pot is shared equally."
                        : whyBeats(champ.player.name, champ.hand, r.player.name, r.hand)}
                    </p>
                  </div>
                </motion.li>
              ))}
          </ul>
        </section>
      )}

      <section className="mt-7">
        <h3 className="font-display font-bold text-lg text-ink">Final hands</h3>
        <ol className="mt-3 divide-y divide-line border-y border-line">
          {rows.map((r) => {
            const own = holeKeys(r.player);
            const won = outcome.payouts[r.player.id] ?? 0;
            return (
              <li key={r.player.id} className="py-3 flex items-center gap-3">
                <span className={`w-7 text-center font-display font-bold text-lg ${r.place === 1 ? "text-clay" : "text-muted"}`}>{r.place}</span>
                <Avatar name={r.player.name} index={r.seat} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-ink truncate">{r.player.name}</div>
                  <div className="text-[13px] text-muted truncate">{r.hand.name}</div>
                </div>
                <div className="hidden min-[440px]:flex gap-1">
                  {r.hand.cards.map((c) => (
                    <PlayingCard key={cardKey(c)} card={c} size="xs" highlight={own.has(cardKey(c))} />
                  ))}
                </div>
                {track && won > 0 && <span className="font-display font-bold text-moss tabular-nums">+{won.toLocaleString()}</span>}
              </li>
            );
          })}
        </ol>
        <p className="text-[12px] text-muted mt-2">A yellow outline marks a player&apos;s own private cards.</p>
      </section>

      {track && outcome.pots.length > 1 && (
        <section className="mt-7">
          <h3 className="font-display font-bold text-lg text-ink">Where the chips went</h3>
          <ul className="mt-2 text-[15px]">
            {outcome.pots.map((pot, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5">
                <span className="text-ink/75">
                  {pot.label}, {pot.amount.toLocaleString()} chips
                </span>
                <span className="font-semibold text-ink text-right">{pot.winners.map(name).join(" and ")}</span>
              </li>
            ))}
          </ul>
          {outcome.pots.filter((p) => p.eligible.length > 1).length > 1 && (
            <p className="text-[13px] text-muted mt-2 leading-relaxed">
              A player who goes all-in can only win as many chips from each opponent as they put in themselves. Anything bet
              above that goes into a side pot for the other players.
            </p>
          )}
        </section>
      )}

      <Button size="lg" className="w-full mt-8" onClick={onNextHand}>
        Deal the next hand
      </Button>
    </Wrap>
  );
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 26 }}>
      {children}
    </motion.div>
  );
}

function Hero({ seat, name, title, sub }: { seat: number; name: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="relative w-[76px] h-[76px] shrink-0 grid place-items-center">
        <motion.svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full"
          initial={{ rotate: -40, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 14 }}
          aria-hidden
        >
          <path
            d="M50 2l7 14 15-7-1 16 16 2-9 13 13 9-15 6 6 15-16-2-2 16-13-9-9 13-6-15-15 6 2-16-16-2 10-12L5 33l15-5-4-15 15 4 6-15z"
            fill="var(--color-mustard)"
          />
        </motion.svg>
        <motion.div className="relative" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15, type: "spring", stiffness: 260, damping: 16 }}>
          <Avatar name={name} index={seat} size={54} className="ring-4 ring-white" />
        </motion.div>
      </div>
      <div className="min-w-0">
        <motion.h2
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="font-display font-bold text-[28px] sm:text-3xl text-ink leading-[1.05]"
        >
          {title}
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-[15px] text-muted mt-1">
          {sub}
        </motion.p>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="font-display font-bold text-lg text-ink">{title}</h3>
      <p className="text-[15px] text-ink/80 leading-relaxed mt-2">{children}</p>
    </section>
  );
}
