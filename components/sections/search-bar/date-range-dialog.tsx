"use client";

import { Dialog } from "@base-ui/react/dialog";
import { CalendarDays, X } from "lucide-react";
import { useState } from "react";
import {
  addMonths,
  formatRange,
  isSameDay,
  monthWeeks,
  nightsBetween,
  pickDay,
  startOfDay,
  toIsoDate,
  type DateRange,
} from "@/lib/date-range";
import { cn } from "@/lib/utils";
import { FieldButtonContent, fieldButtonName, fieldClasses } from "./search-field";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dayName = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

interface Draft {
  start: Date | null;
  end: Date | null;
}

/** Colours and sizes measured from rentbyowner.com's date picker. */
const NAVY = "rgb(16,48,118)";
const DIVIDER = "border-[rgb(221,221,221)]";

interface MonthProps {
  month: Date;
  today: Date;
  draft: Draft;
  hovered: Date | null;
  onPick: (day: Date) => void;
  onHover: (day: Date | null) => void;
  /** Previous or next month button, in the caption's left or right corner. */
  nav: { side: "prev" | "next"; disabled: boolean; onClick: () => void };
  className?: string;
}

function MonthTable({ month, today, draft, hovered, onPick, onHover, nav, className }: MonthProps) {
  // While only check-in is picked, the days up to the hovered one show the range it would make.
  const rangeEnd = draft.end ?? (draft.start && hovered && hovered > draft.start ? hovered : null);

  const navButton = (
    <button
      type="button"
      aria-label={nav.side === "prev" ? "Previous month" : "Next month"}
      onClick={nav.onClick}
      disabled={nav.disabled}
      className="h-[26px] rounded-[4px] bg-[rgb(1,53,115)] px-2.5 text-xs leading-[14px] font-bold text-white hover:brightness-110 focus-visible:ring-2 focus-visible:ring-[rgb(1,53,115)]/40 focus-visible:ring-offset-1 focus-visible:outline-none disabled:invisible"
    >
      {nav.side === "prev" ? "<" : ">"}
    </button>
  );

  return (
    <table
      className={cn(
        "w-full min-w-0 flex-1 border-collapse text-xs leading-[14px] text-[rgb(72,76,85)] sm:max-w-[325px]",
        className,
      )}
    >
      <caption className="sr-only">{monthName.format(month)}</caption>
      <thead>
        <tr className={cn("h-[30px] border-b", DIVIDER)}>
          <th className="w-[47px] p-px text-left">{nav.side === "prev" && navButton}</th>
          <th colSpan={5} aria-hidden className="p-px text-sm leading-[14px] font-bold uppercase">
            {monthName.format(month)}
          </th>
          <th className="w-[47px] p-px text-right">{nav.side === "next" && navButton}</th>
        </tr>
        <tr className="h-6">
          {WEEKDAYS.map((weekday) => (
            <th key={weekday} scope="col" className="p-px text-[11px] font-normal uppercase">
              <abbr title={weekday} className="no-underline">
                {weekday}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(month).map((week) => (
          <tr key={toIsoDate(week[0]!)}>
            {week.map((day) => {
              if (day.getMonth() !== month.getMonth()) return <td key={toIsoDate(day)} className="h-8 p-0" />;
              const past = day < today;
              const isStart = draft.start !== null && isSameDay(day, draft.start);
              const isEnd = rangeEnd !== null && isSameDay(day, rangeEnd);
              const between = draft.start !== null && rangeEnd !== null && day > draft.start && day < rangeEnd;
              const isToday = isSameDay(day, today);
              return (
                <td key={toIsoDate(day)} className="h-8 p-0">
                  <button
                    type="button"
                    disabled={past}
                    aria-label={dayName.format(day)}
                    aria-pressed={isStart || (isEnd && draft.end !== null)}
                    onClick={() => onPick(day)}
                    onMouseEnter={() => onHover(day)}
                    onFocus={() => onHover(day)}
                    style={isStart || isEnd ? { backgroundColor: NAVY } : undefined}
                    className={cn(
                      "h-8 w-full px-[7px] text-xs leading-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(16,48,115)] focus-visible:ring-inset",
                      past ? "cursor-default text-[rgb(172,178,193)]" : "cursor-pointer text-[rgb(26,26,46)]",
                      !past && !isStart && !isEnd && !between && "hover:bg-[rgba(16,48,115,0.1)]",
                      between && "bg-[rgba(16,48,115,0.3)]",
                      (isStart || isEnd) && "text-white",
                      isStart && (rangeEnd ? "rounded-l-[5px]" : "rounded-[5px]"),
                      isEnd && "rounded-r-[5px]",
                      isToday && !isStart && !isEnd && !between && "rounded-[5px] bg-white shadow-[inset_0_0_0_1px_rgb(16,48,115)]",
                    )}
                  >
                    {day.getDate()}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The Date field: opens a "When do you want to travel?" window with two months side by side.
 * Pick check-in, then check-out; Continue fills the field, Skip clears it.
 */
export function DatesField({ placeholder }: { placeholder: string }) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<DateRange | null>(null);
  const [draft, setDraft] = useState<Draft>({ start: null, end: null });
  const [firstMonth, setFirstMonth] = useState(() => addMonths(new Date(), 0));
  const [hovered, setHovered] = useState<Date | null>(null);
  const [today, setToday] = useState(() => startOfDay(new Date()));

  function handleOpenChange(next: boolean) {
    if (next) {
      // Start from the saved stay, with "today" fresh in case the page was left open overnight.
      const now = startOfDay(new Date());
      setToday(now);
      setDraft(range ? { ...range } : { start: null, end: null });
      setFirstMonth(addMonths(range?.start ?? now, 0));
      setHovered(null);
    }
    setOpen(next);
  }

  const value = range ? formatRange(range) : null;
  const nights = draft.start && draft.end ? nightsBetween(draft.start, draft.end) : 0;
  const canGoBack = firstMonth > addMonths(today, 0);
  const sharedMonthProps = {
    today,
    draft,
    hovered,
    onPick: (day: Date) => setDraft((current) => pickDay(current, day)),
    onHover: setHovered,
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <input type="hidden" name="checkIn" value={range ? toIsoDate(range.start) : ""} />
      <input type="hidden" name="checkOut" value={range ? toIsoDate(range.end) : ""} />
      <Dialog.Trigger
        aria-label={fieldButtonName("Date", value, placeholder)}
        className={cn(fieldClasses, "cursor-pointer outline-none focus-visible:bg-muted/60")}
      >
        <FieldButtonContent
          icon={<CalendarDays className="size-5" />}
          label="Date"
          value={value}
          placeholder={placeholder}
        />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgba(16,48,115,0.7)] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-1rem)] w-[691px] max-w-[calc(100vw-1rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] border border-[rgb(136,136,136)] bg-white text-black shadow-[0_4px_8px_0_rgba(0,0,0,0.2),0_6px_20px_0_rgba(0,0,0,0.19)] outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
          <div className="relative pt-3">
            <Dialog.Title className="px-10 text-center text-xl leading-9 font-bold">When do you want to travel?</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="absolute top-3 right-0 flex h-7 w-10 cursor-pointer items-center justify-center px-[11px] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(16,48,115)]/40"
            >
              <X aria-hidden className="size-[18px]" />
            </Dialog.Close>
          </div>

          <div className="p-5" onMouseLeave={() => setHovered(null)}>
            {/* items-start: a 5-week month keeps 32px rows beside a 6-week one. */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0">
              <MonthTable
                month={firstMonth}
                className={cn("sm:border-r", DIVIDER)}
                nav={{ side: "prev", disabled: !canGoBack, onClick: () => setFirstMonth((m) => addMonths(m, -1)) }}
                {...sharedMonthProps}
              />
              <MonthTable
                month={addMonths(firstMonth, 1)}
                nav={{ side: "next", disabled: false, onClick: () => setFirstMonth((m) => addMonths(m, 1)) }}
                {...sharedMonthProps}
              />
            </div>
          </div>

          <div className="flex items-center justify-end px-2 pb-2.5">
            <button
              type="button"
              onClick={() => {
                setRange(null);
                setOpen(false);
              }}
              className="h-14 cursor-pointer pr-[55px] text-base font-semibold text-[rgb(0,205,146)] outline-none hover:underline focus-visible:underline"
            >
              Skip
            </button>
            <button
              type="button"
              disabled={nights === 0}
              onClick={() => {
                if (draft.start && draft.end) setRange({ start: draft.start, end: draft.end });
                setOpen(false);
              }}
              className="flex h-[54px] min-w-[151px] cursor-pointer flex-col items-center justify-center rounded-[10px] bg-[rgb(0,205,146)] px-[15px] py-2.5 text-white shadow-[0_2px_5px_0_rgba(0,0,0,0.2)] outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[rgb(0,205,146)]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-base leading-[17px] font-bold">Continue</span>
              {nights > 0 && <span className="text-sm leading-[17px]">{nights === 1 ? "1 Night" : `${nights} Nights`}</span>}
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}