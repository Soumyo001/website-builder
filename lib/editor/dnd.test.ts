import { describe, expect, it } from "vitest";
import { CANVAS_DROPPABLE_ID, getDragData, getDropIndex } from "./dnd";

const ids = ["a", "b", "c"];
const rect = { top: 100, height: 100 }; // middle at y = 150

describe("getDropIndex", () => {
  it("returns null when not over anything or over an unknown id", () => {
    expect(getDropIndex({ overId: null, sectionIds: ids, activeCenterY: 0, overRect: null })).toBeNull();
    expect(getDropIndex({ overId: "zzz", sectionIds: ids, activeCenterY: 0, overRect: rect })).toBeNull();
  });

  it("appends when over the canvas background (including an empty canvas)", () => {
    expect(getDropIndex({ overId: CANVAS_DROPPABLE_ID, sectionIds: ids, activeCenterY: null, overRect: null })).toBe(3);
    expect(getDropIndex({ overId: CANVAS_DROPPABLE_ID, sectionIds: [], activeCenterY: null, overRect: null })).toBe(0);
  });

  it("inserts before a section when above its middle, after it when below", () => {
    expect(getDropIndex({ overId: "b", sectionIds: ids, activeCenterY: 120, overRect: rect })).toBe(1);
    expect(getDropIndex({ overId: "b", sectionIds: ids, activeCenterY: 180, overRect: rect })).toBe(2);
  });

  it("falls back to 'before' when positions are unknown (keyboard dragging)", () => {
    expect(getDropIndex({ overId: "c", sectionIds: ids, activeCenterY: null, overRect: null })).toBe(2);
  });
});

describe("getDragData", () => {
  it("accepts valid palette and canvas data", () => {
    expect(getDragData({ data: { current: { origin: "canvas" } } })).toEqual({ origin: "canvas" });
    expect(getDragData({ data: { current: { origin: "palette", sectionType: "property-tiles" } } })).toEqual({
      origin: "palette",
      sectionType: "property-tiles",
    });
  });

  it("rejects missing or malformed data", () => {
    expect(getDragData(null)).toBeNull();
    expect(getDragData({ data: { current: undefined } })).toBeNull();
    expect(getDragData({ data: { current: { origin: "palette", sectionType: "nope" } } })).toBeNull();
    expect(getDragData({ data: { current: { foo: 1 } } })).toBeNull();
  });
});