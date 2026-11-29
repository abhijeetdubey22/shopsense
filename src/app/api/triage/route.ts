import { NextResponse } from "next/server";
import { TriageRequestSchema } from "@/lib/schemas";
import { triageInventory } from "@/lib/triage";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = TriageRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid inventory payload",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const report = triageInventory(parsed.data.items);
    return NextResponse.json({
      shopName: parsed.data.shopName,
      shopType: parsed.data.shopType,
      ...report,
    });
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body" },
      { status: 400 }
    );
  }
}
