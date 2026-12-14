import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert, AlertIcon, Badge, Box, Button, Collapse, Flex, FormControl, FormLabel, HStack, Input,
  InputGroup, InputLeftElement, Spinner, Switch, Text, Textarea, VStack, Wrap, WrapItem,
  useColorModeValue, useDisclosure, useToast,
} from "@chakra-ui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiCheck, FiChevronDown, FiChevronUp, FiPhone, FiPlus, FiSearch, FiUser } from "react-icons/fi";
import { customerService, printerService, repairOrderService } from "../services";
import type { Customer, IntakeInput, Printer } from "../types";
import { BackButton, Section } from "../components/ui";
import { BOTTOM_NAV_SPACE } from "../components/BottomNav";
import { apiErrorMessage } from "../utils/apiError";

/**
 * Counter intake on one screen, phone first: find or create the customer, pick one of their
 * printers (or enter a new one), tap the problem, save. Customer, printer and order are saved
 * together by POST /repair-orders/intake.
 */

const PROBLEMS = ["paper", "jam", "faded", "dead", "error", "noise", "color"] as const;
const PRINTER_TYPES = ["Laser", "Inkjet"] as const;
// Orders in these states are finished: anything else means the printer is still in the shop
const CLOSED = ["DELIVERED", "CANCELLED", "ARCHIVED"];

const normalizePhone = (s: string) => s.replace(/[\s.-]/g, "");
const looksLikePhone = (s: string) => /^\+?\d{3,}$/.test(normalizePhone(s));

function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Big tappable choice used for brands, models, problems and printer types */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      size="md"
      borderRadius="full"
      variant={active ? "solid" : "outline"}
      colorScheme={active ? "brand" : "gray"}
      leftIcon={active ? <FiCheck /> : undefined}
      onClick={onClick}
      fontWeight="medium"
    >
      {children}
    </Button>
  );
}

function StepTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <HStack mb={3} spacing={2}>
      <Flex w={6} h={6} borderRadius="full" bg="brand.500" color="white" fontSize="sm" fontWeight="bold" align="center" justify="center">
        {n}
      </Flex>
      <Text fontWeight="bold" fontSize="lg">{children}</Text>
    </HStack>
  );
}

