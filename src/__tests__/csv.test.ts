import { describe, expect, it } from "vitest";
import { exportTriageCsv, parseInventoryCsv, sanitizeCsvCell } from "@/lib/csv";
import { triageInventory } from "@/lib/triage";

describe("sanitizeCsvCell", () => {
  it("neutralizes spreadsheet formula prefixes", () => {
    expect(sanitizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(sanitizeCsvCell("+1234")).toBe("'+1234");
    expect(sanitizeCsvCell("-SUM(A1)")).toBe("'-SUM(A1)");
    expect(sanitizeCsvCell("@import")).toBe("'@import");
    expect(sanitizeCsvCell("Normal Item")).toBe("Normal Item");
  });
});

describe("parseInventoryCsv", () => {
  it("parses valid CSV rows with flexible header aliases", () => {
    const csv = `product,category,qty,unit,price,velocity,expiry
Fresh Curd,Dairy,12,cups,45,3,2
Linen Scarf,Boutique,20,pcs,700,0,na`;

    const result = parseInventoryCsv(csv);
    expect(result.errors).toHaveLength(0);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].name).toBe("Fresh Curd");
    expect(result.items[0].daysToExpiry).toBe(2);
    expect(result.items[1].daysToExpiry).toBeNull();
  });

  it("reports row-level validation errors for invalid prices or missing columns", () => {
    const badCsv = `name,qty,price
Milk,10,-50`;
    const result = parseInventoryCsv(badCsv);
    expect(result.items).toHaveLength(0);
    expect(result.errors[0]).toContain("Row 2");
  });

  it("rejects empty CSV and enforces the 500-row cap", () => {
    expect(parseInventoryCsv("name,qty,price").errors[0]).toContain(
      "at least one inventory item"
    );

    const rows = Array.from({ length: 501 }, (_, idx) => `Item ${idx},10,50`);
    const hugeCsv = ["name,qty,price", ...rows].join("\n");
    const capped = parseInventoryCsv(hugeCsv);
    expect(capped.items).toHaveLength(0);
    expect(capped.errors[0]).toContain("500");
  });
});

describe("exportTriageCsv", () => {
  it("exports sanitized CSV rows", () => {
    const report = triageInventory([
      {
        name: "=EvilItem",
        category: "Snacks",
        stockQty: 5,
        unit: "pcs",
        unitPrice: 20,
        dailyVelocity: 1,
        daysToExpiry: 2,
      },
    ]);
    const csv = exportTriageCsv(report.items);
    expect(csv).toContain("'=EvilItem");
    expect(csv).toContain("EXPIRING_SOON");
  });
});
