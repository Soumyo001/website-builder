import { z } from "zod";
import { PROPERTY_LIMIT_RANGE, propertySortSchema } from "@/lib/types/property";

export const SORT_OPTIONS = [
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating-desc", label: "Rating" },
] as const;

export const VIEW_TYPES = [
  { value: "row", label: "Row View" },
  { value: "slider", label: "Slider View" },
  { value: "list", label: "List View" },
] as const;

export const TILES_PER_ROW_RANGE = { min: 1, max: 6 } as const;
/** Same bounds as the API's `limit`, so a section can never ask for more than the backend allows. */
export const TOTAL_TILES_RANGE = PROPERTY_LIMIT_RANGE;

/** The sort values are defined once, by the API contract. */
export const sortOptionSchema = propertySortSchema;
export const viewTypeSchema = z.enum(["row", "slider", "list"]);

export type SortOption = z.infer<typeof sortOptionSchema>;
export type ViewType = z.infer<typeof viewTypeSchema>;

// Friendly messages: an empty or non-numeric number input reaches the schema as NaN.
const tilesPerRowSchema = z
  .number({ error: `Enter a number from ${TILES_PER_ROW_RANGE.min} to ${TILES_PER_ROW_RANGE.max}` })
  .int("Use a whole number")
  .min(TILES_PER_ROW_RANGE.min, `Must be at least ${TILES_PER_ROW_RANGE.min}`)
  .max(TILES_PER_ROW_RANGE.max, `Must be at most ${TILES_PER_ROW_RANGE.max}`);

const totalTilesSchema = z
  .number({ error: `Enter a number from ${TOTAL_TILES_RANGE.min} to ${TOTAL_TILES_RANGE.max}` })
  .int("Use a whole number")
  .min(TOTAL_TILES_RANGE.min, `Must be at least ${TOTAL_TILES_RANGE.min}`)
  .max(TOTAL_TILES_RANGE.max, `Must be at most ${TOTAL_TILES_RANGE.max}`);

/**
 * Settings as stored on a section.
 * `location` may be empty: a freshly dropped section is "not configured yet"
 * until the user applies the preferences form (which requires a location).
 * `sort` is null when the user leaves the Filter on "Select".
 */
export const propertyTilesSettingsSchema = z.object({
  location: z.string().trim(),
  sort: sortOptionSchema.nullable(),
  viewType: viewTypeSchema,
  tilesPerRow: tilesPerRowSchema,
  totalTiles: totalTilesSchema,
});

export type PropertyTilesSettings = z.infer<typeof propertyTilesSettingsSchema>;

/**
 * What the Property Listing Preferences form accepts: the stored settings, except that a
 * location is required before Apply is enabled.
 */
export const propertyTilesFormSchema = propertyTilesSettingsSchema.extend({
  location: z.string().trim().min(1, "Location is required").max(100, "Keep the location under 100 characters"),
});

export function createDefaultPropertyTilesSettings(): PropertyTilesSettings {
  return {
    location: "",
    sort: null,
    viewType: "row",
    tilesPerRow: 4,
    totalTiles: 12,
  };
}

export function sortLabel(sort: SortOption | null): string | null {
  return SORT_OPTIONS.find((option) => option.value === sort)?.label ?? null;
}

export function viewTypeLabel(viewType: ViewType): string {
  return VIEW_TYPES.find((option) => option.value === viewType)?.label ?? viewType;
}

export function formatLocationLabel(location: string): string {
  return location
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(^|[\s-])(\p{Ll})/gu, (_match, separator: string, letter: string) => separator + letter.toUpperCase());
}

export function isPropertyTilesConfigured(settings: PropertyTilesSettings): boolean {
  return settings.location.trim().length > 0;
}