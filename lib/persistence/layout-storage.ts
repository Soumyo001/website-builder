import type { PageLayout, Section } from "@/lib/types/section";
import { createLayout, parseLayout } from "./layout-format";

export const LAYOUT_STORAGE_KEY = "website-builder:layout";

export type SaveResult = { ok: true; savedAt: string } | { ok: false; error: string };

function getStorage(): Storage | null {
  // localStorage doesn't exist during server rendering.
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null; // e.g. storage disabled by browser privacy settings
  }
}

export function saveLayout(sections: readonly Section[]): SaveResult {
  const storage = getStorage();
  if (!storage) return { ok: false, error: "Browser storage is not available." };

  const layout = createLayout(sections, new Date().toISOString());
  try {
    storage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    return { ok: true, savedAt: layout.savedAt };
  } catch {
    return { ok: false, error: "Could not save the layout (storage may be full)." };
  }
}

/** Reads the saved layout. Returns null when nothing usable is stored. */
export function loadLayout(): PageLayout | null {
  const raw = getStorage()?.getItem(LAYOUT_STORAGE_KEY);
  if (!raw) return null;

  try {
    return parseLayout(JSON.parse(raw))?.layout ?? null;
  } catch {
    return null; // corrupted JSON
  }
}

export function clearLayout(): void {
  getStorage()?.removeItem(LAYOUT_STORAGE_KEY);
}