"use client";

import * as React from "react";
import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DEMO_HREF } from "@/features/marketing/lib/site";

const fieldClass =
  "h-11 w-full rounded-xl border border-border/70 bg-card px-3.5 text-sm text-foreground shadow-sm transition-shadow placeholder:text-muted-foreground/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-ring/60 focus-visible:shadow-md aria-invalid:border-destructive/70 aria-invalid:focus-visible:ring-destructive/40";

const labelClass = "text-sm font-medium text-foreground/80";

/* ── Field — programmatically associates label, control & error ───────── */
function Field({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string;
  children: React.ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
  }>;
  className?: string;
}) {
  const id = useId();
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {React.cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": errId,
      })}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

type FieldName = "name" | "email" | "company" | "size" | "message";
type Errors = Partial<Record<FieldName, string>>;

export function DemoForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const formErrId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const formErrorRef = React.useRef<HTMLDivElement>(null);

  function validate(data: FormData): Errors {
    const next: Errors = {};
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const company = String(data.get("company") ?? "").trim();
    const size = String(data.get("size") ?? "").trim();
    if (!name) next.name = "Please enter your full name.";
    if (!email) next.email = "Please enter your work email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      next.email = "Enter a valid email address.";
    if (!company) next.company = "Please tell us your company.";
    if (!size) next.size = "Please select a team size.";
    return next;
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next = validate(data);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setFormError("Please fix the highlighted fields and try again.");
      // Move focus to the error summary so keyboard/SR users are notified.
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    setFormError(null);
    setStatus("loading");
    // Front-end demo: simulate submission, then confirm.
    window.setTimeout(() => {
      setStatus("done");
      toast.success("Demo request received", {
        description: "Our team will reach out within one business day.",
      });
    }, 900);
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-border/70 bg-card p-10 text-center shadow-sm">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-success/15 text-success ring-1 ring-inset ring-success/25">
          <CheckCircle2 className="size-7" aria-hidden />
        </span>
        <h3 className="font-display mt-5 text-2xl font-semibold tracking-tight text-foreground">
          Request received
        </h3>
        <p className="mt-2 max-w-sm text-muted-foreground">
          Thanks — our team will reach out shortly to schedule your Sunnyday
          walkthrough. In the meantime, you can explore the live demo.
        </p>
        <Link
          href={DEMO_HREF}
          className="group mt-6 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-[#f0934e] to-[#df6a2b] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(223,106,43,0.55)] ring-1 ring-inset ring-white/20 transition-all hover:brightness-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2"
        >
          Open the Demo
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-3xl border border-border/70 bg-card p-7 shadow-[0_30px_70px_-45px_rgba(11,27,43,0.5)] sm:p-8"
    >
      {formError && (
        <div
          id={formErrId}
          ref={formErrorRef}
          role="alert"
          tabIndex={-1}
          className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" error={errors.name}>
          <input name="name" required placeholder="Jane Doe" className={fieldClass} />
        </Field>
        <Field label="Work email" error={errors.email}>
          <input
            name="email"
            type="email"
            required
            placeholder="you@company.com"
            className={fieldClass}
          />
        </Field>
        <Field label="Company" error={errors.company}>
          <input
            name="company"
            required
            placeholder="Your organization"
            className={fieldClass}
          />
        </Field>
        <Field label="Team size" error={errors.size}>
          <select name="size" defaultValue="" className={cn(fieldClass, "appearance-none")}>
            <option value="" disabled>
              Select team size
            </option>
            <option>1–50</option>
            <option>51–200</option>
            <option>201–1,000</option>
            <option>1,000+</option>
          </select>
        </Field>
      </div>

      <Field label="What would you like to see?" error={errors.message} className="mt-5">
        <textarea
          name="message"
          rows={4}
          placeholder="Tell us about your teams, workflows, and what you'd like Sunnyday to solve."
          className={cn(fieldClass, "h-auto resize-none py-3 leading-relaxed")}
        />
      </Field>

      <button
        type="submit"
        disabled={status === "loading"}
        className="group mt-6 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f0934e] to-[#df6a2b] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(223,106,43,0.55)] ring-1 ring-inset ring-white/20 transition-all hover:brightness-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {status === "loading" ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Submitting…
          </>
        ) : (
          <>
            Book my demo
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          </>
        )}
      </button>

      <p className="mt-4 text-center text-xs text-muted-foreground/80">
        By submitting, you agree to be contacted about a Sunnyday demo. No spam.
      </p>
    </form>
  );
}
