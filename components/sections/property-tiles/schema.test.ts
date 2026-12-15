import { describe, expect, it } from "vitest";
import {
  createDefaultPropertyTilesSettings,
  formatLocationLabel,
  isPropertyTilesConfigured,
  propertyTilesFormSchema,
  propertyTilesSettingsSchema,
  sortLabel,
} from "./schema";

const valid = { ...createDefaultPropertyTilesSettings(), location: "Dhaka" };

describe("property tiles schemas", () => {
  it("lets a freshly dropped (unconfigured) section be stored, but not applied from the form", () => {
    const fresh = createDefaultPropertyTilesSettings();
    expect(propertyTilesSettingsSchema.safeParse(fresh).success).toBe(true);
    expect(isPropertyTilesConfigured(fresh)).toBe(false);

    const result = propertyTilesFormSchema.safeParse(fresh);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Location is required");
  });

  it("treats a whitespace-only location as missing", () => {
    expect(propertyTilesFormSchema.safeParse({ ...valid, location: "   " }).success).toBe(false);
  });

  it("accepts every sort option and no sort", () => {
    for (const sort of ["price-asc", "price-desc", "rating-desc", null] as const) {
      expect(propertyTilesFormSchema.safeParse({ ...valid, sort }).success, String(sort)).toBe(true);
    }
  });

  it.each([
    [{ tilesPerRow: 0 }, "Must be at least 1"],
    [{ tilesPerRow: 7 }, "Must be at most 6"],
    [{ tilesPerRow: 2.5 }, "Use a whole number"],
    [{ tilesPerRow: Number.NaN }, "Enter a number from 1 to 6"],
    [{ totalTiles: 0 }, "Must be at least 1"],
    [{ totalTiles: 25 }, "Must be at most 24"],
    [{ totalTiles: Number.NaN }, "Enter a number from 1 to 24"],
  ])("rejects %o with “%s”", (override, message) => {
    const result = propertyTilesFormSchema.safeParse({ ...valid, ...override });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("has a readable label for every sort option", () => {
    expect(sortLabel("price-asc")).toBe("Price: Low to High");
    expect(sortLabel("price-desc")).toBe("Price: High to Low");
    expect(sortLabel("rating-desc")).toBe("Rating");
    expect(sortLabel(null)).toBeNull();
  });

  it("capitalizes typed locations for display without changing other letters", () => {
    expect(formatLocationLabel("dhaka")).toBe("Dhaka");
    expect(formatLocationLabel("  cox's   bazar ")).toBe("Cox's Bazar");
    expect(formatLocationLabel("sylhet-sunamganj")).toBe("Sylhet-Sunamganj");
    expect(formatLocationLabel("McLean")).toBe("McLean");
    expect(formatLocationLabel("belém")).toBe("Belém");
  });
});