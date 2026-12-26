# CloudWise — Service-Model and Cost Advisor

## 1. Project Overview

- **Project name:** CloudWise
- **Student name:** Ayush (`ayush11333`)
- **University roll number:** `YOUR_ROLL_NO` *(set `ROLL_NO` env var before deploying)*
- **Problem chosen:** Problem 2 — CloudWise (A service-model and cost advisor)
- **Summary:** Recommends cloud service and deployment models, compares simulated costs, and models 24-hour elasticity.

---

## 2. System Parameters

All system parameters and the fictional **ABES Cloud** rate card from Page 1 live in a single config file so they are easy to inspect and change:

- **Config file:** [`src/config/system.ts`](./src/config/system.ts)

| Parameter | Value |
|---|---|
| Target utilisation | `70%` (`0.7`) per instance |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1` hour (a new instance serves traffic only from the next hour) |
| Billing month | `30` days (`720` hours) |
| On-premise amortisation | `36` months |

**Formula implemented in `calculateInstancesNeeded()` (`src/lib/engine.ts`):**

```text
instances needed(h) = max(minInstances, ceil(requests_per_sec(h) ÷ (instance_capacity × targetUtilisation)))
```

**ABES Cloud Rate Card (simulated INR, nothing is billed):**

| Option | Price | Capacity |
|---|---|---|
| IaaS VM Small (2 vCPU, 4 GB) | ₹4 / hr | 100 req/s |
| IaaS VM Medium (4 vCPU, 8 GB) | ₹8 / hr | 200 req/s |
| IaaS VM Large (8 vCPU, 16 GB) | ₹16 / hr | 400 req/s |
| Reserved IaaS (any size) | 40% off, 720 hrs/mo | Same as on-demand |
| PaaS app instance | ₹6 / hr | 150 req/s |
| SaaS subscription | ₹150 / user / month | Unlimited |
| On-premise server (= VM Large) | ₹2,40,000 over 36 mo + ₹3,000 / mo upkeep | 400 req/s |
| Storage | ₹2 / GB-month | – |
| Data transfer out | ₹5 / GB | – |

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](./docs/architecture.png)

| Layer | Technology & Hosting | Service Model | Why this choice |
|---|---|---|---|
| **Frontend (UI)** | Next.js 15 (React 19, Tailwind CSS v4, Recharts) on **Vercel Hobby** | **PaaS** | Zero-config builds, global CDN, automatic TLS, free HTTPS hosting |
| **Backend (API)** | Next.js Route Handlers (`/health`, `/api/*`) as serverless functions on **Vercel Hobby** | **PaaS** (Serverless) | Stateless execution, scales to zero when idle, shares TypeScript engine with UI |
| **Database** | **Neon Postgres** or **Supabase Postgres** (via `pg` driver + `DATABASE_URL`) | **PaaS** (Managed DBaaS) | Persistent JSONB storage for saved scenarios across redeploys; no local disk state |
| **Object Storage** | Not required (PDF reports generated client-side with `jsPDF`) | – | Keeps deployment minimal and stateless |
| **Source Code & CI/CD** | **GitHub** public repository connected to Vercel | **SaaS** | Version control, commit-SHA stamping on `/health`, automatic deploys |
| **Optional AI Parser** | **Hugging Face Inference API** (optional, falls back to local deterministic parser) | **SaaS** | Card-free natural-language workload extraction |

**Stateless design:** Nothing is written to server memory or local disk. Every calculation runs purely from request input, and saved scenarios live exclusively in Postgres. No secrets are committed; only variable names appear in `.env.example`.

---

## 4. Proof of Zero Cost

Every service used runs on a permanent free tier:

- **Vercel Hobby** — free personal/non-commercial plan (100 GB bandwidth, 100k+ serverless calls/month).
- **Neon Free Postgres** *(or Supabase Free)* — 1 GB storage, 100 compute-hours/month, scales to zero (or 500 MB Supabase Postgres).
- **GitHub Free** — public repository and commit history.
- **Hugging Face Free Inference API** *(optional)* — free token, fallback works with no token at all.

> **Confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan or trial was started.

---

## 5. Scaling to 800 Users

If all 800 students open CloudWise at the exact same moment:

1. **What handles it smoothly:** The Next.js frontend is served from Vercel's edge CDN, and `POST /api/estimate` is pure CPU math (<1 ms, zero DB calls), so stateless serverless function instances automatically fan out horizontally to absorb sudden request bursts. PDF export runs in each student's browser, adding zero backend load.
2. **What fails first:** The **managed Postgres database connection limit** (Neon/Supabase free tier) when hundreds of students simultaneously save or list scenarios (`/api/scenarios`). Under sustained cold starts or unpooled connections, queries queue or hit connection timeouts first.
3. **How elasticity fixes it:**
   - **Frontend & API:** Serverless auto-scaling spawns parallel function instances on demand and scales back to zero when idle.
   - **Database:** Use the provider's pooled connection URL (PgBouncer / Neon pooler), keep `max: 5` per warm serverless pool (already set in `src/lib/db.ts`), index `created_at DESC` (already created), and cache `/scenarios` list responses briefly with `Cache-Control` / stale-while-revalidate headers if needed.

---

## 6. Setup and API

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (copy template, never commit .env.local)
cp .env.example .env.local

# 3. Run unit tests for all Page 1 formulas and rules
npm test

# 4. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables (from `.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | For saved scenarios | Neon or Supabase Postgres connection string |
| `ROLL_NO` | Yes | University roll number returned by `GET /health` |
| `GIT_COMMIT_SHA` | Optional | Overrides commit hash reported by `GET /health` (auto-set by Vercel) |
| `HF_API_TOKEN` | Optional | Free Hugging Face Inference API token for AI auto-fill bonus |
| `HF_MODEL` | Optional | Hugging Face model ID (defaults to `mistralai/Mistral-7B-Instruct-v0.3`) |
| `NEXT_PUBLIC_APP_URL` | Optional | Public origin used when building shareable `/scenario/{id}` links |

### API Endpoints

#### `GET /health` (mandatory evaluator endpoint — also aliased at `GET /api/health`)
Returns:
```json
{ "roll_no": "2300320100147", "problem": 2, "commit": "a1b2c3d" }
```

#### `POST /api/estimate`
Calculates service/deployment recommendation, monthly costs (compute, storage, transfer separated), 24-hour elasticity simulation with 1-hour scale-up delay, optimal mixed plan, and on-premise break-even month.

Example request:
```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CampusBite Food Delivery",
    "users": 1200,
    "trafficCurve": [30,18,10,8,10,18,40,85,120,95,140,360,520,480,210,130,150,240,460,620,580,340,160,75],
    "storageGb": 250,
    "dataOutGb": 900,
    "osLevelControl": false,
    "dataOnCampus": false
  }'
```

Returns `200 OK` JSON containing `workload`, `parameters`, `trafficStats`, `recommendation`, `costComparison`, `mixedPlan`, `elasticity`, and `breakEven`. Invalid inputs return `400 Bad Request` with detailed `zod` issue messages.

#### `GET /api/scenarios`
Lists saved scenarios from Postgres (ordered newest first). Returns `503` if `DATABASE_URL` is not configured.

#### `POST /api/scenarios`
Validates workload JSON, computes the estimate, stores both in Postgres, and returns `201 Created` with `{ id, path: "/scenario/{id}", url, scenario }`.

#### `GET /api/scenarios/{id}`
Returns one saved scenario by ID (`404` if missing, `400` if invalid format).

#### `DELETE /api/scenarios/{id}`
Deletes a saved scenario by ID.

#### `POST /api/parse-workload` *(Optional AI Bonus)*
Accepts `{ "text": "plain English description" }` and returns a structured workload object. Uses Hugging Face Inference API when `HF_API_TOKEN` is set, or falls back cleanly to a built-in deterministic parser.

---

## 7. Important Links

- **Live Demo (Frontend):** `https://<your-vercel-app>.vercel.app` *(update after deploying)*
- **Health Endpoint:** `https://<your-vercel-app>.vercel.app/health` *(update after deploying)*
- **GitHub Repository:** `https://github.com/ayush11333/service-model-and-cost-advisor-cse16`
- **Demo Video (2–3 min):** `https://<unlisted-youtube-or-drive-link>` *(add before submitting)*
- **Architecture Diagram:** [`docs/architecture.png`](./docs/architecture.png) *(also available as vector [`docs/architecture.svg`](./docs/architecture.svg))*
- **Demo Video Script & Viva Prep:** [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md)

---

## 8. Declaration

This project is my own individual work submitted for **Cloud Hackathon 2026 — Problem 2 (CloudWise)** at ABES Engineering College, Ghaziabad, and I can explain every file and calculation in the repository.

**AI tools used:** AI coding assistance (Antigravity / Gemini) was used to help scaffold the Next.js TypeScript codebase, cost engine, UI components, architecture diagram, and unit tests. All system parameters, rate card calculations, and deployment settings were verified against the Problem 2 specification.
