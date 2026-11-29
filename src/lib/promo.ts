import type { PromoRequest } from "./schemas";
import type { TriagedItem } from "./triage";

export interface GeneratedPromo {
  headline: string;
  whatsappMessage: string;
  whatsappShareUrl: string;
  inStorePoster: {
    badge: string;
    title: string;
    subtitle: string;
    dealLines: Array<{
      name: string;
      originalPrice: number;
      dealPrice: number;
      discountPct: number;
      stockNote: string;
    }>;
    footer: string;
  };
  comboSuggestion: string;
  source: "gemini" | "smart-template";
}

function roundPrice(price: number): number {
  return Math.max(1, Math.round(price));
}

function getToneHook(
  tone: PromoRequest["tone"],
  neighborhood: string,
  language: PromoRequest["language"]
): string {
  if (language === "hinglish") {
    switch (tone) {
      case "urgent":
        return `⚡ *${neighborhood.toUpperCase()} FLASH SALE!* Aaj ke liye limited stock par zabardast bachat:`;
      case "vip":
        return `🌟 *${neighborhood} Regular Customers Special!* Aapke liye khaas early-access deals:`;
      case "friendly":
      default:
        return `🙏 *Namaste ${neighborhood} padosiyon!* Aaj ki fresh local deals aapke liye taiyar hain:`;
    }
  }

  switch (tone) {
    case "urgent":
      return `⚡ *FLASH CLEARANCE IN ${neighborhood.toUpperCase()}!* Only limited stock left today:`;
    case "vip":
      return `🌟 *Neighborhood VIP Early Access — ${neighborhood}*! Special savings reserved for our regular shoppers:`;
    case "friendly":
    default:
      return `👋 *Hey ${neighborhood} neighbors!* Fresh local deals waiting for you today:`;
  }
}

/**
 * Builds deterministic, high-converting hyperlocal WhatsApp and In-Store
 * promotional assets tailored to the selected inventory items.
 */
export function buildDeterministicPromo(req: PromoRequest): GeneratedPromo {
  const dealLines = req.items.map((item) => {
    const discountPct =
      req.customDiscountPct ?? (item.suggestedDiscountPct > 0 ? item.suggestedDiscountPct : 25);
    const dealPrice = roundPrice(item.unitPrice * (1 - discountPct / 100));
    const stockNote =
      item.daysToExpiry !== null && item.daysToExpiry <= 2
        ? `Only ${item.stockQty} ${item.unit} left • Fresh today`
        : `${item.stockQty} ${item.unit} available`;

    return {
      name: item.name,
      originalPrice: item.unitPrice,
      dealPrice,
      discountPct,
      stockNote,
    };
  });

  const maxDiscount = Math.max(...dealLines.map((d) => d.discountPct));
  const language = req.language ?? "english";
  const hook = getToneHook(req.tone, req.neighborhood, language);

  const itemBullets = dealLines
    .map(
      (d) =>
        `• *${d.name}* — ~₹${d.originalPrice}~ *₹${d.dealPrice}* (${d.discountPct}% OFF) _[${d.stockNote}]_`
    )
    .join("\n");

  const comboSuggestion =
    language === "hinglish"
      ? req.anchorItemName
        ? `*${dealLines[0].name}* ko fast-moving *${req.anchorItemName}* ke saath "Daily Saver Combo" bana kar counter par rakhein.`
        : `*${dealLines[0].name}* ko billing counter ke paas "${maxDiscount}% Aaj Tak" card ke saath display karein.`
      : req.anchorItemName
        ? `Pair *${dealLines[0].name}* with your fast-moving *${req.anchorItemName}* as a "Daily Saver Bundle" at the counter to boost basket size.`
        : `Place *${dealLines[0].name}* right next to your checkout counter with a "${maxDiscount}% Today Only" shelf talker.`;

  const ctaLine =
    language === "hinglish"
      ? `📍 Aaj hi dukaan par aayein ya WhatsApp par reply karke apna pack reserve karein!`
      : `📍 Walk in today or reply to reserve your pack before stocks run out!`;

  const whatsappMessage = [
    `🛍️ *${req.shopName}*`,
    hook,
    "",
    itemBullets,
    "",
    `💡 *Bonus Tip:* ${comboSuggestion}`,
    ctaLine,
  ].join("\n");

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return {
    headline: `Save up to ${maxDiscount}% Today at ${req.shopName}`,
    whatsappMessage,
    whatsappShareUrl,
    inStorePoster: {
      badge: `UP TO ${maxDiscount}% OFF • TODAY ONLY`,
      title: `${req.shopName} Local Flash Deal`,
      subtitle: `Fresh neighborhood savings for ${req.neighborhood}`,
      dealLines,
      footer: `Ask at the counter • While stocks last`,
    },
    comboSuggestion,
    source: "smart-template",
  };
}

/**
 * Generates hyperlocal promos using Google Gemini when GEMINI_API_KEY is
 * configured on the server, falling back seamlessly to the smart template.
 */
export async function generateHyperlocalPromo(
  req: PromoRequest
): Promise<GeneratedPromo> {
  const baseline = buildDeterministicPromo(req);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return baseline;
  }

  try {
    const itemSummary = baseline.inStorePoster.dealLines
      .map(
        (d) =>
          `${d.name}: original ₹${d.originalPrice}, deal ₹${d.dealPrice} (${d.discountPct}% off, ${d.stockNote})`
      )
      .join("; ");

    const prompt = [
      `You are a hyperlocal retail marketing assistant for "${req.shopName}" (${req.shopType}) in "${req.neighborhood}".`,
      `Write a concise, warm, high-converting WhatsApp broadcast message (under 90 words) in ${req.language === "hinglish" ? "natural conversational Hinglish (Roman script Hindi + English)" : "English"} with tone "${req.tone}" for these deals: ${itemSummary}.`,
      `Include a short 1-sentence in-store counter bundle tip.`,
      `Return valid JSON with keys: "headline", "whatsappMessage", "comboSuggestion".`,
    ].join(" ");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
      }
    );

    if (!response.ok) {
      return baseline;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return baseline;
    }

    const parsed = JSON.parse(rawText) as {
      headline?: string;
      whatsappMessage?: string;
      comboSuggestion?: string;
    };

    if (!parsed.whatsappMessage) {
      return baseline;
    }

    return {
      ...baseline,
      headline: parsed.headline || baseline.headline,
      whatsappMessage: parsed.whatsappMessage,
      whatsappShareUrl: `https://wa.me/?text=${encodeURIComponent(parsed.whatsappMessage)}`,
      comboSuggestion: parsed.comboSuggestion || baseline.comboSuggestion,
      source: "gemini",
    };
  } catch {
    return baseline;
  }
}

/**
 * Builds a ready-to-send WhatsApp supplier reorder message for all SKUs
 * flagged with STOCKOUT_RISK so shop owners can restock fast movers in one click.
 */
export function buildSupplierReorderMessage(
  shopName: string,
  items: TriagedItem[]
): string {
  const stockoutItems = items.filter((i) => i.status === "STOCKOUT_RISK");
  if (stockoutItems.length === 0) {
    return "";
  }

  const lines = stockoutItems.map(
    (item) =>
      `• *${item.name}* — Order *${item.suggestedReorderQty} ${item.unit}* (Only ${item.stockQty} ${item.unit} left, selling ${item.dailyVelocity}/day)`
  );

  return [
    `📦 *Restock Order — ${shopName}*`,
    `Hi, please send the following fast-moving items for tomorrow's delivery:`,
    "",
    ...lines,
    "",
    `Please confirm availability & dispatch time. Thank you!`,
  ].join("\n");
}
