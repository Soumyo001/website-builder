"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { getPaletteItems, type PaletteGroup } from "@/lib/registry/palette";
import { cn } from "@/lib/utils";
import { DraggablePaletteTile } from "./draggable-palette-tile";
import { PaletteTile } from "./palette-tile";

/** One collapsible group (Basic, Layout, Property & Travel, ...) in the Add Element panel. */
export function PaletteGroupSection({ group }: { group: PaletteGroup }) {
  const [open, setOpen] = useState(group.defaultOpen);
  const contentId = useId();
  const items = getPaletteItems(group.id);

  return (
    <section className="rounded-lg border bg-background">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {group.label}
          <ChevronDown
            aria-hidden
            className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")}
          />
        </button>
      </h3>

      <div id={contentId} hidden={!open} className="grid grid-cols-4 gap-x-2 gap-y-3 border-t p-3">
        {items.map((item) =>
          item.kind === "section" ? (
            <DraggablePaletteTile
              key={item.key}
              sectionType={item.sectionType}
              label={item.label}
              icon={item.icon}
            />
          ) : (
            <PaletteTile key={item.key} label={item.label} icon={item.icon} disabled />
          ),
        )}
      </div>
    </section>
  );
}