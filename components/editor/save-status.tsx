"use client";

import { Check, CircleAlert } from "lucide-react";
import { useEditorStore } from "@/lib/store/editor-store";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Unsaved / saved / error indicator next to the Save button. */
export function SaveStatus({ error }: { error: string | null }) {
  const isDirty = useEditorStore((state) => state.isDirty);
  const lastSavedAt = useEditorStore((state) => state.lastSavedAt);

  let content = null;
  if (error) {
    content = (
      <span className="flex items-center gap-1 text-destructive">
        <CircleAlert className="size-3.5" />
        {error}
      </span>
    );
  } else if (isDirty) {
    content = (
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="size-1.5 rounded-full bg-amber-500" />
        Unsaved changes
      </span>
    );
  } else if (lastSavedAt) {
    content = (
      <span className="flex items-center gap-1 text-muted-foreground">
        <Check className="size-3.5 text-primary" />
        Saved at {formatTime(lastSavedAt)}
      </span>
    );
  }

  // The live region always exists so screen readers announce every change.
  return (
    <span role="status" aria-live="polite" data-testid="save-status" className="text-xs">
      {content}
    </span>
  );
}