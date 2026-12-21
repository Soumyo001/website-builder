"use client";

import { useEffect } from "react";
import { useEditorStore } from "@/lib/store/editor-store";

/** Inside text fields and dialogs, Ctrl+Z belongs to the field (the browser's own text undo). */
function isEditingText(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea, select, [role='dialog'], [role='alertdialog']") !== null)
  );
}

/**
 * Undo: Ctrl+Z (⌘Z on macOS). Redo: Ctrl+Shift+Z or Ctrl+Y (⇧⌘Z on macOS).
 * Page-level only: ignored while typing in a field or while any dialog is open.
 */
export function useHistoryShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const undo = key === "z" && !event.shiftKey;
      const redo = (key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey);
      if (!undo && !redo) return;

      const store = useEditorStore.getState();
      if (isEditingText(event.target) || store.settingsSectionId !== null) return;

      event.preventDefault();
      if (undo) store.undo();
      else store.redo();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}