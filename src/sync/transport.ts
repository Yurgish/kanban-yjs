import { WebsocketProvider } from "y-websocket";
import type * as Y from "yjs";

export type Transport = WebsocketProvider;

export interface TransportOptions {
  /** Relay address, e.g. `ws://localhost:1234`. */
  readonly url: string;
  /** Room name; every client in the room shares the document. */
  readonly room: string;
}

/**
 * Connects the document to the y-websocket relay (FR-12). The relay only
 * forwards updates; merging happens in each client's Y.Doc.
 *
 * `disableBc`: without it tabs of one browser also sync over BroadcastChannel,
 * and the Offline toggle would not isolate them. The relay stays the only channel.
 */
export function createTransport(
  doc: Y.Doc,
  { url, room }: TransportOptions,
): Transport {
  return new WebsocketProvider(url, room, doc, { disableBc: true });
}
