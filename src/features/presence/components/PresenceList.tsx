import type { UserProfile } from "@shared";
import { Avatar, cn } from "@ui";
import { usePeers } from "../context.ts";

interface PresenceListProps {
  /** Everyone who ever opened the board (from the document), by user id. */
  members: ReadonlyMap<string, Omit<UserProfile, "id">>;
  /** This client's user id. */
  selfId: string;
}

interface Row {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly online: boolean;
}

/**
 * Who joined the board and who is online now (FR-14). The member list comes
 * from the document and survives reloads; "online" comes from awareness, which
 * only knows the clients connected right now.
 */
export function PresenceList({ members, selfId }: PresenceListProps) {
  const peers = usePeers();
  const online = new Set(peers.map((peer) => peer.state.user.id));

  const rows = new Map<string, Row>();
  for (const [id, member] of members) {
    rows.set(id, { id, ...member, online: online.has(id) });
  }
  // A peer may be online before its member entry has reached us.
  for (const { state } of peers) {
    rows.set(state.user.id, { ...state.user, online: true });
  }

  const sorted = [...rows.values()].sort(
    (a, b) =>
      Number(b.id === selfId) - Number(a.id === selfId) ||
      Number(b.online) - Number(a.online) ||
      a.name.localeCompare(b.name),
  );

  return (
    <ul aria-label="Board members" className="flex items-center -space-x-1">
      {sorted.map((row) => {
        const self = row.id === selfId;
        const status = self ? "you" : row.online ? "online" : "offline";
        return (
          <li key={row.id} className="relative">
            <Avatar
              name={row.name}
              color={row.color}
              dimmed={!self && !row.online}
              title={`${row.name} (${status})`}
              className={cn("ring-2 ring-background", self && "ring-ring")}
            />
            {row.online && !self && (
              <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
            )}
          </li>
        );
      })}
    </ul>
  );
}
