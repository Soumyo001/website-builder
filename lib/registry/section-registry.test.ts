import { describe, expect, it } from "vitest";
import { PALETTE_GROUPS, getPaletteItems } from "./palette";
import {
  createSection,
  getAllSectionDefinitions,
  getSectionDefinition,
  isSectionType,
} from "./section-registry";

describe("section registry", () => {
  it("registers the three required section types", () => {
    const types = getAllSectionDefinitions().map((d) => d.type);
    expect(types).toEqual(expect.arrayContaining(["hero-banner", "search-bar", "property-tiles", "text"]));
  });

  it("gives every section type default settings that pass its own schema", () => {
    for (const definition of getAllSectionDefinitions()) {
      const result = definition.settingsSchema.safeParse(definition.createDefaultSettings());
      expect(result.success, definition.type).toBe(true);
    }
  });

  it("creates sections with unique ids, default settings and visible state", () => {
    const a = createSection("property-tiles");
    const b = createSection("property-tiles");
    expect(a.id).not.toBe(b.id);
    expect(a.type).toBe("property-tiles");
    expect(a.hidden).toBe(false);
    expect(a.settings).toEqual(getSectionDefinition("property-tiles").createDefaultSettings());
  });

  it("opens settings automatically on drop only for Property Tiles and Text", () => {
    expect(getSectionDefinition("property-tiles").openSettingsOnDrop).toBe(true);
    expect(getSectionDefinition("text").openSettingsOnDrop).toBe(true);
    expect(getSectionDefinition("hero-banner").openSettingsOnDrop).toBe(false);
    expect(getSectionDefinition("search-bar").openSettingsOnDrop).toBe(false);
  });

  it("recognises only registered section types", () => {
    expect(isSectionType("hero-banner")).toBe(true);
    expect(isSectionType("text")).toBe(true);
    expect(isSectionType("toString")).toBe(false);
    expect(isSectionType("unknown")).toBe(false);
    expect(isSectionType(42)).toBe(false);
  });
});

describe("palette", () => {
  it("contains the required Basic, Layout and Property & Travel groups", () => {
    const labels = PALETTE_GROUPS.map((g) => g.label);
    expect(labels).toEqual(expect.arrayContaining(["Basic", "Layout", "Property & Travel"]));
  });

  it("places every registered section in a palette group as a draggable item", () => {
    const draggable = PALETTE_GROUPS.flatMap((g) => getPaletteItems(g.id)).filter(
      (item) => item.kind === "section",
    );
    expect(draggable.map((item) => item.label).sort()).toEqual(
      ["Hero Banner", "Property Tiles", "Search Bar", "Text"].sort(),
    );
  });

  it("gives every palette item an icon and a label", () => {
    for (const group of PALETTE_GROUPS) {
      for (const item of getPaletteItems(group.id)) {
        expect(item.label.length).toBeGreaterThan(0);
        expect(item.icon).toBeTruthy();
      }
    }
  });

  it("sorts items inside a group by order", () => {
    const orders = getPaletteItems("property-travel").map((item) => item.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});