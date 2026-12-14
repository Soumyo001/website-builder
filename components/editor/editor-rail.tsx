"use client";

import { CirclePlus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Narrow icon strip on the far left (as in the reference); toggles the Add Element panel. */
export function EditorRail({ panelOpen, onTogglePanel }: { panelOpen: boolean; onTogglePanel: () => void }) {
  return (
    <nav aria-label="Editor tools" className="flex w-12 shrink-0 flex-col items-center gap-1 border-r bg-panel py-2">
      <button
        type="button"
        aria-label="Add Element"
        aria-pressed={panelOpen}
        title="Add Element"
        onClick={onTogglePanel}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
          panelOpen && "bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        <CirclePlus className="size-5" />
      </button>
    </nav>
  );
}