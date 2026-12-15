"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import { Card, cardKey, fullDeck } from "@/lib/cards";
import { describeStartingHand } from "@/lib/evaluator";
import {
  bettingNeeded,
  blindSeats,
  cardsReady,
  communitySlotsFor,
  GameState,
  hasDuplicateCards,
  inHand,
  initialState,
  knownCards,
  Player,
  playerHand,
  potSize,
  reducer,
  STREET_LABEL,
  STREETS,
} from "@/lib/game";
import BettingPanel from "./BettingPanel";
import CardPicker, { PickerRequest } from "./CardPicker";
import CheatSheet from "./CheatSheet";
import PlayerPanel from "./PlayerPanel";
import Setup from "./Setup";
import Showdown from "./Showdown";
import Table from "./Table";
import { Avatar, Butterfly, Button, Icon, IconButton, Wordmark } from "./ui";

const STORAGE_KEY = "titli-poker-v1";

const STREET_GUIDE = {
  preflop: {
    title: "Deal two cards to everyone",
    body: "Give each player two cards face down. Everyone then enters their own two cards so Titli knows each hand.",
    open: "Give each player two cards face down, then tap each player's empty slots and pick the cards they got.",
  },
  flop: {
    title: "The flop",
    body: "Put three cards face up in the middle of the table. These are shared: every player combines them with their own two cards.",
    open: "",
  },
  turn: {
    title: "The turn",
    body: "Put a fourth shared card face up next to the flop.",
    open: "",
  },
  river: {
    title: "The river",
    body: "Put the fifth and last shared card face up. After this, every player's best hand is settled.",
    open: "",
  },
} as const;

const noopSubscribe = () => () => {};

/** Only render the game in the browser, so a saved game can be restored without a flash. */
export default function TitliPoker() {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  if (!mounted) {
    return (
      <div className="flex-1 grid place-items-center bg-cocoa">
        <Butterfly className="w-12 h-12 opacity-80" />
      </div>
    );
  }
  return <Game />;
}

function loadSaved(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as GameState;
      saved.settings = { ...saved.settings, privateMode: saved.settings.privateMode ?? true };
      return saved;
    }
  } catch {
    /* ignore broken saves */
  }
  return initialState;
}

