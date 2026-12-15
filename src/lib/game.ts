import { Card } from "./cards";
import { bestHand, compareHands, HandResult } from "./evaluator";

export type Street = "preflop" | "flop" | "turn" | "river";
export type Phase = "setup" | "cards" | "betting" | "showdown" | "gameover";

export const STREETS: Street[] = ["preflop", "flop", "turn", "river"];
export const STREET_LABEL: Record<Street, string> = {
  preflop: "Pre-flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
};

export interface Player {
  id: number;
  name: string;
  chips: number;
  hole: (Card | null)[];
  folded: boolean;
  allIn: boolean;
  /** Chips put in during the current betting round. */
  streetBet: number;
  /** Chips put in during the whole hand. */
  totalBet: number;
  acted: boolean;
  /** No chips left: sitting out this hand. */
  out: boolean;
}

export interface Settings {
  trackChips: boolean;
  startingChips: number;
  smallBlind: number;
  bigBlind: number;
  /** Pass-the-phone mode: private cards stay face down until showdown. */
  privateMode: boolean;
}

export interface LogEntry {
  id: number;
  street: Street;
  text: string;
}

export interface PotResult {
  label: string;
  amount: number;
  eligible: number[];
  winners: number[];
}

export interface HandOutcome {
  byFold: boolean;
  winners: number[];
  pots: PotResult[];
  payouts: Record<number, number>;
  potTotal: number;
}

export interface GameState {
  phase: Phase;
  settings: Settings;
  players: Player[];
  handNo: number;
  dealer: number;
  street: Street;
  community: (Card | null)[];
  currentBet: number;
  minRaise: number;
  toAct: number | null;
  log: LogEntry[];
  logSeq: number;
  outcome: HandOutcome | null;
}

export type Action =
  | { type: "START_GAME"; names: string[]; settings: Settings }
  | { type: "SET_HOLE"; playerId: number; cards: (Card | null)[] }
  | { type: "SET_COMMUNITY"; cards: { index: number; card: Card | null }[] }
  | { type: "CONFIRM_CARDS" }
  | { type: "ACT"; move: "fold" | "check" | "call" | "raise" | "allin"; amount?: number }
  | { type: "TOGGLE_FOLD"; playerId: number }
  | { type: "NEXT_HAND" }
  | { type: "REBUY"; playerId: number }
  | { type: "NEW_GAME" }
  | { type: "SET_PRIVATE"; on: boolean }
  | { type: "LOAD"; state: GameState };

export const initialState: GameState = {
  phase: "setup",
  settings: { trackChips: true, startingChips: 1000, smallBlind: 10, bigBlind: 20, privateMode: true },
  players: [],
  handNo: 0,
  dealer: 0,
  street: "preflop",
  community: [null, null, null, null, null],
  currentBet: 0,
  minRaise: 0,
  toAct: null,
  log: [],
  logSeq: 0,
  outcome: null,
};

/* ---------------------------------------------------------------- helpers */

export const inHand = (p: Player) => !p.out && !p.folded;
export const canAct = (p: Player) => inHand(p) && !p.allIn;

function nextIndex(players: Player[], from: number, pred: (p: Player) => boolean): number {
  const n = players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (from + i) % n;
    if (pred(players[idx])) return idx;
  }
  return -1;
}

export function blindSeats(s: GameState): { sb: number; bb: number } {
  const seated = s.players.filter((p) => !p.out).length;
  if (seated === 2) {
    const bb = nextIndex(s.players, s.dealer, (p) => !p.out);
    return { sb: s.dealer, bb };
  }
  const sb = nextIndex(s.players, s.dealer, (p) => !p.out);
  const bb = nextIndex(s.players, sb, (p) => !p.out);
  return { sb, bb };
}

export function potSize(s: GameState) {
  return s.players.reduce((sum, p) => sum + p.totalBet, 0);
}

/** Which community card slots must be filled for the current street. */
export function communitySlotsFor(street: Street): number[] {
  if (street === "flop") return [0, 1, 2];
  if (street === "turn") return [3];
  if (street === "river") return [4];
  return [];
}

