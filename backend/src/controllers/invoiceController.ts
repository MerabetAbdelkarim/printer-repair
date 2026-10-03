import { Response, NextFunction } from "express";
import { invoiceService } from "../services/invoiceService";
import { AuthenticatedRequest } from "../types";

function parseId(req: AuthenticatedRequest): number {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) throw new Error("Invalid id");
  return id;
}

export const invoiceController = {
  async findAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filters = {
        q: req.query.q as string | undefined,
        status: req.query.status as string | undefined,
        customerId: req.query.customerId ? parseInt(req.query.customerId as string, 10) : undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
        sortBy: (req.query.sortBy as any) || "issueDate",
        sortOrder: (req.query.sortOrder as any) || "desc",
      };
      const result = await invoiceService.findAll(filters);
      res.json({ success: true, data: result });
    } catch (e) {
      next(e);
    }
  },

  async findById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const inv = await invoiceService.findById(parseId(req));
      res.json({ success: true, data: inv });
    } catch (e) {
      next(e);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const inv = await invoiceService.create(req.body, req.user!.userId);
      res.status(201).json({ success: true, data: inv });
    } catch (e) {
      next(e);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const inv = await invoiceService.update(parseId(req), req.body);
      res.json({ success: true, data: inv });
    } catch (e) {
      next(e);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await invoiceService.delete(parseId(req));
      res.json({ success: true, message: "Invoice deleted" });
    } catch (e) {
      next(e);
    }
  },
};
