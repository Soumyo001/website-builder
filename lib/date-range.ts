/**
 * Calendar helpers for the Search Bar's date picker. Dates are local days at midnight,
 * so a stay never shifts by a day because of the visitor's time zone.
 */

export interface DateRange {
  start: Date;
  end: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The same day at 00:00 local time. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** The first day of the month, `months` months later (or earlier, when negative). */
export function addMonths(month: Date, months: number): Date {
  return new Date(month.getFullYear(), month.getMonth() + months, 1);
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Whole nights from check-in to check-out (Dec 25 to Dec 31 is 6 nights). */
export function nightsBetween(start: Date, end: Date): number {
  return Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / DAY_MS);
}

/**
 * The weeks shown for a month, Sunday first, including the days of the months
 * before and after that fill the first and last week (5 or 6 weeks).
 */
export function monthWeeks(month: Date): Date[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weekCount = Math.ceil((first.getDay() + daysInMonth) / 7);
  let day = addDays(first, -first.getDay());
  return Array.from({ length: weekCount }, () =>
    Array.from({ length: 7 }, () => {
      const current = day;
      day = addDays(day, 1);
      return current;
    }),
  );
}

/**
 * The range after a click on `day`. The first click picks check-in, the second check-out.
 * A click on or before check-in, or after a full range, starts again from that day.
 */
export function pickDay(range: { start: Date | null; end: Date | null }, day: Date) {
  if (range.start && !range.end && day > range.start) return { start: range.start, end: day };
  return { start: day, end: null };
}

const monthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

/** "Dec 25 - Dec 31" */
export function formatRange({ start, end }: DateRange): string {
  return `${monthDay.format(start)} - ${monthDay.format(end)}`;
}

/** "2026-12-25", for the form's hidden fields. */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}