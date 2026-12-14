import { z } from "zod";
import { isSafeHref, isSafeImageSrc } from "@/lib/safe-url";

/** Background images shipped with the app (in /public/images). */
export const HERO_BACKGROUND_PRESETS = [
  { label: "Mountains", src: "/images/hero-default.svg" },
  { label: "Coast", src: "/images/hero-coast.svg" },
  { label: "City", src: "/images/hero-city.svg" },
] as const;

export const heroBannerSettingsSchema = z.object({
  heading: z.string().trim().min(1, "Heading is required").max(120, "Keep the heading under 120 characters"),
  subheading: z.string().trim().max(240, "Keep the subheading under 240 characters"),
  /** URL or app-relative path (e.g. /images/hero-default.svg). Empty = plain dark background. */
  backgroundImage: z
    .string()
    .trim()
    .refine(isSafeImageSrc, "Use an https:// URL or a path starting with /"),
  ctaLabel: z.string().trim().min(1, "Button label is required").max(40, "Keep the label under 40 characters"),
  ctaHref: z
    .string()
    .trim()
    .refine(isSafeHref, "Use a URL (https://…), a path (/…) or an anchor (#…)"),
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