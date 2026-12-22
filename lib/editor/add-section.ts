import { createSection, getSectionDefinition } from "@/lib/registry/section-registry";
import { PAGE_LIST, type SectionListRef } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import type { SectionType } from "@/lib/types/section";

/**
 * Adds a new section from the Add Element panel: to the page (default) or into a column,
 * at `index` (default: the end).
 * Opens its settings right away when the section type asks for it (Property Tiles, Text).
 * Returns the new section's id.
 */
export function addSectionFromPalette(type: SectionType, index?: number, list: SectionListRef = PAGE_LIST): string {
  const section = createSection(type);
  const { insertSection, openSettings } = useEditorStore.getState();

  insertSection(section, index, list);
  if (getSectionDefinition(type).openSettingsOnDrop) openSettings(section.id);

  return section.id;
}