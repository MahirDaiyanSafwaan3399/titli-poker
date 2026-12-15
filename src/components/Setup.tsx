"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Card } from "@/lib/cards";
import { Settings } from "@/lib/game";
import PlayingCard from "./PlayingCard";
import { Avatar, Butterfly, Button, Chip, Icon } from "./ui";

interface Props {
  defaults: Settings;
  onStart: (names: string[], settings: Settings) => void;
  onCheatSheet: () => void;
}

const FAN: Card[] = [
  { rank: 14, suit: "s" },
  { rank: 13, suit: "h" },
  { rank: 12, suit: "d" },
];

export default function Setup({ defaults, onStart, onCheatSheet }: Props) {
  const [count, setCount] = useState(4);
  const [names, setNames] = useState<string[]>(Array.from({ length: 10 }, () => ""));
  const [settings, setSettings] = useState<Settings>({ ...defaults, privateMode: defaults.privateMode ?? true });

  const finalNames = names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`);
  const dupes = new Set(finalNames.filter((n, i) => finalNames.indexOf(n) !== i));
  const blindsOk =
    !settings.trackChips ||
    (settings.smallBlind > 0 && settings.bigBlind >= settings.smallBlind && settings.startingChips > settings.bigBlind);
  const ok = dupes.size === 0 && blindsOk;

  return (
    <div className="min-h-dvh bg-caramel">
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-14 lg:px-8 lg:py-14 lg:items-start">
        {/* Hero */}
        <section className="relative px-5 pt-6 pb-10 sm:px-8 lg:px-0 lg:pt-4 lg:sticky lg:top-14 overflow-hidden lg:overflow-visible">
          <div className="flex items-center gap-2">
            <Butterfly className="w-9 h-9" />
            <span className="font-display font-bold text-lg text-ink">Titli</span>
          </div>

          <HeroArt />

          <h1 className="font-display font-bold text-ink text-[44px] leading-[0.95] sm:text-6xl lg:text-7xl mt-2 max-w-[11ch]">
            Poker night, without the guesswork
          </h1>
          <p className="mt-4 text-ink/75 text-[17px] leading-relaxed max-w-[44ch]">
            Deal the cards at your table as usual, then enter them here. Titli runs the betting, keeps everyone&apos;s cards
            private on one shared phone, and explains every result so you learn while you play.
          </p>
          <div className="flex flex-wrap gap-2 mt-6">
            <a
              href="/titli-poker-guide.pdf"
              target="_blank"
              className="inline-flex items-center gap-2 h-11 px-4 rounded-2xl bg-ink/10 hover:bg-ink/15 text-ink font-semibold text-[15px] transition-colors"
            >
              <Icon name="pdf" className="w-[18px] h-[18px]" />
              Beginner&apos;s guide (PDF)
            </a>
            <button
              onClick={onCheatSheet}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-2xl bg-ink/10 hover:bg-ink/15 text-ink font-semibold text-[15px] transition-colors"
            >
              <Icon name="book" className="w-[18px] h-[18px]" />
              Hand rankings
            </button>
          </div>
        </section>

        {/* Form */}
        <motion.section
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 22, delay: 0.1 }}
          className="bg-white rounded-t-[32px] lg:rounded-[32px] px-5 pt-7 pb-10 sm:px-8 lg:shadow-[0_6px_0_rgba(35,21,14,0.18)]"
        >
          <h2 className="font-display font-bold text-2xl text-ink">Set up the table</h2>

          <div className="mt-6 flex items-center justify-between rounded-3xl bg-fog p-2">
            <StepBtn label="Fewer players" icon="minus" onClick={() => setCount((c) => Math.max(2, c - 1))} disabled={count <= 2} />
            <div className="text-center">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={count}
                  initial={{ y: -16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 16, opacity: 0 }}
                  className="font-display font-bold text-5xl text-ink tabular-nums leading-none"
                >
                  {count}
                </motion.div>
              </AnimatePresence>
              <div className="text-sm text-muted mt-1">players at the table</div>
            </div>
            <StepBtn label="More players" icon="plus" onClick={() => setCount((c) => Math.min(10, c + 1))} disabled={count >= 10} />
          </div>

          <div className="mt-7">
            <h3 className="font-semibold text-ink">Names</h3>
            <p className="text-sm text-muted mt-0.5">Go round the table clockwise. The first player deals the first hand.</p>
            <div className="mt-3 grid sm:grid-cols-2 gap-2">
              <AnimatePresence initial={false}>
                {Array.from({ length: count }).map((_, i) => (
                  <motion.label
                    key={i}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className={`flex items-center gap-3 rounded-2xl border-2 pl-2 pr-3 h-14 transition-colors focus-within:border-ink ${
                      dupes.has(finalNames[i]) ? "border-suit-red" : "border-line"
                    }`}
                  >
                    <Avatar name={finalNames[i]} index={i} size={36} />
                    <input
                      value={names[i]}
                      onChange={(e) => {
                        const next = [...names];
                        next[i] = e.target.value.slice(0, 16);
                        setNames(next);
                      }}
                      placeholder={`Player ${i + 1}`}
                      aria-label={`Name of player ${i + 1}`}
                      className="flex-1 min-w-0 bg-transparent outline-none text-[16px] font-medium text-ink placeholder:text-muted/60"
                    />
                  </motion.label>
                ))}
              </AnimatePresence>
            </div>
            {dupes.size > 0 && <p className="text-sm text-suit-red mt-2">Two players have the same name. Give each player a different one.</p>}
          </div>

          <div className="mt-7 divide-y divide-line border-y border-line">
            <Toggle
              on={settings.privateMode}
              onToggle={() => setSettings({ ...settings, privateMode: !settings.privateMode })}
              title="Private mode for one shared phone"
              desc={
                settings.privateMode
                  ? "Cards stay face down. Each player enters and peeks at their own cards, and everything is shown at the showdown."
                  : "Everyone's cards are shown face up, which is handy when you're learning together with open cards."
              }
            />
            <Toggle
              on={settings.trackChips}
              onToggle={() => setSettings({ ...settings, trackChips: !settings.trackChips })}
              title="Track chips and betting"
              desc={
                settings.trackChips
                  ? "Titli posts the blinds, says whose turn it is and keeps count of the pot."
                  : "Just enter the cards and Titli tells you who wins. Handle chips yourselves."
              }
            />
          </div>

          <AnimatePresence initial={false}>
            {settings.trackChips && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="grid grid-cols-3 gap-2 pt-5">
                  {(
                    [
                      ["startingChips", "Starting chips"],
                      ["smallBlind", "Small blind"],
                      ["bigBlind", "Big blind"],
                    ] as const
                  ).map(([k, label]) => (
                    <label key={k} className="block">
                      <span className="text-[13px] text-muted">{label}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={settings[k] || ""}
                        onChange={(e) => setSettings({ ...settings, [k]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                        className="mt-1 w-full h-12 rounded-2xl bg-fog px-3 font-display font-bold text-lg text-ink outline-none focus:ring-2 focus:ring-ink tabular-nums"
                      />
                    </label>
                  ))}
                </div>
                <p className="text-sm text-muted mt-3 leading-relaxed">
                  Blinds are small forced bets from the two players left of the dealer, so every hand has something to play
                  for.
                </p>
                {!blindsOk && (
                  <p className="text-sm text-suit-red mt-1">
                    The big blind must be at least the small blind, and the starting chips must be more than the big blind.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <Button size="lg" className="w-full mt-8" disabled={!ok} onClick={() => onStart(finalNames, settings)}>
            Deal the first hand
          </Button>
        </motion.section>
      </div>
    </div>
  );
}

function StepBtn({ label, icon, onClick, disabled }: { label: string; icon: "plus" | "minus"; onClick: () => void; disabled?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="w-14 h-14 rounded-2xl bg-white text-ink grid place-items-center lift disabled:opacity-30"
    >
      <Icon name={icon} className="w-6 h-6" />
    </motion.button>
  );
}

function Toggle({ on, onToggle, title, desc }: { on: boolean; onToggle: () => void; title: string; desc: string }) {
  return (
    <button onClick={onToggle} role="switch" aria-checked={on} className="w-full flex items-start justify-between gap-4 py-4 text-left">
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-muted mt-0.5 leading-snug">{desc}</span>
      </span>
      <span className={`relative mt-0.5 w-[52px] h-8 rounded-full transition-colors shrink-0 ${on ? "bg-moss" : "bg-line"}`}>
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
          className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] ${on ? "right-1" : "left-1"}`}
        />
      </span>
    </button>
  );
}

