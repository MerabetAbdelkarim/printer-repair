import { ButtonGroup, Button, useColorMode } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";

const STORAGE_KEY = "repairOrdersView";

export type ViewType = "board" | "table";

interface ViewToggleProps {
  value: ViewType;
  onChange: (view: ViewType) => void;
}

export function getStoredView(): ViewType {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "board" || stored === "table") return stored;
  return "board";
}

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const activeBg = colorMode === "dark" ? "gray.600" : "white";
  const inactiveBg = colorMode === "dark" ? "gray.700" : "gray.100";
  const borderColor = colorMode === "dark" ? "gray.600" : "gray.200";

  return (
    // Same 40px height as the other header buttons
    <ButtonGroup size="md" isAttached variant="outline" borderColor={borderColor}>
      <Button
        bg={value === "board" ? activeBg : inactiveBg}
        onClick={() => onChange("board")}
        _hover={{}}
      >
        {t("repairOrders.boardView")}
      </Button>
      <Button
        bg={value === "table" ? activeBg : inactiveBg}
        onClick={() => onChange("table")}
        _hover={{}}
      >
        {t("repairOrders.tableView")}
      </Button>
    </ButtonGroup>
  );
}
