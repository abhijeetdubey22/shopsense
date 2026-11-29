import { InventoryItemInputSchema, type InventoryItemInput } from "./schemas";
import type { TriagedItem } from "./triage";

export interface CsvParseResult {
  items: InventoryItemInput[];
  errors: string[];
}

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV injection) when exporting or
 * normalizing untrusted cell values.
 */
export function sanitizeCsvCell(value: string): string {
  const trimmed = value.trim();
  if (FORMULA_PREFIX_PATTERN.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumnIndex(headers: string[], aliases: string[]): number {
  return headers.findIndex((h) => aliases.includes(h));
}

/**
 * Parses daily shop inventory CSV text into validated InventoryItemInput records.
 * Supports flexible column names and reports per-row validation errors safely.
 */
export function parseInventoryCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      items: [],
      errors: [
        "CSV must include a header row and at least one inventory item row.",
      ],
    };
  }

  const rawHeaders = splitCsvLine(lines[0]).map(normalizeHeader);
  const nameIdx = findColumnIndex(rawHeaders, ["name", "item", "product", "sku", "itemname"]);
  const categoryIdx = findColumnIndex(rawHeaders, ["category", "dept", "department", "type"]);
  const qtyIdx = findColumnIndex(rawHeaders, ["stockqty", "stock", "qty", "quantity", "onhand"]);
  const unitIdx = findColumnIndex(rawHeaders, ["unit", "uom", "pack"]);
  const priceIdx = findColumnIndex(rawHeaders, ["unitprice", "price", "mrp", "cost"]);
  const velocityIdx = findColumnIndex(rawHeaders, [
    "dailyvelocity",
    "velocity",
    "soldperday",
    "dailysales",
  ]);
  const expiryIdx = findColumnIndex(rawHeaders, [
    "daystoexpiry",
    "expiry",
    "expirydays",
    "shelflife",
  ]);

  if (nameIdx === -1 || qtyIdx === -1 || priceIdx === -1) {
    return {
      items: [],
      errors: [
        "Missing required columns. Expected at least: name, stockQty (or qty), and unitPrice (or price).",
      ],
    };
  }

  const items: InventoryItemInput[] = [];
  const errors: string[] = [];

  for (let rowIndex = 1; rowIndex < lines.length; rowIndex += 1) {
    const cells = splitCsvLine(lines[rowIndex]);
    const rawExpiry = expiryIdx !== -1 ? cells[expiryIdx] : "";
    const parsedExpiry =
      rawExpiry === "" || rawExpiry.toLowerCase() === "na" || rawExpiry.toLowerCase() === "none"
        ? null
        : rawExpiry;

    const candidate = {
      name: sanitizeCsvCell(cells[nameIdx] ?? ""),
      category: sanitizeCsvCell(
        (categoryIdx !== -1 ? cells[categoryIdx] : "") || "General"
      ),
      stockQty: cells[qtyIdx] ?? "",
      unit: sanitizeCsvCell((unitIdx !== -1 ? cells[unitIdx] : "") || "pcs"),
      unitPrice: cells[priceIdx] ?? "",
      dailyVelocity: velocityIdx !== -1 && cells[velocityIdx] !== "" ? cells[velocityIdx] : 1,
      daysToExpiry: parsedExpiry,
    };

    const result = InventoryItemInputSchema.safeParse(candidate);
    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message ?? "Invalid row data";
      errors.push(`Row ${rowIndex + 1}: ${firstIssue}`);
    } else {
      items.push(result.data);
    }
  }

  return { items, errors };
}

function escapeCsvField(value: string | number | null): string {
  const str = value === null ? "" : sanitizeCsvCell(String(value));
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports triaged inventory items into a safe, formula-injection-free CSV string.
 */
export function exportTriageCsv(items: TriagedItem[]): string {
  const headers = [
    "Name",
    "Category",
    "Status",
    "StockQty",
    "Unit",
    "UnitPrice",
    "DailyVelocity",
    "DaysToExpiry",
    "SuggestedDiscountPct",
    "ReorderQty",
    "Action",
  ];

  const rows = items.map((item) =>
    [
      escapeCsvField(item.name),
      escapeCsvField(item.category),
      escapeCsvField(item.status),
      escapeCsvField(item.stockQty),
      escapeCsvField(item.unit),
      escapeCsvField(item.unitPrice),
      escapeCsvField(item.dailyVelocity),
      escapeCsvField(item.daysToExpiry),
      escapeCsvField(item.suggestedDiscountPct),
      escapeCsvField(item.suggestedReorderQty),
      escapeCsvField(item.actionLabel),
    ].join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}
