import { z } from "zod";
import {
  createThreeColumnsDefinition,
  createTwoColumnsDefinition,
} from "@/components/sections/columns/definition";
import { heroBannerDefinition } from "@/components/sections/hero-banner/definition";
import { propertyTilesDefinition } from "@/components/sections/property-tiles/definition";
import { searchBarDefinition } from "@/components/sections/search-bar/definition";
import { textDefinition } from "@/components/sections/text/definition";
import { buildSection, createSectionId } from "@/lib/section-model";
import { isContentSection } from "@/lib/section-tree";
import type { ContentSection, Section, SectionType } from "@/lib/types/section";
import type { AnySectionDefinition, SectionDefinition, SectionRegistry } from "./types";

export const sectionRegistry: SectionRegistry = {
  "hero-banner": heroBannerDefinition,
  "search-bar": searchBarDefinition,
  "property-tiles": propertyTilesDefinition,
  "text": textDefinition,
  "two-columns": createTwoColumnsDefinition(parseContentSection),
  "three-columns": createThreeColumnsDefinition(parseContentSection),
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

/** Envelope check only. The settings are validated by the section type's own schema. */
const storedSectionSchema = z.object({
  id: z.string().min(1),
  type: z.string(),
  hidden: z.boolean(),
  settings: z.unknown(),
});

function parseSettings<T extends SectionType>(type: T, id: string, hidden: boolean, settings: unknown): Section<T> | null {
  const result = getSectionDefinition(type).settingsSchema.safeParse(settings);
  return result.success ? buildSection(type, id, hidden, result.data) : null;
}

/** Reads one stored section (from localStorage or a file). Null for anything that isn't a valid section. */
export function parseSection(value: unknown): Section | null {
  const envelope = storedSectionSchema.safeParse(value);
  if (!envelope.success || !isSectionType(envelope.data.type)) return null;
  const { type, id, hidden, settings } = envelope.data;
  return parseSettings(type, id, hidden, settings);
}

/** Like parseSection, but only for sections that may sit inside a column. */
function parseContentSection(value: unknown): ContentSection | null {
  const section = parseSection(value);
  return section && isContentSection(section) ? section : null;
}