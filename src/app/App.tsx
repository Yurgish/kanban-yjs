import { Board, useBoard } from "@features/board";
import { ConnectionToggle } from "@features/connection";
import { PresenceList } from "@features/presence";
import type { UserProfile } from "@shared";
import { Plus } from "lucide-react";
import { BoardProvider } from "./providers/BoardProvider.tsx";
import type { BoardRoute } from "./routes.ts";

interface AppProps {
  route: BoardRoute;
  profile: UserProfile;
}

export function App({ route, profile }: AppProps) {
  return (
    <div className="flex h-dvh flex-col">
      <BoardProvider key={route.boardId} route={route} profile={profile}>
        <Header profile={profile} />
        <Board />
      </BoardProvider>
    </div>
  );
}

function Header({ profile }: { profile: UserProfile }) {
  // Members come from the board document; the presence feature adds who is online.
  const { members } = useBoard();
  return (
    <header className="flex items-center gap-4 border-b px-4 py-2">
      <h1 className="font-semibold">kanban-yjs</h1>
      <a
        href="/"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <Plus className="size-4" /> New board
      </a>
      <div className="ml-auto flex items-center gap-4">
        <PresenceList members={members} selfId={profile.id} />
        <ConnectionToggle />
      </div>
    </header>
  );
}
