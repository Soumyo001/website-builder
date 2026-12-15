import type { ComponentProps } from "react";
import type { IconComponent } from "@/lib/registry/types";
import { cn } from "@/lib/utils";

type PaletteTileProps = ComponentProps<"div"> & {
  label: string;
  icon: IconComponent;
  /** Unavailable element: shown as "coming soon", not draggable. */
  disabled?: boolean;
};

/**
 * Icon box + label, used in the Add Element panel.
 * Accepts extra props (including a ref) so the draggable wrapper can attach drag handlers to it.
 */
export function PaletteTile({ label, icon: Icon, disabled = false, className, ...props }: PaletteTileProps) {
  return (
    <div
      aria-disabled={disabled || undefined}
      title={disabled ? `${label} (coming soon)` : label}
      className={cn(
        "group/tile flex flex-col items-center gap-1.5 rounded-lg outline-none select-none",
        disabled ? "cursor-not-allowed opacity-45" : "cursor-grab active:cursor-grabbing",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "flex aspect-square w-full items-center justify-center rounded-lg border bg-background text-foreground/75 shadow-xs transition-colors",
          !disabled &&
            "group-hover/tile:border-primary group-hover/tile:text-primary group-focus-visible/tile:border-primary group-focus-visible/tile:ring-2 group-focus-visible/tile:ring-ring/50",
        )}
      >
        <Icon className="size-6 stroke-[1.5]" />
      </div>
      <span className="text-center text-[11px] leading-tight text-muted-foreground">{label}</span>
    </div>
  );
}