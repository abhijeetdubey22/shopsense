import type { InventoryItemInput } from "./schemas";

export type TriageStatus =
  | "EXPIRING_SOON"
  | "DEAD_STOCK"
  | "STOCKOUT_RISK"
  | "HEALTHY";

export interface TriagedItem extends InventoryItemInput {
  id: string;
  status: TriageStatus;
  urgencyScore: number;
  daysOfSupply: number | null;
  inventoryValue: number;
  valueAtRisk: number;
  suggestedDiscountPct: number;
  potentialRecovery: number;
  suggestedReorderQty: number;
  actionLabel: string;
  reason: string;
}

export interface TriageSummary {
  totalSkus: number;
  expiringCount: number;
  deadStockCount: number;
  stockoutCount: number;
  healthyCount: number;
  totalInventoryValue: number;
  revenueAtRisk: number;
  potentialRecovery: number;
  healthScore: number;
}

export interface TriageReport {
  items: TriagedItem[];
  summary: TriageSummary;
}

const EXPIRY_THRESHOLD_DAYS = 7;
const STOCKOUT_THRESHOLD_DAYS = 3;
const DEAD_STOCK_THRESHOLD_DAYS = 30;
const TARGET_REORDER_BUFFER_DAYS = 7;

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Builds a deterministic fallback SKU identifier from an item's name and index.
 */
