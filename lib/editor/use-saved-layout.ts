"use client";

import { useEffect } from "react";
import { loadLayout as readSavedLayout } from "@/lib/persistence/layout-storage";
import { useEditorStore } from "@/lib/store/editor-store";

/**
 * Puts the saved page into the editor store the first time the editor or the preview mounts.
 *
 * It runs once per browser tab: moving between the editor and Preview keeps the page that is
 * already in memory, including unsaved changes. Returns false until the page is loaded.
 *
 * Storage is read in an effect, not during render: the server has no localStorage, so reading it
 * while rendering would make the first client render differ from the server HTML (a hydration error).
 */
export function useSavedLayout(): boolean {
  const hasLoaded = useEditorStore((state) => state.hasLoaded);

  useEffect(() => {
    const store = useEditorStore.getState();
    if (store.hasLoaded) return;
    const saved = readSavedLayout();
    store.loadLayout(saved?.sections ?? [], saved?.savedAt ?? null);
  }, []);

  return hasLoaded;
}