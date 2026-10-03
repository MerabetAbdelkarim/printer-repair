import prisma from "../client";
import { randomElement, randomInt, randomBool, generateSerialNumber } from "./utils";
import { BRANDS, BRAND_MODELS, COLORS } from "./constants";
import type { Brand } from "./constants";

const usedSerials = new Set<string>();

export async function seedPrinters(
  customerIds: number[],
  count: number = 700
): Promise<number[]> {
  const printerIds: number[] = [];

  for (let i = 0; i < count; i++) {
    const brand = randomElement(BRANDS) as Brand;
    const modelEntry = randomElement(BRAND_MODELS[brand]);
    const customerId = randomElement(customerIds);
    const color = randomElement(COLORS);

    let serialNumber: string;
    do {
      serialNumber = generateSerialNumber(brand);
    } while (usedSerials.has(serialNumber));
    usedSerials.add(serialNumber);

    const printer = await prisma.printer.create({
      data: {
        customerId,
        brand,
        model: modelEntry.model,
        serialNumber,
        printerType: modelEntry.type,
        color,
      },
    });

    printerIds.push(printer.id);
  }

  console.log(`✓ Created ${printerIds.length} printers`);
  return printerIds;
}
