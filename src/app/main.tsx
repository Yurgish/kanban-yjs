import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { getProfile } from "./identity.ts";
import { resolveBoard } from "./routes.ts";
import "./styles/global.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root not found");
}

// Read once per page load: the URL may be rewritten to a new board's link.
const route = resolveBoard();
const profile = getProfile();

createRoot(rootElement).render(
  <StrictMode>
    <App route={route} profile={profile} />
  </StrictMode>,
);
