"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PALETTE_GROUPS } from "@/lib/registry/palette";
import { PaletteGroupSection } from "./palette-group";

export function AddElementPanel({ onClose }: { onClose: () => void }) {
  return (
    <aside aria-label="Add Element" className="flex w-72 shrink-0 flex-col border-r bg-panel">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <h2 className="text-sm font-semibold">Add Element</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close Add Element panel" onClick={onClose}>
          <X />
        </Button>
      </div>

      <p className="px-4 pt-3 text-xs text-muted-foreground">Drag an element onto the canvas.</p>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {PALETTE_GROUPS.map((group) => (
          <PaletteGroupSection key={group.id} group={group} />
        ))}
      </div>
    </aside>
  );
}