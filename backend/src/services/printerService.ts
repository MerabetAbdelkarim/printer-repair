import { printerRepository, customerRepository } from "../repositories";
import {
  CreatePrinterInput,
  UpdatePrinterInput,
  PrinterFilters,
} from "../types";
import { NotFoundError, ConflictError } from "../utils/errors";

export const printerService = {
  async findAll(filters: PrinterFilters) {
    return printerRepository.findAll(filters);
  },

  async findById(id: number) {
    const printer = await printerRepository.findById(id);
    if (!printer) {
      throw new NotFoundError("Printer not found");
    }
    return printer;
  },

  async findBySerial(serialNumber: string) {
    return printerRepository.findBySerial(serialNumber);
  },

  async findByRepairOrderNumber(orderNumber: string) {
    return printerRepository.findByRepairOrderNumber(orderNumber);
  },

  async search(params: { q?: string; serialNumber?: string; brand?: string; model?: string; repairNumber?: string }) {
    if (params.serialNumber) {
      const printer = await printerRepository.findBySerial(params.serialNumber);
      return printer ? [printer] : [];
    }

    if (params.repairNumber) {
      const printer = await printerRepository.findByRepairOrderNumber(params.repairNumber);
      return printer ? [printer] : [];
    }

    if (params.q) {
      return printerRepository.search(params.q);
    }

    if (params.brand || params.model) {
      return printerRepository.findAll({
        brand: params.brand,
        model: params.model,
        limit: 20,
      }).then(r => r.printers);
    }

    return [];
  },

  async catalog() {
    return printerRepository.catalog();
  },

  async create(input: CreatePrinterInput) {
    if (input.serialNumber) {
      const existing = await printerRepository.findBySerial(input.serialNumber);
      if (existing) {
        throw new ConflictError("A printer with this serial number already exists");
      }
    }

    const customer = await customerRepository.findById(input.customerId);
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    return printerRepository.create(input);
  },

  async update(id: number, input: UpdatePrinterInput) {
    const printer = await printerRepository.findById(id);
    if (!printer) {
      throw new NotFoundError("Printer not found");
    }

    if (input.serialNumber) {
      const existing = await printerRepository.findBySerial(input.serialNumber);
      if (existing && existing.id !== id) {
        throw new ConflictError("A printer with this serial number already exists");
      }
    }

    return printerRepository.update(id, input);
  },

  async delete(id: number) {
    const printer = await printerRepository.findById(id);
    if (!printer) {
      throw new NotFoundError("Printer not found");
    }

    const repairOrders = await printerRepository.countRepairOrders(id);
    if (repairOrders > 0) {
      throw new ConflictError(
        "This printer has repair orders and cannot be deleted.",
        { code: "HAS_HISTORY", repairOrders }
      );
    }

    return printerRepository.delete(id);
  },
};
