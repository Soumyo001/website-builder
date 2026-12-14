"use client";

import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import type { SectionRendererProps } from "@/lib/registry/types";

const GUEST_OPTIONS = Array.from({ length: 10 }, (_, i) => i + 1);

function Field({ id, label, icon, children }: { id: string; label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
      <span aria-hidden className="text-muted-foreground">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <label htmlFor={id} className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </label>
        {children}
      </div>
    </div>
  );
}

const controlClasses = "w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground";

/**
 * Location / date / guests search bar with a Search button (matches the reference).
 * In the editor the fields are inert so clicks select the section instead of focusing inputs.
 */
export function SearchBarSection({ section, mode }: SectionRendererProps<"search-bar">) {
  const { locationPlaceholder, datePlaceholder, guestsPlaceholder, buttonLabel } = section.settings;
  const baseId = useId();
  const [message, setMessage] = useState<string | null>(null);
  const isEditor = mode === "editor";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const location = String(data.get("location") ?? "").trim();
    // There is no real search backend in this assignment; acknowledge the query instead.
    setMessage(location ? `Searching stays in ${location}…` : "Enter a location to search.");
  }

  return (
    <section className="bg-muted/40 px-4 py-8 @3xl:px-8">
      <form
        role="search"
        aria-label="Search stays"
        onSubmit={handleSubmit}
        inert={isEditor}
        className={
          "mx-auto flex max-w-5xl flex-col overflow-hidden rounded-xl border bg-background shadow-md " +
          "divide-y @3xl:flex-row @3xl:items-stretch @3xl:divide-x @3xl:divide-y-0 " +
          (isEditor ? "pointer-events-none" : "")
        }
      >
        <Field id={`${baseId}-location`} label="Location" icon={<MapPin className="size-5" />}>
          <input
            id={`${baseId}-location`}
            name="location"
            type="text"
            autoComplete="off"
            placeholder={locationPlaceholder}
            className={controlClasses}
          />
        </Field>
        <Field id={`${baseId}-date`} label="Date" icon={<CalendarDays className="size-5" />}>
          <input
            id={`${baseId}-date`}
            name="date"
            // Native date inputs can't show a placeholder, so show text until focused, then the date picker.
            type="text"
            placeholder={datePlaceholder}
            onFocus={(event) => {
              event.currentTarget.type = "date";
            }}
            onBlur={(event) => {
              if (!event.currentTarget.value) event.currentTarget.type = "text";
            }}
            className={controlClasses}
          />
        </Field>
        <Field id={`${baseId}-guests`} label="Guests" icon={<Users className="size-5" />}>
          <select id={`${baseId}-guests`} name="guests" defaultValue="" className={controlClasses}>
            <option value="" disabled>
              {guestsPlaceholder}
            </option>
            {GUEST_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "guest" : "guests"}
              </option>
            ))}
          </select>
        </Field>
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