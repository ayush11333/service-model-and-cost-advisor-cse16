import { NextRequest, NextResponse } from "next/server";
import {
  createScenario,
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
  listScenarios,
} from "@/lib/db";
import { estimateWorkload } from "@/lib/engine";
import { workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function dbErrorResponse(err: unknown) {
  if (err instanceof DatabaseNotConfiguredError) {
    return NextResponse.json(
      {
        error: err.message,
        code: "DB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }
  console.error("[scenarios API error]", err);
  return NextResponse.json(
    { error: "Database operation failed. Please try again later." },
    { status: 500 }
  );
}

export async function GET(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloud database is not configured. Set DATABASE_URL (Neon or Supabase Postgres) in environment variables.",
        code: "DB_NOT_CONFIGURED",
        scenarios: [],
      },
      { status: 503 }
    );
  }

  try {
    const limitParam = req.nextUrl.searchParams.get("limit");
    const limit = limitParam ? Number(limitParam) : 50;
    const scenarios = await listScenarios(Number.isFinite(limit) ? limit : 50);
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    return dbErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloud database is not configured. Set DATABASE_URL (Neon or Supabase Postgres) to save shareable scenarios.",
        code: "DB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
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

  try {
    const estimate = estimateWorkload(parsed.data);
    const saved = await createScenario(parsed.data, estimate);
    const sharePath = `/scenario/${saved.id}`;
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
      req.nextUrl.origin;

    return NextResponse.json(
      {
        id: saved.id,
        url: `${origin}${sharePath}`,
        path: sharePath,
        scenario: saved,
      },
      { status: 201 }
    );
  } catch (err) {
    return dbErrorResponse(err);
  }
}
