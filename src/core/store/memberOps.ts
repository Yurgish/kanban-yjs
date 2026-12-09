import * as Y from "yjs";
import { getMembers, MEMBER, readString } from "../doc/schema.ts";
import type { MemberInfo } from "../model/index.ts";
import { type OpsContext, transact } from "./context.ts";

/**
 * Records this client in the board's member list, so peers can show its name
 * and color even while it is offline (presence only knows who is online).
 *
 * Each client writes only its own key, so members never conflict. Nothing is
 * written when the entry is already up to date: opening a board must not
 * grow the document.
 */
export function join(ctx: OpsContext, info: MemberInfo): void {
  const members = getMembers(ctx.doc);
  const current = members.get(ctx.userId);
  if (
    current &&
    readString(current, MEMBER.name) === info.name &&
    readString(current, MEMBER.color) === info.color
  ) {
    return;
  }
  transact(ctx, () => {
    const entry = current ?? members.set(ctx.userId, new Y.Map<unknown>());
    entry.set(MEMBER.name, info.name);
    entry.set(MEMBER.color, info.color);
  });
}
