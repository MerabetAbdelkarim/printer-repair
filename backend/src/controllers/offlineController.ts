import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../types";
import { offlineRepository } from "../repositories/offlineRepository";

export const offlineController = {
  async getSnapshot(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const snapshot = await offlineRepository.getSnapshot();
      // Customer data: never keep it in shared caches (proxies, CDN)
      res.set("Cache-Control", "private, no-store");
      res.status(200).json({ success: true, data: snapshot });
    } catch (error) {
      next(error);
    }
  },
};
