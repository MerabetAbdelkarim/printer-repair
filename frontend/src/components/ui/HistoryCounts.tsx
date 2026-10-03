import { List, ListItem, ListIcon } from "@chakra-ui/react";
import { FiFileText } from "react-icons/fi";

interface HistoryCountsProps {
  items: { label: string; count: number }[];
}

// Lists only the record types that actually have linked records
export function HistoryCounts({ items }: HistoryCountsProps) {
  return (
    <List spacing={1} my={3}>
      {items
        .filter((item) => item.count > 0)
        .map((item) => (
          <ListItem key={item.label} fontWeight="medium">
            <ListIcon as={FiFileText} color="orange.400" />
            {item.label}
          </ListItem>
        ))}
    </List>
  );
}
