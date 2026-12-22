import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { allSections, findSection, getList, PAGE_LIST } from "@/lib/section-tree";
import { columnsWith } from "@/test/columns";
import { HISTORY_LIMIT, initialEditorState, useEditorStore } from "./editor-store";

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

describe("undo and redo", () => {
  it("undoes and redoes every kind of page change", () => {
    const a = createSection("hero-banner");
    const b = createSection("property-tiles");
    store().insertSection(a);
    store().insertSection(b);
    store().moveSection(b.id, "up");
    store().toggleHidden(a.id);
    store().updateSettings(b.id, "property-tiles", { ...b.settings, location: "Dhaka" });
    store().duplicateSection(a.id);
    store().reorderSections(b.id, a.id);
    store().removeSection(a.id);
    const final = store().sections;

    const versions: string[] = [];
    while (store().past.length > 0) {
      versions.push(JSON.stringify(store().sections));
      store().undo();
    }
    expect(store().sections).toEqual([]); // back to the empty page
    expect(versions).toHaveLength(8);

    while (store().future.length > 0) store().redo();
    expect(store().sections).toEqual(final);
  });

  it("restores the exact earlier version, including settings", () => {
    const tiles = createSection("property-tiles");
    store().insertSection(tiles);
    store().updateSettings(tiles.id, "property-tiles", { ...tiles.settings, location: "Dhaka", viewType: "list" });

    store().undo();
    expect(store().sections[0]?.settings).toEqual(tiles.settings);

    store().redo();
    expect(store().sections[0]?.settings).toMatchObject({ location: "Dhaka", viewType: "list" });
  });

  it("clears redo after a new change", () => {
    store().insertSection(createSection("hero-banner"));
    store().undo();
    expect(store().future).toHaveLength(1);

    store().insertSection(createSection("search-bar"));
    expect(store().future).toHaveLength(0);
    store().redo(); // nothing to redo
    expect(store().sections.map((s) => s.type)).toEqual(["search-bar"]);
  });

  it("does not record history for selection, dialogs, device or changes that do nothing", () => {
    const a = createSection("hero-banner");
    store().insertSection(a);
    const steps = store().past.length;

    store().selectSection(null);
    store().openSettings(a.id);
    store().closeSettings();
    store().setDevice("tablet");
    store().moveSection(a.id, "up"); // already first
    store().reorderSections(a.id, a.id);
    store().updateSettings(a.id, "search-bar", { locationPlaceholder: "", datePlaceholder: "", guestsPlaceholder: "", buttonLabel: "" });
    store().removeSection("missing-id");

    expect(store().past).toHaveLength(steps);
  });

  it("keeps at most HISTORY_LIMIT steps", () => {
    const a = createSection("search-bar");
    store().insertSection(a);
    for (let i = 0; i < HISTORY_LIMIT + 20; i += 1) store().toggleHidden(a.id);
    expect(store().past).toHaveLength(HISTORY_LIMIT);
  });

  it("drops a selection or open dialog for a section that no longer exists", () => {
    const a = createSection("property-tiles");
    store().insertSection(a);
    store().openSettings(a.id);

    store().undo(); // before the section was added

    expect(store().selectedId).toBeNull();
    expect(store().settingsSectionId).toBeNull();
  });

  it("is clean again when undo returns to the saved page", () => {
    const a = createSection("hero-banner");
    store().insertSection(a);
    store().markSaved("2026-12-15T00:00:00.000Z");
    store().toggleHidden(a.id);
    expect(store().isDirty).toBe(true);

    store().undo();
    expect(store().isDirty).toBe(false);

    store().undo(); // past the save
    expect(store().isDirty).toBe(true);
  });

  it("starts a fresh history when a page is loaded", () => {
    store().insertSection(createSection("hero-banner"));
    store().undo();

    store().loadLayout([createSection("search-bar")], null);

    expect(store().past).toHaveLength(0);
    expect(store().future).toHaveLength(0);
  });
});

