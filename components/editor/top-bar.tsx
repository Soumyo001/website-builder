"use client";

import { Blocks, Eye, Save } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { useSaveLayout } from "@/lib/editor/use-save-layout";
import { useEditorStore } from "@/lib/store/editor-store";
import { DeviceSwitcher } from "./device-switcher";
import { HistoryControls } from "./history-controls";
import { LayoutFileControls } from "./layout-file-controls";
import { SaveStatus } from "./save-status";

export function TopBar() {
  const { save, error } = useSaveLayout();
  const hasLoaded = useEditorStore((state) => state.hasLoaded);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b bg-panel px-3">
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Blocks className="size-4" />
        </span>
        <span className="text-sm font-semibold">Website Builder</span>
      </div>

      <div className="flex items-center gap-3">
        <HistoryControls />
        <span aria-hidden className="h-5 w-px bg-border" />
        <LayoutFileControls />
        <span aria-hidden className="h-5 w-px bg-border" />
        <SaveStatus error={error} />
        <Button variant="outline" size="sm" onClick={save} disabled={!hasLoaded}>
          <Save />
          Save
        </Button>
        <Link href="/preview" className={buttonVariants({ size: "sm" })}>
          <Eye />
          Preview
        </Link>
        <span aria-hidden className="h-5 w-px bg-border" />
        <DeviceSwitcher />
      </div>
    </header>
  );
}