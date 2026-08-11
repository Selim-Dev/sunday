"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { gateFromError, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { useConvertLead } from "../hooks/use-lead-mutations";
import type { LeadDTO } from "../types";

export function ConvertLeadDialog({ lead }: { lead: LeadDTO }) {
  const t = useT();
  const router = useRouter();
  const convert = useConvertLead();
  const [open, setOpen] = useState(false);
  const [gate, setGate] = useState<ApprovalGatePayload | null>(null);

  const accountId = useId();
  const firstNameId = useId();
  const lastNameId = useId();
  const oppId = useId();
  const oppNameId = useId();
  const oppValueId = useId();
  const oppCloseId = useId();

  const [parts] = useState(() => (lead.contactPerson || "").trim().split(/\s+/));
  const [accountName, setAccountName] = useState(lead.companyName);
  const [firstName, setFirstName] = useState(parts[0] ?? lead.contactPerson);
  const [lastName, setLastName] = useState(parts.slice(1).join(" ") || (parts[0] ?? ""));
  const [createOpp, setCreateOpp] = useState(true);
  const [oppName, setOppName] = useState(`${lead.companyName} — Opportunity`);
  const [oppValue, setOppValue] = useState(String(lead.estimatedValue ?? ""));
  const [closeDate, setCloseDate] = useState(() =>
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );

  async function handleConvert() {
    try {
      const ids = await convert.mutateAsync({
        id: lead.id,
        account: { mode: "create", name: accountName },
        contact: { mode: "create", firstName, lastName },
        opportunity: {
          create: createOpp,
          name: oppName,
          estimatedValue: oppValue === "" ? undefined : Number(oppValue),
          expectedCloseDate: closeDate,
        },
      });
      setOpen(false);
      // Take the user straight to the most relevant created record.
      if (ids?.opportunityId) router.push(`/opportunities/${ids.opportunityId}`);
      else if (ids?.accountId) router.push(`/accounts/${ids.accountId}`);
      else router.refresh();
    } catch (e) {
      const g = gateFromError(e);
      if (g) {
        setOpen(false);
        setGate(g);
      }
      // Non-gate errors: toast is surfaced by the mutation hook; keep the dialog open for retry.
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button />}>
          <ArrowRightLeft className="size-4 rtl:rotate-180" />
          {t("common.convert")}
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">{t("common.convert")}</DialogTitle>
            <DialogDescription>{t("leads.convertDescription")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={accountId} className="text-muted-foreground text-[11px] uppercase">
                {t("common.account")}
              </Label>
              <Input
                id={accountId}
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label className="text-muted-foreground text-[11px] uppercase">
                {t("common.contact")}
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  id={firstNameId}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={t("common.firstName")}
                  aria-label={t("common.firstName")}
                />
                <Input
                  id={lastNameId}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={t("common.lastName")}
                  aria-label={t("common.lastName")}
                />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor={oppId} className="text-muted-foreground text-[11px] uppercase">
                  {t("nav.opportunities")}
                </Label>
                <Switch
                  id={oppId}
                  checked={createOpp}
                  onCheckedChange={setCreateOpp}
                  aria-label={t("leads.createOpportunity")}
                />
              </div>
              {createOpp && (
                <div className="space-y-2">
                  <Input
                    id={oppNameId}
                    value={oppName}
                    onChange={(e) => setOppName(e.target.value)}
                    aria-label={t("nav.opportunities")}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      id={oppValueId}
                      type="number"
                      min={0}
                      value={oppValue}
                      onChange={(e) => setOppValue(e.target.value)}
                      placeholder={t("common.value")}
                      aria-label={t("common.value")}
                    />
                    <Input
                      id={oppCloseId}
                      type="date"
                      value={closeDate}
                      onChange={(e) => setCloseDate(e.target.value)}
                      aria-label={t("common.followUp")}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={convert.isPending}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleConvert} disabled={convert.isPending}>
              <ArrowRightLeft className="size-4 rtl:rotate-180" />
              {convert.isPending ? t("common.saving") : t("common.convert")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApprovalGateDialog
        gate={gate}
        recordName={lead.name}
        onOpenChange={(o) => {
          if (!o) setGate(null);
        }}
      />
    </>
  );
}
