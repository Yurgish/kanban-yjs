import { type BoardStore, createBoardStore, createDoc } from "@core";
import { BoardContext, BoardPresenceContext } from "@features/board";
import { CardEditorContext, type CardEditorDeps } from "@features/card-editor";
import { ConnectionContext } from "@features/connection";
import { PresenceContext } from "@features/presence";
import { isPresenceState, type PresenceState, type UserProfile } from "@shared";
import {
  type Connection,
  createConnection,
  createPersistence,
  createPresence,
  createTransport,
  type Presence,
} from "@sync";
import { type ReactNode, useEffect, useState } from "react";
import { configFromUrl } from "../config.ts";
import { type BoardRoute, storageKey } from "../routes.ts";

const SYNC_URL = import.meta.env.VITE_SYNC_URL ?? "ws://localhost:1234";

interface Session {
  readonly store: BoardStore;
  readonly connection: Connection;
  readonly presence: Presence<PresenceState>;
  readonly editor: CardEditorDeps;
}

interface BoardProviderProps {
  route: BoardRoute;
  profile: UserProfile;
  children: ReactNode;
}

/**
 * Composition root: Y.Doc → BoardStore, IndexedDB, relay, awareness → contexts.
 *
 * Created in an effect with a matching cleanup, because StrictMode mounts
 * twice in development: the first session is torn down, the second one lives.
 * The board renders only after IndexedDB has loaded, so it never flashes empty.
 */
export function BoardProvider({
  route,
  profile,
  children,
}: BoardProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { boardId, isNew } = route;

  useEffect(() => {
    const doc = createDoc();
    let store: BoardStore;
    try {
      store = createBoardStore(doc, {
        config: configFromUrl(),
        userId: profile.id,
      });
    } catch (cause) {
      // Unknown or not yet implemented variant in the URL.
      setError(cause instanceof Error ? cause.message : String(cause));
      doc.destroy();
      return;
    }

    const key = storageKey(boardId, store.config);
    const persistence = createPersistence(doc, key);
    const transport = createTransport(doc, { url: SYNC_URL, room: key });
    const connection = createConnection(transport);
    const presence = createPresence(transport.awareness, isPresenceState);
    presence.setLocal({ user: profile, activity: null });

    let alive = true;
    let cancelSeed = () => {};
    void persistence.whenLoaded.then(() => {
      if (!alive) return;
      // Seed the default columns only where it cannot clash with existing
      // data: a board created here, or a linked board after the relay has
      // delivered its state (seeding earlier could revive a deleted column).
      if (isNew) store.seedDefaultColumns();
      else cancelSeed = connection.onFirstSync(store.seedDefaultColumns);
      store.join({ name: profile.name, color: profile.color });
      setSession({ store, connection, presence, editor: { store, presence } });
    });

    return () => {
      alive = false;
      cancelSeed();
      presence.destroy();
      connection.destroy();
      transport.destroy();
      persistence.destroy();
      store.destroy();
      doc.destroy();
    };
  }, [boardId, isNew, profile]);

  if (error) {
    return (
      <p role="alert" className="p-4 text-destructive">
        {error}
      </p>
    );
  }
  if (!session) return null;
  return (
    <BoardContext value={session.store}>
      <ConnectionContext value={session.connection}>
        <PresenceContext value={session.presence}>
          <BoardPresenceContext value={session.presence}>
            <CardEditorContext value={session.editor}>
              {children}
            </CardEditorContext>
          </BoardPresenceContext>
        </PresenceContext>
      </ConnectionContext>
    </BoardContext>
  );
}
