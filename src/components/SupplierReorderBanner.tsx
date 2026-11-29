"use client";

import { memo } from "react";
import { Check, Copy, ExternalLink, PackagePlus } from "lucide-react";

interface SupplierReorderBannerProps {
  stockoutCount: number;
  reorderMessage: string;
  reorderCopied: boolean;
  onCopyReorder: () => void;
}

export const SupplierReorderBanner = memo(function SupplierReorderBanner({
  stockoutCount,
  reorderMessage,
  reorderCopied,
  onCopyReorder,
}: SupplierReorderBannerProps) {
  if (!reorderMessage) {
    return null;
  }

  return (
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
            {stockoutCount}{" "}
            {stockoutCount === 1 ? "Fast-Moving Item" : "Fast-Moving Items"}{" "}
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
          onClick={onCopyReorder}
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
  );
});
