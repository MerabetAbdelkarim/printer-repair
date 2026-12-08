import { repairOrderRepository, customerRepository, printerRepository } from "../repositories";
import {
  CreateRepairOrderInput,
  UpdateRepairOrderInput,
  RepairOrderFilters,
  KanbanFilters,
} from "../types";
import { NotFoundError, BadRequestError } from "../utils/errors";
import type { IntakeSchema } from "../validators/repairOrder";

// Keep in sync with STATUS_TRANSITIONS in frontend/src/types/index.ts.
// An order can be cancelled at any point before the printer is handed back.
const STATUS_TRANSITIONS: Record<string, string[]> = {
  RECEIVED: ["DIAGNOSIS", "CANCELLED"],
  DIAGNOSIS: ["WAITING_CUSTOMER_APPROVAL", "RECEIVED", "CANCELLED"],
  WAITING_CUSTOMER_APPROVAL: ["REPAIRING", "CANCELLED"],
  REPAIRING: ["WAITING_FOR_PARTS", "TESTING", "CANCELLED"],
  WAITING_FOR_PARTS: ["REPAIRING", "CANCELLED"],
  TESTING: ["RETURNED_FOR_REWORK", "READY_FOR_PICKUP", "CANCELLED"],
  RETURNED_FOR_REWORK: ["REPAIRING", "CANCELLED"],
  READY_FOR_PICKUP: ["DELIVERED", "CANCELLED"],
  DELIVERED: ["ARCHIVED"],
  CANCELLED: [],
  ARCHIVED: [],
};

export const repairOrderService = {
  async findAll(filters: RepairOrderFilters) {
    return repairOrderRepository.findAll(filters);
  },

  async findKanban(filters: KanbanFilters) {
    return repairOrderRepository.findKanban(filters);
  },

  async findById(id: number) {
    const order = await repairOrderRepository.findById(id);
    if (!order) {
      throw new NotFoundError("Repair order not found");
    }
    return order;
  },

  async create(input: CreateRepairOrderInput, userId: number) {
    const customer = await customerRepository.findById(input.customerId);
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    const printer = await printerRepository.findById(input.printerId);
    if (!printer) {
      throw new NotFoundError("Printer not found");
    }
    if (printer.customerId !== input.customerId) {
      throw new BadRequestError("This printer belongs to another customer");
    }

    return repairOrderRepository.create({
      ...input,
      createdBy: userId,
    });
  },

  /** Counter intake: new or existing customer and printer, plus the order, saved together */
  async intake(input: IntakeSchema, userId: number) {
    return repairOrderRepository.intake(input, userId);
  },

  async update(id: number, input: UpdateRepairOrderInput) {
    const order = await repairOrderRepository.findById(id);
    if (!order) {
      throw new NotFoundError("Repair order not found");
    }

    if (input.status !== undefined && input.status !== order.status) {
      const from = order.status;
      const to = input.status as string;

      const allowed = STATUS_TRANSITIONS[from] ?? [];
      if (!allowed.includes(to)) {
        throw new BadRequestError(`Invalid status transition: ${from} -> ${to}`);
      }
    }

    return repairOrderRepository.update(id, input);
  },

  async getStats() {
    return repairOrderRepository.getStats();
  },

  async delete(id: number) {
    const order = await repairOrderRepository.findById(id);
    if (!order) {
      throw new NotFoundError("Repair order not found");
    }

    return repairOrderRepository.delete(id);
  },
};
