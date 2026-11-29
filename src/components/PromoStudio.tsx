"use client";

import { memo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Printer,
  Sparkles,
  Store,
} from "lucide-react";
import type { GeneratedPromo } from "@/lib/promo";
import type { PromoLanguage, PromoTone, ShopType } from "@/lib/schemas";
import type { TriagedItem } from "@/lib/triage";
import { useCopyFeedback } from "@/lib/useCopyFeedback";

interface PromoStudioProps {
  shopName: string;
  shopType: ShopType;
  neighborhood: string;
  onShopNameChange: (v: string) => void;
  onNeighborhoodChange: (v: string) => void;
  selectedItems: TriagedItem[];
  anchorItemName?: string;
  promo: GeneratedPromo | null;
  isGenerating: boolean;
  onGenerate: (
    tone: PromoTone,
    customDiscountPct?: number,
    language?: PromoLanguage
  ) => void;
}

export const PromoStudio = memo(function PromoStudio({
  shopName,
  neighborhood,
  onShopNameChange,
  onNeighborhoodChange,
  selectedItems,
  anchorItemName,
  promo,
  isGenerating,
  onGenerate,
}: PromoStudioProps) {
  const [tone, setTone] = useState<PromoTone>("friendly");
  const [language, setLanguage] = useState<PromoLanguage>("english");
  const [customDiscount, setCustomDiscount] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"whatsapp" | "poster">("whatsapp");
  const { copied, copyText } = useCopyFeedback();

  function handleCopyWhatsapp() {
    if (promo) {
      void copyText(promo.whatsappMessage);
    }
  }

  function handleGenerateClick(e: React.FormEvent) {
    e.preventDefault();
    const parsedDiscount =
      customDiscount.trim() !== "" ? Number(customDiscount) : undefined;
    onGenerate(
      tone,
      parsedDiscount && Number.isFinite(parsedDiscount) ? parsedDiscount : undefined,
      language
    );
  }

  return (
    <aside
      aria-label="Hyperlocal Promo Studio"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700" aria-hidden="true">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Hyperlocal Promo Studio
            </h2>
            <p className="text-xs text-slate-500">
              Convert excess &amp; near-expiry stock into local sales
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleGenerateClick} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="promo-shop-name" className="block text-xs font-semibold text-slate-700">
              Shop Name
            </label>
            <input
              id="promo-shop-name"
              type="text"
              required
              value={shopName}
              onChange={(e) => onShopNameChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="promo-neighborhood" className="block text-xs font-semibold text-slate-700">
              Neighborhood
            </label>
            <input
              id="promo-neighborhood"
              type="text"
              required
              value={neighborhood}
              onChange={(e) => onNeighborhoodChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="promo-tone" className="block text-xs font-semibold text-slate-700">
              Promo Tone
            </label>
            <select
              id="promo-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as PromoTone)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="friendly">Friendly Neighbor</option>
              <option value="urgent">Urgent Flash Sale</option>
              <option value="vip">VIP Regulars</option>
            </select>
          </div>
          <div>
            <label htmlFor="promo-language" className="block text-xs font-semibold text-slate-700">
              Language
            </label>
            <select
              id="promo-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as PromoLanguage)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="english">English</option>
              <option value="hinglish">Hinglish (Local)</option>
            </select>
          </div>
          <div>
            <label htmlFor="promo-discount" className="block text-xs font-semibold text-slate-700">
              Discount %
            </label>
            <input
              id="promo-discount"
              type="number"
              min="5"
              max="80"
              placeholder="Auto"
              value={customDiscount}
              onChange={(e) => setCustomDiscount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-2.5">
          <p className="text-xs font-semibold text-slate-700">
            Selected SKUs ({selectedItems.length})
          </p>
          {selectedItems.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500">
              Check items in the triage table to include them in this campaign.
            </p>
          ) : (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {selectedItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700"
                >
                  {item.name}
                </span>
              ))}
            </div>
          )}
          {anchorItemName && (
            <p className="mt-1.5 text-[11px] text-emerald-800">
              Bundle anchor detected: <strong>{anchorItemName}</strong>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={selectedItems.length === 0 || isGenerating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {isGenerating ? "Crafting Neighborhood Promo..." : "Generate Ready-to-Share Promo"}
        </button>
      </form>

      {promo && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex gap-2" role="tablist" aria-label="Promo output format">
            <button
              id="tab-whatsapp-promo"
              type="button"
              role="tab"
              aria-selected={activeTab === "whatsapp"}
              aria-controls="panel-whatsapp-promo"
              onClick={() => setActiveTab("whatsapp")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "whatsapp"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp Broadcast
            </button>
            <button
              id="tab-poster-promo"
              type="button"
              role="tab"
              aria-selected={activeTab === "poster"}
              aria-controls="panel-poster-promo"
              onClick={() => setActiveTab("poster")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "poster"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              In-Store Display
            </button>
          </div>

          {activeTab === "whatsapp" ? (
            <div
              id="panel-whatsapp-promo"
              role="tabpanel"
              aria-labelledby="tab-whatsapp-promo"
              className="mt-3 space-y-2.5"
            >
              <pre className="max-h-60 overflow-y-auto rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
                {promo.whatsappMessage}
              </pre>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyWhatsapp}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Message
                    </>
                  )}
                </button>
                <a
                  href={promo.whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Share on WhatsApp
                </a>
              </div>
              <span className="sr-only" aria-live="polite">
                {copied ? "WhatsApp promo message copied to clipboard" : ""}
              </span>
            </div>
          ) : (
            <div
              id="panel-poster-promo"
              role="tabpanel"
              aria-labelledby="tab-poster-promo"
              className="mt-3 space-y-2.5"
            >
              <div
                id="printable-poster"
                className="rounded-xl border-2 border-slate-900 bg-amber-50 p-4 text-slate-900"
              >
                <div className="inline-block rounded-full bg-rose-700 px-3 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">
                  {promo.inStorePoster.badge}
                </div>
                <h3 className="mt-2 text-lg font-extrabold tracking-tight">
                  {promo.inStorePoster.title}
                </h3>
                <p className="text-xs font-medium text-slate-700">
                  {promo.inStorePoster.subtitle}
                </p>

                <ul className="mt-3 space-y-2 border-y border-slate-300 py-2.5">
                  {promo.inStorePoster.dealLines.map((line) => (
                    <li
                      key={line.name}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{line.name}</p>
                        <p className="text-[11px] text-slate-600">{line.stockNote}</p>
                      </div>
                      <div className="text-right">
                        <span className="mr-1.5 text-[11px] text-slate-500 line-through">
                          ₹{line.originalPrice}
                        </span>
                        <span className="text-sm font-extrabold text-emerald-800">
                          ₹{line.dealPrice}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="mt-2.5 text-center text-[11px] font-semibold text-slate-700 uppercase">
                  {promo.inStorePoster.footer}
                </p>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print Shelf / Counter Poster
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
});
