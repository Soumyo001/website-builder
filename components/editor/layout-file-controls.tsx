"use client";

import { Download, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { downloadLayout, readLayoutFile } from "@/lib/persistence/layout-file";
import { useEditorStore } from "@/lib/store/editor-store";
import { cn } from "@/lib/utils";

interface Notice {
  tone: "info" | "error";
  text: string;
}

const NOTICE_MS = 5000;

function importedMessage(count: number, skipped: number): string {
  const sections = `${count} ${count === 1 ? "section" : "sections"}`;
  const skippedNote = skipped > 0 ? ` ${skipped} couldn't be read and ${skipped === 1 ? "was" : "were"} skipped.` : "";
  return `Imported ${sections}.${skippedNote} Undo brings back the previous page.`;
}

/**
 * Export downloads the current page (including unsaved changes) as a .json file.
 * Import replaces the page with a file's sections, checked with the same rules used for loading.
 * The import is one undoable step and is not saved until Save is pressed.
 */
export function LayoutFileControls() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function exportPage() {
    const name = downloadLayout(useEditorStore.getState().sections);
    setNotice({ tone: "info", text: `Exported ${name}` });
  }

  async function importPage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so choosing the same file again still triggers a change
    if (!file) return;

    const result = await readLayoutFile(file);
    if (!result.ok) {
      setNotice({ tone: "error", text: result.error });
      return;
    }
    useEditorStore.getState().replaceSections(result.sections);
    setNotice({ tone: "info", text: importedMessage(result.sections.length, result.skipped) });
  }

  return (
    <div className="relative flex items-center gap-0.5">
      <Button variant="ghost" size="icon-sm" aria-label="Import page" title="Import page (.json)" onClick={() => inputRef.current?.click()}>
        <Upload />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Export page" title="Export page (.json)" onClick={exportPage}>
        <Download />
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Page file to import"
        className="hidden"
        onChange={(event) => void importPage(event)}
      />
      <p
        role="status"
        className={cn(
          "absolute top-full right-0 z-50 mt-2 w-max max-w-xs rounded-md border bg-background px-3 py-2 text-xs shadow-md",
          notice?.tone === "error" && "border-destructive/40 text-destructive",
          !notice && "sr-only",
        )}
      >
        {notice?.text}
      </p>
    </div>
  );
}