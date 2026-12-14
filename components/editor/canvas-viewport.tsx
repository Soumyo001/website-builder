"use client";

import type { ReactNode } from "react";
import { DEVICE_CANVAS_WIDTH, DEVICE_LABEL } from "@/lib/editor/devices";
import { useEditorStore } from "@/lib/store/editor-store";

/** The page frame. Its max width follows the device switch in the top bar. */
export function CanvasViewport({ children }: { children: ReactNode }) {
  const device = useEditorStore((state) => state.device);
  const width = DEVICE_CANVAS_WIDTH[device];

  return (
    <div className="flex min-h-full flex-col items-center gap-2 p-6">
      <p className="text-[11px] text-muted-foreground">
        {DEVICE_LABEL[device]}
        {width !== null && ` · ${width}px`}
      </p>
      <div
        data-testid="canvas-viewport"
        data-device={device}
        style={{ maxWidth: width ?? "100%" }}
        className="flex w-full flex-1 flex-col bg-background shadow-sm ring-1 ring-border transition-[max-width] duration-300 ease-out"
      >
        {children}
      </div>
    </div>
  );
}