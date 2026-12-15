"use client";

import { useEffect, useState } from "react";

/**
 * Shows its "revealed" content only while a finger or mouse button is held down.
 * Letting go (or sliding off) hides it again, so nobody forgets to hide their cards.
 */
export default function HoldToPeek({
  children,
  label = "Hold to peek",
  className = "",
}: {
  children: (revealed: boolean) => React.ReactNode;
  label?: string;
  className?: string;
}) {
  const [held, setHeld] = useState(false);

  // Safety net: hide again if the page loses focus mid-peek.
  useEffect(() => {
    if (!held) return;
    const stop = () => setHeld(false);
    window.addEventListener("blur", stop);
    window.addEventListener("pointerup", stop);
    return () => {
      window.removeEventListener("blur", stop);
      window.removeEventListener("pointerup", stop);
    };
  }, [held]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={held}
      className={`select-none touch-none [-webkit-touch-callout:none] cursor-pointer ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        setHeld(true);
      }}
      onPointerUp={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          setHeld(true);
        }
      }}
      onKeyUp={() => setHeld(false)}
      onBlur={() => setHeld(false)}
    >
      {children(held)}
    </div>
  );
}
