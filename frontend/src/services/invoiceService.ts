import api from "./api";
import type { Invoice, PaginatedInvoices, CreateInvoiceInput, InvoiceFilters, ApiResponse } from "../types";

export const invoiceService = {
  async findAll(filters: InvoiceFilters): Promise<PaginatedInvoices> {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.status) params.status = filters.status;
    if (filters.customerId) params.customerId = String(filters.customerId);
    if (filters.page) params.page = String(filters.page);
    if (filters.limit) params.limit = String(filters.limit);
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;
    const res = await api.get<ApiResponse<PaginatedInvoices>>("/invoices", { params });
    return res.data.data;
  },
  async findById(id: number): Promise<Invoice> {
    const res = await api.get<ApiResponse<Invoice>>(`/invoices/${id}`);
    return res.data.data;
  },
  async create(input: CreateInvoiceInput): Promise<Invoice> {
    const res = await api.post<ApiResponse<Invoice>>("/invoices", input);
    return res.data.data;
  },
  async updateStatus(id: number, status: string): Promise<Invoice> {
    const res = await api.put<ApiResponse<Invoice>>(`/invoices/${id}`, { status });
    return res.data.data;
  },
  async update(id: number, data: Partial<CreateInvoiceInput> & { status?: string }): Promise<Invoice> {
    const res = await api.put<ApiResponse<Invoice>>(`/invoices/${id}`, data);
    return res.data.data;
  },
  async delete(id: number): Promise<void> {
    await api.delete(`/invoices/${id}`);
  },
};
