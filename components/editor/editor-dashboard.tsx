"use client";

import { useState } from "react";
import { AddElementPanel } from "./add-element-panel";
import { CanvasViewport } from "./canvas-viewport";
import { EditorRail } from "./editor-rail";
import { TopBar } from "./top-bar";

/** Editor shell: top bar, left rail + Add Element panel, and the canvas area. */
export function EditorDashboard() {
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <div className="flex h-dvh flex-col bg-editor-bg">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <EditorRail panelOpen={panelOpen} onTogglePanel={() => setPanelOpen((open) => !open)} />
        {panelOpen && <AddElementPanel onClose={() => setPanelOpen(false)} />}
        <main className="min-w-0 flex-1 overflow-auto">
          <CanvasViewport>
            {/* Step 3 replaces this with the drag-and-drop canvas. */}
            <div className="flex h-full min-h-96 items-center justify-center p-6 text-sm text-muted-foreground">
              Canvas
            </div>
          </CanvasViewport>
        </main>
      </div>
    </div>
  );
}