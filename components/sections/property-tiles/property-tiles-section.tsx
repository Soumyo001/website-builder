"use client";

import { LayoutGrid, MapPin, SlidersHorizontal } from "lucide-react";
import type { RenderMode, SectionRendererProps } from "@/lib/registry/types";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Property } from "@/lib/types/property";
import { EmptyState, ErrorState, LoadingState } from "./property-states";
import { ListView, RowView, SliderView } from "./property-views";
import {
  formatLocationLabel,
  isPropertyTilesConfigured,
  sortLabel,
  viewTypeLabel,
  type PropertyTilesSettings,
} from "./schema";
import { useProperties } from "./use-properties";

function openSettings(sectionId: string) {
  useEditorStore.getState().openSettings(sectionId);
}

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
          openSettings(sectionId);
        }}
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <SlidersHorizontal className="size-4" />
        Set preferences
      </button>
    </div>
  );
}

/**
 * The heading uses the backend's spelling when every result is in one place
 * ("coxs" → "Cox's Bazar"), otherwise the typed location, capitalized ("bangladesh" → "Bangladesh").
 */
function headingLocation(typed: string, items: Property[] | undefined): string {
  const first = items?.[0];
  if (first && items.every((item) => item.location === first.location)) return first.location;
  return formatLocationLabel(typed);
}

function PreferenceChips({ settings }: { settings: PropertyTilesSettings }) {
  const chips = [
    sortLabel(settings.sort) ?? "Recommended order",
    viewTypeLabel(settings.viewType),
    settings.viewType === "list" ? null : `${settings.tilesPerRow} per row`,
    `Up to ${settings.totalTiles} ${settings.totalTiles === 1 ? "property" : "properties"}`,
  ].filter((chip): chip is string => chip !== null);

  return (
    <ul aria-label="Applied preferences" className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <li key={chip} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
          {chip}
        </li>
      ))}
    </ul>
  );
}

/** Fetches and renders one configured section. Mounted only once a location is set. */
function PropertyResults({ sectionId, settings, mode }: { sectionId: string; settings: PropertyTilesSettings; mode: RenderMode }) {
  const { location, sort, totalTiles, viewType, tilesPerRow } = settings;
  const { data, error, isPending, isError, isFetching, refetch } = useProperties({ location, sort, limit: totalTiles });
  const label = headingLocation(location, data?.items);
  const isEditor = mode === "editor";

  return (
    <section className="flex flex-col gap-5 px-4 py-8 @3xl:px-8">
      <header className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight @3xl:text-2xl">
          <MapPin aria-hidden className="size-5 text-primary" />
          Stays in {label}
        </h2>
        {data && data.items.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Showing {data.items.length} of {data.total} {data.total === 1 ? "stay" : "stays"}
            {sort && ` · Sorted by ${sortLabel(sort)}`}
          </p>
        )}
        {isEditor && <PreferenceChips settings={settings} />}
      </header>

      {isPending ? (
        <LoadingState viewType={viewType} tilesPerRow={tilesPerRow} totalTiles={totalTiles} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Something went wrong."}
          retrying={isFetching}
          onRetry={() => void refetch()}
        />
      ) : data.items.length === 0 ? (
        <EmptyState location={label} {...(isEditor ? { onEditPreferences: () => openSettings(sectionId) } : {})} />
      ) : viewType === "slider" ? (
        <SliderView properties={data.items} tilesPerRow={tilesPerRow} />
      ) : viewType === "list" ? (
        <ListView properties={data.items} />
      ) : (
        <RowView properties={data.items} tilesPerRow={tilesPerRow} />
      )}
    </section>
  );
}

export function PropertyTilesSection({ section, mode }: SectionRendererProps<"property-tiles">) {
  if (!isPropertyTilesConfigured(section.settings)) {
    // A visitor never sees an unconfigured section; the editor shows how to configure it.
    return mode === "editor" ? <NotConfigured sectionId={section.id} /> : null;
  }
  return <PropertyResults sectionId={section.id} settings={section.settings} mode={mode} />;
}