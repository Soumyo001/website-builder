import { z } from "zod";

/**
 * TravelAPI settings, read from server-side environment variables (.env.local).
 * They never reach the browser: none of them start with NEXT_PUBLIC_.
 */
const envSchema = z.object({
  TRAVEL_API_BASE_URL: z.url(),
  TRAVEL_API_ORIGIN: z.string().trim().min(1),
  PROPERTY_IMAGE_BASE_URL: z.url(),
  PROPERTY_IMAGE_TOKEN_BASE_URL: z.url(),
});

export interface TravelApiConfig {
  baseUrl: string;
  /** Sent as the Origin header, which the category endpoint requires. */
  origin: string;
  images: ImageBaseUrls;
}

export interface ImageBaseUrls {
  /** For image names that are file names ("…-0.jpg"). */
  file: string;
  /** For image names that are opaque tokens ("AzRT8x…="). */
  token: string;
}

export class TravelApiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TravelApiConfigError";
  }
}

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, "");

export function readTravelApiConfig(env: Record<string, string | undefined> = process.env): TravelApiConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    // Names only — never echo the values.
    const names = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
    throw new TravelApiConfigError(
      `Missing or invalid environment variables: ${names.join(", ")}. Copy .env.example to .env.local and fill them in.`,
    );
  }
  const vars = parsed.data;
  return {
    baseUrl: withoutTrailingSlash(vars.TRAVEL_API_BASE_URL),
    origin: vars.TRAVEL_API_ORIGIN,
    images: {
      file: withoutTrailingSlash(vars.PROPERTY_IMAGE_BASE_URL),
      token: withoutTrailingSlash(vars.PROPERTY_IMAGE_TOKEN_BASE_URL),
    },
  };
}