"use client";

import { memo } from "react";
import { Plus, ShoppingBag, Sparkles } from "lucide-react";
import { SHOP_PRESETS } from "@/lib/presets";
import type { ShopType } from "@/lib/schemas";

const SHOP_TYPE_KEYS: ShopType[] = ["grocery", "bakery", "pharmacy", "boutique"];

interface DashboardHeaderProps {
  shopType: ShopType;
  onPresetChange: (nextType: ShopType) => void;
  onOpenModal: () => void;
}

export const DashboardHeader = memo(function DashboardHeader({
  shopType,
  onPresetChange,
  onOpenModal,
}: DashboardHeaderProps) {
  return (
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
                  onClick={() => onPresetChange(key)}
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
            onClick={onOpenModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add / Import Stock
          </button>
        </div>
      </div>
    </header>
  );
});
