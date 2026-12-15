"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cardKey } from "@/lib/cards";
import { GameState, playerHand, potSize } from "@/lib/game";
import HoldToPeek from "./HoldToPeek";
import PlayingCard from "./PlayingCard";
import { Avatar, Icon } from "./ui";

type Move = "fold" | "check" | "call" | "raise" | "allin";

export default function BettingPanel({
  state,
  onAct,
  handLabel,
}: {
  state: GameState;
  onAct: (move: Move, amount?: number) => void;
  handLabel: string | null;
}) {
  const idx = state.toAct!;
  const p = state.players[idx];
  const toCall = Math.max(0, state.currentBet - p.streetBet);
  const maxTotal = p.streetBet + p.chips;
  const minTotal = Math.min(state.currentBet + state.minRaise, maxTotal);
  return (
    <motion.div key={`${p.id}-${state.currentBet}-${state.street}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
      <div className="flex items-center gap-3">
        <Avatar name={p.name} index={idx} size={48} />
        <div className="min-w-0">
          <h2 className="font-display font-bold text-2xl text-ink leading-tight truncate">{p.name} to act</h2>
          <p className="text-sm text-muted">
            {toCall > 0 ? (
              <>
                <b className="text-ink tabular-nums">{Math.min(toCall, p.chips)}</b> to call, with {p.chips.toLocaleString()} chips left
              </>
            ) : (
              <>No bet to match yet. {p.chips.toLocaleString()} chips left</>
            )}
          </p>
        </div>
      </div>

      <OwnCards state={state} handLabel={handLabel} />

      <Controls
        chips={p.chips}
        toCall={toCall}
        minTotal={minTotal}
        maxTotal={maxTotal}
        canRaise={maxTotal > state.currentBet}
        currentBet={state.currentBet}
        streetBet={p.streetBet}
        pot={potSize(state)}
        onAct={onAct}
      />
    </motion.div>
  );
}

function Controls({
  chips,
  toCall,
  minTotal,
  maxTotal,
  canRaise,
  currentBet,
  streetBet,
  pot,
  onAct,
}: {
  chips: number;
  toCall: number;
  minTotal: number;
  maxTotal: number;
  canRaise: boolean;
  currentBet: number;
  streetBet: number;
  pot: number;
  onAct: (move: Move, amount?: number) => void;
}) {
  const [amount, setAmount] = useState(minTotal);
  const [sizing, setSizing] = useState(false);
  const callAmt = Math.min(toCall, chips);
  const isBet = currentBet === 0;
  const clamp = (v: number) => Math.max(minTotal, Math.min(maxTotal, Math.round(v)));
  const potRaise = clamp(currentBet + (pot + toCall));
  const halfPot = clamp(currentBet + Math.round((pot + toCall) / 2));
  const canSize = canRaise && maxTotal > minTotal;

  return (
    <div className="mt-4">
      <AnimatePresence initial={false} mode="popLayout">
        {sizing && canSize ? (
          <motion.div
            key="sizing"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="rounded-3xl bg-fog p-4"
          >
            <div className="flex items-center justify-between">
              <button onClick={() => setSizing(false)} className="text-sm font-semibold text-muted hover:text-ink">
                Back
              </button>
              <input
                type="number"
                inputMode="numeric"
                value={amount}
                min={minTotal}
                max={maxTotal}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                onBlur={() => setAmount(clamp(amount))}
                aria-label={isBet ? "Bet amount" : "Raise to amount"}
                className="w-28 bg-transparent text-right font-display font-bold text-3xl text-ink outline-none tabular-nums"
              />
            </div>
            <input
              type="range"
              min={minTotal}
              max={maxTotal}
              step={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full mt-2"
              aria-label={isBet ? "Bet amount slider" : "Raise amount slider"}
            />
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {(
                [
                  ["Smallest", minTotal],
                  ["Half pot", halfPot],
                  ["Pot", potRaise],
                  ["Everything", maxTotal],
                ] as const
              ).map(([label, v]) => (
                <button
                  key={label}
                  onClick={() => setAmount(v)}
                  className={`rounded-xl py-1.5 text-center transition-colors ${amount === v ? "bg-ink text-white" : "bg-white text-ink hover:bg-line"}`}
                >
                  <span className="block text-[11px] opacity-70 leading-tight">{label}</span>
                  <span className="block font-display font-bold text-sm tabular-nums leading-tight">{v}</span>
                </button>
              ))}
            </div>
            <p className="text-[12px] text-muted mt-3 leading-snug">
              This is the total you&apos;ll have in front of you this round{streetBet > 0 ? `, including the ${streetBet} already there` : ""}.
            </p>
            <ActBtn
              onClick={() => onAct(amount >= maxTotal ? "allin" : "raise", amount)}
              variant="ink"
              title={amount >= maxTotal ? `All-in for ${maxTotal}` : `${isBet ? "Bet" : "Raise to"} ${amount}`}
              sub={isBet ? "Everyone else must call, raise or fold" : `${amount - currentBet} more than the current bet`}
              wide
              className="w-full mt-3"
            />
          </motion.div>
        ) : (
          <motion.div key="moves" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="grid grid-cols-2 gap-2">
            <ActBtn onClick={() => onAct("fold")} variant="ghost" title="Fold" sub="Give up this hand" />
            {toCall === 0 ? (
              <ActBtn onClick={() => onAct("check")} variant="ghost" title="Check" sub="Pass without betting" />
            ) : (
              <ActBtn onClick={() => onAct("call")} variant="ghost" title={`Call ${callAmt}`} sub={callAmt >= chips ? "Uses all your chips" : "Match the bet"} />
            )}
            {canSize && (
              <ActBtn
                onClick={() => setSizing(true)}
                variant="ink"
                title={isBet ? "Bet" : "Raise"}
                sub={isBet ? `Choose an amount from ${minTotal}` : `Raise to ${minTotal} or more`}
              />
            )}
            {canRaise && <ActBtn onClick={() => onAct("allin")} variant="clay" title={`All-in for ${maxTotal}`} sub="Bet every chip you have" wide={!canSize} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The current player's own cards: face down in private mode until held. */
function OwnCards({ state, handLabel }: { state: GameState; handLabel: string | null }) {
  const p = state.players[state.toAct!];
  const hand = playerHand(state, p);
  const row = (faceDown: boolean) => (
    <div className="flex items-center gap-3">
      <div className="flex gap-1.5">
        {p.hole.map((c, i) => (
          <PlayingCard key={c ? cardKey(c) + (faceDown ? "h" : "") : i} card={c} size="md" faceDown={faceDown} surface="paper" />
        ))}
      </div>
      <div className="min-w-0 text-sm leading-snug">
        {faceDown ? (
          <span className="text-muted">
            <Icon name="lock" className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
            {p.name}, press and hold here to look at your cards before you decide.
          </span>
        ) : (
          <>
            <span className="block text-muted text-[13px]">Your best hand right now</span>
            <span className="block font-display font-bold text-lg text-ink">{handLabel ?? hand?.name}</span>
          </>
        )}
      </div>
    </div>
  );
  if (!state.settings.privateMode) return <div className="mt-4">{row(false)}</div>;
  return (
    <HoldToPeek label={`Hold to see ${p.name}'s cards`} className="block mt-4 rounded-3xl border-2 border-dashed border-line p-3 active:bg-fog">
      {(revealed) => row(!revealed)}
    </HoldToPeek>
  );
}

function ActBtn({
  onClick,
  variant,
  title,
  sub,
  wide,
  className = "",
}: {
  onClick: () => void;
  variant: "ghost" | "ink" | "clay";
  title: string;
  sub: string;
  wide?: boolean;
  className?: string;
}) {
  const cls = {
    ghost: "bg-fog text-ink hover:bg-line",
    ink: "bg-ink text-white hover:bg-cocoa-deep",
    clay: "bg-clay text-white hover:bg-clay-dark",
  }[variant];
  return (
    <motion.button
      whileTap={{ scale: 0.96, y: 1 }}
      onClick={onClick}
      className={`rounded-2xl px-4 py-3 text-left transition-colors ${cls} ${wide ? "col-span-2" : ""} ${className}`}
    >
      <span className="block font-display font-bold text-[17px] leading-tight tabular-nums">{title}</span>
      <span className="block text-[12px] opacity-70 leading-tight mt-0.5">{sub}</span>
    </motion.button>
  );
}
