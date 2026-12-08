import type {
  Snapshot,
  SnapshotCustomer,
  SnapshotInvoice,
  SnapshotPrinter,
  SnapshotRepairOrder,
  SnapshotUser,
} from "./snapshotStore";

/**
 * Answers the app's read requests (GET) from the local snapshot, with the same filters, sorting,
 * paging and response shapes as the backend repositories (backend/src/repositories/*). Used only
 * when the server cannot be reached. Keep in sync when an endpoint's response changes.
 */

export type LocalResult = { status: 200; data: unknown } | { status: 404; message: string };

type Params = Record<string, string | undefined>;

// ---- Helpers ----

const has = (value: string | null | undefined, q: string) =>
  !!value && value.toLowerCase().includes(q.toLowerCase());

const int = (value: string | undefined, fallback: number) => {
  const n = value ? parseInt(value, 10) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

// Like the database (PostgreSQL en_US collation): punctuation is ignored, so "i-SENSYS" sorts as "isensys"
const collator = new Intl.Collator("en", { ignorePunctuation: true });

function compare(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

function sortBy<T>(rows: T[], key: (row: T) => unknown, order: string | undefined): T[] {
  const dir = order === "asc" ? 1 : -1;
  return [...rows].sort((x, y) => dir * compare(key(x), key(y)));
}

function paginate<T>(rows: T[], page: number, limit: number) {
  return {
    rows: rows.slice((page - 1) * limit, page * limit),
    total: rows.length,
    page,
    limit,
    totalPages: Math.ceil(rows.length / limit),
  };
}

const ok = (data: unknown): LocalResult => ({ status: 200, data });
const notFound = (message: string): LocalResult => ({ status: 404, message });

// ---- Indexes (built once per snapshot) ----

interface Indexes {
  customers: Map<number, SnapshotCustomer>;
  printers: Map<number, SnapshotPrinter>;
  users: Map<number, SnapshotUser>;
  ordersByPrinter: Map<number, SnapshotRepairOrder[]>;
  ordersByCustomer: Map<number, SnapshotRepairOrder[]>;
  printersByCustomer: Map<number, SnapshotPrinter[]>;
}

let indexed: { snapshot: Snapshot; idx: Indexes } | null = null;

function group<T>(rows: T[], key: (row: T) => number) {
  const map = new Map<number, T[]>();
  for (const row of rows) {
    const list = map.get(key(row));
    if (list) list.push(row);
    else map.set(key(row), [row]);
  }
  return map;
}

function indexes(s: Snapshot): Indexes {
  if (indexed?.snapshot === s) return indexed.idx;
  const idx: Indexes = {
    customers: new Map(s.customers.map((c) => [c.id, c])),
    printers: new Map(s.printers.map((p) => [p.id, p])),
    users: new Map(s.users.map((u) => [u.id, u])),
    ordersByPrinter: group(s.repairOrders, (o) => o.printerId),
    ordersByCustomer: group(s.repairOrders, (o) => o.customerId),
    printersByCustomer: group(s.printers, (p) => p.customerId),
  };
  indexed = { snapshot: s, idx };
  return idx;
}

// ---- Shapes (mirror the backend `select`s) ----

function customerShape(c: SnapshotCustomer, idx: Indexes) {
  return {
    ...c,
    _count: {
      printers: idx.printersByCustomer.get(c.id)?.length ?? 0,
      repairOrders: idx.ordersByCustomer.get(c.id)?.length ?? 0,
    },
  };
}

const customerRef = (c: SnapshotCustomer | undefined) =>
  c ? { id: c.id, fullName: c.fullName, phone: c.phone } : { id: 0, fullName: "", phone: "" };

const userName = (u: SnapshotUser | undefined, id: number) => ({ id, fullName: u?.fullName ?? "" });

const ordersNewestFirst = (orders: SnapshotRepairOrder[] | undefined) =>
  sortBy(orders ?? [], (o) => o.receivedAt, "desc");

function printerShape(p: SnapshotPrinter, idx: Indexes) {
  const orders = ordersNewestFirst(idx.ordersByPrinter.get(p.id));
  return {
    ...p,
    customer: customerRef(idx.customers.get(p.customerId)),
    _count: { repairOrders: orders.length },
    repairOrders: orders.slice(0, 1).map((o) => ({ receivedAt: o.receivedAt, status: o.status })),
  };
}

function printerDetailShape(p: SnapshotPrinter, idx: Indexes) {
  return {
    ...printerShape(p, idx),
    repairOrders: ordersNewestFirst(idx.ordersByPrinter.get(p.id)).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      receivedAt: o.receivedAt,
      customerProblem: o.customerProblem,
      technicianNotes: o.technicianNotes,
      diagnosis: o.diagnosis,
      partsReplaced: o.partsReplaced,
      notes: o.notes,
      createdAt: o.createdAt,
      createdByUser: userName(idx.users.get(o.createdBy), o.createdBy),
    })),
  };
}

