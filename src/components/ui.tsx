"use client";

import { motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { Suit } from "@/lib/cards";

/* ------------------------------------------------------------------ suits */

export function SuitIcon({ suit, className = "" }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      {suit === "h" && (
        <path d="M12 21.2s-7.6-4.7-9.7-9.3C.8 8.4 2.9 4.4 6.6 4.4c2.1 0 3.7 1.1 5.4 3.3 1.7-2.2 3.3-3.3 5.4-3.3 3.7 0 5.8 4 4.3 7.5-2.1 4.6-9.7 9.3-9.7 9.3z" />
      )}
      {suit === "d" && <path d="M12 2.2 20.2 12 12 21.8 3.8 12z" />}
      {suit === "s" && (
        <path d="M12 2.4S3.8 8.5 3.8 13.6c0 2.6 2 4.5 4.4 4.5 1.3 0 2.4-.5 3.1-1.3-.2 1.9-1 3.5-2.4 4.9h6.2c-1.4-1.4-2.2-3-2.4-4.9.7.8 1.8 1.3 3.1 1.3 2.4 0 4.4-1.9 4.4-4.5 0-5.1-8.2-11.2-8.2-11.2z" />
      )}
      {suit === "c" && (
        <>
          <circle cx="12" cy="7.2" r="4.3" />
          <circle cx="6.9" cy="13.4" r="4.3" />
          <circle cx="17.1" cy="13.4" r="4.3" />
          <path d="M10.6 13.5h2.8c.2 3 1.1 5 2.8 7.1H7.8c1.7-2.1 2.6-4.1 2.8-7.1z" />
        </>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------- brand mark */

/** The Titli (butterfly) mark. Wings in clay and mustard. */
export function Butterfly({ className = "", mono }: { className?: string; mono?: string }) {
  const up = mono ?? "var(--color-clay)";
  const low = mono ?? "var(--color-mustard)";
  const body = mono ?? "var(--color-ink)";
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M31 31C25 15 12 6 6.5 12.5 1.8 18 6 29.5 15 32.5c5.5 1.8 11 .8 16-1.5z" fill={up} />
      <path d="M33 31c6-16 19-25 24.5-18.5C62.2 18 58 29.5 49 32.5c-5.5 1.8-11 .8-16-1.5z" fill={up} />
      <path d="M31 34c-8 0-17.5 4.5-17 12.5.4 6 6.8 8.3 11 5 4.2-3.3 6-10.5 6-17.5z" fill={low} />
      <path d="M33 34c8 0 17.5 4.5 17 12.5-.4 6-6.8 8.3-11 5-4.2-3.3-6-10.5-6-17.5z" fill={low} />
      <rect x="29.6" y="22" width="4.8" height="30" rx="2.4" fill={body} />
      <path d="M31 22c-1-5-3.5-8.5-7-10M33 22c1-5 3.5-8.5 7-10" stroke={body} strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Wordmark({ className = "", light }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Butterfly className="w-8 h-8 shrink-0" />
      <span className={`font-display font-bold text-xl leading-none ${light ? "text-white" : "text-ink"}`}>Titli Poker</span>
    </span>
  );
}

/* ---------------------------------------------------------------- avatars */

const AVATAR_COLORS = ["#c0603a", "#3f8a4f", "#f2b448", "#8cc3e6", "#8a4f7d", "#d89d5e", "#e07b6a", "#5f7f9e", "#b5a33a", "#6b4030"];
const AVATAR_TEXT = ["#fff", "#fff", "#23150e", "#23150e", "#fff", "#23150e", "#fff", "#fff", "#23150e", "#fff"];

export function Avatar({
  name,
  index,
  size = 40,
  className = "",
  bg,
  fg,
}: {
  name: string;
  index: number;
  size?: number;
  className?: string;
  bg?: string;
  fg?: string;
}) {
  const i = index % AVATAR_COLORS.length;
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={`inline-grid place-items-center rounded-full font-display font-bold shrink-0 ${className}`}
      style={{ width: size, height: size, background: bg ?? AVATAR_COLORS[i], color: fg ?? AVATAR_TEXT[i], fontSize: size * 0.4 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/* ------------------------------------------------------------------ chips */

export function Chip({ className = "", color = "var(--color-clay)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="11" fill={color} />
      <circle cx="12" cy="12" r="11" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="4.3 4.3" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
    </svg>
  );
}

/* ------------------------------------------------------------------ icons */

type IconName = "book" | "lock" | "eye" | "dice" | "phone" | "plus" | "minus" | "close" | "refresh" | "history" | "pdf" | "trophy" | "check" | "undo";

const PATHS: Record<IconName, ReactNode> = {
  book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />,
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  dice: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <circle cx="8.5" cy="8.5" r=".9" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r=".9" fill="currentColor" />
      <circle cx="12" cy="12" r=".9" fill="currentColor" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  history: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5" />
      <path d="M3.5 3.5v5h5M12 7.5V12l3 2" />
    </>
  ),
  pdf: (
    <>
      <path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" />
      <path d="M14 2.5V8h5.5M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4zM12 14v4M8 21h8M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" />
    </>
  ),
  check: <path d="M5 12.5 10 17.5 19.5 7" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
};

export function Icon({ name, className = "w-5 h-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}

/* ---------------------------------------------------------------- buttons */

type BtnProps = ComponentProps<typeof motion.button> & {
  variant?: "ink" | "clay" | "ghost" | "paper" | "outline";
  size?: "sm" | "md" | "lg";
};

export function Button({ variant = "ink", size = "md", className = "", children, disabled, ...rest }: BtnProps) {
  const v = {
    ink: "bg-ink text-white hover:bg-cocoa-deep",
    clay: "bg-clay text-white hover:bg-clay-dark",
    paper: "bg-white text-ink hover:bg-fog",
    ghost: "bg-fog text-ink hover:bg-line",
    outline: "bg-transparent text-ink border-2 border-ink/15 hover:border-ink/30",
  }[variant];
  const s = { sm: "h-9 px-3.5 text-sm rounded-xl", md: "h-12 px-5 text-[15px] rounded-2xl", lg: "h-14 px-6 text-base rounded-2xl" }[size];
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.97, y: 1 }}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors select-none disabled:opacity-40 disabled:cursor-not-allowed ${v} ${s} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/** Round icon-only button used in top bars. */
export function IconButton({
  icon,
  label,
  onClick,
  tone = "dark",
  active,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  tone?: "dark" | "light";
  active?: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-10 h-10 rounded-full grid place-items-center transition-colors ${
        tone === "dark"
          ? active
            ? "bg-mustard text-ink"
            : "bg-white/10 text-white hover:bg-white/20"
          : "bg-fog text-ink hover:bg-line"
      }`}
    >
      <Icon name={icon} className="w-[18px] h-[18px]" />
    </motion.button>
  );
}

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({
  open,
  onClose,
  children,
  label,
  side = "bottom",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  side?: "bottom" | "right";
}) {
  if (!open) return null;
  const right = side === "right";
  return (
    <motion.div
      className={`fixed inset-0 z-50 bg-ink/55 flex ${right ? "justify-end" : "items-end sm:items-center justify-center sm:p-6"}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        initial={right ? { x: "100%" } : { y: "100%" }}
        animate={right ? { x: 0 } : { y: 0 }}
        exit={right ? { x: "100%" } : { y: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
        className={
          right
            ? "h-full w-full max-w-md bg-white overflow-y-auto"
            : "w-full sm:max-w-2xl bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
        }
      >
        {!right && <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line" />}
        {children}
      </motion.div>
    </motion.div>
  );
}
