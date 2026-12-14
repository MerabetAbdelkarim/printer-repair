import { Box, Text, VStack, SimpleGrid, HStack, Flex, Icon, Spinner, Badge, useColorModeValue } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { customerService, printerService } from "../services";
import { Customer } from "../types";
import { useTranslation } from "react-i18next";
import { LoadingState, ErrorState, Section, InfoRow, BackButton } from "../components/ui";
import { PhoneActions } from "../components/PhoneActions";

export function CustomerDetailsPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const rowHover = useColorModeValue("gray.50", "whiteAlpha.100");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.500", "gray.400");
  const Chevron = i18n.dir() === "rtl" ? FiChevronLeft : FiChevronRight;

  const { data: customer, isLoading, isError, error } = useQuery<Customer>({
    queryKey: ["customer", id],
    queryFn: () => customerService.findById(Number(id)),
    enabled: !!id,
  });

  const printerCount = customer?._count?.printers || 0;
  const { data: printers, isPending: printersPending } = useQuery({
    queryKey: ["printers", { customerId: Number(id) }],
    queryFn: () => printerService.findAll({ customerId: Number(id), limit: 50, sortBy: "createdAt", sortOrder: "desc" }),
    enabled: !!id && printerCount > 0,
  });

  if (isLoading) return <LoadingState />;

  if (isError || !customer) {
    return <ErrorState message={error instanceof Error ? error.message : t("customers.notFound")} />;
  }

  // Optional fields are shown only when filled in, instead of a column of "-"
  const optional = [
    { label: t("customers.secondaryPhone"), value: customer.secondaryPhone ? <PhoneActions phone={customer.secondaryPhone} /> : null },
    { label: t("customers.city"), value: customer.city },
    { label: t("customers.address"), value: customer.address },
    { label: t("customers.notes"), value: customer.notes },
  ].filter((f) => f.value);

  return (
    <Box>
      <BackButton to="/customers" label={t("customers.backToList")} />

      <Section title={t("customers.customerInformation")}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={{ base: 3, md: 6 }}>
          <VStack align="flex-start" spacing={3}>
            <InfoRow label={t("customers.table.fullName")} value={customer.fullName} />
            <InfoRow label={t("customers.table.phone")} value={<PhoneActions phone={customer.phone} />} />
          </VStack>
          {optional.length > 0 && (
            <VStack align="flex-start" spacing={3}>
              {optional.map((f) => <InfoRow key={f.label} label={f.label} value={f.value} />)}
            </VStack>
          )}
        </SimpleGrid>
      </Section>

      <Section title={t("customers.devices")} mt={{ base: 4, md: 8 }}>
        <HStack spacing={2} mb={3} flexWrap="wrap">
          <Badge colorScheme="brand" fontSize="sm" px={2} py={0.5}>{t("printers.title")}: {printerCount}</Badge>
          <Badge colorScheme="gray" fontSize="sm" px={2} py={0.5}>{t("repairOrders.title")}: {customer._count?.repairOrders || 0}</Badge>
        </HStack>

        {printerCount === 0 ? (
          <Text fontSize="sm" color={muted}>{t("printers.noPrinters")}</Text>
        ) : printersPending ? (
          <Spinner size="sm" />
        ) : (
          <VStack align="stretch" spacing={0} borderWidth="1px" borderColor={borderColor} borderRadius="lg" overflow="hidden">
            {(printers?.printers ?? []).map((p, i) => (
              <Flex
                key={p.id}
                as="button"
                type="button"
                onClick={() => navigate(`/printers/${p.id}`)}
                align="center"
                gap={3}
                px={4}
                minH="56px"
                py={2}
                textAlign="start"
                borderTopWidth={i === 0 ? 0 : "1px"}
                borderColor={borderColor}
                _hover={{ bg: rowHover }}
              >
                <Box flex={1} minW={0}>
                  <Text fontWeight="semibold" fontSize="sm">{p.brand} {p.model}</Text>
                  {p.serialNumber && (
                    <Text fontSize="xs" color={muted} dir="ltr" textAlign="start">{p.serialNumber}</Text>
                  )}
                </Box>
                {p._count && (
                  <Text fontSize="xs" color={muted} whiteSpace="nowrap">
                    {t("repairOrders.title")}: {p._count.repairOrders}
                  </Text>
                )}
                <Icon as={Chevron} color={muted} flexShrink={0} />
              </Flex>
            ))}
          </VStack>
        )}
      </Section>
    </Box>
  );
}
