import { z } from "zod";

export const workloadSchema = z.object({
  name: z.string().trim().max(120).optional().default("Untitled Workload"),
  description: z.string().trim().max(500).optional().default(""),
  users: z.coerce
    .number({ invalid_type_error: "Users must be a number" })
    .finite()
    .int("Users must be a whole number")
    .min(1, "Users must be at least 1")
    .max(10_000_000, "Users must be 10,000,000 or less"),
  trafficCurve: z
    .array(
      z.coerce
        .number({ invalid_type_error: "Each hourly traffic value must be a number" })
        .finite()
        .min(0, "Traffic req/s cannot be negative")
        .max(100_000, "Traffic req/s must be 100,000 or less")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (0 to 23)"),
  storageGb: z.coerce
    .number({ invalid_type_error: "Storage must be a number" })
    .finite()
    .min(0, "Storage cannot be negative")
    .max(1_000_000, "Storage must be 1,000,000 GB or less"),
  dataOutGb: z.coerce
    .number({ invalid_type_error: "Data transfer out must be a number" })
    .finite()
    .min(0, "Data transfer out cannot be negative")
    .max(10_000_000, "Data transfer out must be 10,000,000 GB or less"),
  osLevelControl: z.boolean().default(false),
  dataOnCampus: z.boolean().default(false),
  communityShared: z.boolean().optional().default(false),
});

export type ValidatedWorkload = z.infer<typeof workloadSchema>;
