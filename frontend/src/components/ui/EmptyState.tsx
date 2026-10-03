import { Box, Text, VStack } from "@chakra-ui/react";
import { useColorMode } from "@chakra-ui/react";
import { ReactNode } from "react";

interface EmptyStateProps {
  message: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ message, description, action }: EmptyStateProps) {
  const { colorMode } = useColorMode();
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  return (
    <Box textAlign="center" py={10}>
      <VStack spacing={2}>
        <Text fontSize="lg" fontWeight="medium" color={mutedFg}>
          {message}
        </Text>
        {description && (
          <Text fontSize="sm" color={mutedFg}>
            {description}
          </Text>
        )}
        {action && <Box pt={2}>{action}</Box>}
      </VStack>
    </Box>
  );
}
