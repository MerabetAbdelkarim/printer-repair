import api from "./api";
import {
  Printer,
  PrinterWithDetails,
  PaginatedPrinters,
  CreatePrinterInput,
  UpdatePrinterInput,
  PrinterFilters,
  PrinterCatalogEntry,
  ApiResponse,
} from "../types";

export const printerService = {
  async findAll(filters: PrinterFilters): Promise<PaginatedPrinters> {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.brand) params.brand = filters.brand;
    if (filters.model) params.model = filters.model;
    if (filters.customerId) params.customerId = String(filters.customerId);
    if (filters.page) params.page = String(filters.page);
    if (filters.limit) params.limit = String(filters.limit);
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ApiResponse<PaginatedPrinters>>("/printers", { params });
    return response.data.data;
  },

  async findById(id: number): Promise<PrinterWithDetails> {
    const response = await api.get<ApiResponse<PrinterWithDetails>>(`/printers/${id}`);
    return response.data.data;
  },

  async search(params: {
    q?: string;
    serialNumber?: string;
    brand?: string;
    model?: string;
    repairNumber?: string;
  }): Promise<Printer[]> {
    const query: Record<string, string> = {};
    if (params.q) query.q = params.q;
    if (params.serialNumber) query.serialNumber = params.serialNumber;
    if (params.brand) query.brand = params.brand;
    if (params.model) query.model = params.model;
    if (params.repairNumber) query.repairNumber = params.repairNumber;

    const response = await api.get<ApiResponse<Printer[]>>("/printers/search", { params: query });
    return response.data.data;
  },

  /** Known brands with their models, most used first */
  async catalog(): Promise<PrinterCatalogEntry[]> {
    const response = await api.get<ApiResponse<PrinterCatalogEntry[]>>("/printers/catalog");
    return response.data.data;
  },

  async create(input: CreatePrinterInput): Promise<Printer> {
    const response = await api.post<ApiResponse<Printer>>("/printers", input);
    return response.data.data;
  },

  async update(id: number, input: UpdatePrinterInput): Promise<Printer> {
    const response = await api.put<ApiResponse<Printer>>(`/printers/${id}`, input);
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/printers/${id}`);
  },
};
