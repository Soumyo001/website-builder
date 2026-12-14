import { z } from "zod";

/**
 * Contract shared by the mock backend (route handler) and the client.
 * The client validates every response against these schemas, exactly as it would with a real API.
 */

export const PROPERTY_TYPES = ["Villa", "Apartment", "Cottage", "Beach House", "Loft", "Resort"] as const;

export const propertySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** City / area shown on the card and used by the location filter. */
  location: z.string().min(1),
  country: z.string().min(1),
  type: z.enum(PROPERTY_TYPES),
  /** Nightly price in USD. */
  price: z.number().positive(),
  /** 0–5, one decimal. */
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),
  image: z.string().min(1),
  bedrooms: z.number().int().positive(),
  /** Guest capacity. */
  guests: z.number().int().positive(),
});

export type Property = z.infer<typeof propertySchema>;

export const propertySortSchema = z.enum(["price-asc", "price-desc", "rating-desc"]);
export type PropertySort = z.infer<typeof propertySortSchema>;

export const PROPERTY_LIMIT_RANGE = { min: 1, max: 24 } as const;

export interface PropertyQuery {
  /** Case-insensitive partial match on location or country. Empty = all locations. */
  location: string;
  /** null = default ("recommended") order. */
  sort: PropertySort | null;
  limit: number;
}

export const propertiesResponseSchema = z.object({
  items: z.array(propertySchema),
  /** Number of matches before the limit was applied. */
  total: z.number().int().nonnegative(),
});

export type PropertiesResponse = z.infer<typeof propertiesResponseSchema>;

export const apiErrorSchema = z.object({ error: z.string() });

/**
 * Locally generated backup image for a property (served by the mock backend).
 * Cards fall back to it if the real photo can't be loaded (offline, CDN outage, blocked host).
 */
export function propertyFallbackImagePath(id: string): string {
  return `/api/properties/${id}/image`;
}