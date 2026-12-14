import { LayoutGrid } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { PlaceholderSection } from "../placeholder-section";
import { createDefaultPropertyTilesSettings, propertyTilesSettingsSchema } from "./schema";

export const propertyTilesDefinition: SectionDefinition<"property-tiles"> = {
  type: "property-tiles",
  palette: { label: "Property Tiles", icon: LayoutGrid, group: "property-travel", order: 20 },
  settingsSchema: propertyTilesSettingsSchema,
  createDefaultSettings: createDefaultPropertyTilesSettings,
  Renderer: PlaceholderSection,
  openSettingsOnDrop: true,
};