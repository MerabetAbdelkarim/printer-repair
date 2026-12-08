import api from "./api";
import {
  RepairOrder,
  RepairOrderStats,
  KanbanData,
  PaginatedRepairOrders,
  CreateRepairOrderInput,
  IntakeInput,
  UpdateRepairOrderInput,
  RepairOrderFilters,
  ApiResponse,
} from "../types";

export const repairOrderService = {
  async findAll(filters: RepairOrderFilters): Promise<PaginatedRepairOrders> {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.status) params.status = filters.status;
    if (filters.brand) params.brand = filters.brand;
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;
    if (filters.page) params.page = String(filters.page);
    if (filters.limit) params.limit = String(filters.limit);
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ApiResponse<PaginatedRepairOrders>>("/repair-orders", { params });
    return response.data.data;
  },

  async getStats(): Promise<RepairOrderStats> {
    const response = await api.get<ApiResponse<RepairOrderStats>>("/repair-orders/stats");
    return response.data.data;
  },

  async getKanban(filters: { q?: string; brand?: string; status?: string; dateFrom?: string; dateTo?: string; limit?: number; sortBy?: string; sortOrder?: string }): Promise<KanbanData> {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.brand) params.brand = filters.brand;
    if (filters.status) params.status = filters.status;
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;
    if (filters.limit) params.limit = String(filters.limit);
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ApiResponse<KanbanData>>("/repair-orders/kanban", { params });
    return response.data.data;
  },

  async findById(id: number): Promise<RepairOrder> {
    const response = await api.get<ApiResponse<RepairOrder>>(`/repair-orders/${id}`);
    return response.data.data;
  },

  async create(input: CreateRepairOrderInput): Promise<RepairOrder> {
    const response = await api.post<ApiResponse<RepairOrder>>("/repair-orders", input);
    return response.data.data;
  },

  async intake(input: IntakeInput): Promise<RepairOrder> {
    const response = await api.post<ApiResponse<RepairOrder>>("/repair-orders/intake", input);
    return response.data.data;
  },

  async update(id: number, input: UpdateRepairOrderInput): Promise<RepairOrder> {
    const response = await api.put<ApiResponse<RepairOrder>>(`/repair-orders/${id}`, input);
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/repair-orders/${id}`);
  },
};
