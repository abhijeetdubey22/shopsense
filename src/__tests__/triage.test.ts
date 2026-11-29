import { describe, expect, it } from "vitest";
import { triageInventory, triageItem } from "@/lib/triage";

describe("triageItem", () => {
  it("classifies near-expiry stock as EXPIRING_SOON with tiered discount", () => {
    const result = triageItem({
      name: "A2 Fresh Paneer",
      category: "Dairy",
      stockQty: 10,
      unit: "packs",
      unitPrice: 100,
      dailyVelocity: 2,
      daysToExpiry: 1,
    });

    expect(result.status).toBe("EXPIRING_SOON");
    expect(result.suggestedDiscountPct).toBe(40);
    expect(result.valueAtRisk).toBe(1000);
    expect(result.potentialRecovery).toBe(600);
  });

  it("classifies fast-moving low stock as STOCKOUT_RISK with reorder qty", () => {
    const result = triageItem({
      name: "Farm Fresh Milk",
      category: "Dairy",
      stockQty: 6,
      unit: "cartons",
      unitPrice: 70,
      dailyVelocity: 10,
      daysToExpiry: 14,
    });

    expect(result.status).toBe("STOCKOUT_RISK");
    expect(result.daysOfSupply).toBe(0.6);
    expect(result.suggestedReorderQty).toBe(64);
  });

  it("classifies zero-velocity or overstocked items as DEAD_STOCK", () => {
    const result = triageItem({
      name: "Truffle Olive Oil",
      category: "Pantry",
      stockQty: 12,
      unit: "bottles",
      unitPrice: 500,
      dailyVelocity: 0,
      daysToExpiry: 180,
    });

    expect(result.status).toBe("DEAD_STOCK");
    expect(result.suggestedDiscountPct).toBe(30);
    expect(result.potentialRecovery).toBe(4200);
  });

  it("classifies balanced non-perishable stock as HEALTHY", () => {
    const result = triageItem({
      name: "Cotton Kurta",
      category: "Apparel",
      stockQty: 15,
      unit: "pcs",
      unitPrice: 1200,
      dailyVelocity: 1.5,
      daysToExpiry: null,
    });

    expect(result.status).toBe("HEALTHY");
    expect(result.valueAtRisk).toBe(0);
    expect(result.suggestedDiscountPct).toBe(0);
  });
});

describe("triageInventory", () => {
  it("computes accurate summary counts and sorts by urgency", () => {
    const report = triageInventory([
      {
        name: "Healthy Rice",
        category: "Staples",
        stockQty: 20,
        unit: "bags",
        unitPrice: 500,
        dailyVelocity: 2,
        daysToExpiry: 180,
      },
      {
        name: "Expiring Yogurt",
        category: "Dairy",
        stockQty: 10,
        unit: "cups",
        unitPrice: 50,
        dailyVelocity: 2,
        daysToExpiry: 0,
      },
      {
        name: "Stagnant Scarf",
        category: "Accessories",
        stockQty: 10,
        unit: "pcs",
        unitPrice: 400,
        dailyVelocity: 0,
        daysToExpiry: null,
      },
    ]);

    expect(report.summary.totalSkus).toBe(3);
    expect(report.summary.expiringCount).toBe(1);
    expect(report.summary.deadStockCount).toBe(1);
    expect(report.summary.healthyCount).toBe(1);
    expect(report.items[0].name).toBe("Expiring Yogurt");
    expect(report.summary.revenueAtRisk).toBe(4500);
  });
});
