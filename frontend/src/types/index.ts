export enum Role {
  ADMIN = "ADMIN",
  WORKER = "WORKER",
}

export interface User {
  id: number;
  fullName: string;
  username: string;
  role: Role;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: number;
    fullName: string;
    username: string;
    role: string;
    isActive: boolean;
    mustChangePassword: boolean;
  };
}

export interface LoginInput {
  username: string;
  password: string;
}

export interface CreateUserInput {
  fullName: string;
  username: string;
  password: string;
  role: Role;
}

export interface UpdateUserInput {
  fullName?: string;
  username?: string;
  password?: string;
  role?: Role;
  isActive?: boolean;
}

export interface Customer {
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
  _count?: {
    printers: number;
    repairOrders: number;
  };
}

export interface PaginatedCustomers {
  customers: Customer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateCustomerInput {
  fullName: string;
  phone: string;
  secondaryPhone?: string;
  city?: string;
  address?: string;
  notes?: string;
  isInstitution?: boolean;
  taxId?: string;
}

export interface UpdateCustomerInput {
  fullName?: string;
  phone?: string;
  secondaryPhone?: string;
  city?: string;
  address?: string;
  notes?: string;
  isInstitution?: boolean;
  taxId?: string;
}

export interface CustomerFilters {
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: "fullName" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface PaginatedUsers {
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserFilters {
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: "fullName" | "username" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface UserDependencies {
  repairOrders: number;
  invoices: number;
  backups: number;
  backupLogs: number;
  total: number;
  isActive: boolean;
  isAdmin: boolean;
  canDelete: boolean;
}

export interface CustomerDependencies {
  repairOrders: number;
  invoices: number;
  printers: number;
  total: number;
  canDelete: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface Printer {
  id: number;
  customerId: number;
  brand: string;
  model: string;
  serialNumber: string | null;
  printerType: string | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: number;
    fullName: string;
    phone: string;
  };
  _count?: {
    repairOrders: number;
  };
  repairOrders?: {
    receivedAt: string;
    status: string;
  }[];
}

export interface PrinterWithDetails extends Printer {
  repairOrders: RepairOrderSummary[];
}

export interface RepairOrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  receivedAt: string;
  customerProblem: string | null;
  technicianNotes: string | null;
  diagnosis: string | null;
  partsReplaced: string | null;
  notes: string | null;
  createdAt: string;
  createdByUser: {
    id: number;
    fullName: string;
  };
}

export interface PaginatedPrinters {
  printers: Printer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreatePrinterInput {
  customerId: number;
  brand: string;
  model: string;
  serialNumber?: string;
  printerType?: string;
  color?: string;
}

export interface UpdatePrinterInput {
  brand?: string;
  model?: string;
  serialNumber?: string;
  printerType?: string;
  color?: string;
}

export interface PrinterFilters {
  q?: string;
  brand?: string;
  model?: string;
  customerId?: number;
  page?: number;
  limit?: number;
  sortBy?: "brand" | "model" | "createdAt" | "lastRepair";
  sortOrder?: "asc" | "desc";
}

export interface RepairOrder {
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
  cartridgeReceived: boolean;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: number;
    fullName: string;
    phone: string;
  };
  printer: {
    id: number;
    brand: string;
    model: string;
    serialNumber: string | null;
    printerType: string | null;
    color: string | null;
  } | null;
  createdByUser: {
    id: number;
    fullName: string;
    username: string;
  };
}

export interface PaginatedRepairOrders {
  orders: RepairOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface KanbanColumnData {
  count: number;
  orders: RepairOrder[];
  hasMore: boolean;
}

export interface KanbanData {
  columns: Record<string, KanbanColumnData>;
}

export interface RepairOrderStats {
  total: number;
  received: number;
  diagnosing: number;
  waitingCustomerApproval: number;
  repairing: number;
  waitingForParts: number;
  testing: number;
  returnedForRework: number;
  readyForPickup: number;
  delivered: number;
  deliveredToday: number;
  cancelled: number;
  archived: number;
}

export interface CreateRepairOrderInput {
  customerId: number;
  printerId: number;
  customerProblem?: string;
  technicianNotes?: string;
  diagnosis?: string;
  partsReplaced?: string;
  notes?: string;
}

export interface UpdateRepairOrderInput {
  customerProblem?: string;
  technicianNotes?: string;
  diagnosis?: string;
  partsReplaced?: string;
  notes?: string;
  status?: string;
  cartridgeReceived?: boolean;
}

/** Counter intake: existing or new customer and printer, plus the order, saved together */
export interface IntakeInput {
  customerId?: number;
  newCustomer?: { fullName: string; phone: string };
  printerId?: number;
  newPrinter?: { brand: string; model: string; serialNumber?: string; printerType?: string; color?: string };
  customerProblem?: string;
  technicianNotes?: string;
  notes?: string;
  cartridgeReceived?: boolean;
}

export interface PrinterCatalogEntry {
  brand: string;
  models: string[];
}

export interface RepairOrderFilters {
  q?: string;
  status?: string;
  brand?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: "orderNumber" | "receivedAt" | "customerName";
  sortOrder?: "asc" | "desc";
}

export enum RepairOrderStatus {
  RECEIVED = "RECEIVED",
  DIAGNOSIS = "DIAGNOSIS",
  WAITING_CUSTOMER_APPROVAL = "WAITING_CUSTOMER_APPROVAL",
  REPAIRING = "REPAIRING",
  WAITING_FOR_PARTS = "WAITING_FOR_PARTS",
  TESTING = "TESTING",
  RETURNED_FOR_REWORK = "RETURNED_FOR_REWORK",
  READY_FOR_PICKUP = "READY_FOR_PICKUP",
  DELIVERED = "DELIVERED",
  CANCELLED = "CANCELLED",
  ARCHIVED = "ARCHIVED",
}

// Keep in sync with STATUS_TRANSITIONS in backend/src/services/repairOrderService.ts
export const STATUS_TRANSITIONS: Record<string, string[]> = {
  [RepairOrderStatus.RECEIVED]: [RepairOrderStatus.DIAGNOSIS, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.DIAGNOSIS]: [RepairOrderStatus.WAITING_CUSTOMER_APPROVAL, RepairOrderStatus.RECEIVED, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.WAITING_CUSTOMER_APPROVAL]: [RepairOrderStatus.REPAIRING, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.REPAIRING]: [RepairOrderStatus.WAITING_FOR_PARTS, RepairOrderStatus.TESTING, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.WAITING_FOR_PARTS]: [RepairOrderStatus.REPAIRING, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.TESTING]: [RepairOrderStatus.RETURNED_FOR_REWORK, RepairOrderStatus.READY_FOR_PICKUP, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.RETURNED_FOR_REWORK]: [RepairOrderStatus.REPAIRING, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.READY_FOR_PICKUP]: [RepairOrderStatus.DELIVERED, RepairOrderStatus.CANCELLED],
  [RepairOrderStatus.DELIVERED]: [RepairOrderStatus.ARCHIVED],
  [RepairOrderStatus.CANCELLED]: [],
  [RepairOrderStatus.ARCHIVED]: [],
};

export const STATUS_COLORS: Record<string, string> = {
  [RepairOrderStatus.RECEIVED]: "blue.500",
  [RepairOrderStatus.DIAGNOSIS]: "orange.500",
  [RepairOrderStatus.WAITING_CUSTOMER_APPROVAL]: "yellow.500",
  [RepairOrderStatus.REPAIRING]: "purple.500",
  [RepairOrderStatus.WAITING_FOR_PARTS]: "red.500",
  [RepairOrderStatus.TESTING]: "teal.500",
  [RepairOrderStatus.RETURNED_FOR_REWORK]: "orange.700",
  [RepairOrderStatus.READY_FOR_PICKUP]: "green.500",
  [RepairOrderStatus.DELIVERED]: "gray.500",
  [RepairOrderStatus.CANCELLED]: "red.500",
  [RepairOrderStatus.ARCHIVED]: "gray.700",
};

export const STATUS_ORDER: RepairOrderStatus[] = [
  RepairOrderStatus.RECEIVED,
  RepairOrderStatus.DIAGNOSIS,
  RepairOrderStatus.WAITING_CUSTOMER_APPROVAL,
  RepairOrderStatus.REPAIRING,
  RepairOrderStatus.WAITING_FOR_PARTS,
  RepairOrderStatus.TESTING,
  RepairOrderStatus.RETURNED_FOR_REWORK,
  RepairOrderStatus.READY_FOR_PICKUP,
  RepairOrderStatus.DELIVERED,
  RepairOrderStatus.CANCELLED,
  RepairOrderStatus.ARCHIVED,
];

export enum InvoiceStatus {
  DRAFT = "DRAFT",
  SENT = "SENT",
  PAID = "PAID",
  OVERDUE = "OVERDUE",
  CANCELLED = "CANCELLED",
}

// Keep in sync with VALID_TRANSITIONS in backend/src/services/invoiceService.ts
export const INVOICE_STATUS_TRANSITIONS: Record<string, string[]> = {
  [InvoiceStatus.DRAFT]: [InvoiceStatus.SENT, InvoiceStatus.CANCELLED],
  [InvoiceStatus.SENT]: [InvoiceStatus.PAID, InvoiceStatus.OVERDUE, InvoiceStatus.CANCELLED],
  [InvoiceStatus.OVERDUE]: [InvoiceStatus.PAID, InvoiceStatus.CANCELLED],
  [InvoiceStatus.PAID]: [],
  [InvoiceStatus.CANCELLED]: [],
};

export interface InvoiceItem {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  repairOrderId: number | null;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId: number;
  issueDate: string;
  dueDate: string | null;
  status: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  notes: string | null;
  terms: string | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  customer: Customer;
  creator: { id: number; fullName: string; username?: string };
  items: InvoiceItem[];
}

export interface PaginatedInvoices {
  invoices: Invoice[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateInvoiceItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
  repairOrderId?: number;
}

export interface CreateInvoiceInput {
  customerId: number;
  dueDate?: string;
  taxRate?: number;
  discount?: number;
  notes?: string;
  terms?: string;
  items: CreateInvoiceItemInput[];
}

export interface InvoiceFilters {
  q?: string;
  status?: string;
  customerId?: number;
  page?: number;
  limit?: number;
  sortBy?: "invoiceNumber" | "issueDate" | "total";
  sortOrder?: "asc" | "desc";
}
