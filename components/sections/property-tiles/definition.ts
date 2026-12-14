import { LayoutGrid } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { PropertyTilesSection } from "./property-tiles-section";
import { PropertyTilesSettingsDialog } from "./property-tiles-settings";
import { createDefaultPropertyTilesSettings, propertyTilesSettingsSchema } from "./schema";

export const propertyTilesDefinition: SectionDefinition<"property-tiles"> = {
  type: "property-tiles",
  palette: { label: "Property Tiles", icon: LayoutGrid, group: "property-travel", order: 20 },
  settingsSchema: propertyTilesSettingsSchema,
  createDefaultSettings: createDefaultPropertyTilesSettings,
  Renderer: PropertyTilesSection,
  SettingsDialog: PropertyTilesSettingsDialog,
  openSettingsOnDrop: true,
};