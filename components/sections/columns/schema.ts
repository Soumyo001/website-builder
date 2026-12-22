import { z } from "zod";
import type { ContentSection } from "@/lib/types/section";

export const COLUMN_GAPS = [
  { value: "none", label: "None" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
] as const;

export const COLUMN_ALIGNMENTS = [
  { value: "start", label: "Top" },
  { value: "center", label: "Middle" },
  { value: "end", label: "Bottom" },
] as const;

/** What the settings form edits. The sections inside the columns are changed on the canvas instead. */
export const columnsLayoutSchema = z.object({
  gap: z.enum(["none", "sm", "md", "lg"]),
  align: z.enum(["start", "center", "end"]),
});

export type ColumnsLayout = z.infer<typeof columnsLayoutSchema>;

export interface ColumnsSettings extends ColumnsLayout {
  /** One list of sections per column, top to bottom. */
  columns: ContentSection[][];
}

/** Turns one stored entry into a section that may sit in a column, or null when it isn't one. */
export type ParseContentSection = (value: unknown) => ContentSection | null;

/**
 * Gives exactly `count` columns: missing ones are added empty,
 * and sections from any extra ones go to the last column, so nothing is lost.
 */
export function fitColumns<T>(columns: readonly (readonly T[])[], count: number): T[][] {
  const fitted = Array.from({ length: count }, (_, i) => [...(columns[i] ?? [])]);
  fitted[count - 1]!.push(...columns.slice(count).flat());
  return fitted;
}

/**
 * Validates stored settings. Each section inside a column is checked on its own with its
 * type's schema (via `parseSection`), so one bad entry is dropped without losing the rest.
 */
export function createColumnsSettingsSchema(count: number, parseSection: ParseContentSection) {
  return columnsLayoutSchema.extend({
    columns: z
      .array(z.array(z.unknown()))
      .transform((columns) =>
        fitColumns(
          columns.map((entries) =>
            entries.flatMap((entry) => {
              const section = parseSection(entry);
              return section ? [section] : [];
            }),
          ),
          count,
        ),
      ),
  });
}

export function createDefaultColumnsSettings(count: number): ColumnsSettings {
  return { gap: "md", align: "start", columns: Array.from({ length: count }, () => []) };
}