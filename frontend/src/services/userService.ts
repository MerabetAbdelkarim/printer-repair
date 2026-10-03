import api from "./api";
import {
  User, CreateUserInput, UpdateUserInput, ApiResponse,
  PaginatedUsers, UserFilters, UserDependencies,
} from "../types";

export const userService = {
  async findAll(filters?: UserFilters): Promise<PaginatedUsers> {
    const params: Record<string, string> = {};
    if (filters?.q) params.q = filters.q;
    if (filters?.page) params.page = String(filters.page);
    if (filters?.limit) params.limit = String(filters.limit);
    if (filters?.sortBy) params.sortBy = filters.sortBy;
    if (filters?.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ApiResponse<PaginatedUsers>>("/users", { params });
    return response.data.data;
  },

  async findById(id: number): Promise<User> {
    const response = await api.get<ApiResponse<User>>(`/users/${id}`);
    return response.data.data;
  },

  async create(input: CreateUserInput): Promise<User> {
    const response = await api.post<ApiResponse<User>>("/users", input);
    return response.data.data;
  },

  async update(id: number, input: UpdateUserInput): Promise<User> {
    const response = await api.put<ApiResponse<User>>(`/users/${id}`, input);
    return response.data.data;
  },

  async getDependencies(id: number): Promise<UserDependencies> {
    const response = await api.get<ApiResponse<UserDependencies>>(`/users/${id}/dependencies`);
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/users/${id}`);
  },

  async toggleActive(id: number): Promise<User> {
    const response = await api.patch<ApiResponse<User>>(`/users/${id}/toggle-active`);
    return response.data.data;
  },

  async resetPassword(id: number): Promise<{ temporaryPassword: string }> {
    const response = await api.post<ApiResponse<{ temporaryPassword: string }>>(`/users/${id}/reset-password`);
    return response.data.data;
  },
};
