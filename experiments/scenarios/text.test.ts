import { strategyVariants } from "@core";
import { afterAll, describe, expect, it } from "vitest";
import { createPair, TODO } from "../harness/createPair.ts";
import { findCard } from "../harness/inspect.ts";
import { recorder } from "../report/record.ts";

const rec = recorder("scenarios-text");
afterAll(() => rec.flush());

describe.each(strategyVariants)(
  "text scenarios ($name)",
  ({ name, config }) => {
    /** A card both replicas have, with the given title. */
    function setup(title: string) {
      const pair = createPair(config);
      const card = pair.a.createCard(TODO, title);
      pair.exchange();
      const titleOf = () => findCard(pair.a.snapshot(), card)?.title ?? "";
      return { ...pair, card, titleOf };
    }

    it("E1: concurrent edits in different places of one title", () => {
      const { a, b, exchange, card, titleOf } = setup("Hello world");
      a.editTitle(card, "Hello big world");
      b.editTitle(card, "Hello world!");
      exchange();

      expect(a.snapshot()).toEqual(b.snapshot());
      const title = titleOf();
      rec.add({
        kind: "scenario",
        id: "E1",
        title: "A and B edit different places of one text",
        variant: name,
        outcome: {
          result: title,
          editA: title.includes("big"),
          editB: title.endsWith("!"),
        },
      });
    });

    it("E2: concurrent inserts at the same place", () => {
      const { a, b, exchange, card, titleOf } = setup("Hello");
      a.editTitle(card, "Hello Ann");
      b.editTitle(card, "Hello Bob");
      exchange();

      expect(a.snapshot()).toEqual(b.snapshot());
      const title = titleOf();
      // Nothing lost means every typed character is still there.
      const typed = "Hello".length + " Ann".length + " Bob".length;
      rec.add({
        kind: "scenario",
        id: "E2",
        title: "A and B edit the same place of one text",
        variant: name,
        outcome: { result: title, charsLost: typed - title.length },
      });
    });
  },
);
