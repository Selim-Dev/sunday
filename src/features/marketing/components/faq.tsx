import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Container,
  Section,
  SectionHeader,
  CtaButton,
} from "@/features/marketing/components/primitives";
import { BOOK_HREF } from "@/features/marketing/lib/site";

export type QA = { q: string; a: string };

const DEFAULT: QA[] = [
  {
    q: "What is Sunnyday?",
    a: "Sunnyday is an enterprise workspace and CRM that unifies customer management, projects, approvals, automations, and operational reporting in one governed platform — so teams work from a single source of truth.",
  },
  {
    q: "How is Sunnyday different from a traditional CRM?",
    a: "A CRM manages relationships. Sunnyday connects those relationships to the projects, approvals, and operations that deliver on them — with role-based access and a full audit trail across the whole organization.",
  },
  {
    q: "Can it be configured for our organization?",
    a: "Yes. Sunnyday is implemented around your teams, workflows, data, permissions, and reporting needs through a structured discovery-first approach — not forced into a fixed template.",
  },
  {
    q: "Is it secure and governed?",
    a: "Security and governance are foundational: controlled permissions, role-based access, secure configuration, integration readiness, and a complete audit trail from day one.",
  },
  {
    q: "Does it support Arabic and right-to-left?",
    a: "Sunnyday ships with full English and Arabic support and complete right-to-left layouts, so every team can work in their language.",
  },
  {
    q: "How do we get started?",
    a: "Open the live demo to explore a seeded workspace instantly, or book a demo for a guided walkthrough tailored to your organization.",
  },
];

export function Faq({
  eyebrow = "FAQ",
  title = "Answers for evaluating Sunnyday.",
  items = DEFAULT,
  className,
}: {
  eyebrow?: string;
  title?: string;
  items?: QA[];
  className?: string;
}) {
  return (
    <Section className={className}>
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeader eyebrow={eyebrow} title={title} />
            <p className="mt-5 text-muted-foreground">
              Still have questions? Our team is happy to walk your organization
              through the platform.
            </p>
            <div className="mt-7">
              <CtaButton href={BOOK_HREF} withArrow>
                Talk to our team
              </CtaButton>
            </div>
          </div>

          <Accordion className="rounded-2xl border border-border/60 bg-card px-6 shadow-sm">
            {items.map((item, i) => (
              <AccordionItem key={item.q} value={`item-${i}`}>
                <AccordionTrigger className="py-5 text-[0.975rem] font-semibold text-foreground hover:no-underline">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="pr-8 pb-5 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
    </Section>
  );
}
