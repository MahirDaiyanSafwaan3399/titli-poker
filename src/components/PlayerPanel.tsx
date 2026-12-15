"use client";

import { AnimatePresence, motion } from "motion/react";
import { cardKey } from "@/lib/cards";
import { CATEGORY_NAMES, HandResult } from "@/lib/evaluator";
import { Player } from "@/lib/game";
import HoldToPeek from "./HoldToPeek";
import PlayingCard from "./PlayingCard";
import { Avatar, Chip, Icon } from "./ui";

interface Props {
  player: Player;
  seat: number;
  badges: string[];
  isTurn: boolean;
  hand: HandResult | null;
  handLabel: string | null;
  /** Private mode: cards face down and hand hint hidden unless held. */
  concealed: boolean;
  onEditCards?: () => void;
  trackChips: boolean;
  onToggleFold?: () => void;
  highlightKeys?: Set<string>;
  isWinner?: boolean;
  payout?: number;
  onRebuy?: () => void;
  needsCards?: boolean;
}

export default function PlayerPanel(props: Props) {
  const { player, seat, badges, isTurn, hand, handLabel, concealed, onEditCards, trackChips, onToggleFold, highlightKeys, isWinner, payout, onRebuy, needsCards } =
    props;
  const inactive = player.folded || player.out;
  const hasCards = player.hole.some((c) => c);
  const light = isTurn || isWinner;

  const status = player.out
    ? "Out of chips"
    : player.folded
      ? "Folded"
      : player.allIn
        ? "All-in"
        : isTurn
          ? "Their turn to act"
          : null;

  const body = (revealed: boolean) => (
    <div className="flex items-center gap-3">
      <div className="relative">
        <Avatar name={player.name} index={seat} size={44} className={inactive ? "opacity-50" : ""} />
        {badges.includes("D") && (
          <span
            title="Dealer"
            className="absolute -bottom-1 -right-1 w-[22px] h-[22px] rounded-full bg-white text-ink text-[11px] font-display font-bold grid place-items-center border-2 border-cocoa"
          >
            D
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={`font-display font-bold text-[17px] truncate ${light ? "text-ink" : "text-white"} ${inactive ? "opacity-60" : ""}`}>
            {player.name}
          </span>
          {badges
            .filter((b) => b !== "D")
            .map((b) => (
              <span
                key={b}
                title={b === "SB" ? "Small blind" : "Big blind"}
                className={`text-[10px] font-bold rounded-md px-1.5 py-[3px] leading-none ${light ? "bg-ink/10 text-ink" : "bg-white/12 text-white/80"}`}
              >
                {b}
              </span>
            ))}
        </div>
        <div className={`text-[13px] mt-0.5 flex items-center gap-2 ${light ? "text-ink/65" : "text-white/55"}`}>
          {trackChips && <span className="tabular-nums">{player.chips.toLocaleString()} chips</span>}
          {status && <span className={`font-semibold ${player.allIn ? (light ? "text-clay" : "text-mustard") : ""}`}>{status}</span>}
        </div>
        <div className="mt-1 min-h-[18px]">
          {(!concealed || revealed) && hand && handLabel && !player.out ? (
            <HandHint hand={hand} label={handLabel} light={light} />
          ) : concealed && hasCards && !player.out ? (
            <span className={`text-[12px] inline-flex items-center gap-1 ${light ? "text-ink/55" : "text-white/45"}`}>
              <Icon name="lock" className="w-3 h-3" />
              Press and hold to peek
            </span>
          ) : needsCards ? (
            <span className={`text-[12px] font-semibold ${light ? "text-clay" : "text-mustard"}`}>Waiting for cards</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <div className="flex gap-1">
          {player.hole.map((card, i) => (
            <PlayingCard
              key={card ? cardKey(card) + (concealed && !revealed ? "h" : "") : `e${i}`}
              card={card}
              size="sm"
              surface={light ? "paper" : "felt"}
              faceDown={concealed && !revealed && !!card}
              highlight={(!concealed || revealed) && !!card && !!highlightKeys?.has(cardKey(card))}
              onClick={!card && onEditCards ? onEditCards : !concealed && card && onEditCards ? onEditCards : undefined}
            />
          ))}
        </div>
        <AnimatePresence>
          {trackChips && player.streetBet > 0 && (
            <motion.span
              key="bet"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0, y: -16 }}
              className={`flex items-center gap-1 text-[12px] font-bold tabular-nums ${light ? "text-ink" : "text-white"}`}
              title="Chips bet this round"
            >
              <Chip className="w-3.5 h-3.5" color="var(--color-mustard)" />
              {player.streetBet}
            </motion.span>
          )}
          {payout ? (
            <motion.span key="pay" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[13px] font-display font-bold text-ink tabular-nums">
              +{payout.toLocaleString()}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );

  const actions = (onEditCards && hasCards) || onToggleFold || onRebuy;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      className={`relative list-none rounded-[22px] px-3 py-3 transition-colors ${
        isWinner ? "bg-mustard" : isTurn ? "bg-white" : "bg-white/[0.06]"
      }`}
    >
      {concealed && hasCards ? (
        <HoldToPeek label={`Hold to see ${player.name}'s cards`} className="block">
          {(revealed) => body(revealed)}
        </HoldToPeek>
      ) : (
        body(true)
      )}

      {actions && (
        <div className="flex gap-1.5 mt-2.5 pl-[56px]">
          {onEditCards && hasCards && (
            <RowBtn light={light} onClick={onEditCards}>
              Change cards
            </RowBtn>
          )}
          {onToggleFold && !player.out && (
            <RowBtn light={light} onClick={onToggleFold}>
              {player.folded ? (
                <>
                  <Icon name="undo" className="w-3.5 h-3.5" /> Undo fold
                </>
              ) : (
                "Fold"
              )}
            </RowBtn>
          )}
          {onRebuy && (
            <RowBtn light={light} onClick={onRebuy}>
              <Icon name="refresh" className="w-3.5 h-3.5" /> Rebuy
            </RowBtn>
          )}
        </div>
      )}
    </motion.li>
  );
}

function RowBtn({ light, onClick, children }: { light?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`inline-flex items-center gap-1 h-8 px-3 rounded-xl text-[13px] font-semibold transition-colors ${
        light ? "bg-ink/8 text-ink hover:bg-ink/12" : "bg-white/10 text-white hover:bg-white/15"
      }`}
    >
      {children}
    </motion.button>
  );
}

function HandHint({ hand, label, light }: { hand: HandResult; label: string; light?: boolean }) {
  return (
    <motion.div key={label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-w-0">
      <span className={`block text-[12.5px] font-semibold leading-snug ${light ? "text-ink" : "text-mustard"}`}>{label}</span>
      <span className="flex gap-[2px] mt-1" title={`${CATEGORY_NAMES[hand.category]}: level ${hand.category + 1} of 10`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className={`w-[3px] h-2.5 rounded-full ${i <= hand.category ? (light ? "bg-ink" : "bg-mustard") : light ? "bg-ink/15" : "bg-white/15"}`}
          />
        ))}
      </span>
    </motion.div>
  );
}
