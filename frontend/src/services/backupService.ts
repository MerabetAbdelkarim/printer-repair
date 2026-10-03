import api from "./api";
import type { ApiResponse } from "../types";

export interface Backup {
  id: number;
  backupId: string;
  type: string;
  status: string;
  filePath: string | null;
  fileName: string | null;
  fileSize: number;
  checksum: string | null;
  createdBy: number;
  completedAt: string | null;
  errorMessage: string | null;
  applicationVersion: string;
  databaseSchemaVersion: string;
  recordCount: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: number;
    fullName: string;
    username: string;
  };
}

export interface PaginatedBackups {
  backups: Backup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BackupLog {
  id: number;
  backupId: number | null;
  action: string;
  userId: number;
  result: string;
  details: string | null;
  createdAt: string;
  user?: {
    id: number;
    fullName: string;
    username: string;
  };
}

export interface SchedulerStatus {
  enabled: boolean;
  frequency: string;
  time: string;
  retentionCount: number;
}

export const backupService = {
  async createBackup(notes?: string): Promise<Backup> {
    const response = await api.post<ApiResponse<Backup>>("/backups", { notes });
    return response.data.data;
  },

  async getBackups(page = 1, limit = 20): Promise<PaginatedBackups> {
    const response = await api.get<ApiResponse<PaginatedBackups>>("/backups", {
      params: { page, limit },
    });
    return response.data.data;
  },

  async getBackup(id: number): Promise<Backup> {
    const response = await api.get<ApiResponse<Backup>>(`/backups/${id}`);
    return response.data.data;
  },

  async downloadBackup(backupId: string): Promise<void> {
    const response = await api.get(`/backups/${backupId}/download`, {
      responseType: "blob",
    });

    const blob = new Blob([response.data as BlobPart], { type: "application/sql" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${backupId}.sql`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  async restoreBackup(backupId: string): Promise<Backup> {
    const response = await api.post<ApiResponse<Backup>>(`/backups/${backupId}/restore`);
    return response.data.data;
  },

  async deleteBackup(id: number): Promise<void> {
    await api.delete(`/backups/${id}`);
  },

  async getLogs(page = 1, limit = 50, backupId?: number): Promise<BackupLog[]> {
    const response = await api.get<ApiResponse<BackupLog[]>>("/backups/logs", {
      params: { page, limit, backupId },
    });
    return response.data.data;
  },

  // false when the server relies on the database provider's backups (BACKUP_FEATURE_ENABLED)
  async isFeatureEnabled(): Promise<boolean> {
    const response = await api.get<ApiResponse<{ enabled: boolean }>>("/backups/feature");
    return response.data.data.enabled;
  },

  async getSchedulerStatus(): Promise<SchedulerStatus> {
    const response = await api.get<ApiResponse<SchedulerStatus>>("/backups/scheduler");
    return response.data.data;
  },
};
