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
  getDragData,
  getDropIndex,
} from "@/lib/editor/dnd";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import { useEditorStore } from "@/lib/store/editor-store";
import type { SectionType } from "@/lib/types/section";
import { PaletteTile } from "./palette-tile";

/** Live feedback while an element is dragged from the palette. */
interface DragFeedback {
  /** Section type being dragged from the palette (null when idle or when reordering). */
  paletteType: SectionType | null;
  /** Index where it would be inserted. */
  dropIndex: number | null;
}

const IDLE: DragFeedback = { paletteType: null, dropIndex: null };
const DragFeedbackContext = createContext<DragFeedback>(IDLE);

export function useDragFeedback(): DragFeedback {
  return useContext(DragFeedbackContext);
}

function computeDropIndex({ active, over }: { active: Active; over: Over | null }): number | null {
  const rect = active.rect.current.translated;
  return getDropIndex({
    overId: over ? String(over.id) : null,
    sectionIds: useEditorStore.getState().sections.map((s) => s.id),
    activeCenterY: rect ? rect.top + rect.height / 2 : null,
    overRect: over?.rect ?? null,
  });
}

// --- Screen-reader announcements (the defaults would read out raw UUIDs) ---

function sectionLabel(id: string): string {
  const section = useEditorStore.getState().sections.find((s) => s.id === id);
  return section ? `${getSectionDefinition(section.type).palette.label} section` : "section";
}

function activeLabel(active: Active): string {
  const data = getDragData(active);
  if (data?.origin === "palette") return getSectionDefinition(data.sectionType).palette.label;
  return sectionLabel(String(active.id));
}

function overLabel(over: Over): string {
  return over.id === CANVAS_DROPPABLE_ID ? "the canvas" : sectionLabel(String(over.id));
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
  const selectSection = useEditorStore((state) => state.selectSection);
  const [feedback, setFeedback] = useState<DragFeedback>(IDLE);

  const sensors = useSensors(
    // A small distance lets a plain click select a section instead of starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    const data = getDragData(active);
    if (data?.origin === "palette") {
      setFeedback({ paletteType: data.sectionType, dropIndex: null });
    } else if (data?.origin === "canvas") {
      selectSection(String(active.id));
    }
  }

  function handleDragMove(event: DragMoveEvent) {
    setFeedback((prev) => {
      if (prev.paletteType === null) return prev;
      const dropIndex = computeDropIndex(event);
      return dropIndex === prev.dropIndex ? prev : { ...prev, dropIndex };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    setFeedback(IDLE);
    const data = getDragData(event.active);
    if (!data || !event.over) return;

    if (data.origin === "palette") {
      const index = computeDropIndex(event);
      if (index !== null) addSectionFromPalette(data.sectionType, index);
      return;
    }

    reorderSections(String(event.active.id), String(event.over.id));
  }

  const overlayDefinition = feedback.paletteType ? getSectionDefinition(feedback.paletteType) : null;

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

      {/* Rendered at the root so the ghost isn't clipped by the panel's scroll area. */}
      <DragOverlay dropAnimation={null}>
        {overlayDefinition && (
          <PaletteTile
            label={overlayDefinition.palette.label}
            icon={overlayDefinition.palette.icon}
            className="w-20 cursor-grabbing rounded-lg bg-background/90 p-1 shadow-lg"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}