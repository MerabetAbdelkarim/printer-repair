import api from "./api";
import {
  Customer,
  PaginatedCustomers,
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerFilters,
  ApiResponse,
  CustomerDependencies,
} from "../types";

export const customerService = {
  async findAll(filters: CustomerFilters): Promise<PaginatedCustomers> {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.page) params.page = String(filters.page);
    if (filters.limit) params.limit = String(filters.limit);
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ApiResponse<PaginatedCustomers>>("/customers", { params });
    return response.data.data;
  },

  async findById(id: number): Promise<Customer> {
    const response = await api.get<ApiResponse<Customer>>(`/customers/${id}`);
    return response.data.data;
  },

  async create(input: CreateCustomerInput): Promise<Customer> {
    const response = await api.post<ApiResponse<Customer>>("/customers", input);
    return response.data.data;
  },

  async update(id: number, input: UpdateCustomerInput): Promise<Customer> {
    const response = await api.put<ApiResponse<Customer>>(`/customers/${id}`, input);
    return response.data.data;
  },

  async getDependencies(id: number): Promise<CustomerDependencies> {
    const response = await api.get<ApiResponse<CustomerDependencies>>(`/customers/${id}/dependencies`);
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/customers/${id}`);
  },

  async search(q: string): Promise<Customer[]> {
    const response = await api.get<ApiResponse<Customer[]>>("/customers/search", {
      params: { q },
    });
    return response.data.data;
  },
};
