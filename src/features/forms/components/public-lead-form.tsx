"use client";

import * as React from "react";
import { useForm, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import {
  HONEYPOT_FIELD,
  MAX_FIELD_LEN,
  MAX_TEXTAREA_LEN,
  type FormFieldKey,
} from "@/features/forms/constants";
import { buildSubmissionSchema, type SubmissionMessages } from "@/features/forms/submission";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type FormValues = Record<string, unknown>;

type PublicLeadFormProps = {
  slug: string;
  /** Sorted by order; labels already resolved to the form's locale. */
  fields: { key: FormFieldKey; label: string; required: boolean }[];
  /** Server-signed render timestamp for the min-fill-time gate. */
  stamp: string;
  strings: {
    submit: string;
    submitting: string;
    optional: string;
    successTitle: string;
    successBody: string;
    submitAnother: string;
    errorGeneric: string;
    errorTooFast: string;
    errorRateLimited: string;
    errorClosed: string;
    msgs: SubmissionMessages;
  };
};

function Field({
  label,
  required,
  optionalLabel,
  error,
  children,
}: {
  label: string;
  required: boolean;
  optionalLabel: string;
  error?: string;
  children: React.ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
    "aria-required"?: boolean;
  }>;
}) {
  const id = React.useId();
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="gap-1">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : (
          <span className="text-muted-foreground font-normal">({optionalLabel})</span>
        )}
      </Label>
      {React.cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": errId,
        "aria-required": required || undefined,
      })}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

function controlFor(key: FormFieldKey, register: UseFormRegister<FormValues>) {
  switch (key) {
    case "email":
      return <Input type="email" autoComplete="email" maxLength={MAX_FIELD_LEN} {...register(key)} />;
    case "mobile":
      // Phone numbers stay LTR even inside an RTL form.
      return (
        <Input
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="tel"
          maxLength={MAX_FIELD_LEN}
          {...register(key)}
        />
      );
    case "estimatedValue":
      return <Input type="number" inputMode="decimal" min={0} {...register(key)} />;
    case "expectedRequirement":
      return <Textarea rows={4} maxLength={MAX_TEXTAREA_LEN} {...register(key)} />;
    default:
      return <Input maxLength={MAX_FIELD_LEN} {...register(key)} />;
  }
}

export function PublicLeadForm({ slug, fields, strings, stamp }: PublicLeadFormProps) {
  const schema = React.useMemo(
    () => buildSubmissionSchema(fields, strings.msgs),
    [fields, strings.msgs],
  );
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(fields.map((f) => [f.key, ""])),
  });

  const honeypotRef = React.useRef<HTMLInputElement>(null);
  const successRef = React.useRef<HTMLDivElement>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [banner, setBanner] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  async function onSubmit(values: FormValues) {
    setBanner(null);
    let res: Response;
    try {
      res = await fetch(`/api/f/${slug}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...values,
          [HONEYPOT_FIELD]: honeypotRef.current?.value ?? "",
          renderedAt: stamp,
        }),
      });
    } catch {
      setBanner(strings.errorGeneric);
      return;
    }

    const data = (await res.json().catch(() => null)) as {
      ok: boolean;
      error?: string;
      fieldErrors?: Record<string, string[]>;
    } | null;

    if (res.ok && data?.ok) {
      setSubmitted(true);
      return;
    }
    if (res.status === 400 && data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
      let focused = false;
      for (const f of fields) {
        const message = data.fieldErrors[f.key]?.[0];
        if (!message) continue;
        setError(f.key, { message });
        if (!focused) {
          setFocus(f.key);
          focused = true;
        }
      }
      return;
    }
    if (res.status === 400) {
      setBanner(strings.errorTooFast);
      return;
    }
    if (res.status === 429) {
      setBanner(strings.errorRateLimited);
      return;
    }
    if (res.status === 404) {
      setBanner(strings.errorClosed);
      return;
    }
    setBanner(strings.errorGeneric);
  }

  function submitAnother() {
    // The same signed stamp is reused — it only ages further, so the min-fill
    // check still passes for a genuine second response.
    reset();
    setBanner(null);
    setSubmitted(false);
  }

  if (submitted) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="flex flex-col items-center gap-3 py-6 text-center outline-none"
      >
        <span className="bg-accent/15 grid size-14 place-items-center rounded-full">
          <CheckCircle2 className="text-amber-ink size-7" aria-hidden />
        </span>
        <h2 className="font-display text-lg font-semibold">{strings.successTitle}</h2>
        <p className="text-muted-foreground text-sm">{strings.successBody}</p>
        <Button type="button" variant="ghost" className="mt-1" onClick={submitAnother}>
          {strings.submitAnother}
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(onSubmit)(e)}
      noValidate
      className="relative space-y-4"
    >
      {banner && <FormAlert tone="destructive">{banner}</FormAlert>}

      <div aria-hidden="true" className="absolute inset-s-[-9999px] size-px overflow-hidden">
        <label>
          Website
          <input
            ref={honeypotRef}
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>

      {fields.map((f) => (
        <Field
          key={f.key}
          label={f.label}
          required={f.required}
          optionalLabel={strings.optional}
          error={errors[f.key]?.message as string | undefined}
        >
          {controlFor(f.key, register)}
        </Field>
      ))}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? strings.submitting : strings.submit}
      </Button>
    </form>
  );
}
