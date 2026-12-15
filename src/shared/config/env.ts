import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.url(),
  VITE_MAP_STYLE_URL: z.url(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid frontend environment configuration: ${details}`);
}

export const env = {
  apiUrl: parsed.data.VITE_API_URL,
  mapStyleUrl: parsed.data.VITE_MAP_STYLE_URL,
} as const;
