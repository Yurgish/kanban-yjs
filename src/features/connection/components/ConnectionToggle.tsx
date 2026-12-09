import type { ConnectionStatus } from "@sync";
import { Button, cn } from "@ui";
import { Wifi, WifiOff } from "lucide-react";
import { useConnection } from "../context.ts";

const LABEL: Record<ConnectionStatus, string> = {
  offline: "Offline",
  connecting: "Connecting…",
  syncing: "Syncing…",
  online: "Online",
};

const DOT: Record<ConnectionStatus, string> = {
  offline: "bg-neutral-400",
  connecting: "bg-amber-400",
  syncing: "bg-amber-400",
  online: "bg-emerald-500",
};

/**
 * Status indicator plus the Offline/Online toggle (FR-13). Going offline
 * closes the relay connection only: edits keep working and are stored
 * locally, then merge when the user goes back online.
 */
export function ConnectionToggle() {
  const { connection, state } = useConnection();
  const offline = state.status === "offline";

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="flex items-center gap-1.5" aria-live="polite">
        <span className={cn("size-2 rounded-full", DOT[state.status])} />
        {LABEL[state.status]}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={offline ? connection.goOnline : connection.goOffline}
      >
        {offline ? <Wifi /> : <WifiOff />}
        {offline ? "Go online" : "Go offline"}
      </Button>
    </div>
  );
}
