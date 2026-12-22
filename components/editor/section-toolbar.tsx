"use client";

import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Settings2, Trash2 } from "lucide-react";
import { useState } from "react";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import type { IconComponent } from "@/lib/registry/types";
import { countInnerSections } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { DeleteSectionDialog } from "./delete-section-dialog";

interface ToolbarButtonProps {
  label: string;
  icon: IconComponent;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

function ToolbarButton({ label, icon: Icon, onClick, disabled = false, destructive = false }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35",
        destructive ? "hover:bg-destructive/10 hover:text-destructive" : "hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

interface SectionToolbarProps {
  section: Section;
  isFirst: boolean;
  isLast: boolean;
}

/** Contextual actions for the selected section. */
export function SectionToolbar({ section, isFirst, isLast }: SectionToolbarProps) {
  const definition = getSectionDefinition(section.type);
  const label = definition.palette.label;
  // Store actions never change, so read them on demand instead of subscribing.
  const actions = () => useEditorStore.getState();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <div
      role="toolbar"
      aria-label={`${label} actions`}
      className="absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-lg border bg-background p-1 shadow-md @max-xs:top-7"
    >
      {/* Not a button: pressing here starts a drag on the section, like anywhere else on it. */}
      <span title="Drag the section to reorder it" className="flex cursor-grab items-center gap-1 px-1.5 text-[11px] text-muted-foreground">
        <GripVertical className="size-3.5" />
        {/* Hidden in narrow columns, so the toolbar still fits. */}
        <span className="hidden @xs:inline">Drag to move</span>
      </span>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />

      {/*
        Keep button events inside the toolbar:
        - pointerdown would otherwise start dragging the section;
        - click would bubble to the frame and re-select this section, undoing the
          selection change made by Duplicate (selects the copy) and Delete (clears it).
        - React passes events from the delete dialog up through here as well, even though the
          dialog itself is drawn on top of the page.
      */}
      <div
        className="flex items-center gap-0.5"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <ToolbarButton
          label="Edit settings"
          icon={Settings2}
          disabled={definition.SettingsDialog === undefined}
          onClick={() => actions().openSettings(section.id)}
        />
        <ToolbarButton label="Move up" icon={ArrowUp} disabled={isFirst} onClick={() => actions().moveSection(section.id, "up")} />
        <ToolbarButton label="Move down" icon={ArrowDown} disabled={isLast} onClick={() => actions().moveSection(section.id, "down")} />
        <ToolbarButton label="Duplicate" icon={Copy} onClick={() => actions().duplicateSection(section.id)} />
        <ToolbarButton
          label={section.hidden ? "Show section" : "Hide section"}
          icon={section.hidden ? Eye : EyeOff}
          onClick={() => actions().toggleHidden(section.id)}
        />
        <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
        <ToolbarButton label="Delete" icon={Trash2} destructive onClick={() => setConfirmingDelete(true)} />
        <DeleteSectionDialog
          open={confirmingDelete}
          onOpenChange={setConfirmingDelete}
          sectionLabel={label}
          innerCount={countInnerSections(section)}
          onConfirm={() => actions().removeSection(section.id)}
        />
      </div>
    </div>
  );
}