function orderListShape(o: SnapshotRepairOrder, idx: Indexes) {
  const printer = idx.printers.get(o.printerId);
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    receivedAt: o.receivedAt,
    customer: customerRef(idx.customers.get(o.customerId)),
    printer: printer ? { id: printer.id, brand: printer.brand, model: printer.model } : null,
    createdByUser: userName(idx.users.get(o.createdBy), o.createdBy),
  };
}

function orderDetailShape(o: SnapshotRepairOrder, idx: Indexes) {
  const printer = idx.printers.get(o.printerId);
  const user = idx.users.get(o.createdBy);
  return {
    ...o,
    customer: customerRef(idx.customers.get(o.customerId)),
    printer: printer
      ? {
          id: printer.id,
          brand: printer.brand,
          model: printer.model,
          serialNumber: printer.serialNumber,
          printerType: printer.printerType,
          color: printer.color,
        }
      : null,
    createdByUser: { id: o.createdBy, fullName: user?.fullName ?? "", username: user?.username ?? "" },
  };
}

function invoiceShape(inv: SnapshotInvoice, idx: Indexes, fullCustomer: boolean) {
  const c = idx.customers.get(inv.customerId);
  const u = idx.users.get(inv.createdBy);
  return {
    ...inv,
    customer: fullCustomer
      ? c
      : c && { id: c.id, fullName: c.fullName, phone: c.phone, isInstitution: c.isInstitution, taxId: c.taxId },
    creator: { id: inv.createdBy, fullName: u?.fullName ?? "", username: u?.username ?? "" },
  };
}

// ---- Repair order filtering (shared by the list and the kanban board) ----

function filterOrders(s: Snapshot, idx: Indexes, p: Params) {
  const { q, status, brand, dateFrom, dateTo } = p;
  const from = dateFrom ? new Date(dateFrom).getTime() : null;
  const to = dateTo ? new Date(dateTo).getTime() : null;
  return s.repairOrders.filter((o) => {
    const customer = idx.customers.get(o.customerId);
    const printer = idx.printers.get(o.printerId);
    if (
      q &&
      !(
        has(o.orderNumber, q) ||
        has(customer?.fullName, q) ||
        has(customer?.phone, q) ||
        has(printer?.serialNumber, q) ||
        has(printer?.brand, q)
      )
    )
      return false;
    if (status && o.status !== status) return false;
    if (brand && !has(printer?.brand, brand)) return false;
    const received = new Date(o.receivedAt).getTime();
    if (from !== null && received < from) return false;
    if (to !== null && received > to) return false;
    return true;
  });
}

function orderSortKey(idx: Indexes, sortField: string | undefined) {
  if (sortField === "orderNumber") return (o: SnapshotRepairOrder) => o.orderNumber;
  if (sortField === "customerName") return (o: SnapshotRepairOrder) => idx.customers.get(o.customerId)?.fullName;
  return (o: SnapshotRepairOrder) => o.receivedAt;
}

const KANBAN_STATUSES = [
  "RECEIVED", "DIAGNOSIS", "WAITING_CUSTOMER_APPROVAL", "REPAIRING",
  "WAITING_FOR_PARTS", "TESTING", "RETURNED_FOR_REWORK",
  "READY_FOR_PICKUP", "DELIVERED", "CANCELLED",
];

// ---- Endpoints ----

type Handler = (s: Snapshot, idx: Indexes, params: Params, id: number) => LocalResult;

