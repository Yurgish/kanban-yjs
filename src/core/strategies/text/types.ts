import type { Entry } from "../../doc/schema.ts";
import type { TextField } from "../../model/index.ts";

/** How card text (title, description) is stored. A: Y.Text; B: plain LWW string. */
export interface TextStrategy {
  /** Writes the initial value of a field on a new card. */
  init(entry: Entry, field: TextField, value: string): void;
  read(entry: Entry, field: TextField): string;
  /** Changes a field to `next`. */
  replace(entry: Entry, field: TextField, next: string): void;
}
