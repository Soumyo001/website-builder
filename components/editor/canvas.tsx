"use client";

import { useDroppable } from "@dnd-kit/core";
import { MousePointerClick } from "lucide-react";
import { ColumnSlotProvider } from "@/components/sections/columns/column-slot";
import { CANVAS_DROPPABLE_ID } from "@/lib/editor/dnd";
import { getAllSectionDefinitions } from "@/lib/registry/section-registry";
import { isColumnsType, PAGE_LIST } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import { cn } from "@/lib/utils";
import { useDragFeedback } from "./editor-dnd-provider";
import { EditorColumn } from "./editor-column";
import { SectionList } from "./section-list";

/** "Text, Hero Banner, Search Bar or Property Tiles" (layouts read oddly in that sentence). */
const SECTION_NAMES = new Intl.ListFormat("en", { type: "disjunction" }).format(
  getAllSectionDefinitions()
    .filter((d) => !isColumnsType(d.type))
    .map((d) => d.palette.label),
);

function EmptyCanvas({ dragging, over }: { dragging: boolean; over: boolean }) {
  return (
    <div
      data-testid="canvas-empty"
      className={cn(
        "m-6 flex min-h-80 flex-1 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors",
        over ? "border-primary bg-accent" : dragging ? "border-primary/60" : "border-border",
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <MousePointerClick className="size-6" />
      </span>
      <p className="text-sm font-semibold">{over ? "Release to add it here" : "Drop elements here"}</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Drag a {SECTION_NAMES} from the Add Element panel and drop it on this area to start building your page.
      </p>
    </div>
  );
}

/** The editable page: droppable area, sortable sections and the empty state. */
export function Canvas() {
  const sections = useEditorStore((state) => state.sections);
  const selectSection = useEditorStore((state) => state.selectSection);
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROPPABLE_ID });
  const { dragging } = useDragFeedback();

  const draggingFromPalette = dragging?.origin === "palette";

  return (
    <div
      ref={setNodeRef}
      data-testid="canvas"
      // Clicking the page background (not a section) clears the selection.
      onClick={(event) => {
        if (event.target === event.currentTarget) selectSection(null);
      }}
      className="flex flex-1 flex-col"
    >
      {sections.length === 0 ? (
        <EmptyCanvas dragging={draggingFromPalette} over={isOver} />
      ) : (
        <>
          {/* Columns sections draw their columns with EditorColumn: droppable and sortable, like the page. */}
          <ColumnSlotProvider value={EditorColumn}>
            <SectionList list={PAGE_LIST} sections={sections} />
          </ColumnSlotProvider>

          {/* Space below the last section: a drop target for "add at the end". */}
          <div
            aria-hidden
            onClick={() => selectSection(null)}
            className={cn(
              "flex min-h-24 flex-1 items-center justify-center text-xs text-muted-foreground transition-colors",
              draggingFromPalette && "m-3 rounded-lg border-2 border-dashed border-primary/40",
            )}
          >
            {draggingFromPalette && "Drop here to add at the end"}
          </div>
        </>
      )}
    </div>
  );
}