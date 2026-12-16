import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

// Dev-only hook for Playwright E2E — never included in a production build
// (import.meta.env.DEV is statically false there, so this whole block is
// dead-code-eliminated). Lets tests read store state without a UI round-trip.
if (import.meta.env.DEV) {
  import("./store/gameStore").then(({ useGameStore }) => {
    (window as unknown as { __E2E_STORE__: typeof useGameStore }).__E2E_STORE__ = useGameStore;
  });
}

createRoot(document.getElementById("root")!).render(<App />);
