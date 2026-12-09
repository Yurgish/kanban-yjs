import type { CardId, ColumnId } from "@shared";

/**
 * The read model the UI and experiments see. It hides every strategy detail
 * (positions, deleted flags, arrays), so switching variants never changes the UI.
 */

export type TextField = "title" | "description";

export interface CardView {
  readonly id: CardId;
  /** `null` for cards in the "No column" bucket. */
  readonly columnId: ColumnId | null;
  readonly title: string;
  readonly description: string;
  readonly lastEditedBy: string | null;
}

export interface ColumnView {
  readonly id: ColumnId;
  readonly title: string;
  readonly cards: readonly CardView[];
}

export interface BoardSnapshot {
  /** Live columns, in board order, each with its live cards in order. */
  readonly columns: readonly ColumnView[];
  /** Live cards whose column is missing or deleted (PRD §4.5, FR-9). */
  readonly orphans: readonly CardView[];
  readonly stats: {
    /** Card ids seen more than once in the order structure (order=yArray, E3). */
    readonly duplicates: number;
  };
}

/**
 * Where to put a card: before `beforeId` in `columnId`, or at the end when `null`.
 * One neighbour is enough: the other one follows from the current state, and
 * passing both could become contradictory after a remote change.
 */
export interface CardTarget {
  readonly columnId: ColumnId;
  readonly beforeId: CardId | null;
}
