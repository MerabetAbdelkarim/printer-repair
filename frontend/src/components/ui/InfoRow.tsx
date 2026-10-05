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
      {/* A div, not a <p>: value may itself be a Text or Badge, and <p> cannot contain block content */}
      <Box fontWeight="medium" mt={0.5}>
        {value || "-"}
      </Box>
    </Box>
  );
}
