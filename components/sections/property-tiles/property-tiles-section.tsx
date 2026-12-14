"use client";

import { LayoutGrid, MapPin, SlidersHorizontal } from "lucide-react";
import type { SectionRendererProps } from "@/lib/registry/types";
import { useEditorStore } from "@/lib/store/editor-store";
import { isPropertyTilesConfigured, sortLabel, viewTypeLabel, type PropertyTilesSettings } from "./schema";

/** Shown in the editor until the preferences form has been applied (a location is required). */
function NotConfigured({ sectionId }: { sectionId: string }) {
  return (
    <div className="flex flex-col items-center gap-3 border-2 border-dashed border-primary/30 bg-accent/30 px-6 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <LayoutGrid className="size-5" />
      </span>
      <div>
        <p className="text-sm font-semibold">Property Tiles</p>
        <p className="text-sm text-muted-foreground">Choose a location to show matching properties.</p>
      </div>
      <button
        type="button"
        // Keep the click from starting a drag on the section.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          useEditorStore.getState().openSettings(sectionId);
        }}
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <SlidersHorizontal className="size-4" />
        Set preferences
      </button>
    </div>
  );
}

/** Heading + applied settings. Step 8 renders the property cards below it. */
function SettingsSummary({ settings }: { settings: PropertyTilesSettings }) {
  const chips = [
    sortLabel(settings.sort) ?? "Recommended order",
    viewTypeLabel(settings.viewType),
    settings.viewType === "row" ? `${settings.tilesPerRow} per row` : null,
    `Up to ${settings.totalTiles} ${settings.totalTiles === 1 ? "property" : "properties"}`,
  ].filter((chip): chip is string => chip !== null);

  return (
    <header className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight @3xl:text-2xl">
        <MapPin className="size-5 text-primary" />
        Stays in {settings.location}
      </h2>
      <ul aria-label="Applied preferences" className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <li key={chip} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
            {chip}
          </li>
        ))}
      </ul>
    </header>
  );
}

export function PropertyTilesSection({ section, mode }: SectionRendererProps<"property-tiles">) {
  const { settings } = section;

  if (!isPropertyTilesConfigured(settings)) {
    // A visitor never sees an unconfigured section; the editor shows how to configure it.
    return mode === "editor" ? <NotConfigured sectionId={section.id} /> : null;
  }

  return (
    <section className="px-4 py-8 @3xl:px-8">
      <SettingsSummary settings={settings} />
    </section>
  );
}