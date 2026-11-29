"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Check,
  Copy,
  ExternalLink,
  PackagePlus,
  Plus,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { exportTriageCsv } from "@/lib/csv";
import { SHOP_PRESETS } from "@/lib/presets";
import {
  buildDeterministicPromo,
  buildSupplierReorderMessage,
  type GeneratedPromo,
} from "@/lib/promo";
import type {
  InventoryItemInput,
  PromoLanguage,
  PromoTone,
  ShopType,
} from "@/lib/schemas";
import { buildSkuId, triageInventory, type TriagedItem } from "@/lib/triage";
import { useCopyFeedback } from "@/lib/useCopyFeedback";
import { KpiCards } from "./KpiCards";
import { PromoStudio } from "./PromoStudio";
import { TriageTable, type StatusFilter } from "./TriageTable";

const InventoryInputModal = dynamic(
  () => import("./InventoryInputModal").then((mod) => mod.InventoryInputModal),
  { ssr: false }
);

const SHOP_TYPE_KEYS: ShopType[] = ["grocery", "bakery", "pharmacy", "boutique"];

function getInitialPromoIds(items: TriagedItem[]): string[] {
  return items
    .filter((i) => i.status === "EXPIRING_SOON" || i.status === "DEAD_STOCK")
    .slice(0, 3)
    .map((i) => i.id);
}

function findAnchorItem(items: TriagedItem[]): TriagedItem | undefined {
  return items.find(
    (i) =>
      i.status === "STOCKOUT_RISK" ||
      (i.status === "HEALTHY" && i.dailyVelocity >= 3)
  );
}

function buildInitialPresetPromo(
  shopName: string,
  shopType: ShopType,
  neighborhood: string,
  items: TriagedItem[],
  selectedIdSet: ReadonlySet<string>
): GeneratedPromo | null {
  const selected = items.filter((item) => selectedIdSet.has(item.id));
  if (selected.length === 0) return null;

  return buildDeterministicPromo({
    shopName,
    shopType,
    neighborhood,
    tone: "friendly",
    language: "english",
    items: selected,
    anchorItemName: findAnchorItem(items)?.name,
  });
}

