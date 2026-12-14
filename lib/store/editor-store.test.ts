import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "./editor-store";

const store = () => useEditorStore.getState();
const ids = () => store().sections.map((s) => s.id);

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("editor store", () => {
  it("inserts at the end by default, at an index when given, and selects the new section", () => {
    const a = createSection("hero-banner");
    const b = createSection("search-bar");
    const c = createSection("property-tiles");

    store().insertSection(a);
    store().insertSection(b);
    store().insertSection(c, 1);

    expect(ids()).toEqual([a.id, c.id, b.id]);
    expect(store().selectedId).toBe(c.id);
    expect(store().isDirty).toBe(true);
  });

  it("duplicates a section right after the original with a new id and independent settings", () => {
    const original = createSection("property-tiles");
    store().insertSection(original);

    store().duplicateSection(original.id);

    const [first, copy] = store().sections;
    expect(store().sections).toHaveLength(2);
    expect(first?.id).toBe(original.id);
    expect(copy?.id).not.toBe(original.id);
    expect(copy?.settings).toEqual(original.settings);
    expect(copy?.settings).not.toBe(first?.settings);
    expect(store().selectedId).toBe(copy?.id);
  });

  it("deletes a section and clears selection and open settings pointing at it", () => {
    const a = createSection("hero-banner");
    store().insertSection(a);
    store().openSettings(a.id);

    store().removeSection(a.id);

    expect(store().sections).toHaveLength(0);
    expect(store().selectedId).toBeNull();
    expect(store().settingsSectionId).toBeNull();
  });

  it("toggles visibility without removing the section", () => {
    const a = createSection("search-bar");
    store().insertSection(a);

    store().toggleHidden(a.id);
    expect(store().sections[0]?.hidden).toBe(true);

    store().toggleHidden(a.id);
    expect(store().sections[0]?.hidden).toBe(false);
  });

  it("moves sections up and down, ignoring moves past either end", () => {
    const a = createSection("hero-banner");
    const b = createSection("search-bar");
    store().insertSection(a);
    store().insertSection(b);

    store().moveSection(b.id, "up");
    expect(ids()).toEqual([b.id, a.id]);

    store().moveSection(b.id, "up"); // already first
    expect(ids()).toEqual([b.id, a.id]);

    store().moveSection(b.id, "down");
    expect(ids()).toEqual([a.id, b.id]);

    store().moveSection(b.id, "down"); // already last
    expect(ids()).toEqual([a.id, b.id]);
  });

  it("reorders by drag (active moves to the over position)", () => {
    const a = createSection("hero-banner");
    const b = createSection("search-bar");
    const c = createSection("property-tiles");
    [a, b, c].forEach((s) => store().insertSection(s));

    store().reorderSections(a.id, c.id);
    expect(ids()).toEqual([b.id, c.id, a.id]);

    store().reorderSections(a.id, b.id);
    expect(ids()).toEqual([a.id, b.id, c.id]);
  });

  it("updates settings of one Property Tiles section without touching another", () => {
    const first = createSection("property-tiles");
    const second = createSection("property-tiles");
    store().insertSection(first);
    store().insertSection(second);

    store().updateSettings(first.id, "property-tiles", {
      location: "Cox's Bazar",
      sort: "price-desc",
      viewType: "slider",
      tilesPerRow: 3,
      totalTiles: 6,
    });

    const [a, b] = store().sections;
    if (a?.type !== "property-tiles" || b?.type !== "property-tiles") throw new Error("unexpected types");
    expect(a.settings.location).toBe("Cox's Bazar");
    expect(a.settings.viewType).toBe("slider");
    expect(b.settings).toEqual(second.settings);
  });

  it("ignores a settings update whose type does not match the section", () => {
    const hero = createSection("hero-banner");
    store().insertSection(hero);

    store().updateSettings(hero.id, "search-bar", {
      locationPlaceholder: "x",
      datePlaceholder: "x",
      guestsPlaceholder: "x",
      buttonLabel: "x",
    });

    expect(store().sections[0]).toEqual(hero);
  });

  it("opens settings only for existing sections and selects that section", () => {
    const a = createSection("property-tiles");
    store().insertSection(a);
    store().selectSection(null);

    store().openSettings("missing-id");
    expect(store().settingsSectionId).toBeNull();

    store().openSettings(a.id);
    expect(store().settingsSectionId).toBe(a.id);
    expect(store().selectedId).toBe(a.id);

    store().closeSettings();
    expect(store().settingsSectionId).toBeNull();
  });

  it("tracks unsaved changes and resets them on load and save", () => {
    const a = createSection("hero-banner");
    store().insertSection(a);
    expect(store().isDirty).toBe(true);

    store().markSaved("2026-12-14T00:00:00.000Z");
    expect(store().isDirty).toBe(false);
    expect(store().lastSavedAt).toBe("2026-12-14T00:00:00.000Z");

    store().loadLayout([a], "2026-12-15T00:00:00.000Z");
    expect(store().isDirty).toBe(false);
    expect(store().selectedId).toBeNull();
    expect(ids()).toEqual([a.id]);
  });

  it("switches the device mode", () => {
    store().setDevice("mobile");
    expect(store().device).toBe("mobile");
  });
});