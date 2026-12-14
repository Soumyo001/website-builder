import { Search } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { PlaceholderSection } from "../placeholder-section";
import { createDefaultSearchBarSettings, searchBarSettingsSchema } from "./schema";

export const searchBarDefinition: SectionDefinition<"search-bar"> = {
  type: "search-bar",
  palette: { label: "Search Bar", icon: Search, group: "property-travel", order: 0 },
  settingsSchema: searchBarSettingsSchema,
  createDefaultSettings: createDefaultSearchBarSettings,
  Renderer: PlaceholderSection,
  openSettingsOnDrop: false,
};