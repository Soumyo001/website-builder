"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff } from "lucide-react";
import { getDragData, type CanvasDragData } from "@/lib/editor/dnd";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { SectionToolbar } from "./section-toolbar";

export type DropIndicatorPosition = "before" | "after";

interface SectionFrameProps {
  section: Section;
  isFirst: boolean;
  isLast: boolean;
  /** Where to draw the insertion line while a palette item is dragged over this section. */
  dropIndicator: DropIndicatorPosition | null;
}

/**
 * Editor-only wrapper around a section: selection, sortable dragging, toolbar,
 * hidden badge and the insertion line. The section itself is drawn by its registry Renderer.
 */
export function SectionFrame({ section, isFirst, isLast, dropIndicator }: SectionFrameProps) {
  const selected = useEditorStore((state) => state.selectedId === section.id);
  const selectSection = useEditorStore((state) => state.selectSection);
  const definition = getSectionDefinition(section.type);
  const { Renderer } = definition;

  const data: CanvasDragData = { origin: "canvas" };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, active } = useSortable({
    id: section.id,
    data,
  });

  // Only shift sections while reordering. When a palette item is dragged over the list,
  // the sections stay put and the insertion line shows the target position instead.
  const isReordering = getDragData(active)?.origin === "canvas";

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: isReordering ? CSS.Translate.toString(transform) : undefined,
        transition: isReordering ? transition : undefined,
      }}
      {...attributes}
      {...listeners}
      // dnd-kit sets role="button"; a group is correct here because the toolbar puts real buttons inside.
      role="group"
      aria-label={`${definition.palette.label} section`}
      aria-current={selected || undefined}
      data-selected={selected || undefined}
      onClick={(event) => {
        event.stopPropagation();
        selectSection(section.id);
      }}
      onFocus={(event) => {
        if (event.target === event.currentTarget) selectSection(section.id);
      }}
      className={cn(
        "group/section relative cursor-grab outline-none",
        isDragging && "z-20 cursor-grabbing opacity-90 shadow-xl",
      )}
    >
      {/* Outline drawn on top of the content so backgrounds/images can't cover it. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-10 ring-inset transition-shadow",
          selected
            ? "ring-2 ring-primary"
            : "group-hover/section:ring-1 group-hover/section:ring-primary/50 group-focus-visible/section:ring-2 group-focus-visible/section:ring-primary",
        )}
      />

      <div className="absolute top-0 left-0 z-10 flex items-start gap-1.5">
        {selected && (
          <span className="rounded-br-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
            {definition.palette.label}
          </span>
        )}
        {section.hidden && (
          <span className="mt-1 ml-1 flex items-center gap-1 rounded-full bg-foreground/80 px-2 py-0.5 text-[11px] text-background">
            <EyeOff className="size-3" />
            Hidden in preview
          </span>
        )}
      </div>

      {selected && <SectionToolbar section={section} isFirst={isFirst} isLast={isLast} />}

      <div className={cn(section.hidden && "opacity-40")}>
        <Renderer section={section} mode="editor" />
      </div>

      {dropIndicator && (
        <span
          aria-hidden
          data-testid="drop-indicator"
          className={cn(
            "pointer-events-none absolute inset-x-2 z-30 h-1 rounded-full bg-primary",
            dropIndicator === "before" ? "-top-0.5" : "-bottom-0.5",
          )}
        />
      )}
    </div>
  );
}