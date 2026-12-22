import { Type } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { createDefaultTextSettings, textSettingsSchema } from "./schema";
import { TextSection } from "./text-section";
import { TextSettingsDialog } from "./text-settings";

export const textDefinition: SectionDefinition<"text"> = {
  type: "text",
  palette: { label: "Text", icon: Type, group: "basic", order: 10 },
  settingsSchema: textSettingsSchema,
  createDefaultSettings: createDefaultTextSettings,
  Renderer: TextSection,
  SettingsDialog: TextSettingsDialog,
  // A new Text block only has sample text, so the form opens straight away to write the real one.
  openSettingsOnDrop: true,
};