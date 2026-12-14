import { useState, useEffect } from "react";
import { Box, Text, HStack, Stack, Button, Table, Thead, Tbody, Tr, Th, Td, Flex, Spinner, Select, Badge, useToast, useMediaQuery } from "@chakra-ui/react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FiArrowRight, FiDownload } from "react-icons/fi";
import { invoiceService } from "../services/invoiceService";
import { useAuth } from "../hooks/useAuth";
import { Role, INVOICE_STATUS_TRANSITIONS } from "../types";
import { useTranslation } from "react-i18next";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { apiErrorMessage } from "../utils/apiError";

function numberToFrenchWords(n: number): string {
  if (n === 0) return "Zéro";
  const units = ["", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze", "Treize", "Quatorze", "Quinze", "Seize", "Dix-Sept", "Dix-Huit", "Dix-Neuf"];
  const tens = ["", "", "Vingt", "Trente", "Quarante", "Cinquante", "Soixante", "Soixante", "Quatre-Vingt", "Quatre-Vingt"];
  function under1000(num: number): string {
    let s = "";
    if (num >= 100) {
      const c = Math.floor(num / 100);
      s += (c === 1 ? "Cent" : units[c] + " Cent");
      num %= 100;
      if (num > 0) s += " ";
    }
    if (num >= 20) {
      if (num < 70) {
        const t = Math.floor(num / 10);
        const u = num % 10;
        s += tens[t];
        if (u === 1 && t !== 8) s += " et Un";
        else if (u > 0) s += " " + units[u];
      } else if (num < 80) {
        s += "Soixante";
        const r = num - 60;
        if (r === 1) s += " et Un";
        else if (r > 0) s += " " + (r < 20 ? units[r] : tens[Math.floor(r / 10)] + (r % 10 ? " " + units[r % 10] : ""));
      } else {
        const r = num - 80;
        s += "Quatre-Vingt";
        if (r > 0) s += " " + (r < 20 ? units[r] : tens[Math.floor(r / 10)] + (r % 10 ? " " + units[r % 10] : ""));
      }
    } else if (num > 0) {
      s += units[num];
    }
    return s.trim();
  }
  let res = "";
  const millions = Math.floor(n / 1_000_000);
  if (millions > 0) {
    res = (millions === 1 ? "Un Million" : under1000(millions) + " Millions");
    n %= 1_000_000;
    if (n === 0) return res;
    res += " ";
  }
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  if (thousands > 0) {
    if (thousands === 1) res += "Mille";
    else res += under1000(thousands) + " Mille";
    if (rest > 0) res += " " + under1000(rest);
  } else {
    res += under1000(rest);
  }
  return res;
}

function formatMoney(v: number): string {
  return v.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * A4 PDF from the rendered invoice, at full width with a 10 mm margin (most printers can't print the outer 4-6 mm).
 * A long invoice continues on more pages instead of shrinking: pages break only between item rows, every page
 * after the first repeats the table header, the totals/amount-in-words/signature block stays together on the
 * last page, and "Page x / n" is printed when there is more than one page.
 * The source marks its parts with data-pdf="thead" | "row" | "totals".
 */
function buildInvoicePdf(el: HTMLElement, canvas: HTMLCanvasElement): { pdf: jsPDF; previews: string[] } {
  const pdf = new jsPDF("p", "mm", "a4");
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const MARGIN = 10;
  const FOOTER = 6; // room for the page number, inside the margin box
  const boxW = pdfW - 2 * MARGIN;

  // Everything below is measured in canvas pixels
  const k = canvas.width / el.offsetWidth;
  const top0 = el.getBoundingClientRect().top;
  const y = (node: Element, edge: "top" | "bottom") => Math.round((node.getBoundingClientRect()[edge] - top0) * k);
  const mmToPx = canvas.width / boxW;

  // Phone preview: each page drawn as a whole A4 sheet (margins and page number included), so it looks like the PDF
  const previews: string[] = [];
  const addPreview = (content: HTMLCanvasElement, x: number, w: number, h: number, label: string | null) => {
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(pdfW * mmToPx);
    sheet.height = Math.round(pdfH * mmToPx);
    const ctx = sheet.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.drawImage(content, x * mmToPx, MARGIN * mmToPx, w * mmToPx, h * mmToPx);
    if (label) {
      ctx.fillStyle = "#5a5a5a";
      ctx.font = `${Math.round(2.8 * mmToPx)}px Helvetica, Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(label, (pdfW / 2) * mmToPx, (pdfH - MARGIN) * mmToPx);
    }
    previews.push(sheet.toDataURL("image/jpeg", 0.85));
  };

  const thead = el.querySelector('[data-pdf="thead"]');
  const rows = Array.from(el.querySelectorAll('[data-pdf="row"]'));
  const totals = el.querySelector('[data-pdf="totals"]');

  const addSlices = (slices: [number, number][], index: number, count: number) => {
    const h = slices.reduce((sum, [a, b]) => sum + (b - a), 0);
    const page = document.createElement("canvas");
    page.width = canvas.width;
    page.height = h;
    const ctx = page.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, page.width, page.height);
    let at = 0;
    for (const [a, b] of slices) {
      ctx.drawImage(canvas, 0, a, canvas.width, b - a, 0, at, canvas.width, b - a);
      at += b - a;
    }
    if (index > 0) pdf.addPage();
    // JPEG keeps the file small enough to send on WhatsApp (PNG made it ~7 MB)
    pdf.addImage(page.toDataURL("image/jpeg", 0.92), "JPEG", MARGIN, MARGIN, boxW, h / mmToPx);
    addPreview(page, MARGIN, boxW, h / mmToPx, `Page ${index + 1} / ${count}`);
  };

  const fullH = (pdfH - 2 * MARGIN) * mmToPx;
  if (canvas.height <= fullH || !thead || !totals || rows.length === 0) {
    // Fits on one page (or the markers are missing): one page, shrunk only if it really has to be
    const scale = Math.min(boxW / canvas.width, (pdfH - 2 * MARGIN) / canvas.height);
    const x = (pdfW - canvas.width * scale) / 2;
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", x, MARGIN, canvas.width * scale, canvas.height * scale);
    addPreview(canvas, x, canvas.width * scale, canvas.height * scale, null);
    return { pdf, previews };
  }

  const pageH = (pdfH - 2 * MARGIN - FOOTER) * mmToPx;
  const head: [number, number] = [y(thead, "top"), y(thead, "bottom")];
  const headH = head[1] - head[0];
  const end = canvas.height;
  const closingH = end - y(totals, "top"); // totals + amount in words + signature, never split
  const rowBottom = rows.map((r) => y(r, "bottom"));
  const n = rows.length;
  const rowTop = (i: number) => (i === 0 ? head[1] : rowBottom[i - 1]!);

  // Index of the first row of each page; page 1 starts at the top of the letterhead
  const starts = [0];
  let lastStart = 0;
  let pageTop = 0;
  let room = pageH;
  rowBottom.forEach((bottom, i) => {
    if (bottom - pageTop > room && i > lastStart) {
      starts.push(i);
      lastStart = i;
      pageTop = rowTop(i);
      room = pageH - headH;
    }
  });
  // The closing block doesn't fit under the last rows: it moves to a new page and takes the last
  // two rows with it (fewer if the page would be left empty), so the totals never stand alone
  if (rowBottom[n - 1]! - pageTop + closingH > room) {
    const at = [n - 2, n - 1, n].find((i) => i > lastStart && i >= 0) ?? n;
    starts.push(at);
  }

  const pages: [number, number][][] = starts.map((first, p) => {
    const from = p === 0 ? 0 : rowTop(first);
    const to = p === starts.length - 1 ? end : rowTop(starts[p + 1]!);
    return p === 0 ? [[from, to]] : [head, [from, to]];
  });

  pages.forEach((p, i) => addSlices(p, i, pages.length));
  pdf.setFontSize(8);
  pdf.setTextColor(90);
  for (let i = 1; i <= pages.length; i++) {
    pdf.setPage(i);
    pdf.text(`Page ${i} / ${pages.length}`, pdfW / 2, pdfH - MARGIN, { align: "center" });
  }
  return { pdf, previews };
}

export function InvoiceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pageImages, setPageImages] = useState<string[]>([]);
  // Small screens, and browsers that can't show a PDF inside the page (Chrome on Android...), get the invoice as an
  // image plus a download button; the built-in PDF viewer's toolbar is too cramped on a phone anyway
  const [isSmallScreen] = useMediaQuery("(max-width: 767px)", { ssr: false });
  const canEmbedPdf = !isSmallScreen && typeof navigator !== "undefined" && navigator.pdfViewerEnabled === true;

  const { data: inv, isPending } = useQuery({
    queryKey: ["invoice", id],
    queryFn: () => invoiceService.findById(Number(id)),
    enabled: !!id,
  });

  const statusMut = useMutation({
    mutationFn: (status: string) => invoiceService.updateStatus(Number(id), status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoice", id] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast({ status: "success", title: t("invoices.statusUpdated") });
    },
    onError: (err: any) => toast({ status: "error", title: apiErrorMessage(err, t) || t("invoices.statusUpdateError") }),
  });

  // Auto-generate PDF preview and display as browser PDF
  useEffect(() => {
    if (!inv) return;
    let url: string | null = null;
    const gen = async () => {
      // wait for DOM to render the hidden invoice element
      await new Promise((r) => setTimeout(r, 300));
      const el = document.getElementById("invoice-print-source");
      if (!el) return;
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
      const { pdf, previews } = buildInvoicePdf(el, canvas);
      setPageImages(previews);
      const blob = pdf.output("blob");
      url = URL.createObjectURL(blob);
      setPdfUrl(url);
    };
    gen();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [inv]);

  if (isPending) return <Flex justify="center" py={20}><Spinner /></Flex>;
  if (!inv) return <Text>{t("invoices.notFound")}</Text>;

  // Work in whole cents to avoid float drift (e.g. 21.11 - 21 = 0.10999...)
  const totalCents = Math.round(inv.total * 100);
  const integerPart = Math.floor(totalCents / 100);
  const centimes = totalCents % 100;
  const frenchWords = numberToFrenchWords(integerPart);
  const amountInWords = `${frenchWords} Dinars Algérien${centimes > 0 ? ` et ${centimes.toString().padStart(2, "0")} centimes` : ""} (${formatMoney(inv.total)} DA)`;

  return (
    <Box>
      <HStack justify="space-between" mb={4} className="no-print">
        <Button size="sm" variant="ghost" leftIcon={<FiArrowRight />} onClick={() => navigate("/invoices")}>
          {t("invoices.backToList")}
        </Button>
        {/* Only admins change the status, and only to the next allowed statuses (the server enforces the same rules) */}
        {isAdmin && (INVOICE_STATUS_TRANSITIONS[inv.status] ?? []).length > 0 ? (
          <Select
            value={inv.status}
            onChange={(e) => statusMut.mutate(e.target.value)}
            isDisabled={statusMut.isPending}
            size="sm"
            maxW="160px"
            aria-label={t("invoices.changeStatus")}
          >
            {[inv.status, ...(INVOICE_STATUS_TRANSITIONS[inv.status] ?? [])].map((s) => (
              <option key={s} value={s}>{t(`invoices.status.${s}`)}</option>
            ))}
          </Select>
        ) : (
          <Badge fontSize="sm" px={3} py={1}>{t(`invoices.status.${inv.status}`)}</Badge>
        )}
      </HStack>

      {!canEmbedPdf && pdfUrl && (
        <Button
          as="a"
          href={pdfUrl}
          download={`Facture-${inv.invoiceNumber}.pdf`}
          colorScheme="brand"
          leftIcon={<FiDownload />}
          w="full"
          mb={3}
          className="no-print"
        >
          {t("invoices.downloadPdf")}
        </Button>
      )}

      {/* PDF Viewer - browser native - full width, no side gaps */}
      {/* Full-bleed viewer: the negative margins cancel the layout padding (MainLayout: 4 / 6 / 8) */}
      <Box bg="#323639" mx={{ base: -4, md: -6, lg: -8 }} mt={-2} mb={{ base: -4, md: -6, lg: -8 }} minH="calc(100vh - 80px)">
        {!pdfUrl ? (
          <Flex justify="center" align="center" h="60vh">
            <Spinner size="lg" color="white" />
            <Text color="white" ms={3} fontSize="sm">{t("invoices.generatingPdf")}</Text>
          </Flex>
        ) : canEmbedPdf ? (
          <iframe src={pdfUrl} title="Facture PDF" style={{ width: "100%", height: "calc(100vh - 80px)", border: "none", display: "block" }} />
        ) : (
          <Stack p={3} spacing={3}>
            {pageImages.map((src, i) => (
              <Box
                key={i}
                as="img"
                src={src}
                alt={`Facture ${inv.invoiceNumber} - page ${i + 1}`}
                w="full"
                maxW="800px"
                mx="auto"
                display="block"
                bg="white"
                boxShadow="lg"
              />
            ))}
          </Stack>
        )}
      </Box>

      {/* Hidden source for rendering to PDF - LTR because invoice is French.
          position fixed: an off-screen absolute box widened the page by 9999px in RTL; fixed boxes do not affect scrolling */}
      <Box position="fixed" left="-9999px" top="-9999px" aria-hidden>
        <Box
          id="invoice-print-source"
          bg="white"
          color="black"
          p="24px"
          w="800px"
          fontFamily="Arial, sans-serif"
          fontSize="11px"
          lineHeight="1.4"
          dir="ltr"
          style={{ direction: "ltr", textAlign: "left" }}
        >
          <Box textAlign="center" mb={3} borderBottom="1px solid #000" pb={2}>
            <Text fontWeight="bold" fontSize="10px">Bibliothèque, Papier, Matériel Informatique et Mobilier de Bureau</Text>
            <Text fontWeight="bold" fontSize="10px">Réparation et Maintenance de Fournitures et équipements de Bureau</Text>
            <Text fontWeight="extrabold" fontSize="13px" mt={1}>MERABET KHALID</Text>
            <Text fontSize="9px" color="gray.600">-------------------------------------------------------------------------------------------------</Text>
            <Text fontSize="9px">Hay Chaib Eddour N° 17 - Chlef</Text>
          </Box>
          <Box fontSize="9px" mb={3} lineHeight="1.6">
            <Text>RC N°: 02/00 - 4585198 A 22</Text>
            <Text>MF N°: 297616040370821</Text>
            <Text>Art N°: 02011018046</Text>
            <Text>N° Compte Bancaire: 005 001740000008555 70 BDL Chlef</Text>
            <Text>Tél: 0662626480 - 0792363729</Text>
            <Flex justify="flex-end" mt={-4}>
              <Text>Chlef le, {new Date(inv.issueDate).toLocaleDateString("fr-DZ", { day: "2-digit", month: "2-digit", year: "numeric" })}</Text>
            </Flex>
          </Box>
          <Box textAlign="center" my={4}>
            <Text fontWeight="bold" fontSize="14px">Facture Performa N°{inv.invoiceNumber.replace("INV-", "")}</Text>
            <Text fontWeight="bold" fontSize="12px" mt={2}>Doit</Text>
            <Text fontSize="12px" fontWeight="bold" dir="rtl">{inv.customer.fullName}</Text>
            {inv.customer.city && <Text fontSize="10px">{inv.customer.city} {inv.customer.address ? `— ${inv.customer.address}` : ""}</Text>}
          </Box>
          <Table size="sm" variant="simple" border="1px solid black" style={{ borderCollapse: "collapse" }}>
            <Thead data-pdf="thead">
              <Tr bg="gray.100">
                <Th border="1px solid black" textAlign="center" fontSize="9px" color="black" w="40px">N°</Th>
                <Th border="1px solid black" textAlign="center" fontSize="9px" color="black">Désignation</Th>
                <Th border="1px solid black" textAlign="center" fontSize="9px" color="black" w="70px">Quantité</Th>
                <Th border="1px solid black" textAlign="center" fontSize="9px" color="black" w="80px">Prix U.</Th>
                <Th border="1px solid black" textAlign="center" fontSize="9px" color="black" w="90px">Montant</Th>
              </Tr>
            </Thead>
            <Tbody>
              {inv.items.map((it, idx) => (
                <Tr key={it.id} data-pdf="row">
                  <Td border="1px solid black" textAlign="center" fontSize="9px">{String(idx + 1).padStart(2, "0")}</Td>
                  <Td border="1px solid black" fontSize="9px" whiteSpace="pre-wrap">{it.description}</Td>
                  <Td border="1px solid black" textAlign="center" fontSize="9px">{String(it.quantity).padStart(2, "0")}</Td>
                  <Td border="1px solid black" textAlign="right" fontSize="9px">{formatMoney(it.unitPrice)}</Td>
                  <Td border="1px solid black" textAlign="right" fontSize="9px">{formatMoney(it.total)}</Td>
                </Tr>
              ))}
              {Array.from({ length: Math.max(0, 3 - inv.items.length) }).map((_, i) => (
                <Tr key={`empty-${i}`} data-pdf="row">
                  <Td border="1px solid black" h="20px">&nbsp;</Td>
                  <Td border="1px solid black">&nbsp;</Td>
                  <Td border="1px solid black">&nbsp;</Td>
                  <Td border="1px solid black">&nbsp;</Td>
                  <Td border="1px solid black">&nbsp;</Td>
                </Tr>
              ))}
              <Tr bg="gray.100" fontWeight="bold" data-pdf="totals">
                <Td border="1px solid black" colSpan={3}></Td>
                <Td border="1px solid black" textAlign="center" fontSize="9px">Montant HT</Td>
                <Td border="1px solid black" textAlign="right" fontSize="9px">{formatMoney(inv.subtotal)}</Td>
              </Tr>
              <Tr bg="gray.100" fontWeight="bold">
                <Td border="1px solid black" colSpan={3}></Td>
                <Td border="1px solid black" textAlign="center" fontSize="9px">TVA{inv.taxRate ? `${inv.taxRate}%` : "19%"}</Td>
                <Td border="1px solid black" textAlign="right" fontSize="9px">{formatMoney(inv.taxAmount)}</Td>
              </Tr>
              <Tr bg="gray.200" fontWeight="extrabold">
                <Td border="1px solid black" colSpan={3}></Td>
                <Td border="1px solid black" textAlign="center" fontSize="9px">Total TTC</Td>
                <Td border="1px solid black" textAlign="right" fontSize="9px">{formatMoney(inv.total)}</Td>
              </Tr>
            </Tbody>
          </Table>
          <Box mt={4} fontSize="10px">
            <Text fontWeight="bold">Arrêtée la présente Facture Performa à la somme de:</Text>
            <Text mt={1}>{amountInWords}</Text>
          </Box>
          <Flex justify="flex-end" mt={10} mb={4}>
            <Text fontWeight="bold" fontSize="10px">Cachet & Signature</Text>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
}
