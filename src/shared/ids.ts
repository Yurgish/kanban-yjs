declare const brand: unique symbol;

/** A string the compiler treats as a distinct type, so a CardId cannot be passed where a ColumnId is expected. */
type Brand<Name extends string> = string & { readonly [brand]: Name };

export type CardId = Brand<"CardId">;
export type ColumnId = Brand<"ColumnId">;
export type BoardId = Brand<"BoardId">;

/** Ids are injected, so experiments can use a deterministic generator. */
export type IdGenerator = () => string;

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/**
 * Random 16-char id.
 *
 * Uses `crypto.getRandomValues` rather than `crypto.randomUUID`: the latter only
 * exists in secure contexts, and a two-device demo over `http://<lan-ip>` is not one.
 * The modulo bias of `byte % 36` is irrelevant for 36^16 possible ids.
 */
export const createId: IdGenerator = () => {
  let id = "";
  for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
    id += ALPHABET[byte % ALPHABET.length];
  }
  return id;
};

/** Deterministic ids (`c1`, `c2`, ...) for tests and experiments. */
export function sequentialIds(prefix = "id"): IdGenerator {
  let next = 0;
  return () => `${prefix}${++next}`;
}
