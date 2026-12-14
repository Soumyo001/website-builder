import { closestCenter, pointerWithin, type Active, type CollisionDetection } from "@dnd-kit/core";
import { isSectionType } from "@/lib/registry/section-registry";
import type { SectionType } from "@/lib/types/section";

/** Droppable id of the whole canvas (empty state + the area below the last section). */
export const CANVAS_DROPPABLE_ID = "canvas-dropzone";

export function paletteDraggableId(type: SectionType): string {
  return `palette:${type}`;
}

/** Attached to every draggable so drag handlers know where the drag started. */
export type PaletteDragData = { origin: "palette"; sectionType: SectionType };
export type CanvasDragData = { origin: "canvas" };
export type EditorDragData = PaletteDragData | CanvasDragData;

/** Reads and validates the `data` of a dnd-kit active item (it is typed as `any` by the library). */
export function getDragData(active: Pick<Active, "data"> | null | undefined): EditorDragData | null {
  const data: unknown = active?.data.current;
  if (typeof data !== "object" || data === null || !("origin" in data)) return null;
  if (data.origin === "canvas") return { origin: "canvas" };
  if (data.origin === "palette" && "sectionType" in data && isSectionType(data.sectionType)) {
    return { origin: "palette", sectionType: data.sectionType };
  }
  return null;
}

interface DropIndexInput {
  /** Id of the droppable under the dragged item (null = nothing). */
  overId: string | null;
  sectionIds: readonly string[];
  /** Vertical centre of the dragged item, if known. */
  activeCenterY: number | null;
  overRect: { top: number; height: number } | null;
}

/**
 * Where a palette item would be inserted.
 * Over a section: before it, or after it when the dragged item is past its middle.
 * Over the empty canvas / area below the sections: at the end.
 */
export function getDropIndex({ overId, sectionIds, activeCenterY, overRect }: DropIndexInput): number | null {
  if (overId === null) return null;
  if (overId === CANVAS_DROPPABLE_ID) return sectionIds.length;

  const index = sectionIds.indexOf(overId);
  if (index === -1) return null;
  if (activeCenterY === null || overRect === null) return index;

  return activeCenterY > overRect.top + overRect.height / 2 ? index + 1 : index;
}

/**
 * - Reordering canvas sections: closest section centre (the standard sortable behaviour).
 * - Dragging from the palette: whatever is under the pointer, preferring a section over the
 *   canvas background, and nothing when the pointer is outside the canvas.
 * - Keyboard dragging (no pointer): closest centre.
 */
export const editorCollisionDetection: CollisionDetection = (args) => {
  if (getDragData(args.active)?.origin === "canvas") {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => c.id !== CANVAS_DROPPABLE_ID),
    });
  }

  if (args.pointerCoordinates === null) return closestCenter(args);

  const hits = pointerWithin(args);
  const sectionHit = hits.find((hit) => hit.id !== CANVAS_DROPPABLE_ID);
  return sectionHit ? [sectionHit] : hits;
};