import {
  Box,
  Text,
  SimpleGrid,
  HStack,
  VStack,
  Badge,
  Progress,
  Button,
  Spinner,
  Flex,
  Icon,
  Divider,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  FiPackage,
  FiClock,
  FiTool,
  FiCheckCircle,
  FiTruck,
  FiAlertCircle,
  FiEye,
  FiPlus,
  FiActivity,
  FiInbox,
  FiBookOpen,
  FiPrinter,
} from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { repairOrderService } from "../services";
import { Section, PageHeader, StatusBadge } from "../components/ui";
import type { RepairOrderStats } from "../types";

function StatCard({
  label,
  value,
  icon,
  colorScheme,
  subtext,
}: {
  label: string;
  value: number;
  icon: any;
  colorScheme: string;
  subtext?: string;
}) {
  return (
    <Box
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      boxShadow="card"
      borderRadius="xl"
      p={{ base: 3.5, sm: 5 }}
      position="relative"
      overflow="hidden"
      _dark={{ bg: "gray.800", borderColor: "gray.700", boxShadow: "none" }}
    >
      <Box
        position="absolute"
        top={0}
        insetInlineStart={0}
        h="3px"
        w="100%"
        bg={`${colorScheme}.400`}
        _dark={{ bg: `${colorScheme}.300`, boxShadow: `0 0 10px var(--chakra-colors-${colorScheme}-400)` }}
      />
      <HStack justify="space-between" align="flex-start">
        <VStack align="flex-start" spacing={1}>
          <Text fontSize="xs" color="text.muted" fontWeight="semibold">
            {label}
          </Text>
          <Text fontSize="2xl" fontWeight="extrabold" lineHeight="1">
            {value.toLocaleString("en-US")}
          </Text>
          {subtext && (
            <Text fontSize="xs" color="text.subtle">
              {subtext}
            </Text>
          )}
        </VStack>
        {/* Two cards share a phone row, so the icon gives its room to the number */}
        <Flex
          display={{ base: "none", sm: "flex" }}
          flexShrink={0}
          w={10}
          h={10}
          borderRadius="lg"
          bg={`${colorScheme}.50`}
          // Dark mode: a faint glow of the category colour instead of a muddy dark tile
          _dark={{ bg: `color-mix(in srgb, var(--chakra-colors-${colorScheme}-400) 16%, transparent)` }}
          align="center"
          justify="center"
        >
          <Icon as={icon} boxSize={5} color={`${colorScheme}.500`} _dark={{ color: `${colorScheme}.300` }} />
        </Flex>
      </HStack>
    </Box>
  );
}

function StatusRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <HStack spacing={3} w="100%">
      <Text fontSize="xs" minW="110px" textAlign="start" noOfLines={1}>
        {label}
      </Text>
      <Progress value={pct} size="sm" flex={1} borderRadius="full" colorScheme={color} />
      <Text fontSize="xs" color="text.muted" minW="55px" textAlign="end">
        {count} ({pct}%)
      </Text>
    </HStack>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { data: stats, isPending, isError } = useQuery<RepairOrderStats>({
    queryKey: ["repair-orders-stats"],
    queryFn: () => repairOrderService.getStats(),
  });

  const { data: recentData } = useQuery({
    queryKey: ["repair-orders-recent"],
    queryFn: () =>
      repairOrderService.findAll({
        limit: 5,
        sortBy: "receivedAt",
        sortOrder: "desc",
        page: 1,
      }),
  });

  const recentOrders = recentData?.orders ?? [];
  const total = stats?.total ?? 0;

  // Derived KPIs
  const pending = (stats?.received ?? 0) + (stats?.diagnosing ?? 0);
  const inProgress =
    (stats?.repairing ?? 0) +
    (stats?.waitingForParts ?? 0) +
    (stats?.testing ?? 0) +
    (stats?.returnedForRework ?? 0);
  const needsAttention =
    (stats?.waitingCustomerApproval ?? 0) +
    (stats?.waitingForParts ?? 0) +
    (stats?.returnedForRework ?? 0);

  if (isPending) {
    return (
      <Box>
        <PageHeader title={t("dashboard.title")} subtitle={t("dashboard.subtitle")} />
        <Flex justify="center" py={20}>
          <Spinner size="lg" />
        </Flex>
      </Box>
    );
  }

  if (isError || !stats) {
    return (
      <Box>
        <PageHeader title={t("dashboard.title")} subtitle={t("dashboard.subtitle")} />
        <Section>
          <HStack color="red.500">
            <Icon as={FiAlertCircle} />
            <Text fontSize="sm">{t("dashboard.loadError")}</Text>
          </HStack>
        </Section>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={t("dashboard.title")}
        subtitle={t("dashboard.subtitle")}
        actions={
          // Phones/tablets already have intake as the big middle button of the bottom bar
          <Button
            display={{ base: "none", lg: "inline-flex" }}
            colorScheme="brand"
            leftIcon={<FiPlus />}
            onClick={() => navigate("/repair-orders/create")}
          >
            {t("dashboard.newOrder")}
          </Button>
        }
      />

      {/* KPI Cards */}
      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 3, md: 4 }} mb={{ base: 3, md: 6 }}>
        <StatCard
          label={t("dashboard.kpi.total")}
          value={stats.total}
          icon={FiPackage}
          colorScheme="blue"
          // The status cards below exclude archived orders, so say how many the total includes
          subtext={stats.archived > 0 ? t("dashboard.kpi.totalHintArchived", { n: stats.archived }) : t("dashboard.kpi.totalHint")}
        />
        <StatCard
          label={t("dashboard.kpi.pending")}
          value={pending}
          icon={FiInbox}
          colorScheme="orange"
          subtext={`${stats.received} ${t("repairOrders.status.RECEIVED")} + ${stats.diagnosing} ${t("repairOrders.status.DIAGNOSIS")}`}
        />
        <StatCard
          label={t("dashboard.kpi.inProgress")}
          value={inProgress}
          icon={FiTool}
          colorScheme="purple"
          subtext={t("dashboard.kpi.inProgressHint")}
        />
        <StatCard
          label={t("dashboard.kpi.ready")}
          value={stats.readyForPickup}
          icon={FiCheckCircle}
          colorScheme="green"
          subtext={`${stats.deliveredToday} ${t("dashboard.kpi.deliveredToday")}`}
        />
      </SimpleGrid>

      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 3, md: 4 }} mb={{ base: 3, md: 6 }}>
        <StatCard
          label={t("repairOrders.status.TESTING")}
          value={stats.testing}
          icon={FiActivity}
          colorScheme="teal"
        />
        <StatCard
          label={t("repairOrders.status.WAITING_FOR_PARTS")}
          value={stats.waitingForParts}
          icon={FiClock}
          colorScheme="red"
        />
        <StatCard
          label={t("repairOrders.status.DELIVERED")}
          value={stats.delivered}
          icon={FiTruck}
          colorScheme="gray"
        />
        <StatCard
          label={t("repairOrders.status.CANCELLED")}
          value={stats.cancelled}
          icon={FiAlertCircle}
          colorScheme="red"
        />
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6} mb={6}>
        {/* Status distribution */}
        <Section title={t("dashboard.distribution")}>
          <VStack spacing={3} align="stretch">
            <StatusRow label={t("repairOrders.status.RECEIVED")} count={stats.received} total={total} color="blue" />
            <StatusRow label={t("repairOrders.status.DIAGNOSIS")} count={stats.diagnosing} total={total} color="orange" />
            <StatusRow
              label={t("repairOrders.status.WAITING_CUSTOMER_APPROVAL")}
              count={stats.waitingCustomerApproval}
              total={total}
              color="yellow"
            />
            <StatusRow label={t("repairOrders.status.REPAIRING")} count={stats.repairing} total={total} color="purple" />
            <StatusRow
              label={t("repairOrders.status.WAITING_FOR_PARTS")}
              count={stats.waitingForParts}
              total={total}
              color="red"
            />
            <StatusRow label={t("repairOrders.status.TESTING")} count={stats.testing} total={total} color="teal" />
            <StatusRow
              label={t("repairOrders.status.RETURNED_FOR_REWORK")}
              count={stats.returnedForRework}
              total={total}
              color="orange"
            />
            <StatusRow
              label={t("repairOrders.status.READY_FOR_PICKUP")}
              count={stats.readyForPickup}
              total={total}
              color="green"
            />
            <StatusRow label={t("repairOrders.status.DELIVERED")} count={stats.delivered} total={total} color="gray" />
            <Divider />
            <HStack justify="space-between">
              <Text fontSize="xs" color="text.muted">
                {t("dashboard.archived")}: {stats.archived}
              </Text>
              <Text fontSize="xs" color="text.muted">
                {t("dashboard.cancelled")}: {stats.cancelled}
              </Text>
            </HStack>
          </VStack>
        </Section>

        {/* Attention + Quick actions */}
        <VStack spacing={6} align="stretch">
          <Section title={t("dashboard.needsAttention")}>
            <VStack spacing={3} align="stretch">
              <HStack justify="space-between" p={3} bg="orange.50" borderWidth="1px" borderColor="orange.100" _dark={{ bg: "color-mix(in srgb, var(--chakra-colors-orange-400) 12%, transparent)", borderColor: "color-mix(in srgb, var(--chakra-colors-orange-400) 30%, transparent)" }} borderRadius="lg">
                <HStack>
                  <Icon as={FiAlertCircle} color="orange.500" />
                  <VStack align="flex-start" spacing={0}>
                    <Text fontSize="sm" fontWeight="bold">
                      {t("dashboard.attentionCount", { count: needsAttention })}
                    </Text>
                    <Text fontSize="xs" color="text.muted">
                      {t("dashboard.attentionHint")}
                    </Text>
                  </VStack>
                </HStack>
                <Badge colorScheme={needsAttention > 0 ? "orange" : "green"} borderRadius="full" px={3} py={1}>
                  {needsAttention}
                </Badge>
              </HStack>

              <SimpleGrid columns={3} spacing={3}>
                <Box textAlign="center" p={3} borderWidth="1px" borderRadius="lg">
                  <Text fontSize="lg" fontWeight="bold">
                    {stats.waitingCustomerApproval}
                  </Text>
                  <Text fontSize="xs" color="text.muted" noOfLines={1}>
                    {t("repairOrders.status.WAITING_CUSTOMER_APPROVAL")}
                  </Text>
                </Box>
                <Box textAlign="center" p={3} borderWidth="1px" borderRadius="lg">
                  <Text fontSize="lg" fontWeight="bold">
                    {stats.waitingForParts}
                  </Text>
                  <Text fontSize="xs" color="text.muted" noOfLines={1}>
                    {t("repairOrders.status.WAITING_FOR_PARTS")}
                  </Text>
                </Box>
                <Box textAlign="center" p={3} borderWidth="1px" borderRadius="lg">
                  <Text fontSize="lg" fontWeight="bold">
                    {stats.returnedForRework}
                  </Text>
                  <Text fontSize="xs" color="text.muted" noOfLines={1}>
                    {t("repairOrders.status.RETURNED_FOR_REWORK")}
                  </Text>
                </Box>
              </SimpleGrid>

              <Button
                size="sm"
                variant="outline"
                leftIcon={<FiEye />}
                onClick={() => navigate("/repair-orders")}
              >
                {t("dashboard.viewAllOrders")}
              </Button>
            </VStack>
          </Section>

          <Section title={t("dashboard.quickActions")}>
            <SimpleGrid columns={2} spacing={3}>
              <Button
                size="sm" h={{ base: 10, md: 8 }}
                colorScheme="brand"
                leftIcon={<FiPlus />}
                onClick={() => navigate("/repair-orders/create")}
              >
                {t("dashboard.newOrder")}
              </Button>
              <Button size="sm" h={{ base: 10, md: 8 }} variant="outline" leftIcon={<FiBookOpen />} onClick={() => navigate("/customers")}>
                {t("nav.customers")}
              </Button>
              <Button size="sm" h={{ base: 10, md: 8 }} variant="outline" leftIcon={<FiPrinter />} onClick={() => navigate("/printers")}>
                {t("nav.printers")}
              </Button>
              <Button size="sm" h={{ base: 10, md: 8 }} variant="outline" leftIcon={<FiTool />} onClick={() => navigate("/repair-orders")}>
                {t("nav.repairOrders")}
              </Button>
            </SimpleGrid>
          </Section>
        </VStack>
      </SimpleGrid>

      {/* Recent orders */}
      <Section
        title={t("dashboard.recentOrders")}
        // @ts-ignore
        actions={
          <Button size="xs" variant="ghost" onClick={() => navigate("/repair-orders")}>
            {t("dashboard.viewAll")}
          </Button>
        }
      >
        {recentOrders.length === 0 ? (
          <Text fontSize="sm" color="text.muted">
            {t("repairOrders.table.noData")}
          </Text>
        ) : (
          <VStack spacing={0} align="stretch" divider={<Divider />}>
            {recentOrders.map((o) => (
              <HStack key={o.id} justify="space-between" py={3}>
                <VStack align="flex-start" spacing={0}>
                  <Text fontSize="sm" fontWeight="bold">
                    {o.orderNumber}
                  </Text>
                  <Text fontSize="xs" color="text.muted">
                    {o.customer.fullName} • {o.printer?.brand} {o.printer?.model ?? ""}
                  </Text>
                </VStack>
                <HStack spacing={2}>
                  <StatusBadge status={o.status} />
                  <Text fontSize="xs" color="text.subtle" display={{ base: "none", md: "block" }}>
                    {new Date(o.receivedAt).toLocaleDateString("en-GB")}
                  </Text>
                </HStack>
              </HStack>
            ))}
          </VStack>
        )}
      </Section>
    </Box>
  );
}
