import { Response, NextFunction } from "express";
import { repairOrderService } from "../services";
import { AuthenticatedRequest, RepairOrderFilters, KanbanFilters } from "../types";
import { parseIdParam } from "../utils/params";

const parseId = parseIdParam;

export const repairOrderController = {
  async findAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filters: RepairOrderFilters = {
        q: req.query.q as string | undefined,
        status: req.query.status as string | undefined,
        brand: req.query.brand as string | undefined,
        dateFrom: req.query.dateFrom as string | undefined,
        dateTo: req.query.dateTo as string | undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        sortBy: req.query.sortBy as RepairOrderFilters["sortBy"],
        sortOrder: req.query.sortOrder as RepairOrderFilters["sortOrder"],
      };

      const result = await repairOrderService.findAll(filters);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async findById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await repairOrderService.findById(parseId(req));
      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await repairOrderService.create(req.body, req.user!.userId);
      res.status(201).json({
        success: true,
        message: "Repair order created successfully",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  },

  async intake(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await repairOrderService.intake(req.body, req.user!.userId);
      res.status(201).json({
        success: true,
        message: "Repair order created successfully",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await repairOrderService.update(parseId(req), req.body);
      res.status(200).json({
        success: true,
        message: "Repair order updated successfully",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  },

  async findKanban(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filters: KanbanFilters = {
        q: req.query.q as string | undefined,
        brand: req.query.brand as string | undefined,
        status: req.query.status as string | undefined,
        dateFrom: req.query.dateFrom as string | undefined,
        dateTo: req.query.dateTo as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        sortBy: req.query.sortBy as KanbanFilters["sortBy"],
        sortOrder: req.query.sortOrder as KanbanFilters["sortOrder"],
      };

      const result = await repairOrderService.findKanban(filters);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const stats = await repairOrderService.getStats();
      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await repairOrderService.delete(parseId(req));
      res.status(200).json({
        success: true,
        message: "Repair order deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },
};
