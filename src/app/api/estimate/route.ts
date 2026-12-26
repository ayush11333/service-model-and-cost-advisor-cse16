import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/engine";
import { workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Accepts a workload JSON body and returns the full cost breakdown,
 * recommendation, elasticity simulation, mixed plan, and break-even analysis.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
      },
      { status: 400 }
    );
  }

  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed. Please check your workload inputs.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const estimate = estimateWorkload(parsed.data);
  return NextResponse.json(estimate, { status: 200 });
}
