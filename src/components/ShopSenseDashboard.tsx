"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";
import dynamic from "next/dynamic";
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
import { DashboardHeader } from "./DashboardHeader";
import { KpiCards } from "./KpiCards";
import { PromoStudio } from "./PromoStudio";
import { SupplierReorderBanner } from "./SupplierReorderBanner";
import { TriageTable, type StatusFilter } from "./TriageTable";

const InventoryInputModal = dynamic(
  () => import("./InventoryInputModal").then((mod) => mod.InventoryInputModal),
  { ssr: false }
);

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
  const deferredSearchQuery = useDeferredValue(searchQuery);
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
    const q = deferredSearchQuery.trim().toLowerCase();
    return report.items.filter((item) => {
      const matchesStatus =
        activeFilter === "ALL" || item.status === activeFilter;
      const matchesQuery =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [report.items, activeFilter, deferredSearchQuery]);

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

  const handleOpenModal = useCallback(() => setIsModalOpen(true), []);
  const handleCloseModal = useCallback(() => setIsModalOpen(false), []);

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
      <DashboardHeader
        shopType={shopType}
        onPresetChange={handlePresetChange}
        onOpenModal={handleOpenModal}
      />

      <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <KpiCards summary={report.summary} />

        <SupplierReorderBanner
          stockoutCount={report.summary.stockoutCount}
          reorderMessage={reorderMessage}
          reorderCopied={reorderCopied}
          onCopyReorder={handleCopyReorder}
        />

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
          onClose={handleCloseModal}
          onAddItem={handleAddItem}
          onImportItems={handleImportItems}
        />
      )}
    </div>
  );
}
