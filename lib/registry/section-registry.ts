import { heroBannerDefinition } from "@/components/sections/hero-banner/definition";
import { propertyTilesDefinition } from "@/components/sections/property-tiles/definition";
import { searchBarDefinition } from "@/components/sections/search-bar/definition";
import { textDefinition } from "@/components/sections/text/definition";
import { buildSection, createSectionId } from "@/lib/section-model";
import type { Section, SectionType } from "@/lib/types/section";
import type { AnySectionDefinition, SectionDefinition, SectionRegistry } from "./types";

export const sectionRegistry: SectionRegistry = {
  "hero-banner": heroBannerDefinition,
  "search-bar": searchBarDefinition,
  "property-tiles": propertyTilesDefinition,
  "text": textDefinition,
};

export function getSectionDefinition<T extends SectionType>(type: T): SectionDefinition<T> {
  return sectionRegistry[type];
}

/** Type guard for untrusted strings (drag data, localStorage). */
export function isSectionType(value: unknown): value is SectionType {
  return typeof value === "string" && Object.hasOwn(sectionRegistry, value);
}

export function getAllSectionDefinitions(): AnySectionDefinition[] {
  return Object.values(sectionRegistry);
}

/** A brand-new section with a fresh id and the type's default settings. */
export function createSection<T extends SectionType>(type: T): Section<T> {
  const definition = getSectionDefinition(type);
  return buildSection(type, createSectionId(), false, definition.createDefaultSettings());
}