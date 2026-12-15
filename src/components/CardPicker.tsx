"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Card, cardKey, isRed, RANKS, rankLabel, sameCard, SUIT_NAME, SUITS } from "@/lib/cards";
import PlayingCard from "./PlayingCard";
import { Button, Icon, Sheet, SuitIcon } from "./ui";

export interface PickerRequest {
  title: string;
  hint?: string;
  count: number;
  initial: (Card | null)[];
  /** Card keys that can't be picked. */
  used: Set<string>;
  onDone: (cards: (Card | null)[]) => void;
}

export default function CardPicker({ request, onClose }: { request: PickerRequest | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {request && (
        <Sheet key={request.title} open onClose={onClose} label={request.title}>
          <PickerBody request={request} onClose={onClose} />
        </Sheet>
      )}
    </AnimatePresence>
  );
}

function PickerBody({ request, onClose }: { request: PickerRequest; onClose: () => void }) {
  const [picked, setPicked] = useState<(Card | null)[]>(() => Array.from({ length: request.count }, (_, i) => request.initial[i] ?? null));
  const [active, setActive] = useState(() => {
    const firstEmpty = picked.findIndex((c) => !c);
    return firstEmpty === -1 ? 0 : firstEmpty;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const choose = (card: Card) => {
    const already = picked.findIndex((c) => sameCard(c, card));
    if (already !== -1) {
      const next = [...picked];
      next[already] = null;
      setPicked(next);
      setActive(already);
      return;
    }
    const next = [...picked];
    next[active] = card;
    setPicked(next);
    const nextEmpty = next.findIndex((c) => !c);
    if (nextEmpty === -1) {
      setTimeout(() => {
        request.onDone(next);
        onClose();
      }, 260);
    } else {
      setActive(nextEmpty);
    }
  };

  return (
    <div className="px-4 pt-4 pb-6 sm:px-7 sm:pt-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">{request.title}</h2>
          {request.hint && <p className="text-sm text-muted mt-1 leading-snug">{request.hint}</p>}
        </div>
        <button onClick={onClose} className="shrink-0 w-10 h-10 rounded-full grid place-items-center bg-fog hover:bg-line" aria-label="Close">
          <Icon name="close" className="w-[18px] h-[18px]" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-2.5 my-5">
        {picked.map((c, i) => (
          <div key={i} className={`rounded-[15px] p-1 transition-colors ${active === i ? "bg-mustard" : "bg-transparent"}`}>
            <PlayingCard
              card={c}
              size="md"
              surface="paper"
              onClick={() => setActive(i)}
              label={`Card slot ${i + 1}${active === i ? ", filling now" : ""}`}
            />
          </div>
        ))}
      </div>

      <div className="space-y-3.5">
        {SUITS.map((suit) => (
          <div key={suit}>
            <div className={`flex items-center gap-1.5 text-sm font-semibold mb-1.5 ${isRed(suit) ? "text-suit-red" : "text-ink"}`}>
              <SuitIcon suit={suit} className="w-4 h-4" />
              {SUIT_NAME[suit]}
            </div>
            <div className="grid grid-cols-7 sm:grid-cols-13 gap-1.5">
              {RANKS.map((rank) => {
                const card = { rank, suit };
                const key = cardKey(card);
                const isPicked = picked.some((c) => sameCard(c, card));
                const disabled = request.used.has(key) && !isPicked;
                return (
                  <motion.button
                    key={key}
                    type="button"
                    disabled={disabled}
                    whileTap={{ scale: 0.88 }}
                    onClick={() => choose(card)}
                    className={`h-12 rounded-xl font-display font-bold text-[17px] flex items-center justify-center transition-colors ${
                      disabled
                        ? "bg-fog text-ink/20 cursor-not-allowed"
                        : isPicked
                          ? "bg-ink text-white"
                          : `bg-white border-2 border-line hover:border-ink/40 ${isRed(suit) ? "text-suit-red" : "text-ink"}`
                    }`}
                    aria-label={`${rankLabel(rank)} of ${SUIT_NAME[suit]}${disabled ? " (on the table)" : ""}`}
                  >
                    {rankLabel(rank)}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-6">
        <Button
          variant="ghost"
          onClick={() => {
            setPicked(picked.map(() => null));
            setActive(0);
          }}
        >
          Clear
        </Button>
        <Button
          className="flex-1"
          onClick={() => {
            request.onDone(picked);
            onClose();
          }}
        >
          Save
        </Button>
      </div>
      <p className="text-[12px] text-muted mt-3 text-center">Faded cards are already on the table. Tap a picked card again to remove it.</p>
    </div>
  );
}
