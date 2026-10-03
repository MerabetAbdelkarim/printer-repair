import {
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  Text,
  VStack,
  HStack,
  Box,
  Divider,
  SimpleGrid,
  Badge,
  Spinner,
  useColorMode,
  IconButton,
  Link,
} from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { RepairOrder, STATUS_COLORS } from "../types";
import { useTranslation } from "react-i18next";
import { FiX, FiPrinter, FiEdit2, FiTrash2 } from "react-icons/fi";

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  order: RepairOrder | null;
  onPrintReceipt: (order: RepairOrder) => void;
  isAdmin?: boolean;
  onEdit?: (order: RepairOrder) => void;
  onDelete?: (order: RepairOrder) => void;
  isLoading?: boolean;
}

export function OrderDrawer({ isOpen, onClose, order, onPrintReceipt, isAdmin, onEdit, onDelete, isLoading }: OrderDrawerProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();

  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const bgColor = colorMode === "dark" ? "gray.700" : "gray.50";

  if (!order) return null;

  const statusColor = STATUS_COLORS[order.status] || "gray.500";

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
              <Badge
                colorScheme={statusColor.split(".")[0] as any}
                fontSize="xs"
                mt={1}
              >
                  {t(`repairOrders.status.${order.status}`)}
              </Badge>
            </Box>
            <HStack spacing={2}>
              {isAdmin && (
                <>
                  <IconButton
                    aria-label={t("repairOrders.edit")}
                    icon={<FiEdit2 />}
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit?.(order)}
                  />
                  <IconButton
                    aria-label={t("repairOrders.delete")}
                    icon={<FiTrash2 />}
                    size="sm"
                    variant="ghost"
                    colorScheme="red"
                    onClick={() => onDelete?.(order)}
                  />
                </>
              )}
              <IconButton
                aria-label={t("repairOrders.printReceipt")}
                icon={<FiPrinter />}
                size="sm"
                variant="ghost"
                onClick={() => onPrintReceipt(order)}
              />
              <IconButton
                aria-label="Close"
                icon={<FiX />}
                size="sm"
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
                  <Field label={t("repairOrders.table.status")} value={t(`repairOrders.status.${order.status}`)} />
                  <Field label={t("repairOrders.table.receivedDate")} value={new Date(order.receivedAt).toLocaleDateString()} />
                  <Field label={t("repairOrders.table.createdBy")} value={order.createdByUser.fullName} />
                </SimpleGrid>
              </Section>

              <Section title={t("repairOrders.customerInfo")}>
                <SimpleGrid columns={2} spacing={3}>
                  <Field label={t("customers.table.fullName")} value={order.customer.fullName} />
                  <Field label={t("customers.table.phone")} value={order.customer.phone} />
                </SimpleGrid>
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
                        {t("printers.viewDetails")} →
                      </Link>
                    </Box>
                  </SimpleGrid>
                ) : (
                  <Text fontSize="sm" color={mutedFg}>
                    No printer information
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

        <DrawerFooter borderTopWidth="1px">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("repairOrders.cancel")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
