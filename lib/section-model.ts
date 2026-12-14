import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

/**
 * The one place that assembles a Section object from its parts.
 *
 * TypeScript can't prove that a generic `{ type: T; settings: SectionSettingsMap[T] }`
 * is a member of the distributed `Section<T>` union, so the cast lives here once,
 * instead of being scattered across the store, registry and persistence code.
 */
export function buildSection<T extends SectionType>(
  type: T,
  id: string,
  hidden: boolean,
  settings: SectionSettingsMap[T],
): Section<T> {
  return { id, type, hidden, settings } as Section<T>;
}

export function createSectionId(): string {
  return crypto.randomUUID();
}