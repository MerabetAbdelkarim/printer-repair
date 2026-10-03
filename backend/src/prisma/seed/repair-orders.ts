import prisma from "../client";
import {
  randomInt, randomFloat, randomElement, weightedRandom, randomBool,
  randomDate, addHours, addDays, generateOrderNumber, formatSar,
  resetOrderCounter,
} from "./utils";
import {
  COMPLAINTS, DIAGNOSES, REPAIR_ACTIONS, PARTS_LIST, STATUS_WEIGHTS,
  NOTES_EXAMPLES, TECHNICIAN_NOTES, CANCELLATION_REASONS,
} from "./constants";

interface SeedRepairOrderParams {
  customerIds: number[];
  printerIds: number[];
  adminId: number;
  workerIds: number[];
  targetCount: number;
}

const hoursRange: [number, number] = [2, 120];
const diagnosisPriceRange: [number, number] = [25, 100];
const repairPriceRange: [number, number] = [50, 400];

export async function seedRepairOrders(params: SeedRepairOrderParams): Promise<void> {
  const { customerIds, printerIds, adminId, workerIds, targetCount } = params;

  resetOrderCounter();

  const printerOrderCounts = distributeOrders(targetCount, printerIds.length);

  for (let i = 0; i < printerIds.length; i++) {
    const printerId = printerIds[i];
    const orderCount = printerOrderCounts[i];
    if (orderCount === 0) continue;

    const customerId = await getPrinterCustomerId(printerId);

    for (let j = 0; j < orderCount; j++) {
      const status = weightedRandom(STATUS_WEIGHTS.map((s) => ({ value: s.value, weight: s.weight })));

      const now = new Date();
      const year = now.getFullYear();
      const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 12, 1);
      const dateSpread = addDays(twelveMonthsAgo, Math.floor((j / Math.max(1, orderCount)) * 365));
      const receivedAt = randomDate(dateSpread, addDays(dateSpread, randomInt(5, 45)));

      const createdBy = randomElement([adminId, ...workerIds]);

      const orderNumber = generateOrderNumber(receivedAt.getFullYear());
      const complaint = randomElement(COMPLAINTS);
      const diagnosis = randomBool(0.7) ? randomElement(DIAGNOSES) : "";
      const actions = generateRepairActions(status);

      const partsReplaced = generatePartsString(status);
      const diagnosisCost = randomFloat(diagnosisPriceRange[0], diagnosisPriceRange[1]);
      const repairCost = randomFloat(repairPriceRange[0], repairPriceRange[1]);
      const partsCost = calculatePartsCost(partsReplaced);
      const total = diagnosisCost + repairCost + partsCost;
      const paymentStatus = weightedRandom([
        { value: "مدفوع", weight: 70 },
        { value: "معلق", weight: 15 },
        { value: "دفعة جزئية", weight: 15 },
      ]);

      let notes = `التكلفة: التشخيص ${formatSar(diagnosisCost)} | الصيانة ${formatSar(repairCost)} | القطع ${formatSar(partsCost)} | الإجمالي ${formatSar(total)} | الدفع: ${paymentStatus}`;
      if (total > 0) {
        const paidAmount = paymentStatus === "مدفوع" ? total : paymentStatus === "دفعة جزئية" ? total * randomFloat(0.3, 0.7) : 0;
        notes += ` | المدفوع: ${formatSar(paidAmount)}`;
      }

      if (randomBool(0.3)) {
        notes += ` | ${randomElement(NOTES_EXAMPLES)}`;
      }

      const techNotes = generateTechnicianNotes(status, actions, diagnosis);
      const isCancelled = status === "CANCELLED";

      let finalNotes = notes;
      if (isCancelled) {
        const reason = randomElement(CANCELLATION_REASONS);
        finalNotes = `ملغي: ${reason} | ${notes}`;
      }

      await prisma.repairOrder.create({
        data: {
          orderNumber,
          customerId,
          printerId,
          status,
          receivedAt,
          createdBy,
          customerProblem: complaint,
          technicianNotes: techNotes,
          diagnosis: diagnosis || techNotes,
          partsReplaced,
          notes: finalNotes,
        },
      });
    }
  }

  console.log(`✓ Created ${targetCount} repair orders`);
}

