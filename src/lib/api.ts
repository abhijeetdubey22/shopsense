import { NextResponse } from "next/server";
import type { z } from "zod";

export type ParsedRequestResult<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

/**
 * Safely parses a JSON request body and validates it against a Zod schema,
 * returning standardized 400 error responses on malformed JSON or validation failure.
 */
export async function parseJsonRequest<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
  validationErrorMessage: string
): Promise<ParsedRequestResult<z.infer<S>>> {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return {
        success: false,
        response: NextResponse.json(
          {
            error: validationErrorMessage,
            issues: parsed.error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
          { status: 400 }
        ),
      };
    }

    return { success: true, data: parsed.data as z.infer<S> };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Malformed JSON request body" },
        { status: 400 }
      ),
    };
  }
}
