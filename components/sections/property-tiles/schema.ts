import { z } from "zod";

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
export const TOTAL_TILES_RANGE = { min: 1, max: 24 } as const;

export const sortOptionSchema = z.enum(["price-asc", "price-desc", "rating-desc"]);
export const viewTypeSchema = z.enum(["row", "slider", "list"]);

export type SortOption = z.infer<typeof sortOptionSchema>;
export type ViewType = z.infer<typeof viewTypeSchema>;

const tilesPerRowSchema = z
  .number()
  .int()
  .min(TILES_PER_ROW_RANGE.min)
  .max(TILES_PER_ROW_RANGE.max);

const totalTilesSchema = z.number().int().min(TOTAL_TILES_RANGE.min).max(TOTAL_TILES_RANGE.max);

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

export function createDefaultPropertyTilesSettings(): PropertyTilesSettings {
  return {
    location: "",
    sort: null,
    viewType: "row",
    tilesPerRow: 4,
    totalTiles: 12,
  };
}

export function isPropertyTilesConfigured(settings: PropertyTilesSettings): boolean {
  return settings.location.trim().length > 0;
}