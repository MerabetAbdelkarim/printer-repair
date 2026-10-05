import { useState, useEffect } from "react";
import {
  Box, Button, Text, VStack, HStack,
  FormControl, FormLabel, Input, Textarea,
  Alert, AlertIcon,
  Step, StepIndicator, StepStatus, StepNumber, StepTitle, Stepper, useSteps,
  Table, Thead, Tbody, Tr, Th, Td,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter,
  SimpleGrid, IconButton,
} from "@chakra-ui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiPlus, FiCheck } from "react-icons/fi";
import { customerService, repairOrderService, printerService } from "../services";
import { Customer, Printer, CreatePrinterInput } from "../types";
import { PrinterSearchStep } from "../components/PrinterSearchStep";
import { BackButton, InfoRow, Section } from "../components/ui";
import { apiErrorMessage } from "../utils/apiError";

const steps = ["customer", "printer", "problem", "review"] as const;

export function CreateRepairOrderPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeStep, setActiveStep } = useSteps({ index: 0, count: steps.length });
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [quickFormOpen, setQuickFormOpen] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");

  const [selectedPrinter, setSelectedPrinter] = useState<Printer | null>(null);
  const [searchMode, setSearchMode] = useState<"search" | "create">("search");
  const [printerCreateData, setPrinterCreateData] = useState<CreatePrinterInput>({
    customerId: 0, brand: "", model: "", serialNumber: "", printerType: "", color: "",
  });

  const [customerProblem, setCustomerProblem] = useState("");
  const [technicianNotes, setTechnicianNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [partsReplaced, setPartsReplaced] = useState("");
  const [notes, setNotes] = useState("");

  const { data: customersData, isFetching: isSearching } = useQuery({
    queryKey: ["customers-search", searchQuery],
    queryFn: () => customerService.findAll({
      q: searchQuery || undefined, limit: 10, sortBy: "createdAt", sortOrder: "desc",
    }),
    enabled: searchQuery.length > 0 || !selectedCustomer,
  });

  const createPrinterMutation = useMutation({
    mutationFn: () => printerService.create({ ...printerCreateData, customerId: selectedCustomer!.id }),
    onSuccess: (data) => {
      setSelectedPrinter(data);
      setSearchMode("search");
    },
    onError: (err: any) => setError(apiErrorMessage(err, t) || t("repairOrderForm.createPrinterError")),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedPrinter) throw new Error("No printer selected");
      return repairOrderService.create({
        customerId: selectedCustomer!.id,
        printerId: selectedPrinter.id,
        customerProblem: customerProblem || undefined,
        technicianNotes: technicianNotes || undefined,
        diagnosis: diagnosis || undefined,
        partsReplaced: partsReplaced || undefined,
        notes: notes || undefined,
      });
    },
    onSuccess: (data) => navigate(`/repair-orders/${data.id}`),
    onError: (err: Error) => setCreateError(err.message),
  });

  useEffect(() => {
    const state = location.state as any;
    if (state?.preselectedCustomerId) {
      customerService.findById(state.preselectedCustomerId).then(setSelectedCustomer).catch(() => {});
    }
    if (state?.preselectedPrinterId) {
      printerService.findById(state.preselectedPrinterId).then((p) => {
        const printerObj: Printer = {
          id: p.id, customerId: p.customerId,
          brand: p.brand, model: p.model, serialNumber: p.serialNumber,
          printerType: p.printerType, color: p.color,
          createdAt: p.createdAt, updatedAt: p.updatedAt,
          customer: p.customer,
          _count: { repairOrders: p.repairOrders?.length || 0 },
          repairOrders: p.repairOrders?.map(r => ({ receivedAt: r.receivedAt, status: r.status })) || [],
        };
        setSelectedPrinter(printerObj);
      }).catch(() => {});
    }
  }, [location.state]);

  const handleQuickCreateCustomer = async () => {
    if (!quickName || !quickPhone) return;
    try {
      const customer = await customerService.create({ fullName: quickName, phone: quickPhone });
      setSelectedCustomer(customer);
      setQuickName(""); setQuickPhone(""); setQuickFormOpen(false);
    } catch (err: any) {
      setError(apiErrorMessage(err, t) || t("repairOrderForm.createCustomerError"));
    }
  };

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setPrinterCreateData((prev) => ({ ...prev, customerId: customer.id }));
  };

  const handleNext = async () => {
    if (activeStep === 1 && searchMode === "create") {
      const { brand, model } = printerCreateData;
      if (!brand || !model) { setError(t("printers.requiredFields")); return; }
      try { setError(null); await createPrinterMutation.mutateAsync(); } catch { return; }
    }
    if (activeStep < steps.length - 1) setActiveStep(activeStep + 1);
  };

  const handleBack = () => {
    if (activeStep > 0) {
      if (activeStep === 1 && searchMode === "create") { setSearchMode("search"); return; }
      setActiveStep(activeStep - 1);
    }
  };

  const isStepValid = () => {
    if (activeStep === 0) return !!selectedCustomer;
    if (activeStep === 1) {
      if (searchMode === "search") return !!selectedPrinter;
      return !!printerCreateData.brand && !!printerCreateData.model;
    }
    return true;
  };

  const renderStep = () => {
    switch (steps[activeStep]) {
      case "customer":
        return (
          <VStack spacing={4} align="stretch">
            <Text fontSize="lg" fontWeight="bold">{t("repairOrderForm.selectCustomer")}</Text>

            {selectedCustomer ? (
              <Section p={4} borderWidth="1px" borderColor="brand.500" bg="brand.50">
                <HStack justify="space-between">
                  <Box>
                    <Text fontWeight="bold">{selectedCustomer.fullName}</Text>
                    <Text fontSize="sm" color="gray.500">{selectedCustomer.phone}</Text>
                    {selectedCustomer.city && <Text fontSize="sm" color="gray.500">{selectedCustomer.city}</Text>}
                  </Box>
                  <Button size="sm" variant="ghost" onClick={() => { setSelectedCustomer(null); setSelectedPrinter(null); }}>
                    {t("repairOrderForm.change")}
                  </Button>
                </HStack>
              </Section>
            ) : (
              <Section p={4}>
                <HStack mb={4}>
                  <Input minW={0} placeholder={t("repairOrderForm.searchCustomerPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  <Button flexShrink={0} leftIcon={<FiPlus />} colorScheme="brand" onClick={() => setQuickFormOpen(true)}>
                    {t("repairOrderForm.quickAdd")}
                  </Button>
                </HStack>

                {customersData?.customers && customersData.customers.length > 0 && (
                  <Box overflowX="auto">
                  <Table variant="simple" size="sm">
                    <Thead>
                      <Tr>
                        <Th>{t("customers.table.fullName")}</Th>
                        <Th>{t("customers.table.phone")}</Th>
                        <Th>{t("customers.table.city")}</Th>
                        <Th></Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {customersData.customers.map((customer) => (
                        <Tr key={customer.id} cursor="pointer" _hover={{ bg: "gray.50" }} onClick={() => handleSelectCustomer(customer)}>
                          <Td>{customer.fullName}</Td>
                          <Td>{customer.phone}</Td>
                          <Td>{customer.city || "-"}</Td>
                          <Td>
                            <IconButton aria-label="Select" icon={<FiCheck />} size="sm" colorScheme="brand" variant="ghost"
                              onClick={(e) => { e.stopPropagation(); handleSelectCustomer(customer); }}
                            />
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                  </Box>
                )}

                {searchQuery && !isSearching && customersData?.customers?.length === 0 && (
                  <Text fontSize="sm" color="gray.500" textAlign="center" py={4}>{t("repairOrderForm.noCustomersFound")}</Text>
                )}
              </Section>
            )}

            <Modal isOpen={quickFormOpen} onClose={() => setQuickFormOpen(false)}>
              <ModalOverlay />
              <ModalContent>
                <ModalHeader>{t("repairOrderForm.quickAddTitle")}</ModalHeader>
                <ModalBody>
                  <VStack spacing={4}>
                    {error && <Alert status="error" borderRadius="md" fontSize="sm"><AlertIcon />{error}</Alert>}
                    <FormControl isRequired>
                      <FormLabel>{t("customerForm.fullNameLabel")}</FormLabel>
                      <Input value={quickName} onChange={(e) => setQuickName(e.target.value)} placeholder={t("customerForm.fullNamePlaceholder")} />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>{t("customerForm.phoneLabel")}</FormLabel>
                      <Input value={quickPhone} onChange={(e) => setQuickPhone(e.target.value)} placeholder={t("customerForm.phonePlaceholder")} />
                    </FormControl>
                  </VStack>
                </ModalBody>
                <ModalFooter>
                  <Button variant="ghost" mr={3} onClick={() => setQuickFormOpen(false)}>{t("customerForm.cancel")}</Button>
                  <Button colorScheme="brand" onClick={handleQuickCreateCustomer} isDisabled={!quickName || !quickPhone}>{t("customerForm.create")}</Button>
                </ModalFooter>
              </ModalContent>
            </Modal>
          </VStack>
        );

      case "printer":
        return (
          <PrinterSearchStep
            selectedPrinter={selectedPrinter}
            onSelectPrinter={(p) => { setSelectedPrinter(p); setError(null); }}
            customerId={selectedCustomer?.id}
            searchMode={searchMode}
            setSearchMode={setSearchMode}
            printerCreateData={printerCreateData}
            setPrinterCreateData={setPrinterCreateData}
          />
        );

      case "problem":
        return (
          <VStack spacing={4} align="stretch">
            <Text fontSize="lg" fontWeight="bold">{t("repairOrderForm.repairDetails")}</Text>
            <Section>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                <FormControl>
                  <FormLabel fontSize="sm">{t("repairOrderForm.diagnosisLabel")}</FormLabel>
                  <Textarea value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder={t("repairOrderForm.diagnosisPlaceholder")} rows={3} size="sm" />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">{t("repairOrderForm.partsReplacedLabel")}</FormLabel>
                  <Textarea value={partsReplaced} onChange={(e) => setPartsReplaced(e.target.value)} placeholder={t("repairOrderForm.partsReplacedPlaceholder")} rows={3} size="sm" />
                </FormControl>
              </SimpleGrid>
              <FormControl mt={4}>
                <FormLabel fontSize="sm">{t("repairOrderForm.customerProblemLabel")}</FormLabel>
                <Textarea value={customerProblem} onChange={(e) => setCustomerProblem(e.target.value)} placeholder={t("repairOrderForm.customerProblemPlaceholder")} rows={3} />
              </FormControl>
              <FormControl mt={4}>
                <FormLabel fontSize="sm">{t("repairOrderForm.technicianNotesLabel")}</FormLabel>
                <Textarea value={technicianNotes} onChange={(e) => setTechnicianNotes(e.target.value)} placeholder={t("repairOrderForm.technicianNotesPlaceholder")} rows={2} />
              </FormControl>
              <FormControl mt={4}>
                <FormLabel fontSize="sm">{t("repairOrderForm.notesLabel")}</FormLabel>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("repairOrderForm.notesPlaceholder")} rows={2} />
              </FormControl>
            </Section>
          </VStack>
        );

      case "review":
        return (
          <VStack spacing={6} align="stretch">
            <Text fontSize="lg" fontWeight="bold">{t("repairOrderForm.reviewTitle")}</Text>
            <Section>
              <Text fontWeight="bold" mb={2}>{t("repairOrderForm.customerInfo")}</Text>
              {selectedCustomer && <><Text>{selectedCustomer.fullName}</Text><Text fontSize="sm" color="gray.500">{selectedCustomer.phone}</Text></>}
            </Section>
            {selectedPrinter && (
              <Section>
                <Text fontWeight="bold" mb={2}>{t("repairOrders.printerInfo")}</Text>
                <SimpleGrid columns={2} spacing={2} fontSize="sm">
                  <InfoRow label={t("repairOrderForm.brandLabel")} value={selectedPrinter.brand} />
                  <InfoRow label={t("repairOrderForm.modelLabel")} value={selectedPrinter.model} />
                  {selectedPrinter.serialNumber && <InfoRow label={t("repairOrderForm.serialNumberLabel")} value={selectedPrinter.serialNumber} />}
                </SimpleGrid>
              </Section>
            )}
            {(customerProblem || diagnosis || partsReplaced) && (
              <Section>
                <Text fontWeight="bold" mb={2}>{t("repairOrderForm.repairDetails")}</Text>
                <SimpleGrid columns={2} spacing={2} fontSize="sm">
                  {customerProblem && <InfoRow label={t("repairOrderForm.customerProblemLabel")} value={customerProblem} />}
                  {diagnosis && <InfoRow label={t("repairOrderForm.diagnosisLabel")} value={diagnosis} />}
                  {partsReplaced && <InfoRow label={t("repairOrderForm.partsReplacedLabel")} value={partsReplaced} />}
                </SimpleGrid>
              </Section>
            )}
            {notes && (
              <Section>
                <Text fontWeight="bold" mb={2}>{t("repairOrderForm.notesLabel")}</Text>
                <Text fontSize="sm">{notes}</Text>
              </Section>
            )}
          </VStack>
        );
    }
  };

  return (
    <Box>
      <BackButton label={t("repairOrderForm.backToOrders")} onClick={() => navigate("/repair-orders")} />

      <Section>
        <Stepper index={activeStep} mb={{ base: 3, md: 8 }}>
          {steps.map((step, index) => (
            <Step key={step}>
              <StepIndicator>
                <StepStatus complete={<StepNumber />} incomplete={<StepNumber />} active={<StepNumber />} />
              </StepIndicator>
              {/* Four titles do not fit a phone: numbers only there, current title shown below */}
              <StepTitle display={{ base: "none", md: "block" }}>{t(`repairOrderForm.step${index + 1}` as any)}</StepTitle>
            </Step>
          ))}
        </Stepper>
        <Text display={{ base: "block", md: "none" }} fontWeight="bold" mb={6}>
          {t(`repairOrderForm.step${activeStep + 1}` as any)}
        </Text>

        {(error || createError) && (
          <Alert status="error" borderRadius="md" mb={4}><AlertIcon />{error || createError}</Alert>
        )}

        {renderStep()}

        <HStack justify="space-between" mt={8}>
          <Button variant="ghost" onClick={activeStep === 0 ? () => navigate("/repair-orders") : handleBack}>
            {activeStep === 0 ? t("repairOrderForm.cancel") : t("repairOrderForm.back")}
          </Button>
          {activeStep < steps.length - 1 ? (
            <Button colorScheme="brand" onClick={handleNext} isDisabled={!isStepValid()}>
              {t("repairOrderForm.next")}
            </Button>
          ) : (
            <Button colorScheme="brand" isLoading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              {t("repairOrderForm.save")}
            </Button>
          )}
        </HStack>
      </Section>
    </Box>
  );
}
