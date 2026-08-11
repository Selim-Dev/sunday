"use client";

import { Download } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ExportCard({ entity, label }: { entity: string; label: string }) {
  const t = useT();
  return (
    <Card className="transition-shadow duration-150 hover:shadow-md">
      <CardContent className="flex items-center justify-between gap-3 pt-5">
        <span className="font-medium">{label}</span>
        <Button
          variant="outline"
          size="sm"
          aria-label={`${t("common.export")} ${label} (CSV)`}
          render={<a href={`/api/export/${entity}`} download />}
        >
          <Download className="size-4" aria-hidden />
          CSV
        </Button>
      </CardContent>
    </Card>
  );
}
