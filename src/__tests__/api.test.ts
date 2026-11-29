import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as promoPost } from "@/app/api/promo/route";
import { POST as triagePost } from "@/app/api/triage/route";

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/triage", () => {
  it("returns triaged inventory report for valid payload", async () => {
    const req = new Request("http://localhost/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopName: "FreshBasket",
        shopType: "grocery",
        items: [
          {
            name: "Paneer",
            category: "Dairy",
            stockQty: 10,
            unit: "packs",
            unitPrice: 100,
            dailyVelocity: 2,
            daysToExpiry: 1,
          },
        ],
      }),
    });

    const res = await triagePost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.summary.expiringCount).toBe(1);
    expect(data.items[0].status).toBe("EXPIRING_SOON");
  });

  it("returns 400 for invalid inventory payload", async () => {
    const req = new Request("http://localhost/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [] }),
    });

    const res = await triagePost(req);
    expect(res.status).toBe(400);
  });
});

describe("POST /api/promo", () => {
  it("returns generated WhatsApp and in-store promo for valid request", async () => {
    const req = new Request("http://localhost/api/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopName: "FreshBasket",
        shopType: "grocery",
        neighborhood: "Indiranagar",
        tone: "urgent",
        language: "hinglish",
        items: [
          {
            id: "sku-1",
            name: "Paneer",
            category: "Dairy",
            stockQty: 10,
            unit: "packs",
            unitPrice: 100,
            daysToExpiry: 1,
            status: "EXPIRING_SOON",
            suggestedDiscountPct: 40,
          },
        ],
      }),
    });

    const res = await promoPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.whatsappMessage).toContain("INDIRANAGAR FLASH SALE");
    expect(data.inStorePoster.dealLines[0].dealPrice).toBe(60);
  });

  it("returns 400 for malformed JSON", async () => {
    const req = new Request("http://localhost/api/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });

    const res = await promoPost(req);
    expect(res.status).toBe(400);
  });
});
