import { SYSTEM_PARAMETERS } from "@/config/system";

export function buildHealthPayload() {
  const rollNo = process.env.ROLL_NO?.trim() || "YOUR_ROLL_NO";
  const commitRaw =
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.GIT_COMMIT_SHA?.trim() ||
    process.env.RENDER_GIT_COMMIT?.trim() ||
    process.env.NEXT_PUBLIC_BUILD_COMMIT?.trim() ||
    "dev";

  return {
    roll_no: rollNo,
    problem: SYSTEM_PARAMETERS.problemNumber,
    commit: commitRaw.slice(0, 7),
  };
}
