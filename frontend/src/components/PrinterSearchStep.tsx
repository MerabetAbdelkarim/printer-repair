import { useState } from "react";
import {
  Box,
  Button,
  Text,
  VStack,
  HStack,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  FormControl,
  FormLabel,
  useColorMode,
  Spinner,
  Center,
  Tag,
  TagLabel,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FiSearch, FiCheck, FiPlus } from "react-icons/fi";
import { printerService } from "../services";
import { Printer, CreatePrinterInput } from "../types";

interface PrinterSearchStepProps {
  selectedPrinter: Printer | null;
  onSelectPrinter: (printer: Printer) => void;
  customerId: number | undefined;
  searchMode: "search" | "create";
  setSearchMode: (mode: "search" | "create") => void;
  printerCreateData: CreatePrinterInput;
  setPrinterCreateData: (data: CreatePrinterInput) => void;
}

export function PrinterSearchStep({
  selectedPrinter,
  onSelectPrinter,
  customerId,
  searchMode,
  setSearchMode,
  printerCreateData,
  setPrinterCreateData,
}: PrinterSearchStepProps) {
  const { t } = useTranslation();
  const { colorMode } = useColorMode();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSerial, setSearchSerial] = useState("");
  const [searchRepair, setSearchRepair] = useState("");
  const [activeSearch, setActiveSearch] = useState<"q" | "serial" | "repair">("q");

  const bgColor = colorMode === "dark" ? "gray.800" : "white";
  const borderColor = colorMode === "dark" ? "gray.700" : "gray.100";

  const { data: searchResults, isFetching: isSearching } = useQuery({
    queryKey: ["printer-search", activeSearch, searchQuery, searchSerial, searchRepair, customerId],
    queryFn: async () => {
      if (activeSearch === "serial" && searchSerial) {
        return printerService.search({ serialNumber: searchSerial });
      }
      if (activeSearch === "repair" && searchRepair) {
        return printerService.search({ repairNumber: searchRepair });
      }
      if (activeSearch === "q" && searchQuery) {
        return printerService.search({ q: searchQuery });
      }
      return [];
    },
    enabled:
      (activeSearch === "q" && searchQuery.length > 0) ||
      (activeSearch === "serial" && searchSerial.length > 0) ||
      (activeSearch === "repair" && searchRepair.length > 0),
  });

  const handleFieldChange = (field: string, value: string) => {
    setPrinterCreateData({ ...printerCreateData, [field]: value });
  };

  if (selectedPrinter) {
    return (
      <VStack spacing={4} align="stretch">
        <Text fontSize="lg" fontWeight="bold">
          {t("printers.selectedPrinter")}
        </Text>
        <Box
          p={4}
          borderRadius="lg"
          borderWidth="2px"
          borderColor="brand.500"
          bg={colorMode === "dark" ? "gray.700" : "brand.50"}
        >
          <HStack justify="space-between">
            <Box>
              <Text fontWeight="bold">{selectedPrinter.brand} {selectedPrinter.model}</Text>
              <Text fontSize="sm" color="gray.500">
                {t("repairOrderForm.serialNumberLabel")}: {selectedPrinter.serialNumber || "-"}
              </Text>
              <Text fontSize="sm" color="gray.500">
                {t("printers.repairCount")}: {selectedPrinter._count?.repairOrders || 0}
              </Text>
              {selectedPrinter.repairOrders && selectedPrinter.repairOrders.length > 0 && (
                <Text fontSize="sm" color="gray.500">
                  {t("printers.lastRepair")}: {selectedPrinter.repairOrders[0] ? new Date(selectedPrinter.repairOrders[0].receivedAt).toLocaleDateString() : "-"}
                </Text>
              )}
            </Box>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onSelectPrinter(null as any)}
            >
              {t("repairOrderForm.change")}
            </Button>
          </HStack>
        </Box>
      </VStack>
    );
  }

  return (
    <VStack spacing={4} align="stretch">
      <Text fontSize="lg" fontWeight="bold">
        {t("printers.searchOrCreate")}
      </Text>

      {searchMode === "search" && (
        <>
          <HStack spacing={2} mb={2}>
            <Button
              size="sm"
              variant={activeSearch === "q" ? "solid" : "outline"}
              colorScheme="brand"
              onClick={() => setActiveSearch("q")}
            >
              {t("printers.searchByName")}
            </Button>
            <Button
              size="sm"
              variant={activeSearch === "serial" ? "solid" : "outline"}
              colorScheme="brand"
              onClick={() => setActiveSearch("serial")}
            >
              {t("printers.searchBySerial")}
            </Button>
            <Button
              size="sm"
              variant={activeSearch === "repair" ? "solid" : "outline"}
              colorScheme="brand"
              onClick={() => setActiveSearch("repair")}
            >
              {t("printers.searchByRepair")}
            </Button>
          </HStack>

          {activeSearch === "q" && (
            <InputGroup>
              <InputLeftElement>
                <FiSearch />
              </InputLeftElement>
              <Input
                placeholder={t("printers.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>
          )}

          {activeSearch === "serial" && (
            <InputGroup>
              <InputLeftElement>
                <FiSearch />
              </InputLeftElement>
              <Input
                placeholder={t("printers.searchBySerialPlaceholder")}
                value={searchSerial}
                onChange={(e) => setSearchSerial(e.target.value)}
              />
            </InputGroup>
          )}

          {activeSearch === "repair" && (
            <InputGroup>
              <InputLeftElement>
                <FiSearch />
              </InputLeftElement>
              <Input
                placeholder={t("printers.searchByRepairPlaceholder")}
                value={searchRepair}
                onChange={(e) => setSearchRepair(e.target.value)}
              />
            </InputGroup>
          )}

          {isSearching && (
            <Center py={4}>
              <Spinner size="md" />
            </Center>
          )}

          {searchResults && searchResults.length > 0 && !isSearching && (
            <VStack spacing={2} align="stretch" maxH="300px" overflowY="auto">
              {searchResults.map((printer) => (
                <Box
                  key={printer.id}
                  p={3}
                  borderRadius="md"
                  borderWidth="1px"
                  borderColor={borderColor}
                  bg={bgColor}
                  cursor="pointer"
                  _hover={{ borderColor: "brand.500" }}
                  onClick={() => onSelectPrinter(printer)}
                >
                  <HStack justify="space-between">
                    <Box>
                      <Text fontWeight="bold" fontSize="sm">
                        {printer.brand} {printer.model}
                      </Text>
                      <HStack spacing={2} mt={1}>
                        {printer.serialNumber && (
                          <Tag size="sm" colorScheme="gray">
                            <TagLabel>SN: {printer.serialNumber}</TagLabel>
                          </Tag>
                        )}
                        <Tag size="sm" colorScheme="blue">
                          <TagLabel>{printer.customer.fullName}</TagLabel>
                        </Tag>
                      </HStack>
                      <HStack spacing={3} mt={1}>
                        <Text fontSize="xs" color="gray.500">
                          {t("printers.repairs")}: {printer._count?.repairOrders || 0}
                        </Text>
                        {printer.repairOrders && printer.repairOrders.length > 0 && (
                          <Text fontSize="xs" color="gray.500">
                            {t("printers.lastRepair")}: {printer.repairOrders[0] ? new Date(printer.repairOrders[0].receivedAt).toLocaleDateString() : "-"}
                          </Text>
                        )}
                      </HStack>
                    </Box>
                    <Button
                      size="sm"
                      colorScheme="brand"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPrinter(printer);
                      }}
                    >
                      <FiCheck />
                    </Button>
                  </HStack>
                </Box>
              ))}
            </VStack>
          )}

          {searchResults && searchResults.length === 0 && !isSearching && (
            <Box textAlign="center" py={4}>
              <Text fontSize="sm" color="gray.500" mb={2}>
                {t("printers.noPrintersFound")}
              </Text>
              <Button
                leftIcon={<FiPlus />}
                colorScheme="brand"
                size="sm"
                onClick={() => setSearchMode("create")}
              >
                {t("printers.createNew")}
              </Button>
            </Box>
          )}

          {!searchQuery && !searchSerial && !searchRepair && (
            <Box textAlign="center" py={4}>
              <Text fontSize="sm" color="gray.500">
                {t("printers.searchPrompt")}
              </Text>
              <Button
                leftIcon={<FiPlus />}
                colorScheme="brand"
                size="sm"
                mt={3}
                onClick={() => setSearchMode("create")}
              >
                {t("printers.createNew")}
              </Button>
            </Box>
          )}
        </>
      )}

      {searchMode === "create" && (
        <Box
          p={4}
          borderRadius="lg"
          borderWidth="1px"
          borderColor={borderColor}
          bg={bgColor}
        >
          <HStack mb={4} justify="space-between">
            <Text fontWeight="bold" fontSize="sm">
              {t("printers.newPrinterForm")}
            </Text>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setSearchMode("search")}
            >
              {t("printers.backToSearch")}
            </Button>
          </HStack>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <FormControl isRequired>
              <FormLabel fontSize="sm">{t("repairOrderForm.brandLabel")}</FormLabel>
              <Input
                size="sm"
                value={printerCreateData.brand}
                onChange={(e) => handleFieldChange("brand", e.target.value)}
                placeholder={t("repairOrderForm.brandPlaceholder")}
              />
            </FormControl>
            <FormControl isRequired>
              <FormLabel fontSize="sm">{t("repairOrderForm.modelLabel")}</FormLabel>
              <Input
                size="sm"
                value={printerCreateData.model}
                onChange={(e) => handleFieldChange("model", e.target.value)}
                placeholder={t("repairOrderForm.modelPlaceholder")}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">{t("repairOrderForm.serialNumberLabel")}</FormLabel>
              <Input
                size="sm"
                value={printerCreateData.serialNumber || ""}
                onChange={(e) => handleFieldChange("serialNumber", e.target.value)}
                placeholder={t("repairOrderForm.serialNumberPlaceholder")}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">{t("repairOrderForm.printerTypeLabel")}</FormLabel>
              <Input
                size="sm"
                value={printerCreateData.printerType || ""}
                onChange={(e) => handleFieldChange("printerType", e.target.value)}
                placeholder={t("repairOrderForm.printerTypePlaceholder")}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">{t("repairOrderForm.colorLabel")}</FormLabel>
              <Input
                size="sm"
                value={printerCreateData.color || ""}
                onChange={(e) => handleFieldChange("color", e.target.value)}
                placeholder={t("repairOrderForm.colorPlaceholder")}
              />
            </FormControl>
          </SimpleGrid>
        </Box>
      )}
    </VStack>
  );
}