const routes: { pattern: RegExp; handler: Handler }[] = [
  // Customers
  {
    pattern: /^\/customers\/search$/,
    handler: (s, idx, p) => {
      const q = (p.q ?? "").trim();
      if (!q) return ok([]);
      const found = s.customers.filter((c) => has(c.fullName, q) || has(c.phone, q) || has(c.city, q));
      return ok(found.slice(0, 10).map((c) => customerShape(c, idx)));
    },
  },
  {
    pattern: /^\/customers$/,
    handler: (s, idx, p) => {
      const q = p.q;
      const rows = q ? s.customers.filter((c) => has(c.fullName, q) || has(c.phone, q) || has(c.city, q)) : s.customers;
      const field = (p.sortBy ?? "createdAt") as keyof SnapshotCustomer;
      const sorted = sortBy(rows, (c) => c[field], p.sortOrder ?? "desc");
      const { rows: pageRows, ...meta } = paginate(sorted, int(p.page, 1), int(p.limit, 10));
      return ok({ customers: pageRows.map((c) => customerShape(c, idx)), ...meta });
    },
  },
  {
    pattern: /^\/customers\/(\d+)$/,
    handler: (_s, idx, _p, id) => {
      const c = idx.customers.get(id);
      return c ? ok(customerShape(c, idx)) : notFound("Customer not found");
    },
  },

  // Printers
  {
    pattern: /^\/printers\/search$/,
    handler: (s, idx, p) => {
      if (p.serialNumber) {
        const found = s.printers.find((x) => x.serialNumber === p.serialNumber);
        return ok(found ? [printerShape(found, idx)] : []);
      }
      if (p.repairNumber) {
        const order = s.repairOrders.find((o) => o.orderNumber === p.repairNumber);
        const found = order && idx.printers.get(order.printerId);
        return ok(found ? [printerShape(found, idx)] : []);
      }
      if (p.q) {
        const q = p.q;
        const found = s.printers.filter(
          (x) =>
            has(x.brand, q) ||
            has(x.model, q) ||
            has(x.serialNumber, q) ||
            has(idx.customers.get(x.customerId)?.fullName, q)
        );
        return ok(found.slice(0, 10).map((x) => printerShape(x, idx)));
      }
      if (p.brand || p.model) {
        const found = s.printers.filter(
          (x) => (!p.brand || has(x.brand, p.brand)) && (!p.model || has(x.model, p.model))
        );
        return ok(sortBy(found, (x) => x.createdAt, "desc").slice(0, 20).map((x) => printerShape(x, idx)));
      }
      return ok([]);
    },
  },
  {
    pattern: /^\/printers$/,
    handler: (s, idx, p) => {
      const { q, brand, model } = p;
      const customerId = p.customerId ? int(p.customerId, 0) : null;
      const rows = s.printers.filter((x) => {
        if (
          q &&
          !(
            has(x.brand, q) ||
            has(x.model, q) ||
            has(x.serialNumber, q) ||
            has(idx.customers.get(x.customerId)?.fullName, q) ||
            (idx.ordersByPrinter.get(x.id) ?? []).some((o) => has(o.orderNumber, q))
          )
        )
          return false;
        if (brand && !has(x.brand, brand)) return false;
        if (model && !has(x.model, model)) return false;
        if (customerId !== null && x.customerId !== customerId) return false;
        return true;
      });
      const key =
        p.sortBy === "brand"
          ? (x: SnapshotPrinter) => x.brand
          : p.sortBy === "model"
            ? (x: SnapshotPrinter) => x.model
            : p.sortBy === "lastRepair"
              ? (x: SnapshotPrinter) => idx.ordersByPrinter.get(x.id)?.length ?? 0
              : (x: SnapshotPrinter) => x.createdAt;
      const { rows: pageRows, ...meta } = paginate(sortBy(rows, key, p.sortOrder ?? "desc"), int(p.page, 1), int(p.limit, 10));
      return ok({ printers: pageRows.map((x) => printerShape(x, idx)), ...meta });
    },
  },
  {
    pattern: /^\/printers\/(\d+)$/,
    handler: (_s, idx, _p, id) => {
      const x = idx.printers.get(id);
      return x ? ok(printerDetailShape(x, idx)) : notFound("Printer not found");
    },
  },

  // Repair orders
  {
    pattern: /^\/repair-orders\/stats$/,
    handler: (s) => {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const count = (status: string) => s.repairOrders.filter((o) => o.status === status).length;
      return ok({
        total: s.repairOrders.length,
        received: count("RECEIVED"),
        diagnosing: count("DIAGNOSIS"),
        waitingCustomerApproval: count("WAITING_CUSTOMER_APPROVAL"),
        repairing: count("REPAIRING"),
        waitingForParts: count("WAITING_FOR_PARTS"),
        testing: count("TESTING"),
        returnedForRework: count("RETURNED_FOR_REWORK"),
        readyForPickup: count("READY_FOR_PICKUP"),
        delivered: count("DELIVERED"),
        deliveredToday: s.repairOrders.filter(
          (o) => o.status === "DELIVERED" && new Date(o.updatedAt).getTime() >= startOfDay
        ).length,
        cancelled: count("CANCELLED"),
        archived: count("ARCHIVED"),
      });
    },
  },
  {
    pattern: /^\/repair-orders\/kanban$/,
    handler: (s, idx, p) => {
      const limit = Math.min(Math.max(int(p.limit, 20), 1), 200);
      const matching = filterOrders(s, idx, p).filter((o) => o.status !== "ARCHIVED");
      const sorted = sortBy(matching, orderSortKey(idx, p.sortBy), p.sortOrder ?? "desc");
      const columns: Record<string, unknown> = {};
      for (const st of KANBAN_STATUSES) {
        const inColumn = sorted.filter((o) => o.status === st);
        const orders = inColumn.slice(0, limit).map((o) => orderListShape(o, idx));
        columns[st] = { count: inColumn.length, orders, hasMore: orders.length < inColumn.length };
      }
      return ok({ columns });
    },
  },
  {
    pattern: /^\/repair-orders$/,
    handler: (s, idx, p) => {
      const pageNo = Math.max(int(p.page, 1), 1);
      const limit = Math.min(Math.max(int(p.limit, 10), 1), 100);
      const sorted = sortBy(filterOrders(s, idx, p), orderSortKey(idx, p.sortBy), p.sortOrder ?? "desc");
      const { rows: pageRows, ...meta } = paginate(sorted, pageNo, limit);
      return ok({ orders: pageRows.map((o) => orderListShape(o, idx)), ...meta });
    },
  },
  {
    pattern: /^\/repair-orders\/(\d+)$/,
    handler: (s, idx, _p, id) => {
      const o = s.repairOrders.find((x) => x.id === id);
      return o ? ok(orderDetailShape(o, idx)) : notFound("Repair order not found");
    },
  },

  // Invoices
  {
    pattern: /^\/invoices$/,
    handler: (s, idx, p) => {
      const { q, status } = p;
      const customerId = p.customerId ? int(p.customerId, 0) : null;
      const rows = s.invoices.filter((inv) => {
        if (status && inv.status !== status) return false;
        if (customerId !== null && inv.customerId !== customerId) return false;
        if (q && !(has(inv.invoiceNumber, q) || has(idx.customers.get(inv.customerId)?.fullName, q))) return false;
        return true;
      });
      const field = p.sortBy ?? "issueDate";
      const key = field === "total" ? (inv: SnapshotInvoice) => Number(inv.total) : (inv: SnapshotInvoice) => inv[field as keyof SnapshotInvoice];
      const { rows: pageRows, ...meta } = paginate(sortBy(rows, key, p.sortOrder ?? "desc"), int(p.page, 1), int(p.limit, 10));
      return ok({ invoices: pageRows.map((inv) => invoiceShape(inv, idx, false)), ...meta });
    },
  },
  {
    pattern: /^\/invoices\/(\d+)$/,
    handler: (s, idx, _p, id) => {
      const inv = s.invoices.find((x) => x.id === id);
      return inv ? ok(invoiceShape(inv, idx, true)) : notFound("Invoice not found");
    },
  },
];

/**
 * Answers a GET request from the snapshot.
 * Returns null when the endpoint has no offline version (users, backups, ...).
 */
export function resolveLocally(snapshot: Snapshot, path: string, params: Params): LocalResult | null {
  // "/api/customers/12?x=1" or "/customers/12" -> "/customers/12"
  const clean = path.replace(/^\/api/, "").split("?")[0]!.replace(/\/+$/, "");
  for (const { pattern, handler } of routes) {
    const match = clean.match(pattern);
    if (match) return handler(snapshot, indexes(snapshot), params, match[1] ? parseInt(match[1], 10) : 0);
  }
  return null;
}
