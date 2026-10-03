import { Box, Text, useColorMode } from "@chakra-ui/react";
import { ReactNode } from "react";

interface InfoRowProps {
  label: string;
  value: ReactNode;
}

export function InfoRow({ label, value }: InfoRowProps) {
  const { colorMode } = useColorMode();
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  return (
    <Box>
      <Text fontSize="sm" color={mutedFg}>
        {label}
      </Text>
      <Text fontWeight="medium" mt={0.5}>
        {value || "-"}
      </Text>
    </Box>
  );
}
