import type { WorkloadInput } from "./types";
import { workloadSchema } from "./validation";

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Deterministic natural-language parser fallback.
 * Ensures the Optional AI Bonus feature works cleanly even without an HF_API_TOKEN.
 */
export function parseWorkloadHeuristic(text: string): WorkloadInput {
  const lower = text.toLowerCase();

  // Users count
  const userMatch = lower.match(/(\d[\d,]*)\s*(k)?\s*(users?|students?|employees?|members?|people|customers?)/);
  let users = 500;
  if (userMatch) {
    const base = Number(userMatch[1].replace(/,/g, ""));
    users = Math.round(userMatch[2] ? base * 1000 : base);
  }

  // Storage GB / TB
  const storageMatch = lower.match(/(\d[\d,.]*)\s*(tb|gb)\s*(of\s*)?(storage|disk|database|db|files|data)?/);
  let storageGb = 200;
  if (storageMatch) {
    const val = Number(storageMatch[1].replace(/,/g, ""));
    storageGb = storageMatch[2] === "tb" ? Math.round(val * 1024) : Math.round(val);
  }

  // Data transfer out
  const egressMatch = lower.match(/(\d[\d,.]*)\s*(tb|gb)\s*(of\s*)?(egress|transfer|bandwidth|data[\s-]*out|traffic)/);
  let dataOutGb = 400;
  if (egressMatch) {
    const val = Number(egressMatch[1].replace(/,/g, ""));
    dataOutGb = egressMatch[2] === "tb" ? Math.round(val * 1024) : Math.round(val);
  } else if (storageMatch && !lower.includes("egress") && !lower.includes("transfer")) {
    dataOutGb = Math.max(100, Math.round(storageGb * 1.5));
  }

  // Explicit peak RPS
  const rpsMatch = lower.match(/(\d[\d,]*)\s*(req\/s|rps|requests?\s*per\s*second)/);
  const explicitPeakRps = rpsMatch ? Number(rpsMatch[1].replace(/,/g, "")) : null;

  // Booleans
  const osLevelControl =
    /\b(os|root|kernel|custom linux|docker|ssh|vm control|full control|gpu|daemon|low[- ]level)\b/.test(
      lower
    );
  const dataOnCampus =
    /\b(on[- ]?campus|on[- ]?prem|on[- ]?premise|local server|stay in college|university server|private|strict residency|cannot leave campus)\b/.test(
      lower
    );
  const communityShared =
    /\b(community|multiple colleges|shared across|consortium|inter[- ]college)\b/.test(
      lower
    );

  // Pick traffic curve shape from keywords
  let curve: number[];
  let name = "Custom Startup Workload";

  if (/\b(food|delivery|restaurant|meal|lunch|dinner|swiggy|zomato)\b/.test(lower)) {
    name = "Food Delivery Workload";
    curve = [
      25, 15, 10, 8, 10, 18, 35, 70, 100, 90, 130, 320,
      480, 440, 200, 120, 140, 220, 420, 560, 520, 310, 140, 65,
    ];
  } else if (/\b(exam|result|admission|counselling|registration|spike|burst|ticket)\b/.test(lower)) {
    name = "High-Burst Portal";
    curve = [
      10, 8, 6, 5, 6, 10, 18, 30, 60, 180, 720, 860,
      490, 280, 640, 380, 190, 110, 70, 45, 30, 22, 16, 12,
    ];
  } else if (/\b(erp|college|attendance|lms|university|campus|office|9\s*to\s*5|daytime)\b/.test(lower)) {
    name = "Campus / Office Portal";
    curve = [
      12, 8, 6, 6, 10, 18, 40, 90, 210, 360, 400, 350,
      290, 370, 410, 340, 240, 160, 100, 75, 55, 40, 26, 18,
    ];
  } else if (/\b(steady|24\/7|constant|always on|iot|stream|api|ml|inference)\b/.test(lower)) {
    name = "Steady 24/7 Service";
    curve = Array.from({ length: 24 }, (_, h) =>
      Math.round(200 + 35 * Math.sin((h / 24) * Math.PI * 2 - Math.PI / 2))
    );
  } else if (users <= 50) {
    name = "Small Team App";
    curve = [
      2, 1, 1, 1, 1, 2, 4, 10, 20, 34, 42, 38,
      28, 34, 40, 36, 26, 16, 10, 6, 4, 3, 2, 2,
    ];
  } else {
    curve = [
      20, 15, 12, 10, 14, 24, 48, 90, 160, 240, 280, 260,
      220, 250, 275, 245, 195, 150, 120, 95, 70, 50, 35, 25,
    ];
  }

  // Scale curve if explicit peak RPS was mentioned
  if (explicitPeakRps && explicitPeakRps > 0) {
    const currentPeak = Math.max(...curve);
    const scale = explicitPeakRps / currentPeak;
    curve = curve.map((v) => Math.max(0, Math.round(v * scale)));
  }

  return {
    name,
    description: text.trim().slice(0, 280),
    users: clamp(users, 1, 10_000_000),
    trafficCurve: curve,
    storageGb: clamp(storageGb, 0, 1_000_000),
    dataOutGb: clamp(dataOutGb, 0, 10_000_000),
    osLevelControl,
    dataOnCampus,
    communityShared,
  };
}

/**
 * Calls free Hugging Face Inference API when HF_API_TOKEN is set.
 * Falls back transparently to the local heuristic parser on missing token or error.
 */
export async function parseWorkloadFromEnglish(text: string): Promise<{
  workload: WorkloadInput;
  provider: "huggingface" | "heuristic";
  note: string;
}> {
  const token = process.env.HF_API_TOKEN?.trim();
  const model = process.env.HF_MODEL?.trim() || "mistralai/Mistral-7B-Instruct-v0.3";

  if (!token) {
    return {
      workload: parseWorkloadHeuristic(text),
      provider: "heuristic",
      note: "Parsed locally with built-in keyword parser (set HF_API_TOKEN for live Hugging Face LLM parsing).",
    };
  }

  const prompt = `Extract a JSON object describing a cloud workload from the text below.
Return ONLY valid JSON with these exact keys:
- name (string, concise)
- description (string, short)
- users (integer >= 1)
- trafficCurve (array of exactly 24 non-negative integers for hourly req/s from 00:00 to 23:00)
- storageGb (number >= 0)
- dataOutGb (number >= 0)
- osLevelControl (boolean)
- dataOnCampus (boolean)
- communityShared (boolean)

Workload description: """${text.trim()}"""
JSON:`;

  try {
    const res = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 450,
          temperature: 0.1,
          return_full_text: false,
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      throw new Error(`HF HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText: string = Array.isArray(data)
      ? data[0]?.generated_text ?? ""
      : data?.generated_text ?? "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON object found in model output");
    }

    const parsedJson = JSON.parse(jsonMatch[0]);
    const validated = workloadSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error("Model output failed schema validation");
    }

    return {
      workload: validated.data,
      provider: "huggingface",
      note: `Extracted using free Hugging Face model (${model}).`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return {
      workload: parseWorkloadHeuristic(text),
      provider: "heuristic",
      note: `Hugging Face call fell back to built-in parser (${message}).`,
    };
  }
}
