import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./i18n";
// Must load before the first render to catch the early beforeinstallprompt event
import "./pwa/installPrompt";
// Starts checking the internet and the API server as soon as the app opens
import "./connection/connectionStatus";
// Loads the on-device copy used when offline, and keeps it fresh
import "./offline/snapshotStore";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
