import { Pool } from "pg";
import crypto from "node:crypto";
import type { EstimateResponse, SavedScenarioRecord, WorkloadInput } from "./types";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Cloud database is not configured. Set DATABASE_URL (Neon or Supabase Postgres free tier) in your environment variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

declare global {
  // Reuse connection pool across serverless warm invocations
  // eslint-disable-next-line no-var
  var __cloudwisePool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseSchemaReady: Promise<void> | undefined;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseNotConfiguredError();
  }

  if (!global.__cloudwisePool) {
    const needsSsl =
      connectionString.includes("sslmode=require") ||
      connectionString.includes("neon.tech") ||
      connectionString.includes("supabase.co") ||
      connectionString.includes("supabase.com");

    global.__cloudwisePool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return global.__cloudwisePool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  if (!global.__cloudwiseSchemaReady) {
    global.__cloudwiseSchemaReady = pool
      .query(
        `
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          workload_json JSONB NOT NULL,
          estimate_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
          ON scenarios (created_at DESC);
      `
      )
      .then(() => undefined)
      .catch((err) => {
        global.__cloudwiseSchemaReady = undefined;
        throw err;
      });
  }
  await global.__cloudwiseSchemaReady;
}

function mapRow(row: {
  id: string;
  name: string;
  description: string;
  workload_json: WorkloadInput;
  estimate_json: EstimateResponse;
  created_at: Date | string;
}): SavedScenarioRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    workload: row.workload_json,
    estimate: row.estimate_json,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function generateScenarioId(): string {
  // Short URL-friendly ID (10 hex chars)
  return crypto.randomBytes(5).toString("hex");
}

export async function createScenario(
  workload: WorkloadInput,
  estimate: EstimateResponse
): Promise<SavedScenarioRecord> {
  const pool = getPool();
  await ensureSchema(pool);

  const id = generateScenarioId();
  const name = workload.name?.trim() || "Untitled Workload";
  const description = workload.description?.trim() || "";

  const result = await pool.query(
    `
    INSERT INTO scenarios (id, name, description, workload_json, estimate_json)
    VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
    RETURNING id, name, description, workload_json, estimate_json, created_at
    `,
    [id, name, description, JSON.stringify(workload), JSON.stringify(estimate)]
  );

  return mapRow(result.rows[0]);
}

export async function listScenarios(
  limit = 50
): Promise<SavedScenarioRecord[]> {
  const pool = getPool();
  await ensureSchema(pool);

  const safeLimit = Math.max(1, Math.min(100, limit));
  const result = await pool.query(
    `
    SELECT id, name, description, workload_json, estimate_json, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT $1
    `,
    [safeLimit]
  );

  return result.rows.map(mapRow);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const pool = getPool();
  await ensureSchema(pool);

  const result = await pool.query(
    `
    SELECT id, name, description, workload_json, estimate_json, created_at
    FROM scenarios
    WHERE id = $1
    LIMIT 1
    `,
    [id]
  );

  if (result.rows.length === 0) return null;
  return mapRow(result.rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const pool = getPool();
  await ensureSchema(pool);

  const result = await pool.query(`DELETE FROM scenarios WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}
