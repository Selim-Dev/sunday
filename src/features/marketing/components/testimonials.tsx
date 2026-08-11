import {
  Container,
  Section,
  SectionHeader,
  QuoteCard,
} from "@/features/marketing/components/primitives";
import { Reveal } from "@/features/marketing/components/reveal";

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
};

const DEFAULT: Testimonial[] = [
  {
    quote:
      "We replaced four disconnected tools with one workspace. Leadership finally sees pipeline, projects, and approvals in the same place.",
    name: "Hessa Al-Mutairi",
    role: "VP Operations, Tabuk Energy",
    initials: "HM",
  },
  {
    quote:
      "Implementation was mapped to how we actually work. Onboarding our branches took days, not months — and adoption stuck.",
    name: "Abdul Rahman",
    role: "Director of Sales, Eastern Cement",
    initials: "AR",
  },
  {
    quote:
      "Role-based access and a full audit trail were non-negotiable for us. Sunnyday made governance the default, not an afterthought.",
    name: "Nora Saleh",
    role: "Chief of Staff, Riyadh Airport Services",
    initials: "NS",
  },
];

export function Testimonials({
  eyebrow = "Customer stories",
  title = "Enterprises run their work on Sunnyday.",
  intro = "From energy and industrials to aviation and public services, teams choose Sunnyday to bring structure, visibility, and control to mission-critical work.",
  items = DEFAULT,
  className,
}: {
  eyebrow?: string;
  title?: string;
  intro?: string;
  items?: Testimonial[];
  className?: string;
}) {
  return (
    <Section className={className}>
      <Container>
        <SectionHeader eyebrow={eyebrow} title={title} intro={intro} />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {items.map((t, i) => (
            <Reveal key={t.name} delay={i * 90}>
              <QuoteCard {...t} className="h-full" />
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
