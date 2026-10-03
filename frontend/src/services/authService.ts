import api from "./api";
import { LoginInput, AuthResponse, ApiResponse } from "../types";

export const authService = {
  async login(input: LoginInput): Promise<AuthResponse> {
    const response = await api.post<ApiResponse<AuthResponse>>("/auth/login", input);
    return response.data.data;
  },

  async getMe(): Promise<{ id: number; username: string; role: string }> {
    const response = await api.get<ApiResponse<{ id: number; username: string; role: string }>>("/auth/me");
    return response.data.data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.put("/auth/change-password", { currentPassword, newPassword });
  },
};
