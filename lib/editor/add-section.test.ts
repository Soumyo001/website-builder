import { beforeEach, describe, expect, it } from "vitest";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { addSectionFromPalette } from "./add-section";

const store = () => useEditorStore.getState();

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("addSectionFromPalette", () => {
  it("appends by default and inserts at a given index", () => {
    const hero = addSectionFromPalette("hero-banner");
    const search = addSectionFromPalette("search-bar", 0);
    expect(store().sections.map((s) => s.id)).toEqual([search, hero]);
    expect(store().selectedId).toBe(search);
  });

  it("opens the preferences form automatically for Property Tiles", () => {
    const id = addSectionFromPalette("property-tiles");
    expect(store().settingsSectionId).toBe(id);
  });

  it("does not open settings for other section types", () => {
    addSectionFromPalette("hero-banner");
    addSectionFromPalette("search-bar");
    expect(store().settingsSectionId).toBeNull();
  });
});