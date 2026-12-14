"use client";

import { useEffect, useState } from "react";
import { useEditorStore } from "@/lib/store/editor-store";
import { AddElementPanel } from "./add-element-panel";
import { Canvas } from "./canvas";
import { CanvasViewport } from "./canvas-viewport";
import { EditorDndProvider } from "./editor-dnd-provider";
import { EditorRail } from "./editor-rail";
import { SettingsDialogHost } from "./settings-dialog-host";
import { TopBar } from "./top-bar";

/** Editor shell: top bar, left rail + Add Element panel, and the canvas area. */
export function EditorDashboard() {
  const [panelOpen, setPanelOpen] = useState(true);
  const selectSection = useEditorStore((state) => state.selectSection);

  // Escape clears the selection (dnd-kit also uses Escape to cancel an active drag).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || useEditorStore.getState().settingsSectionId !== null) return;
      // Escape inside a dialog closes that dialog only.
      if (event.target instanceof Element && event.target.closest("[role='dialog']")) return;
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
              <Canvas />
            </CanvasViewport>
          </main>
        </div>
      </EditorDndProvider>
      <SettingsDialogHost />
    </div>
  );
}