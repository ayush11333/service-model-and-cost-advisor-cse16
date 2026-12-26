# CloudWise — 2 to 3 Minute Demo Video Script & Viva Prep

## Demo Video Script (Target: ~2 min 45 sec)

### 0:00 – 0:25 · Intro & Live Health Check
- Show the live deployed **CloudWise** homepage.
- Open `/health` in a new tab and point out the exact JSON:
  `{ "roll_no": "<YOUR_ROLL_NO>", "problem": 2, "commit": "<7-char-sha>" }`
- Briefly state: *"CloudWise is my Problem 2 submission for Cloud Hackathon 2026 — it recommends a service model and deployment model, compares ABES Cloud costs, and simulates 24-hour elasticity."*

### 0:25 – 0:55 · Workload Form & AI Bonus
- Click the **Food Delivery Startup** template to show the 24-hour curve populate immediately.
- Type a plain-English prompt into the **AI Bonus** box (e.g., *"College exam portal for 4000 students, peak 900 req/s, 300 GB storage, data must stay on campus"*) and click **Auto-fill Form**.
- Show the updated inputs and point out how toggling **OS-level control** switches the recommendation to **IaaS**.

### 0:55 – 1:30 · Recommendation Engine & "How We Decide"
- Scroll to the **Recommendation Engine** card: highlight the recommended **Service Model**, **Deployment Model**, Rule IDs, and dynamic reasons.
- Open **`/how-we-decide`** briefly to show all rules (`SM-1..SM-5`, `DM-1..DM-4`), the Page 1 system parameters, and the ABES Cloud rate card loaded from one config file (`src/config/system.ts`).

### 1:30 – 2:00 · Cost Comparison, Elasticity Simulator & Bonus Features
- Return to `/`: show the **Monthly Cost Comparison** stacked bar chart and table (Compute, Storage, Transfer shown separately across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, On-Premise, and the bonus **Mixed Plan**).
- Show the **Elasticity Simulator**: point out over-provisioning waste %, money saved by scaling, and the red **SLA breach hours** caused by the 1-hour scale-up delay.
- Briefly point out the **Break-Even Chart** (month on-premise overtakes cloud), **Mixed Plan** hourly reserved + burst chart, and click **Export PDF Report**.

### 2:00 – 2:30 · Cloud Database Save, Shareable URL & Side-by-Side Compare
- Click **Save & Share Scenario** → copy the generated `/scenario/{id}` URL and open it in a new tab.
- Visit **`/scenarios`**, select two saved scenarios, and click **Compare Selected** to show the `/compare` overlay chart and metric delta table.

### 2:30 – 2:45 · API & Wrap-Up
- Show `POST /api/estimate` in README (or Postman/curl) returning full JSON cost breakdown.
- Mention zero-cost stack: Vercel Hobby (PaaS frontend + serverless API), Neon/Supabase Free Postgres (DBaaS), GitHub (SaaS), no card entered.

---

## 3-Minute Viva Quick-Prep Cheat Sheet

1. **Where are the Page 1 system parameters?**
   - Single file: `src/config/system.ts` (`targetUtilisation: 0.7`, `minInstances: 1`, `scaleUpDelayHours: 1`, full ABES Cloud rate card).
2. **Where is the elasticity formula?**
   - `calculateInstancesNeeded()` in `src/lib/engine.ts`:
     `Math.max(minInstances, Math.ceil(rps / (capacityRps * targetUtilisation)))`.
3. **How are SLA breach hours computed?**
   - `simulateElasticity()` in `src/lib/engine.ts`: in a repeating 24-hour cycle, instances ready in hour `h` come from hour `(h - 1) mod 24`. Whenever `needed[h] > available[h]`, hour `h` is flagged as an SLA breach hour.
4. **How does the app cope with 800 students at once?**
   - Frontend & `POST /api/estimate` are stateless serverless functions on Vercel (auto-scale horizontally). The first bottleneck is **Postgres connections** on `/api/scenarios`; mitigated with pooled connections (`pg` pool `max: 5`) and an index on `created_at DESC`.
5. **Likely live change during viva:**
   - Evaluator asks you to change `targetUtilisation` from `0.7` to `0.6` or `minInstances` from `1` to `2` in `src/config/system.ts`, then commit & push so Vercel redeploys and `/health` reflects the new commit SHA!
