import { execSync } from "node:child_process";
import path from "node:path";
import type { NextConfig } from "next";

function getCommitSha(): string {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.COMMIT_REF;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim().slice(0, 7);
  }
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd()),
  env: {
    NEXT_PUBLIC_BUILD_COMMIT: getCommitSha(),
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
