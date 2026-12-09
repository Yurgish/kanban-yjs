import { type BoardStore, DEFAULT_COLUMNS } from "@core";
import type { CardId, ColumnId } from "@shared";

/** What a client knows about a card it can work on. */
export interface KnownCard {
  title: string;
  columnId: ColumnId;
}

/** What a workload did, so a merge can be checked for losses (E8). */
export interface WorkloadLog {
  readonly created: CardId[];
  readonly deleted: Set<CardId>;
  /** Tokens typed into each card's title; each one must survive a merge. */
  readonly tokens: Map<CardId, string[]>;
}

/**
 * Runs `n` random board operations through BoardStore, reproducibly: the same
 * seed always gives the same operations. Mix: 30 % create card, 40 % type a
 * token into a title, 20 % move card, 10 % delete card.
 *
 * The client tracks cards in a local model instead of reading the snapshot
 * after every operation, which would make a 10 000-op run quadratic.
 * `initial` are cards both clients share before going offline.
 */
export function runWorkload(
  store: BoardStore,
  n: number,
  seed: number,
  initial: ReadonlyMap<CardId, KnownCard> = new Map(),
): WorkloadLog {
  const random = mulberry32(seed);
  const pick = <T>(items: readonly T[]): T =>
    items[Math.floor(random() * items.length)];
  const columns = DEFAULT_COLUMNS.map((column) => column.id);

  const model = new Map<CardId, KnownCard>();
  for (const [id, card] of initial) model.set(id, { ...card });
  const alive = [...model.keys()];
  const log: WorkloadLog = {
    created: [],
    deleted: new Set(),
    tokens: new Map(),
  };

  for (let i = 0; i < n; i++) {
    const roll = random();
    if (alive.length === 0 || roll < 0.3) {
      const columnId = columns[i % columns.length];
      const title = `card ${store.userId}${i}`;
      const id = store.createCard(columnId, title);
      model.set(id, { title, columnId });
      alive.push(id);
      log.created.push(id);
    } else if (roll < 0.7) {
      const id = pick(alive);
      const card = model.get(id) as KnownCard;
      const token = `[${store.userId}${i}]`;
      const at = pick(tokenBoundaries(card.title));
      card.title = card.title.slice(0, at) + token + card.title.slice(at);
      store.editTitle(id, card.title);
      log.tokens.set(id, [...(log.tokens.get(id) ?? []), token]);
    } else if (roll < 0.9) {
      const id = pick(alive);
      const columnId = pick(columns);
      const peers = alive.filter(
        (other) => other !== id && model.get(other)?.columnId === columnId,
      );
      const beforeId = peers.length > 0 && random() < 0.5 ? pick(peers) : null;
      store.moveCard(id, { columnId, beforeId });
      (model.get(id) as KnownCard).columnId = columnId;
    } else {
      const index = Math.floor(random() * alive.length);
      const [id] = alive.splice(index, 1);
      store.deleteCard(id);
      model.delete(id);
      log.deleted.add(id);
    }
  }
  return log;
}

/**
 * Positions outside every `[...]` token. Typing inside an earlier token would
 * break it locally, and E8 would count that as a merge loss.
 */
function tokenBoundaries(title: string): number[] {
  const positions = [0];
  let depth = 0;
  for (let i = 0; i < title.length; i++) {
    if (title[i] === "[") depth++;
    if (title[i] === "]") depth--;
    if (depth === 0) positions.push(i + 1);
  }
  return positions;
}

/** Small seeded PRNG: `Math.random` cannot be seeded. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
