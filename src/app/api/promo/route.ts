import { NextResponse } from "next/server";
import { parseJsonRequest } from "@/lib/api";
import { PromoRequestSchema } from "@/lib/schemas";
import { generateHyperlocalPromo } from "@/lib/promo";

export async function POST(request: Request) {
  const parsed = await parseJsonRequest(
    request,
    PromoRequestSchema,
    "Invalid promo request"
  );
  if (!parsed.success) {
    return parsed.response;
  }

  const promo = await generateHyperlocalPromo(parsed.data);
  return NextResponse.json(promo);
}
