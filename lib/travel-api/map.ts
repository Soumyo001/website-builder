import { z } from "zod";
import type { Property } from "@/lib/types/property";
import type { ImageBaseUrls } from "./config";

/** One place's properties, already converted to our Property shape. */
export interface PlaceListings {
  /** The service's name for the place ("Dhaka"), or null when it wasn't found. */
  place: string | null;
  properties: Property[];
}

export const NO_LISTINGS: PlaceListings = { place: null, properties: [] };

const IMAGE_FILE = /\.(jpe?g|png|webp|gif)$/i;

/**
 * FeatureImage is either a file name ("st-lucia-802-…-0.jpg") or an opaque token ("AzRT8x…=").
 * Each kind has its own base URL. A full http(s) URL is used as is.
 */
export function buildImageUrl(name: string | undefined, bases: ImageBaseUrls): string | null {
  const value = name?.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const base = IMAGE_FILE.test(value) ? bases.file : bases.token;
  return `${base}/${encodeURIComponent(value).replace(/%3D/gi, "=")}`;
}

// Optional fields fall back to "missing" when their value is malformed, instead of dropping the property.
const optionalText = z.string().trim().min(1).optional().catch(undefined);
const optionalCount = z.number().int().nonnegative().optional().catch(undefined);

const itemSchema = z.object({
  ID: z.string().min(1),
  GeoInfo: z
    .object({ City: optionalText, Country: optionalText, Display: optionalText })
    .optional()
    .catch(undefined),
  Property: z.object({
    PropertyName: z.string().trim().min(1),
    PropertyType: optionalText,
    Price: z.number().positive(),
    /** The service rates out of 10. */
    ReviewScore: z.number().min(0).max(10).optional().catch(undefined),
    Counts: z
      .object({ Bedroom: optionalCount, Reviews: optionalCount, Occupancy: optionalCount })
      .optional()
      .catch(undefined),
    FeatureImage: optionalText,
  }),
});

const categorySchema = z.object({
  GeoInfo: z
    .object({ ShortName: optionalText, City: optionalText })
    .optional()
    .catch(undefined),
  Result: z
    .object({ Items: z.array(z.unknown()).catch([]) })
    .optional()
    .catch(undefined),
});

/** "DHAKA" → "Dhaka"; other names are left as they are. */
function tidyName(name: string | undefined): string | undefined {
  if (!name) return undefined;
  return /^[A-Z\s'-]+$/.test(name) && /[A-Z]{2}/.test(name)
    ? name.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase())
    : name;
}

function firstPart(display: string | undefined): string | undefined {
  return display?.split(",")[0]?.trim() || undefined;
}

function lastPart(display: string | undefined): string | undefined {
  return display?.split(",").at(-1)?.trim() || undefined;
}

/** Converts one TravelAPI item to a Property, or null if it lacks a name or a price. */
export function toProperty(raw: unknown, images: ImageBaseUrls, place: string | null): Property | null {
  const parsed = itemSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { ID, GeoInfo: geo, Property: p } = parsed.data;

  // "Display" is the tidiest place name ("Gulshan, Dhaka, Dhaka Division, Bangladesh");
  // "City" can be upper case or in another script ("DHAKA", "ঢাকা").
  const location = firstPart(geo?.Display) ?? tidyName(geo?.City) ?? place ?? "Unknown area";
  const occupancy = p.Counts?.Occupancy;

  return {
    id: ID,
    title: p.PropertyName,
    location,
    country: geo?.Country ?? (geo?.Display?.includes(",") ? lastPart(geo.Display) : undefined) ?? "",
    type: p.PropertyType ?? "Stay",
    price: p.Price,
    rating: p.ReviewScore === undefined ? null : Math.round(p.ReviewScore * 5) / 10, // out of 10 → out of 5
    reviewCount: p.Counts?.Reviews ?? null,
    image: buildImageUrl(p.FeatureImage, images),
    bedrooms: p.Counts?.Bedroom ?? null,
    guests: occupancy ? occupancy : null,
  };
}

/**
 * Converts a category response. Properties that can't be read are skipped one by one.
 * Returns null when the response isn't a category at all.
 */
export function toPlaceListings(body: unknown, images: ImageBaseUrls): PlaceListings | null {
  if (typeof body !== "object" || body === null) return null;
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return null;

  const place = parsed.data.GeoInfo?.ShortName ?? parsed.data.GeoInfo?.City ?? null;
  const seen = new Set<string>();
  const properties: Property[] = [];
  for (const raw of parsed.data.Result?.Items ?? []) {
    const property = toProperty(raw, images, place);
    if (property && !seen.has(property.id)) {
      seen.add(property.id);
      properties.push(property);
    }
  }
  return { place, properties };
}