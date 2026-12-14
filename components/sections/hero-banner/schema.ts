import { z } from "zod";

export const heroBannerSettingsSchema = z.object({
  heading: z.string().trim().min(1, "Heading is required").max(120),
  subheading: z.string().trim().max(240),
  /** URL or app-relative path (e.g. /images/hero.svg). */
  backgroundImage: z.string().trim(),
  ctaLabel: z.string().trim().min(1, "Button label is required").max(40),
  ctaHref: z.string().trim(),
});

export type HeroBannerSettings = z.infer<typeof heroBannerSettingsSchema>;

export function createDefaultHeroBannerSettings(): HeroBannerSettings {
  return {
    heading: "Find your next perfect stay",
    subheading: "Handpicked homes, villas and apartments for every kind of trip.",
    backgroundImage: "/images/hero-default.svg",
    ctaLabel: "Explore stays",
    ctaHref: "#",
  };
}