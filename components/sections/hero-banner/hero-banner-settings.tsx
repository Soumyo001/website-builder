"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/settings/form-field";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Input, Textarea } from "@/components/ui/input";
import type { SectionSettingsDialogProps } from "@/lib/registry/types";
import { cn } from "@/lib/utils";
import { HERO_BACKGROUND_PRESETS, heroBannerSettingsSchema } from "./schema";

export function HeroBannerSettingsDialog({ section, open, onClose, onApply }: SectionSettingsDialogProps<"hero-banner">) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(heroBannerSettingsSchema),
    defaultValues: section.settings,
    mode: "onChange",
  });

  const backgroundImage = useWatch({ control, name: "backgroundImage" });

  return (
    <SettingsDialog
      open={open}
      title="Hero Banner settings"
      description="Heading, subheading, background image and call-to-action button."
      onClose={onClose}
      onSubmit={handleSubmit(onApply)}
      canApply={isValid}
    >
      <FormField label="Heading" required error={errors.heading?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("heading")} />
        )}
      </FormField>

      <FormField label="Subheading" error={errors.subheading?.message}>
        {({ id, describedBy, invalid }) => (
          <Textarea id={id} rows={2} aria-describedby={describedBy} aria-invalid={invalid} {...register("subheading")} />
        )}
      </FormField>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Background image</legend>
        <div className="grid grid-cols-3 gap-2">
          {HERO_BACKGROUND_PRESETS.map((preset) => {
            const active = backgroundImage === preset.src;
            return (
              <button
                key={preset.src}
                type="button"
                aria-pressed={active}
                onClick={() => setValue("backgroundImage", preset.src, { shouldValidate: true, shouldDirty: true })}
                className={cn(
                  "group flex flex-col gap-1 rounded-lg border p-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  active ? "border-primary ring-1 ring-primary" : "hover:border-primary/50",
                )}
              >
                <span className="relative block aspect-video overflow-hidden rounded-md">
                  <Image src={preset.src} alt="" fill unoptimized sizes="160px" className="object-cover" />
                </span>
                {preset.label}
              </button>
            );
          })}
        </div>
        <FormField
          label="Image URL"
          hint="Pick a preset above, or paste an https:// image URL. Leave empty for a plain dark background."
          error={errors.backgroundImage?.message}
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              placeholder="https://…"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              {...register("backgroundImage")}
            />
          )}
        </FormField>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Button label" required error={errors.ctaLabel?.message}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("ctaLabel")} />
          )}
        </FormField>
        <FormField label="Button link" hint="https://…, /path or #anchor" error={errors.ctaHref?.message}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("ctaHref")} />
          )}
        </FormField>
      </div>
    </SettingsDialog>
  );
}