import { Request, Response, NextFunction } from "express";
import { userService } from "../services";
import { AuthenticatedRequest } from "../types";

function parseId(req: Request): number {
  return parseInt(req.params.id as string, 10);
}

export const userController = {
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { q, page, limit, sortBy, sortOrder } = req.query;
      const users = await userService.findAll({
        q: q as string | undefined,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        sortBy: sortBy as string | undefined,
        sortOrder: sortOrder as string | undefined,
      });
      res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  },

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.findById(parseId(req));
      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.create(req.body);
      res.status(201).json({
        success: true,
        message: "User created successfully",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.update(parseId(req), req.body, (req as AuthenticatedRequest).user?.userId);
      res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async getDependencies(req: Request, res: Response, next: NextFunction) {
    try {
      const deps = await userService.getDependencies(parseId(req));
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
      await userService.delete(parseId(req));
      res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.toggleActive(parseId(req), (req as AuthenticatedRequest).user?.userId);
      res.status(200).json({
        success: true,
        message: `User ${user.isActive ? "activated" : "disabled"} successfully`,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await userService.resetPassword(parseId(req));
      res.status(200).json({
        success: true,
        message: "Password reset. Give the temporary password to the user; they must change it at next login.",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};
