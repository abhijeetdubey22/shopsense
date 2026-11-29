import { NextResponse } from "next/server";
import { PromoRequestSchema } from "@/lib/schemas";
import { generateHyperlocalPromo } from "@/lib/promo";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = PromoRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid promo request",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const promo = await generateHyperlocalPromo(parsed.data);
    return NextResponse.json(promo);
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body" },
      { status: 400 }
    );
  }
}
