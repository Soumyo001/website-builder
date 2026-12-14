"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/settings/form-field";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Input } from "@/components/ui/input";
import type { SectionSettingsDialogProps } from "@/lib/registry/types";
import { searchBarSettingsSchema } from "./schema";

export function SearchBarSettingsDialog({ section, open, onClose, onApply }: SectionSettingsDialogProps<"search-bar">) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(searchBarSettingsSchema),
    defaultValues: section.settings,
    mode: "onChange",
  });

  return (
    <SettingsDialog
      open={open}
      title="Search Bar settings"
      description="Placeholder text for each field and the search button label."
      onClose={onClose}
      onSubmit={handleSubmit(onApply)}
      canApply={isValid}
    >
      <FormField label="Location placeholder" error={errors.locationPlaceholder?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("locationPlaceholder")} />
        )}
      </FormField>
      <FormField label="Date placeholder" error={errors.datePlaceholder?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("datePlaceholder")} />
        )}
      </FormField>
      <FormField label="Guests placeholder" error={errors.guestsPlaceholder?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("guestsPlaceholder")} />
        )}
      </FormField>
      <FormField label="Button label" required error={errors.buttonLabel?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} {...register("buttonLabel")} />
        )}
      </FormField>
    </SettingsDialog>
  );
}