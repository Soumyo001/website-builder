import { PanelTop } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { PlaceholderSection } from "../placeholder-section";
import { createDefaultHeroBannerSettings, heroBannerSettingsSchema } from "./schema";

export const heroBannerDefinition: SectionDefinition<"hero-banner"> = {
  type: "hero-banner",
  palette: { label: "Hero Banner", icon: PanelTop, group: "basic", order: 0 },
  settingsSchema: heroBannerSettingsSchema,
  createDefaultSettings: createDefaultHeroBannerSettings,
  Renderer: PlaceholderSection,
  openSettingsOnDrop: false,
};