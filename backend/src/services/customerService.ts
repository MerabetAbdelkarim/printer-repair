import { customerRepository } from "../repositories";
import { CreateCustomerInput, UpdateCustomerInput, CustomerFilters } from "../types";
import { ConflictError, NotFoundError } from "../utils/errors";

export const customerService = {
  async findAll(filters: CustomerFilters) {
    return customerRepository.findAll(filters);
  },

  async findById(id: number) {
    const customer = await customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    return customer;
  },

  async create(input: CreateCustomerInput) {
    const existingCustomer = await customerRepository.findByPhone(input.phone);
    if (existingCustomer) {
      throw new ConflictError("Phone number already exists");
    }

    return customerRepository.create(input);
  },

  async update(id: number, input: UpdateCustomerInput) {
    const customer = await customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    if (input.phone) {
      const duplicateCustomer = await customerRepository.findByPhone(input.phone);
      if (duplicateCustomer && duplicateCustomer.id !== id) {
        throw new ConflictError("Phone number already exists");
      }
    }

    return customerRepository.update(id, input);
  },

  // Repair orders and invoices are history; printers alone are deleted with the customer
  async getDependencies(id: number) {
    const customer = await customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    const counts = await customerRepository.countDependencies(id);
    const total = counts.repairOrders + counts.invoices;

    return { ...counts, total, canDelete: total === 0 };
  },

  async delete(id: number) {
    const deps = await customerService.getDependencies(id);

    if (!deps.canDelete) {
      throw new ConflictError(
        "This customer has repair orders or invoices and cannot be deleted.",
        { code: "HAS_HISTORY", ...deps }
      );
    }

    return customerRepository.delete(id);
  },

  async search(q: string) {
    if (!q || q.trim().length === 0) {
      return [];
    }

    return customerRepository.search(q.trim());
  },
};
