import { Columns2, Columns3 } from "lucide-react";
import type { SectionDefinition } from "@/lib/registry/types";
import { COLUMN_COUNT } from "@/lib/section-tree";
import type { ColumnsSectionType } from "@/lib/types/section";
import { ColumnsSection } from "./columns-section";
import { ColumnsSettingsDialog } from "./columns-settings";
import { createColumnsSettingsSchema, createDefaultColumnsSettings, type ParseContentSection } from "./schema";

const PALETTE = {
  "two-columns": { label: "2 Columns", icon: Columns2, group: "layout", order: 20 },
  "three-columns": { label: "3 Columns", icon: Columns3, group: "layout", order: 30 },
} as const;

/** 2 Columns and 3 Columns share everything except the number of columns. */
function columnsParts(type: ColumnsSectionType, parseSection: ParseContentSection) {
  const count = COLUMN_COUNT[type];
  return {
    palette: PALETTE[type],
    settingsSchema: createColumnsSettingsSchema(count, parseSection),
    createDefaultSettings: () => createDefaultColumnsSettings(count),
    Renderer: ColumnsSection,
    SettingsDialog: ColumnsSettingsDialog,
    // Nothing to set up first: the columns are filled by dropping sections into them.
    openSettingsOnDrop: false,
  };
}

/*
 * `parseSection` checks the sections stored inside the columns. The registry passes it in,
 * because only the registry knows every section type.
 */

export function createTwoColumnsDefinition(parseSection: ParseContentSection): SectionDefinition<"two-columns"> {
  return { type: "two-columns", ...columnsParts("two-columns", parseSection) };
}

export function createThreeColumnsDefinition(parseSection: ParseContentSection): SectionDefinition<"three-columns"> {
  return { type: "three-columns", ...columnsParts("three-columns", parseSection) };
}