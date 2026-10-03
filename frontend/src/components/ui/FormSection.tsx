import { Box, Text, useColorMode } from "@chakra-ui/react";
import type { ReactNode } from "react";

interface FormSectionProps {
  title?: string;
  children: ReactNode;
}

export function FormSection({ title, children }: FormSectionProps) {
  const { colorMode } = useColorMode();
  const bgColor = colorMode === "dark" ? "gray.700" : "gray.50";
  const borderColor = colorMode === "dark" ? "gray.600" : "gray.200";

  return (
    <Box p={4} borderRadius="lg" bg={bgColor} borderWidth="1px" borderColor={borderColor}>
      {title && (
        <Text fontSize="sm" fontWeight="bold" mb={3}>
          {title}
        </Text>
      )}
      {children}
    </Box>
  );
}
