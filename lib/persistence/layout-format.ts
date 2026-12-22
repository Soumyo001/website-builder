import { z } from "zod";
import { parseSection } from "@/lib/registry/section-registry";
import { allSections } from "@/lib/section-tree";
import type { PageLayout, Section } from "@/lib/types/section";

/**
 * The page layout as JSON: the format written to localStorage and to exported files.
 * Reading it checks every section against its type's schema in the registry
 * (sections inside columns included).
 */

export const LAYOUT_VERSION = 1;

const storedLayoutSchema = z.object({
  version: z.literal(LAYOUT_VERSION),
  savedAt: z.string(),
  sections: z.array(z.unknown()),
});

export interface ParsedLayout {
  layout: PageLayout;
  /** Entries that were dropped: unknown types, invalid settings or repeated ids. */
  skipped: number;
}

export function createLayout(sections: readonly Section[], savedAt: string): PageLayout {
  return { version: LAYOUT_VERSION, savedAt, sections: [...sections] };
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
    if (!section) continue;

    // Ids must be unique across the whole page, including inside columns.
    const ids = allSections([section]).map((s) => s.id);
    if (new Set(ids).size !== ids.length || ids.some((id) => seenIds.has(id))) continue;

    ids.forEach((id) => seenIds.add(id));
    sections.push(section);
  }

  return {
    layout: createLayout(sections, envelope.data.savedAt),
    skipped: envelope.data.sections.length - sections.length,
  };
}