import { Response, NextFunction } from "express";
import { backupService } from "../services/backupService";
import { AuthenticatedRequest } from "../types";
import { parseIdParam } from "../utils/params";

export const backupController = {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await backupService.createBackup(
        req.user!.userId,
        req.body.notes
      );
      res.status(201).json({
        success: true,
        message: "Backup created successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const result = await backupService.getBackups(page, limit);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = parseIdParam(req);
      const result = await backupService.getBackup(id);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async download(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const backupId = String(req.params.backupId);
      const { filePath, fileName } = await backupService.getBackupFilePath(backupId);

      res.download(filePath, fileName);
    } catch (error) {
      next(error);
    }
  },

  async restore(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const backupId = String(req.params.backupId);
      const result = await backupService.restoreBackup(backupId, req.user!.userId);
      res.status(200).json({
        success: true,
        message: "Restore completed successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = parseIdParam(req);
      await backupService.deleteBackup(id, req.user!.userId);
      res.status(200).json({
        success: true,
        message: "Backup deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },

  async getLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      const backupId = req.query.backupId ? parseInt(req.query.backupId as string, 10) : undefined;
      const result = await backupService.getLogs(page, limit, backupId);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getSchedulerStatus(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = backupService.getSchedulerStatus();
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};
