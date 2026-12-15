import { z } from "zod";

/**
 * Contract between our /api/properties route and the browser.
 * The route builds these from the company TravelAPI; the client validates every response against them.
 */

export const propertySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** Area shown on the card, e.g. "Gulshan" or "Holiday Isle". */
  location: z.string().min(1),
  /** May be empty when the service doesn't say. */
  country: z.string(),
  /** e.g. "Condo", "House", "Apartment". */
  type: z.string().min(1),
  /** Nightly price in USD (the service sends no currency; USD is assumed). */
  price: z.number().positive(),
  /** 0–5, one decimal. null = no reviews yet. */
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().nonnegative().nullable(),
  /** Full image URL, or null when the service has no photo. */
  image: z.string().min(1).nullable(),
  /** 0 = studio. null = not provided. */
  bedrooms: z.number().int().nonnegative().nullable(),
  /** Guest capacity. null = not provided. */
  guests: z.number().int().positive().nullable(),
});

export type Property = z.infer<typeof propertySchema>;

export const propertySortSchema = z.enum(["price-asc", "price-desc", "rating-desc"]);
export type PropertySort = z.infer<typeof propertySortSchema>;

export const PROPERTY_LIMIT_RANGE = { min: 1, max: 24 } as const;

export interface PropertyQuery {
  /** Place to look up, as typed (e.g. "dhaka", "Cox's Bazar"). */
  location: string;
  /** null = default ("recommended") order. */
  sort: PropertySort | null;
  limit: number;
}

export const propertiesResponseSchema = z.object({
  /** The service's name for the place ("Dhaka"), or null when it wasn't found. */
  place: z.string().nullable(),
  items: z.array(propertySchema),
  /** Properties available before Total Tiles was applied (the TravelAPI sends at most 24 per place). */
  total: z.number().int().nonnegative(),
});

export type PropertiesResponse = z.infer<typeof propertiesResponseSchema>;

export const apiErrorSchema = z.object({ error: z.string() });

/** Shown when a property has no photo, or its photo fails to load. */
export const PROPERTY_PLACEHOLDER_IMAGE = "/images/property-placeholder.svg";