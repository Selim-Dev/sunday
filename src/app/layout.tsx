import type { Metadata } from "next";
import {
  Inter,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  IBM_Plex_Sans_Arabic,
} from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { getDir, getDictionary, getLocale } from "@/lib/i18n";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Modern, premium geometric sans for display/headings — replaces the previous serif.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display-sans",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

// Absolute base for OG/Twitter image URLs. Prefers an explicit env, then the
// Vercel production domain, then the current deployment, then localhost.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://sunday-five-psi.vercel.app");

const title = "Sunnyday Workspace";
const description =
  "A refined, bilingual CRM workspace — leads, contacts, accounts, and pipeline in one calm place.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: title,
  title: {
    default: title,
    template: "%s · Sunnyday",
  },
  description,
  keywords: ["CRM", "Sunnyday", "sales pipeline", "leads", "contacts", "accounts"],
  openGraph: {
    type: "website",
    siteName: title,
    title,
    description,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  icons: {
    // /icon.png and /favicon.ico are generated from public/brand/sunday-favicon.png
    // by the app-router file convention (src/app/icon.png, src/app/favicon.ico).
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico", sizes: "48x48 32x32 16x16" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={getDir(locale)}
      className={`${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable} ${plexArabic.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground min-h-full">
        <Providers locale={locale} dict={dict}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
