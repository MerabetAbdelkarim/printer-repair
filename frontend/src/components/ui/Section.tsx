import { Box, Text, useColorMode } from "@chakra-ui/react";
import type { ReactNode } from "react";

interface SectionProps {
  title?: ReactNode;
  children: ReactNode;
  [key: string]: any;
}

export function Section({ title, children, ...rest }: SectionProps) {
  const { colorMode } = useColorMode();
  const bgColor = colorMode === "dark" ? "gray.800" : "white";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.200";

  return (
    <Box
      bg={bgColor}
      borderRadius="xl"
      borderWidth="1px"
      borderColor={borderColor}
      boxShadow={colorMode === "dark" ? "none" : "card"}
      p={6}
      {...rest}
    >
      {title && (
        <Text fontSize="xl" fontWeight="bold" mb={4}>
          {title}
        </Text>
      )}
      {children}
    </Box>
  );
}
