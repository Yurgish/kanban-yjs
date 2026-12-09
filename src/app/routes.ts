import { type BoardId, createId, type StrategyConfig } from "@shared";

const BOARD_PATH = /^\/board\/([a-z0-9-]+)\/?$/;

/** `/board/<id>` → id; anything else → null. */
export function parseBoardPath(pathname: string): BoardId | null {
  const match = BOARD_PATH.exec(pathname);
  return match ? (match[1] as BoardId) : null;
}

export interface BoardRoute {
  readonly boardId: BoardId;
  /** The board was created by this page load (it did not come from a link). */
  readonly isNew: boolean;
}

/**
 * The app has one route, `/board/<id>` (FR-12), so there is no router.
 * Any other path starts a new board and rewrites the URL to its link,
 * keeping the query string (the strategy variants).
 */
export function resolveBoard(): BoardRoute {
  const existing = parseBoardPath(window.location.pathname);
  if (existing) return { boardId: existing, isNew: false };

  const boardId = createId() as BoardId;
  window.history.replaceState(
    null,
    "",
    `/board/${boardId}${window.location.search}`,
  );
  return { boardId, isNew: true };
}

/**
 * Relay room and IndexedDB name. The variants are part of it: clients running
 * different strategies on one document would corrupt each other's data
 * (e.g. `fractional` and `yArray` read different keys).
 */
export function storageKey(boardId: BoardId, config: StrategyConfig): string {
  return `kanban-yjs/${boardId}/${config.text}-${config.order}-${config.delete}`;
}
