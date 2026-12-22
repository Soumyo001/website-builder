"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { createContext, useContext, useState, type ReactNode } from "react";
import { addSectionFromPalette } from "@/lib/editor/add-section";
import {
  CANVAS_DROPPABLE_ID,
  editorCollisionDetection,
  getCanvasDrop,
  getDragData,
  getDropTarget,
  parseColumnDroppableId,
  type EditorDragData,
} from "@/lib/editor/dnd";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import { findSection, isSameList, type SectionLocation } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import { PaletteTile } from "./palette-tile";

/** Live feedback while something is dragged. */
interface DragFeedback {
  /** What is being dragged (null when idle). */
  dragging: EditorDragData | null;
  /**
   * Where it would land, drawn as an insertion line. Null while a section is reordered inside its
   * own list: there the other sections slide aside instead.
   */
  target: SectionLocation | null;
  /** Where a section on the page was grabbed, from its top-left corner (null for palette and keyboard drags). */
  grabOffset: { x: number; y: number } | null;
}

const IDLE: DragFeedback = { dragging: null, target: null, grabOffset: null };
const DragFeedbackContext = createContext<DragFeedback>(IDLE);

export function useDragFeedback(): DragFeedback {
  return useContext(DragFeedbackContext);
}

type DragEvent = DragMoveEvent | DragEndEvent;

/** The pointer's vertical position (keyboard drags have none, so the dragged item's centre is used). */
function pointerY({ activatorEvent, delta, active }: DragEvent): number | null {
  if (activatorEvent instanceof MouseEvent) return activatorEvent.clientY + delta.y;
  const rect = active.rect.current.translated;
  return rect ? rect.top + rect.height / 2 : null;
}

function computeDropTarget(event: DragEvent): SectionLocation | null {
  return getDropTarget({
    overId: event.over ? String(event.over.id) : null,
    sections: useEditorStore.getState().sections,
    pointerY: pointerY(event),
    overRect: event.over?.rect ?? null,
  });
}

/** The insertion line to show, if any. */
function feedbackTarget(event: DragEvent, dragging: EditorDragData): SectionLocation | null {
  const target = computeDropTarget(event);
  if (dragging.origin === "palette" || !event.over) return target;
  const drop = getCanvasDrop(useEditorStore.getState().sections, String(event.active.id), String(event.over.id), target);
  return drop?.kind === "move" ? drop.to : null;
}

/** Where the pointer grabbed the dragged item, from its top-left corner. */
function grabOffsetOf({ active, activatorEvent }: DragEvent): { x: number; y: number } | null {
  const rect = active.rect.current.initial;
  if (!rect || !(activatorEvent instanceof MouseEvent)) return null;
  return { x: activatorEvent.clientX - rect.left, y: activatorEvent.clientY - rect.top };
}

function sameTarget(a: SectionLocation | null, b: SectionLocation | null): boolean {
  if (a === null || b === null) return a === b;
  return a.index === b.index && isSameList(a.list, b.list);
}

// --- Screen-reader announcements (the defaults would read out raw UUIDs) ---

function sectionLabel(id: string): string {
  const section = findSection(useEditorStore.getState().sections, id);
  return section ? `${getSectionDefinition(section.type).palette.label} section` : "section";
}

function activeLabel(active: Active): string {
  const data = getDragData(active);
  if (data?.origin === "palette") return getSectionDefinition(data.sectionType).palette.label;
  return sectionLabel(String(active.id));
}

function overLabel(over: Over): string {
  if (over.id === CANVAS_DROPPABLE_ID) return "the canvas";
  const column = parseColumnDroppableId(String(over.id));
  if (column) return `column ${column.column + 1} of the ${sectionLabel(column.parentId)}`;
  return sectionLabel(String(over.id));
}

const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${activeLabel(active)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${activeLabel(active)} is over ${overLabel(over)}.` : `${activeLabel(active)} is not over the canvas.`,
  onDragEnd: ({ active, over }) =>
    over ? `${activeLabel(active)} was dropped on ${overLabel(over)}.` : `${activeLabel(active)} was not dropped.`,
  onDragCancel: ({ active }) => `Dragging ${activeLabel(active)} was cancelled.`,
};

/**
 * One drag-and-drop context for the whole editor, because drags start in the
 * Add Element panel and end on the canvas.
 */
export function EditorDndProvider({ children }: { children: ReactNode }) {
  const reorderSections = useEditorStore((state) => state.reorderSections);
  const moveSectionTo = useEditorStore((state) => state.moveSectionTo);
  const selectSection = useEditorStore((state) => state.selectSection);
  const [feedback, setFeedback] = useState<DragFeedback>(IDLE);

  const sensors = useSensors(
    // A small distance lets a plain click select a section instead of starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    const data = getDragData(active);
    if (!data) return;
    setFeedback({ dragging: data, target: null, grabOffset: null });
    if (data.origin === "canvas") selectSection(String(active.id));
  }

  function handleDragMove(event: DragMoveEvent) {
    setFeedback((prev) => {
      if (prev.dragging === null) return prev;
      const target = feedbackTarget(event, prev.dragging);
      // dnd-kit measures the dragged section after the drag starts, so the grab point is worked out here.
      const grabOffset = prev.grabOffset ?? (prev.dragging.origin === "canvas" ? grabOffsetOf(event) : null);
      return sameTarget(target, prev.target) && grabOffset === prev.grabOffset ? prev : { ...prev, target, grabOffset };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    setFeedback(IDLE);
    const data = getDragData(event.active);
    if (!data || !event.over) return;

    const target = computeDropTarget(event);
    if (data.origin === "palette") {
      if (target) addSectionFromPalette(data.sectionType, target.index, target.list);
      return;
    }

    const activeId = String(event.active.id);
    const overId = String(event.over.id);
    const drop = getCanvasDrop(useEditorStore.getState().sections, activeId, overId, target);
    if (drop?.kind === "reorder") reorderSections(activeId, overId);
    else if (drop?.kind === "move") moveSectionTo(activeId, drop.to);
  }

  const overlayDefinition = feedback.dragging ? getSectionDefinition(feedback.dragging.sectionType) : null;
  // A section's ghost tile is centred on the grab point (the tile is 80px wide).
  const sectionGhostStyle =
    feedback.dragging?.origin === "canvas"
      ? {
          position: "absolute" as const,
          left: (feedback.grabOffset?.x ?? 40) - 40,
          top: (feedback.grabOffset?.y ?? 32) - 32,
        }
      : undefined;

  return (
    <DndContext
      // A fixed id keeps dnd-kit's generated aria ids identical on server and client (no hydration warning).
      id="editor-dnd"
      sensors={sensors}
      collisionDetection={editorCollisionDetection}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setFeedback(IDLE)}
    >
      <DragFeedbackContext.Provider value={feedback}>{children}</DragFeedbackContext.Provider>

      {/*
        Rendered at the root so the ghost isn't clipped by the panel's scroll area.
        The overlay box has the dragged item's size (so drop detection works the same for a small tile
        and a large section). For a section, the tile is drawn where it was grabbed, under the pointer,
        while the section itself stays dimmed in its place.
      */}
      <DragOverlay dropAnimation={null}>
        {overlayDefinition && (
          <PaletteTile
            label={overlayDefinition.palette.label}
            icon={overlayDefinition.palette.icon}
            style={sectionGhostStyle}
            className="w-20 cursor-grabbing rounded-lg bg-background/90 p-1 shadow-lg"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}