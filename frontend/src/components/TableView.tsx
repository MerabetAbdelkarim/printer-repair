import { useMemo } from "react";
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Box,
  Text,
  HStack,
  IconButton,
  useColorMode,
  Tooltip,
  Flex,
} from "@chakra-ui/react";
import {
  FiChevronUp,
  FiChevronDown,
  FiChevronsUp,
  FiChevronRight,
} from "react-icons/fi";
import { RepairOrder } from "../types";
import { StatusMenu } from "./StatusMenu";
import { useTranslation } from "react-i18next";
import type { SortField } from "../hooks/useRepairOrdersView";
import { Pagination, type PaginationProps } from "./ui/Pagination";

interface TableViewProps {
  orders: RepairOrder[];
  sortBy: SortField;
  sortOrder: "asc" | "desc";
  isFetching: boolean;
  onSortByChange: (field: SortField) => void;
  onOrderClick: (order: RepairOrder) => void;
  pagination?: PaginationProps;
}

interface Column {
  field: SortField | null;
  label: string;
  sortable: boolean;
  /** Left out on phones: the row keeps order number, customer + printer, and status */
  hideOnMobile?: boolean;
}

const mobileHidden = { base: "none", md: "table-cell" };

const shortOrderNumber = (n: string) => n.replace(/^[A-Z]+-\d{4}-0*/, "") || n;

export function TableView({
  orders,
  sortBy,
  sortOrder,
  isFetching,
  onSortByChange,
  onOrderClick,
  pagination,
}: TableViewProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();

  const headerBg = colorMode === "dark" ? "gray.800" : "gray.50";
  const rowBg = colorMode === "dark" ? "gray.900" : "white";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";
  const hoverBg = colorMode === "dark" ? "gray.700" : "gray.100";
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  const columns: Column[] = useMemo(
    () => [
      { field: "orderNumber", label: t("repairOrders.table.orderNumber"), sortable: true },
      { field: null, label: t("repairOrders.table.customer"), sortable: false },
      { field: null, label: t("repairOrders.table.phone"), sortable: false, hideOnMobile: true },
      { field: null, label: t("repairOrders.table.brand"), sortable: false, hideOnMobile: true },
      { field: null, label: t("repairOrders.table.model"), sortable: false, hideOnMobile: true },
      { field: null, label: t("repairOrders.table.serialNumber"), sortable: false, hideOnMobile: true },
      { field: null, label: t("repairOrders.table.status"), sortable: false },
      { field: null, label: t("repairOrders.table.technician"), sortable: false, hideOnMobile: true },
      { field: "receivedAt", label: t("repairOrders.table.receivedDate"), sortable: true, hideOnMobile: true },
      { field: null, label: t("repairOrders.table.actions"), sortable: false, hideOnMobile: true },
    ],
    [t]
  );

  return (
    <Flex
      direction="column"
      opacity={isFetching ? 0.6 : 1}
      transition="opacity 0.2s"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={borderColor}
      overflow="hidden"
      h="full"
    >
      <Box overflowX="auto" flex="1">
        <Box maxH="inherit" overflowY="auto">
          <Table variant="simple" size="sm">
            <Thead
              bg={headerBg}
              position="sticky"
              top={0}
              zIndex={1}
            >
              <Tr>
                {columns.map((col) => (
                  <Th
                    key={col.label}
                    cursor={col.sortable ? "pointer" : "default"}
                    userSelect="none"
                    onClick={() => col.sortable && col.field && onSortByChange(col.field)}
                    borderColor={borderColor}
                    fontSize="xs"
                    textTransform="none"
                    color={mutedFg}
                    py={3}
                    px={{ base: 3, md: 4 }}
                    display={col.hideOnMobile ? mobileHidden : undefined}
                  >
                    <HStack spacing={1} whiteSpace="nowrap">
                      <Text>{col.label}</Text>
                      {col.sortable && col.field === sortBy && (
                        sortOrder === "asc" ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />
                      )}
                      {col.sortable && col.field !== sortBy && (
                        <Box color="gray.400">
                          <FiChevronsUp size={12} />
                        </Box>
                      )}
                    </HStack>
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody bg={rowBg}>
              {orders.length === 0 ? (
                <Tr>
                  <Td colSpan={columns.length} textAlign="center" py={10} color={mutedFg}>
                    {t("repairOrders.table.noData")}
                  </Td>
                </Tr>
              ) : (
                orders.map((order) => (
                  <Tr
                    key={order.id}
                    bg={rowBg}
                    _hover={{ bg: hoverBg, cursor: "pointer" }}
                    onClick={() => onOrderClick(order)}
                    borderColor={borderColor}
                  >
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }}>
                      <Text fontFamily="mono" fontWeight="medium" fontSize="sm" whiteSpace="nowrap" title={order.orderNumber}>
                        {/* Phones: just the order's sequence (PR-2026-000581 → #581) so the customer column gets the room */}
                        <Box as="span" display={{ base: "none", md: "inline" }}>{order.orderNumber}</Box>
                        <Box as="span" display={{ base: "inline", md: "none" }}>#{shortOrderNumber(order.orderNumber)}</Box>
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }}>
                      <Text fontSize="sm">{order.customer.fullName}</Text>
                      {/* Phones hide the printer columns, so the printer sits under the customer */}
                      <Text fontSize="xs" color={mutedFg} display={{ base: "block", md: "none" }}>
                        {[order.printer?.brand, order.printer?.model].filter(Boolean).join(" ") || "-"}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm" color={mutedFg}>
                        {order.customer.phone}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm">{order.printer?.brand || "-"}</Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm">{order.printer?.model || "-"}</Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm" color={mutedFg}>
                        {order.printer?.serialNumber || "-"}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }}>
                      <StatusMenu order={order} size="sm" />
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm" color={mutedFg}>
                        {order.createdByUser.fullName}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <Text fontSize="sm" color={mutedFg}>
                        {new Date(order.receivedAt).toLocaleDateString()}
                      </Text>
                    </Td>
                    <Td borderColor={borderColor} py={2.5} px={{ base: 3, md: 4 }} display={mobileHidden}>
                      <HStack spacing={1}>
                        <Tooltip label={t("repairOrders.view")}>
                          <IconButton
                            aria-label={t("repairOrders.viewAria")}
                            icon={<FiChevronRight />}
                            size="xs"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOrderClick(order);
                            }}
                          />
                        </Tooltip>
                      </HStack>
                    </Td>
                  </Tr>
                ))
              )}
            </Tbody>
          </Table>
        </Box>
      </Box>

      {pagination && (
        <Box
          borderTopWidth="1px"
          borderTopColor={borderColor}
          bg={headerBg}
          px={4}
          py={2}
        >
          <Pagination {...pagination} />
        </Box>
      )}
    </Flex>
  );
}
