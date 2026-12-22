"use client";

import { ArrowLeft, Eye, EyeOff, LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { ColumnSlotProvider, type ColumnSlotProps } from "@/components/sections/columns/column-slot";
import { buttonVariants } from "@/components/ui/button";
import { useSavedLayout } from "@/lib/editor/use-saved-layout";
import { useUnsavedChangesWarning } from "@/lib/editor/use-unsaved-changes-warning";
import { getSectionDefinition } from "@/lib/registry/section-registry";
import { allSections, isShownInPreview } from "@/lib/section-tree";
import { useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";

/** A section exactly as a visitor sees it: its registry Renderer in preview mode, no editor frame. */
function PreviewSection({ section }: { section: Section }) {
  const { Renderer } = getSectionDefinition(section.type);
  return <Renderer section={section} mode="preview" />;
}

/** One column of a Columns section: its visible sections, one under the other. */
function PreviewColumn({ sections }: ColumnSlotProps) {
  return sections
    .filter((section) => !section.hidden)
    .map((section) => <PreviewSection key={section.id} section={section} />);
}

function NothingToPreview({ allHidden }: { allHidden: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        {allHidden ? <EyeOff className="size-6" /> : <LayoutTemplate className="size-6" />}
      </span>
      <h1 className="text-lg font-semibold">{allHidden ? "Every section is hidden" : "This page is empty"}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        {allHidden
          ? "Hidden sections are not shown to visitors. Show at least one section in the editor."
          : "Add sections in the editor to see them here."}
      </p>
    </div>
  );
}

/**
 * The only control on the page: a small floating bar to return to the editor.
 * It sits outside the page content (fixed), so the page itself looks exactly as a visitor sees it.
 */
function PreviewBar({ showsUnsavedChanges }: { showsUnsavedChanges: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div
        role="region"
        aria-label="Preview controls"
        className="flex items-center gap-3 rounded-full border bg-background/95 py-1.5 pr-1.5 pl-4 text-sm shadow-lg backdrop-blur"
      >
        <span className="flex items-center gap-1.5 font-medium">
          <Eye aria-hidden className="size-4 text-primary" />
          Preview
        </span>
        {showsUnsavedChanges && (
          <span className="hidden text-xs text-muted-foreground sm:inline">Includes unsaved changes</span>
        )}
        <Link href="/" className={buttonVariants({ size: "sm", className: "rounded-full" })}>
          <ArrowLeft />
          Back to editor
        </Link>
      </div>
    </div>
  );
}

/**
 * The page as a visitor sees it: no Add Element panel, no top bar, no section toolbars,
 * no selection outlines, and no hidden sections.
 *
 * It shows the page that is in memory, so unsaved edits can be previewed before saving.
 * Opened directly (or refreshed), it shows the saved page.
 */
export function PagePreview() {
  const hasLoaded = useSavedLayout();
  useUnsavedChangesWarning();
  const sections = useEditorStore((state) => state.sections);
  const isDirty = useEditorStore((state) => state.isDirty);
  const visibleSections = sections.filter(isShownInPreview);
  const anyHidden = allSections(sections).some((section) => section.hidden);

  return (
    // @container: sections size themselves from this width, the same way they do inside the editor canvas.
    <div className="@container min-h-dvh bg-background pb-20">
      {!hasLoaded ? (
        <p role="status" className="sr-only">
          Loading page…
        </p>
      ) : visibleSections.length === 0 ? (
        <NothingToPreview allHidden={anyHidden} />
      ) : (
        <main>
          <ColumnSlotProvider value={PreviewColumn}>
            {visibleSections.map((section) => (
              <PreviewSection key={section.id} section={section} />
            ))}
          </ColumnSlotProvider>
        </main>
      )}
      <PreviewBar showsUnsavedChanges={isDirty} />
    </div>
  );
}