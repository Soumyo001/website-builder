import { z } from "zod";

export const TEXT_ALIGNMENTS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const;

export const TEXT_SIZES = [
  { value: "sm", label: "Small" },
  { value: "base", label: "Normal" },
  { value: "lg", label: "Large" },
] as const;

/** Longest text a Text section takes (a few paragraphs). */
export const TEXT_MAX_LENGTH = 2000;

/** Plain text: blank lines start a new paragraph, single line breaks are kept as they are typed. */
export const textSettingsSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Text is required")
    .max(TEXT_MAX_LENGTH, `Keep the text under ${TEXT_MAX_LENGTH} characters`),
  align: z.enum(["left", "center", "right"]),
  size: z.enum(["sm", "base", "lg"]),
});

export type TextSettings = z.infer<typeof textSettingsSchema>;

export function createDefaultTextSettings(): TextSettings {
  return {
    text: "Write a few lines about your stays here.\n\nLeave a blank line to start a new paragraph.",
    align: "left",
    size: "base",
  };
}