import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Layout shared by the Search Bar's fields: icon, small upper-case label, then the value. */
export const fieldClasses = "flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left";

export const fieldLabelClasses = "text-[11px] font-semibold tracking-wide text-muted-foreground uppercase";

/** The name screen readers give a field button: "Date: Dec 25 - Dec 31" rather than "DateDec 25 - Dec 31". */
export function fieldButtonName(label: string, value: string | null, placeholder: string): string {
  return `${label}: ${value ?? placeholder}`;
}

/** Icon, label and value of a field whose whole area is one button (Date, Guests). */
export function FieldButtonContent({
  icon,
  label,
  value,
  placeholder,
  trailing,
}: {
  icon: ReactNode;
  label: string;
  value: string | null;
  placeholder: string;
  trailing?: ReactNode;
}) {
  return (
    <>
      <span aria-hidden className="text-muted-foreground">
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={fieldLabelClasses}>{label}</span>
        <span className={cn("truncate text-sm", value ? "text-foreground" : "text-muted-foreground")}>
          {value ?? placeholder}
        </span>
      </span>
      {trailing}
    </>
  );
}