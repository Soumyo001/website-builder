"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { MousePointerClick } from "lucide-react";
import { useMemo } from "react";
import { CANVAS_DROPPABLE_ID } from "@/lib/editor/dnd";
import { getAllSectionDefinitions } from "@/lib/registry/section-registry";
import { useEditorStore } from "@/lib/store/editor-store";
import { cn } from "@/lib/utils";
import { useDragFeedback } from "./editor-dnd-provider";
import { SectionFrame, type DropIndicatorPosition } from "./section-frame";

const SECTION_NAMES = new Intl.ListFormat("en", { type: "disjunction" }).format(
  getAllSectionDefinitions().map((d) => d.palette.label),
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
  const { paletteType, dropIndex } = useDragFeedback();
  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);

  const draggingFromPalette = paletteType !== null;

  function indicatorFor(index: number): DropIndicatorPosition | null {
    if (!draggingFromPalette || dropIndex === null) return null;
    if (dropIndex === index) return "before";
    if (index === sections.length - 1 && dropIndex === sections.length) return "after";
    return null;
  }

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
          <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
            {sections.map((section, index) => (
              <SectionFrame
                key={section.id}
                section={section}
                isFirst={index === 0}
                isLast={index === sections.length - 1}
                dropIndicator={indicatorFor(index)}
              />
            ))}
          </SortableContext>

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