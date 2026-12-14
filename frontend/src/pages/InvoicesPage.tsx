import { useState } from "react";
import {
  Box, Button, HStack, VStack, Text, Badge,
  Input, Select, IconButton, Divider, Textarea,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalCloseButton,
  ModalFooter, FormControl, FormLabel, NumberInput, NumberInputField, useDisclosure, useToast,
} from "@chakra-ui/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FiPlus, FiTrash2, FiEye, FiPrinter } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { invoiceService } from "../services/invoiceService";
import { customerService } from "../services/customerService";
import { useTranslation } from "react-i18next";
import { PageHeader, Section, ConfirmDialog } from "../components/ui";
import type { CreateInvoiceInput, Invoice } from "../types";
import { DataTable, RowActions, type Column } from "../components/table";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { apiErrorMessage } from "../utils/apiError";

const statusColor: Record<string, string> = {
  DRAFT: "gray", SENT: "blue", PAID: "green", OVERDUE: "orange", CANCELLED: "red",
};

const toCents = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export function InvoicesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { isOpen: isDelOpen, onOpen: onDelOpen, onClose: onDelClose } = useDisclosure();
  const { isOpen: isCreateOpen, onOpen: onCreateOpen, onClose: onCreateClose } = useDisclosure();

  // create form state
  const [customerId, setCustomerId] = useState<number | "">("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [taxRate, setTaxRate] = useState(19);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{ description: string; quantity: number; unitPrice: number }[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);

  const { data, isPending, isFetching } = useQuery({
    queryKey: ["invoices", q, status, page],
    queryFn: () => invoiceService.findAll({ q: q || undefined, status: status || undefined, page, limit: 10, sortBy: "issueDate", sortOrder: "desc" }),
  });

  const columns: Column<Invoice>[] = [
    // Phones show two columns only: the customer sits under the number, the status under the total
    {
      key: "number",
      label: t("invoices.table.number"),
      render: (inv) => (
        <>
          <Text fontWeight="bold" fontSize="xs" whiteSpace="nowrap">{inv.invoiceNumber}</Text>
          <Text fontSize="sm" mt={1} display={{ base: "block", md: "none" }}>{inv.customer.fullName}</Text>
        </>
      ),
    },
    {
      key: "customer",
      label: t("invoices.table.customer"),
      hideOnMobile: true,
      render: (inv) => (
        <Text fontSize="xs">
          {inv.customer.fullName}{" "}
          {inv.customer.isInstitution && <Badge colorScheme="purple" fontSize="9px">{t("customers.institution")}</Badge>}
        </Text>
      ),
    },
    { key: "date", label: t("invoices.table.date"), hideOnMobile: true, render: (inv) => <Text fontSize="xs">{new Date(inv.issueDate).toLocaleDateString("en-GB")}</Text> },
    {
      key: "total",
      label: t("invoices.table.total"),
      render: (inv) => (
        <>
          <Text fontSize="xs" fontWeight="bold" whiteSpace="nowrap">
            {inv.total.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA
          </Text>
          <Badge mt={1} display={{ base: "inline-block", md: "none" }} colorScheme={statusColor[inv.status] || "gray"} fontSize="xs">
            {t(`invoices.status.${inv.status}`)}
          </Badge>
        </>
      ),
    },
    { key: "status", label: t("invoices.table.status"), hideOnMobile: true, render: (inv) => <Badge colorScheme={statusColor[inv.status] || "gray"} fontSize="xs">{t(`invoices.status.${inv.status}`)}</Badge> },
    {
      key: "actions",
      label: t("invoices.table.actions"),
      hideOnMobile: true,
      render: (inv) => (
        <RowActions
          actions={[
            { label: t("invoices.view"), icon: <FiEye />, onClick: () => navigate(`/invoices/${inv.id}`) },
            { label: t("invoices.print"), icon: <FiPrinter />, onClick: () => navigate(`/invoices/${inv.id}`) },
            // Only drafts can be deleted; an issued invoice is cancelled instead so its number stays unique
            ...(isAdmin && inv.status === "DRAFT"
              ? [{ label: t("invoices.delete"), icon: <FiTrash2 />, colorScheme: "red", onClick: () => { setDeleteId(inv.id); onDelOpen(); } }]
              : []),
          ]}
        />
      ),
    },
  ];

  const { data: customerResults } = useQuery({
    queryKey: ["customers-search", customerSearch],
    queryFn: () => customerService.search(customerSearch),
    enabled: customerSearch.length >= 2,
  });

  const createMut = useMutation({
    mutationFn: () => {
      const payload: CreateInvoiceInput = {
        customerId: customerId as number,
        dueDate: dueDate || undefined,
        taxRate,
        discount,
        notes: notes || undefined,
        items: items.filter((i) => i.description.trim()).map((i) => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice })),
      };
      return invoiceService.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      onCreateClose();
      setItems([{ description: "", quantity: 1, unitPrice: 0 }]);
      setCustomerId("");
      setNotes("");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => invoiceService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      onDelClose();
    },
    onError: (err: any) => toast({
      status: "error",
      title: apiErrorMessage(err, t) || t("invoices.deleteError"),
    }),
  });

  // Mirrors the server's calculation (backend invoiceService.calcTotals): lines and tax are rounded to cents
  const subtotal = items.reduce((s, i) => s + toCents(i.quantity * i.unitPrice), 0);
  const tax = toCents(subtotal * (taxRate / 100));
  const total = Math.max(0, toCents(subtotal + tax - discount));

  return (
    <Box>
      <PageHeader
        title={t("invoices.title")}
        subtitle={t("invoices.subtitle")}
        actions={
          isAdmin && (
            <Button leftIcon={<FiPlus />} colorScheme="brand" onClick={onCreateOpen}>
              {t("invoices.create")}
            </Button>
          )
        }
      />

      <Section>
        <HStack spacing={3} mb={4} flexWrap="wrap">
          <Input placeholder={t("invoices.searchPlaceholder")} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} maxW={{ base: "full", md: "300px" }} />
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} maxW={{ base: "full", md: "180px" }} placeholder={t("invoices.allStatuses")}>
            <option value="DRAFT">{t("invoices.status.DRAFT")}</option>
            <option value="SENT">{t("invoices.status.SENT")}</option>
            <option value="PAID">{t("invoices.status.PAID")}</option>
            <option value="OVERDUE">{t("invoices.status.OVERDUE")}</option>
            <option value="CANCELLED">{t("invoices.status.CANCELLED")}</option>
          </Select>
        </HStack>

        {/* The table is always shown, with its "no data" row when empty */}
        <DataTable<Invoice>
          columns={columns}
          data={data?.invoices ?? []}
          isLoading={isPending}
          isFetching={isFetching}
          onRowClick={(inv) => navigate(`/invoices/${inv.id}`)}
          rowKey={(inv) => inv.id}
          emptyMessage={t("invoices.noData")}
          pagination={data ? { page, totalPages: data.totalPages, total: data.total, limit: 10, onChange: setPage } : undefined}
        />
      </Section>

      <ConfirmDialog
        isOpen={isDelOpen}
        onClose={onDelClose}
        onConfirm={() => deleteId && deleteMut.mutate(deleteId)}
        title={t("invoices.deleteTitle")}
        body={t("invoices.deleteDraftConfirm")}
        isLoading={deleteMut.isPending}
      />

      <Modal isOpen={isCreateOpen} onClose={onCreateClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{t("invoices.createTitle")}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <FormControl isRequired>
                <FormLabel fontSize="sm">{t("invoices.customer")}</FormLabel>
                <Input placeholder={t("invoices.searchCustomer")} value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} size="sm" />
                {customerResults && customerResults.length > 0 && (
                  <Box borderWidth="1px" borderRadius="md" mt={1} maxH="120px" overflowY="auto">
                    {customerResults.map((c: any) => (
                      <Box key={c.id} p={2} _hover={{ bg: "gray.100" }} cursor="pointer" bg={customerId === c.id ? "blue.50" : undefined} onClick={() => { setCustomerId(c.id); setCustomerSearch(c.fullName); }}>
                        <Text fontSize="sm">{c.fullName} — {c.phone} {c.isInstitution && <Badge colorScheme="purple">{t("customers.institution")}</Badge>}</Text>
                      </Box>
                    ))}
                  </Box>
                )}
                {customerId && <Text fontSize="xs" color="green.500" mt={1}>{t("invoices.selected")}: {customerSearch}</Text>}
              </FormControl>

              <HStack spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm">{t("invoices.dueDate")}</FormLabel>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} size="sm" />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">{t("invoices.taxRate")} %</FormLabel>
                  <NumberInput value={taxRate} onChange={(_, v) => setTaxRate(v || 0)} min={0} max={100} size="sm"><NumberInputField /></NumberInput>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">{t("invoices.discount")}</FormLabel>
                  <NumberInput value={discount} onChange={(_, v) => setDiscount(v || 0)} min={0} size="sm"><NumberInputField /></NumberInput>
                </FormControl>
              </HStack>

              <Divider />
              <Text fontWeight="bold" fontSize="sm">{t("invoices.items")}</Text>
              {items.map((it, idx) => (
                <HStack key={idx} spacing={2}>
                  <Input placeholder={t("invoices.itemDesc")} value={it.description} onChange={(e) => { const n=[...items]; n[idx]!.description=e.target.value; setItems(n); }} size="sm" flex={2} />
                  <NumberInput value={it.quantity} onChange={(_, v) => { const n=[...items]; n[idx]!.quantity=v||1; setItems(n); }} min={1} size="sm" w="90px"><NumberInputField /></NumberInput>
                  <NumberInput value={it.unitPrice} onChange={(_, v) => { const n=[...items]; n[idx]!.unitPrice=v||0; setItems(n); }} min={0} size="sm" w="110px"><NumberInputField /></NumberInput>
                  <IconButton aria-label="remove" icon={<FiTrash2 />} size="xs" variant="ghost" colorScheme="red" onClick={() => setItems(items.filter((_, i) => i !== idx))} isDisabled={items.length===1} />
                </HStack>
              ))}
              <Button size="xs" variant="outline" leftIcon={<FiPlus />} onClick={() => setItems([...items, { description: "", quantity: 1, unitPrice: 0 }])}>{t("invoices.addItem")}</Button>

              <Box p={3} bg="gray.50" _dark={{ bg:"gray.700"} as any} borderRadius="md" fontSize="sm">
                <HStack justify="space-between"><Text>{t("invoices.subtotal")}</Text><Text>{subtotal.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA</Text></HStack>
                <HStack justify="space-between"><Text>{t("invoices.tax")} ({taxRate}%)</Text><Text>{tax.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA</Text></HStack>
                <HStack justify="space-between"><Text>{t("invoices.discount")}</Text><Text>-{discount.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA</Text></HStack>
                <Divider my={1} />
                <HStack justify="space-between" fontWeight="bold"><Text>{t("invoices.total")}</Text><Text>{total.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA</Text></HStack>
              </Box>

              <FormControl>
                <FormLabel fontSize="sm">{t("invoices.notes")}</FormLabel>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} size="sm" rows={2} />
              </FormControl>

              {(createMut.isError) && <Text color="red.500" fontSize="xs">{apiErrorMessage(createMut.error, t) || t("customerForm.generalError")}</Text>}
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={onCreateClose}>{t("customers.cancel")}</Button>
            <Button colorScheme="brand" ml={3} isLoading={createMut.isPending} onClick={() => createMut.mutate()} isDisabled={!customerId || items.every((i)=>!i.description.trim())}>{t("invoices.createBtn")}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
