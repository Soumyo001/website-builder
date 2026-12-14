import type { ComponentType } from "react";
import type { z } from "zod";
import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

export type IconComponent = ComponentType<{ className?: string }>;

export const PALETTE_GROUP_IDS = [
  "basic",
  "layout",
  "property-travel",
  "content-media",
  "widgets",
  "forms",
] as const;

export type PaletteGroupId = (typeof PALETTE_GROUP_IDS)[number];

/** How a section type appears in the Add Element panel. */
export interface PaletteMeta {
  label: string;
  icon: IconComponent;
  group: PaletteGroupId;
  /** Position inside its group (lower = earlier). */
  order: number;
}

/** "editor" = inside the builder canvas; "preview" = what a visitor sees. */
export type RenderMode = "editor" | "preview";

export interface SectionRendererProps<T extends SectionType = SectionType> {
  section: Section<T>;
  mode: RenderMode;
}

export interface SectionSettingsDialogProps<T extends SectionType = SectionType> {
  section: Section<T>;
  open: boolean;
  onClose: () => void;
  onApply: (settings: SectionSettingsMap[T]) => void;
}

/**
 * Everything the dashboard and canvas need to know about a section type.
 * They only ever talk to this contract, never to a concrete section.
 */
export interface SectionDefinition<T extends SectionType> {
  type: T;
  palette: PaletteMeta;
  /** Validates stored settings (used when loading a saved layout). */
  settingsSchema: z.ZodType<SectionSettingsMap[T]>;
  createDefaultSettings: () => SectionSettingsMap[T];
  Renderer: ComponentType<SectionRendererProps<T>>;
  /** Settings UI opened by the toolbar's "Edit settings" action. */
  SettingsDialog?: ComponentType<SectionSettingsDialogProps<T>>;
  /** Open the settings dialog automatically right after the section is dropped. */
  openSettingsOnDrop: boolean;
}

/** One definition per section type; a missing entry is a compile error. */
export type SectionRegistry = { [T in SectionType]: SectionDefinition<T> };

/** A definition of any section type (union, so each keeps its own precise types). */
export type AnySectionDefinition = SectionRegistry[SectionType];