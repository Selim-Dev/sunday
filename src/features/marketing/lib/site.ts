/**
 * Sunnyday marketing site — shared configuration.
 * Single source of truth for navigation, mega-menus, CTAs, footer, and the
 * global proof points reused across pages so everything stays consistent.
 */

export const DEMO_HREF = "/dashboard";
export const BOOK_HREF = "/book-a-demo";

export type NavLink = { label: string; href: string; description?: string };

/** Primary navigation — plain links (no dropdowns; section detail lives on each page). */
export const PRIMARY_NAV: NavLink[] = [
  { label: "Platform", href: "/platform" },
  { label: "Solutions", href: "/solutions" },
  { label: "Industries", href: "/industries" },
  { label: "Implementation", href: "/implementation" },
  { label: "Security", href: "/security" },
  { label: "Resources", href: "/resources" },
  { label: "Company", href: "/company" },
];

export const FOOTER_NAV: { title: string; links: NavLink[] }[] = [
  {
    title: "Platform",
    links: [
      { label: "Overview", href: "/platform" },
      { label: "Workspace Management", href: "/platform" },
      { label: "Enterprise CRM", href: "/platform" },
      { label: "Approvals & Automations", href: "/platform" },
      { label: "Dashboards & Reports", href: "/platform" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Enterprise CRM", href: "/solutions" },
      { label: "Workspace Management", href: "/solutions" },
      { label: "Project & Task Management", href: "/solutions" },
      { label: "Executive Visibility", href: "/solutions" },
      { label: "Industries", href: "/industries" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Sunnyday", href: "/company" },
      { label: "Implementation", href: "/implementation" },
      { label: "Security & Governance", href: "/security" },
      { label: "Resources", href: "/resources" },
      { label: "Book a demo", href: BOOK_HREF },
    ],
  },
  {
    title: "Get started",
    links: [
      { label: "Open the demo", href: DEMO_HREF },
      { label: "Book a demo", href: BOOK_HREF },
      { label: "Talk to sales", href: BOOK_HREF },
      { label: "Implementation discussion", href: BOOK_HREF },
    ],
  },
];

/** Proof points reused across hero, stat bands and the footer. */
export const PROOF_LOGOS = [
  "Tabuk Energy",
  "Eastern Cement",
  "Riyadh Airport Services",
  "Najd Holding",
  "Gulf Facilities",
  "Vanta Industrial",
  "Meridian Group",
  "Northwind Public",
];

export const GLOBAL_STATS = [
  { value: "1", label: "unified workspace for the whole business" },
  { value: "6+", label: "core business functions, one platform" },
  { value: "100%", label: "role-based, governed access" },
  { value: "EN · AR", label: "bilingual with full RTL" },
];
