import { PanelTop } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { HeroBannerSection } from "./hero-banner-section";
import { HeroBannerSettingsDialog } from "./hero-banner-settings";
import { createDefaultHeroBannerSettings, heroBannerSettingsSchema } from "./schema";

export const heroBannerDefinition: SectionDefinition<"hero-banner"> = {
  type: "hero-banner",
  palette: { label: "Hero Banner", icon: PanelTop, group: "basic", order: 0 },
  settingsSchema: heroBannerSettingsSchema,
  createDefaultSettings: createDefaultHeroBannerSettings,
  Renderer: HeroBannerSection,
  SettingsDialog: HeroBannerSettingsDialog,
  openSettingsOnDrop: false,
};