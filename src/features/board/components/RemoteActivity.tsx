import type { CSSProperties } from "react";
import type { RemoteActivity } from "../hooks/usePresence.ts";

/** An outline in the color of the first peer working on the item. */
export function activityOutline(
  activities: readonly RemoteActivity[],
): CSSProperties | undefined {
  const first = activities[0];
  if (!first) return undefined;
  return { outline: `2px solid ${first.user.color}`, outlineOffset: 1 };
}

/** "Swift Otter is editing" tag on the item's top edge (parent is `relative`). */
export function ActivityLabel({
  activities,
}: {
  activities: readonly RemoteActivity[];
}) {
  const first = activities[0];
  if (!first) return null;
  const others = activities.length > 1 ? ` +${activities.length - 1}` : "";
  return (
    <span
      style={{ backgroundColor: first.user.color }}
      className="pointer-events-none absolute -top-2.5 right-2 z-10 rounded px-1.5 text-[10px] leading-4 font-medium whitespace-nowrap text-white"
    >
      {first.user.name} is {first.kind}
      {others}
    </span>
  );
}
