"use client";

import { useEffect, useRef, useState } from "react";
import { FileSpreadsheet, Plus, X } from "lucide-react";
import { InventoryItemInputSchema, type InventoryItemInput } from "@/lib/schemas";
import { parseInventoryCsv } from "@/lib/csv";

const MAX_CSV_FILE_BYTES = 1_000_000;

interface InventoryInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItem: (item: InventoryItemInput) => void;
  onImportItems: (items: InventoryItemInput[]) => void;
}

const SAMPLE_CSV = `name,category,stockQty,unit,unitPrice,dailyVelocity,daysToExpiry
Organic Curd (400g),Dairy,20,cups,55,4,2
Masala Oats (500g),Breakfast,35,packs,190,0.4,120
Brown Bread,Bakery,4,loaves,50,10,3`;

export function InventoryInputModal({
  isOpen,
  onClose,
  onAddItem,
  onImportItems,
}: InventoryInputModalProps) {
  const [mode, setMode] = useState<"manual" | "csv">("manual");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [stockQty, setStockQty] = useState("15");
  const [unit, setUnit] = useState("pcs");
  const [unitPrice, setUnitPrice] = useState("100");
  const [dailyVelocity, setDailyVelocity] = useState("2");
  const [daysToExpiry, setDaysToExpiry] = useState("5");
  const [formError, setFormError] = useState<string | null>(null);

  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === "manual") {
      nameInputRef.current?.focus();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, mode, onClose]);

  if (!isOpen) return null;

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = InventoryItemInputSchema.safeParse({
      name,
      category,
      stockQty,
      unit,
      unitPrice,
      dailyVelocity,
      daysToExpiry: daysToExpiry.trim() === "" ? null : daysToExpiry,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    onAddItem(parsed.data);
    setName("");
    onClose();
  }

  function handleCsvSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCsvErrors([]);
    const result = parseInventoryCsv(csvText);

    if (result.errors.length > 0 && result.items.length === 0) {
      setCsvErrors(result.errors);
      return;
    }

    if (result.items.length > 0) {
      onImportItems(result.items);
      if (result.errors.length === 0) {
        onClose();
      } else {
        setCsvErrors(result.errors);
      }
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_CSV_FILE_BYTES) {
      setCsvErrors(["CSV file exceeds 1 MB limit. Please upload a smaller file."]);
      return;
    }
    setCsvErrors([]);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = typeof event.target?.result === "string" ? event.target.result : "";
      setCsvText(text);
    };
    reader.readAsText(file);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="inventory-modal-title" className="text-lg font-bold text-slate-900">
            Update Daily Shop Inventory
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-2" role="tablist" aria-label="Inventory input method">
          <button
            id="tab-manual-sku"
            type="button"
            role="tab"
            aria-selected={mode === "manual"}
            aria-controls="panel-manual-sku"
            onClick={() => setMode("manual")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              mode === "manual"
                ? "bg-emerald-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Quick Add SKU
          </button>
          <button
            id="tab-csv-import"
            type="button"
            role="tab"
            aria-selected={mode === "csv"}
            aria-controls="panel-csv-import"
            onClick={() => setMode("csv")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              mode === "csv"
                ? "bg-emerald-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Import CSV / Sheet
          </button>
        </div>

        {mode === "manual" ? (
          <form
            id="panel-manual-sku"
            role="tabpanel"
            aria-labelledby="tab-manual-sku"
            onSubmit={handleManualSubmit}
            className="mt-4 space-y-3"
          >
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="sku-name" className="block text-xs font-semibold text-slate-700">
                  Item Name *
                </label>
                <input
                  ref={nameInputRef}
                  id="sku-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Fresh Paneer (200g)"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-category" className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <input
                  id="sku-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-unit" className="block text-xs font-semibold text-slate-700">
                  Unit
                </label>
                <input
                  id="sku-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="packs, loaves, pcs"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-qty" className="block text-xs font-semibold text-slate-700">
                  Stock on Hand *
                </label>
                <input
                  id="sku-qty"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-price" className="block text-xs font-semibold text-slate-700">
                  Unit Price (₹) *
                </label>
                <input
                  id="sku-price"
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-velocity" className="block text-xs font-semibold text-slate-700">
                  Avg Daily Sales (units/day)
                </label>
                <input
                  id="sku-velocity"
                  type="number"
                  min="0"
                  step="any"
                  value={dailyVelocity}
                  onChange={(e) => setDailyVelocity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sku-expiry" className="block text-xs font-semibold text-slate-700">
                  Days to Expiry (blank if none)
                </label>
                <input
                  id="sku-expiry"
                  type="number"
                  step="1"
                  value={daysToExpiry}
                  onChange={(e) => setDaysToExpiry(e.target.value)}
                  placeholder="e.g., 2"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Add & Triage
              </button>
            </div>
          </form>
        ) : (
          <form
            id="panel-csv-import"
            role="tabpanel"
            aria-labelledby="tab-csv-import"
            onSubmit={handleCsvSubmit}
            className="mt-4 space-y-3"
          >
            <div>
              <label htmlFor="csv-upload" className="block text-xs font-semibold text-slate-700">
                Upload .csv file (or paste rows below)
              </label>
              <input
                id="csv-upload"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
              />
            </div>

            <div>
              <label htmlFor="csv-textarea" className="block text-xs font-semibold text-slate-700">
                CSV Data
              </label>
              <textarea
                id="csv-textarea"
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 font-mono text-xs text-slate-900"
              />
            </div>

            {csvErrors.length > 0 && (
              <div
                role="alert"
                className="max-h-24 overflow-y-auto rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800"
              >
                {csvErrors.map((err, idx) => (
                  <p key={idx}>{err}</p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Import & Triage
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
