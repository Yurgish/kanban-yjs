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

/** Someone who opened the board. `lastEditedBy` points here by `id`. */
export interface Member {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

/** What a client writes about itself when it opens a board. */
export type MemberInfo = Pick<Member, "name" | "color">;

export interface BoardSnapshot {
  /** Live columns, in board order, each with its live cards in order. */
  readonly columns: readonly ColumnView[];
  /** Live cards whose column is missing or deleted (PRD §4.5, FR-9). */
  readonly orphans: readonly CardView[];
  /** Everyone who ever joined, online or not (who is online comes from presence). */
  readonly members: ReadonlyMap<string, Member>;
  readonly stats: {
    /** Extra copies of card ids in the order structure (order=yArray, E3). */
    readonly duplicates: number;
    /** Extra copies of column ids in the order structure (order=yArray, E7). */
    readonly columnDuplicates: number;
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
