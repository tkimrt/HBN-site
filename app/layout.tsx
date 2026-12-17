import type { Metadata } from "next";
import { DM_Sans, Libre_Franklin } from "next/font/google";
import "./globals.css";

export const SITE_ORIGIN = "https://www.hbnnet.com";

const sans = DM_Sans({ variable: "--font-sans", subsets: ["latin"] });
const display = Libre_Franklin({ variable: "--font-display", subsets: ["latin"] });

export function generateMetadata(): Metadata {
  // Deliberately NOT derived from the request. Reading the request headers here
  // opts every route in the app into per-request rendering, including pages
  // that never touch the database. Canonical and OG URLs must point at the
  // canonical origin in production anyway, so there is nothing to derive.
  const baseUrl = new URL(SITE_ORIGIN);

  return {
    metadataBase: baseUrl,
    title: {
      default: "Home Builders Network | Consulting, Land Planning & Home Plans for Builders",
      template: "%s | Home Builders Network",
    },
    // Every other route sets its own canonical; this default covers the homepage.
    alternates: { canonical: "/" },
    description: "Land planning, home plans, and operator-level consulting that make home builders more profitable.",
    icons: { icon: [{ url: "/brand/favicon.png", type: "image/png" }] },
    openGraph: {
      type: "website",
      title: "Home Builders Network",
      description: "We make builders more profitable.",
      images: [{ url: new URL("/og.png", baseUrl).toString(), width: 1200, height: 630, alt: "Home Builders Network — We make builders more profitable." }],
    },
    twitter: { card: "summary_large_image", title: "Home Builders Network", description: "We make builders more profitable.", images: [new URL("/og.png", baseUrl).toString()] },
    // Domain ownership proof for the ChatGPT Business Hub profile. Safe to
    // remove once OpenAI has verified the site.
    other: { "business-profile-verification": "50SIjM_M3GnM7D5XGrkp4pkKM8N41qIJx0JBAFQSWT0" },
  };
}

/**
 * Organization schema. Describes the publisher once, site-wide, so search
 * engines can tie the name, logo, phone and plan brands together instead of
 * inferring them from page copy.
 */
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Home Builders Network",
  alternateName: "HBN",
  url: SITE_ORIGIN,
  logo: `${SITE_ORIGIN}/brand/hbn-logo.png`,
  description:
    "Land planning, home plans, and operator-level consulting that make home builders more profitable.",
  telephone: "+1-800-823-4344",
  areaServed: "US",
  knowsAbout: [
    "Homebuilding consulting",
    "Land planning",
    "Residential architectural design",
    "Builder profitability",
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        {children}
      </body>
    </html>
  );
}
