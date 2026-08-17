"use client";

import * as React from "react";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Check,
  AlertCircle,
  Download,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { importRecords, type ImportSummary } from "../api/actions";

export type ImportModule = "lead" | "contact" | "account";
type Module = ImportModule;

const FIELDS: Record<Module, string[]> = {
  lead: ["name", "companyName", "contactPerson", "email", "mobile", "source", "city", "industry"],
  contact: ["firstName", "lastName", "email", "mobile", "jobTitle", "city"],
  account: ["name", "industry", "city", "country", "website"],
};

/** Fields the importer always requires for a row to be accepted. */
const REQUIRED: Record<Module, string[]> = {
  lead: ["name", "companyName"],
  contact: ["firstName", "lastName"],
  account: ["name"],
};

/** Modules that additionally need at least one of these mapped (email OR mobile). */
const ONE_OF: Record<Module, string[]> = {
  lead: ["email", "mobile"],
  contact: ["email", "mobile"],
  account: [],
};

const NONE = "__none";
const PREVIEW_ROWS = 5;

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Horizontal stepper with done / current / upcoming states. */
function Stepper({ current }: { current: number }) {
  const t = useT();
  const steps = [t("import.stepUpload"), t("import.stepMap"), t("import.stepReview")];
  return (
    <ol className="flex items-center gap-2" aria-label={t("import.title")}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "ease-[--ease-spring] grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular transition-colors duration-150",
                done && "bg-success text-success-foreground",
                active && "bg-foreground text-background ring-2 ring-accent ring-offset-2 ring-offset-background",
                !done && !active && "bg-surface-sunken text-muted-foreground border-line-strong border",
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span
              className={cn(
                "truncate text-xs font-medium",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={cn("mx-1 h-px flex-1", done ? "bg-success" : "bg-border")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function ImportWizard({
  module: fixedModule,
  onImported,
}: {
  /** Pins the wizard to one module and hides the target picker — used when it is
   *  opened from that module's own page, where the target is already decided. */
  module?: Module;
  onImported?: (summary: ImportSummary) => void;
} = {}) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const moduleId = useId();
  const [module, setModule] = useState<Module>(fixedModule ?? "lead");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [autoFields, setAutoFields] = useState<Set<string>>(new Set());
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const step = summary ? 2 : headers.length > 0 ? 1 : 0;

  function autoMap(hdrs: string[], mod: Module) {
    const map: Record<string, string> = {};
    const auto = new Set<string>();
    for (const field of FIELDS[mod]) {
      const match = hdrs.find(
        (h) => h.toLowerCase().replace(/[^a-z]/g, "") === field.toLowerCase().replace(/[^a-z]/g, ""),
      );
      if (match) {
        map[field] = match;
        auto.add(field);
      }
    }
    setMapping(map);
    setAutoFields(auto);
  }

  async function parseFile(file: File) {
    setSummary(null);
    setError(null);
    try {
      let parsed: Record<string, string>[] = [];
      if (file.name.toLowerCase().endsWith(".csv")) {
        const Papa = (await import("papaparse")).default;
        const text = await file.text();
        const res = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
        parsed = res.data;
      } else {
        const XLSX = await import("xlsx");
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        parsed = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { raw: false });
      }
      const hdrs = parsed.length ? Object.keys(parsed[0]) : [];
      if (hdrs.length === 0) {
        setHeaders([]);
        setRows([]);
        setFileInfo(null);
        setError(t("import.emptyFile"));
        toast.error(t("import.emptyFile"));
        return;
      }
      setHeaders(hdrs);
      setRows(parsed);
      setFileInfo({ name: file.name, size: file.size });
      autoMap(hdrs, module);
    } catch {
      setError(t("import.parseError"));
      toast.error(t("import.parseError"));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void parseFile(file);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void parseFile(file);
  }

  function runImport() {
    setError(null);
    const mapped = rows.map((r) =>
      Object.fromEntries(FIELDS[module].map((f) => [f, mapping[f] ? (r[mapping[f]] ?? "") : ""])),
    );
    start(async () => {
      const res = await importRecords({ module, rows: mapped });
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      setSummary(res.data);
      toast.success(t("import.importedToast").replace("{n}", String(res.data.imported)));
      onImported?.(res.data);
    });
  }

  function clearFile() {
    setSummary(null);
    setHeaders([]);
    setRows([]);
    setMapping({});
    setAutoFields(new Set());
    setFileInfo(null);
    setError(null);
  }

  // Mapping progress + required-field gate.
  const mappedCount = FIELDS[module].filter((f) => mapping[f]).length;
  const totalFields = FIELDS[module].length;
  const missingRequired = REQUIRED[module].filter((f) => !mapping[f]);
  const oneOfOk = ONE_OF[module].length === 0 || ONE_OF[module].some((f) => mapping[f]);
  const canImport = missingRequired.length === 0 && oneOfOk;
  const mappedFields = FIELDS[module].filter((f) => mapping[f]);

  // Human-readable list of what still blocks the import.
  const missingHint = [
    ...missingRequired.map(humanize),
    ...(oneOfOk ? [] : [ONE_OF[module].map(humanize).join(" / ")]),
  ].join(", ");

  const moduleLabel =
    module === "lead" ? t("nav.leads") : module === "contact" ? t("nav.contacts") : t("nav.accounts");

  /**
   * Emits an empty workbook whose header row is this module's fields — fill it in
   * Excel, upload it back, and every column auto-matches. Headers stay in English
   * because `autoMap` compares them to the field names letter-for-letter; required
   * ones carry a "*", which that comparison strips.
   */
  async function downloadTemplate() {
    const XLSX = await import("xlsx");
    const headers = FIELDS[module].map(
      (f) => humanize(f) + (REQUIRED[module].includes(f) ? "*" : ""),
    );
    const sheet = XLSX.utils.aoa_to_sheet([headers]);
    sheet["!cols"] = headers.map((h) => ({ wch: Math.max(16, h.length + 2) }));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, module);
    XLSX.writeFile(book, `${module}-import-template.xlsx`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Stepper header */}
      <Card className="ring-gradient">
        <CardContent>
          <Stepper current={step} />
        </CardContent>
      </Card>

      {error && (
        <p
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {/* Step 1 — choose target + upload */}
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            {fixedModule ? (
              <p className="text-muted-foreground max-w-sm text-xs">{t("import.templateHint")}</p>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor={moduleId}>{t("import.importInto")}</Label>
                <Select
                  value={module}
                  onValueChange={(v) => {
                    if (!v) return;
                    setModule(v as Module);
                    clearFile();
                  }}
                >
                  <SelectTrigger id={moduleId} className="w-full sm:w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead">{t("nav.leads")}</SelectItem>
                    <SelectItem value="contact">{t("nav.contacts")}</SelectItem>
                    <SelectItem value="account">{t("nav.accounts")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="size-3.5" aria-hidden />
              {t("import.downloadTemplate")}
            </Button>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="sr-only"
            onChange={onFile}
            aria-label={t("import.upload")}
          />

          {fileInfo ? (
            // File chip — replaces the dropzone once a file is parsed.
            <div className="border-line-strong bg-surface-sunken/60 flex items-center gap-3 rounded-lg border p-3">
              <span className="bg-success/12 text-success grid size-10 shrink-0 place-items-center rounded-lg">
                <FileSpreadsheet className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{fileInfo.name}</p>
                <p className="text-muted-foreground text-xs">
                  {formatBytes(fileInfo.size)} · {t("import.rows").replace("{n}", String(rows.length))}
                </p>
              </div>
              <Badge variant="success" className="hidden sm:inline-flex">
                <Check className="size-3" aria-hidden />
                {t("import.fileReady")}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => inputRef.current?.click()}
                className="shrink-0"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                {t("import.changeFile")}
              </Button>
            </div>
          ) : (
            // Premium drag-and-drop zone.
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "group/drop ease-[--ease-spring] relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150",
                "border-line-strong hover:border-accent hover:bg-hover",
                "focus-visible:ring-accent focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                dragging && "border-accent bg-accent/5",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "bg-accent/10 text-accent ring-accent/20 grid size-12 place-items-center rounded-full ring-1 transition-transform duration-150",
                  "group-hover/drop:scale-105",
                  dragging && "scale-110",
                )}
              >
                <UploadCloud className="size-6" />
              </span>
              <div className="pointer-events-none space-y-0.5">
                <p className="text-foreground text-sm font-medium">{t("import.dropTitle")}</p>
                <p className="text-muted-foreground text-xs">{t("import.dropHint")}</p>
              </div>
              <p className="text-muted-foreground pointer-events-none text-[11px]">
                {t("import.dropFormats")}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2 — map columns + preview */}
      {headers.length > 0 && !summary && (
        <Card>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">{t("import.mapColumns")}</p>
                <p className="text-muted-foreground text-xs">
                  {t("import.mappedProgress")
                    .replace("{n}", String(mappedCount))
                    .replace("{total}", String(totalFields))}
                </p>
              </div>
              {autoFields.size > 0 && (
                <Badge variant="secondary">
                  <Sparkles className="size-3" aria-hidden />
                  {t("import.autoMatched")} · {autoFields.size}
                </Badge>
              )}
            </div>

            {/* Mapping progress bar */}
            <div
              className="bg-surface-sunken h-1.5 w-full overflow-hidden rounded-full"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalFields}
              aria-valuenow={mappedCount}
            >
              <div
                className="bg-accent ease-[--ease-spring] h-full rounded-full transition-[width] duration-300"
                style={{ width: `${(mappedCount / totalFields) * 100}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS[module].map((field) => {
                const selectId = `map-${field}`;
                const required = REQUIRED[module].includes(field);
                const isAuto = autoFields.has(field) && !!mapping[field];
                const missing = required && !mapping[field];
                return (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={selectId} className="flex items-center gap-1.5 text-xs">
                      {humanize(field)}
                      {required && <span className="text-destructive">*</span>}
                      {isAuto && (
                        <Badge variant="secondary" className="ml-auto px-1.5 py-0 text-[10px]">
                          {t("import.autoMatched")}
                        </Badge>
                      )}
                    </Label>
                    <Select
                      value={mapping[field] ?? NONE}
                      onValueChange={(v) => {
                        setMapping((m) => ({ ...m, [field]: v === NONE ? "" : (v ?? "") }));
                        setAutoFields((s) => {
                          if (!s.has(field)) return s;
                          const next = new Set(s);
                          next.delete(field);
                          return next;
                        });
                      }}
                    >
                      <SelectTrigger
                        id={selectId}
                        className={cn("w-full", missing && "border-destructive/50")}
                      >
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>—</SelectItem>
                        {headers.map((h) => (
                          <SelectItem key={h} value={h}>
                            {h}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              })}
            </div>

            {/* Dry-run preview of the first rows with the current mapping */}
            {mappedFields.length > 0 && (
              <div className="space-y-2">
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                  {t("import.previewTitle")}
                </p>
                <div className="border-border overflow-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        {mappedFields.map((f) => (
                          <TableHead
                            key={f}
                            className="text-muted-foreground text-[11px] whitespace-nowrap uppercase"
                          >
                            {humanize(f)}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.slice(0, PREVIEW_ROWS).map((r, i) => (
                        <TableRow key={i}>
                          {mappedFields.map((f) => (
                            <TableCell key={f} className="text-sm whitespace-nowrap">
                              {r[mapping[f]] ?? "—"}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {!canImport ? (
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <AlertCircle className="text-warning size-3.5 shrink-0" aria-hidden />
                  {t("import.unmatched")}: {missingHint}
                </p>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={clearFile}>
                  {t("import.backToUpload")}
                </Button>
                <Button onClick={runImport} disabled={pending || !canImport}>
                  {pending
                    ? t("import.importing")
                    : t("import.importRows").replace("{n}", String(rows.length))}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3 — summary */}
      {summary && (
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="bg-success/12 text-success grid size-9 place-items-center rounded-full">
                <CheckCircle2 className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold">{t("import.complete")}</h3>
                <p className="text-muted-foreground text-xs">{moduleLabel}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  [t("import.total"), summary.total, "text-foreground"],
                  [t("import.imported"), summary.imported, "text-success"],
                  [t("import.duplicates"), summary.duplicates, "text-warning"],
                  [t("import.failed"), summary.failed, "text-destructive"],
                ] as const
              ).map(([label, n, tone]) => (
                <div key={String(label)} className="border-border bg-surface-sunken/40 rounded-lg border p-3">
                  <p className="text-muted-foreground text-[11px] uppercase">{label}</p>
                  <p className={cn("tabular text-2xl font-semibold", n ? tone : "text-muted-foreground")}>
                    {n}
                  </p>
                </div>
              ))}
            </div>
            {summary.errors.length > 0 && (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/10 max-h-40 space-y-1 overflow-auto rounded-md border p-2 text-xs"
              >
                {summary.errors.slice(0, 50).map((e, i) => (
                  <p key={i} className="text-destructive">
                    {t("import.rowError")
                      .replace("{row}", String(e.row))
                      .replace("{message}", e.message)}
                  </p>
                ))}
              </div>
            )}
            <Button variant="outline" onClick={clearFile}>
              <UploadCloud className="size-4" aria-hidden />
              {t("import.importAnother")}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
