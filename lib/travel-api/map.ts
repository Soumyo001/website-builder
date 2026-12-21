import { z } from "zod";
import type { Property, PropertyProvider } from "@/lib/types/property";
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
const optionalNumber = z.number().nonnegative().optional().catch(undefined);
const optionalList = <T extends z.ZodType>(item: T) => z.array(item).optional().catch(undefined);

const itemSchema = z.object({
  ID: z.string().min(1),
  /** Which booking site the listing comes from. */
  Feed: z.number().int().optional().catch(undefined),
  GeoInfo: z
    .object({
      City: optionalText,
      Country: optionalText,
      Display: optionalText,
      DistanceFromCenter: optionalText,
      Categories: optionalList(z.object({ Name: z.string().trim(), Type: z.string() }).catch({ Name: "", Type: "" })),
    })
    .optional()
    .catch(undefined),
  Property: z.object({
    PropertyName: z.string().trim().min(1),
    PropertyType: optionalText,
    Price: z.number().positive(),
    /** The service rates out of 10. */
    ReviewScore: z.number().min(0).max(10).optional().catch(undefined),
    StarRating: z.number().int().min(1).max(5).optional().catch(undefined),
    Counts: z
      .object({
        Bedroom: optionalCount,
        Bathroom: optionalNumber,
        Reviews: optionalCount,
        Occupancy: optionalCount,
      })
      .optional()
      .catch(undefined),
    /** Square feet. */
    RoomSize: optionalNumber,
    FeatureImage: optionalText,
    PropertyHighlight: optionalText,
    PropertyHighlightID: optionalText,
    TopListedAmenities: optionalList(
      z.object({ ID: z.string().trim().min(1), Name: z.string().trim().min(1) }).nullable().catch(null),
    ),
  }),
  Partner: z.object({ URL: optionalText }).optional().catch(undefined),
});

/** The TravelAPI's feed numbers for each booking site. */
const PROVIDER_BY_FEED: Record<number, PropertyProvider> = { 11: "booking", 12: "vrbo", 24: "expedia" };

/** The highlight the service sends for a recently listed property; it becomes the "New" tag. */
const NEW_PROPERTY_HIGHLIGHT_ID = "8";

/** Country and state are left out: the card shows the wider area and the neighbourhood. */
const BROAD_AREA_TYPES = new Set(["country", "state"]);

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

/** Only http(s) links are kept for the deal button. */
function dealLink(url: string | undefined): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/** "Orlando", "Windsor Hills": the last two areas below country and state, without repeats. */
function areaNames(categories: { Name: string; Type: string }[] | undefined): string[] {
  const names = (categories ?? [])
    .filter((category) => category.Name && !BROAD_AREA_TYPES.has(category.Type))
    .map((category) => category.Name);
  return [...new Set(names)].slice(-2);
}

/** Converts one TravelAPI item to a Property, or null if it lacks a name or a price. */
export function toProperty(raw: unknown, images: ImageBaseUrls, place: string | null): Property | null {
  const parsed = itemSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { ID, Feed, GeoInfo: geo, Property: p, Partner } = parsed.data;

  // "Display" is the tidiest place name ("Gulshan, Dhaka, Dhaka Division, Bangladesh");
  // "City" can be upper case or in another script ("DHAKA", "ঢাকা").
  const location = firstPart(geo?.Display) ?? tidyName(geo?.City) ?? place ?? "Unknown area";
  const occupancy = p.Counts?.Occupancy;
  const isNew = p.PropertyHighlightID === NEW_PROPERTY_HIGHLIGHT_ID;
  const roomSize = p.RoomSize === undefined ? 0 : Math.round(p.RoomSize);

  return {
    id: ID,
    title: p.PropertyName,
    location,
    country: geo?.Country ?? (geo?.Display?.includes(",") ? lastPart(geo.Display) : undefined) ?? "",
    type: p.PropertyType ?? "Stay",
    price: p.Price,
    rating: p.ReviewScore === undefined ? null : Math.round(p.ReviewScore * 10) / 10,
    reviewCount: p.Counts?.Reviews ?? null,
    image: buildImageUrl(p.FeatureImage, images),
    bedrooms: p.Counts?.Bedroom ?? null,
    baths: p.Counts?.Bathroom ?? null,
    guests: occupancy ? occupancy : null,
    areaSqFt: roomSize > 0 ? roomSize : null,
    stars: p.StarRating ?? null,
    areas: areaNames(geo?.Categories),
    distance: geo?.DistanceFromCenter ?? null,
    highlight:
      p.PropertyHighlight && p.PropertyHighlightID && !isNew
        ? { id: p.PropertyHighlightID, label: p.PropertyHighlight }
        : null,
    isNew,
    amenities: (p.TopListedAmenities ?? [])
      .filter((amenity) => amenity !== null)
      .map((amenity) => ({ id: amenity.ID, name: amenity.Name })),
    provider: (Feed !== undefined && PROVIDER_BY_FEED[Feed]) || null,
    dealUrl: dealLink(Partner?.URL),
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