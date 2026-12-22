import { closestCenter, pointerWithin, type Active, type CollisionDetection, type DroppableContainer } from "@dnd-kit/core";
import { isSectionType } from "@/lib/registry/section-registry";
import {
  findLocation,
  getList,
  isColumnsType,
  isSameList,
  PAGE_LIST,
  type ColumnListRef,
  type SectionListRef,
  type SectionLocation,
} from "@/lib/section-tree";
import type { Section, SectionType } from "@/lib/types/section";

/** Droppable id of the whole canvas (empty state + the area below the last section). */
export const CANVAS_DROPPABLE_ID = "canvas-dropzone";

export function paletteDraggableId(type: SectionType): string {
  return `palette:${type}`;
}

/** Droppable id of one column of a Columns section. */
export function columnDroppableId({ parentId, column }: ColumnListRef): string {
  return `column:${parentId}:${column}`;
}

/** The column a droppable id stands for, or null when it isn't a column. */
export function parseColumnDroppableId(id: string): ColumnListRef | null {
  const match = /^column:(.+):(\d+)$/.exec(id);
  return match ? { parentId: match[1]!, column: Number(match[2]) } : null;
}

/** Attached to every draggable so drag handlers know what is dragged and where it started. */
export type PaletteDragData = { origin: "palette"; sectionType: SectionType };
export type CanvasDragData = { origin: "canvas"; sectionType: SectionType; list: SectionListRef };
export type EditorDragData = PaletteDragData | CanvasDragData;

function parseListRef(value: unknown): SectionListRef | null {
  if (typeof value !== "object" || value === null || !("parentId" in value)) return null;
  if (value.parentId === null) return PAGE_LIST;
  if (typeof value.parentId === "string" && "column" in value && Number.isInteger(value.column)) {
    return { parentId: value.parentId, column: value.column as number };
  }
  return null;
}

/** Reads and validates the `data` of a dnd-kit item (it is typed as `any` by the library). */
export function getDragData(active: Pick<Active, "data"> | null | undefined): EditorDragData | null {
  const data: unknown = active?.data.current;
  if (typeof data !== "object" || data === null || !("origin" in data)) return null;
  if (!("sectionType" in data) || !isSectionType(data.sectionType)) return null;
  if (data.origin === "palette") return { origin: "palette", sectionType: data.sectionType };
  if (data.origin === "canvas" && "list" in data) {
    const list = parseListRef(data.list);
    return list ? { origin: "canvas", sectionType: data.sectionType, list } : null;
  }
  return null;
}

interface DropTargetInput {
  /** Id of the droppable under the dragged item (null = nothing). */
  overId: string | null;
  sections: readonly Section[];
  /** Vertical position of the pointer, if known. */
  pointerY: number | null;
  overRect: { top: number; height: number } | null;
}

/**
 * Where a dragged item would land.
 * Over a section (on the page or in a column): before it, or after it when the pointer is past its middle.
 * Over a column's free space: at the end of that column.
 * Over the empty canvas / area below the sections: at the end of the page.
 */
export function getDropTarget({ overId, sections, pointerY, overRect }: DropTargetInput): SectionLocation | null {
  if (overId === null) return null;
  if (overId === CANVAS_DROPPABLE_ID) return { list: PAGE_LIST, index: sections.length };

  const column = parseColumnDroppableId(overId);
  if (column) return { list: column, index: getList(sections, column).length };

  const location = findLocation(sections, overId);
  if (!location) return null;
  if (pointerY === null || overRect === null) return location;

  const after = pointerY > overRect.top + overRect.height / 2;
  return { list: location.list, index: location.index + (after ? 1 : 0) };
}

/**
 * What dropping a section that is already on the page does:
 * - over another section of its own list: a sortable reorder (sections slide aside while dragging);
 * - anywhere else: a move to the drop target, shown with an insertion line.
 */
export type CanvasDrop = { kind: "reorder" } | { kind: "move"; to: SectionLocation };

export function getCanvasDrop(
  sections: readonly Section[],
  activeId: string,
  overId: string,
  target: SectionLocation | null,
): CanvasDrop | null {
  const from = findLocation(sections, activeId);
  if (!from || !target) return null;
  const over = findLocation(sections, overId);
  if (over && isSameList(over.list, from.list)) return { kind: "reorder" };
  return { kind: "move", to: target };
}

/** The Columns section a droppable belongs to (its column or a section inside it), or null for page level. */
function insideColumnsOf(container: DroppableContainer): string | null {
  const column = parseColumnDroppableId(String(container.id));
  if (column) return column.parentId;
  const data = getDragData({ data: container.data });
  return data?.origin === "canvas" ? data.list.parentId : null;
}

/** Prefers a section over the area around it (a column or the canvas). */
function preferSection(hits: ReturnType<CollisionDetection>): ReturnType<CollisionDetection> {
  const sectionHit = hits.find(
    (hit) => hit.id !== CANVAS_DROPPABLE_ID && parseColumnDroppableId(String(hit.id)) === null,
  );
  return sectionHit ? [sectionHit] : hits;
}

/**
 * - Pointer inside a column: whatever is under it there (a section, else the column itself).
 * - Pointer over a Columns section but between its columns: the nearest of its columns.
 * - Otherwise, page level: the section under the pointer for palette drags,
 *   the closest section centre when reordering (the standard sortable behaviour).
 * - Keyboard dragging (no pointer): the closest section of the same list.
 * Columns sections are never offered places inside columns (no nesting).
 */
export const editorCollisionDetection: CollisionDetection = (args) => {
  const drag = getDragData(args.active);
  if (!drag) return [];

  const placingColumns = isColumnsType(drag.sectionType);
  const usable = args.droppableContainers.filter((c) => !placingColumns || insideColumnsOf(c) === null);
  const nested = usable.filter((c) => insideColumnsOf(c) !== null);
  const pageLevel = usable.filter((c) => insideColumnsOf(c) === null);
  const pageSections = pageLevel.filter((c) => c.id !== CANVAS_DROPPABLE_ID);

  if (args.pointerCoordinates === null) {
    const siblings =
      drag.origin === "canvas"
        ? usable.filter((c) => {
            const data = getDragData({ data: c.data });
            return data?.origin === "canvas" && isSameList(data.list, drag.list);
          })
        : pageSections;
    return closestCenter({ ...args, droppableContainers: siblings });
  }

  const nestedHits = pointerWithin({ ...args, droppableContainers: nested });
  if (nestedHits.length > 0) return preferSection(nestedHits);

  if (!placingColumns) {
    const columnsHit = pointerWithin({ ...args, droppableContainers: pageSections }).find((hit) => {
      const container = pageSections.find((c) => c.id === hit.id);
      const data = container ? getDragData({ data: container.data }) : null;
      return data?.origin === "canvas" && isColumnsType(data.sectionType);
    });
    if (columnsHit) {
      const itsColumns = nested.filter(
        (c) => parseColumnDroppableId(String(c.id))?.parentId === String(columnsHit.id),
      );
      if (itsColumns.length > 0) return closestCenter({ ...args, droppableContainers: itsColumns });
    }
  }

  if (drag.origin === "palette") return preferSection(pointerWithin({ ...args, droppableContainers: pageLevel }));
  return closestCenter({ ...args, droppableContainers: pageSections });
};