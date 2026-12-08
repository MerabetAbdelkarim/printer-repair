import { useSyncExternalStore } from "react";
import { getToken } from "../utils";
import { onConnectionRestored, getConnectionState } from "../connection/connectionStatus";

/**
 * Read-only copy of the shop data (GET /api/offline/snapshot), kept on the device so the app can
 * keep searching and showing records when the internet or the server is down (see localApi.ts).
 *
 * - Stored in IndexedDB (2-3 MB does not fit comfortably in localStorage) and tied to the user.
 * - Refreshed on login, when the app opens, every 15 minutes, after each successful change,
 *   and when the connection comes back.
 * - Deleted on logout and when the session expires: customer data must not outlive the session.
 */

export interface SnapshotUser {
  id: number;
  fullName: string;
  username: string;
}
export interface SnapshotCustomer {
  id: number;
  fullName: string;
  phone: string;
  secondaryPhone: string | null;
  city: string | null;
  address: string | null;
  notes: string | null;
  isInstitution: boolean;
  taxId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface SnapshotPrinter {
  id: number;
  customerId: number;
  brand: string;
  model: string;
  serialNumber: string | null;
  printerType: string | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface SnapshotRepairOrder {
  id: number;
  orderNumber: string;
  customerId: number;
  printerId: number;
  status: string;
  receivedAt: string;
  createdBy: number;
  customerProblem: string | null;
  technicianNotes: string | null;
  diagnosis: string | null;
  partsReplaced: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface SnapshotInvoiceItem {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPrice: string | number;
  total: string | number;
  repairOrderId: number | null;
}
export interface SnapshotInvoice {
  id: number;
  invoiceNumber: string;
  customerId: number;
  issueDate: string;
  dueDate: string | null;
  status: string;
  subtotal: string | number;
  taxRate: string | number;
  taxAmount: string | number;
  discount: string | number;
  total: string | number;
  notes: string | null;
  terms: string | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  items: SnapshotInvoiceItem[];
}
export interface Snapshot {
  generatedAt: string;
  users: SnapshotUser[];
  customers: SnapshotCustomer[];
  printers: SnapshotPrinter[];
  repairOrders: SnapshotRepairOrder[];
  invoices: SnapshotInvoice[];
}

interface StoredSnapshot {
  userId: number;
  snapshot: Snapshot;
}

// Every 15 min (~300 KB each): fresh enough for the shop, light on mobile data.
// Saved changes still trigger their own refresh (REFRESH_AFTER_CHANGE_MS).
const REFRESH_EVERY_MS = 15 * 60 * 1000;
// After a change is saved, wait a little so several quick changes cause a single download
const REFRESH_AFTER_CHANGE_MS = 5000;

// ---- IndexedDB (tiny key-value wrapper) ----

const DB_NAME = "printer-repair-offline";
const STORE = "kv";
const KEY = "snapshot";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

// ---- State ----

let current: Snapshot | null = null;
let refreshing: Promise<void> | null = null;
let changeTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setCurrent(next: Snapshot | null) {
  current = next;
  listeners.forEach((l) => l());
}

/** The logged-in user as stored by AuthContext, or null */
function currentUser(): { id: number; mustChangePassword?: boolean } | null {
  try {
    return JSON.parse(localStorage.getItem("auth_user") || "null");
  } catch {
    return null;
  }
}

export function getSnapshot(): Snapshot | null {
  return current;
}

/** When the local copy was taken (ISO string), or null if there is none on this device */
export function useSnapshotTime(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => current?.generatedAt ?? null
  );
}

/** Downloads a fresh copy. Does nothing without a session or a working connection. */
export function refreshSnapshot(): Promise<void> {
  if (refreshing) return refreshing;
  const user = currentUser();
  const token = getToken();
  if (!user || !token || user.mustChangePassword || getConnectionState().status === "offline") {
    return Promise.resolve();
  }

  refreshing = (async () => {
    try {
      const res = await fetch("/api/offline/snapshot", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const body = (await res.json()) as { data: Snapshot };
      // The user may have logged out while the download was running
      if (getToken() !== token) return;
      setCurrent(body.data);
      await idb("readwrite", (s) => s.put({ userId: user.id, snapshot: body.data } satisfies StoredSnapshot, KEY));
    } catch {
      // Offline or server down: keep the copy we have
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Called after a change is saved, so the local copy includes it */
export function refreshSnapshotSoon() {
  clearTimeout(changeTimer);
  changeTimer = setTimeout(() => void refreshSnapshot(), REFRESH_AFTER_CHANGE_MS);
}

/** Removes the local copy (logout, expired session) */
export function clearSnapshot() {
  clearTimeout(changeTimer);
  setCurrent(null);
  void idb("readwrite", (s) => s.delete(KEY)).catch(() => {});
}

// ---- Startup ----

async function loadFromDisk() {
  const user = currentUser();
  if (!user || !getToken()) {
    // No session (e.g. expired while the app was closed): nothing should stay on the device
    clearSnapshot();
    return;
  }
  try {
    const stored = await idb<StoredSnapshot | undefined>("readonly", (s) => s.get(KEY));
    if (stored && stored.userId === user.id) {
      if (!current) setCurrent(stored.snapshot);
    } else if (stored) {
      clearSnapshot(); // belongs to another account
    }
  } catch {
    // IndexedDB unavailable (private mode on some browsers): offline mode simply has no data
  }
}

void loadFromDisk().then(() => {
  const age = current ? Date.now() - new Date(current.generatedAt).getTime() : Infinity;
  if (age > REFRESH_EVERY_MS) void refreshSnapshot();
});

setInterval(() => {
  if (document.visibilityState === "visible" && getConnectionState().status === "online") void refreshSnapshot();
}, REFRESH_EVERY_MS);

onConnectionRestored(() => void refreshSnapshot());
