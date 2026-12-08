import { Response, NextFunction } from "express";
import { printerService } from "../services";
import { AuthenticatedRequest, PrinterFilters } from "../types";
import { parseIdParam } from "../utils/params";

const parseId = parseIdParam;

export const printerController = {
  async findAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filters: PrinterFilters = {
        q: req.query.q as string | undefined,
        brand: req.query.brand as string | undefined,
        model: req.query.model as string | undefined,
        customerId: req.query.customerId ? parseInt(req.query.customerId as string, 10) : undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        sortBy: req.query.sortBy as PrinterFilters["sortBy"],
        sortOrder: req.query.sortOrder as PrinterFilters["sortOrder"],
      };

      const result = await printerService.findAll(filters);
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
      const printer = await printerService.findById(parseId(req));
      res.status(200).json({
        success: true,
        data: printer,
      });
    } catch (error) {
      next(error);
    }
  },

  async catalog(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      res.status(200).json({ success: true, data: await printerService.catalog() });
    } catch (error) {
      next(error);
    }
  },

  async search(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await printerService.search({
        q: req.query.q as string | undefined,
        serialNumber: req.query.serialNumber as string | undefined,
        brand: req.query.brand as string | undefined,
        model: req.query.model as string | undefined,
        repairNumber: req.query.repairNumber as string | undefined,
      });
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const printer = await printerService.create(req.body);
      res.status(201).json({
        success: true,
        message: "Printer created successfully",
        data: printer,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const printer = await printerService.update(parseId(req), req.body);
      res.status(200).json({
        success: true,
        message: "Printer updated successfully",
        data: printer,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await printerService.delete(parseId(req));
      res.status(200).json({
        success: true,
        message: "Printer deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },
};
