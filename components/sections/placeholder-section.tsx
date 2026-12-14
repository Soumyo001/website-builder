import type { SectionRendererProps } from "@/lib/registry/types";
import type { SectionType } from "@/lib/types/section";

/**
 * Temporary renderer used until each section's real renderer is built (Steps 5 and 8).
 * Generic so it fits any section type's `Renderer` slot in the registry.
 */
export function PlaceholderSection<T extends SectionType>({ section }: SectionRendererProps<T>) {
  return (
    <div className="flex min-h-32 items-center justify-center border border-dashed border-border bg-muted/40 p-6 text-sm text-muted-foreground">
      {section.type} — renderer coming soon
    </div>
  );
}