import { Box, Text, HStack } from "@chakra-ui/react";
import { useColorMode } from "@chakra-ui/react";
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  const { colorMode } = useColorMode();
  const mutedFg = colorMode === "dark" ? "gray.400" : "gray.500";

  return (
    <HStack justify="space-between" mb={6} align="flex-start">
      <Box>
        <Text fontSize="2xl" fontWeight="bold" lineHeight="short">
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="sm" color={mutedFg} mt={1}>
            {subtitle}
          </Text>
        )}
      </Box>
      {actions && <HStack spacing={3}>{actions}</HStack>}
    </HStack>
  );
}
