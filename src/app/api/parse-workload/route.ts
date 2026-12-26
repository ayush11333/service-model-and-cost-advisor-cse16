import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseWorkloadFromEnglish } from "@/lib/nlp-parser";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, "Please write a short description of your workload (at least 5 characters).")
    .max(1500, "Description must be 1,500 characters or fewer."),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid input text.",
      },
      { status: 400 }
    );
  }

  const result = await parseWorkloadFromEnglish(parsed.data.text);
  return NextResponse.json(result, { status: 200 });
}
