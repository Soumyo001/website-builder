import {
  apiErrorSchema,
  propertiesResponseSchema,
  type PropertiesResponse,
  type PropertyQuery,
} from "@/lib/types/property";

export const PROPERTIES_ENDPOINT = "/api/properties";

/** Thrown for non-2xx responses, network failures and malformed payloads. */
export class PropertiesRequestError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "PropertiesRequestError";
    this.status = status;
  }
}

export interface FetchPropertiesOptions {
  signal?: AbortSignal;
  /** Testing aid: ask our API to fail on purpose. */
  simulate?: "error";
}

export function buildPropertiesUrl({ location, sort, limit }: PropertyQuery, simulate?: "error"): string {
  const params = new URLSearchParams();
  const trimmed = location.trim();
  if (trimmed) params.set("location", trimmed);
  if (sort) params.set("sort", sort);
  params.set("limit", String(limit));
  if (simulate) params.set("simulate", simulate);
  return `${PROPERTIES_ENDPOINT}?${params.toString()}`;
}

/**
 * Stable cache key for TanStack Query. Two sections with identical settings share
 * one request; changing any setting produces a new key and a new request.
 */
export function propertiesQueryKey({ location, sort, limit }: PropertyQuery) {
  return ["properties", location.trim().toLowerCase(), sort, limit] as const;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const parsed = apiErrorSchema.safeParse(await response.json());
    if (parsed.success) return parsed.data.error;
  } catch {
    // Non-JSON error body — fall through to a generic message.
  }
  return `Request failed with status ${response.status}`;
}

export async function fetchProperties(
  query: PropertyQuery,
  { signal, simulate }: FetchPropertiesOptions = {},
): Promise<PropertiesResponse> {
  let response: Response;
  try {
    response = await fetch(buildPropertiesUrl(query, simulate), { signal, headers: { Accept: "application/json" } });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new PropertiesRequestError("Could not reach the property service. Check your connection.");
  }

  if (!response.ok) {
    throw new PropertiesRequestError(await readErrorMessage(response), response.status);
  }

  const parsed = propertiesResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new PropertiesRequestError("The property service returned an unexpected response.", response.status);
  }
  return parsed.data;
}