/** Illustrated table corner: felt blob, fanned cards, chips and the butterfly. */
function HeroArt() {
  return (
    <div className="relative h-[230px] sm:h-[270px] lg:h-[300px] mt-2 -mr-5 sm:mr-0" aria-hidden>
      <svg viewBox="0 0 400 300" className="absolute right-0 top-0 h-full w-auto" preserveAspectRatio="xMaxYMid meet">
        <path d="M120 40C190-5 330-10 380 50c45 54 25 160-40 205-70 48-210 50-260 0C30 205 50 85 120 40z" fill="var(--color-moss)" />
        <path d="M150 70c45-25 140-28 175 10 32 35 18 110-25 140-48 33-140 33-172 0-30-31-23-120 22-150z" fill="var(--color-moss-dark)" opacity=".35" />
        <path d="M60 230c20-10 45-6 58 8" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".25" />
      </svg>
      <div className="absolute right-[18%] sm:right-[22%] top-[18%] flex">
        {FAN.map((c, i) => (
          <motion.div
            key={i}
            className="-mx-3"
            initial={{ rotate: 0, y: 40, opacity: 0 }}
            animate={{ rotate: (i - 1) * 14, y: i === 1 ? -10 : 4, opacity: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 14, delay: 0.2 + i * 0.1 }}
          >
            <PlayingCard card={c} size="lg" delay={0.2 + i * 0.1} />
          </motion.div>
        ))}
      </div>
      <motion.div
        className="absolute right-[6%] bottom-[10%] flex flex-col-reverse"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.55 }}
      >
        {["var(--color-clay)", "var(--color-mustard)", "var(--color-ink)", "var(--color-clay)"].map((c, i) => (
          <div key={i} className="w-12 h-3 -mt-0.5 rounded-[50%] border-2 border-white" style={{ background: c }} />
        ))}
      </motion.div>
      <motion.div
        className="absolute left-[46%] sm:left-[40%] bottom-[6%]"
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.6, type: "spring", stiffness: 200, damping: 12 }}
      >
        <Chip className="w-11 h-11" color="var(--color-mustard)" />
      </motion.div>
      <motion.div
        className="absolute right-[44%] top-[2%]"
        initial={{ opacity: 0, x: -30, y: 20 }}
        animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
        transition={{ opacity: { delay: 0.7 }, x: { delay: 0.7, duration: 0.8 }, y: { delay: 1.5, duration: 3.2, repeat: Infinity, ease: "easeInOut" } }}
      >
        <Butterfly className="w-14 h-14 drop-shadow-[0_3px_0_rgba(35,21,14,0.15)]" />
      </motion.div>
    </div>
  );
}
