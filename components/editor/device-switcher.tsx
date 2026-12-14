"use client";

import { Monitor, Smartphone, Tablet } from "lucide-react";
import { DEVICE_CANVAS_WIDTH, DEVICE_LABEL, DEVICE_MODES, type DeviceMode } from "@/lib/editor/devices";
import type { IconComponent } from "@/lib/registry/types";
import { useEditorStore } from "@/lib/store/editor-store";
import { cn } from "@/lib/utils";

const DEVICE_ICON: Record<DeviceMode, IconComponent> = {
  desktop: Monitor,
  tablet: Tablet,
  mobile: Smartphone,
};

/** Desktop / tablet / mobile toggle that changes the canvas width. */
export function DeviceSwitcher() {
  const device = useEditorStore((state) => state.device);
  const setDevice = useEditorStore((state) => state.setDevice);

  return (
    <div role="group" aria-label="Canvas size" className="flex items-center rounded-lg border p-0.5">
      {DEVICE_MODES.map((mode) => {
        const Icon = DEVICE_ICON[mode];
        const width = DEVICE_CANVAS_WIDTH[mode];
        const active = device === mode;
        return (
          <button
            key={mode}
            type="button"
            aria-label={`${DEVICE_LABEL[mode]} view`}
            aria-pressed={active}
            title={width === null ? DEVICE_LABEL[mode] : `${DEVICE_LABEL[mode]} (${width}px)`}
            onClick={() => setDevice(mode)}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
              active && "bg-accent text-accent-foreground hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}