export const MERCH_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfcCFMN4upCFDdkd0vwyOGZk30p2-oArHHRHmEw02QiyE-jhQ/viewform?usp=dialog";

export const OFFER_DEADLINE_ISO = "2027-01-01T23:59:59+05:30";

export type TeeColor = "red" | "blue";
export type OrderColorChoice = "red" | "blue" | "both";
export type TeeSize = "S" | "M" | "L" | "XL" | "XXL";

export interface SizeSpec {
  size: TeeSize;
  chest: string;
  length: string;
  sleeve: string;
  extraFee: number;
}

export const OVERSIZED_SIZE_CHART: SizeSpec[] = [
  { size: "S", chest: "38", length: "27", sleeve: "9", extraFee: 0 },
  { size: "M", chest: "40", length: "28", sleeve: "9.5", extraFee: 0 },
  { size: "L", chest: "42", length: "29", sleeve: "9.5", extraFee: 0 },
  { size: "XL", chest: "44", length: "30", sleeve: "10", extraFee: 0 },
  { size: "XXL", chest: "46", length: "32", sleeve: "10.5", extraFee: 20 },
];

export const MERCH_PRICES = {
  singleNoName: 409,
  singleWithName: 429,
  bothNoName: 769,
  bothWithName: 799,
  namePrintFee: 20,
  xxlExtraFee: 20,
} as const;

export const MERCH_ASSETS = {
  logo: "/assets/d3fest-logo.png",
  logoD3: "/assets/Merch/sprites/d3-mark.png",
  logoFest: "/assets/Merch/sprites/fest-mark.png",
  redFront: "/assets/Merch/sprites/red-front.png",
  redBack: "/assets/Merch/sprites/red-back.png",
  blueFront: "/assets/Merch/sprites/blue-front.png",
  blueBack: "/assets/Merch/sprites/blue-back.png",
  modelRed: "/assets/Merch/sprites/model-red.png",
  modelBlue: "/assets/Merch/sprites/model-blue.png",
  coupleModels: "/assets/Merch/sprites/couple-models.png",
  posterGroup: "/assets/Merch/Group 44955.png",
  posterGrid: "/assets/Merch/Gemini_Generated_Image_4686fa43adc41074.png",
  promoSingleVideo: "/assets/Merch/Sale T-shirt promo.mp4",
  promoCoupleVideo: "/assets/Merch/Sale couple T-shirt promo.mp4",
} as const;

export interface TeeBagItem {
  uid: string;
  color: OrderColorChoice;
  size: TeeSize;
  withName: boolean;
  customName: string;
}

export function calculateOrderPrice(
  color: OrderColorChoice,
  withName: boolean,
  size: TeeSize
): { base: number; xxlExtra: number; total: number } {
  const base =
    color === "both"
      ? withName
        ? MERCH_PRICES.bothWithName
        : MERCH_PRICES.bothNoName
      : withName
      ? MERCH_PRICES.singleWithName
      : MERCH_PRICES.singleNoName;
  // Form states: "XXL - 46 ( Extra 20 Rs will be charged for this )"
  const xxlExtra = size === "XXL" ? MERCH_PRICES.xxlExtraFee : 0;
  return { base, xxlExtra, total: base + xxlExtra };
}

export function calculateBagTotal(items: TeeBagItem[]): {
  subtotal: number;
  comboNote: string | null;
  totalTees: number;
} {
  let subtotal = 0;
  let totalTees = 0;

  // Pair up standalone 1x Red + 1x Blue items with matching size & name option for the combo price
  const redPool = items.filter((it) => it.color === "red");
  const bluePool = items.filter((it) => it.color === "blue");
  const bothPool = items.filter((it) => it.color === "both");

  const usedRed = new Set<string>();
  const usedBlue = new Set<string>();
  let pairedCount = 0;

  for (const r of redPool) {
    const match = bluePool.find(
      (b) =>
        !usedBlue.has(b.uid) &&
        b.size === r.size &&
        b.withName === r.withName
    );
    if (match) {
      usedRed.add(r.uid);
      usedBlue.add(match.uid);
      subtotal += calculateOrderPrice("both", r.withName, r.size).total;
      totalTees += 2;
      pairedCount++;
    }
  }

  for (const it of bothPool) {
    subtotal += calculateOrderPrice("both", it.withName, it.size).total;
    totalTees += 2;
  }
  for (const r of redPool) {
    if (!usedRed.has(r.uid)) {
      subtotal += calculateOrderPrice("red", r.withName, r.size).total;
      totalTees += 1;
    }
  }
  for (const b of bluePool) {
    if (!usedBlue.has(b.uid)) {
      subtotal += calculateOrderPrice("blue", b.withName, b.size).total;
      totalTees += 1;
    }
  }

  const comboNote =
    pairedCount > 0
      ? `Both-colour combo rate applied (${pairedCount} pair${pairedCount > 1 ? "s" : ""})!`
      : null;

  return { subtotal, comboNote, totalTees };
}
