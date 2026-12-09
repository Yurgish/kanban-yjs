import { createId } from "@shared";

const USER_ID_KEY = "kanban-yjs:userId";

/**
 * A stable id for this browser, stored locally (there are no accounts).
 * Written into `lastEditedBy`; name and color are added with presence (stage 3).
 */
export function getUserId(): string {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}
