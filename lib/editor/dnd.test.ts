import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { PAGE_LIST } from "@/lib/section-tree";
import { columnsWith } from "@/test/columns";
import {
  CANVAS_DROPPABLE_ID,
  columnDroppableId,
  getCanvasDrop,
  getDragData,
  getDropTarget,
  parseColumnDroppableId,
} from "./dnd";

const a = createSection("hero-banner");
const b = createSection("search-bar");
const inner = createSection("text");
const columns = columnsWith("two-columns", [[inner], []]);
const sections = [a, b, columns];
const rect = { top: 100, height: 100 }; // middle at y = 150
const leftColumn = { parentId: columns.id, column: 0 };
const rightColumn = { parentId: columns.id, column: 1 };

describe("getDropTarget", () => {
  it("returns null when not over anything or over an unknown id", () => {
    expect(getDropTarget({ overId: null, sections, pointerY: 0, overRect: null })).toBeNull();
    expect(getDropTarget({ overId: "zzz", sections, pointerY: 0, overRect: rect })).toBeNull();
  });

  it("appends to the page when over the canvas background (including an empty canvas)", () => {
    expect(getDropTarget({ overId: CANVAS_DROPPABLE_ID, sections, pointerY: null, overRect: null })).toEqual({
      list: PAGE_LIST,
      index: 3,
    });
    expect(getDropTarget({ overId: CANVAS_DROPPABLE_ID, sections: [], pointerY: null, overRect: null })).toEqual({
      list: PAGE_LIST,
      index: 0,
    });
  });

  it("inserts before a section when above its middle, after it when below", () => {
    expect(getDropTarget({ overId: b.id, sections, pointerY: 120, overRect: rect })).toEqual({ list: PAGE_LIST, index: 1 });
    expect(getDropTarget({ overId: b.id, sections, pointerY: 180, overRect: rect })).toEqual({ list: PAGE_LIST, index: 2 });
  });

  it("works the same for a section inside a column", () => {
    expect(getDropTarget({ overId: inner.id, sections, pointerY: 180, overRect: rect })).toEqual({
      list: leftColumn,
      index: 1,
    });
  });

  it("appends to a column when over its free space", () => {
    expect(getDropTarget({ overId: columnDroppableId(rightColumn), sections, pointerY: 0, overRect: rect })).toEqual({
      list: rightColumn,
      index: 0,
    });
    expect(getDropTarget({ overId: columnDroppableId(leftColumn), sections, pointerY: 0, overRect: rect })).toEqual({
      list: leftColumn,
      index: 1,
    });
  });

  it("falls back to 'before' when positions are unknown (keyboard dragging)", () => {
    expect(getDropTarget({ overId: columns.id, sections, pointerY: null, overRect: null })).toEqual({
      list: PAGE_LIST,
      index: 2,
    });
  });
});

describe("getCanvasDrop", () => {
  it("reorders when over a section of the same list", () => {
    expect(getCanvasDrop(sections, a.id, b.id, { list: PAGE_LIST, index: 2 })).toEqual({ kind: "reorder" });
  });

  it("moves when over another list or a column's free space", () => {
    const into = { list: rightColumn, index: 0 };
    expect(getCanvasDrop(sections, a.id, columnDroppableId(rightColumn), into)).toEqual({ kind: "move", to: into });
    const out = { list: PAGE_LIST, index: 0 };
    expect(getCanvasDrop(sections, inner.id, a.id, out)).toEqual({ kind: "move", to: out });
  });

  it("does nothing without a target or for an unknown section", () => {
    expect(getCanvasDrop(sections, a.id, b.id, null)).toBeNull();
    expect(getCanvasDrop(sections, "nope", b.id, { list: PAGE_LIST, index: 0 })).toBeNull();
  });
});

describe("column droppable ids", () => {
  it("round-trips a column and rejects other ids", () => {
    expect(parseColumnDroppableId(columnDroppableId(rightColumn))).toEqual(rightColumn);
    expect(parseColumnDroppableId(CANVAS_DROPPABLE_ID)).toBeNull();
    expect(parseColumnDroppableId(a.id)).toBeNull();
  });
});

describe("getDragData", () => {
  it("accepts valid palette and canvas data", () => {
    expect(getDragData({ data: { current: { origin: "palette", sectionType: "property-tiles" } } })).toEqual({
      origin: "palette",
      sectionType: "property-tiles",
    });
    expect(
      getDragData({ data: { current: { origin: "canvas", sectionType: "text", list: { parentId: null } } } }),
    ).toEqual({ origin: "canvas", sectionType: "text", list: PAGE_LIST });
    expect(getDragData({ data: { current: { origin: "canvas", sectionType: "text", list: rightColumn } } })).toEqual({
      origin: "canvas",
      sectionType: "text",
      list: rightColumn,
    });
  });

  it("rejects missing or malformed data", () => {
    expect(getDragData(null)).toBeNull();
    expect(getDragData({ data: { current: undefined } })).toBeNull();
    expect(getDragData({ data: { current: { origin: "palette", sectionType: "nope" } } })).toBeNull();
    expect(getDragData({ data: { current: { origin: "canvas", sectionType: "text" } } })).toBeNull();
    expect(getDragData({ data: { current: { origin: "canvas", sectionType: "text", list: { parentId: "x" } } } })).toBeNull();
    expect(getDragData({ data: { current: { foo: 1 } } })).toBeNull();
  });
});