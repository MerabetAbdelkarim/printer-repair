import { Request, Response, NextFunction } from "express";
import { customerService } from "../services";
import { CustomerFilters } from "../types";

function parseId(req: Request): number {
  return parseInt(req.params.id as string, 10);
}

export const customerController = {
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const filters: CustomerFilters = {
        q: req.query.q as string | undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        sortBy: req.query.sortBy as CustomerFilters["sortBy"],
        sortOrder: req.query.sortOrder as CustomerFilters["sortOrder"],
      };

      const result = await customerService.findAll(filters);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.findById(parseId(req));
      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.create(req.body);
      res.status(201).json({
        success: true,
        message: "Customer created successfully",
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.update(parseId(req), req.body);
      res.status(200).json({
        success: true,
        message: "Customer updated successfully",
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async getDependencies(req: Request, res: Response, next: NextFunction) {
    try {
      const deps = await customerService.getDependencies(parseId(req));
      res.status(200).json({
        success: true,
        data: deps,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await customerService.delete(parseId(req));
      res.status(200).json({
        success: true,
        message: "Customer deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },

  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const q = req.query.q as string;
      const customers = await customerService.search(q);
      res.status(200).json({
        success: true,
        data: customers,
      });
    } catch (error) {
      next(error);
    }
  },
};
