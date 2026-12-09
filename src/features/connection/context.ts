import type { Connection, ConnectionState } from "@sync";
import { createContext, useContext, useSyncExternalStore } from "react";

/** The board's connection to the relay. The app creates it and provides it here. */
export const ConnectionContext = createContext<Connection | null>(null);

export function useConnection(): {
  connection: Connection;
  state: ConnectionState;
} {
  const connection = useContext(ConnectionContext);
  if (!connection) {
    throw new Error("useConnection must be used inside ConnectionContext");
  }
  const state = useSyncExternalStore(
    connection.subscribe,
    connection.getSnapshot,
  );
  return { connection, state };
}
