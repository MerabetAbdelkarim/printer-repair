import prisma from "../client";
import { randomElement, randomInt, randomBool } from "./utils";
import {
  MALE_FIRST_NAMES,
  FEMALE_FIRST_NAMES,
  LAST_NAMES,
  CITIES,
} from "./constants";

const usedPhones = new Set<number>();

function generatePhone(): string {
  const prefixes = ["050", "053", "055", "056", "057", "058", "059", "054"];
  for (let attempt = 0; attempt < 100; attempt++) {
    const prefix = randomElement(prefixes);
    const suffix = String(randomInt(1000000, 9999999));
    const phone = `${prefix}${suffix}`;
    const num = parseInt(phone, 10);
    if (!usedPhones.has(num)) {
      usedPhones.add(num);
      return phone;
    }
  }
  const phone = `${randomElement(prefixes)}${String(randomInt(1000000, 9999999))}`;
  return phone;
}

function pickName(): { first: string; last: string } {
  const isFemale = randomBool(0.35);
  const first = isFemale
    ? randomElement(FEMALE_FIRST_NAMES)
    : randomElement(MALE_FIRST_NAMES);
  const last = randomElement(LAST_NAMES);
  return { first, last };
}

const NOTE_TEMPLATES = [
  "عميل دائم - لديه أكثر من طابعة لدى المحل",
  "عميل جديد - أول زيارة للمحل",
  "يملك شركة صغيرة ولديه عدة طابعات",
  "عميل مؤسسة حكومية",
  "يفضل التواصل عبر الواتساب",
  "عميل لديه حساب آجل",
  "تم التعامل معه سابقاً - عميل ممتاز",
  "يعمل في قطاع التعليم",
  "يملك مكتب استقدام",
  "صاحب محل تجاري",
  "يحتاج فاتورة ضريبية",
  "الدفع نقداً عند الاستلام",
  "لديه ضمان على الطابعة",
  "يطلب قطع غيار أصلية فقط",
];

export async function seedCustomers(count: number = 300): Promise<number[]> {
  const customerIds: number[] = [];

  for (let i = 0; i < count; i++) {
    const { first, last } = pickName();
    const fullName = `${first} ${last}`;
    const phone = generatePhone();
    const hasSecondary = randomBool(0.25);
    const city = randomElement(CITIES);
    const hasAddress = randomBool(0.4);

    let address: string | undefined;
    if (hasAddress) {
      const streetNum = randomInt(1, 99);
      const buildingNum = randomInt(1, 500);
      address = `شارع ${randomInt(1, 50)}، مبنى ${buildingNum}، حي ${randomElement(["النزهة", "السلامة", "الروضة", "الصفا", "الفيصلية", "الأندلس", "المريخ", "الخالدية", "العزيزية", "الربوة"])}`;
    }

    const hasNotes = randomBool(0.35);
    const notes = hasNotes ? randomElement(NOTE_TEMPLATES) : undefined;

    const customer = await prisma.customer.create({
      data: {
        fullName,
        phone,
        secondaryPhone: hasSecondary ? generatePhone() : undefined,
        city,
        address,
        notes,
      },
    });

    customerIds.push(customer.id);
  }

  console.log(`✓ Created ${customerIds.length} customers`);
  return customerIds;
}
