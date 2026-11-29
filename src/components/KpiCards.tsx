"use client";

import { memo } from "react";
import { AlertTriangle, Archive, Flame, IndianRupee } from "lucide-react";
import type { TriageSummary } from "@/lib/triage";

interface KpiCardsProps {
  summary: TriageSummary;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export const KpiCards = memo(function KpiCards({ summary }: KpiCardsProps) {
  const cards = [
    {
      label: "Expiring Soon",
      value: String(summary.expiringCount),
      subtext: "Need flash clearance",
      icon: Flame,
      accent: "border-rose-200 bg-rose-50/70 text-rose-800",
      iconBg: "bg-rose-100 text-rose-700",
    },
    {
      label: "Dead / Overstock",
      value: String(summary.deadStockCount),
      subtext: "Capital tied up on shelf",
      icon: Archive,
      accent: "border-amber-200 bg-amber-50/70 text-amber-900",
      iconBg: "bg-amber-100 text-amber-800",
    },
    {
      label: "Stockout Alerts",
      value: String(summary.stockoutCount),
      subtext: "Fast movers to reorder",
      icon: AlertTriangle,
      accent: "border-indigo-200 bg-indigo-50/70 text-indigo-900",
      iconBg: "bg-indigo-100 text-indigo-700",
    },
    {
      label: "Recoverable Value",
      value: formatInr(summary.potentialRecovery),
      subtext: `of ${formatInr(summary.revenueAtRisk)} at risk`,
      icon: IndianRupee,
      accent: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
      iconBg: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <section aria-label="Inventory health summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className={`rounded-xl border p-4 shadow-xs transition-shadow hover:shadow-sm ${card.accent}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide uppercase opacity-80">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight">
                  {card.value}
                </p>
                <p className="mt-1 text-xs opacity-85">{card.subtext}</p>
              </div>
              <div className={`rounded-lg p-2.5 ${card.iconBg}`} aria-hidden="true">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
});
