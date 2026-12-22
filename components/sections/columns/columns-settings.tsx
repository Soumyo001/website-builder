"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/settings/form-field";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import type { ColumnsSectionType, Section } from "@/lib/types/section";
import { cn } from "@/lib/utils";
import { COLUMN_ALIGNMENTS, COLUMN_GAPS, columnsLayoutSchema, type ColumnsSettings } from "./schema";

/** The settings dialog props for either Columns type (see ColumnsSectionProps). */
interface ColumnsSettingsDialogProps {
  section: Section<ColumnsSectionType>;
  open: boolean;
  onClose: () => void;
  onApply: (settings: ColumnsSettings) => void;
}

/** Spacing and vertical alignment. The sections inside the columns are kept as they are. */
export function ColumnsSettingsDialog({ section, open, onClose, onApply }: ColumnsSettingsDialogProps) {
  const { gap, align, columns } = section.settings;
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(columnsLayoutSchema),
    defaultValues: { gap, align },
  });

  return (
    <SettingsDialog
      open={open}
      title="Columns settings"
      description="Space between the columns and how their contents line up."
      onClose={onClose}
      onSubmit={handleSubmit((layout) => onApply({ ...layout, columns }))}
      canApply
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-40">
          <FormField label="Gap">
            {({ id }) => (
              <NativeSelect id={id} {...register("gap")}>
                {COLUMN_GAPS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">Vertical alignment</legend>
          <div className="flex gap-2">
            {COLUMN_ALIGNMENTS.map((option) => (
              <label key={option.value} className="cursor-pointer">
                <input type="radio" value={option.value} className="peer sr-only" {...register("align")} />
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
      </div>
    </SettingsDialog>
  );
}