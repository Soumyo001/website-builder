import type { ColumnsSettings } from "@/components/sections/columns/schema";
import type { HeroBannerSettings } from "@/components/sections/hero-banner/schema";
import type { PropertyTilesSettings } from "@/components/sections/property-tiles/schema";
import type { SearchBarSettings } from "@/components/sections/search-bar/schema";
import type { TextSettings } from "@/components/sections/text/schema";

/**
 * Single source of truth that maps every section type to its settings shape.
 * Adding a new section type = add one key here (plus its folder + registry entry).
 */
export interface SectionSettingsMap {
  "hero-banner": HeroBannerSettings;
  "search-bar": SearchBarSettings;
  "property-tiles": PropertyTilesSettings;
  "text": TextSettings;
  "two-columns": ColumnsSettings;
  "three-columns": ColumnsSettings;
}

export type SectionType = keyof SectionSettingsMap;

/** Layout sections: they hold other sections in their columns. */
export type ColumnsSectionType = "two-columns" | "three-columns";

/** Every other section type: the ones that can be placed inside a column. */
export type ContentSectionType = Exclude<SectionType, ColumnsSectionType>;

/** Every possible section, as a discriminated union on `type`. */
type AnySection = {
  [K in SectionType]: {
    /** Unique identity, stable across saves and reorders. */
    id: string;
    type: K;
    /** Hidden sections stay in the editor but are not rendered in Preview. */
    hidden: boolean;
    settings: SectionSettingsMap[K];
  };
}[SectionType];

/**
 * A section placed on the canvas.
 * `Section` = any section (checking `section.type` narrows `section.settings`);
 * `Section<"property-tiles">` = only that type.
 * Using Extract keeps `Section<T>` assignable to `Section` even when T is generic.
 */
export type Section<T extends SectionType = SectionType> = Extract<AnySection, { type: T }>;

/** A section that can sit inside a column (columns are never nested). */
export type ContentSection = Section<ContentSectionType>;

/** What gets persisted. Order of `sections` IS the page order; columns keep their own sections. */
export interface PageLayout {
  version: 1;
  savedAt: string;
  sections: Section[];
}