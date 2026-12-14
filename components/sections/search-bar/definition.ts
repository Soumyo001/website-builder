import { Search } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { createDefaultSearchBarSettings, searchBarSettingsSchema } from "./schema";
import { SearchBarSection } from "./search-bar-section";
import { SearchBarSettingsDialog } from "./search-bar-settings";

export const searchBarDefinition: SectionDefinition<"search-bar"> = {
  type: "search-bar",
  palette: { label: "Search Bar", icon: Search, group: "property-travel", order: 0 },
  settingsSchema: searchBarSettingsSchema,
  createDefaultSettings: createDefaultSearchBarSettings,
  Renderer: SearchBarSection,
  SettingsDialog: SearchBarSettingsDialog,
  openSettingsOnDrop: false,
};