"use client";

import { useCallback, useState } from "react";
import { saveLayout, type SaveResult } from "@/lib/persistence/layout-storage";
import { useEditorStore } from "@/lib/store/editor-store";

/** Saves the current page to storage and updates the store's saved/dirty state. */
export function useSaveLayout() {
  const markSaved = useEditorStore((state) => state.markSaved);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback((): SaveResult => {
    // Read the latest sections at click time instead of subscribing to them.
    const result = saveLayout(useEditorStore.getState().sections);
    if (result.ok) {
      markSaved(result.savedAt);
      setError(null);
    } else {
      setError(result.error);
    }
    return result;
  }, [markSaved]);

  return { save, error };
}