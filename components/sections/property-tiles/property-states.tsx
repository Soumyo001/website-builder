"use client";

import { AlertTriangle, RotateCw, SearchX, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import type { ViewType } from "./schema";
import { RESPONSIVE_COLUMNS_CLASS, responsiveColumnsStyle } from "./responsive-columns";
import { cn } from "@/lib/utils";

const skeletonCard = "overflow-hidden rounded-[15px] bg-white shadow-[0_0_9px_0_rgba(0,0,0,0.15)]";
const bone = "animate-pulse rounded bg-muted";

/** The same parts as a loaded card, in grey. */
function SkeletonDetails() {
  return (
    <div className="flex flex-1 flex-col justify-between gap-3 px-4 py-3">
      <div className="space-y-2.5">
        <div className={cn(bone, "h-3 w-1/5")} />
        <div className={cn(bone, "h-4 w-11/12")} />
        <div className={cn(bone, "h-4 w-2/3")} />
        <div className={cn(bone, "h-3 w-1/2")} />
        <div className={cn(bone, "h-5 w-2/5 rounded-full")} />
        <div className={cn(bone, "h-3 w-3/5")} />
        <div className="flex gap-1">
          <div className={cn(bone, "h-5 w-20 rounded-full")} />
          <div className={cn(bone, "h-5 w-16 rounded-full")} />
        </div>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="space-y-1.5">
          <div className={cn(bone, "h-5 w-24")} />
          <div className={cn(bone, "h-3 w-28")} />
        </div>
        <div className={cn(bone, "h-9 w-37.5 max-w-[45%] rounded-md")} />
      </div>
    </div>
  );
}

function SkeletonTile() {
  return (
    <div className={cn(skeletonCard, "flex min-h-120.5 flex-col")}>
      <div className="h-50 animate-pulse bg-muted" />
      <SkeletonDetails />
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className={cn(skeletonCard, "flex")}>
      <div className="min-h-50 w-32 shrink-0 animate-pulse bg-muted @md:w-56 @3xl:w-90" />
      <SkeletonDetails />
    </div>
  );
}

/** Placeholder shaped like the chosen view, so the layout doesn't jump when data arrives. */
export function LoadingState({ viewType, tilesPerRow, totalTiles }: { viewType: ViewType; tilesPerRow: number; totalTiles: number }) {
  const count = Math.min(totalTiles, viewType === "list" ? 3 : tilesPerRow);
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading properties…</span>
      {viewType === "list" ? (
        <div className="flex flex-col gap-5">
          {Array.from({ length: count }, (_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : (
        <div
          style={responsiveColumnsStyle(tilesPerRow)}
          className={cn("grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-5", RESPONSIVE_COLUMNS_CLASS)}
        >
          {Array.from({ length: count }, (_, i) => (
            <SkeletonTile key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function StateMessage({
  icon,
  title,
  children,
  action,
  role,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <div role={role} className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</span>
      <p className="font-semibold">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{children}</p>
      {action && (
        // Stop pointerdown so pressing the button never starts dragging the section in the editor.
        <div className="mt-2" onPointerDown={(event) => event.stopPropagation()}>
          {action}
        </div>
      )}
    </div>
  );
}

const actionButtonClasses =
  "inline-flex h-9 items-center gap-2 rounded-md border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

export function EmptyState({ location, onEditPreferences }: { location: string; onEditPreferences?: () => void }) {
  return (
    <StateMessage
      role="status"
      icon={<SearchX className="size-5" />}
      title={`No properties found in ${location}`}
      action={
        onEditPreferences && (
          <button type="button" onClick={onEditPreferences} className={actionButtonClasses}>
            <SlidersHorizontal className="size-4" />
            Edit preferences
          </button>
        )
      }
    >
      Try a different location or check the spelling.
    </StateMessage>
  );
}

export function ErrorState({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying: boolean }) {
  return (
    <StateMessage
      role="alert"
      icon={<AlertTriangle className="size-5 text-destructive" />}
      title="Couldn't load properties"
      action={
        <button type="button" onClick={onRetry} disabled={retrying} className={actionButtonClasses}>
          <RotateCw className={cn("size-4", retrying && "animate-spin")} />
          {retrying ? "Retrying..." : "Try again"}
        </button>
      }
    >
      {message}
    </StateMessage>
  );
}