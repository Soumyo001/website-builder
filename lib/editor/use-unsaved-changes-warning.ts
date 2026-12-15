"use client";

import { useEffect } from "react";
import { useEditorStore } from "@/lib/store/editor-store";

/**
 * Asks the browser to confirm before a refresh or tab close would throw away unsaved changes.
 * (Moving between the editor and Preview inside the app keeps them, so no prompt there.)
 */
export function useUnsavedChangesWarning() {
  const isDirty = useEditorStore((state) => state.isDirty);

  useEffect(() => {
    if (!isDirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      // Older browsers only show the prompt when returnValue is set.
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);
}