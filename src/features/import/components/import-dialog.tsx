"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ImportWizard, type ImportModule } from "./import-wizard";
import type { ImportSummary } from "../api/actions";

/**
 * The import wizard on a module's own list page, so a spreadsheet can be brought
 * in without a detour through Administration → Import. The target module is fixed
 * by the page that opens it.
 */
export function ImportDialog({
  module,
  label,
  onImported,
}: {
  module: ImportModule;
  /** Module name for the dialog title — already translated by the caller. */
  label: string;
  onImported?: (summary: ImportSummary) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Upload className="size-4" aria-hidden />
        {t("import.action")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display">
            {t("import.importModule").replace("{module}", label)}
          </DialogTitle>
        </DialogHeader>
        <ImportWizard module={module} onImported={onImported} />
      </DialogContent>
    </Dialog>
  );
}
