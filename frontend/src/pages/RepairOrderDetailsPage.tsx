import { useRef } from "react";
import {
  Box, Text, VStack, HStack, SimpleGrid, Divider, Link, IconButton, Tooltip,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link as RouterLink } from "react-router-dom";
import { repairOrderService } from "../services";
import { RepairOrder } from "../types";
import { StatusMenu } from "../components/StatusMenu";
import { PhoneActions } from "../components/PhoneActions";
import { useTranslation } from "react-i18next";
import { FiPrinter } from "react-icons/fi";
import { LoadingState, ErrorState, Section, InfoRow, BackButton } from "../components/ui";

export function RepairOrderDetailsPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const receiptRef = useRef<HTMLDivElement>(null);

  const { data: order, isLoading, isError, error } = useQuery<RepairOrder>({
    queryKey: ["repair-order", id],
    queryFn: () => repairOrderService.findById(Number(id)),
    enabled: !!id,
  });

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow || !receiptRef.current || !order) return;

    const receiptContent = receiptRef.current.innerHTML;
    const styles = Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules || [])
            .map((rule) => rule.cssText)
            .join("\n");
        } catch {
          return "";
        }
      })
      .join("\n");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="${document.dir || "ltr"}">
      <head>
        <meta charset="utf-8">
        <title>Receipt - ${order.orderNumber}</title>
        <style>${styles}
          body { font-family: 'Cairo', sans-serif; padding: 40px; }
          .receipt-section { margin-bottom: 16px; }
          .receipt-section h3 { font-size: 14px; font-weight: bold; margin-bottom: 8px; color: #666; }
          .receipt-section p { margin: 2px 0; font-size: 13px; }
          @media print { .no-print { display: none !important; } }
        </style>
      </head>
      <body>
        ${receiptContent}
        <div style="text-align: center; margin-top: 30px;" class="no-print">
          <button onclick="window.print()" style="padding: 10px 30px; font-size: 16px; cursor: pointer; background: #4f46e5; color: white; border: none; border-radius: 8px;">
            ${t("repairOrders.printReceipt")}
          </button>
        </div>
        <script>window.print()<\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isLoading) return <LoadingState />;

  if (isError || !order) {
    return <ErrorState message={error instanceof Error ? error.message : t("repairOrders.notFound")} />;
  }

  return (
    <Box>
      <HStack justify="space-between" mb={6}>
        <BackButton to="/repair-orders" label={t("repairOrders.backToList")} />
        {/* The shop doesn't print receipts for now, so this stays a small secondary action */}
        <Tooltip label={t("repairOrders.printReceipt")}>
          <IconButton aria-label={t("repairOrders.printReceipt")} icon={<FiPrinter />} variant="ghost" onClick={handlePrint} />
        </Tooltip>
      </HStack>

      <Box display="none">
        <div ref={receiptRef}>
          <div className="receipt-section" style={{ textAlign: "center", marginBottom: 24 }}>
            <h1 style={{ fontSize: 20, fontWeight: "bold", marginBottom: 4 }}>{t("app.title")}</h1>
            <p style={{ fontSize: 14, color: "#666" }}>{t("repairOrders.receipt")}</p>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <div className="receipt-section">
              <h3>{t("repairOrders.receiptOrderNumber")}</h3>
              <p style={{ fontWeight: "bold", fontSize: 16 }}>{order.orderNumber}</p>
            </div>
            <div className="receipt-section" style={{ textAlign: "right" }}>
              <h3>{t("repairOrders.receiptDate")}</h3>
              <p>{new Date(order.receivedAt).toLocaleDateString()}</p>
            </div>
          </div>
          <Divider style={{ margin: "12px 0" }} />
          <div className="receipt-section">
            <h3>{t("repairOrders.receiptCustomer")}</h3>
            <p style={{ fontWeight: "bold" }}>{order.customer.fullName}</p>
            <p>{order.customer.phone}</p>
          </div>
          <Divider style={{ margin: "12px 0" }} />
          <div className="receipt-section">
            <h3>{t("repairOrders.receiptPrinter")}</h3>
            <p>{t("repairOrderForm.brandLabel")}: {order.printer?.brand}</p>
            <p>{t("repairOrderForm.modelLabel")}: {order.printer?.model}</p>
            {order.printer?.serialNumber && <p>{t("repairOrderForm.serialNumberLabel")}: {order.printer.serialNumber}</p>}
          </div>
          {order.customerProblem && (
            <><Divider style={{ margin: "12px 0" }} /><div className="receipt-section"><h3>{t("repairOrderForm.customerProblemLabel")}</h3><p>{order.customerProblem}</p></div></>
          )}
          <Divider style={{ margin: "12px 0" }} />
          <div className="receipt-section"><h3>{t("repairOrders.receiptEmployee")}</h3><p>{order.createdByUser.fullName}</p></div>
          <Divider style={{ margin: "12px 0" }} />
          <div className="receipt-section" style={{ fontSize: 11, color: "#999", lineHeight: 1.6 }}>
            <h3>{t("repairOrders.receiptTermsTitle")}</h3>
            <p>{t("repairOrders.receiptTerms")}</p>
          </div>
          <Divider style={{ margin: "20px 0" }} />
          <div className="receipt-section" style={{ textAlign: "center", marginTop: 30 }}>
            <h3>{t("repairOrders.receiptSignature")}</h3>
            <div style={{ height: 60, borderBottom: "1px solid #ccc", margin: "8px 40px" }} />
            <p style={{ fontSize: 11, color: "#999" }}>{t("repairOrders.receiptSignatureLabel")}</p>
          </div>
        </div>
      </Box>

      <VStack spacing={6} align="stretch">
        <Section title={t("repairOrders.orderInfo")}>
          <SimpleGrid columns={2} spacing={4}>
            <InfoRow label={t("repairOrders.table.orderNumber")} value={<Text fontFamily="mono">{order.orderNumber}</Text>} />
            <InfoRow label={t("repairOrders.table.status")} value={<StatusMenu order={order} />} />
            <InfoRow label={t("repairOrders.table.receivedDate")} value={new Date(order.receivedAt).toLocaleDateString()} />
            <InfoRow label={t("repairOrders.table.createdBy")} value={order.createdByUser.fullName} />
            <InfoRow label={t("intake.cartridgeLabel")} value={order.cartridgeReceived ? t("intake.cartridgeYes") : t("intake.cartridgeNo")} />
          </SimpleGrid>
        </Section>

        <Section title={t("repairOrders.customerInfo")}>
          <SimpleGrid columns={2} spacing={4}>
            <InfoRow label={t("customers.table.fullName")} value={order.customer.fullName} />
            <Box gridColumn={{ base: "span 2", md: "auto" }}>
              <InfoRow label={t("customers.table.phone")} value={<PhoneActions phone={order.customer.phone} />} />
            </Box>
          </SimpleGrid>
        </Section>

        {order.printer && (
          <Section title={<Link as={RouterLink} to={`/printers/${order.printer.id}`} color="brand.500">{t("repairOrders.printerInfo")} →</Link>}>
            <SimpleGrid columns={2} spacing={4}>
              <InfoRow label={t("repairOrderForm.brandLabel")} value={order.printer.brand} />
              <InfoRow label={t("repairOrderForm.modelLabel")} value={order.printer.model} />
              {order.printer.serialNumber && <InfoRow label={t("repairOrderForm.serialNumberLabel")} value={order.printer.serialNumber} />}
              {order.printer.printerType && <InfoRow label={t("repairOrderForm.printerTypeLabel")} value={order.printer.printerType} />}
              {order.printer.color && <InfoRow label={t("repairOrderForm.colorLabel")} value={order.printer.color} />}
            </SimpleGrid>
          </Section>
        )}

        {order.customerProblem && <Section><InfoRow label={t("repairOrderForm.customerProblemLabel")} value={order.customerProblem} /></Section>}
        {order.diagnosis && <Section><InfoRow label={t("repairOrders.diagnosis")} value={order.diagnosis} /></Section>}
        {order.partsReplaced && <Section><InfoRow label={t("repairOrders.partsReplaced")} value={order.partsReplaced} /></Section>}
        {order.technicianNotes && <Section><InfoRow label={t("repairOrderForm.technicianNotesLabel")} value={order.technicianNotes} /></Section>}
        {order.notes && <Section><InfoRow label={t("repairOrderForm.notesLabel")} value={order.notes} /></Section>}
      </VStack>
    </Box>
  );
}
