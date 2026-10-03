import { useQuery } from "@tanstack/react-query";
import {
  Box,
  SimpleGrid,
  useColorMode,
  Stat,
  StatLabel,
  StatNumber,
  Skeleton,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { repairOrderService } from "../services";

export function BoardStats() {
  const { colorMode } = useColorMode();
  const { t } = useTranslation();

  const { data: stats, isPending } = useQuery({
    queryKey: ["repair-orders-stats"],
    queryFn: () => repairOrderService.getStats(),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const bgColor = colorMode === "dark" ? "gray.800" : "white";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.100";

  const statItems = [
    { label: t("repairOrders.stats.total"), value: stats?.total ?? 0, color: "brand.500" },
    { label: t("repairOrders.stats.received"), value: stats?.received ?? 0, color: "blue.500" },
    { label: t("repairOrders.stats.repairing"), value: (stats?.repairing ?? 0) + (stats?.diagnosing ?? 0), color: "purple.500" },
    { label: t("repairOrders.stats.testing"), value: stats?.testing ?? 0, color: "teal.500" },
    { label: t("repairOrders.stats.ready"), value: stats?.readyForPickup ?? 0, color: "green.500" },
    { label: t("repairOrders.stats.deliveredToday"), value: stats?.deliveredToday ?? 0, color: "blue.400" },
    { label: t("repairOrders.stats.cancelled"), value: stats?.cancelled ?? 0, color: "red.500" },
  ];

  return (
    <SimpleGrid columns={{ base: 3, md: 7 }} spacing={3}>
      {statItems.map((item) => (
        <Box
          key={item.label}
          bg={bgColor}
          borderRadius="lg"
          borderWidth="1px"
          borderColor={borderColor}
          p={3}
        >
          <Stat>
            <StatLabel fontSize="xs" color="gray.500">
              {item.label}
            </StatLabel>
            {isPending ? (
              <Skeleton height="24px" width="40px" />
            ) : (
              <StatNumber fontSize="xl" fontWeight="bold" color={item.color}>
                {item.value}
              </StatNumber>
            )}
          </Stat>
        </Box>
      ))}
    </SimpleGrid>
  );
}