export function buildSkuId(name: string, index: number): string {
  return `sku-${index + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function getExpiryDiscount(daysToExpiry: number): number {
  if (daysToExpiry <= 0) return 50;
  if (daysToExpiry <= 2) return 40;
  if (daysToExpiry <= 5) return 30;
  return 20;
}

/**
 * Evaluates a single inventory SKU and assigns a triage status, urgency score,
 * recommended action, and financial risk/recovery metrics.
 */
export function triageItem(
  item: InventoryItemInput,
  index = 0
): TriagedItem {
  const id = item.id || buildSkuId(item.name, index);
  const inventoryValue = roundCurrency(item.stockQty * item.unitPrice);
  const daysOfSupply =
    item.dailyVelocity > 0
      ? Math.round((item.stockQty / item.dailyVelocity) * 10) / 10
      : null;

  // 1. Urgent Expiry Triage (highest priority to prevent total write-off)
  if (
    item.daysToExpiry !== null &&
    item.daysToExpiry <= EXPIRY_THRESHOLD_DAYS &&
    item.stockQty > 0
  ) {
    const discount = getExpiryDiscount(item.daysToExpiry);
    const recovery = roundCurrency(inventoryValue * (1 - discount / 100));
    const urgencyScore = Math.max(70, 100 - Math.max(0, item.daysToExpiry) * 4);
    const expiryText =
      item.daysToExpiry <= 0
        ? "Expires today"
        : item.daysToExpiry === 1
          ? "Expires in 1 day"
          : `Expires in ${item.daysToExpiry} days`;

    return {
      ...item,
      id,
      status: "EXPIRING_SOON",
      urgencyScore,
      daysOfSupply,
      inventoryValue,
      valueAtRisk: inventoryValue,
      suggestedDiscountPct: discount,
      potentialRecovery: recovery,
      suggestedReorderQty: 0,
      actionLabel: `Run ${discount}% Flash Sale`,
      reason: `${expiryText} with ${item.stockQty} ${item.unit} left in stock.`,
    };
  }

  // 2. Stockout Risk (fast-moving item about to run out)
  if (
    item.dailyVelocity > 0 &&
    daysOfSupply !== null &&
    daysOfSupply <= STOCKOUT_THRESHOLD_DAYS
  ) {
    const reorderQty = Math.max(
      1,
      Math.ceil(item.dailyVelocity * TARGET_REORDER_BUFFER_DAYS - item.stockQty)
    );
    const missedSalesRisk = roundCurrency(
      Math.max(0, item.dailyVelocity * STOCKOUT_THRESHOLD_DAYS - item.stockQty) *
        item.unitPrice
    );
    const urgencyScore = item.stockQty === 0 ? 95 : Math.max(60, 88 - Math.round(daysOfSupply * 8));

    return {
      ...item,
      id,
      status: "STOCKOUT_RISK",
      urgencyScore,
      daysOfSupply,
      inventoryValue,
      valueAtRisk: missedSalesRisk,
      suggestedDiscountPct: 0,
      potentialRecovery: missedSalesRisk,
      suggestedReorderQty: reorderQty,
      actionLabel: `Reorder ${reorderQty} ${item.unit}`,
      reason:
        item.stockQty === 0
          ? `Out of stock! Selling ${item.dailyVelocity} ${item.unit}/day.`
          : `Only ${daysOfSupply} days of stock left (${item.dailyVelocity}/day velocity).`,
    };
  }

  // 3. Dead / Overstock (capital tied up in slow-moving goods)
  if (
    item.stockQty > 0 &&
    (item.dailyVelocity === 0 ||
      (daysOfSupply !== null && daysOfSupply >= DEAD_STOCK_THRESHOLD_DAYS))
  ) {
    const isStagnant =
      item.dailyVelocity === 0 || (daysOfSupply !== null && daysOfSupply >= 60);
    const discount = isStagnant ? 30 : 20;
    const recovery = roundCurrency(inventoryValue * (1 - discount / 100));
    const urgencyScore = isStagnant ? 65 : 50;

    return {
      ...item,
      id,
      status: "DEAD_STOCK",
      urgencyScore,
      daysOfSupply,
      inventoryValue,
      valueAtRisk: inventoryValue,
      suggestedDiscountPct: discount,
      potentialRecovery: recovery,
      suggestedReorderQty: 0,
      actionLabel: `Bundle or ${discount}% Off`,
      reason:
        item.dailyVelocity === 0
          ? `Zero daily sales with ${item.stockQty} ${item.unit} sitting on shelf.`
          : `${daysOfSupply} days of supply on hand (slow turnover).`,
    };
  }

  // 4. Healthy Stock
  return {
    ...item,
    id,
    status: "HEALTHY",
    urgencyScore: 10,
    daysOfSupply,
    inventoryValue,
    valueAtRisk: 0,
    suggestedDiscountPct: 0,
    potentialRecovery: 0,
    suggestedReorderQty: 0,
    actionLabel: "Maintain Stock",
    reason:
      daysOfSupply !== null
        ? `Healthy ${daysOfSupply} days of supply at ${item.dailyVelocity}/day.`
        : "Stock levels are balanced.",
  };
}

/**
 * Runs automated stock triage across an entire shop inventory and computes
 * prioritized action items and financial summary metrics.
 */
export function triageInventory(items: InventoryItemInput[]): TriageReport {
  const triaged: TriagedItem[] = [];
  let expiringCount = 0;
  let deadStockCount = 0;
  let stockoutCount = 0;
  let healthyCount = 0;
  let totalInventoryValue = 0;
  let revenueAtRisk = 0;
  let potentialRecovery = 0;

  for (let idx = 0; idx < items.length; idx += 1) {
    const item = triageItem(items[idx], idx);
    triaged.push(item);
    totalInventoryValue += item.inventoryValue;
    revenueAtRisk += item.valueAtRisk;
    potentialRecovery += item.potentialRecovery;

    switch (item.status) {
      case "EXPIRING_SOON":
        expiringCount += 1;
        break;
      case "DEAD_STOCK":
        deadStockCount += 1;
        break;
      case "STOCKOUT_RISK":
        stockoutCount += 1;
        break;
      case "HEALTHY":
        healthyCount += 1;
        break;
    }
  }

  triaged.sort((a, b) => {
    if (b.urgencyScore !== a.urgencyScore) {
      return b.urgencyScore - a.urgencyScore;
    }
    return b.valueAtRisk - a.valueAtRisk;
  });

  const totalSkus = triaged.length;
  const healthScore =
    totalSkus === 0 ? 100 : Math.round((healthyCount / totalSkus) * 100);

  return {
    items: triaged,
    summary: {
      totalSkus,
      expiringCount,
      deadStockCount,
      stockoutCount,
      healthyCount,
      totalInventoryValue: roundCurrency(totalInventoryValue),
      revenueAtRisk: roundCurrency(revenueAtRisk),
      potentialRecovery: roundCurrency(potentialRecovery),
      healthScore,
    },
  };
}
