import {
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  Text,
  VStack,
  HStack,
  Box,
  Divider,
  SimpleGrid,
  Spinner,
  useColorMode,
  IconButton,
  Link,
} from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { RepairOrder } from "../types";
import { StatusMenu } from "./StatusMenu";
import { PhoneActions } from "./PhoneActions";
import { useTranslation } from "react-i18next";
import { FiX, FiEdit2, FiTrash2 } from "react-icons/fi";

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  order: RepairOrder | null;
  isAdmin?: boolean;
  onStatusChanged?: (status: string) => void;
  onEdit?: (order: RepairOrder) => void;
  onDelete?: (order: RepairOrder) => void;
  isLoading?: boolean;
}

export function OrderDrawer({ isOpen, onClose, order, isAdmin, onEdit, onDelete, isLoading, onStatusChanged }: OrderDrawerProps) {
  const { t, i18n } = useTranslation();
  // "Forward" points left in Arabic
  const arrow = i18n.dir() === "rtl" ? "←" : "→";
  const { colorMode } = useColorMode();

  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const bgColor = colorMode === "dark" ? "gray.700" : "gray.50";

  if (!order) return null;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <Box>
      <Text fontSize="sm" fontWeight="bold" color={mutedFg} mb={2}>
        {title}
      </Text>
      {children}
      <Divider my={3} />
    </Box>
  );

  const Field = ({ label, value }: { label: string; value: string | null | undefined }) => (
    <Box>
      <Text fontSize="xs" color={mutedFg}>
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="medium">
        {value || "-"}
      </Text>
    </Box>
  );

  return (
    <Drawer isOpen={isOpen} placement="right" onClose={onClose} size="md">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerHeader borderBottomWidth="1px">
          <HStack justify="space-between">
            <Box>
              <Text fontSize="lg" fontWeight="bold" fontFamily="mono">
                {order.orderNumber}
              </Text>
              <Box mt={2}>
                <StatusMenu order={order} onChanged={onStatusChanged} inDialog />
              </Box>
            </Box>
            <HStack spacing={2}>
              {isAdmin && (
                <>
                  <IconButton
                    aria-label={t("repairOrders.edit")}
                    icon={<FiEdit2 />}
                    variant="ghost"
                    onClick={() => onEdit?.(order)}
                  />
                  <IconButton
                    aria-label={t("repairOrders.delete")}
                    icon={<FiTrash2 />}
                    variant="ghost"
                    colorScheme="red"
                    onClick={() => onDelete?.(order)}
                  />
                </>
              )}
              <IconButton
                aria-label={t("common.close")}
                icon={<FiX />}
                variant="ghost"
                onClick={onClose}
              />
            </HStack>
          </HStack>
        </DrawerHeader>

        <DrawerBody>
          {isLoading ? (
            <Box py={8} display="flex" justifyContent="center">
              <Spinner size="md" />
            </Box>
          ) : (
            <VStack spacing={4} align="stretch">
              <Section title={t("repairOrders.orderInfo")}>
                <SimpleGrid columns={2} spacing={3}>
                  <Field label={t("repairOrders.table.orderNumber")} value={order.orderNumber} />
                  <Field label={t("intake.cartridgeLabel")} value={order.cartridgeReceived ? t("intake.cartridgeYes") : t("intake.cartridgeNo")} />
                  <Field label={t("repairOrders.table.receivedDate")} value={new Date(order.receivedAt).toLocaleDateString()} />
                  <Field label={t("repairOrders.table.createdBy")} value={order.createdByUser.fullName} />
                </SimpleGrid>
              </Section>

              <Section title={t("repairOrders.customerInfo")}>
                <SimpleGrid columns={2} spacing={3}>
                  <Field label={t("customers.table.fullName")} value={order.customer.fullName} />
                </SimpleGrid>
                <Box mt={3}>
                  <Text fontSize="xs" color={mutedFg} mb={1}>
                    {t("customers.table.phone")}
                  </Text>
                  <PhoneActions phone={order.customer.phone} />
                </Box>
              </Section>

              <Section title={t("repairOrders.printerInfo")}>
                {order.printer ? (
                  <SimpleGrid columns={2} spacing={3}>
                    <Field label={t("repairOrderForm.brandLabel")} value={order.printer.brand} />
                    <Field label={t("repairOrderForm.modelLabel")} value={order.printer.model} />
                    <Field label={t("repairOrderForm.serialNumberLabel")} value={order.printer.serialNumber} />
                    <Field label={t("repairOrderForm.printerTypeLabel")} value={order.printer.printerType} />
                    <Field label={t("repairOrderForm.colorLabel")} value={order.printer.color} />
                    <Box gridColumn="span 2">
                      <Link as={RouterLink} to={`/printers/${order.printer.id}`} color="brand.500" fontSize="sm">
                        {t("printers.viewDetails")} {arrow}
                      </Link>
                    </Box>
                  </SimpleGrid>
                ) : (
                  <Text fontSize="sm" color={mutedFg}>
                    {t("repairOrders.noPrinterInfo")}
                  </Text>
                )}
              </Section>

              {order.customerProblem && (
                <Section title={t("repairOrderForm.customerProblemLabel")}>
                  <Box p={3} bg={bgColor} borderRadius="md">
                    <Text fontSize="sm">{order.customerProblem}</Text>
                  </Box>
                </Section>
              )}

              {order.diagnosis && (
                <Section title={t("repairOrders.diagnosis")}>
                  <Box p={3} bg={bgColor} borderRadius="md">
                    <Text fontSize="sm">{order.diagnosis}</Text>
                  </Box>
                </Section>
              )}

              {order.partsReplaced && (
                <Section title={t("repairOrders.partsReplaced")}>
                  <Box p={3} bg={bgColor} borderRadius="md">
                    <Text fontSize="sm">{order.partsReplaced}</Text>
                  </Box>
                </Section>
              )}

              {order.technicianNotes && (
                <Section title={t("repairOrderForm.technicianNotesLabel")}>
                  <Box p={3} bg={bgColor} borderRadius="md">
                    <Text fontSize="sm">{order.technicianNotes}</Text>
                  </Box>
                </Section>
              )}

              {order.notes && (
                <Section title={t("repairOrderForm.notesLabel")}>
                  <Box p={3} bg={bgColor} borderRadius="md">
                    <Text fontSize="sm">{order.notes}</Text>
                  </Box>
                </Section>
              )}
            </VStack>
          )}
        </DrawerBody>

      </DrawerContent>
    </Drawer>
  );
}