describe("replacing the whole page", () => {
  it("swaps in new sections as one undoable step and clears the selection", () => {
    const old = createSection("hero-banner");
    store().insertSection(old);
    store().openSettings(old.id);
    const imported = [createSection("search-bar"), createSection("property-tiles")];

    store().replaceSections(imported);
    expect(store().sections).toEqual(imported);
    expect(store().selectedId).toBeNull();
    expect(store().settingsSectionId).toBeNull();
    expect(store().isDirty).toBe(true);

    store().undo();
    expect(ids()).toEqual([old.id]);
  });
});

describe("sections inside columns", () => {
  function setupColumns() {
    const text = createSection("text");
    const search = createSection("search-bar");
    const columns = columnsWith("two-columns", [[text, search], []]);
    const hero = createSection("hero-banner");
    store().loadLayout([hero, columns], null);
    const left = { parentId: columns.id, column: 0 };
    const right = { parentId: columns.id, column: 1 };
    const column = (list: typeof left) => getList(store().sections, list).map((s) => s.id);
    return { text, search, columns, hero, left, right, column };
  }

  it("inserts into a column and selects the new section", () => {
    const { right, column } = setupColumns();
    const tiles = createSection("property-tiles");
    store().insertSection(tiles, undefined, right);
    expect(column(right)).toEqual([tiles.id]);
    expect(store().selectedId).toBe(tiles.id);
    expect(store().isDirty).toBe(true);
  });

  it("ignores a Columns section dropped into a column", () => {
    const { left, column, text, search } = setupColumns();
    store().insertSection(createSection("three-columns"), 0, left);
    expect(column(left)).toEqual([text.id, search.id]);
    expect(store().past).toHaveLength(0);
  });

  it("edits, hides, moves and duplicates sections inside a column", () => {
    const { left, column, text, search } = setupColumns();

    store().updateSettings(text.id, "text", { ...text.settings, text: "Hello" });
    expect(findSection(store().sections, text.id)).toMatchObject({ settings: { text: "Hello" } });

    store().toggleHidden(search.id);
    expect(findSection(store().sections, search.id)?.hidden).toBe(true);

    store().moveSection(search.id, "up");
    expect(column(left)).toEqual([search.id, text.id]);
    store().moveSection(search.id, "up"); // already first: nothing happens
    expect(column(left)).toEqual([search.id, text.id]);

    store().duplicateSection(text.id);
    const copyId = store().selectedId!;
    expect(column(left)).toEqual([search.id, text.id, copyId]);
  });

  it("reorders by drag only inside one list", () => {
    const { left, column, text, search, hero } = setupColumns();
    store().reorderSections(search.id, text.id);
    expect(column(left)).toEqual([search.id, text.id]);
    store().reorderSections(hero.id, text.id); // different lists: use moveSectionTo instead
    expect(column(left)).toEqual([search.id, text.id]);
  });

  it("moves sections into, out of and between columns", () => {
    const { left, right, column, text, search, hero, columns } = setupColumns();

    store().moveSectionTo(hero.id, { list: right, index: 0 });
    expect(column(right)).toEqual([hero.id]);
    expect(store().sections.map((s) => s.id)).toEqual([columns.id]);

    store().moveSectionTo(text.id, { list: PAGE_LIST, index: 1 });
    expect(store().sections.map((s) => s.id)).toEqual([columns.id, text.id]);
    expect(column(left)).toEqual([search.id]);

    store().moveSectionTo(search.id, { list: right, index: 1 });
    expect(column(right)).toEqual([hero.id, search.id]);
    expect(store().past).toHaveLength(3);
  });

  it("duplicates a Columns section with new ids for everything inside", () => {
    const { columns } = setupColumns();
    store().duplicateSection(columns.id);
    const all = allSections(store().sections).map((s) => s.id);
    expect(new Set(all).size).toBe(all.length);
    expect(store().sections).toHaveLength(3);
  });

  it("deletes a Columns section with its contents and clears a selection inside it", () => {
    const { columns, search, hero } = setupColumns();
    store().openSettings(search.id);
    expect(store().settingsSectionId).toBe(search.id);

    store().removeSection(columns.id);
    expect(allSections(store().sections).map((s) => s.id)).toEqual([hero.id]);
    expect(store().selectedId).toBeNull();
    expect(store().settingsSectionId).toBeNull();

    store().undo();
    expect(findSection(store().sections, search.id)).not.toBeNull();
  });
});