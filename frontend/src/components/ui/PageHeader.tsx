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
    <HStack justify="space-between" mb={{ base: 4, md: 6 }} align={{ base: "center", md: "flex-start" }} spacing={3}>
      <Box minW={0}>
        <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="bold" lineHeight="short" noOfLines={{ base: 1, md: undefined }}>
          {title}
        </Text>
        {/* The subtitle only explains the page; on phones the space goes to the content */}
        {subtitle && (
          <Text fontSize="sm" color={mutedFg} mt={1} display={{ base: "none", md: "block" }}>
            {subtitle}
          </Text>
        )}
      </Box>
      {actions && <HStack spacing={{ base: 2, md: 3 }} flexShrink={0}>{actions}</HStack>}
    </HStack>
  );
}
