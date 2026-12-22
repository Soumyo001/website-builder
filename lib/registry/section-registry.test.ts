import { describe, expect, it } from "vitest";
import { columnsWith } from "@/test/columns";
import { PALETTE_GROUPS, getPaletteItems } from "./palette";
import {
  createSection,
  getAllSectionDefinitions,
  getSectionDefinition,
  isSectionType,
  parseSection,
} from "./section-registry";

describe("section registry", () => {
  it("registers every section type", () => {
    const types = getAllSectionDefinitions().map((d) => d.type);
    expect(types).toEqual(
      expect.arrayContaining(["hero-banner", "search-bar", "property-tiles", "text", "two-columns", "three-columns"]),
    );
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
    expect(getSectionDefinition("two-columns").openSettingsOnDrop).toBe(false);
  });

  it("creates 2 Columns and 3 Columns sections with that many empty columns", () => {
    expect(createSection("two-columns").settings.columns).toEqual([[], []]);
    expect(createSection("three-columns").settings.columns).toEqual([[], [], []]);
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
      ["Hero Banner", "Property Tiles", "Search Bar", "Text", "2 Columns", "3 Columns"].sort(),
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

  it("puts 2 Columns and 3 Columns in the Layout group", () => {
    const layout = getPaletteItems("layout").map((item) => `${item.kind}:${item.label}`);
    expect(layout).toEqual(expect.arrayContaining(["section:2 Columns", "section:3 Columns"]));
    expect(layout.filter((item) => item.endsWith("Columns"))).toHaveLength(2);
  });

  it("sorts items inside a group by order", () => {
    const orders = getPaletteItems("property-travel").map((item) => item.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe("reading stored Columns sections", () => {
  const stored = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

  it("reads the sections inside the columns with their own schemas", () => {
    const text = createSection("text");
    const columns = columnsWith("two-columns", [[text], [createSection("search-bar")]]);
    expect(parseSection(stored(columns))).toEqual(columns);
  });

  it("drops only the invalid or nested entries inside a column", () => {
    const text = createSection("text");
    const columns = columnsWith("two-columns", [[text], []]);
    const raw = stored(columns) as { settings: { columns: unknown[][] } };
    raw.settings.columns[0]!.push({ id: "x", type: "text", hidden: false, settings: { text: "" } });
    raw.settings.columns[1]!.push(stored(createSection("three-columns")), { type: "unknown" });

    const parsed = parseSection(raw);
    expect(parsed?.type === "two-columns" && parsed.settings.columns).toEqual([[text], []]);
  });

  it("always gives the right number of columns, keeping sections from extra ones", () => {
    const [a, b, c] = [createSection("text"), createSection("text"), createSection("text")];
    const withColumns = (type: "two-columns" | "three-columns", columns: unknown[][]) =>
      stored({ ...createSection(type), settings: { gap: "md", align: "start", columns } });

    const many = parseSection(withColumns("two-columns", [[a], [b], [c]]));
    const few = parseSection(withColumns("three-columns", [[a]]));
    expect(many?.type === "two-columns" && many.settings.columns.map((col) => col.length)).toEqual([1, 2]);
    expect(few?.type === "three-columns" && few.settings.columns.map((col) => col.length)).toEqual([1, 0, 0]);
  });
});