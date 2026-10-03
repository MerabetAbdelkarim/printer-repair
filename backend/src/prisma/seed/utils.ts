export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomFloat(min: number, max: number, decimals: number = 2): number {
  const val = Math.random() * (max - min) + min;
  return parseFloat(val.toFixed(decimals));
}

export function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomElements<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function randomBool(trueChance: number = 0.5): boolean {
  return Math.random() < trueChance;
}

export function weightedRandom<T>(items: { value: T; weight: number }[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

export function randomDate(start: Date, end: Date): Date {
  const diff = end.getTime() - start.getTime();
  const offset = Math.random() * diff;
  return new Date(start.getTime() + offset);
}

export function randomDateWeightedRecent(start: Date, end: Date): Date {
  const diff = end.getTime() - start.getTime();
  const bias = Math.random() * Math.random();
  const offset = bias * diff;
  return new Date(end.getTime() - offset);
}

export function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function pad(n: number, len: number = 6): string {
  return String(n).padStart(len, "0");
}

let serialCounter = 0;
export function generateSerialNumber(brand: string): string {
  serialCounter++;
  const prefix = brand.substring(0, 2).toUpperCase();
  const year = randomInt(2018, 2026);
  const rand = pad(randomInt(1, 99999), 5);
  return `${prefix}${year}${rand}`;
}

export function resetSerialCounter(): void {
  serialCounter = 0;
}

let orderCounter = 0;
export function generateOrderNumber(year: number): string {
  orderCounter++;
  return `PR-${year}-${pad(orderCounter)}`;
}

export function resetOrderCounter(): void {
  orderCounter = 0;
}

export function hoursBetween(a: Date, b: Date): number {
  return Math.abs(b.getTime() - a.getTime()) / 36e5;
}

export function daysBetween(a: Date, b: Date): number {
  return hoursBetween(a, b) / 24;
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function formatSar(amount: number): string {
  return `${amount.toFixed(2)} SAR`;
}
