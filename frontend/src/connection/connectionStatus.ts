import { useSyncExternalStore } from "react";

/**
 * Tracks whether the app can reach the internet and the API server, so the user understands why
 * nothing loads. The hosted API (Render free tier) sleeps after 15 idle minutes and takes up to
 * about a minute to wake up; this is the main "server" case.
 *
 * - "online":     everything works (nothing is shown)
 * - "offline":    the browser has no network
 * - "connecting": the server has not answered yet (waking up, or unreachable)
 * - "restored":   the connection just came back (shown briefly)
 */
export type ConnectionStatus = "online" | "offline" | "connecting" | "restored";

export interface ConnectionState {
  status: ConnectionStatus;
  /** When the current problem started (ms), to show the elapsed time; null when there is none */
  problemSince: number | null;
}

const HEALTH_URL = "/api/health";
// A health check still pending after this long means the server is not answering normally
const SLOW_AFTER_MS = 3000;
// A sleeping server answers the pending request once awake, so let it run longer than SLOW_AFTER_MS
const REQUEST_TIMEOUT_MS = 20000;
// While there is a problem, check again this often
const RETRY_EVERY_MS = 5000;
// When coming back to the tab, recheck only if the last check is older than this
const RECHECK_ON_FOCUS_AFTER_MS = 30000;
const RESTORED_VISIBLE_MS = 3000;

let state: ConnectionState = {
  status: navigator.onLine ? "online" : "offline",
  problemSince: navigator.onLine ? null : Date.now(),
};
const listeners = new Set<() => void>();
const restoredListeners = new Set<() => void>();

let checking = false;
let lastCheckAt = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let restoredTimer: ReturnType<typeof setTimeout> | undefined;

function setState(next: ConnectionState) {
  if (next.status === state.status && next.problemSince === state.problemSince) return;
  state = next;
  listeners.forEach((l) => l());
}

function markProblem(status: "offline" | "connecting") {
  clearTimeout(restoredTimer);
  // Keep the original start time when switching between offline and connecting
  setState({ status, problemSince: state.problemSince ?? Date.now() });
}

function markServerUp() {
  clearTimeout(retryTimer);
  if (state.status === "online" || state.status === "restored") return;
  setState({ status: "restored", problemSince: null });
  restoredListeners.forEach((l) => l());
  clearTimeout(restoredTimer);
  restoredTimer = setTimeout(() => setState({ status: "online", problemSince: null }), RESTORED_VISIBLE_MS);
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => void checkServer(), RETRY_EVERY_MS);
}

/** Pings the API health endpoint and updates the status. Safe to call often: one check at a time. */
export async function checkServer(): Promise<void> {
  if (!navigator.onLine) {
    markProblem("offline");
    return;
  }
  if (checking) return;
  checking = true;
  lastCheckAt = Date.now();
  clearTimeout(retryTimer);

  const slowTimer = setTimeout(() => markProblem("connecting"), SLOW_AFTER_MS);
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(HEALTH_URL, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error(`health ${res.status}`);
    markServerUp();
  } catch {
    if (navigator.onLine) {
      markProblem("connecting");
      scheduleRetry();
    } else {
      markProblem("offline");
    }
  } finally {
    clearTimeout(slowTimer);
    clearTimeout(abortTimer);
    checking = false;
  }
}

/**
 * Called by the API client when a request fails without a usable answer (network error,
 * 502/503/504): the server may have gone to sleep or be unreachable.
 */
export function reportApiFailure() {
  void checkServer();
}

/** Runs `cb` each time the connection comes back, e.g. to refetch the page data. */
export function onConnectionRestored(cb: () => void) {
  restoredListeners.add(cb);
  return () => {
    restoredListeners.delete(cb);
  };
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useConnectionStatus(): ConnectionState {
  return useSyncExternalStore(subscribe, () => state);
}

/** Current state outside React (API layer) */
export function getConnectionState(): ConnectionState {
  return state;
}

/** Subscribe outside React; returns the unsubscribe function */
export const subscribeConnection = subscribe;

// ---- Wiring (runs once, imported from main.tsx) ----

window.addEventListener("offline", () => {
  clearTimeout(retryTimer);
  markProblem("offline");
});

window.addEventListener("online", () => {
  // Network is back; the server still has to confirm before we say "connected"
  markProblem("connecting");
  void checkServer();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (state.status !== "online" || Date.now() - lastCheckAt > RECHECK_ON_FOCUS_AFTER_MS) {
    void checkServer();
  }
});

// Check right away when the app opens: this also starts waking a sleeping server while the
// user is still typing their login, so the wait is shorter
void checkServer();
