"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PencilLine, Sparkles } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/settings/form-field";
import { LocationCombobox } from "@/components/settings/location-combobox";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { SectionSettingsDialogProps } from "@/lib/registry/types";
import { cn } from "@/lib/utils";
import {
  SORT_OPTIONS,
  TILES_PER_ROW_RANGE,
  TOTAL_TILES_RANGE,
  VIEW_TYPES,
  propertyTilesFormSchema,
  sortOptionSchema,
} from "./schema";

const UNAVAILABLE_HINT = "Not available in this version";

/** The select's "" option means "no sort"; anything else must be a known sort value. */
function toSort(value: unknown) {
  const parsed = sortOptionSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** A disabled placeholder for a field that isn't available yet. */
function DisabledPlaceholderSelect({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      <NativeSelect disabled aria-label={label} title={UNAVAILABLE_HINT} defaultValue="">
        <option value="">Select options</option>
      </NativeSelect>
    </div>
  );
}

/**
 * "Property Listing Preferences": the settings form of a Property Tiles section.
 * Opens automatically when the section is dropped, and from the toolbar's Edit settings.
 */
export function PropertyTilesSettingsDialog({
  section,
  open,
  onClose,
  onApply,
}: SectionSettingsDialogProps<"property-tiles">) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(propertyTilesFormSchema),
    defaultValues: section.settings,
    mode: "onChange",
  });

  const numberError = errors.tilesPerRow?.message ?? errors.totalTiles?.message;

  return (
    <SettingsDialog
      open={open}
      title="Property Listing Preferences"
      description="Refine your property search by selecting your preferred features."
      onClose={onClose}
      onSubmit={handleSubmit(onApply)}
      canApply={isValid}
      className="max-w-xl"
    >
      {/* "With AI" isn't available yet: shown, but disabled. */}
      <div role="tablist" aria-label="Search mode" className="flex gap-1 border-b">
        <button
          type="button"
          role="tab"
          aria-selected="true"
          className="-mb-px border-b-2 border-primary px-3 pb-2 text-sm font-medium text-primary"
        >
          Without AI
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="false"
          disabled
          title={UNAVAILABLE_HINT}
          className="flex items-center gap-1 px-3 pb-2 text-sm text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          With AI <Sparkles className="size-3.5" />
        </button>
      </div>

      <FormField label="Location" required error={errors.location?.message}>
        {({ id, describedBy, invalid }) => (
          <div className="flex gap-2">
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <LocationCombobox
                  id={id}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  placeholder="Search location, e.g. Dhaka or Cox's Bazar"
                  describedBy={describedBy}
                  invalid={invalid}
                />
              )}
            />
            <button
              type="button"
              disabled
              title={UNAVAILABLE_HINT}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PencilLine className="size-4" />
              Draw Area
            </button>
          </div>
        )}
      </FormField>

      <DisabledPlaceholderSelect label="Type" />
      <DisabledPlaceholderSelect label="Features" />

      <FormField label="Filter" error={errors.sort?.message}>
        {({ id, describedBy, invalid }) => (
          <NativeSelect
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            {...register("sort", { setValueAs: toSort })}
          >
            <option value="">Select</option>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>

      <DisabledPlaceholderSelect label="Mode" />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t pt-4">
        {/* Native radios: arrow-key navigation and form semantics for free. */}
        <fieldset>
          <legend className="sr-only">View type</legend>
          <div className="flex gap-2">
            {VIEW_TYPES.map((option) => (
              <label key={option.value} className="cursor-pointer">
                <input type="radio" value={option.value} className="peer sr-only" {...register("viewType")} />
                <span
                  className={cn(
                    "inline-flex h-8 items-center rounded-md border px-3 text-sm font-medium whitespace-nowrap transition-colors",
                    "peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground",
                    "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40 hover:border-primary/60",
                  )}
                >
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor={`${section.id}-tiles-per-row`} className="whitespace-nowrap">
              Tiles Per Row
            </Label>
            <Input
              id={`${section.id}-tiles-per-row`}
              type="number"
              inputMode="numeric"
              min={TILES_PER_ROW_RANGE.min}
              max={TILES_PER_ROW_RANGE.max}
              step={1}
              aria-invalid={Boolean(errors.tilesPerRow)}
              className="w-16"
              {...register("tilesPerRow", { valueAsNumber: true })}
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor={`${section.id}-total-tiles`} className="whitespace-nowrap">
              Total Tiles
            </Label>
            <Input
              id={`${section.id}-total-tiles`}
              type="number"
              inputMode="numeric"
              min={TOTAL_TILES_RANGE.min}
              max={TOTAL_TILES_RANGE.max}
              step={1}
              aria-invalid={Boolean(errors.totalTiles)}
              className="w-16"
              {...register("totalTiles", { valueAsNumber: true })}
            />
          </div>
        </div>
      </div>

      {numberError ? (
        <p role="alert" className="-mt-2 text-xs text-destructive">
          {errors.tilesPerRow ? `Tiles Per Row: ${errors.tilesPerRow.message}` : `Total Tiles: ${numberError}`}
        </p>
      ) : (
        <p className="-mt-2 text-xs text-muted-foreground">
          Tiles Per Row {TILES_PER_ROW_RANGE.min}–{TILES_PER_ROW_RANGE.max} · Total Tiles {TOTAL_TILES_RANGE.min}–
          {TOTAL_TILES_RANGE.max}. Type, Features, Mode, Draw Area and With AI are not available in this version.
        </p>
      )}
    </SettingsDialog>
  );
}