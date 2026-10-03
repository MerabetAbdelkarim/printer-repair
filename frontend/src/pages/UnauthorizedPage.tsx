import { Button, Center, VStack, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function UnauthorizedPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <Center h="100vh">
      <VStack spacing={4}>
        <Text fontSize="6xl" fontWeight="bold" color="brand.500">403</Text>
        <Text fontSize="xl" fontWeight="medium">{t("unauthorized.title")}</Text>
        <Text fontSize="sm" color="gray.500">{t("unauthorized.description")}</Text>
        <Button colorScheme="brand" onClick={() => navigate("/dashboard")}>
          {t("unauthorized.goHome")}
        </Button>
      </VStack>
    </Center>
  );
}
