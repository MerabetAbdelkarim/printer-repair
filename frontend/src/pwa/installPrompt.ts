import { useSyncExternalStore } from "react";

// Chrome/Edge (desktop and Android) fire `beforeinstallprompt` once, early in the page load,
// often before the user has logged in and the sidebar exists. So the event is captured here at
// module load (imported from main.tsx) and exposed to React through a small store.

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  // iOS Safari
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iOS has no install prompt API: the user installs from Safari's Share menu.
// iPadOS 13+ reports itself as Mac, hence the touch check.
const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); // keep our own button instead of the mini-infobar
  deferredPrompt = e as BeforeInstallPromptEvent;
  notify();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  notify();
});

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

/**
 * - "prompt": the browser can show its native install dialog (call `install()`).
 * - "ios": show the manual Share → Add to Home Screen instructions.
 * - null: already installed, or the browser does not support installing.
 */
export function useInstallPrompt() {
  const canPrompt = useSyncExternalStore(subscribe, () => deferredPrompt !== null);
  const mode: "prompt" | "ios" | null = isStandalone() ? null : canPrompt ? "prompt" : isIos() ? "ios" : null;

  const install = async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    await prompt.prompt();
    await prompt.userChoice;
    // A prompt can only be used once
    deferredPrompt = null;
    notify();
  };

  return { mode, install };
}
