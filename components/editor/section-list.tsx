"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useMemo } from "react";
import { isSameList, type SectionListRef } from "@/lib/section-tree";
import type { Section } from "@/lib/types/section";
import { useDragFeedback } from "./editor-dnd-provider";
import { SectionFrame, type DropIndicatorPosition } from "./section-frame";

interface SectionListProps {
  /** Which list this is: the page, or one column of a Columns section. */
  list: SectionListRef;
  sections: readonly Section[];
}

/** Sortable sections of one list, with the insertion line while something is dragged into it. */
export function SectionList({ list, sections }: SectionListProps) {
  const { target } = useDragFeedback();
  const ids = useMemo(() => sections.map((s) => s.id), [sections]);

  function indicatorFor(index: number): DropIndicatorPosition | null {
    if (!target || !isSameList(target.list, list)) return null;
    if (target.index === index) return "before";
    if (index === sections.length - 1 && target.index === sections.length) return "after";
    return null;
  }

  return (
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      {sections.map((section, index) => (
        <SectionFrame
          key={section.id}
          section={section}
          list={list}
          isFirst={index === 0}
          isLast={index === sections.length - 1}
          dropIndicator={indicatorFor(index)}
        />
      ))}
    </SortableContext>
  );
}