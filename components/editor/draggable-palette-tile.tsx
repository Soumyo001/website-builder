"use client";

import { useDraggable } from "@dnd-kit/core";
import { addSectionFromPalette } from "@/lib/editor/add-section";
import { paletteDraggableId, type PaletteDragData } from "@/lib/editor/dnd";
import type { IconComponent } from "@/lib/registry/types";
import type { SectionType } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { PaletteTile } from "./palette-tile";

interface DraggablePaletteTileProps {
  sectionType: SectionType;
  label: string;
  icon: IconComponent;
}

/** A palette tile for a registered section: drag it onto the canvas (or double-click to append). */
export function DraggablePaletteTile({ sectionType, label, icon }: DraggablePaletteTileProps) {
  const data: PaletteDragData = { origin: "palette", sectionType };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: paletteDraggableId(sectionType),
    data,
  });

  return (
    <PaletteTile
      ref={setNodeRef}
      label={label}
      icon={icon}
      {...attributes}
      {...listeners}
      aria-label={`${label}. Drag onto the canvas, or double-click to add it at the end.`}
      onDoubleClick={() => addSectionFromPalette(sectionType)}
      className={cn(isDragging && "opacity-40")}
    />
  );
}