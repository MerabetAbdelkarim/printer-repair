import { Box, Text, VStack, HStack, SimpleGrid, Badge, IconButton, Tooltip, Button } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { printerService } from "../services";
import { useTranslation } from "react-i18next";
import { FiTool, FiChevronRight } from "react-icons/fi";
import { LoadingState, ErrorState, Section, InfoRow, StatusBadge, EmptyState, BackButton } from "../components/ui";
import { PhoneActions } from "../components/PhoneActions";
import { useColorMode } from "@chakra-ui/react";

export function PrinterDetailsPage() {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";
  const timelineBg = colorMode === "dark" ? "gray.700" : "gray.50";

  const { data: printer, isLoading, isError, error } = useQuery({
    queryKey: ["printer", id],
    queryFn: () => printerService.findById(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingState />;

  if (isError || !printer) {
    return <ErrorState message={error instanceof Error ? error.message : t("printers.notFound")} />;
  }

  const lastRepair = printer.repairOrders && printer.repairOrders.length > 0
    ? printer.repairOrders[0]
    : null;

  return (
    <Box>
      <BackButton to="/printers" label={t("printers.backToList")} />

      <Section title={t("repairOrders.printerInfo")}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
          <InfoRow label={t("customers.table.fullName")} value={printer.customer.fullName} />
          <InfoRow label={t("customers.table.phone")} value={<PhoneActions phone={printer.customer.phone} />} />
          <InfoRow label={t("repairOrderForm.brandLabel")} value={printer.brand} />
          <InfoRow label={t("repairOrderForm.modelLabel")} value={printer.model} />
          <InfoRow label={t("repairOrderForm.serialNumberLabel")} value={printer.serialNumber} />
          <InfoRow label={t("repairOrderForm.printerTypeLabel")} value={printer.printerType} />
          <InfoRow label={t("repairOrderForm.colorLabel")} value={printer.color} />
          <InfoRow label={t("printers.repairCount")} value={<Badge colorScheme="blue">{printer.repairOrders?.length || 0}</Badge>} />
          {lastRepair && (
            <InfoRow label={t("printers.lastRepair")} value={new Date(lastRepair.receivedAt).toLocaleDateString()} />
          )}
        </SimpleGrid>
      </Section>

      <Section title={t("printers.repairHistory")} mt={6}>
        {(!printer.repairOrders || printer.repairOrders.length === 0) ? (
          <EmptyState message={t("printers.noRepairHistory")} />
        ) : (
          <VStack spacing={4} align="stretch">
            {printer.repairOrders.map((order, index) => {
              const statusColor = order.status;
              return (
                <Box
                  key={order.id}
                  position="relative"
                  pl={6}
                  _before={index < printer.repairOrders.length - 1 ? {
                    content: '""',
                    position: "absolute",
                    left: "8px",
                    top: "24px",
                    bottom: "-16px",
                    width: "2px",
                    bg: borderColor,
                  } : undefined}
                >
                  <HStack align="start" spacing={4}>
                    <Box
                      mt={1}
                      w={4}
                      h={4}
                      borderRadius="full"
                      bg={statusColor}
                      flexShrink={0}
                      position="absolute"
                      left={0}
                      top={1}
                    />
                    <Box flex={1}>
                      <HStack justify="space-between" mb={1}>
                        <HStack>
                          <Text fontWeight="bold" fontSize="md" fontFamily="mono">
                            {order.orderNumber}
                          </Text>
                          <StatusBadge status={order.status} />
                        </HStack>
                        <HStack>
                          <Text fontSize="xs" color={mutedFg}>
                            {new Date(order.receivedAt).toLocaleDateString()}
                          </Text>
                          <Tooltip label={t("repairOrders.view")}>
                            <IconButton
                              aria-label={t("repairOrders.view")}
                              icon={<FiChevronRight />}
                              size="xs"
                              h={{ base: 10, md: 6 }}
                              minW={{ base: 10, md: 6 }}
                              variant="ghost"
                              onClick={() => navigate(`/repair-orders/${order.id}`)}
                            />
                          </Tooltip>
                        </HStack>
                      </HStack>

                      <Box p={3} bg={timelineBg} borderRadius="md" fontSize="sm">
                        {order.createdByUser && (
                          <Text fontSize="xs" color={mutedFg} mb={2}>
                            {t("repairOrders.table.technician")}: {order.createdByUser.fullName}
                          </Text>
                        )}
                        {order.customerProblem && (
                          <Box mb={2}>
                            <Text fontWeight="bold" fontSize="xs" color={mutedFg}>
                              {t("repairOrderForm.customerProblemLabel")}:
                            </Text>
                            <Text>{order.customerProblem}</Text>
                          </Box>
                        )}
                        {order.diagnosis && (
                          <Box mb={2}>
                            <Text fontWeight="bold" fontSize="xs" color={mutedFg}>
                              {t("repairOrders.diagnosis")}:
                            </Text>
                            <Text>{order.diagnosis}</Text>
                          </Box>
                        )}
                        {order.partsReplaced && (
                          <Box mb={2}>
                            <Text fontWeight="bold" fontSize="xs" color={mutedFg}>
                              {t("repairOrders.partsReplaced")}:
                            </Text>
                            <Text>{order.partsReplaced}</Text>
                          </Box>
                        )}
                        {order.technicianNotes && (
                          <Box mb={2}>
                            <Text fontWeight="bold" fontSize="xs" color={mutedFg}>
                              {t("repairOrderForm.technicianNotesLabel")}:
                            </Text>
                            <Text>{order.technicianNotes}</Text>
                          </Box>
                        )}
                        {order.notes && (
                          <Box>
                            <Text fontWeight="bold" fontSize="xs" color={mutedFg}>
                              {t("repairOrderForm.notesLabel")}:
                            </Text>
                            <Text>{order.notes}</Text>
                          </Box>
                        )}
                      </Box>
                    </Box>
                  </HStack>
                </Box>
              );
            })}
          </VStack>
        )}
      </Section>

      <Box mt={6}>
        <Button
          leftIcon={<FiTool />}
          colorScheme="brand"
          onClick={() => navigate(`/repair-orders/create`, {
            state: {
              preselectedPrinterId: printer.id,
              preselectedCustomerId: printer.customerId,
            }
          })}
        >
          {t("printers.createRepairOrder")}
        </Button>
      </Box>
    </Box>
  );
}
