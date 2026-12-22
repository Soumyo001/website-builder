"use client";

import { MapPin, Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { LocationCombobox } from "@/components/settings/location-combobox";
import type { SectionRendererProps } from "@/lib/registry/types";
import { DatesField } from "./date-range-dialog";
import { GuestsField, guestsLabel } from "./guests-popover";
import { fieldClasses, fieldLabelClasses } from "./search-field";

/**
 * Location / date / guests search bar with a Search button.
 * In the editor the fields are inert so clicks select the section instead of focusing inputs.
 */
export function SearchBarSection({ section, mode }: SectionRendererProps<"search-bar">) {
  const { locationPlaceholder, datePlaceholder, guestsPlaceholder, buttonLabel } = section.settings;
  const baseId = useId();
  const [message, setMessage] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const isEditor = mode === "editor";
  const locationId = `${baseId}-location`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const location = String(data.get("location") ?? "").trim();
    const checkIn = String(data.get("checkIn") ?? "");
    const checkOut = String(data.get("checkOut") ?? "");
    const guests = Number(data.get("guests") || 0);
    if (!location) {
      setMessage("Enter a location to search.");
      return;
    }
    // There is no search backend yet; acknowledge the query instead.
    const details = [
      checkIn && checkOut ? `from ${checkIn} to ${checkOut}` : null,
      guests ? `for ${guestsLabel(guests).toLowerCase()}` : null,
    ].filter(Boolean);
    setMessage(`Searching stays in ${[location, ...details].join(" ")}…`);
  }

  return (
    <section className="bg-muted/40 px-4 py-8 @3xl:px-8">
      <form
        role="search"
        aria-label="Search stays"
        onSubmit={handleSubmit}
        inert={isEditor}
        className={
          "mx-auto flex max-w-5xl flex-col rounded-xl border bg-background shadow-md " +
          "divide-y @3xl:flex-row @3xl:items-stretch @3xl:divide-x @3xl:divide-y-0 " +
          (isEditor ? "pointer-events-none" : "")
        }
      >
        <div className={fieldClasses}>
          <MapPin aria-hidden className="size-5 text-muted-foreground" />
          <div className="flex min-w-0 flex-1 flex-col">
            <label htmlFor={locationId} className={fieldLabelClasses}>
              Location
            </label>
            {isEditor ? (
              <input
                id={locationId}
                name="location"
                type="text"
                autoComplete="off"
                placeholder={locationPlaceholder}
                className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            ) : (
              <LocationCombobox
                id={locationId}
                name="location"
                value={location}
                onChange={setLocation}
                onBlur={() => {}}
                placeholder={locationPlaceholder}
                required={false}
                variant="bare"
              />
            )}
          </div>
        </div>
        <DatesField placeholder={datePlaceholder} />
        <GuestsField placeholder={guestsPlaceholder} />
        <div className="flex p-2">
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy px-6 text-sm font-semibold tracking-wide text-navy-foreground transition-colors hover:bg-navy/90 @3xl:h-full @3xl:w-auto"
          >
            <Search className="size-4" />
            {buttonLabel}
          </button>
        </div>
      </form>
      {!isEditor && (
        <p role="status" className="mt-3 text-center text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </section>
  );
}