"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Property } from "@/lib/types/property";
import { cn } from "@/lib/utils";
import { PropertyListItem, PropertyTile } from "./property-card";
import { RESPONSIVE_COLUMNS_CLASS, responsiveColumnsStyle } from "./responsive-columns";

interface ViewProps {
  properties: Property[];
  tilesPerRow: number;
  /** true where visitors see the page: cards link to their listings. */
  interactive: boolean;
}

/** Row View: a grid whose column count comes from "Tiles Per Row". */
export function RowView({ properties, tilesPerRow, interactive }: ViewProps) {
  return (
    <ul
      data-view="row"
      style={responsiveColumnsStyle(tilesPerRow)}
      className={cn("grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-5", RESPONSIVE_COLUMNS_CLASS)}
    >
      {properties.map((property) => (
        <li key={property.id}>
          <PropertyTile property={property} interactive={interactive} />
        </li>
      ))}
    </ul>
  );
}

/** List View: vertically stacked rows, image beside the details. */
export function ListView({ properties, interactive }: Omit<ViewProps, "tilesPerRow">) {
  return (
    <ul data-view="list" className="flex flex-col gap-5">
      {properties.map((property) => (
        <li key={property.id}>
          <PropertyListItem property={property} interactive={interactive} />
        </li>
      ))}
    </ul>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

const sliderButtonClasses =
  "flex size-9 items-center justify-center rounded-full border bg-background shadow-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";

/**
 * Slider View: a horizontal, scroll-snapping carousel with previous / next buttons.
 * "Tiles Per Row" sets how many cards are visible at once (capped on narrow canvases).
 * Native scrolling keeps touch swipe, trackpad and keyboard scrolling working too.
 */
export function SliderView({ properties, tilesPerRow, interactive }: ViewProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setAtStart(track.scrollLeft <= 1);
    setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 1);
  }, []);

  // Re-check the edges whenever the track is resized (device switch, window resize, cards loaded).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => observer.disconnect();
  }, [updateEdges]);

  function scrollPage(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Properties" className="flex flex-col gap-3">
      {/* Buttons stop pointerdown so pressing them never starts dragging the section in the editor. */}
      <div className="flex justify-end gap-2" onPointerDown={(event) => event.stopPropagation()}>
        <button
          type="button"
          aria-label="Previous properties"
          disabled={atStart}
          onClick={() => scrollPage(-1)}
          className={sliderButtonClasses}
        >
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Next properties"
          disabled={atEnd}
          onClick={() => scrollPage(1)}
          className={sliderButtonClasses}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <ul
        ref={trackRef}
        data-view="slider"
        tabIndex={0}
        aria-label="Property slides, scroll horizontally"
        onScroll={updateEdges}
        style={responsiveColumnsStyle(tilesPerRow)}
        className={cn(
          "relative flex snap-x snap-mandatory scrollbar-none gap-5 overflow-x-auto scroll-smooth outline-none focus-visible:ring-3 focus-visible:ring-ring/40 motion-reduce:scroll-auto",
          RESPONSIVE_COLUMNS_CLASS,
        )}
      >
        {properties.map((property, index) => (
          <li
            key={property.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${properties.length}`}
            // Width = (track width − gaps) / visible cards, with gap-5 = 1.25rem (20px, as on rentbyowner.com).
            // min-w-0 keeps every slide that width, even when a card holds a long word.
            className="min-w-0 shrink-0 grow-0 basis-[calc((100%-(var(--cols)-1)*1.25rem)/var(--cols))] snap-start py-3"
          >
            <PropertyTile property={property} interactive={interactive} />
          </li>
        ))}
      </ul>
    </div>
  );
}