export function ShopSenseDashboard() {
  const defaultPreset = SHOP_PRESETS.grocery;

  const [shopType, setShopType] = useState<ShopType>("grocery");
  const [shopName, setShopName] = useState(defaultPreset.shopName);
  const [neighborhood, setNeighborhood] = useState(defaultPreset.neighborhood);
  const [rawItems, setRawItems] = useState<InventoryItemInput[]>(
    defaultPreset.items
  );

  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { copied: reorderCopied, copyText: copyReorderText } = useCopyFeedback();

  const report = useMemo(() => triageInventory(rawItems), [rawItems]);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    getInitialPromoIds(report.items)
  );
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const [isGenerating, setIsGenerating] = useState(false);

  const anchorItem = useMemo(
    () => findAnchorItem(report.items),
    [report.items]
  );

  const selectedItems = useMemo(
    () => report.items.filter((item) => selectedIdSet.has(item.id)),
    [report.items, selectedIdSet]
  );

  const [promo, setPromo] = useState<GeneratedPromo | null>(() =>
    buildInitialPresetPromo(
      defaultPreset.shopName,
      "grocery",
      defaultPreset.neighborhood,
      report.items,
      new Set(getInitialPromoIds(report.items))
    )
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.items.filter((item) => {
      const matchesStatus =
        activeFilter === "ALL" || item.status === activeFilter;
      const matchesQuery =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [report.items, activeFilter, searchQuery]);

  const counts = useMemo<Record<StatusFilter, number>>(
    () => ({
      ALL: report.summary.totalSkus,
      EXPIRING_SOON: report.summary.expiringCount,
      DEAD_STOCK: report.summary.deadStockCount,
      STOCKOUT_RISK: report.summary.stockoutCount,
      HEALTHY: report.summary.healthyCount,
    }),
    [report.summary]
  );

  const reorderMessage = useMemo(
    () => buildSupplierReorderMessage(shopName, report.items),
    [shopName, report.items]
  );

  const handleCopyReorder = useCallback(() => {
    if (reorderMessage) {
      void copyReorderText(reorderMessage);
    }
  }, [reorderMessage, copyReorderText]);

  const handlePresetChange = useCallback((nextType: ShopType) => {
    const preset = SHOP_PRESETS[nextType];
    const nextReport = triageInventory(preset.items);
    const nextSelectedIds = getInitialPromoIds(nextReport.items);

    setShopType(nextType);
    setShopName(preset.shopName);
    setNeighborhood(preset.neighborhood);
    setRawItems(preset.items);
    setSelectedIds(nextSelectedIds);
    setActiveFilter("ALL");
    setSearchQuery("");
    setPromo(
      buildInitialPresetPromo(
        preset.shopName,
        nextType,
        preset.neighborhood,
        nextReport.items,
        new Set(nextSelectedIds)
      )
    );
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleQuickPromote = useCallback(
    (item: TriagedItem) => {
      setSelectedIds([item.id]);
      setPromo(
        buildDeterministicPromo({
          shopName,
          shopType,
          neighborhood,
          tone: item.status === "EXPIRING_SOON" ? "urgent" : "friendly",
          language: "english",
          items: [item],
          anchorItemName: anchorItem?.name,
        })
      );
    },
    [shopName, shopType, neighborhood, anchorItem?.name]
  );

  const handleAddItem = useCallback((item: InventoryItemInput) => {
    setRawItems((prev) => [
      { ...item, id: `custom-${Date.now()}` },
      ...prev,
    ]);
  }, []);

  const handleImportItems = useCallback((items: InventoryItemInput[]) => {
    const now = Date.now();
    const tagged = items.map((item, idx) => ({
      ...item,
      id: `csv-${now}-${idx}`,
    }));
    setRawItems((prev) => [...tagged, ...prev]);
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setRawItems((prev) =>
      prev.filter((item, idx) => (item.id || buildSkuId(item.name, idx)) !== id)
    );
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
  }, []);

  const handleExportCsv = useCallback(() => {
    const csv = exportTriageCsv(report.items);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-triage.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [report.items, shopName]);

  const handleGeneratePromo = useCallback(
    async (
      tone: PromoTone,
      customDiscountPct?: number,
      language: PromoLanguage = "english"
    ) => {
      if (selectedItems.length === 0) return;
      setIsGenerating(true);

      const payload = {
        shopName,
        shopType,
        neighborhood,
        tone,
        language,
        customDiscountPct,
        items: selectedItems,
        anchorItemName: anchorItem?.name,
      };

      try {
        const res = await fetch("/api/promo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as GeneratedPromo;
          setPromo(data);
        } else {
          setPromo(buildDeterministicPromo(payload));
        }
      } catch {
        setPromo(buildDeterministicPromo(payload));
      } finally {
        setIsGenerating(false);
      }
    },
    [selectedItems, shopName, shopType, neighborhood, anchorItem?.name]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs"
              aria-hidden="true"
            >
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  ShopSense
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  AI Inventory &amp; Promo Assistant
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Automated stock triage &amp; hyperlocal WhatsApp / in-store promos for local shops
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Shop type presets" className="flex flex-wrap gap-1.5">
              {SHOP_TYPE_KEYS.map((key) => {
                const preset = SHOP_PRESETS[key];
                const isActive = shopType === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handlePresetChange(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add / Import Stock
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <KpiCards summary={report.summary} />

        {reorderMessage && (
          <section
            aria-label="Supplier restock order"
            className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700" aria-hidden="true">
                <PackagePlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-indigo-950">
                  {report.summary.stockoutCount}{" "}
                  {report.summary.stockoutCount === 1
                    ? "Fast-Moving Item"
                    : "Fast-Moving Items"}{" "}
                  Running Low
                </h2>
                <p className="text-xs text-indigo-800">
                  Prevent unexpected stockouts—send a 1-click 7-day restock list to your supplier.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyReorder}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-900 hover:bg-indigo-100"
              >
                {reorderCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Reorder List Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Supplier Reorder List
                  </>
                )}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(reorderMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Send via WhatsApp
              </a>
              <span className="sr-only" aria-live="polite">
                {reorderCopied ? "Supplier reorder list copied to clipboard" : ""}
              </span>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 xl:col-span-8">
            <TriageTable
              items={filteredItems}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedIdSet={selectedIdSet}
              onToggleSelect={handleToggleSelect}
              onQuickPromote={handleQuickPromote}
              onRemoveItem={handleRemoveItem}
              onExportCsv={handleExportCsv}
              counts={counts}
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <PromoStudio
              shopName={shopName}
              shopType={shopType}
              neighborhood={neighborhood}
              onShopNameChange={setShopName}
              onNeighborhoodChange={setNeighborhood}
              selectedItems={selectedItems}
              anchorItemName={anchorItem?.name}
              promo={promo}
              isGenerating={isGenerating}
              onGenerate={handleGeneratePromo}
            />
          </div>
        </div>
      </main>

      {isModalOpen && (
        <InventoryInputModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onAddItem={handleAddItem}
          onImportItems={handleImportItems}
        />
      )}
    </div>
  );
}
