import { PROPERTY_LIMIT_RANGE, type Property, type PropertyQuery, type PropertySort } from "@/lib/types/property";
import { PROPERTIES } from "./properties.seed";

/** Lower-case, strip accents and punctuation: "Cox's Bazar" → "coxs bazar", "Belém" → "belem". */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function matchesLocation(property: Property, location: string): boolean {
  const needle = normalizeText(location);
  if (needle === "") return true;
  return normalizeText(`${property.location} ${property.country}`).includes(needle);
}

const COMPARATORS: Record<PropertySort, (a: Property, b: Property) => number> = {
  "price-asc": (a, b) => a.price - b.price || b.rating - a.rating,
  "price-desc": (a, b) => b.price - a.price || b.rating - a.rating,
  // Same rating → more reviews first.
  "rating-desc": (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
};

function clampLimit(limit: number): number {
  return Math.min(PROPERTY_LIMIT_RANGE.max, Math.max(PROPERTY_LIMIT_RANGE.min, Math.trunc(limit)));
}

/**
 * The mock backend's query logic: filter by location, sort, then limit.
 * Pure function over the seed data, so it is unit-tested without HTTP.
 */
export function queryProperties(
  { location, sort, limit }: PropertyQuery,
  source: readonly Property[] = PROPERTIES,
): { items: Property[]; total: number } {
  const matches = source.filter((property) => matchesLocation(property, location));
  const ordered = sort ? [...matches].sort(COMPARATORS[sort]) : matches;
  return { items: ordered.slice(0, clampLimit(limit)), total: matches.length };
}

export function findPropertyById(id: string, source: readonly Property[] = PROPERTIES): Property | undefined {
  return source.find((property) => property.id === id);
}

/** Distinct locations, e.g. for suggestions in the preferences form. */
export function listLocations(source: readonly Property[] = PROPERTIES): string[] {
  return [...new Set(source.map((property) => property.location))].sort();
}