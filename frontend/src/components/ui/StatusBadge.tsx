import { Badge } from "@chakra-ui/react";
import { STATUS_COLORS } from "../../types";
import { useTranslation } from "react-i18next";

interface StatusBadgeProps {
  status: string;
  size?: "xs" | "sm" | "md";
}

export function StatusBadge({ status, size = "xs" }: StatusBadgeProps) {
  const { t } = useTranslation();
  const colorKey = STATUS_COLORS[status] || "gray.500";
  const scheme = colorKey.split(".")[0] as any;

  return (
    <Badge colorScheme={scheme} fontSize={size}>
      {t(`repairOrders.status.${status}`)}
    </Badge>
  );
}
