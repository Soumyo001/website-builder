"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/settings/form-field";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Textarea } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { SectionSettingsDialogProps } from "@/lib/registry/types";
import { cn } from "@/lib/utils";
import { TEXT_ALIGNMENTS, TEXT_MAX_LENGTH, TEXT_SIZES, textSettingsSchema } from "./schema";

export function TextSettingsDialog({ section, open, onClose, onApply }: SectionSettingsDialogProps<"text">) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(textSettingsSchema),
    defaultValues: section.settings,
    mode: "onChange",
  });

  const length = useWatch({ control, name: "text" })?.length ?? 0;

  return (
    <SettingsDialog
      open={open}
      title="Text settings"
      description="The text to show, its alignment and size."
      onClose={onClose}
      onSubmit={handleSubmit(onApply)}
      canApply={isValid}
    >
      <FormField
        label="Text"
        required
        hint={`Leave a blank line to start a new paragraph. ${length} / ${TEXT_MAX_LENGTH} characters.`}
        error={errors.text?.message}
      >
        {({ id, describedBy, invalid }) => (
          <Textarea id={id} rows={8} aria-describedby={describedBy} aria-invalid={invalid} {...register("text")} />
        )}
      </FormField>

      <div className="flex flex-wrap items-end justify-between gap-4">
        {/* Native radios: arrow-key navigation and form semantics for free. */}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">Alignment</legend>
          <div className="flex gap-2">
            {TEXT_ALIGNMENTS.map((option) => (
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

        <div className="w-40">
          <FormField label="Size">
            {({ id }) => (
              <NativeSelect id={id} {...register("size")}>
                {TEXT_SIZES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
        </div>
      </div>
    </SettingsDialog>
  );
}