import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import type { Section } from "@/lib/types/section";
import { columnsWith } from "@/test/columns";
import {
  allSections,
  canPlaceIn,
  cloneWithNewIds,
  countInnerSections,
  findLocation,
  findSection,
  getList,
  insertAt,
  isSameList,
  moveTo,
  moveWithinList,
  PAGE_LIST,
  removeById,
  replaceById,
} from "./section-tree";

function samplePage() {
  const hero = createSection("hero-banner");
  const text = createSection("text");
  const search = createSection("search-bar");
  const tiles = createSection("property-tiles");
  const columns = columnsWith("two-columns", [[text, search], [tiles]]);
  const page: Section[] = [hero, columns];
  return { page, hero, columns, text, search, tiles };
}

const ids = (sections: readonly Section[]) => sections.map((s) => s.id);
const left = (parentId: string) => ({ parentId, column: 0 });
const right = (parentId: string) => ({ parentId, column: 1 });

describe("finding sections", () => {
  it("lists and finds sections on the page and inside columns", () => {
    const { page, hero, columns, text, search, tiles } = samplePage();
    expect(ids(allSections(page))).toEqual([hero.id, columns.id, text.id, search.id, tiles.id]);
    expect(findSection(page, tiles.id)).toBe(tiles);
    expect(findSection(page, "nope")).toBeNull();
  });

  it("knows which list and index a section is at", () => {
    const { page, columns, search, tiles } = samplePage();
    expect(findLocation(page, columns.id)).toEqual({ list: PAGE_LIST, index: 1 });
    expect(findLocation(page, search.id)).toEqual({ list: left(columns.id), index: 1 });
    expect(findLocation(page, tiles.id)).toEqual({ list: right(columns.id), index: 0 });
    expect(findLocation(page, "nope")).toBeNull();
  });

  it("reads a list and compares list references", () => {
    const { page, columns, tiles } = samplePage();
    expect(getList(page, PAGE_LIST)).toBe(page);
    expect(ids(getList(page, right(columns.id)))).toEqual([tiles.id]);
    expect(getList(page, { parentId: "nope", column: 0 })).toEqual([]);
    expect(isSameList(left(columns.id), left(columns.id))).toBe(true);
    expect(isSameList(left(columns.id), right(columns.id))).toBe(false);
    expect(isSameList(PAGE_LIST, left(columns.id))).toBe(false);
  });

  it("counts the sections inside a Columns section", () => {
    const { columns, hero } = samplePage();
    expect(countInnerSections(columns)).toBe(3);
    expect(countInnerSections(hero)).toBe(0);
  });
});

describe("changing the tree", () => {
  it("inserts into a column without touching the original arrays", () => {
    const { page, columns, text, search } = samplePage();
    const added = createSection("text");
    const next = insertAt(page, added, { list: left(columns.id), index: 1 })!;
    expect(ids(getList(next, left(columns.id)))).toEqual([text.id, added.id, search.id]);
    expect(ids(getList(page, left(columns.id)))).toHaveLength(2);
    expect(next[0]).toBe(page[0]); // unchanged sections keep their reference
  });

  it("never puts a Columns section inside a column", () => {
    const { page, columns } = samplePage();
    const nested = createSection("three-columns");
    expect(canPlaceIn(nested, left(columns.id))).toBe(false);
    expect(canPlaceIn(nested, PAGE_LIST)).toBe(true);
    expect(insertAt(page, nested, { list: left(columns.id), index: 0 })).toBeNull();
  });

  it("does nothing for a column that doesn't exist", () => {
    const { page } = samplePage();
    expect(insertAt(page, createSection("text"), { list: { parentId: "nope", column: 0 }, index: 0 })).toBeNull();
    expect(insertAt(page, createSection("text"), { list: { parentId: page[1]!.id, column: 5 }, index: 0 })).toBeNull();
  });

  it("removes a section from a column, and a Columns section with everything inside it", () => {
    const { page, columns, text, search, hero } = samplePage();
    expect(ids(getList(removeById(page, text.id), left(columns.id)))).toEqual([search.id]);
    const withoutColumns = removeById(page, columns.id);
    expect(ids(allSections(withoutColumns))).toEqual([hero.id]);
  });

  it("replaces a section inside a column", () => {
    const { page, columns, search } = samplePage();
    const hidden = { ...search, hidden: true };
    expect(getList(replaceById(page, hidden), left(columns.id))[1]).toBe(hidden);
  });

  it("moves a section up and down inside its column", () => {
    const { page, columns, text, search } = samplePage();
    expect(ids(getList(moveWithinList(page, search.id, 0)!, left(columns.id)))).toEqual([search.id, text.id]);
    expect(moveWithinList(page, search.id, 2)).toBeNull();
    expect(moveWithinList(page, search.id, 1)).toBeNull();
  });
});

describe("moving between lists", () => {
  it("moves a page section into a column at the drop position", () => {
    const { page, hero, columns, tiles } = samplePage();
    const next = moveTo(page, hero.id, { list: right(columns.id), index: 0 })!;
    expect(ids(next)).toEqual([columns.id]);
    expect(ids(getList(next, right(columns.id)))).toEqual([hero.id, tiles.id]);
  });

  it("moves a section out of a column onto the page, and between columns", () => {
    const { page, hero, columns, text, search, tiles } = samplePage();
    const out = moveTo(page, text.id, { list: PAGE_LIST, index: 0 })!;
    expect(ids(out)).toEqual([text.id, hero.id, columns.id]);

    const across = moveTo(page, search.id, { list: right(columns.id), index: 1 })!;
    expect(ids(getList(across, left(columns.id)))).toEqual([text.id]);
    expect(ids(getList(across, right(columns.id)))).toEqual([tiles.id, search.id]);
  });

  it("counts the target index as it is before the move inside the same list", () => {
    const { page, columns, text, search } = samplePage();
    // Dropped below the last section of its own column: ends up last.
    const next = moveTo(page, text.id, { list: left(columns.id), index: 2 })!;
    expect(ids(getList(next, left(columns.id)))).toEqual([search.id, text.id]);
    // Dropped right where it already is: nothing to do.
    expect(moveTo(page, text.id, { list: left(columns.id), index: 1 })).toBeNull();
    expect(moveTo(page, text.id, { list: left(columns.id), index: 0 })).toBeNull();
  });

  it("refuses to move a Columns section into a column (also its own)", () => {
    const { page, columns } = samplePage();
    expect(moveTo(page, columns.id, { list: left(columns.id), index: 0 })).toBeNull();
  });
});

describe("cloneWithNewIds", () => {
  it("gives the copy and everything inside it new ids, and copies settings deeply", () => {
    const { columns } = samplePage();
    const copy = cloneWithNewIds(columns);
    const before = ids(allSections([columns]));
    const after = ids(allSections([copy]));
    expect(after).toHaveLength(before.length);
    expect(after.some((id) => before.includes(id))).toBe(false);
    expect(copy.settings.columns).not.toBe(columns.settings.columns);
    expect(copy.settings.columns[0]![0]!.settings).toEqual(columns.settings.columns[0]![0]!.settings);
  });
});