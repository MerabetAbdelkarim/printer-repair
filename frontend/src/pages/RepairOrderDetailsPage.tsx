import {
  Box, Text, VStack, HStack, SimpleGrid, Button,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link as RouterLink } from "react-router-dom";
import { repairOrderService } from "../services";
import { RepairOrder } from "../types";
import { StatusMenu } from "../components/StatusMenu";
import { PhoneActions } from "../components/PhoneActions";
import { useTranslation } from "react-i18next";
import { LoadingState, ErrorState, Section, InfoRow, BackButton } from "../components/ui";

export function RepairOrderDetailsPage() {
  const { t, i18n } = useTranslation();
  // "Forward" points left in Arabic
  const arrow = i18n.dir() === "rtl" ? "←" : "→";
  const { id } = useParams<{ id: string }>();

  const { data: order, isLoading, isError, error } = useQuery<RepairOrder>({
    queryKey: ["repair-order", id],
    queryFn: () => repairOrderService.findById(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingState />;

  if (isError || !order) {
    return <ErrorState message={error instanceof Error ? error.message : t("repairOrders.notFound")} />;
  }

  return (
    <Box>
      <HStack justify="space-between" mb={6}>
        <BackButton to="/repair-orders" label={t("repairOrders.backToList")} />
      </HStack>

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
          <Section title={t("repairOrders.printerInfo")}>
            <SimpleGrid columns={2} spacing={4}>
              <InfoRow label={t("repairOrderForm.brandLabel")} value={order.printer.brand} />
              <InfoRow label={t("repairOrderForm.modelLabel")} value={order.printer.model} />
              {order.printer.serialNumber && <InfoRow label={t("repairOrderForm.serialNumberLabel")} value={order.printer.serialNumber} />}
              {order.printer.printerType && <InfoRow label={t("repairOrderForm.printerTypeLabel")} value={order.printer.printerType} />}
              {order.printer.color && <InfoRow label={t("repairOrderForm.colorLabel")} value={order.printer.color} />}
            </SimpleGrid>
            {/* A real button: a coloured title alone did not read as something to tap */}
            <Button as={RouterLink} to={`/printers/${order.printer.id}`} variant="outline" colorScheme="brand" w={{ base: "full", md: "auto" }} mt={4}>
              {t("repairOrders.openPrinter")} {arrow}
            </Button>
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