export function cardsReady(s: GameState): boolean {
  if (s.street === "preflop") return s.players.filter(inHand).every((p) => p.hole[0] && p.hole[1]);
  return communitySlotsFor(s.street).every((i) => s.community[i]);
}

export function knownCards(s: GameState): Card[] {
  const out: Card[] = [];
  for (const p of s.players) for (const c of p.hole) if (c) out.push(c);
  for (const c of s.community) if (c) out.push(c);
  return out;
}

export function playerHand(s: GameState, p: Player): HandResult | null {
  const cards = [...p.hole, ...s.community].filter((c): c is Card => !!c);
  return bestHand(cards);
}

/** True if the same card was entered twice anywhere (only possible by mistake). */
export function hasDuplicateCards(s: GameState): boolean {
  const keys = knownCards(s).map((c) => `${c.rank}${c.suit}`);
  return new Set(keys).size !== keys.length;
}

/** Will confirming the cards lead to a betting round (rather than skipping ahead)? */
export function bettingNeeded(s: GameState): boolean {
  if (!s.settings.trackChips) return false;
  if (s.players.filter(inHand).length <= 1) return false;
  const actors = s.players.filter(canAct);
  const needs = actors.filter((p) => p.streetBet < s.currentBet);
  return actors.length >= 2 || needs.length > 0;
}

function addLog(s: GameState, text: string): GameState {
  const entry: LogEntry = { id: s.logSeq + 1, street: s.street, text };
  return { ...s, logSeq: s.logSeq + 1, log: [...s.log, entry].slice(-60) };
}

function putChips(p: Player, amount: number): Player {
  const pay = Math.min(amount, p.chips);
  const chips = p.chips - pay;
  return { ...p, chips, streetBet: p.streetBet + pay, totalBet: p.totalBet + pay, allIn: chips === 0 };
}

/* ------------------------------------------------------------- hand flow */

function startHand(s: GameState, dealer: number): GameState {
  const players = s.players.map<Player>((p) => ({
    ...p,
    hole: [null, null],
    folded: false,
    allIn: false,
    streetBet: 0,
    totalBet: 0,
    acted: false,
    out: s.settings.trackChips ? p.chips <= 0 : false,
  }));
  let next: GameState = {
    ...s,
    players,
    dealer,
    handNo: s.handNo + 1,
    phase: "cards",
    street: "preflop",
    community: [null, null, null, null, null],
    currentBet: 0,
    minRaise: s.settings.bigBlind,
    toAct: null,
    outcome: null,
    log: [],
  };
  next = addLog(next, `Hand #${next.handNo} begins. ${players[dealer].name} is the dealer.`);
  if (s.settings.trackChips) {
    const { sb, bb } = blindSeats(next);
    const ps = [...next.players];
    ps[sb] = putChips(ps[sb], s.settings.smallBlind);
    ps[bb] = putChips(ps[bb], s.settings.bigBlind);
    next = { ...next, players: ps, currentBet: s.settings.bigBlind };
    next = addLog(next, `${ps[sb].name} posts the small blind (${ps[sb].streetBet}).`);
    next = addLog(next, `${ps[bb].name} posts the big blind (${ps[bb].streetBet}).`);
  }
  return next;
}

function bettingDone(s: GameState): boolean {
  const actors = s.players.filter(canAct);
  return actors.every((p) => p.acted && p.streetBet >= s.currentBet);
}

/** Begin a betting round, or skip it if fewer than two players can still bet. */
function beginBetting(s: GameState): GameState {
  if (!s.settings.trackChips) return advanceStreet(s);
  const actors = s.players.filter(canAct);
  const needs = actors.filter((p) => p.streetBet < s.currentBet);
  if (actors.length < 2 && needs.length === 0) return advanceStreet(s);

  let start: number;
  if (s.street === "preflop") {
    const { bb } = blindSeats(s);
    start = nextIndex(s.players, bb, canAct);
  } else {
    start = nextIndex(s.players, s.dealer, canAct);
  }
  return { ...s, phase: "betting", toAct: start };
}

function advanceStreet(s: GameState): GameState {
  if (s.players.filter(inHand).length <= 1) return finishByFold(s);
  if (s.street === "river") return showdown(s);
  const street = STREETS[STREETS.indexOf(s.street) + 1];
  const players = s.players.map((p) => ({ ...p, streetBet: 0, acted: false }));
  return {
    ...s,
    players,
    street,
    phase: "cards",
    currentBet: 0,
    minRaise: s.settings.bigBlind,
    toAct: null,
  };
}

