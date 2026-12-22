"use client";

import { LoaderCircle, MapPin, Search } from "lucide-react";
import { useId, useState, type KeyboardEvent, type Ref } from "react";
import { Input } from "@/components/ui/input";
import { LOCATION_QUERY_RANGE, type LocationSuggestion } from "@/lib/types/location";
import { cn } from "@/lib/utils";
import { useLocationSuggestions } from "./use-location-suggestions";

interface LocationComboboxProps {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef?: Ref<HTMLInputElement>;
  placeholder?: string;
  describedBy?: string | undefined;
  invalid?: boolean;
  required?: boolean;
  variant?: "boxed" | "bare";
}

function statusMessage(text: string, count: number, isLookingUp: boolean, lookupFailed: boolean): string | null {
  if (isLookingUp) return "Looking up places…";
  if (lookupFailed) return "Live suggestions are unavailable right now. You can still type any place.";
  if (count === 0 && text.trim().length >= LOCATION_QUERY_RANGE.min) {
    return "No matching places yet. Try the full name, e.g. Dhaka.";
  }
  return null;
}

/**
 * A text field with location suggestions while typing (the ARIA combobox pattern).
 * Arrow keys move through the list, Enter picks, Escape closes the list (a second Escape closes the
 * dialog). Any text can still be typed: picking a suggestion is optional.
 */
export function LocationCombobox({
  id,
  name,
  value,
  onChange,
  onBlur,
  inputRef,
  placeholder,
  describedBy,
  invalid = false,
  required = true,
  variant = "boxed",
}: LocationComboboxProps) {
  const bare = variant === "bare";
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { suggestions, isLookingUp, lookupFailed } = useLocationSuggestions(value, open);

  const active = activeIndex < suggestions.length ? activeIndex : -1;
  const status = statusMessage(value, suggestions.length, isLookingUp, lookupFailed);
  const showPopup = open && (suggestions.length > 0 || status !== null);
  const showList = showPopup && suggestions.length > 0;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  function pick(suggestion: LocationSuggestion) {
    onChange(suggestion.name);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        setOpen(true);
        if (suggestions.length === 0) return;
        const last = suggestions.length - 1;
        if (event.key === "ArrowDown") setActiveIndex(active >= last ? 0 : active + 1);
        else setActiveIndex(active <= 0 ? last : active - 1);
        return;
      }
      case "Enter": {
        const suggestion = showList ? suggestions[active] : undefined;
        if (!suggestion) return; // nothing highlighted: Enter submits the form as usual
        event.preventDefault();
        pick(suggestion);
        return;
      }
      case "Escape":
        if (!showPopup) return; // list already closed: let the dialog close
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        setActiveIndex(-1);
        return;
      case "Tab":
        setOpen(false);
        return;
    }
  }

  return (
    <div className="relative flex-1">
      {!bare && (
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      )}
      <Input
        ref={inputRef}
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listboxId : undefined}
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        aria-required={required}
        autoComplete="travel-destination-search"
        spellCheck={false}
        className={
          bare
            ? "h-auto rounded-none border-0 bg-transparent px-0 text-foreground shadow-none focus-visible:ring-0"
            : "pl-9"
        }
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActiveIndex(-1);
          onBlur();
        }}
        onKeyDown={handleKeyDown}
      />

      {showPopup && (
        <div
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md",
            // In the Search Bar the list opens below the whole field, wide enough for full place names.
            bare && "mt-4 min-w-72",
          )}
        >
          {showList && (
            <>
              {value.trim() === "" && (
                <p className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Popular destinations
                </p>
              )}
              <ul id={listboxId} role="listbox" aria-label="Suggested places" className="max-h-60 overflow-y-auto py-1">
                {suggestions.map((suggestion, index) => (
                  <li
                    key={`${suggestion.name}|${suggestion.label}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === active}
                    // Keep focus in the field, so the click below still sees the list.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(suggestion)}
                    onMouseMove={() => index !== active && setActiveIndex(index)}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 px-3 py-2 text-sm",
                      index === active && "bg-accent text-accent-foreground",
                    )}
                  >
                    <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{suggestion.name}</span>
                      {suggestion.label !== suggestion.name && (
                        <span className="truncate text-xs text-muted-foreground">{suggestion.label}</span>
                      )}
                      {!suggestion.hasListings && (
                        <span className="text-xs text-amber-700">No stays listed here</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {status && (
            <p
              role="status"
              className={cn(
                "flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground",
                showList && "border-t",
              )}
            >
              {isLookingUp && <LoaderCircle aria-hidden className="size-3.5 animate-spin" />}
              {status}
            </p>
          )}
        </div>
      )}
    </div>
  );
}