import { createSection } from "@/lib/registry/section-registry";
import { buildSection } from "@/lib/section-model";
import type { ColumnsSectionType, ContentSection, Section } from "@/lib/types/section";

/** A Columns section with the given sections already in its columns. */
export function columnsWith(type: ColumnsSectionType, columns: ContentSection[][]): Section<ColumnsSectionType> {
  const section = createSection(type);
  const filled = section.settings.columns.map((_, i) => columns[i] ?? []);
  return buildSection(type, section.id, section.hidden, { ...section.settings, columns: filled });
}