export function QuickIntakePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const cardBg = useColorModeValue("white", "gray.800");
  const selectedBg = useColorModeValue("brand.50", "gray.700");
  const barBg = useColorModeValue("white", "gray.900");
  const barBorder = useColorModeValue("gray.200", "gray.700");

  // ---- Customer ----
  const [query, setQuery] = useState("");
  const [byName, setByName] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounced(query.trim());

  const { data: matches = [], isFetching: searching } = useQuery({
    queryKey: ["intake-customer-search", debouncedQuery],
    queryFn: () => customerService.search(debouncedQuery),
    enabled: !customer && !isNewCustomer && debouncedQuery.length >= 2,
  });

  // A full phone number that matches exactly selects the customer without a tap
  useEffect(() => {
    if (customer || isNewCustomer || !looksLikePhone(debouncedQuery)) return;
    const exact = matches.find((c) => normalizePhone(c.phone) === normalizePhone(debouncedQuery));
    if (exact) setCustomer(exact);
  }, [matches, debouncedQuery, customer, isNewCustomer]);

  const startNewCustomer = () => {
    setIsNewCustomer(true);
    setNewPhone(looksLikePhone(query) ? normalizePhone(query) : "");
    setNewName(looksLikePhone(query) ? "" : query.trim());
    setTimeout(() => nameRef.current?.focus(), 50);
  };

  const resetCustomer = () => {
    setCustomer(null);
    setIsNewCustomer(false);
    setQuery("");
    setPrinterId(null);
    setNewPrinterOpen(false);
  };

  // ---- Printer ----
  const [printerId, setPrinterId] = useState<number | null>(null);
  const [newPrinterOpen, setNewPrinterOpen] = useState(false);
  const [brand, setBrand] = useState("");
  const [otherBrand, setOtherBrand] = useState(false);
  const [model, setModel] = useState("");
  const [serial, setSerial] = useState("");
  const [printerType, setPrinterType] = useState("");

  const { data: customerPrinters = [], isFetching: loadingPrinters } = useQuery({
    queryKey: ["intake-customer-printers", customer?.id],
    queryFn: async () => (await printerService.findAll({ customerId: customer!.id, limit: 50, sortBy: "createdAt", sortOrder: "desc" })).printers,
    enabled: !!customer,
  });

  const { data: catalog = [] } = useQuery({
    queryKey: ["printer-catalog"],
    queryFn: () => printerService.catalog(),
    staleTime: 10 * 60 * 1000,
  });

  // A customer without printers (or a new one) goes straight to the new-printer form
  const showNewPrinter = isNewCustomer || newPrinterOpen || (!!customer && !loadingPrinters && customerPrinters.length === 0);

  const modelSuggestions = useMemo(() => {
    const models = catalog.find((c) => c.brand.toLowerCase() === brand.toLowerCase())?.models ?? [];
    const q = model.trim().toLowerCase();
    return (q ? models.filter((m) => m.toLowerCase().includes(q) && m.toLowerCase() !== q) : models).slice(0, 6);
  }, [catalog, brand, model]);

  // ---- Problem ----
  const [problems, setProblems] = useState<string[]>([]);
  const [problemText, setProblemText] = useState("");
  const [cartridge, setCartridge] = useState(false);
  const more = useDisclosure();
  const [notes, setNotes] = useState("");
  const [technicianNotes, setTechnicianNotes] = useState("");

  const toggleProblem = (label: string) =>
    setProblems((prev) => (prev.includes(label) ? prev.filter((p) => p !== label) : [...prev, label]));

  // ---- Coming from a printer page: customer and printer already chosen ----
  useEffect(() => {
    const state = location.state as { preselectedCustomerId?: number; preselectedPrinterId?: number } | null;
    if (state?.preselectedCustomerId) {
      customerService.findById(state.preselectedCustomerId).then(setCustomer).catch(() => {});
    }
    if (state?.preselectedPrinterId) setPrinterId(state.preselectedPrinterId);
  }, [location.state]);

  // ---- Save ----
  const [error, setError] = useState<string | null>(null);
  const customerReady = !!customer || (isNewCustomer && newName.trim().length >= 2 && newPhone.trim().length > 0);
  const printerReady = showNewPrinter ? !!brand.trim() && !!model.trim() : printerId !== null;
  const canSave = customerReady && printerReady;

  const save = useMutation({
    mutationFn: () => {
      const input: IntakeInput = {
        customerProblem: [...problems, problemText.trim()].filter(Boolean).join("، ") || undefined,
        cartridgeReceived: cartridge,
        notes: notes.trim() || undefined,
        technicianNotes: technicianNotes.trim() || undefined,
      };
      if (customer) input.customerId = customer.id;
      else input.newCustomer = { fullName: newName.trim(), phone: normalizePhone(newPhone) };
      if (showNewPrinter) {
        input.newPrinter = {
          brand: brand.trim(),
          model: model.trim(),
          serialNumber: serial.trim() || undefined,
          printerType: printerType || undefined,
        };
      } else {
        input.printerId = printerId!;
      }
      return repairOrderService.intake(input);
    },
    onSuccess: (order) => {
      toast({ status: "success", title: t("intake.saved", { number: order.orderNumber }), duration: 3000 });
      navigate(`/repair-orders/${order.id}`);
    },
    onError: (err) => setError(apiErrorMessage(err, t) ?? t("apiErrors.generic")),
  });

  return (
    <Box maxW="640px" mx="auto" pb={4}>
      <BackButton label={t("repairOrderForm.backToOrders")} onClick={() => navigate("/repair-orders")} />
      <Text fontSize="2xl" fontWeight="bold" mb={4}>{t("intake.title")}</Text>

      <VStack spacing={4} align="stretch">
        {/* 1. Customer */}
        <Section>
          <StepTitle n={1}>{t("intake.customer")}</StepTitle>

          {customer ? (
            <Flex align="center" justify="space-between" p={3} borderRadius="md" bg={selectedBg} borderWidth="1px" borderColor="brand.500">
              <Box minW={0}>
                <Text fontWeight="bold" noOfLines={1}>{customer.fullName}</Text>
                <Text fontSize="sm" color="gray.500" dir="ltr" textAlign="start">{customer.phone}</Text>
              </Box>
              <Button size="sm" variant="ghost" onClick={resetCustomer}>{t("repairOrderForm.change")}</Button>
            </Flex>
          ) : isNewCustomer ? (
            <VStack spacing={3} align="stretch">
              <Badge alignSelf="flex-start" colorScheme="green">{t("intake.newCustomer")}</Badge>
              <FormControl isRequired>
                <FormLabel>{t("customerForm.fullNameLabel")}</FormLabel>
                <Input ref={nameRef} size="lg" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t("customerForm.fullNamePlaceholder")} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel>{t("customerForm.phoneLabel")}</FormLabel>
                <Input size="lg" type="tel" inputMode="tel" dir="ltr" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="0550 00 00 00" />
              </FormControl>
              <Button size="sm" variant="ghost" alignSelf="flex-start" onClick={() => setIsNewCustomer(false)}>{t("intake.backToSearch")}</Button>
            </VStack>
          ) : (
            <VStack spacing={2} align="stretch">
              <InputGroup size="lg">
                <InputLeftElement pointerEvents="none">{byName ? <FiUser /> : <FiPhone />}</InputLeftElement>
                <Input
                  autoFocus
                  type={byName ? "text" : "tel"}
                  inputMode={byName ? "text" : "tel"}
                  dir={byName ? undefined : "ltr"}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) setCustomer(matches[0]); }}
                  placeholder={byName ? t("intake.namePlaceholder") : t("intake.phonePlaceholder")}
                />
              </InputGroup>
              <Button size="sm" variant="link" minH="40px" alignSelf="flex-start" leftIcon={<FiSearch />} onClick={() => { setByName(!byName); setQuery(""); }}>
                {byName ? t("intake.searchByPhone") : t("intake.searchByName")}
              </Button>

              {searching && <Spinner size="sm" alignSelf="center" />}
              {matches.map((c) => (
                <Flex key={c.id} as="button" type="button" onClick={() => setCustomer(c)} align="center" justify="space-between"
                  p={3} borderRadius="md" borderWidth="1px" bg={cardBg} textAlign="start" _hover={{ borderColor: "brand.500" }}>
                  <Box minW={0}>
                    <Text fontWeight="medium" noOfLines={1}>{c.fullName}</Text>
                    <Text fontSize="sm" color="gray.500" dir="ltr" textAlign="start">{c.phone}{c.city ? ` · ${c.city}` : ""}</Text>
                  </Box>
                  <Text fontSize="xs" color="gray.500" flexShrink={0}>{t("intake.printersCount", { count: c._count?.printers ?? 0 })}</Text>
                </Flex>
              ))}
              {debouncedQuery.length >= 2 && !searching && (
                <Button size="lg" variant="outline" colorScheme="brand" leftIcon={<FiPlus />} onClick={startNewCustomer}>
                  {matches.length === 0 ? t("intake.notFoundNew") : t("intake.newCustomer")}
                </Button>
              )}
            </VStack>
          )}
        </Section>

        {/* 2. Printer */}
        {(customer || isNewCustomer) && (
          <Section>
            <StepTitle n={2}>{t("intake.printer")}</StepTitle>

            {customer && loadingPrinters && <Spinner size="sm" />}

            {customer && !showNewPrinter && (
              <VStack spacing={2} align="stretch">
                {customerPrinters.map((p: Printer) => {
                  const last = p.repairOrders?.[0];
                  const inShop = last && !CLOSED.includes(last.status);
                  const active = printerId === p.id;
                  return (
                    <Flex key={p.id} as="button" type="button" onClick={() => setPrinterId(p.id)} align="center" gap={3}
                      p={3} borderRadius="md" borderWidth={active ? "2px" : "1px"} borderColor={active ? "brand.500" : undefined}
                      bg={active ? selectedBg : cardBg} textAlign="start">
                      <Box flex={1} minW={0}>
                        <Text fontWeight="bold" noOfLines={1}>{p.brand} {p.model}</Text>
                        <Text fontSize="sm" color="gray.500" noOfLines={1}>
                          {p.serialNumber ? `SN ${p.serialNumber}` : t("intake.noSerial")}
                          {last ? ` · ${t("printers.lastRepair")}: ${new Date(last.receivedAt).toLocaleDateString()}` : ""}
                        </Text>
                        {inShop && <Badge mt={1} colorScheme="orange">{t("intake.inShop")}</Badge>}
                      </Box>
                      {active && <FiCheck />}
                    </Flex>
                  );
                })}
                <Button size="lg" variant="outline" colorScheme="brand" leftIcon={<FiPlus />} onClick={() => { setNewPrinterOpen(true); setPrinterId(null); }}>
                  {t("intake.newPrinter")}
                </Button>
              </VStack>
            )}

            {showNewPrinter && (
              <VStack spacing={4} align="stretch">
                <FormControl isRequired>
                  <FormLabel>{t("repairOrderForm.brandLabel")}</FormLabel>
                  <Wrap spacing={2}>
                    {catalog.map((c) => (
                      <WrapItem key={c.brand}>
                        <Chip active={!otherBrand && brand === c.brand} onClick={() => { setOtherBrand(false); setBrand(c.brand); setModel(""); }}>{c.brand}</Chip>
                      </WrapItem>
                    ))}
                    <WrapItem>
                      <Chip active={otherBrand || catalog.length === 0} onClick={() => { setOtherBrand(true); setBrand(""); setModel(""); }}>{t("intake.otherBrand")}</Chip>
                    </WrapItem>
                  </Wrap>
                  {(otherBrand || catalog.length === 0) && (
                    <Input mt={2} size="lg" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={t("repairOrderForm.brandPlaceholder")} autoFocus />
                  )}
                </FormControl>

                {brand && (
                  <FormControl isRequired>
                    <FormLabel>{t("repairOrderForm.modelLabel")}</FormLabel>
                    <Input size="lg" dir="ltr" value={model} onChange={(e) => setModel(e.target.value)} placeholder={t("repairOrderForm.modelPlaceholder")} />
                    {modelSuggestions.length > 0 && (
                      <Wrap spacing={2} mt={2}>
                        {modelSuggestions.map((m) => (
                          <WrapItem key={m}><Chip active={false} onClick={() => setModel(m)}>{m}</Chip></WrapItem>
                        ))}
                      </Wrap>
                    )}
                  </FormControl>
                )}

                <FormControl>
                  <FormLabel>{t("repairOrderForm.printerTypeLabel")}</FormLabel>
                  <HStack spacing={2}>
                    {PRINTER_TYPES.map((pt) => (
                      <Chip key={pt} active={printerType === pt} onClick={() => setPrinterType(printerType === pt ? "" : pt)}>{t(`intake.type.${pt}`)}</Chip>
                    ))}
                  </HStack>
                </FormControl>

                <FormControl>
                  <FormLabel>{t("repairOrderForm.serialNumberLabel")}</FormLabel>
                  <Input size="lg" dir="ltr" value={serial} onChange={(e) => setSerial(e.target.value)} placeholder={t("intake.optional")} />
                </FormControl>

                {customer && customerPrinters.length > 0 && (
                  <Button size="sm" variant="ghost" alignSelf="flex-start" onClick={() => setNewPrinterOpen(false)}>{t("intake.backToPrinters")}</Button>
                )}
              </VStack>
            )}
          </Section>
        )}

        {/* 3. Problem */}
        {(customer || isNewCustomer) && (
          <Section>
            <StepTitle n={3}>{t("intake.problem")}</StepTitle>
            <Wrap spacing={2} mb={3}>
              {PROBLEMS.map((key) => {
                const label = t(`intake.problems.${key}`);
                return (
                  <WrapItem key={key}>
                    <Chip active={problems.includes(label)} onClick={() => toggleProblem(label)}>{label}</Chip>
                  </WrapItem>
                );
              })}
            </Wrap>
            <Textarea value={problemText} onChange={(e) => setProblemText(e.target.value)} placeholder={t("intake.problemDetails")} rows={2} size="lg" />

            <Flex as="label" align="center" justify="space-between" mt={4} p={3} borderRadius="md" borderWidth="1px" cursor="pointer">
              <Text fontWeight="medium">{t("intake.cartridge")}</Text>
              <Switch size="lg" colorScheme="brand" isChecked={cartridge} onChange={(e) => setCartridge(e.target.checked)} />
            </Flex>

            <Button mt={3} size="sm" variant="ghost" rightIcon={more.isOpen ? <FiChevronUp /> : <FiChevronDown />} onClick={more.onToggle}>
              {t("intake.moreDetails")}
            </Button>
            <Collapse in={more.isOpen} animateOpacity>
              <VStack spacing={3} align="stretch" mt={2}>
                <FormControl>
                  <FormLabel fontSize="sm">{t("repairOrderForm.notesLabel")}</FormLabel>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">{t("repairOrderForm.technicianNotesLabel")}</FormLabel>
                  <Textarea value={technicianNotes} onChange={(e) => setTechnicianNotes(e.target.value)} rows={2} />
                </FormControl>
              </VStack>
            </Collapse>
          </Section>
        )}
      </VStack>

      {/* Save: always reachable at the bottom of the screen on phones */}
      <Box position="sticky" bottom={BOTTOM_NAV_SPACE} mt={4} mx={{ base: -4, md: 0 }} px={{ base: 4, md: 0 }} py={3}
        bg={barBg} borderTopWidth={{ base: "1px", md: 0 }} borderColor={barBorder} zIndex="sticky">
        {error && <Alert status="error" borderRadius="md" mb={3} fontSize="sm"><AlertIcon />{error}</Alert>}
        <Button w="full" size="lg" colorScheme="brand" isDisabled={!canSave} isLoading={save.isPending}
          onClick={() => { setError(null); save.mutate(); }}>
          {t("intake.save")}
        </Button>
      </Box>
    </Box>
  );
}
