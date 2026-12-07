import type { Metadata } from "next";
import { BRAND_SHORT } from "@/app/lib/brand-message";

// About Us page. Shares the root LangProvider + brand fonts from app/layout.tsx;
// this layout only adds page-specific SEO metadata.
export const metadata: Metadata = {
  title: "About Us | عن عيادتي — My Clinic",
  description: `عيادتي، ${BRAND_SHORT.ar} My Clinic: ${BRAND_SHORT.en}`,
  alternates: { canonical: "/about-us" },
  openGraph: {
    title: "About My Clinic | عن عيادتي",
    description: `عيادتي، ${BRAND_SHORT.ar}`,
    images: [{ url: "/myclinic-frame-logo.webp", width: 800, height: 400, alt: "My Clinic | عيادتي" }],
    locale: "ar_SA",
    type: "website",
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <div className="font-body antialiased">{children}</div>;
}
