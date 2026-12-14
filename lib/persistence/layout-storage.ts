import { z } from "zod";
import { getSectionDefinition, isSectionType } from "@/lib/registry/section-registry";
import { buildSection } from "@/lib/section-model";
import type { PageLayout, Section, SectionType } from "@/lib/types/section";

export const LAYOUT_STORAGE_KEY = "website-builder:layout";
export const LAYOUT_VERSION = 1;

/** Envelope check only — each section's settings are validated by its own registry schema. */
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

export type SaveResult = { ok: true; savedAt: string } | { ok: false; error: string };

function getStorage(): Storage | null {
  // localStorage doesn't exist during server rendering.
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null; // e.g. storage disabled by browser privacy settings
  }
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

export function saveLayout(sections: readonly Section[]): SaveResult {
  const storage = getStorage();
  if (!storage) return { ok: false, error: "Browser storage is not available." };

  const layout: PageLayout = {
    version: LAYOUT_VERSION,
    savedAt: new Date().toISOString(),
    sections: [...sections],
  };

  try {
    storage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    return { ok: true, savedAt: layout.savedAt };
  } catch {
    return { ok: false, error: "Could not save the layout (storage may be full)." };
  }
}

/**
 * Reads the saved layout. Returns null when nothing usable is stored.
 * Invalid or unknown sections are dropped individually so one bad entry
 * doesn't throw away the whole page.
 */
export function loadLayout(): PageLayout | null {
  const storage = getStorage();
  const raw = storage?.getItem(LAYOUT_STORAGE_KEY);
  if (!raw) return null;

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }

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

  return { version: LAYOUT_VERSION, savedAt: envelope.data.savedAt, sections };
}

export function clearLayout(): void {
  getStorage()?.removeItem(LAYOUT_STORAGE_KEY);
}