function Game() {
  const [state, dispatch] = useReducer(reducer, undefined, loadSaved);
  const [picker, setPicker] = useState<PickerRequest | null>(null);
  const [cheat, setCheat] = useState(false);
  /** Players still waiting for the phone to enter their private cards. */
  const [handoff, setHandoff] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const closePicker = useCallback(() => setPicker(null), []);
  const privateMode = state.settings.privateMode;

  /**
   * Cards that can't be picked. In private mode only table cards are blocked:
   * blocking other players' cards would give their hands away.
   */
  const usedExcept = (except: (Card | null)[]) => {
    const ex = new Set(except.filter((c): c is Card => !!c).map(cardKey));
    const pool = privateMode ? state.community.filter((c): c is Card => !!c) : knownCards(state);
    return new Set(pool.map(cardKey).filter((k) => !ex.has(k)));
  };

  const openHole = (playerId: number, fromHandoff = false) => {
    const p = state.players.find((x) => x.id === playerId)!;
    setError(null);
    setPicker({
      title: `${p.name}'s cards`,
      hint: privateMode ? "Only you should see this screen. Your cards turn face down as soon as you save." : "Pick the two cards this player was dealt.",
      count: 2,
      initial: p.hole,
      used: usedExcept(p.hole),
      onDone: (cards) => {
        dispatch({ type: "SET_HOLE", playerId, cards });
        if (fromHandoff) setHandoff((q) => q.filter((id) => id !== playerId));
      },
    });
  };

  const startHandoff = () => {
    setError(null);
    setHandoff(state.players.filter((p) => inHand(p) && !(p.hole[0] && p.hole[1])).map((p) => p.id));
  };

  const confirmCards = () => {
    if (hasDuplicateCards(state)) {
      setError(
        state.street === "preflop"
          ? "The same card was entered twice, which can't happen with one deck. Each player should press and hold to check their cards, then fix any mistake with Change cards."
          : "One of the table cards was also entered as someone's own card. Check the table cards first, then ask each player to check theirs.",
      );
      return;
    }
    setError(null);
    dispatch({ type: "CONFIRM_CARDS" });
  };

  const togglePrivate = () => {
    if (privateMode && state.phase !== "showdown" && !window.confirm("Turn off private mode? Everyone's cards will be shown face up on this screen.")) return;
    dispatch({ type: "SET_PRIVATE", on: !privateMode });
  };

  const labelFor = (p: Player) => {
    const hand = playerHand(state, p);
    const known = state.community.some((c) => c);
    if (hand && !known && p.hole[0] && p.hole[1]) return describeStartingHand(p.hole[0], p.hole[1]);
    return hand && known ? hand.name : null;
  };

  const openCommunity = (slots: number[], title: string, hint: string) => {
    const initial = slots.map((i) => state.community[i]);
    setPicker({
      title,
      hint,
      count: slots.length,
      initial,
      used: usedExcept(initial),
      onDone: (cards) => dispatch({ type: "SET_COMMUNITY", cards: slots.map((index, k) => ({ index, card: cards[k] })) }),
    });
  };

  const onSlotClick = (index: number) => {
    const active = state.phase === "cards" ? communitySlotsFor(state.street) : [];
    if (active.includes(index) && active.some((i) => !state.community[i])) {
      const t = { flop: "The flop", turn: "The turn", river: "The river", preflop: "" }[state.street];
      openCommunity(active, t, active.length === 3 ? "Pick the three cards lying face up on the table." : "Pick the card that was just turned face up.");
    } else {
      openCommunity([index], "Fix a table card", "Pick the correct card for this spot.");
    }
  };

  /** Practice: fill whatever is missing right now with random cards. */
  const randomFill = () => {
    const used = new Set(knownCards(state).map(cardKey));
    const deck = fullDeck().filter((c) => !used.has(cardKey(c)));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (state.street === "preflop") {
      for (const p of state.players.filter(inHand)) {
        dispatch({ type: "SET_HOLE", playerId: p.id, cards: p.hole.map((c) => c ?? deck.pop()!) });
      }
    } else {
      const slots = communitySlotsFor(state.street).filter((i) => !state.community[i]);
      dispatch({ type: "SET_COMMUNITY", cards: slots.map((index) => ({ index, card: deck.pop()! })) });
    }
  };

  const showdownKeys = useMemo(() => {
    const keys = new Set<string>();
    if (state.phase !== "showdown" || !state.outcome || state.outcome.byFold) return keys;
    for (const id of state.outcome.winners) {
      const p = state.players.find((x) => x.id === id)!;
      playerHand(state, p)?.cards.forEach((c) => keys.add(cardKey(c)));
    }
    return keys;
  }, [state]);

  if (state.phase === "setup") {
    return (
      <>
        <Setup
          defaults={state.settings}
          onStart={(names, settings) => {
            setHandoff([]);
            dispatch({ type: "START_GAME", names, settings });
          }}
          onCheatSheet={() => setCheat(true)}
        />
        <CheatSheet open={cheat} onClose={() => setCheat(false)} />
      </>
    );
  }

  const track = state.settings.trackChips;
  const { sb, bb } = blindSeats(state);
  const isShowdown = state.phase === "showdown";
  const isOver = state.phase === "gameover";
  const activeSlots = state.phase === "cards" ? communitySlotsFor(state.street) : [];
  const ready = cardsReady(state);
  const willBet = bettingNeeded(state);
  const onlyOneLeft = state.players.filter(inHand).length <= 1;
  const streetIdx = STREETS.indexOf(state.street);
  const nextName = state.street === "river" ? "Show the winner" : `Continue to the ${STREET_LABEL[STREETS[streetIdx + 1]].toLowerCase()}`;
  const confirmLabel = onlyOneLeft ? "Finish the hand" : willBet ? (state.street === "river" ? "Start the last round of betting" : "Start betting") : nextName;
  const missingPlayers = state.players.filter((p) => inHand(p) && !(p.hole[0] && p.hole[1]));
  const handoffSeat = handoff.length && !picker ? state.players.findIndex((p) => p.id === handoff[0]) : -1;
  const pinned = !isShowdown && !isOver;

  const newGame = () => {
    if (window.confirm("Start a new game? This game will be lost.")) dispatch({ type: "NEW_GAME" });
  };

  const guide = STREET_GUIDE[state.street];

  return (
    <div className="min-h-dvh bg-cocoa text-white">
      <div className="mx-auto max-w-[1240px] lg:grid lg:grid-cols-[minmax(0,1fr)_430px] lg:gap-6 lg:px-6 lg:py-5">
        <div className="flex flex-col min-w-0">
          {/* Top bar */}
          <header className="flex items-center justify-between gap-3 px-4 sm:px-5 lg:px-0 pt-4 pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <Wordmark light />
              <span className="text-sm text-white/50 tabular-nums whitespace-nowrap">Hand {state.handNo}</span>
            </div>
            <div className="flex gap-1.5">
              <IconButton icon="book" label="Hand rankings" onClick={() => setCheat(true)} />
              <IconButton icon={privateMode ? "lock" : "eye"} label={privateMode ? "Private mode is on" : "Cards are shown openly"} onClick={togglePrivate} active={!privateMode} />
              <IconButton icon="refresh" label="New game" onClick={newGame} />
            </div>
          </header>

          <StreetTrack current={isShowdown || isOver ? 4 : streetIdx} />

          <div className="px-3 sm:px-5 lg:px-0 mt-3">
            <Table
              community={state.community}
              activeSlots={activeSlots}
              onSlotClick={onSlotClick}
              editable={!isShowdown && !isOver}
              highlightKeys={showdownKeys}
              pot={isShowdown ? state.outcome?.potTotal ?? 0 : potSize(state)}
              trackChips={track}
              caption={isShowdown ? "Showdown" : STREET_LABEL[state.street]}
            />
          </div>

          {/* On phones the showdown result comes straight after the table. */}
          {!pinned && (
            <div className="lg:hidden mt-5">
              {renderSheet({})}
            </div>
          )}

          <ul className="grid sm:grid-cols-2 gap-2 px-3 sm:px-5 lg:px-0 mt-4 mb-5">
            {state.players.map((p, idx) => {
              const revealed = isShowdown && !state.outcome?.byFold && inHand(p);
              const badges = [...(idx === state.dealer ? ["D"] : []), ...(track && idx === sb && !p.out ? ["SB"] : []), ...(track && idx === bb && !p.out ? ["BB"] : [])];
              const editable = !isShowdown && !isOver && !p.out && !p.folded;
              return (
                <PlayerPanel
                  key={p.id}
                  player={p}
                  seat={idx}
                  badges={badges}
                  isTurn={state.phase === "betting" && state.toAct === idx}
                  hand={playerHand(state, p)}
                  handLabel={labelFor(p)}
                  concealed={privateMode && !revealed}
                  onEditCards={editable ? () => openHole(p.id) : undefined}
                  trackChips={track}
                  onToggleFold={!track && state.phase === "cards" ? () => dispatch({ type: "TOGGLE_FOLD", playerId: p.id }) : undefined}
                  highlightKeys={showdownKeys}
                  isWinner={isShowdown && !!state.outcome?.winners.includes(p.id)}
                  payout={track && isShowdown ? state.outcome?.payouts[p.id] : undefined}
                  onRebuy={track && (isShowdown || isOver) && p.chips === 0 ? () => dispatch({ type: "REBUY", playerId: p.id }) : undefined}
                  needsCards={state.phase === "cards" && state.street === "preflop" && inHand(p) && !(p.hole[0] && p.hole[1])}
                />
              );
            })}
          </ul>

          {/* On phones the controls stay pinned to the bottom of the screen. */}
          {pinned && (
            <div className="lg:hidden sticky bottom-0 z-30 mt-auto">
              {renderSheet({ pinnedSheet: true })}
            </div>
          )}
        </div>

        <aside className="hidden lg:block sticky top-5 self-start max-h-[calc(100dvh-40px)] overflow-y-auto rounded-[32px] no-scrollbar">
          {renderSheet({ desktop: true })}
        </aside>
      </div>

      <CardPicker request={picker} onClose={closePicker} />
      <CheatSheet open={cheat} onClose={() => setCheat(false)} />
      <Handoff
        player={handoffSeat >= 0 ? state.players[handoffSeat] : undefined}
        seat={handoffSeat}
        remaining={handoff.length}
        onReady={() => handoffSeat >= 0 && openHole(state.players[handoffSeat].id, true)}
        onStop={() => setHandoff([])}
      />
    </div>
  );

  /* The white panel: what to do now, betting, showdown and history. */
  function renderSheet({ pinnedSheet, desktop }: { pinnedSheet?: boolean; desktop?: boolean }) {
    return (
      <div
        className={`bg-white text-ink ${desktop ? "rounded-[32px] px-7 py-7" : "rounded-t-[30px] px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]"} ${
          pinnedSheet ? "max-h-[72dvh] overflow-y-auto shadow-[0_-8px_24px_rgba(20,10,5,0.35)]" : ""
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isOver ? (
            <GameOver key="over" state={state} onRebuy={(id) => dispatch({ type: "REBUY", playerId: id })} onNext={() => dispatch({ type: "NEXT_HAND" })} onNew={() => dispatch({ type: "NEW_GAME" })} />
          ) : isShowdown ? (
            <Showdown key={`sd-${state.handNo}`} state={state} onNextHand={() => dispatch({ type: "NEXT_HAND" })} />
          ) : state.phase === "betting" ? (
            <BettingPanel
              key={`bet-${state.street}`}
              state={state}
              handLabel={labelFor(state.players[state.toAct!])}
              onAct={(move, amount) => dispatch({ type: "ACT", move, amount })}
            />
          ) : (
            <motion.div key={`cards-${state.street}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
              <h2 className="font-display font-bold text-2xl text-ink">{guide.title}</h2>
              <p className="text-[15px] text-ink/75 leading-relaxed mt-1.5">
                {state.street === "preflop" && !privateMode ? guide.open : guide.body}
              </p>
              {state.street === "preflop" && missingPlayers.length > 0 && missingPlayers.length < state.players.filter(inHand).length && (
                <p className="text-sm text-muted mt-2">Still waiting for {listNames(missingPlayers.map((p) => p.name))}.</p>
              )}
              {!track && state.street !== "preflop" && (
                <p className="text-sm text-muted mt-2">If someone gives up, tap Fold on their row.</p>
              )}

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-sm text-suit-red bg-suit-red/8 rounded-2xl px-4 py-3 mt-3 leading-snug"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-2 mt-4">
                {state.street === "preflop" && privateMode && missingPlayers.length > 0 && (
                  <Button size="lg" onClick={startHandoff}>
                    <Icon name="phone" className="w-5 h-5" />
                    Pass the phone round
                  </Button>
                )}
                {state.street !== "preflop" && !ready && (
                  <Button size="lg" onClick={() => onSlotClick(activeSlots.find((i) => !state.community[i]) ?? activeSlots[0])}>
                    {state.street === "flop" ? "Enter the three flop cards" : `Enter the ${state.street} card`}
                  </Button>
                )}
                {(ready || onlyOneLeft) && (
                  <Button size="lg" variant="clay" onClick={confirmCards}>
                    {confirmLabel}
                  </Button>
                )}
                {!ready && !onlyOneLeft && (
                  <Button variant="ghost" onClick={randomFill} title="Fill the missing cards at random, for practice">
                    <Icon name="dice" className="w-[18px] h-[18px]" />
                    Use random cards for practice
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {state.log.length > 0 && !pinnedSheet && (
          <div className="mt-7 border-t border-line pt-2">
            <button onClick={() => setShowLog((v) => !v)} className="w-full flex items-center justify-between py-2 text-[15px] font-semibold text-ink" aria-expanded={showLog}>
              <span className="flex items-center gap-2">
                <Icon name="history" className="w-[18px] h-[18px]" />
                What happened this hand
              </span>
              <motion.span animate={{ rotate: showLog ? 45 : 0 }}>
                <Icon name="plus" className="w-[18px] h-[18px]" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {showLog && (
                <motion.ol initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden text-sm space-y-1.5">
                  {state.log.map((l) => (
                    <li key={l.id} className="grid grid-cols-[64px_1fr] gap-2 last:pb-2">
                      <span className="text-muted">{STREET_LABEL[l.street]}</span>
                      <span className="text-ink/85">{l.text}</span>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    );
  }
}

function listNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function StreetTrack({ current }: { current: number }) {
  const stages = ["Pre-flop", "Flop", "Turn", "River", "Showdown"];
  return (
    <nav aria-label="Stage of the hand" className="px-4 sm:px-5 lg:px-0">
      <ol className="flex justify-between border-b border-white/10">
        {stages.map((s, i) => (
          <li
            key={s}
            aria-current={i === current ? "step" : undefined}
            className={`relative pb-2.5 pt-1 text-[13px] sm:text-sm font-semibold transition-colors ${
              i === current ? "text-white" : i < current ? "text-white/55" : "text-white/30"
            }`}
          >
            {s}
            {i === current && <motion.span layoutId="street" className="absolute left-0 right-0 -bottom-px h-[3px] rounded-full bg-mustard" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Full-screen hand-over card shown between players, so nobody sees the last person's screen. */
function Handoff({
  player,
  seat,
  remaining,
  onReady,
  onStop,
}: {
  player?: Player;
  seat: number;
  remaining: number;
  onReady: () => void;
  onStop: () => void;
}) {
  return (
    <AnimatePresence>
      {player && (
        <motion.div
          key={player.id}
          className="fixed inset-0 z-40 bg-clay text-white flex flex-col items-center justify-center px-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 24 }}
            className="w-full max-w-sm flex flex-col items-center"
          >
            <div className="relative">
              <Avatar name={player.name} index={seat} size={112} bg="#ffffff" fg="var(--color-clay)" className="ring-[6px] ring-white/25" />
              <motion.span
                className="absolute -right-3 -bottom-1 w-12 h-12 rounded-2xl bg-white text-clay grid place-items-center"
                initial={{ rotate: -25, x: -30, opacity: 0 }}
                animate={{ rotate: 8, x: 0, opacity: 1 }}
                transition={{ delay: 0.25, type: "spring", stiffness: 200, damping: 14 }}
              >
                <Icon name="phone" className="w-6 h-6" />
              </motion.span>
            </div>
            <h2 className="font-display font-bold text-[40px] leading-[1.05] mt-7 break-words">Hand the phone to {player.name}</h2>
            <p className="text-white/80 mt-3 text-[16px] leading-relaxed">Everyone else, please look away while {player.name} enters their two cards.</p>
            <Button size="lg" variant="paper" className="w-full mt-9 text-clay" onClick={onReady}>
              I&apos;m {player.name}, show my picker
            </Button>
            <p className="text-sm text-white/65 mt-4">
              {remaining > 1 ? `${remaining - 1} more ${remaining > 2 ? "players" : "player"} after this one` : "This is the last player"}
            </p>
            <button onClick={onStop} className="text-sm text-white/70 underline underline-offset-4 mt-6 hover:text-white">
              Stop passing for now
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function GameOver({ state, onRebuy, onNext, onNew }: { state: GameState; onRebuy: (id: number) => void; onNext: () => void; onNew: () => void }) {
  const seat = state.players.reduce((best, p, i) => (p.chips > state.players[best].chips ? i : best), 0);
  const champ = state.players[seat];
  const canContinue = state.players.filter((p) => p.chips > 0).length >= 2;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex items-center gap-4">
        <span className="w-16 h-16 rounded-2xl bg-mustard text-ink grid place-items-center shrink-0">
          <Icon name="trophy" className="w-8 h-8" />
        </span>
        <div>
          <h2 className="font-display font-bold text-3xl text-ink leading-tight">{champ.name} has every chip</h2>
          <p className="text-muted mt-0.5">That makes {champ.name} the winner of this game.</p>
        </div>
      </div>
      <p className="text-[15px] text-ink/75 mt-6">To keep playing, give the others a fresh stack:</p>
      <div className="flex flex-wrap gap-2 mt-3">
        {state.players
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => p.chips === 0)
          .map(({ p, i }) => (
            <button key={p.id} onClick={() => onRebuy(p.id)} className="inline-flex items-center gap-2 h-10 pl-1 pr-3.5 rounded-full bg-fog hover:bg-line text-sm font-semibold">
              <Avatar name={p.name} index={i} size={30} />
              Rebuy {p.name}
            </button>
          ))}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-7">
        <Button variant="ghost" size="lg" onClick={onNew}>
          New game
        </Button>
        <Button size="lg" disabled={!canContinue} onClick={onNext}>
          Keep playing
        </Button>
      </div>
    </motion.div>
  );
}
