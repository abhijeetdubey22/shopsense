import { NextResponse } from "next/server";
import { parseJsonRequest } from "@/lib/api";
import { TriageRequestSchema } from "@/lib/schemas";
import { triageInventory } from "@/lib/triage";

export async function POST(request: Request) {
  const parsed = await parseJsonRequest(
    request,
    TriageRequestSchema,
    "Invalid inventory payload"
  );
  if (!parsed.success) {
    return parsed.response;
  }

  const report = triageInventory(parsed.data.items);
  return NextResponse.json({
    shopName: parsed.data.shopName,
    shopType: parsed.data.shopType,
    ...report,
  });
}
