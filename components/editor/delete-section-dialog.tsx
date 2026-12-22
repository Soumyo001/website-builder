"use client";

import { useRef } from "react";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DeleteSectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The section type's name, e.g. "Property Tiles". */
  sectionLabel: string;
  /** Sections inside it (for a Columns section): they are deleted with it. */
  innerCount?: number;
  onConfirm: () => void;
}

/** Asks before a section is deleted. Cancel has the focus, so pressing Enter can't delete by accident. */
export function DeleteSectionDialog({
  open,
  onOpenChange,
  sectionLabel,
  innerCount = 0,
  onConfirm,
}: DeleteSectionDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent initialFocus={cancelRef}>
        <div className="flex flex-col gap-1.5">
          <AlertDialogTitle>Delete this section?</AlertDialogTitle>
          <AlertDialogDescription>
            {innerCount > 0
              ? `The ${sectionLabel} section and the ${innerCount === 1 ? "section" : `${innerCount} sections`} inside it will be removed from the page.`
              : `The ${sectionLabel} section and its settings will be removed from the page.`}{" "}
            You can bring it back with Undo.
          </AlertDialogDescription>
        </div>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button ref={cancelRef} variant="outline" />}>Cancel</AlertDialogClose>
          <Button
            className="bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/30"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}