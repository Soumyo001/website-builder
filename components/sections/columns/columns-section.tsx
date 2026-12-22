"use client";

import type { RenderMode } from "@/lib/registry/types";
import { COLUMN_COUNT, isShownInPreview } from "@/lib/section-tree";
import type { ColumnsSectionType, Section } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { useColumnSlot } from "./column-slot";
import type { ColumnsSettings } from "./schema";

const GAP_CLASSES: Record<ColumnsSettings["gap"], string> = {
  none: "gap-0",
  sm: "gap-3",
  md: "gap-6",
  lg: "gap-10",
};

/** Columns are as tall as the tallest one; this places the contents of the shorter ones. */
const ALIGN_CLASSES: Record<ColumnsSettings["align"], string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
};

/** Side by side once the page is wide enough; stacked on narrow screens (mobile). */
const GRID_CLASSES: Record<ColumnsSectionType, string> = {
  "two-columns": "grid-cols-1 @2xl:grid-cols-2",
  "three-columns": "grid-cols-1 @3xl:grid-cols-3",
};

/**
 * The renderer props for either Columns type. Written out (instead of SectionRendererProps<...>)
 * so the same component fits both the 2 Columns and the 3 Columns registry entries.
 */
interface ColumnsSectionProps {
  section: Section<ColumnsSectionType>;
  mode: RenderMode;
}

/**
 * A row of 2 or 3 columns, each holding its own sections.
 * Every column is a container (@container), so the sections inside size themselves
 * from the column's width, the same way they do from the page width.
 */
export function ColumnsSection({ section, mode }: ColumnsSectionProps) {
  const Column = useColumnSlot();
  const { gap, align, columns } = section.settings;

  // A visitor shouldn't see an empty band where nothing visible was placed.
  if (mode === "preview" && !isShownInPreview(section)) return null;

  return (
    <section className="px-4 py-6 @3xl:px-8">
      <div
        data-testid="columns-grid"
        className={cn("grid", GRID_CLASSES[section.type], GAP_CLASSES[gap])}
      >
        {Array.from({ length: COLUMN_COUNT[section.type] }, (_, column) => (
          <div key={column} className={cn("@container flex min-w-0 flex-col", ALIGN_CLASSES[align])}>
            <Column list={{ parentId: section.id, column }} sections={columns[column] ?? []} />
          </div>
        ))}
      </div>
    </section>
  );
}