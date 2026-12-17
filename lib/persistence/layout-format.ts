import { z } from "zod";
import { getSectionDefinition, isSectionType } from "@/lib/registry/section-registry";
import { buildSection } from "@/lib/section-model";
import type { PageLayout, Section, SectionType } from "@/lib/types/section";

/**
 * The page layout as JSON: the format written to localStorage and to exported files.
 * Reading it checks every section against its type's schema in the registry.
 */

export const LAYOUT_VERSION = 1;

/** Envelope check only. Each section's settings are validated by its own registry schema. */
const storedSectionSchema = z.object({
  id: z.string().min(1),
  type: z.string(),
  hidden: z.boolean(),
  settings: z.unknown(),
});

const storedLayoutSchema = z.object({
  version: z.literal(LAYOUT_VERSION),
  savedAt: z.string(),
  sections: z.array(z.unknown()),
});

type StoredSection = z.infer<typeof storedSectionSchema>;

export interface ParsedLayout {
  layout: PageLayout;
  /** Entries that were dropped: unknown types, invalid settings or repeated ids. */
  skipped: number;
}

export function createLayout(sections: readonly Section[], savedAt: string): PageLayout {
  return { version: LAYOUT_VERSION, savedAt, sections: [...sections] };
}

function parseSectionOfType<T extends SectionType>(type: T, raw: StoredSection): Section<T> | null {
  const result = getSectionDefinition(type).settingsSchema.safeParse(raw.settings);
  return result.success ? buildSection(type, raw.id, raw.hidden, result.data) : null;
}

/** Returns null for anything that isn't a valid section of a registered type. */
function parseSection(value: unknown): Section | null {
  const envelope = storedSectionSchema.safeParse(value);
  if (!envelope.success || !isSectionType(envelope.data.type)) return null;
  return parseSectionOfType(envelope.data.type, envelope.data);
}

/**
 * Reads a layout from parsed JSON. Returns null when it isn't a layout of this version.
 * Invalid or unknown sections are dropped one by one, so a single bad entry
 * doesn't throw away the whole page.
 */
export function parseLayout(json: unknown): ParsedLayout | null {
  const envelope = storedLayoutSchema.safeParse(json);
  if (!envelope.success) return null;

  const seenIds = new Set<string>();
  const sections: Section[] = [];
  for (const value of envelope.data.sections) {
    const section = parseSection(value);
    if (section && !seenIds.has(section.id)) {
      seenIds.add(section.id);
      sections.push(section);
    }
  }

  return {
    layout: createLayout(sections, envelope.data.savedAt),
    skipped: envelope.data.sections.length - sections.length,
  };
}