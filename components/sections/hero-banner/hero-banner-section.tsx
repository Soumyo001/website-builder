import Image from "next/image";
import type { SectionRendererProps } from "@/lib/registry/types";
import { cn } from "@/lib/utils";

const ctaClasses =
  "mt-8 inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg transition-colors hover:bg-primary/90";

/**
 * Full-width banner: background image, heading, subheading and a call-to-action.
 * Uses container queries (@md, @3xl…) so it responds to the canvas width
 * (desktop / tablet / mobile preview), not just the browser window.
 */
export function HeroBannerSection({ section, mode }: SectionRendererProps<"hero-banner">) {
  const { heading, subheading, backgroundImage, ctaLabel, ctaHref } = section.settings;

  return (
    <section className="relative isolate flex min-h-80 items-center justify-center overflow-hidden bg-slate-800 px-6 py-16 text-center text-white @3xl:min-h-112 @3xl:py-24">
      {backgroundImage && (
        <Image
          src={backgroundImage}
          alt=""
          fill
          // Any URL the editor pastes is allowed, so skip Next's image optimizer (it needs an allow-list).
          unoptimized
          sizes="100vw"
          className="-z-20 object-cover"
        />
      )}
      {/* Darkening overlay keeps white text readable on any image. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-black/45 via-black/30 to-black/60" />

      <div className="flex max-w-3xl flex-col items-center">
        <h1 className="text-3xl font-bold tracking-tight text-balance @3xl:text-5xl">{heading}</h1>
        {subheading && (
          <p className="mt-4 max-w-2xl text-base text-pretty text-white/85 @3xl:text-lg">{subheading}</p>
        )}
        {/* In the editor the button must not navigate away; clicking it just selects the section. */}
        {mode === "preview" ? (
          <a href={ctaHref || "#"} className={ctaClasses}>
            {ctaLabel}
          </a>
        ) : (
          <span className={cn(ctaClasses, "pointer-events-none")}>{ctaLabel}</span>
        )}
      </div>
    </section>
  );
}