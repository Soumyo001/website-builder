"use client";

import { createContext, useContext, type ComponentType } from "react";
import type { ColumnListRef } from "@/lib/section-tree";
import type { ContentSection } from "@/lib/types/section";

export interface ColumnSlotProps {
  /** Which column this is. */
  list: ColumnListRef;
  sections: readonly ContentSection[];
}

/**
 * Draws the sections inside one column.
 * The editor gives a droppable, sortable column and Preview gives the plain sections, so the
 * Columns section itself doesn't need to know about either of them.
 */
const ColumnSlotContext = createContext<ComponentType<ColumnSlotProps> | null>(null);

export const ColumnSlotProvider = ColumnSlotContext.Provider;

export function useColumnSlot(): ComponentType<ColumnSlotProps> {
  const Slot = useContext(ColumnSlotContext);
  if (!Slot) throw new Error("A Columns section must be rendered inside a ColumnSlotProvider.");
  return Slot;
}