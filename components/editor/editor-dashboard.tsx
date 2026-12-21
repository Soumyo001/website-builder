"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSavedLayout } from "@/lib/editor/use-saved-layout";
import { useHistoryShortcuts } from "@/lib/editor/use-history-shortcuts";
import { useUnsavedChangesWarning } from "@/lib/editor/use-unsaved-changes-warning";
import { useEditorStore } from "@/lib/store/editor-store";
import { AddElementPanel } from "./add-element-panel";
import { Canvas } from "./canvas";
import { CanvasViewport } from "./canvas-viewport";
import { EditorDndProvider } from "./editor-dnd-provider";
import { EditorRail } from "./editor-rail";
import { SettingsDialogHost } from "./settings-dialog-host";
import { TopBar } from "./top-bar";

/** Shown for the moment between the first render and reading the saved page from storage. */
function CanvasLoading() {
  return (
    <div role="status" className="flex flex-1 items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
      <Loader2 aria-hidden className="size-4 animate-spin" />
      Loading your page…
    </div>
  );
}

/** Editor shell: top bar, left rail + Add Element panel, and the canvas area. */
export function EditorDashboard() {
  const [panelOpen, setPanelOpen] = useState(true);
  const selectSection = useEditorStore((state) => state.selectSection);
  const hasLoaded = useSavedLayout();
  useUnsavedChangesWarning();
  useHistoryShortcuts();

  // Escape clears the selection (dnd-kit also uses Escape to cancel an active drag).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || useEditorStore.getState().settingsSectionId !== null) return;
      // Escape inside a dialog closes that dialog only.
      if (event.target instanceof Element && event.target.closest("[role='dialog'], [role='alertdialog']")) return;
      selectSection(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectSection]);

  return (
    <div className="flex h-dvh flex-col bg-editor-bg">
      <TopBar />
      <EditorDndProvider>
        <div className="flex min-h-0 flex-1">
          <EditorRail panelOpen={panelOpen} onTogglePanel={() => setPanelOpen((open) => !open)} />
          {panelOpen && <AddElementPanel onClose={() => setPanelOpen(false)} />}
          <main className="min-w-0 flex-1 overflow-auto">
            <CanvasViewport>
              {hasLoaded ? <Canvas /> : <CanvasLoading />}
            </CanvasViewport>
          </main>
        </div>
      </EditorDndProvider>
      <SettingsDialogHost />
    </div>
  );
}