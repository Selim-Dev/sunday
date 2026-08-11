"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { ACTIVITY_TYPES } from "@/lib/enums";
import { logActivity } from "@/features/activities/api/actions";
import { useCan } from "@/components/providers/session-provider";
import { MentionTextarea } from "@/components/shared/mention-textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type RelatedType = "Lead" | "Contact" | "Account" | "Opportunity" | "Task";

export function ActivityComposer({
  relatedType,
  relatedId,
}: {
  relatedType: RelatedType;
  relatedId: string;
}) {
  const t = useT();
  const router = useRouter();
  const canCreate = useCan("activity", "create");
  const [type, setType] = useState<(typeof ACTIVITY_TYPES)[number]>("call");
  const [description, setDescription] = useState("");
  const [pending, start] = useTransition();

  function submit() {
    if (!description.trim()) return;
    start(async () => {
      const res = await logActivity({ type, relatedType, relatedId, description });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setDescription("");
      router.refresh();
    });
  }

  if (!canCreate) return null;

  return (
    <div className="space-y-2 pb-3">
      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={(v) => v && setType(v as (typeof ACTIVITY_TYPES)[number])}>
          <SelectTrigger size="sm" className="h-8 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_TYPES.map((a) => (
              <SelectItem key={a} value={a}>
                {humanize(a)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <MentionTextarea
        value={description}
        onChange={setDescription}
        placeholder={`${t("common.add")} ${humanize(type).toLowerCase()}…`}
        rows={2}
      />
      <div className="flex justify-end">
        <Button size="sm" onClick={submit} disabled={pending || !description.trim()}>
          {t("common.add")}
        </Button>
      </div>
    </div>
  );
}
