import { createSection, getSectionDefinition } from "@/lib/registry/section-registry";
import { useEditorStore } from "@/lib/store/editor-store";
import type { SectionType } from "@/lib/types/section";

/**
 * Adds a new section from the Add Element panel.
 * Opens its settings right away when the section type asks for it (Property Tiles).
 * Returns the new section's id.
 */
export function addSectionFromPalette(type: SectionType, index?: number): string {
  const section = createSection(type);
  const { insertSection, openSettings } = useEditorStore.getState();

  insertSection(section, index);
  if (getSectionDefinition(type).openSettingsOnDrop) openSettings(section.id);

  return section.id;
}