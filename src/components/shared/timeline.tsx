import {
  Activity as ActivityIcon,
  ArrowRightLeft,
  CircleDot,
  GitBranch,
  Phone,
  Sparkles,
  UserCog,
} from "lucide-react";
import { getFormat } from "@/server/format";
import { humanize } from "@/lib/humanize";
import type { TimelineEntry } from "@/features/activities/api/queries";

const ICONS: Record<string, typeof ActivityIcon> = {
  created: Sparkles,
  statusChange: GitBranch,
  stageChange: GitBranch,
  assignmentChange: UserCog,
  conversion: ArrowRightLeft,
  call: Phone,
  meeting: ActivityIcon,
};

export async function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (!entries.length) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">No activity yet.</p>
    );
  }

  const fmt = await getFormat();

  return (
    <ol className="relative space-y-4">
      {entries.map((e) => {
        const Icon = ICONS[e.type] ?? CircleDot;
        return (
          <li
            key={e.id}
            className="border-line-strong relative ms-[7px] border-s ps-5 pb-1 last:border-transparent"
          >
            <span className="bg-surface-raised border-line-strong absolute -start-[9px] top-0.5 flex size-4 items-center justify-center rounded-full border">
              <Icon className="text-muted-foreground size-2.5" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm">
                <span className="font-medium">{e.actor?.name ?? "System"}</span>{" "}
                <span className="text-muted-foreground">
                  {describe(e)}
                </span>
              </p>
              <span className="text-muted-foreground font-mono text-[11px]">
                {fmt.relative(e.occurredAt)}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function describe(e: TimelineEntry): string {
  const meta = e.meta ?? {};
  switch (e.type) {
    case "created":
      return "created this record";
    case "statusChange":
      return `changed status ${humanize(String(meta.from ?? ""))} → ${humanize(String(meta.to ?? ""))}`;
    case "stageChange":
      return `moved stage ${humanize(String(meta.from ?? ""))} → ${humanize(String(meta.to ?? ""))}`;
    case "assignmentChange":
      return "reassigned the owner";
    case "conversion":
      return "converted the lead";
    default:
      return e.subject ? `logged ${humanize(e.type)}: ${e.subject}` : `logged ${humanize(e.type)}`;
  }
}
