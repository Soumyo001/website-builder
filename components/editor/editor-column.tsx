"use client";

import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import type { ColumnSlotProps } from "@/components/sections/columns/column-slot";
import { columnDroppableId } from "@/lib/editor/dnd";
import { isColumnsType, isSameList } from "@/lib/section-tree";
import { cn } from "@/lib/utils";
import { useDragFeedback } from "./editor-dnd-provider";
import { SectionList } from "./section-list";

/**
 * One column in the editor: a drop area holding its own sortable sections.
 * It fills the column's full height, so the space under short contents takes drops too,
 * and passes the Columns section's vertical alignment on to its sections (justify-content: inherit).
 */
export function EditorColumn({ list, sections }: ColumnSlotProps) {
  const { setNodeRef } = useDroppable({ id: columnDroppableId(list) });
  const { dragging, target } = useDragFeedback();

  // Columns can't hold other Columns sections, so they don't light up for those.
  const canDropHere = dragging !== null && !isColumnsType(dragging.sectionType);
  const isTarget = target !== null && isSameList(target.list, list);

  return (
    <div
      ref={setNodeRef}
      data-testid="column"
      aria-label={`Column ${list.column + 1}`}
      role="region"
      className={cn(
        "flex min-h-28 flex-1 flex-col rounded-md outline-offset-2 transition-colors [justify-content:inherit]",
        sections.length === 0 && "border-2 border-dashed",
        sections.length === 0 && (isTarget ? "border-primary bg-accent" : canDropHere ? "border-primary/50" : "border-border"),
        sections.length > 0 && canDropHere && "outline-1 outline-primary/30 outline-dashed",
      )}
    >
      {sections.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-4 text-center text-xs text-muted-foreground">
          <Plus aria-hidden className="size-4" />
          {isTarget ? "Release to add it here" : "Drop elements here"}
        </div>
      ) : (
        <SectionList list={list} sections={sections} />
      )}
    </div>
  );
}