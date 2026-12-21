"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown, Minus, Plus, Users } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { FieldButtonContent, fieldButtonName, fieldClasses } from "./search-field";

/** The most guests the counter allows. */
export const MAX_GUESTS = 30;

export function guestsLabel(count: number): string {
  return `${count} ${count === 1 ? "Guest" : "Guests"}`;
}

/** Teal buttons, sizes measured from rentbyowner.com's guest popup. */
const accentButton =
  "flex items-center justify-center rounded-[4px] bg-[rgb(0,205,146)] text-white transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[rgb(0,205,146)]/40 focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The Guests field: opens a small popup under it with a −/+ counter, Clear and Save.
 * The count only changes the field on Save; closing the popup any other way drops the change.
 */
export function GuestsField({ placeholder }: { placeholder: string }) {
  const [open, setOpen] = useState(false);
  const [guests, setGuests] = useState(0); // 0 = not chosen
  const [draft, setDraft] = useState(0);
  const value = guests ? guestsLabel(guests) : null;

  function handleOpenChange(next: boolean) {
    if (next) setDraft(guests);
    setOpen(next);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <input type="hidden" name="guests" value={guests || ""} />
      <Popover.Trigger
        aria-label={fieldButtonName("Guests", value, placeholder)}
        className={cn(fieldClasses, "cursor-pointer outline-none focus-visible:bg-muted/60")}
      >
        <FieldButtonContent
          icon={<Users className="size-5" />}
          label="Guests"
          value={value}
          placeholder={placeholder}
          trailing={
            <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
          }
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="center" sideOffset={12} collisionPadding={8} className="z-50">
          <Popover.Popup className="flex w-65 flex-col gap-3.5 rounded-[14px] border-2 border-[rgb(0,205,146)] bg-white p-2.5 text-lg leading-6 text-[rgb(34,34,34)] shadow-[0_2px_20px_0_rgba(0,0,0,0.2)] outline-none">
            {/* The pointer up to the field: a white square turned 45°, with the popup's border on two sides. */}
            <Popover.Arrow className="size-3.5 rotate-45 border-t-2 border-l-2 border-[rgb(0,205,146)] bg-white data-[side=bottom]:-top-2.25" />

            <div className="flex items-center justify-between border-b border-[rgb(229,231,235)] pb-3.5">
              <Popover.Title className="text-lg leading-6 font-normal text-black">Guests</Popover.Title>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Fewer guests"
                  disabled={draft === 0}
                  onClick={() => setDraft((n) => Math.max(0, n - 1))}
                  className={cn(accentButton, "size-7.5")}
                >
                  <Minus aria-hidden className="size-4" />
                </button>
                <output aria-live="polite" aria-label="Guests" className="min-w-2.5 text-center text-lg leading-5.75 text-black">
                  {draft}
                </output>
                <button
                  type="button"
                  aria-label="More guests"
                  disabled={draft >= MAX_GUESTS}
                  onClick={() => setDraft((n) => Math.min(MAX_GUESTS, n + 1))}
                  className={cn(accentButton, "size-7.5")}
                >
                  <Plus aria-hidden className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setDraft(0);
                  setGuests(0);
                }}
                className={cn(accentButton, "h-8.5 p-2.5 text-sm leading-3.5")}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuests(draft);
                  setOpen(false);
                }}
                className={cn(accentButton, "h-8.5 p-2.5 text-sm leading-3.5")}
              >
                Save
              </button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}