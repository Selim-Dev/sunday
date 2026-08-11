import { ShieldCheck, Globe, Sparkles } from "lucide-react";
import { Container, CtaButton } from "@/features/marketing/components/primitives";
import { Reveal } from "@/features/marketing/components/reveal";
import { DEMO_HREF, BOOK_HREF } from "@/features/marketing/lib/site";

export function CtaBanner({
  eyebrow = "Get started",
  title = "Ready to run your business on one workspace?",
  body = "See how Sunnyday brings CRM, projects, approvals, and operations into a single, governed enterprise workspace — mapped to how your organization works.",
}: {
  eyebrow?: string;
  title?: string;
  body?: string;
}) {
  return (
    <section className="px-5 pb-20 sm:px-8 sm:pb-28">
      <Container className="px-0">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-primary-deep px-6 py-16 sm:px-14 sm:py-20">
            <div className="from-primary via-primary-deep to-primary-deep absolute inset-0 -z-10 bg-gradient-to-br" />
            <div className="bg-grid-faint absolute inset-0 -z-10 opacity-60" />
            <div className="pointer-events-none absolute -top-24 -right-10 -z-10 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.22)_0%,transparent_62%)] blur-[72px]" />
            <div className="pointer-events-none absolute -bottom-32 -left-16 -z-10 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(59,126,161,0.18)_0%,transparent_64%)] blur-[72px]" />

            <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white/85">
                <Sparkles className="size-3.5 text-[#e8a33d]" />
                {eyebrow}
              </span>
              <h2 className="font-display mt-6 text-3xl font-semibold tracking-tight text-balance text-white sm:text-[2.6rem] sm:leading-[1.08]">
                {title}
              </h2>
              <p className="mt-5 max-w-2xl text-pretty text-white/65 sm:text-lg">{body}</p>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <CtaButton href={BOOK_HREF} withArrow>
                  Book a Demo
                </CtaButton>
                <CtaButton href={DEMO_HREF} variant="ghost-dark">
                  Open Demo
                </CtaButton>
              </div>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs text-white/55">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 text-[#e8a33d]" />
                  Role-based access &amp; audit trail
                </span>
                <span className="flex items-center gap-2">
                  <Globe className="size-3.5 text-[#e8a33d]" />
                  Bilingual EN · AR with full RTL
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
