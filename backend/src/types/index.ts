import { Request } from "express";

export enum Role {
  ADMIN = "ADMIN",
  WORKER = "WORKER",
}

export interface JwtPayload {
  userId: number;
  role: Role;
  username: string;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload & { mustChangePassword?: boolean };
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

export interface LoginInput {
  username: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface CreateCustomerInput {
  fullName: string;
  phone: string;
  secondaryPhone?: string | null;
  city?: string | null;
  address?: string | null;
  notes?: string | null;
  isInstitution?: boolean;
  taxId?: string | null;
}

export interface UpdateCustomerInput {
  fullName?: string;
  phone?: string;
  secondaryPhone?: string | null;
  city?: string | null;
  address?: string | null;
  notes?: string | null;
  isInstitution?: boolean;
  taxId?: string | null;
}

export interface CustomerFilters {
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: "fullName" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface CreatePrinterInput {
  customerId: number;
  brand: string;
  model: string;
  serialNumber?: string | null;
  printerType?: string | null;
  color?: string | null;
}

export interface UpdatePrinterInput {
  brand?: string;
  model?: string;
  serialNumber?: string | null;
  printerType?: string | null;
  color?: string | null;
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

export interface CreateRepairOrderInput {
  customerId: number;
  printerId: number;
  customerProblem?: string;
  technicianNotes?: string;
  diagnosis?: string;
  partsReplaced?: string;
  notes?: string;
  cartridgeReceived?: boolean;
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

export interface UserFilters {
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: "fullName" | "username" | "createdAt";
  sortOrder?: "asc" | "desc";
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

export interface KanbanFilters {
  q?: string;
  brand?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  sortBy?: "orderNumber" | "receivedAt" | "customerName";
  sortOrder?: "asc" | "desc";
}

export interface KanbanColumnData {
  count: number;
  orders: any[];
  hasMore: boolean;
}

export interface KanbanData {
  columns: Record<string, KanbanColumnData>;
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

export enum InvoiceStatus {
  DRAFT = "DRAFT",
  SENT = "SENT",
  PAID = "PAID",
  OVERDUE = "OVERDUE",
  CANCELLED = "CANCELLED",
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

export interface UpdateInvoiceInput {
  status?: string;
  dueDate?: string;
  taxRate?: number;
  discount?: number;
  notes?: string;
  terms?: string;
  items?: CreateInvoiceItemInput[];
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
