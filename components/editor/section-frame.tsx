"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff } from "lucide-react";
import type { CanvasDragData } from "@/lib/editor/dnd";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import type { SectionListRef } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { SectionToolbar } from "./section-toolbar";

export type DropIndicatorPosition = "before" | "after";

/**
 * Hover and focus outlines. Sections inside a column use their own group name, so hovering a
 * Columns section doesn't outline everything inside it as well.
 */
const FRAME_GROUP = {
  page: {
    group: "group/section",
    outline:
      "group-hover/section:ring-1 group-hover/section:ring-primary/50 group-focus-visible/section:ring-2 group-focus-visible/section:ring-primary",
  },
  column: {
    group: "group/nested",
    outline:
      "group-hover/nested:ring-1 group-hover/nested:ring-primary/50 group-focus-visible/nested:ring-2 group-focus-visible/nested:ring-primary",
  },
};

interface SectionFrameProps {
  section: Section;
  /** The list it is in: the page, or a column of a Columns section. */
  list: SectionListRef;
  isFirst: boolean;
  isLast: boolean;
  /** Where to draw the insertion line while something is dragged into this section's list. */
  dropIndicator: DropIndicatorPosition | null;
}

/**
 * Editor-only wrapper around a section: selection, sortable dragging, toolbar,
 * hidden badge and the insertion line. The section itself is drawn by its registry Renderer.
 */
export function SectionFrame({ section, list, isFirst, isLast, dropIndicator }: SectionFrameProps) {
  const selected = useEditorStore((state) => state.selectedId === section.id);
  const selectSection = useEditorStore((state) => state.selectSection);
  const definition = getSectionDefinition(section.type);
  const { Renderer } = definition;
  const frameGroup = list.parentId === null ? FRAME_GROUP.page : FRAME_GROUP.column;

  const data: CanvasDragData = { origin: "canvas", sectionType: section.type, list };
  // dnd-kit only shifts sections while one of their own list is reordered. For drops from the panel
  // or from another list, they stay put and the insertion line shows the target position instead.
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    data,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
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
        frameGroup.group,
        "relative cursor-grab outline-none",
        // The dragged section stays in place, dimmed, while a small tile follows the pointer.
        isDragging && "z-20 cursor-grabbing opacity-40",
      )}
    >
      {/* Outline drawn on top of the content so backgrounds/images can't cover it. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-10 ring-inset transition-shadow",
          selected ? "ring-2 ring-primary" : frameGroup.outline,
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