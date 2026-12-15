"use client";

import { motion } from "motion/react";
import { Card, cardKey, isRed, rankLabel, SUIT_NAME } from "@/lib/cards";
import { Butterfly, Icon, SuitIcon } from "./ui";

type Size = "xs" | "sm" | "md" | "lg";

const SIZES: Record<Size, { box: string; rank: string; small: string; pip: string; pad: string }> = {
  xs: { box: "w-[30px] h-[42px] rounded-[6px]", rank: "text-[12px]", small: "w-2 h-2", pip: "w-3.5 h-3.5", pad: "top-[3px] left-[4px]" },
  sm: { box: "w-[42px] h-[58px] rounded-[9px]", rank: "text-[15px]", small: "w-2.5 h-2.5", pip: "w-5 h-5", pad: "top-1 left-[5px]" },
  md: { box: "w-[54px] h-[76px] sm:w-[60px] sm:h-[84px] rounded-[11px]", rank: "text-lg", small: "w-3 h-3", pip: "w-7 h-7 sm:w-8 sm:h-8", pad: "top-1.5 left-[7px]" },
  lg: {
    box: "w-[54px] h-[76px] min-[400px]:w-[60px] min-[400px]:h-[84px] sm:w-[72px] sm:h-[100px] rounded-[11px] sm:rounded-[13px]",
    rank: "text-lg sm:text-[22px]",
    small: "w-3 h-3 sm:w-3.5 sm:h-3.5",
    pip: "w-7 h-7 sm:w-10 sm:h-10",
    pad: "top-1.5 left-[7px] sm:top-2 sm:left-2",
  },
};

interface Props {
  card: Card | null;
  size?: Size;
  faceDown?: boolean;
  highlight?: boolean;
  dim?: boolean;
  tag?: string;
  onClick?: () => void;
  delay?: number;
  /** Empty-slot style: on the felt (light) or on paper (dark). */
  surface?: "felt" | "paper";
  label?: string;
}

export default function PlayingCard({ card, size = "md", faceDown, highlight, dim, tag, onClick, delay = 0, surface = "felt", label }: Props) {
  const s = SIZES[size];
  const clickable = !!onClick;

  if (!card) {
    const felt = surface === "felt";
    return (
      <motion.button
        type="button"
        onClick={onClick}
        disabled={!clickable}
        whileTap={clickable ? { scale: 0.94 } : undefined}
        className={`${s.box} relative grid place-items-center border-2 border-dashed transition-colors ${
          clickable
            ? felt
              ? "border-white/70 bg-white/10 text-white hover:bg-white/20"
              : "border-clay/60 bg-clay/5 text-clay hover:bg-clay/10"
            : felt
              ? "border-white/20 text-transparent"
              : "border-line text-transparent"
        }`}
        aria-label={label ?? (clickable ? "Choose a card" : "Empty card slot")}
      >
        {clickable && <Icon name="plus" className="w-5 h-5" />}
      </motion.button>
    );
  }

  const red = isRed(card.suit);
  const color = red ? "text-suit-red" : "text-ink";

  return (
    <motion.button
      type="button"
      key={faceDown ? "back" : cardKey(card)}
      onClick={onClick}
      disabled={!clickable}
      initial={{ rotateY: 90, opacity: 0 }}
      animate={{ rotateY: 0, opacity: dim ? 0.38 : 1, y: highlight ? -5 : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 24, delay }}
      whileTap={clickable ? { scale: 0.95 } : undefined}
      style={{ transformPerspective: 700 }}
      className={`${s.box} relative shrink-0 select-none overflow-hidden ${clickable ? "cursor-pointer" : "cursor-default"} ${
        faceDown ? "bg-clay" : "bg-white border border-ink/10"
      } ${highlight ? "ring-[3px] ring-mustard" : ""} shadow-[0_2px_0_rgba(35,21,14,0.22)]`}
      aria-label={faceDown ? "Hidden card" : `${rankLabel(card.rank)} of ${SUIT_NAME[card.suit]}`}
    >
      {faceDown ? (
        <span className="absolute inset-[4px] rounded-[inherit] border-[1.5px] border-white/45 grid place-items-center">
          <Butterfly className="w-1/2 h-1/2" mono="rgba(255,255,255,0.75)" />
        </span>
      ) : (
        <>
          <span className={`absolute ${s.pad} flex flex-col items-center leading-none ${color}`}>
            <span className={`font-display font-bold ${s.rank}`}>{rankLabel(card.rank)}</span>
            <SuitIcon suit={card.suit} className={`${s.small} mt-[2px]`} />
          </span>
          <span className={`absolute right-[14%] bottom-[12%] ${color}`}>
            <SuitIcon suit={card.suit} className={s.pip} />
          </span>
          {tag && (
            <span className="absolute bottom-0 inset-x-0 bg-mustard text-[8px] font-bold text-ink text-center leading-[12px]">{tag}</span>
          )}
        </>
      )}
    </motion.button>
  );
}
