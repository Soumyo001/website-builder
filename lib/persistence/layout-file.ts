import type { Section } from "@/lib/types/section";
import { createLayout, LAYOUT_VERSION, parseLayout } from "./layout-format";

/** Page layouts are a few KB; anything far bigger isn't one. */
export const MAX_IMPORT_BYTES = 1024 * 1024;

export type ImportResult =
  | { ok: true; sections: Section[]; skipped: number }
  | { ok: false; error: string };

/** "website-builder-page-2026-12-17.json" (local date). */
export function exportFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `website-builder-page-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/** The exported file's contents: the same format the editor saves to localStorage. */
export function serializeLayout(sections: readonly Section[], date = new Date()): string {
  return `${JSON.stringify(createLayout(sections, date.toISOString()), null, 2)}\n`;
}

/** Downloads the page as a .json file. Returns the file name. */
export function downloadLayout(sections: readonly Section[]): string {
  const name = exportFileName();
  const url = URL.createObjectURL(new Blob([serializeLayout(sections)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
  return name;
}

/** Checks an imported file's text with the same rules used when loading a saved page. */
export function parseLayoutFile(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't valid JSON." };
  }

  const parsed = parseLayout(json);
  if (!parsed) {
    const version = typeof json === "object" && json !== null ? (json as { version?: unknown }).version : undefined;
    return {
      ok: false,
      error:
        typeof version === "number" && version !== LAYOUT_VERSION
          ? "That page was made with a different version of the Website Builder."
          : "That file isn't a Website Builder page.",
    };
  }

  const { layout, skipped } = parsed;
  if (layout.sections.length === 0 && skipped > 0) {
    return { ok: false, error: "None of the sections in that file could be read." };
  }
  return { ok: true, sections: layout.sections, skipped };
}

export async function readLayoutFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, error: "That file is too large to be a page layout." };
  return parseLayoutFile(await file.text());
}