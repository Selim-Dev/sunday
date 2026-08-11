import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type RepTableRow = {
  userId: string;
  name: string;
  /** Pre-formatted display strings (org-currency aware, from the server). */
  pipelineLabel: string;
  wonLabel: string;
  /** Raw won value — drives the inline comparison bar. */
  wonValue: number;
  deals: number;
  leads: number;
  activities: number;
  href: string;
};

export type RepTableLabels = {
  rep: string;
  pipeline: string;
  won: string;
  deals: string;
  leads: string;
  activities: string;
  empty: string;
};

/**
 * Team performance table with an inline won-revenue comparison bar. Rendered
 * only for team/all scope — "own"-scope users get a personal summary instead.
 */
export function RepPerformanceTable({
  rows,
  labels,
}: {
  rows: RepTableRow[];
  labels: RepTableLabels;
}) {
  const maxWon = Math.max(...rows.map((r) => r.wonValue), 1);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{labels.rep}</TableHead>
          <TableHead className="text-end">{labels.pipeline}</TableHead>
          <TableHead className="w-[30%]">{labels.won}</TableHead>
          <TableHead className="text-end">{labels.deals}</TableHead>
          <TableHead className="text-end">{labels.leads}</TableHead>
          <TableHead className="text-end">{labels.activities}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
              {labels.empty}
            </TableCell>
          </TableRow>
        )}
        {rows.map((r) => (
          <TableRow key={r.userId} className="hover:bg-hover">
            <TableCell className="font-medium">
              <Link
                href={r.href}
                className="focus-visible:ring-ring/50 hover:text-foreground rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2"
              >
                {r.name}
              </Link>
            </TableCell>
            <TableCell className="tabular text-end font-mono">{r.pipelineLabel}</TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <div className="bg-surface-sunken h-1.5 min-w-12 flex-1 overflow-hidden rounded-full">
                  <div
                    aria-hidden="true"
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(2, (r.wonValue / maxWon) * 100)}%`,
                      background: "var(--chart-1)",
                    }}
                  />
                </div>
                <span className="tabular shrink-0 font-mono text-sm">{r.wonLabel}</span>
              </div>
            </TableCell>
            <TableCell className="tabular text-end">{r.deals}</TableCell>
            <TableCell className="tabular text-end">{r.leads}</TableCell>
            <TableCell className="tabular text-end">{r.activities}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
