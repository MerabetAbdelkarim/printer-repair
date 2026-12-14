import { Box, Text, Button, VStack, SimpleGrid } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { customerService } from "../services";
import { Customer } from "../types";
import { useTranslation } from "react-i18next";
import { LoadingState, ErrorState, Section, InfoRow, BackButton } from "../components/ui";
import { PhoneActions } from "../components/PhoneActions";

export function CustomerDetailsPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: customer, isLoading, isError, error } = useQuery<Customer>({
    queryKey: ["customer", id],
    queryFn: () => customerService.findById(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingState />;

  if (isError || !customer) {
    return <ErrorState message={error instanceof Error ? error.message : t("customers.notFound")} />;
  }

  return (
    <Box>
      <BackButton to="/customers" label={t("customers.backToList")} />

      <Section title={t("customers.customerInformation")}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <VStack align="flex-start" spacing={3}>
            <InfoRow label={t("customers.table.fullName")} value={customer.fullName} />
            <InfoRow label={t("customers.table.phone")} value={<PhoneActions phone={customer.phone} />} />
            <InfoRow label={t("customers.secondaryPhone")} value={customer.secondaryPhone ? <PhoneActions phone={customer.secondaryPhone} /> : null} />
          </VStack>
          <VStack align="flex-start" spacing={3}>
            <InfoRow label={t("customers.city")} value={customer.city} />
            <InfoRow label={t("customers.address")} value={customer.address} />
            <InfoRow label={t("customers.notes")} value={customer.notes} />
          </VStack>
        </SimpleGrid>
      </Section>

      <Section title={t("customers.devices")} mt={8}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <Box p={4} borderRadius="lg" borderWidth="1px" borderColor="gray.200">
            <Text fontSize="sm" color="gray.500" mb={1}>{t("printers.title")}</Text>
            <Text fontSize="2xl" fontWeight="bold">{customer._count?.printers || 0}</Text>
            {(customer._count?.printers || 0) > 0 && (
              <Button
                size="sm"
                variant="link"
                colorScheme="brand"
                minH="40px"
                mt={1}
                onClick={() => navigate(`/printers?customerId=${customer.id}`)}
              >
                {t("printers.viewDetails")} →
              </Button>
            )}
          </Box>
          <Box p={4} borderRadius="lg" borderWidth="1px" borderColor="gray.200">
            <Text fontSize="sm" color="gray.500" mb={1}>{t("repairOrders.title")}</Text>
            <Text fontSize="2xl" fontWeight="bold">{customer._count?.repairOrders || 0}</Text>
          </Box>
        </SimpleGrid>
      </Section>
    </Box>
  );
}
