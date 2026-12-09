import { type BoardStore, createBoardStore, createDoc } from "@core";
import { BoardContext } from "@features/board";
import { type ReactNode, useEffect, useState } from "react";
import { configFromUrl } from "../config.ts";
import { getUserId } from "../identity.ts";

/**
 * Composition root: Y.Doc → BoardStore → context for the features.
 *
 * Created in an effect with a matching cleanup, because StrictMode mounts
 * twice in development: the first store is destroyed, the second one lives.
 * Stage 2 adds IndexedDB and the WebSocket provider here, and seeding moves
 * after the local data has loaded.
 */
export function BoardProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<BoardStore | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const doc = createDoc();
    let created: BoardStore;
    try {
      created = createBoardStore(doc, {
        config: configFromUrl(),
        userId: getUserId(),
      });
    } catch (cause) {
      // Unknown or not yet implemented variant in the URL.
      setError(cause instanceof Error ? cause.message : String(cause));
      doc.destroy();
      return;
    }
    created.seedDefaultColumns();
    setStore(created);
    return () => {
      created.destroy();
      doc.destroy();
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="p-4 text-destructive">
        {error}
      </p>
    );
  }
  if (!store) return null;
  return <BoardContext value={store}>{children}</BoardContext>;
}
