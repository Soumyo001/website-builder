import { z } from "zod";

/**
 * Contract between our /api/properties route and the browser.
 * The route builds these from the company TravelAPI; the client validates every response against them.
 */

/** The booking site a listing comes from; each has its own logo on the card. */
export const PROPERTY_PROVIDERS = ["vrbo", "booking", "expedia"] as const;
export const propertyProviderSchema = z.enum(PROPERTY_PROVIDERS);
export type PropertyProvider = z.infer<typeof propertyProviderSchema>;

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
  /** Guest review score out of 10, one decimal. null = no reviews yet. */
  rating: z.number().min(0).max(10).nullable(),
  reviewCount: z.number().int().nonnegative().nullable(),
  /** Full image URL, or null when the service has no photo. */
  image: z.string().min(1).nullable(),
  /** 0 = studio. null = not provided. */
  bedrooms: z.number().int().nonnegative().nullable(),
  /** null = not provided. */
  baths: z.number().nonnegative().nullable(),
  /** Guest capacity. null = not provided. */
  guests: z.number().int().positive().nullable(),
  /** Floor area in square feet. null = not provided. */
  areaSqFt: z.number().int().positive().nullable(),
  /** Hotel-style star class, 1 to 5. null = not rated. */
  stars: z.number().int().min(1).max(5).nullable(),
  /** The listing's wider area and neighbourhood, e.g. ["Orlando", "Windsor Hills"]. */
  areas: z.array(z.string().min(1)),
  /** Distance from the area's centre, e.g. "0.14 km". */
  distance: z.string().min(1).nullable(),
  /** Badge on the photo, e.g. { id: "3", label: "Highly Rated" }. */
  highlight: z.object({ id: z.string().min(1), label: z.string().min(1) }).nullable(),
  /** Recently listed: shown as a "New" tag next to the type. */
  isNew: z.boolean(),
  /** The listing's top amenities, in the service's order. */
  amenities: z.array(z.object({ id: z.string().min(1), name: z.string().min(1) })),
  provider: propertyProviderSchema.nullable(),
  /** The listing on the booking site (http or https only). */
  dealUrl: z.string().min(1).nullable(),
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