async function getPrinterCustomerId(printerId: number): Promise<number> {
  const printer = await prisma.printer.findUnique({
    where: { id: printerId },
    select: { customerId: true },
  });
  return printer!.customerId;
}

function distributeOrders(totalOrders: number, printerCount: number): number[] {
  const counts = new Array(printerCount).fill(0);
  let remaining = totalOrders;

  while (remaining > 0) {
    const idx = weightedRandomIndex(printerCount);
    counts[idx]++;
    remaining--;
  }

  return counts;
}

function weightedRandomIndex(count: number): number {
  const r = Math.random();
  if (r < 0.25) return randomInt(0, Math.floor(count * 0.1));
  if (r < 0.55) return randomInt(Math.floor(count * 0.1), Math.floor(count * 0.3));
  if (r < 0.80) return randomInt(Math.floor(count * 0.3), Math.floor(count * 0.6));
  return randomInt(Math.floor(count * 0.6), count - 1);
}

function generateRepairActions(status: string): string {
  const isDeliveredOrReady = ["DELIVERED", "READY_FOR_PICKUP"].includes(status);
  const actionCount = isDeliveredOrReady ? randomInt(1, 3) : (status === "CANCELLED" ? 0 : randomInt(0, 2));

  if (actionCount === 0) return "";

  const chosen = new Set<number>();
  const actions: string[] = [];
  for (let i = 0; i < actionCount; i++) {
    const idx = randomInt(0, REPAIR_ACTIONS.length - 1);
    if (!chosen.has(idx)) {
      chosen.add(idx);
      actions.push(REPAIR_ACTIONS[idx]);
    }
  }
  return actions.join(" | ");
}

function generatePartsString(status: string): string {
  if (status === "CANCELLED" || status === "RECEIVED" || status === "DIAGNOSIS") {
    return randomBool(0.7) ? "" : randomElement(PARTS_LIST).name;
  }

  const partCountWeights = [
    { value: 0, weight: 25 },
    { value: 1, weight: 35 },
    { value: 2, weight: 22 },
    { value: 3, weight: 12 },
    { value: 4, weight: 4 },
    { value: 5, weight: 2 },
  ];

  const count = weightedRandom(partCountWeights);
  if (count === 0) return "";

  const chosen = new Set<number>();
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const idx = randomInt(0, PARTS_LIST.length - 1);
    if (!chosen.has(idx)) {
      chosen.add(idx);
      parts.push(PARTS_LIST[idx].name);
    }
  }
  return parts.join("، ");
}

function calculatePartsCost(partsStr: string): number {
  if (!partsStr) return 0;
  const partNames = partsStr.split("، ");
  let total = 0;
  for (const partName of partNames) {
    const part = PARTS_LIST.find((p) => p.name === partName.trim());
    if (part) {
      total += randomFloat(part.costMin, part.costMax);
    } else {
      total += randomFloat(20, 150);
    }
  }
  return parseFloat(total.toFixed(2));
}

function generateTechnicianNotes(status: string, actions: string, diagnosis: string): string {
  const notes: string[] = [];

  if (["DELIVERED", "READY_FOR_PICKUP", "TESTING", "REPAIRING"].includes(status)) {
    if (randomBool(0.6)) notes.push(randomElement(TECHNICIAN_NOTES));
    if (actions && randomBool(0.4)) notes.push(`الإجراءات المتخذة: ${actions}`);
  }

  if (status === "WAITING_FOR_PARTS") {
    notes.push("في انتظار وصول قطع الغيار من المورد");
    notes.push(`القطع المطلوبة: ${randomElement(PARTS_LIST).name}`);
  }

  if (status === "WAITING_CUSTOMER_APPROVAL") {
    notes.push("تم إبلاغ العميل بالتكلفة والتشخيص في انتظار الموافقة");
    notes.push(`تكلفة الإصلاح المقدرة: ${formatSar(randomFloat(80, 600))}`);
  }

  if (status === "DIAGNOSIS") {
    notes.push("جاري تشخيص العطل");
    if (diagnosis) notes.push(`النتائج الأولية: ${diagnosis}`);
  }

  if (notes.length === 0) {
    notes.push("تحت الإجراء");
  }

  return notes.join(" | ");
}
