import { Router } from "express";
import authRoutes from "./authRoutes";
import userRoutes from "./userRoutes";
import customerRoutes from "./customerRoutes";
import repairOrderRoutes from "./repairOrderRoutes";
import printerRoutes from "./printerRoutes";
import backupRoutes from "./backupRoutes";
import invoiceRoutes from "./invoiceRoutes";
import offlineRoutes from "./offlineRoutes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/customers", customerRoutes);
router.use("/repair-orders", repairOrderRoutes);
router.use("/printers", printerRoutes);
router.use("/backups", backupRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/offline", offlineRoutes);

export default router;
