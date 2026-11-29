"use client";

import { memo } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Flame,
  Megaphone,
  Search,
  Trash2,
} from "lucide-react";
import type { TriagedItem, TriageStatus } from "@/lib/triage";

export type StatusFilter = "ALL" | TriageStatus;

interface TriageTableProps {
  items: TriagedItem[];
  activeFilter: StatusFilter;
  onFilterChange: (filter: StatusFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedIdSet: ReadonlySet<string>;
  onToggleSelect: (id: string) => void;
  onQuickPromote: (item: TriagedItem) => void;
  onRemoveItem: (id: string) => void;
  onExportCsv: () => void;
  counts: Record<StatusFilter, number>;
}

const STATUS_META: Record<
  TriageStatus,
  {
    label: string;
    badgeClass: string;
    Icon: typeof Flame;
  }
> = {
  EXPIRING_SOON: {
    label: "Expiring Soon",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    Icon: Flame,
  },
  STOCKOUT_RISK: {
    label: "Stockout Risk",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    Icon: AlertTriangle,
  },
  DEAD_STOCK: {
    label: "Dead Stock",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    Icon: Archive,
  },
  HEALTHY: {
    label: "Healthy",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    Icon: CheckCircle2,
  },
};

const FILTER_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: "ALL", label: "All SKUs" },
  { key: "EXPIRING_SOON", label: "Expiring Soon" },
  { key: "DEAD_STOCK", label: "Dead Stock" },
  { key: "STOCKOUT_RISK", label: "Stockout Risk" },
  { key: "HEALTHY", label: "Healthy" },
];

export const TriageTable = memo(function TriageTable({
  items,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  selectedIdSet,
  onToggleSelect,
  onQuickPromote,
  onRemoveItem,
  onExportCsv,
  counts,
}: TriageTableProps) {
  return (
    <section
      aria-label="Automated stock triage list"
      className="rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by stock status">
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label} ({counts[tab.key]})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search
              className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search item or category..."
              aria-label="Search inventory items"
              className="w-full rounded-lg border border-slate-300 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <th scope="col" className="w-10 px-4 py-3">
                <span className="sr-only">Select for promo</span>
              </th>
              <th scope="col" className="px-3 py-3">
                Item &amp; Reason
              </th>
              <th scope="col" className="px-3 py-3">
                Triage Status
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Stock / Velocity
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Price
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Recommended Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                  No inventory items match this filter. Try switching filters or adding a SKU.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const meta = STATUS_META[item.status];
                const Icon = meta.Icon;
                const isSelected = selectedIdSet.has(item.id);
                const canPromote =
                  item.status === "EXPIRING_SOON" || item.status === "DEAD_STOCK";

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-slate-50/70 ${
                      isSelected ? "bg-emerald-50/40" : ""
                    }`}
                  >
                    <td className="px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(item.id)}
                        aria-label={`Select ${item.name} for promo`}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
                      />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.category} • {item.reason}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right align-top">
                      <div className="font-medium text-slate-900">
                        {item.stockQty} {item.unit}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.dailyVelocity}/day
                        {item.daysToExpiry !== null ? ` • ${item.daysToExpiry}d exp` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right align-top font-medium text-slate-900">
                      ₹{item.unitPrice}
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <div className="flex items-center justify-end gap-1.5">
                        {canPromote ? (
                          <button
                            type="button"
                            onClick={() => onQuickPromote(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.actionLabel}
                          </button>
                        ) : (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                            {item.actionLabel}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
});