function finishByFold(s: GameState): GameState {
  const winner = s.players.find(inHand)!;
  const pot = potSize(s);
  const payouts: Record<number, number> = {};
  const players = s.players.map((p) => {
    if (p.id !== winner.id) return p;
    payouts[p.id] = pot;
    return s.settings.trackChips ? { ...p, chips: p.chips + pot } : p;
  });
  const next = addLog({ ...s, players }, `Everyone else folded. ${winner.name} wins${pot ? ` ${pot} chips` : ""}.`);
  return {
    ...next,
    phase: "showdown",
    toAct: null,
    outcome: {
      byFold: true,
      winners: [winner.id],
      pots: [{ label: "Pot", amount: pot, eligible: [winner.id], winners: [winner.id] }],
      payouts,
      potTotal: pot,
    },
  };
}

function showdown(s: GameState): GameState {
  const contenders = s.players.filter(inHand);
  const hands = new Map<number, HandResult>();
  for (const p of contenders) hands.set(p.id, playerHand(s, p)!);

  const bestAmong = (ids: number[]) => {
    let best: number[] = [];
    for (const id of ids) {
      if (best.length === 0) best = [id];
      else {
        const c = compareHands(hands.get(id)!, hands.get(best[0])!);
        if (c > 0) best = [id];
        else if (c === 0) best.push(id);
      }
    }
    return best;
  };

  const overall = bestAmong(contenders.map((p) => p.id));
  const payouts: Record<number, number> = {};
  const pots: PotResult[] = [];
  const total = potSize(s);

  if (s.settings.trackChips) {
    const levels = [...new Set(contenders.map((p) => p.totalBet))].sort((a, b) => a - b);
    let prev = 0;
    const raw: { amount: number; eligible: number[] }[] = [];
    for (const level of levels) {
      const amount = s.players.reduce(
        (sum, p) => sum + Math.max(0, Math.min(p.totalBet, level) - Math.min(p.totalBet, prev)),
        0,
      );
      const eligible = contenders.filter((p) => p.totalBet >= level).map((p) => p.id);
      if (amount > 0) raw.push({ amount, eligible });
      prev = level;
    }
    // Chips from folded players above the top level (rare) go to the last pot.
    const counted = raw.reduce((a, r) => a + r.amount, 0);
    if (raw.length && counted < total) raw[raw.length - 1].amount += total - counted;

    // Seat order starting left of the dealer, for odd-chip splits.
    const order: number[] = [];
    for (let i = 1; i <= s.players.length; i++) order.push(s.players[(s.dealer + i) % s.players.length].id);

    raw.forEach((r, i) => {
      const winners = bestAmong(r.eligible);
      const sorted = order.filter((id) => winners.includes(id));
      const share = Math.floor(r.amount / winners.length);
      let rem = r.amount - share * winners.length;
      for (const id of sorted) {
        payouts[id] = (payouts[id] ?? 0) + share + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
      }
      const label =
        r.eligible.length === 1 ? "Returned (nobody could match this bet)" : i === 0 ? "Main pot" : `Side pot ${i}`;
      pots.push({ label, amount: r.amount, eligible: r.eligible, winners });
    });
  } else {
    pots.push({ label: "Pot", amount: 0, eligible: contenders.map((p) => p.id), winners: overall });
  }

  const players = s.players.map((p) => (payouts[p.id] ? { ...p, chips: p.chips + payouts[p.id] } : p));
  return {
    ...s,
    players,
    phase: "showdown",
    toAct: null,
    outcome: { byFold: false, winners: overall, pots, payouts, potTotal: total },
  };
}

