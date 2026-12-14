import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { LAYOUT_STORAGE_KEY, clearLayout, loadLayout, saveLayout } from "./layout-storage";

describe("layout storage", () => {
  it("returns null when nothing has been saved", () => {
    expect(loadLayout()).toBeNull();
  });

  it("round-trips type, id, settings, order and visibility", () => {
    const hero = createSection("hero-banner");
    const tiles = { ...createSection("property-tiles"), hidden: true };

    const result = saveLayout([tiles, hero]);
    expect(result.ok).toBe(true);

    const layout = loadLayout();
    expect(layout?.sections).toEqual([tiles, hero]);
    expect(result.ok && layout?.savedAt).toBe(result.ok && result.savedAt);
  });

  it("returns null for corrupted JSON or an unknown version", () => {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, "{not json");
    expect(loadLayout()).toBeNull();

    window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify({ version: 99, savedAt: "x", sections: [] }),
    );
    expect(loadLayout()).toBeNull();
  });

  it("drops unknown, invalid and duplicate sections but keeps the valid ones", () => {
    const valid = createSection("search-bar");
    const invalidTiles = {
      ...createSection("property-tiles"),
      settings: { location: "Dhaka", sort: null, viewType: "row", tilesPerRow: 99, totalTiles: 12 },
    };

    window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: "2026-12-14T00:00:00.000Z",
        sections: [
          valid,
          { id: "x", type: "not-a-section", hidden: false, settings: {} },
          invalidTiles,
          valid, // duplicate id
        ],
      }),
    );

    expect(loadLayout()?.sections).toEqual([valid]);
  });

  it("clears the saved layout", () => {
    saveLayout([createSection("hero-banner")]);
    clearLayout();
    expect(loadLayout()).toBeNull();
  });
});