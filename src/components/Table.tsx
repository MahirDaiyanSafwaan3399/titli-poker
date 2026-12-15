"use client";

import { AnimatePresence, motion } from "motion/react";
import { Card, cardKey } from "@/lib/cards";
import PlayingCard from "./PlayingCard";
import { Chip } from "./ui";

interface Props {
  community: (Card | null)[];
  activeSlots: number[];
  onSlotClick: (index: number) => void;
  editable: boolean;
  highlightKeys: Set<string>;
  pot: number;
  trackChips: boolean;
  caption: string;
}

export default function Table({ community, activeSlots, onSlotClick, editable, highlightKeys, pot, trackChips, caption }: Props) {
  const anyHighlight = highlightKeys.size > 0;
  const slot = (i: number) => {
    const card = community[i];
    const active = activeSlots.includes(i);
    return (
      <PlayingCard
        key={card ? cardKey(card) : `e${i}`}
        card={card}
        size="lg"
        delay={card ? (i % 3) * 0.1 : 0}
        highlight={!!card && highlightKeys.has(cardKey(card))}
        dim={!!card && anyHighlight && !highlightKeys.has(cardKey(card))}
        onClick={(card && editable) || active ? () => onSlotClick(i) : undefined}
        label={active ? `Enter the ${i < 3 ? "flop" : i === 3 ? "turn" : "river"} card` : undefined}
      />
    );
  };

  return (
    <div className="felt relative rounded-[32px] sm:rounded-[44px] px-3 pt-4 pb-4 sm:px-10 sm:pt-6 sm:pb-6">
      <div className="flex items-center justify-between text-white/80 text-sm font-semibold px-2 mb-3 sm:mb-4">
        <span className="font-display">{caption}</span>
        {trackChips && (
          <span className="flex items-center gap-1.5 rounded-full bg-moss-dark/80 pl-1.5 pr-3 h-8">
            <Chip className="w-5 h-5" color="var(--color-mustard)" />
            <span className="text-white/70 font-medium">Pot</span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={pot}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 10, opacity: 0 }}
                className="font-display font-bold text-white tabular-nums"
              >
                {pot.toLocaleString()}
              </motion.span>
            </AnimatePresence>
          </span>
        )}
      </div>

      <div className="flex justify-center items-start gap-1.5 min-[400px]:gap-2 sm:gap-3">
        <Group label="Flop">
          {slot(0)}
          {slot(1)}
          {slot(2)}
        </Group>
        <Group label="Turn">{slot(3)}</Group>
        <Group label="River">{slot(4)}</Group>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex gap-1.5 min-[400px]:gap-2 sm:gap-3">{children}</div>
      <div className="w-full mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/55">
        <span className="h-px flex-1 bg-white/25" />
        {label}
        <span className="h-px flex-1 bg-white/25" />
      </div>
    </div>
  );
}
