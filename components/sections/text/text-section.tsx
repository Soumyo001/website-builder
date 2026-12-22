import type { SectionRendererProps } from "@/lib/registry/types";
import { cn } from "@/lib/utils";
import type { TextSettings } from "./schema";

const ALIGN_CLASSES: Record<TextSettings["align"], string> = {
  left: "mr-auto text-left",
  center: "mx-auto text-center",
  right: "ml-auto text-right",
};

const SIZE_CLASSES: Record<TextSettings["size"], string> = {
  sm: "text-sm leading-6",
  base: "text-base leading-7",
  lg: "text-lg leading-8 @3xl:text-xl @3xl:leading-9",
};

/** Splits on blank lines; each block becomes a paragraph. */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/**
 * A block of plain text. React escapes it, so nothing typed into it can become HTML.
 * Single line breaks are kept (whitespace-pre-line); blank lines separate paragraphs.
 */
export function TextSection({ section }: SectionRendererProps<"text">) {
  const { text, align, size } = section.settings;

  return (
    <section className="px-4 py-8 @3xl:px-8">
      <div className={cn("mx-auto flex max-w-3xl flex-col gap-4 text-foreground", ALIGN_CLASSES[align], SIZE_CLASSES[size])}>
        {toParagraphs(text).map((paragraph, i) => (
          <p key={i} className="whitespace-pre-line text-pretty wrap-break-word">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}