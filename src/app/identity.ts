import { createId, type UserProfile } from "@shared";

const USER_ID_KEY = "kanban-yjs:userId";
const PROFILE_KEY = "kanban-yjs:profile";

const ADJECTIVES = [
  "Swift",
  "Calm",
  "Brave",
  "Clever",
  "Quiet",
  "Bright",
  "Lucky",
  "Gentle",
  "Bold",
  "Witty",
];
const ANIMALS = [
  "Otter",
  "Fox",
  "Owl",
  "Panda",
  "Lynx",
  "Heron",
  "Badger",
  "Koala",
  "Falcon",
  "Hedgehog",
];
/** Saturated enough for white initials and outlines on a light board. */
const COLORS = [
  "#e11d48",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#c026d3",
];

const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)] as T;

/**
 * This browser's user (there are no accounts): a stable id, written into
 * `lastEditedBy`, plus a random name and color for presence. Stored locally,
 * so the same browser stays the same user across reloads and boards.
 */
export function getProfile(): UserProfile {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(USER_ID_KEY, id);
  }

  const stored = readStored();
  if (stored) return { id, ...stored };

  const fresh = {
    name: `${pick(ADJECTIVES)} ${pick(ANIMALS)}`,
    color: pick(COLORS),
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(fresh));
  return { id, ...fresh };
}

function readStored(): Omit<UserProfile, "id"> | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "");
    if (
      typeof value === "object" &&
      value !== null &&
      "name" in value &&
      "color" in value &&
      typeof value.name === "string" &&
      typeof value.color === "string"
    ) {
      return { name: value.name, color: value.color };
    }
  } catch {
    // Missing or corrupted: a new profile is generated.
  }
  return null;
}
