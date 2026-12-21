import { describe, expect, it } from "vitest";
import { addMonths, formatRange, monthWeeks, nightsBetween, pickDay, toIsoDate } from "./date-range";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("date range helpers", () => {
  it("lays out a month in Sunday-first weeks, with the neighbouring months' days", () => {
    const december = monthWeeks(day(2026, 12, 1));
    expect(december).toHaveLength(5);
    expect(toIsoDate(december[0]![0]!)).toBe("2026-11-29"); // Dec 1 2026 is a Tuesday
    expect(toIsoDate(december[4]![6]!)).toBe("2027-01-02");

    const january = monthWeeks(day(2027, 1, 1));
    expect(january).toHaveLength(6);
    expect(toIsoDate(january[0]![0]!)).toBe("2026-12-27");
  });

  it("counts nights, including across months and years", () => {
    expect(nightsBetween(day(2026, 12, 25), day(2026, 12, 31))).toBe(6);
    expect(nightsBetween(day(2026, 12, 30), day(2027, 1, 2))).toBe(3);
  });

  it("picks check-in first, then check-out, and starts again after that", () => {
    const empty = { start: null, end: null };
    const checkIn = pickDay(empty, day(2026, 12, 25));
    expect(checkIn).toEqual({ start: day(2026, 12, 25), end: null });
    expect(pickDay(checkIn, day(2026, 12, 31))).toEqual({ start: day(2026, 12, 25), end: day(2026, 12, 31) });
    // A day on or before check-in becomes the new check-in.
    expect(pickDay(checkIn, day(2026, 12, 24))).toEqual({ start: day(2026, 12, 24), end: null });
    expect(pickDay(checkIn, day(2026, 12, 25))).toEqual({ start: day(2026, 12, 25), end: null });
    // After a full range, the next click starts a new one.
    expect(pickDay({ start: day(2026, 12, 25), end: day(2026, 12, 31) }, day(2027, 1, 5))).toEqual({
      start: day(2027, 1, 5),
      end: null,
    });
  });

  it("moves between months across a year end", () => {
    expect(toIsoDate(addMonths(day(2026, 12, 21), 1))).toBe("2027-01-01");
    expect(toIsoDate(addMonths(day(2027, 1, 15), -1))).toBe("2026-12-01");
  });

  it("formats a stay for the field", () => {
    expect(formatRange({ start: day(2026, 12, 25), end: day(2027, 1, 2) })).toBe("Dec 25 - Jan 2");
  });
});