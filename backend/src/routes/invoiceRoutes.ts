import { Router } from "express";
import { invoiceController } from "../controllers/invoiceController";
import { authenticate, authorize } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createInvoiceSchema, updateInvoiceSchema } from "../validators/invoiceValidator";
import { Role } from "../types";

const router = Router();

router.use(authenticate);

router.get("/", invoiceController.findAll);
router.get("/:id", invoiceController.findById);
router.post("/", authorize(Role.ADMIN), validate(createInvoiceSchema), invoiceController.create);
router.put("/:id", authorize(Role.ADMIN), validate(updateInvoiceSchema), invoiceController.update);
router.delete("/:id", authorize(Role.ADMIN), invoiceController.delete);

export default router;
