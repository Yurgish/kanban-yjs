import { Board } from "@features/board";
import { BoardProvider } from "./providers/BoardProvider.tsx";

export function App() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b px-4 py-3">
        <h1 className="font-semibold">kanban-yjs</h1>
      </header>
      <BoardProvider>
        <Board />
      </BoardProvider>
    </div>
  );
}
