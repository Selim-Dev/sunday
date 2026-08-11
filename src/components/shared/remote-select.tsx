"use client";

import { useQuery } from "@tanstack/react-query";
import { useT } from "@/lib/i18n/provider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NONE = "__none";

/** A Select whose options are fetched from an endpoint returning `{ options: {id,label}[] }`. */
export function RemoteSelect({
  endpoint,
  value,
  onChange,
  placeholder,
  allowNone,
  noneLabel = "—",
  triggerId,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedby,
  "aria-labelledby": ariaLabelledby,
}: {
  endpoint: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  triggerId?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
}) {
  const t = useT();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["options", endpoint],
    queryFn: async (): Promise<{ options: { id: string; label: string }[] }> => {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error("Failed to load options");
      return res.json();
    },
    staleTime: 60_000,
  });
  const options = data?.options ?? [];

  return (
    <Select
      value={value ?? (allowNone ? NONE : "")}
      onValueChange={(v) => onChange(v && v !== NONE ? v : undefined)}
    >
      <SelectTrigger
        id={triggerId}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        aria-labelledby={ariaLabelledby}
        className="w-full"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {isLoading ? (
          <div className="space-y-1 p-1" aria-busy="true" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <div key={i} className="shimmer h-7 w-full rounded-md" />
            ))}
            <span className="sr-only">{t("common.loading")}</span>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
            <p className="text-muted-foreground text-xs" role="alert">
              {t("common.errorLoading")}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="text-amber-ink cursor-pointer rounded-md px-2 py-1 text-xs font-medium outline-none transition-colors duration-150 hover:bg-hover focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t("common.retry")}
            </button>
          </div>
        ) : (
          <>
            {allowNone && <SelectItem value={NONE}>{noneLabel}</SelectItem>}
            {options.length === 0 && !allowNone ? (
              <p className="text-muted-foreground px-3 py-4 text-center text-xs">
                {t("common.noResults")}
              </p>
            ) : (
              options.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label}
                </SelectItem>
              ))
            )}
          </>
        )}
      </SelectContent>
    </Select>
  );
}
