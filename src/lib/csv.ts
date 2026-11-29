import { InventoryItemInputSchema, type InventoryItemInput } from "./schemas";
import type { TriagedItem } from "./triage";

export interface CsvParseResult {
  items: InventoryItemInput[];
  errors: string[];
}

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;
const MAX_CSV_ROWS = 500;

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

function buildHeaderIndexMap(headers: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < headers.length; i += 1) {
    if (!map.has(headers[i])) {
      map.set(headers[i], i);
    }
  }
  return map;
}

function findColumnIndex(
  headerMap: ReadonlyMap<string, number>,
  aliases: string[]
): number {
  for (const alias of aliases) {
    const idx = headerMap.get(alias);
    if (idx !== undefined) {
      return idx;
    }
  }
  return -1;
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
  const headerMap = buildHeaderIndexMap(rawHeaders);
  const nameIdx = findColumnIndex(headerMap, ["name", "item", "product", "sku", "itemname"]);
  const categoryIdx = findColumnIndex(headerMap, ["category", "dept", "department", "type"]);
  const qtyIdx = findColumnIndex(headerMap, ["stockqty", "stock", "qty", "quantity", "onhand"]);
  const unitIdx = findColumnIndex(headerMap, ["unit", "uom", "pack"]);
  const priceIdx = findColumnIndex(headerMap, ["unitprice", "price", "mrp", "cost"]);
  const velocityIdx = findColumnIndex(headerMap, [
    "dailyvelocity",
    "velocity",
    "soldperday",
    "dailysales",
  ]);
  const expiryIdx = findColumnIndex(headerMap, [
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

  if (lines.length - 1 > MAX_CSV_ROWS) {
    return {
      items: [],
      errors: [
        `CSV exceeds maximum of ${MAX_CSV_ROWS} inventory rows per import.`,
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
