import { describe, expect, it } from "vitest";
import {
  buildDeterministicPromo,
  buildSupplierReorderMessage,
  generateHyperlocalPromo,
} from "@/lib/promo";
import { triageInventory } from "@/lib/triage";

describe("buildDeterministicPromo", () => {
  it("generates WhatsApp broadcast, share URL, and in-store poster deals", () => {
    const promo = buildDeterministicPromo({
      shopName: "FreshBasket Kirana",
      shopType: "grocery",
      neighborhood: "Indiranagar",
      tone: "urgent",
      language: "english",
      items: [
        {
          id: "sku-1",
          name: "A2 Fresh Paneer",
          category: "Dairy",
          stockQty: 18,
          unit: "packs",
          unitPrice: 100,
          daysToExpiry: 1,
          status: "EXPIRING_SOON",
          suggestedDiscountPct: 40,
        },
      ],
      anchorItemName: "Farm Fresh Milk",
    });

    expect(promo.source).toBe("smart-template");
    expect(promo.whatsappMessage).toContain("FreshBasket Kirana");
    expect(promo.whatsappMessage).toContain("A2 Fresh Paneer");
    expect(promo.whatsappMessage).toContain("₹60");
    expect(promo.whatsappShareUrl).toContain("https://wa.me/?text=");
    expect(promo.inStorePoster.dealLines[0].dealPrice).toBe(60);
    expect(promo.comboSuggestion).toContain("Farm Fresh Milk");
  });

  it("respects custom discount override", () => {
    const promo = buildDeterministicPromo({
      shopName: "Crust & Crumb",
      shopType: "bakery",
      neighborhood: "Bandra",
      tone: "vip",
      language: "english",
      customDiscountPct: 50,
      items: [
        {
          id: "sku-2",
          name: "Sourdough Loaf",
          category: "Breads",
          stockQty: 8,
          unit: "loaves",
          unitPrice: 200,
          daysToExpiry: 0,
          status: "EXPIRING_SOON",
          suggestedDiscountPct: 50,
        },
      ],
    });

    expect(promo.inStorePoster.dealLines[0].dealPrice).toBe(100);
    expect(promo.inStorePoster.badge).toContain("50% OFF");
  });

  it("supports hyperlocal Hinglish copy for neighborhood shops", () => {
    const promo = buildDeterministicPromo({
      shopName: "FreshBasket Kirana",
      shopType: "grocery",
      neighborhood: "Indiranagar",
      tone: "friendly",
      language: "hinglish",
      items: [
        {
          id: "sku-3",
          name: "A2 Fresh Paneer",
          category: "Dairy",
          stockQty: 10,
          unit: "packs",
          unitPrice: 100,
          daysToExpiry: 2,
          status: "EXPIRING_SOON",
          suggestedDiscountPct: 40,
        },
      ],
      anchorItemName: "Farm Fresh Milk",
    });

    expect(promo.whatsappMessage).toContain("Namaste Indiranagar padosiyon");
    expect(promo.comboSuggestion).toContain("Daily Saver Combo");
  });
});

describe("buildSupplierReorderMessage", () => {
  it("compiles stockout-risk items into a supplier WhatsApp restock order", () => {
    const report = triageInventory([
      {
        name: "Farm Fresh Milk",
        category: "Dairy",
        stockQty: 5,
        unit: "cartons",
        unitPrice: 70,
        dailyVelocity: 10,
        daysToExpiry: 10,
      },
      {
        name: "Healthy Rice",
        category: "Staples",
        stockQty: 20,
        unit: "bags",
        unitPrice: 500,
        dailyVelocity: 2,
        daysToExpiry: 180,
      },
    ]);

    const msg = buildSupplierReorderMessage("FreshBasket Kirana", report.items);
    expect(msg).toContain("Restock Order — FreshBasket Kirana");
    expect(msg).toContain("Farm Fresh Milk");
    expect(msg).toContain("Order *65 cartons*");
    expect(msg).not.toContain("Healthy Rice");
  });
});

describe("generateHyperlocalPromo", () => {
  it("falls back cleanly to smart-template when GEMINI_API_KEY is unset", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const promo = await generateHyperlocalPromo({
        shopName: "FreshBasket Kirana",
        shopType: "grocery",
        neighborhood: "Indiranagar",
        tone: "friendly",
        language: "english",
        items: [
          {
            id: "sku-4",
            name: "Greek Yogurt",
            category: "Dairy",
            stockQty: 12,
            unit: "cups",
            unitPrice: 60,
            daysToExpiry: 1,
            status: "EXPIRING_SOON",
            suggestedDiscountPct: 40,
          },
        ],
      });

      expect(promo.source).toBe("smart-template");
      expect(promo.whatsappMessage).toContain("Greek Yogurt");
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
