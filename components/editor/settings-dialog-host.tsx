"use client";

import { getSectionDefinition } from "@/lib/registry/section-registry";
import { findSection } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

function SectionSettings<T extends SectionType>({ section }: { section: Section<T> }) {
  const { SettingsDialog } = getSectionDefinition(section.type);
  if (!SettingsDialog) return null;

  const close = () => useEditorStore.getState().closeSettings();
  const apply = (settings: SectionSettingsMap[T]) => {
    useEditorStore.getState().updateSettings(section.id, section.type, settings);
    close();
  };

  return <SettingsDialog section={section} open onClose={close} onApply={apply} />;
}

/**
 * Renders the settings dialog of whichever section is being edited.
 * Generic: it only knows the registry contract, not any concrete section.
 */
export function SettingsDialogHost() {
  const section = useEditorStore((state) =>
    state.settingsSectionId === null ? null : findSection(state.sections, state.settingsSectionId),
  );
  if (!section) return null;

  // key = section id: switching to another section remounts the form with that section's saved values.
  return <SectionSettings key={section.id} section={section} />;
}