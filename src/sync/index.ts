// Public API of @sync: board-agnostic infrastructure around any Y.Doc.
export {
  type Connection,
  type ConnectionState,
  type ConnectionStatus,
  createConnection,
  type ProviderLike,
} from "./connectionState.ts";
export { createPersistence, type Persistence } from "./persistence.ts";
export {
  type AwarenessLike,
  createPresence,
  type Peer,
  type Presence,
} from "./presence.ts";
export {
  createTransport,
  type Transport,
  type TransportOptions,
} from "./transport.ts";
