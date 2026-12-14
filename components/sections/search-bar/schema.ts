import { z } from "zod";

/** The visitor types into the fields; the editor configures their placeholders and the button text. */
export const searchBarSettingsSchema = z.object({
  locationPlaceholder: z.string().trim().max(60),
  datePlaceholder: z.string().trim().max(60),
  guestsPlaceholder: z.string().trim().max(60),
  buttonLabel: z.string().trim().min(1, "Button label is required").max(30),
});

export type SearchBarSettings = z.infer<typeof searchBarSettingsSchema>;

export function createDefaultSearchBarSettings(): SearchBarSettings {
  return {
    locationPlaceholder: "Enter a location",
    datePlaceholder: "Enter Date",
    guestsPlaceholder: "Select Guest",
    buttonLabel: "SEARCH",
  };
}