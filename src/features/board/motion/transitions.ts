import type { Transition } from "motion/react";

/** Moves of cards and columns (`layout`), including a peer's move. */
export const LAYOUT: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 40,
};

/** While this user drags, dnd-kit owns the motion: Motion jumps instantly. */
export const INSTANT: Transition = { duration: 0 };

/** Enter and exit of a card or column. */
export const PRESENCE = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.12 } },
} as const;

/** How long a peer's change stays highlighted. */
export const FLASH_SECONDS = 1.2;