function act(s: GameState, move: "fold" | "check" | "call" | "raise" | "allin", amount = 0): GameState {
  if (s.phase !== "betting" || s.toAct === null) return s;
  const idx = s.toAct;
  const players = [...s.players];
  let p = players[idx];
  let next = s;
  const toCall = Math.max(0, s.currentBet - p.streetBet);

  if (move === "fold") {
    p = { ...p, folded: true, acted: true };
    players[idx] = p;
    next = addLog({ ...s, players }, `${p.name} folds.`);
  } else if (move === "check") {
    if (toCall > 0) return s;
    p = { ...p, acted: true };
    players[idx] = p;
    next = addLog({ ...s, players }, `${p.name} checks.`);
  } else if (move === "call") {
    p = { ...putChips(p, toCall), acted: true };
    players[idx] = p;
    next = addLog({ ...s, players }, `${p.name} ${p.allIn ? "calls and is all-in" : "calls"} (${p.streetBet}).`);
  } else {
    // raise / all-in: amount is the TOTAL bet for this round ("raise to").
    const max = p.streetBet + p.chips;
    let target = move === "allin" ? max : Math.min(Math.max(amount, s.currentBet + s.minRaise), max);
    if (target <= s.currentBet) {
      // Not enough to raise: it is really a call (possibly all-in).
      return act(s, "call");
    }
    target = Math.min(target, max);
    const raiseBy = target - s.currentBet;
    p = { ...putChips(p, target - p.streetBet), acted: true };
    players[idx] = p;
    // Everyone else must respond to the new bet.
    for (let i = 0; i < players.length; i++) {
      if (i !== idx && canAct(players[i])) players[i] = { ...players[i], acted: false };
    }
    const verb = s.currentBet === 0 ? "bets" : "raises to";
    next = addLog(
      {
        ...s,
        players,
        currentBet: target,
        minRaise: Math.max(s.minRaise, raiseBy),
      },
      `${p.name} ${verb} ${target}${p.allIn ? " (all-in)" : ""}.`,
    );
  }

  if (next.players.filter(inHand).length <= 1) return finishByFold(next);
  if (bettingDone(next)) return advanceStreet(next);
  const nextActor = nextIndex(next.players, idx, (q) => canAct(q) && (!q.acted || q.streetBet < next.currentBet));
  if (nextActor === -1) return advanceStreet(next);
  return { ...next, toAct: nextActor };
}

/* ---------------------------------------------------------------- reducer */

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case "LOAD":
      return a.state;
    case "SET_PRIVATE":
      return { ...s, settings: { ...s.settings, privateMode: a.on } };
    case "NEW_GAME":
      return { ...initialState, settings: s.settings };
    case "START_GAME": {
      const players: Player[] = a.names.map((name, i) => ({
        id: i,
        name,
        chips: a.settings.startingChips,
        hole: [null, null],
        folded: false,
        allIn: false,
        streetBet: 0,
        totalBet: 0,
        acted: false,
        out: false,
      }));
      return startHand({ ...initialState, settings: a.settings, players }, 0);
    }
    case "SET_HOLE":
      return {
        ...s,
        players: s.players.map((p) => (p.id === a.playerId ? { ...p, hole: a.cards } : p)),
      };
    case "SET_COMMUNITY": {
      const community = [...s.community];
      for (const { index, card } of a.cards) community[index] = card;
      return { ...s, community };
    }
    case "CONFIRM_CARDS": {
      if (s.phase !== "cards") return s;
      if (s.players.filter(inHand).length <= 1) return finishByFold(s);
      if (!cardsReady(s)) return s;
      return beginBetting(s);
    }
    case "ACT":
      return act(s, a.move, a.amount);
    case "TOGGLE_FOLD": {
      if (s.settings.trackChips || s.phase !== "cards") return s;
      return {
        ...s,
        players: s.players.map((p) => (p.id === a.playerId ? { ...p, folded: !p.folded } : p)),
      };
    }
    case "REBUY": {
      return {
        ...s,
        players: s.players.map((p) =>
          p.id === a.playerId ? { ...p, chips: p.chips + s.settings.startingChips } : p,
        ),
      };
    }
    case "NEXT_HAND": {
      if (s.settings.trackChips) {
        const alive = s.players.filter((p) => p.chips > 0);
        if (alive.length < 2) return { ...s, phase: "gameover" };
        const dealer = nextIndex(s.players, s.dealer, (p) => p.chips > 0);
        return startHand(s, dealer);
      }
      return startHand(s, (s.dealer + 1) % s.players.length);
    }
    default:
      return s;
  }
}
